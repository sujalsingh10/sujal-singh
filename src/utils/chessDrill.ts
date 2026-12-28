import {
  FILES,
  type DecoyPiece,
  type DrillType,
  type PieceColor,
  type PieceFilter,
  type PieceType,
  type Square,
  type TargetPrompt,
} from '../types';

const ALL_PIECES: PieceType[] = ['P', 'N', 'B', 'R', 'Q', 'K'];
const CHAIN_PIECES: PieceType[] = ['N', 'B', 'R', 'Q', 'K'];
const TARGET_DECOYS: PieceType[] = ['P', 'P', 'N', 'B', 'R'];

export interface LegalTarget {
  square: Square;
  isCaptureHint: boolean;
}

export function squareKey(sq: Square): string {
  return `${sq.file},${sq.rank}`;
}

export function sameSquare(a: Square | null | undefined, b: Square | null | undefined): boolean {
  if (!a || !b) return false;
  return a.file === b.file && a.rank === b.rank;
}

export function formatSquare(sq: Square): string {
  return `${FILES[sq.file]}${sq.rank + 1}`;
}

function inBounds(file: number, rank: number): boolean {
  return file >= 0 && file <= 7 && rank >= 0 && rank <= 7;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function getLegalTargets(
  piece: PieceType,
  color: PieceColor,
  from: Square,
  allowPawnCaptures: boolean
): LegalTarget[] {
  const targets: LegalTarget[] = [];

  if (piece === 'P') {
    const dir = color === 'w' ? 1 : -1;
    const startRank = color === 'w' ? 1 : 6;
    const oneAhead = from.rank + dir;

    if (inBounds(from.file, oneAhead)) {
      targets.push({ square: { file: from.file, rank: oneAhead }, isCaptureHint: false });
      const twoAhead = from.rank + dir * 2;
      if (from.rank === startRank && inBounds(from.file, twoAhead)) {
        targets.push({ square: { file: from.file, rank: twoAhead }, isCaptureHint: false });
      }
    }

    if (allowPawnCaptures) {
      for (const df of [-1, 1]) {
        const nf = from.file + df;
        if (inBounds(nf, oneAhead)) {
          targets.push({ square: { file: nf, rank: oneAhead }, isCaptureHint: true });
        }
      }
    }
    return targets;
  }

  if (piece === 'N') {
    const deltas = [
      [1, 2], [2, 1], [2, -1], [1, -2],
      [-1, -2], [-2, -1], [-2, 1], [-1, 2],
    ];
    for (const [df, dr] of deltas) {
      const nf = from.file + df;
      const nr = from.rank + dr;
      if (inBounds(nf, nr)) {
        targets.push({ square: { file: nf, rank: nr }, isCaptureHint: false });
      }
    }
    return targets;
  }

  if (piece === 'K') {
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (df === 0 && dr === 0) continue;
        const nf = from.file + df;
        const nr = from.rank + dr;
        if (inBounds(nf, nr)) {
          targets.push({ square: { file: nf, rank: nr }, isCaptureHint: false });
        }
      }
    }
    return targets;
  }

  const dirs: Array<[number, number]> = [];
  if (piece === 'B' || piece === 'Q') {
    dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  }
  if (piece === 'R' || piece === 'Q') {
    dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
  }

  for (const [df, dr] of dirs) {
    let nf = from.file + df;
    let nr = from.rank + dr;
    while (inBounds(nf, nr)) {
      targets.push({ square: { file: nf, rank: nr }, isCaptureHint: false });
      nf += df;
      nr += dr;
    }
  }

  return targets;
}

function randomStartSquare(piece: PieceType, color: PieceColor): Square {
  if (piece === 'P') {
    const minRank = color === 'w' ? 1 : 2;
    const maxRank = color === 'w' ? 5 : 6;
    return {
      file: randomInt(0, 7),
      rank: randomInt(minRank, maxRank),
    };
  }
  return {
    file: randomInt(0, 7),
    rank: randomInt(0, 7),
  };
}

function buildLegalPath(
  piece: PieceType,
  color: PieceColor,
  start: Square,
  steps: number,
  allowPawnCaptures: boolean
): Square[] {
  const path: Square[] = [];
  const visited = new Set<string>([squareKey(start)]);
  let current = start;

  for (let i = 0; i < steps; i++) {
    const legal = getLegalTargets(piece, color, current, allowPawnCaptures);
    const fresh = legal.filter((t) => !visited.has(squareKey(t.square)));
    if (fresh.length === 0) break;

    let chosen: LegalTarget;
    if (piece === 'P' && allowPawnCaptures) {
      const caps = fresh.filter((t) => t.isCaptureHint);
      chosen = caps.length > 0 && Math.random() < 0.65 ? randomChoice(caps) : randomChoice(fresh);
    } else {
      chosen = randomChoice(fresh);
    }

    path.push(chosen.square);
    visited.add(squareKey(chosen.square));
    current = chosen.square;
  }

  return path;
}

let promptCounter = 1;

export function generateNextPrompt(options: {
  drillType: DrillType;
  pieceFilter: PieceFilter;
  pieceColor: PieceColor;
  allowPawnCaptures: boolean;
  spawnMode: 'respawn' | 'chain';
  previous?: TargetPrompt | null;
}): TargetPrompt {
  const { drillType, pieceFilter, pieceColor, allowPawnCaptures, spawnMode, previous } = options;

  // 1. SQUARE VISION (Chess.com Vision trainer: click the named square)
  if (drillType === 'vision') {
    let target: Square = { file: randomInt(0, 7), rank: randomInt(0, 7) };
    let tries = 0;
    while (previous?.visionSquare && sameSquare(target, previous.visionSquare) && tries < 10) {
      target = { file: randomInt(0, 7), rank: randomInt(0, 7) };
      tries++;
    }
    return {
      id: promptCounter++,
      drillType: 'vision',
      piece: 'P',
      color: pieceColor,
      from: target,
      to: target,
      isCaptureHint: false,
      visionSquare: target,
      spawnedAt: performance.now(),
    };
  }

  // 2. PREMOVE CHAIN (3-step legal route: 1 -> 2 -> 3)
  if (drillType === 'sequence') {
    let piece: PieceType;
    if (pieceFilter === 'ALL') {
      const candidates =
        previous && Math.random() < 0.75
          ? CHAIN_PIECES.filter((p) => p !== previous.piece)
          : CHAIN_PIECES;
      piece = randomChoice(candidates);
    } else {
      piece = pieceFilter;
    }

    let start = piece === 'P'
      ? { file: randomInt(1, 6), rank: pieceColor === 'w' ? randomInt(1, 3) : randomInt(4, 6) }
      : { file: randomInt(0, 7), rank: randomInt(0, 7) };

    let path = buildLegalPath(piece, pieceColor, start, 3, true);
    let attempts = 0;
    while (path.length < 3 && attempts < 12) {
      start = piece === 'P'
        ? { file: randomInt(1, 6), rank: pieceColor === 'w' ? randomInt(1, 3) : randomInt(4, 6) }
        : { file: randomInt(0, 7), rank: randomInt(0, 7) };
      path = buildLegalPath(piece, pieceColor, start, 3, true);
      attempts++;
    }

    return {
      id: promptCounter++,
      drillType: 'sequence',
      piece,
      color: pieceColor,
      from: start,
      to: path[0],
      isCaptureHint: false,
      sequencePath: path,
      sequenceStep: 0,
      spawnedAt: performance.now(),
    };
  }

  // 3. CAPTURE RUSH (piece captures a chain of 3 stationary opposite-color target pieces)
  if (drillType === 'capture_rush') {
    let piece: PieceType;
    if (pieceFilter === 'ALL') {
      piece = randomChoice(CHAIN_PIECES);
    } else {
      piece = pieceFilter;
    }

    const oppColor: PieceColor = pieceColor === 'w' ? 'b' : 'w';
    let start =
      piece === 'P'
        ? { file: randomInt(1, 6), rank: pieceColor === 'w' ? randomInt(1, 3) : randomInt(4, 6) }
        : randomStartSquare(piece, pieceColor);

    let path = buildLegalPath(piece, pieceColor, start, 3, true);
    let attempts = 0;
    while (path.length < 3 && attempts < 12) {
      start =
        piece === 'P'
          ? { file: randomInt(1, 6), rank: pieceColor === 'w' ? randomInt(1, 3) : randomInt(4, 6) }
          : randomStartSquare(piece, pieceColor);
      path = buildLegalPath(piece, pieceColor, start, 3, true);
      attempts++;
    }

    const rushTargets: DecoyPiece[] = path.map((sq, idx) => ({
      id: `rush-${promptCounter}-${idx}`,
      piece: randomChoice(TARGET_DECOYS),
      color: oppColor,
      square: sq,
    }));

    return {
      id: promptCounter++,
      drillType: 'capture_rush',
      piece,
      color: pieceColor,
      from: start,
      to: path[0],
      isCaptureHint: true,
      rushTargets,
      spawnedAt: performance.now(),
    };
  }

  // 4. KNIGHT SPRINT (continuous knight hops across the board)
  if (drillType === 'knight_hops') {
    const from = previous && previous.piece === 'N' ? previous.to : randomStartSquare('N', pieceColor);
    const legal = getLegalTargets('N', pieceColor, from, false);
    const filtered =
      previous && legal.length > 1
        ? legal.filter((t) => !sameSquare(t.square, previous.from))
        : legal;
    const chosen = randomChoice(filtered.length > 0 ? filtered : legal);
    return {
      id: promptCounter++,
      drillType: 'knight_hops',
      piece: 'N',
      color: pieceColor,
      from,
      to: chosen.square,
      isCaptureHint: false,
      spawnedAt: performance.now(),
    };
  }

  // 5. TARGET MOVE (Classic screenshot-matched mode!)
  const canChain =
    spawnMode === 'chain' &&
    previous != null &&
    previous.drillType === 'target' &&
    (pieceFilter === 'ALL' || pieceFilter === previous.piece);

  let piece: PieceType;
  let from: Square;

  if (canChain && previous) {
    piece = previous.piece;
    const promotionRank = pieceColor === 'w' ? 7 : 0;
    if (piece === 'P' && previous.to.rank === promotionRank) {
      from = randomStartSquare('P', pieceColor);
    } else {
      from = previous.to;
    }
  } else {
    if (pieceFilter === 'ALL') {
      const candidates =
        previous && Math.random() < 0.72
          ? ALL_PIECES.filter((p) => p !== previous.piece)
          : ALL_PIECES;
      piece = randomChoice(candidates);
    } else {
      piece = pieceFilter;
    }
    from = randomStartSquare(piece, pieceColor);
  }

  let legal = getLegalTargets(piece, pieceColor, from, allowPawnCaptures);
  if (legal.length === 0) {
    from = randomStartSquare(piece, pieceColor);
    legal = getLegalTargets(piece, pieceColor, from, allowPawnCaptures);
  }

  const filtered =
    previous && legal.length > 1
      ? legal.filter((t) => !sameSquare(t.square, previous.from))
      : legal;
  const pool = filtered.length > 0 ? filtered : legal;

  let chosen: LegalTarget;
  if (piece === 'P' && allowPawnCaptures) {
    const captures = pool.filter((t) => t.isCaptureHint);
    const pushes = pool.filter((t) => !t.isCaptureHint);
    if (captures.length > 0 && pushes.length > 0) {
      chosen = Math.random() < 0.5 ? randomChoice(captures) : randomChoice(pushes);
    } else {
      chosen = randomChoice(pool);
    }
  } else {
    chosen = randomChoice(pool);
  }

  return {
    id: promptCounter++,
    drillType: 'target',
    piece,
    color: pieceColor,
    from,
    to: chosen.square,
    isCaptureHint: chosen.isCaptureHint,
    spawnedAt: performance.now(),
  };
}
