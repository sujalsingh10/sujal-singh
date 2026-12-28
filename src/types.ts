export type PieceType = 'P' | 'N' | 'B' | 'R' | 'Q' | 'K';
export type PieceColor = 'w' | 'b';
export type PieceFilter = 'ALL' | PieceType;
export type PieceStyle = 'neo' | 'wood' | 'classic' | 'minimal';
export type SoundThemeId = 'default' | 'thud' | 'woodland' | 'sfx' | 'piano';
export type CoordinateMode = 'inside' | 'outside' | 'none';
export type NotationMode = 'figurine' | 'text';
export type DrillType = 'target' | 'capture_rush' | 'vision' | 'knight_hops' | 'sequence';
export type GameMode = 'timed' | 'endless';
export type DurationOption = 15 | 30 | 60;
export type SpawnMode = 'respawn' | 'chain';
export type InputMode = 'both' | 'drag';
export type BoardThemeId = 'green' | 'icy_sea' | 'wood' | 'slate' | 'walnut';
export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY';
export type AppView = 'trainer' | 'progress';

export type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'ready' }
  | { kind: 'hit'; label: string }
  | { kind: 'wrong' }
  | { kind: 'try_again' }
  | { kind: 'paused' }
  | { kind: 'done' };

export interface Square {
  file: number; // 0 = a .. 7 = h
  rank: number; // 0 = rank 1 .. 7 = rank 8
}

export interface BoardMove {
  from: Square;
  to: Square;
}

export interface DecoyPiece {
  id: string;
  piece: PieceType;
  color: PieceColor;
  square: Square;
}

export interface TargetPrompt {
  id: number;
  drillType: DrillType;
  piece: PieceType;
  color: PieceColor;
  from: Square;
  to: Square;
  isCaptureHint: boolean;
  spawnedAt: number;
  rushTargets?: DecoyPiece[];
  sequencePath?: Square[];
  sequenceStep?: number;
  visionSquare?: Square;
}

export interface PieceStat {
  hits: number;
  misses: number;
  totalMs: number;
}

export type PieceStatsMap = Record<PieceType, PieceStat>;

export interface DrillSettings {
  drillType: DrillType;
  mode: GameMode;
  duration: DurationOption;
  pieceFilter: PieceFilter;
  pieceStyle: PieceStyle;
  soundTheme: SoundThemeId;
  spawnMode: SpawnMode;
  inputMode: InputMode;
  boardTheme: BoardThemeId;
  pieceColor: PieceColor;
  boardFlipped: boolean;
  coordinateMode: CoordinateMode;
  notationMode: NotationMode;
  showLegalHints: boolean;
  allowPawnCaptures: boolean;
  soundEnabled: boolean;
  boardSize: number;
}

export interface RoundRecord {
  id: string;
  playedAt: string;
  drillType: DrillType;
  mode: GameMode;
  duration: DurationOption | null;
  pieceFilter: PieceFilter;
  spawnMode: SpawnMode;
  inputMode: InputMode;
  score: number;
  misses: number;
  accuracy: number;
  avgMs: number;
  bestStreak: number;
  movesPerSec: number;
  pieceStats: PieceStatsMap;
}

export interface BoardTheme {
  id: BoardThemeId;
  label: string;
  light: string;
  dark: string;
  lightTexture?: string;
  darkTexture?: string;
  border: string;
  coordOnLight: string;
  coordOnDark: string;
  lastMoveLight: string;
  lastMoveDark: string;
  targetFill: string;
  targetBorder: string;
}

export const PIECE_LABELS: Record<PieceType, string> = {
  P: 'Pawn',
  N: 'Knight',
  B: 'Bishop',
  R: 'Rook',
  Q: 'Queen',
  K: 'King',
};

export const DRILL_META: Record<
  DrillType,
  { label: string; shortLabel: string; description: string }
> = {
  target: {
    label: 'Target Move',
    shortLabel: 'Target',
    description: 'Move the piece to the highlighted blue square.',
  },
  capture_rush: {
    label: 'Capture Rush',
    shortLabel: 'Capture',
    description: 'Capture every stationary target piece using legal moves.',
  },
  sequence: {
    label: 'Premove Chain',
    shortLabel: 'Chain 3',
    description: 'Follow the numbered 1 → 2 → 3 legal route without stopping.',
  },
  knight_hops: {
    label: 'Knight Sprint',
    shortLabel: 'Knights',
    description: 'Hop one knight across tricky L-jump targets around the board.',
  },
  vision: {
    label: 'Square Vision',
    shortLabel: 'Vision',
    description: 'Click the exact algebraic square shown in the top bar.',
  },
};

export const PIECE_STYLE_OPTIONS: Array<{ id: PieceStyle; label: string }> = [
  { id: 'neo', label: 'Neo' },
  { id: 'wood', label: 'Wood' },
  { id: 'classic', label: 'Classic' },
  { id: 'minimal', label: 'Minimal' },
];

export const SOUND_THEME_OPTIONS: Array<{ id: SoundThemeId; label: string }> = [
  { id: 'default', label: 'Default' },
  { id: 'thud', label: 'Thud (Deep)' },
  { id: 'woodland', label: 'Woodland' },
  { id: 'sfx', label: 'Crisp SFX' },
  { id: 'piano', label: 'Piano' },
];

export const COORDINATE_OPTIONS: Array<{ id: CoordinateMode; label: string }> = [
  { id: 'inside', label: 'Inside' },
  { id: 'outside', label: 'Outside' },
  { id: 'none', label: 'None' },
];

export const NOTATION_OPTIONS: Array<{ id: NotationMode; label: string }> = [
  { id: 'figurine', label: 'Figurine' },
  { id: 'text', label: 'Text' },
];

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  green: {
    id: 'green',
    label: 'Green',
    light: '#eeeed2',
    dark: '#769656',
    border: '#4f6538',
    coordOnLight: '#769656',
    coordOnDark: '#eeeed2',
    lastMoveLight: '#f6f669',
    lastMoveDark: '#baca44',
    targetFill: '#1d4ed8',
    targetBorder: '#93c5fd',
  },
  icy_sea: {
    id: 'icy_sea',
    label: 'Icy Sea',
    light: '#c3d7e5',
    dark: '#4c7592',
    lightTexture:
      'radial-gradient(ellipse at 22% 18%, rgba(255,255,255,0.48) 0%, transparent 56%), radial-gradient(ellipse at 80% 78%, rgba(162,196,219,0.42) 0%, transparent 52%), linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(120,160,188,0.16) 100%)',
    darkTexture:
      'radial-gradient(ellipse at 28% 24%, rgba(132,175,204,0.26) 0%, transparent 55%), radial-gradient(ellipse at 76% 80%, rgba(29,56,77,0.34) 0%, transparent 56%), linear-gradient(145deg, rgba(96,142,173,0.18) 0%, rgba(36,68,90,0.24) 100%)',
    border: '#35546a',
    coordOnLight: '#4c7592',
    coordOnDark: '#d8e7f2',
    lastMoveLight: '#a6e1f2',
    lastMoveDark: '#3f9ab8',
    targetFill: '#0b4dff',
    targetBorder: '#93c5fd',
  },
  wood: {
    id: 'wood',
    label: 'Wood',
    light: '#f0d9b5',
    dark: '#b58863',
    lightTexture:
      'linear-gradient(108deg, rgba(255,246,230,0.16) 0%, rgba(160,112,68,0.08) 50%, rgba(255,246,230,0.12) 100%)',
    darkTexture:
      'linear-gradient(112deg, rgba(240,210,170,0.08) 0%, rgba(72,42,20,0.18) 52%, rgba(240,210,170,0.06) 100%)',
    border: '#7d5939',
    coordOnLight: '#946c49',
    coordOnDark: '#f4e4c9',
    lastMoveLight: '#cdd26a',
    lastMoveDark: '#aaa23a',
    targetFill: '#0026ff',
    targetBorder: '#7ea2ff',
  },
  slate: {
    id: 'slate',
    label: 'Slate',
    light: '#dee3e6',
    dark: '#8ca2ad',
    border: '#5a6e79',
    coordOnLight: '#6b828e',
    coordOnDark: '#eef2f4',
    lastMoveLight: '#b9d8f2',
    lastMoveDark: '#6ca1cc',
    targetFill: '#0b4dff',
    targetBorder: '#93c5fd',
  },
  walnut: {
    id: 'walnut',
    label: 'Walnut',
    light: '#d8be9e',
    dark: '#7a4d32',
    border: '#52321f',
    coordOnLight: '#7a4d32',
    coordOnDark: '#ebd7bd',
    lastMoveLight: '#d9c66a',
    lastMoveDark: '#9e8537',
    targetFill: '#0040ff',
    targetBorder: '#80a8ff',
  },
};

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;

export function createEmptyPieceStats(): PieceStatsMap {
  return {
    P: { hits: 0, misses: 0, totalMs: 0 },
    N: { hits: 0, misses: 0, totalMs: 0 },
    B: { hits: 0, misses: 0, totalMs: 0 },
    R: { hits: 0, misses: 0, totalMs: 0 },
    Q: { hits: 0, misses: 0, totalMs: 0 },
    K: { hits: 0, misses: 0, totalMs: 0 },
  };
}
