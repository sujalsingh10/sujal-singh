import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BOARD_THEMES,
  FILES,
  type BoardMove,
  type BoardThemeId,
  type CoordinateMode,
  type GameState,
  type InputMode,
  type PieceStyle,
  type Square,
  type TargetPrompt,
} from '../types';
import { getLegalTargets, sameSquare, squareKey } from '../utils/chessDrill';
import { ChessPieceSvg } from './ChessPieceSvg';

interface ChessBoardProps {
  prompt: TargetPrompt | null;
  gameState: GameState;
  boardThemeId: BoardThemeId;
  pieceStyle: PieceStyle;
  inputMode: InputMode;
  boardFlipped: boolean;
  coordinateMode: CoordinateMode;
  showLegalHints: boolean;
  allowPawnCaptures: boolean;
  lastMove: BoardMove | null;
  wrongSquare: Square | null;
  wrongToken: number;
  lastHitSquare: Square | null;
  hitToken: number;
  onAttemptMove: (target: Square, wasClickMove: boolean) => void;
  onStartRequest: () => void;
}

interface ArrowAnnotation {
  from: Square;
  to: Square;
}

interface ActiveDragRef {
  pointerId: number;
  startX: number;
  startY: number;
  squareSize: number;
  moved: boolean;
  hoverSq: Square | null;
}

function squareToBoardCoords(sq: Square, flipped: boolean): { col: number; row: number } {
  return {
    col: flipped ? 7 - sq.file : sq.file,
    row: flipped ? sq.rank : 7 - sq.rank,
  };
}

function boardCoordsToSquare(col: number, row: number, flipped: boolean): Square {
  return {
    file: flipped ? 7 - col : col,
    rank: flipped ? row : 7 - row,
  };
}

function buildArrowPath(from: Square, to: Square, flipped: boolean): {
  d: string;
  isKnight: boolean;
} {
  const a = squareToBoardCoords(from, flipped);
  const b = squareToBoardCoords(to, flipped);
  const x1 = a.col + 0.5;
  const y1 = a.row + 0.5;
  const x2 = b.col + 0.5;
  const y2 = b.row + 0.5;

  const dx = Math.abs(b.col - a.col);
  const dy = Math.abs(b.row - a.row);
  const isKnight = (dx === 1 && dy === 2) || (dx === 2 && dy === 1);

  if (isKnight) {
    const cornerX = dx === 2 ? x2 : x1;
    const cornerY = dx === 2 ? y1 : y2;
    const vx = x2 - cornerX;
    const vy = y2 - cornerY;
    const len = Math.hypot(vx, vy) || 1;
    const endX = x2 - (vx / len) * 0.24;
    const endY = y2 - (vy / len) * 0.24;
    return { d: `M ${x1} ${y1} L ${cornerX} ${cornerY} L ${endX} ${endY}`, isKnight: true };
  }

  const vx = x2 - x1;
  const vy = y2 - y1;
  const len = Math.hypot(vx, vy) || 1;
  const ux = vx / len;
  const uy = vy / len;
  return {
    d: `M ${x1 + ux * 0.16} ${y1 + uy * 0.16} L ${x2 - ux * 0.26} ${y2 - uy * 0.26}`,
    isKnight: false,
  };
}

function buildArrowHead(from: Square, to: Square, flipped: boolean): string {
  const a = squareToBoardCoords(from, flipped);
  const b = squareToBoardCoords(to, flipped);
  const x1 = a.col + 0.5;
  const y1 = a.row + 0.5;
  const x2 = b.col + 0.5;
  const y2 = b.row + 0.5;

  const dx = Math.abs(b.col - a.col);
  const dy = Math.abs(b.row - a.row);
  const isKnight = (dx === 1 && dy === 2) || (dx === 2 && dy === 1);

  const origX = isKnight ? (dx === 2 ? x2 : x1) : x1;
  const origY = isKnight ? (dx === 2 ? y1 : y2) : y1;

  const vx = x2 - origX;
  const vy = y2 - origY;
  const len = Math.hypot(vx, vy) || 1;
  const ux = vx / len;
  const uy = vy / len;
  const px = -uy;
  const py = ux;

  const tipX = x2 - ux * 0.04;
  const tipY = y2 - uy * 0.04;
  const baseX = x2 - ux * 0.3;
  const baseY = y2 - uy * 0.3;
  const wing = 0.19;

  return `${tipX},${tipY} ${baseX + px * wing},${baseY + py * wing} ${baseX - px * wing},${baseY - py * wing}`;
}

export const ChessBoard = memo(function ChessBoard({
  prompt,
  gameState,
  boardThemeId,
  pieceStyle,
  inputMode,
  boardFlipped,
  coordinateMode,
  showLegalHints,
  allowPawnCaptures,
  lastMove,
  wrongSquare,
  wrongToken,
  lastHitSquare,
  hitToken,
  onAttemptMove,
  onStartRequest,
}: ChessBoardProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragLayerRef = useRef<HTMLDivElement | null>(null);
  const hoverRingRef = useRef<HTMLDivElement | null>(null);
  const originPieceRef = useRef<HTMLDivElement | null>(null);
  const activeDragRef = useRef<ActiveDragRef | null>(null);
  const boardRectRef = useRef<DOMRect | null>(null);
  const rightDragStartRef = useRef<Square | null>(null);

  const [selected, setSelected] = useState(false);
  const [clickHover, setClickHover] = useState<Square | null>(null);
  const [arrows, setArrows] = useState<ArrowAnnotation[]>([]);
  const [markedSquares, setMarkedSquares] = useState<Set<string>>(() => new Set());

  // Latest prop refs so global drag listeners NEVER re-subscribe or trigger React renders
  const latestRef = useRef({
    prompt,
    inputMode,
    boardFlipped,
    onAttemptMove,
  });
  latestRef.current = { prompt, inputMode, boardFlipped, onAttemptMove };

  const theme = BOARD_THEMES[boardThemeId];
  const isVision = prompt?.drillType === 'vision';
  const isPlayable = gameState === 'PLAYING' && prompt !== null;

  const displayRanks = useMemo(
    () => (boardFlipped ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0]),
    [boardFlipped]
  );
  const displayFiles = useMemo(
    () => (boardFlipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]),
    [boardFlipped]
  );

  // Immediately hide GPU drag layer & hover ring via DOM refs (zero render lag)
  const hideDragVisuals = useCallback(() => {
    if (dragLayerRef.current) {
      dragLayerRef.current.style.opacity = '0';
      dragLayerRef.current.style.transform = 'translate3d(-9999px, -9999px, 0)';
    }
    if (hoverRingRef.current) {
      hoverRingRef.current.style.opacity = '0';
    }
    if (originPieceRef.current) {
      originPieceRef.current.style.opacity = '1';
    }
    document.body.style.cursor = '';
  }, []);

  // Reset visual drag & selection on prompt change or pause/stop
  useEffect(() => {
    activeDragRef.current = null;
    boardRectRef.current = null;
    hideDragVisuals();
    setSelected(false);
    setClickHover(null);
  }, [prompt?.id, prompt?.sequenceStep, gameState, hideDragVisuals]);

  useEffect(() => {
    if (gameState !== 'PLAYING') {
      setArrows([]);
      setMarkedSquares(new Set());
    }
  }, [gameState]);

  const getSquareFromRect = useCallback(
    (clientX: number, clientY: number, rect: DOMRect, flipped: boolean): Square | null => {
      const relX = clientX - rect.left;
      const relY = clientY - rect.top;
      if (relX < 0 || relY < 0 || relX >= rect.width || relY >= rect.height) {
        return null;
      }
      const col = Math.floor((relX / rect.width) * 8);
      const row = Math.floor((relY / rect.height) * 8);
      if (col < 0 || col > 7 || row < 0 || row > 7) return null;
      return boardCoordsToSquare(col, row, flipped);
    },
    []
  );

  // Attach global pointermove/pointerup ONCE for ultra-smooth zero-render dragging
  useEffect(() => {
    const handleMove = (e: PointerEvent) => {
      const drag = activeDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;

      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (dist > 5) drag.moved = true;

      // Directly update GPU-composited floating piece position (0 React re-renders!)
      const half = drag.squareSize * 0.56;
      if (dragLayerRef.current) {
        dragLayerRef.current.style.transform = `translate3d(${e.clientX - half}px, ${e.clientY - half}px, 0)`;
      }

      const rect = boardRectRef.current;
      if (rect && hoverRingRef.current) {
        const nextSq = getSquareFromRect(e.clientX, e.clientY, rect, latestRef.current.boardFlipped);
        if (!sameSquare(nextSq, drag.hoverSq)) {
          drag.hoverSq = nextSq;
          if (nextSq) {
            const { col, row } = squareToBoardCoords(nextSq, latestRef.current.boardFlipped);
            hoverRingRef.current.style.opacity = '1';
            hoverRingRef.current.style.transform = `translate3d(${col * 100}%, ${row * 100}%, 0)`;
          } else {
            hoverRingRef.current.style.opacity = '0';
          }
        }
      }
    };

    const handleUp = (e: PointerEvent) => {
      const drag = activeDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;

      const rect = boardRectRef.current ?? boardRef.current?.getBoundingClientRect() ?? null;
      const { prompt: curPrompt, inputMode: curInputMode, boardFlipped: curFlipped, onAttemptMove: curAttempt } =
        latestRef.current;

      activeDragRef.current = null;
      boardRectRef.current = null;
      hideDragVisuals();

      if (!rect || !curPrompt) return;

      const dropSq = getSquareFromRect(e.clientX, e.clientY, rect, curFlipped);
      const wasDragged = drag.moved || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5;

      if (!dropSq) return;

      if (sameSquare(dropSq, curPrompt.from)) {
        if (curInputMode === 'both') {
          setSelected((prev) => (wasDragged ? false : !prev));
        }
        return;
      }

      setSelected(false);
      setClickHover(null);
      curAttempt(dropSq, false);
    };

    const handleCancel = (e: PointerEvent) => {
      const drag = activeDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      activeDragRef.current = null;
      boardRectRef.current = null;
      hideDragVisuals();
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
      document.body.style.cursor = '';
    };
  }, [getSquareFromRect, hideDragVisuals]);

  const legalHintKeys = useMemo(() => {
    if (!showLegalHints || !prompt || isVision) return new Set<string>();
    const list = getLegalTargets(prompt.piece, prompt.color, prompt.from, allowPawnCaptures);
    return new Set(list.map((t) => squareKey(t.square)));
  }, [showLegalHints, prompt, isVision, allowPawnCaptures]);

  const handleRightUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 2 || !rightDragStartRef.current) return;
      const startSq = rightDragStartRef.current;
      rightDragStartRef.current = null;
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return;
      const endSq = getSquareFromRect(e.clientX, e.clientY, rect, boardFlipped);
      if (!endSq) return;

      if (sameSquare(startSq, endSq)) {
        const key = squareKey(startSq);
        setMarkedSquares((prev) => {
          const next = new Set(prev);
          if (next.has(key)) next.delete(key);
          else next.add(key);
          return next;
        });
      } else {
        setArrows((prev) => {
          const exists = prev.findIndex(
            (a) => sameSquare(a.from, startSq) && sameSquare(a.to, endSq)
          );
          if (exists >= 0) {
            return prev.filter((_, idx) => idx !== exists);
          }
          return [...prev, { from: startSq, to: endSq }];
        });
      }
    },
    [boardFlipped, getSquareFromRect]
  );

  const handleSquarePointerDown = (sq: Square, e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 2) {
      e.preventDefault();
      if (activeDragRef.current) {
        activeDragRef.current = null;
        boardRectRef.current = null;
        hideDragVisuals();
        setSelected(false);
        return;
      }
      rightDragStartRef.current = sq;
      return;
    }

    if (e.button !== 0) return;

    if (arrows.length > 0 || markedSquares.size > 0) {
      setArrows([]);
      setMarkedSquares(new Set());
    }

    if (gameState === 'TITLE_MENU') {
      onStartRequest();
      return;
    }

    if (!isPlayable || !prompt) return;

    if (isVision) {
      e.preventDefault();
      onAttemptMove(sq, true);
      return;
    }

    // Grab the active piece -> immediately promote GPU layer with ZERO React state updates
    if (sameSquare(sq, prompt.from)) {
      e.preventDefault();
      const el = boardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const squareSize = rect.width / 8;
      boardRectRef.current = rect;
      activeDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        squareSize,
        moved: false,
        hoverSq: sq,
      };

      const size = squareSize * 1.12;
      const half = size * 0.5;
      if (dragLayerRef.current) {
        dragLayerRef.current.style.width = `${size}px`;
        dragLayerRef.current.style.height = `${size}px`;
        dragLayerRef.current.style.transform = `translate3d(${e.clientX - half}px, ${e.clientY - half}px, 0)`;
        dragLayerRef.current.style.opacity = '1';
      }
      if (hoverRingRef.current) {
        const { col, row } = squareToBoardCoords(sq, boardFlipped);
        hoverRingRef.current.style.transform = `translate3d(${col * 100}%, ${row * 100}%, 0)`;
        hoverRingRef.current.style.opacity = '1';
      }
      if (originPieceRef.current) {
        originPieceRef.current.style.opacity = '0.2';
      }
      document.body.style.cursor = 'grabbing';
      return;
    }

    if (inputMode === 'both' && selected) {
      e.preventDefault();
      setSelected(false);
      setClickHover(null);
      onAttemptMove(sq, true);
      return;
    }

    setSelected(false);
    setClickHover(null);
  };

  const sequenceArrows = useMemo(() => {
    if (!isPlayable || prompt?.drillType !== 'sequence' || !prompt.sequencePath) return [];
    const step = prompt.sequenceStep ?? 0;
    const pts = [prompt.from, ...prompt.sequencePath.slice(step)];
    const segs: Array<{ from: Square; to: Square; active: boolean }> = [];
    for (let i = 0; i < pts.length - 1; i++) {
      segs.push({ from: pts[i], to: pts[i + 1], active: i === 0 });
    }
    return segs;
  }, [isPlayable, prompt]);

  const sequenceNumbers = useMemo(() => {
    const map = new Map<string, { num: number; isCurrent: boolean }>();
    if (!isPlayable || prompt?.drillType !== 'sequence' || !prompt.sequencePath) return map;
    const step = prompt.sequenceStep ?? 0;
    prompt.sequencePath.forEach((sq, idx) => {
      if (idx >= step) {
        map.set(squareKey(sq), { num: idx + 1, isCurrent: idx === step });
      }
    });
    return map;
  }, [isPlayable, prompt]);

  const rushPieceMap = useMemo(() => {
    const map = new Map<string, NonNullable<TargetPrompt['rushTargets']>[number]>();
    if (!isPlayable || prompt?.drillType !== 'capture_rush' || !prompt.rushTargets) return map;
    for (const item of prompt.rushTargets) {
      map.set(squareKey(item.square), item);
    }
    return map;
  }, [isPlayable, prompt]);

  const revealVisionTarget = isVision && wrongSquare !== null && prompt?.visionSquare;
  const showInsideCoords = coordinateMode === 'inside';
  const showOutsideCoords = coordinateMode === 'outside';

  return (
    <div className="relative w-full select-none">
      <div
        className={`grid w-full ${
          showOutsideCoords ? 'grid-cols-[20px_1fr] gap-x-1.5 gap-y-1' : 'grid-cols-1'
        }`}
      >
        {showOutsideCoords && (
          <div className="grid grid-rows-8 items-center justify-items-center text-[11px] font-sans font-semibold text-[#a8a298] leading-none">
            {displayRanks.map((rank) => (
              <span key={`out-rank-${rank}`}>{rank + 1}</span>
            ))}
          </div>
        )}

        <div className="relative w-full aspect-square">
          <div
            ref={boardRef}
            onContextMenu={(e) => e.preventDefault()}
            onPointerUp={handleRightUp}
            className={`relative grid grid-cols-8 grid-rows-8 w-full h-full overflow-hidden touch-none rounded-[4px] ${
              wrongSquare ? 'animate-wrong-shake' : ''
            }`}
            style={{
              boxShadow: '0 20px 48px -18px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255,255,255,0.06)',
              contain: 'layout style paint',
            }}
            role="grid"
            aria-label="Chess mouse training board"
          >
            {displayRanks.map((rank, rowIdx) =>
              displayFiles.map((file, colIdx) => {
                const sq: Square = { file, rank };
                const key = squareKey(sq);
                const isLight = (file + rank) % 2 === 1;
                const isOrigin = isPlayable && !isVision && sameSquare(sq, prompt?.from);
                const isTarget = isPlayable && !isVision && sameSquare(sq, prompt?.to);
                const isLastMoveSq =
                  !isVision &&
                  lastMove !== null &&
                  (sameSquare(sq, lastMove.from) || sameSquare(sq, lastMove.to));
                const isWrong = wrongSquare !== null && sameSquare(sq, wrongSquare);
                const isLastHit = lastHitSquare !== null && sameSquare(sq, lastHitSquare);
                const isClickHovered =
                  !isVision && inputMode === 'both' && selected && sameSquare(sq, clickHover);
                const isMarked = markedSquares.has(key);
                const rushDecoy = rushPieceMap.get(key);
                const seqMeta = sequenceNumbers.get(key);
                const isLegalDot =
                  isPlayable &&
                  !isVision &&
                  showLegalHints &&
                  !isTarget &&
                  !isOrigin &&
                  !rushDecoy &&
                  legalHintKeys.has(key);

                const showRankLabel = showInsideCoords && colIdx === 0;
                const showFileLabel = showInsideCoords && rowIdx === 7;
                const coordColor = isLight ? theme.coordOnLight : theme.coordOnDark;

                let bgColor = isLight ? theme.light : theme.dark;
                let bgImage = isLight ? theme.lightTexture : theme.darkTexture;
                if (isLastMoveSq && !isTarget) {
                  bgColor = isLight ? theme.lastMoveLight : theme.lastMoveDark;
                  bgImage = undefined;
                }
                if (isTarget && prompt?.drillType !== 'capture_rush') {
                  bgColor = theme.targetFill;
                  bgImage = undefined;
                }
                if (seqMeta && !seqMeta.isCurrent) {
                  bgColor = isLight ? '#b8d3f2' : '#4a6fa5';
                  bgImage = undefined;
                }

                const isCaptureActive =
                  (isTarget && prompt?.drillType === 'capture_rush') ||
                  (rushDecoy !== undefined && sameSquare(rushDecoy.square, prompt?.to));

                return (
                  <div
                    key={`${file}-${rank}`}
                    role="gridcell"
                    aria-label={`${FILES[file]}${rank + 1}${isTarget ? ' target square' : ''}${isOrigin ? ' active piece' : ''}`}
                    onPointerDown={(e) => handleSquarePointerDown(sq, e)}
                    onPointerEnter={() => {
                      if (inputMode === 'both' && selected && !activeDragRef.current && !isVision) {
                        setClickHover(sq);
                      }
                    }}
                    className={`relative flex items-center justify-center ${
                      isOrigin
                        ? 'cursor-grab'
                        : isVision && isPlayable
                        ? 'cursor-crosshair'
                        : inputMode === 'both' && selected
                        ? 'cursor-pointer'
                        : gameState === 'TITLE_MENU'
                        ? 'cursor-pointer'
                        : 'cursor-default'
                    }`}
                    style={{
                      backgroundColor: bgColor,
                      backgroundImage: bgImage,
                      boxShadow:
                        boardThemeId === 'wood' && !isTarget
                          ? `inset 0 0 0 1px ${theme.border}42`
                          : isTarget && prompt?.drillType !== 'capture_rush'
                          ? `inset 0 0 0 1px ${theme.targetBorder}`
                          : undefined,
                    }}
                  >
                    {isMarked && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{ backgroundColor: 'rgba(235, 97, 80, 0.72)' }}
                      />
                    )}

                    {isOrigin && selected && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{ backgroundColor: 'rgba(246, 246, 105, 0.5)' }}
                      />
                    )}

                    {isTarget && prompt?.drillType !== 'capture_rush' && (
                      <div
                        key={`target-${prompt?.id}-${prompt?.sequenceStep ?? 0}`}
                        className="absolute inset-0 pointer-events-none animate-target-pop"
                      >
                        {prompt?.isCaptureHint && (
                          <>
                            <span className="absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-white/80" />
                            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-white/80" />
                            <span className="absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-white/80" />
                            <span className="absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-white/80" />
                          </>
                        )}
                      </div>
                    )}

                    {isCaptureActive && (
                      <div
                        key={`cap-${prompt?.id}-${rushDecoy?.id ?? 'x'}`}
                        className="absolute inset-[5%] rounded-full pointer-events-none animate-target-pop"
                        style={{
                          border: '4px solid rgba(29, 78, 216, 0.92)',
                          boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.65)',
                        }}
                      />
                    )}

                    {seqMeta && (
                      <span
                        className={`absolute font-mono font-bold leading-none pointer-events-none z-10 ${
                          seqMeta.isCurrent
                            ? 'text-xl sm:text-2xl text-white'
                            : 'text-base sm:text-lg text-[#0f2544]'
                        }`}
                      >
                        {seqMeta.num}
                      </span>
                    )}

                    {revealVisionTarget && sameSquare(sq, prompt?.visionSquare) && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          backgroundColor: 'rgba(29, 78, 216, 0.52)',
                          boxShadow: 'inset 0 0 0 3px #93c5fd',
                        }}
                      />
                    )}

                    {isLegalDot && (
                      <span
                        className="w-[28%] h-[28%] rounded-full pointer-events-none"
                        style={{ backgroundColor: 'rgba(0, 0, 0, 0.16)' }}
                      />
                    )}

                    {isClickHovered && (
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{ boxShadow: 'inset 0 0 0 4px rgba(255, 255, 255, 0.82)' }}
                      />
                    )}

                    {isWrong && (
                      <div
                        key={`wrong-${wrongToken}`}
                        className="absolute inset-0 pointer-events-none animate-miss-flash z-20"
                        style={{
                          backgroundColor: 'rgba(220, 38, 38, 0.72)',
                          boxShadow: 'inset 0 0 0 3px #fecaca',
                        }}
                      />
                    )}

                    {isLastHit && (
                      <div
                        key={`hit-${hitToken}`}
                        className="absolute inset-1 rounded-sm pointer-events-none animate-hit-pulse z-20"
                        style={{ border: '3px solid rgba(52, 211, 153, 0.92)' }}
                      />
                    )}

                    {rushDecoy && (
                      <div
                        className={`w-[82%] h-[82%] flex items-center justify-center pointer-events-none ${
                          isCaptureActive ? 'scale-100 opacity-100' : 'scale-90 opacity-60'
                        }`}
                      >
                        <ChessPieceSvg
                          piece={rushDecoy.piece}
                          color={rushDecoy.color}
                          pieceStyle={pieceStyle}
                          className="w-full h-full"
                        />
                      </div>
                    )}

                    {showRankLabel && (
                      <span
                        className="absolute top-[3px] left-[4px] text-[10px] sm:text-[11px] font-sans font-bold leading-none pointer-events-none"
                        style={{
                          color:
                            isTarget && prompt?.drillType !== 'capture_rush'
                              ? 'rgba(255,255,255,0.9)'
                              : isLastMoveSq
                              ? '#4a4e15'
                              : coordColor,
                        }}
                      >
                        {rank + 1}
                      </span>
                    )}
                    {showFileLabel && (
                      <span
                        className="absolute bottom-[3px] right-[4px] text-[10px] sm:text-[11px] font-sans font-bold leading-none pointer-events-none"
                        style={{
                          color:
                            isTarget && prompt?.drillType !== 'capture_rush'
                              ? 'rgba(255,255,255,0.9)'
                              : isLastMoveSq
                              ? '#4a4e15'
                              : coordColor,
                        }}
                      >
                        {FILES[file]}
                      </span>
                    )}

                    {isOrigin && prompt && (
                      <div
                        ref={originPieceRef}
                        className="w-[88%] h-[88%] flex items-center justify-center pointer-events-none"
                      >
                        <ChessPieceSvg
                          piece={prompt.piece}
                          color={prompt.color}
                          pieceStyle={pieceStyle}
                          className="w-full h-full"
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Single GPU-composited hover lock ring moved directly via ref (0 React renders!) */}
            <div
              ref={hoverRingRef}
              className="absolute top-0 left-0 w-[12.5%] h-[12.5%] pointer-events-none z-20 will-change-transform"
              style={{
                opacity: 0,
                boxShadow: 'inset 0 0 0 4px rgba(255, 255, 255, 0.84)',
              }}
            />

            {/* SVG Overlay Layer */}
            <svg
              viewBox="0 0 8 8"
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
              aria-hidden="true"
            >
              {sequenceArrows.map((seg, i) => {
                const { d } = buildArrowPath(seg.from, seg.to, boardFlipped);
                return (
                  <path
                    key={`seq-${i}`}
                    d={d}
                    fill="none"
                    stroke={seg.active ? 'rgba(29, 78, 216, 0.72)' : 'rgba(59, 130, 246, 0.42)'}
                    strokeWidth={seg.active ? 0.1 : 0.07}
                    strokeDasharray={seg.active ? 'none' : '0.18 0.14'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                );
              })}

              {arrows.map((arrow, i) => {
                const { d } = buildArrowPath(arrow.from, arrow.to, boardFlipped);
                const headPoints = buildArrowHead(arrow.from, arrow.to, boardFlipped);
                return (
                  <g key={`arrow-${i}`} opacity="0.82">
                    <path
                      d={d}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="0.16"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <polygon points={headPoints} fill="#f59e0b" />
                  </g>
                );
              })}
            </svg>

            {gameState === 'PAUSED' && (
              <div className="absolute inset-0 bg-[#161512]/78 flex flex-col items-center justify-center gap-3 z-30">
                <p className="font-display text-2xl font-semibold text-[#f3f1ec] tracking-tight">
                  Paused
                </p>
                <p className="text-sm text-[#c7c2b8]">Press Esc or Resume to continue</p>
              </div>
            )}
          </div>
        </div>

        {showOutsideCoords && (
          <>
            <span aria-hidden="true" />
            <div className="grid grid-cols-8 items-center justify-items-center text-[11px] font-sans font-semibold text-[#a8a298] leading-none pt-0.5">
              {displayFiles.map((file) => (
                <span key={`out-file-${file}`}>{FILES[file]}</span>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Persistent GPU-composited floating drag layer updated strictly via DOM refs (120fps) */}
      <div
        ref={dragLayerRef}
        className="fixed top-0 left-0 pointer-events-none z-50 will-change-transform"
        style={{
          opacity: 0,
          transform: 'translate3d(-9999px, -9999px, 0)',
          width: '72px',
          height: '72px',
        }}
      >
        {prompt && !isVision && (
          <ChessPieceSvg
            piece={prompt.piece}
            color={prompt.color}
            pieceStyle={pieceStyle}
            className="w-full h-full"
          />
        )}
      </div>
    </div>
  );
});
