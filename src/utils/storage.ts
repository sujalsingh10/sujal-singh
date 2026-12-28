import {
  type DrillSettings,
  type DrillType,
  type DurationOption,
  type PieceFilter,
  type RoundRecord,
} from '../types';

const SETTINGS_KEY = 'squaresprint_settings_v4';
const HISTORY_KEY = 'squaresprint_history_v1';
const MAX_HISTORY = 120;

export const DEFAULT_SETTINGS: DrillSettings = {
  drillType: 'target',
  mode: 'timed',
  duration: 30,
  pieceFilter: 'ALL',
  pieceStyle: 'neo',
  soundTheme: 'default',
  spawnMode: 'chain',
  inputMode: 'both',
  boardTheme: 'green',
  pieceColor: 'w',
  boardFlipped: false,
  coordinateMode: 'inside',
  notationMode: 'figurine',
  showLegalHints: false,
  allowPawnCaptures: true,
  soundEnabled: true,
  boardSize: 590,
};

export function loadSettings(): DrillSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DrillSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: DrillSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadHistory(): RoundRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((r) => ({
      ...r,
      drillType: (r as Partial<RoundRecord>).drillType ?? 'target',
    })) as RoundRecord[];
  } catch {
    return [];
  }
}

export function saveRound(record: RoundRecord): RoundRecord[] {
  const existing = loadHistory();
  const next = [record, ...existing].slice(0, MAX_HISTORY);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  return next;
}

export function clearHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function getBestScore(
  history: RoundRecord[],
  duration: DurationOption,
  pieceFilter: PieceFilter,
  drillType: DrillType
): number {
  let best = 0;
  for (const r of history) {
    if (
      r.mode === 'timed' &&
      r.duration === duration &&
      r.drillType === drillType &&
      (drillType === 'vision' || drillType === 'knight_hops' || r.pieceFilter === pieceFilter)
    ) {
      if (r.score > best) best = r.score;
    }
  }
  return best;
}
