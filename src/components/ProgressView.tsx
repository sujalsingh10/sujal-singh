import { useState } from 'react';
import {
  DRILL_META,
  PIECE_LABELS,
  type DrillType,
  type DurationOption,
  type PieceType,
  type RoundRecord,
} from '../types';
import { ChessPieceSvg } from './ChessPieceSvg';

interface ProgressViewProps {
  history: RoundRecord[];
  onClearHistory: () => void;
  onStartTraining: () => void;
}

const PIECE_ORDER: PieceType[] = ['P', 'N', 'B', 'R', 'Q', 'K'];
const DURATIONS: DurationOption[] = [15, 30, 60];
const DRILL_FILTERS: Array<{ id: 'ALL' | DrillType; label: string }> = [
  { id: 'ALL', label: 'All drills' },
  { id: 'target', label: 'Target' },
  { id: 'capture_rush', label: 'Capture' },
  { id: 'sequence', label: 'Chain 3' },
  { id: 'knight_hops', label: 'Knights' },
  { id: 'vision', label: 'Vision' },
];

export function ProgressView({
  history,
  onClearHistory,
  onStartTraining,
}: ProgressViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [drillFilter, setDrillFilter] = useState<'ALL' | DrillType>('ALL');

  const filteredHistory =
    drillFilter === 'ALL'
      ? history
      : history.filter((r) => (r.drillType ?? 'target') === drillFilter);

  const totalMoves = filteredHistory.reduce((sum, r) => sum + r.score, 0);
  const totalMisses = filteredHistory.reduce((sum, r) => sum + r.misses, 0);
  const totalAttempts = totalMoves + totalMisses;
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalMoves / totalAttempts) * 100) : 0;

  const pieceAggregates = PIECE_ORDER.map((piece) => {
    let hits = 0;
    let misses = 0;
    let totalMs = 0;
    for (const r of filteredHistory) {
      if (r.drillType === 'vision') continue;
      const s = r.pieceStats[piece];
      if (!s) continue;
      hits += s.hits;
      misses += s.misses;
      totalMs += s.totalMs;
    }
    const attempts = hits + misses;
    return {
      piece,
      hits,
      misses,
      accuracy: attempts > 0 ? Math.round((hits / attempts) * 100) : null,
      avgMs: hits > 0 ? Math.round(totalMs / hits) : null,
    };
  });

  if (history.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center animate-panel-in">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f3f1ec]">
          No rounds logged yet
        </h2>
        <p className="mt-3 text-sm sm:text-base text-[#aba59b] max-w-md mx-auto leading-relaxed">
          Complete a timed sprint on the board to track your personal bests, accuracy, and average reaction speed across every drill.
        </p>
        <button
          onClick={onStartTraining}
          className="mt-7 px-6 py-2.5 text-sm font-semibold text-white bg-[#1e6091] hover:bg-[#2472ad] transition-colors rounded-md"
        >
          Go to Trainer
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-6 sm:py-8 animate-panel-in space-y-8">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f3f1ec]">
            Training Progress
          </h2>
          <p className="mt-1 text-sm text-[#a6a095] tabular-nums">
            {filteredHistory.length} {filteredHistory.length === 1 ? 'round' : 'rounds'}
            <span className="mx-2 text-white/25">·</span>
            {totalMoves} accurate hits
            <span className="mx-2 text-white/25">·</span>
            {overallAccuracy}% accuracy
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!confirmClear ? (
            <button
              onClick={() => setConfirmClear(true)}
              className="px-3.5 py-2 text-xs font-medium text-[#c2bbb0] hover:text-[#f87171] border border-white/10 hover:border-red-500/40 rounded-md transition-colors whitespace-nowrap"
            >
              Clear history
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#f87171]">Delete all rounds?</span>
              <button
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-600 rounded-md transition-colors whitespace-nowrap"
              >
                Delete
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="px-3 py-1.5 text-xs font-medium text-[#c2bbb0] hover:text-white rounded-md transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Drill Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#1e1d19] rounded-md w-fit max-w-full overflow-x-auto">
        {DRILL_FILTERS.map((f) => {
          const active = drillFilter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setDrillFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#2e2c26] text-[#f3f1ec]'
                  : 'text-[#9e978b] hover:text-[#e6e2da]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Personal Bests by Duration */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-[#e6e2da]">
          Personal Bests {drillFilter !== 'ALL' ? `(${DRILL_META[drillFilter].label})` : ''}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-white/10 pt-5">
          {DURATIONS.map((dur) => {
            const matching = filteredHistory.filter(
              (r) => r.mode === 'timed' && r.duration === dur
            );
            const best = matching.reduce<RoundRecord | null>(
              (acc, cur) => (!acc || cur.score > acc.score ? cur : acc),
              null
            );
            return (
              <div key={dur} className="space-y-1">
                <p className="text-xs text-[#a6a095] font-medium">{dur}s sprint</p>
                {best ? (
                  <>
                    <p className="font-mono text-3xl font-semibold text-[#f3f1ec] tabular-nums">
                      {best.score}
                      <span className="ml-1.5 text-sm font-sans font-normal text-[#9e978b]">
                        hits
                      </span>
                    </p>
                    <p className="text-xs text-[#9e978b] tabular-nums">
                      {DRILL_META[best.drillType ?? 'target'].shortLabel}
                      <span className="mx-1.5 text-white/25">·</span>
                      {best.accuracy}% acc
                      <span className="mx-1.5 text-white/25">·</span>
                      {best.avgMs} ms avg
                    </p>
                  </>
                ) : (
                  <p className="font-mono text-2xl text-white/25 tabular-nums">—</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Per-Piece Breakdown */}
      {drillFilter !== 'vision' && (
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-[#e6e2da]">
            Speed & Accuracy by Piece
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {pieceAggregates.map((item) => (
              <div
                key={item.piece}
                className="bg-[#1e1d19] border border-white/8 rounded-md p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#c9c3b8]">
                    {PIECE_LABELS[item.piece]}
                  </span>
                  <div className="w-6 h-6">
                    <ChessPieceSvg piece={item.piece} color="w" pieceStyle="neo" className="w-full h-full" />
                  </div>
                </div>
                <p className="font-mono text-xl font-semibold text-[#f3f1ec] tabular-nums">
                  {item.avgMs !== null ? `${item.avgMs} ms` : '—'}
                </p>
                <p className="text-xs text-[#9c9589] tabular-nums">
                  {item.accuracy !== null ? `${item.accuracy}% · ${item.hits} hits` : 'No data'}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Rounds Table */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-[#e6e2da]">Recent Rounds</h3>
        <div className="overflow-x-auto border border-white/8 rounded-md bg-[#1c1b17]">
          <table className="w-full text-left border-collapse min-w-[620px]">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-[#9e978b]">
                <th className="py-3 px-4">When</th>
                <th className="py-3 px-4">Drill</th>
                <th className="py-3 px-4">Timer</th>
                <th className="py-3 px-4">Focus</th>
                <th className="py-3 px-4 text-right">Score</th>
                <th className="py-3 px-4 text-right">Accuracy</th>
                <th className="py-3 px-4 text-right">Avg Speed</th>
                <th className="py-3 px-4 text-right">Streak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 text-sm tabular-nums">
              {filteredHistory.slice(0, 25).map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 px-4 text-[#bdb7ac] whitespace-nowrap">
                    {new Date(r.playedAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-4 text-[#f3f1ec] font-medium whitespace-nowrap">
                    {DRILL_META[r.drillType ?? 'target'].label}
                  </td>
                  <td className="py-3 px-4 text-[#c2bbb0] whitespace-nowrap">
                    {r.mode === 'timed' ? `${r.duration}s` : 'Free'}
                  </td>
                  <td className="py-3 px-4 text-[#bdb7ac] whitespace-nowrap">
                    {r.drillType === 'vision'
                      ? 'Squares'
                      : r.drillType === 'knight_hops'
                      ? 'Knight'
                      : r.pieceFilter === 'ALL'
                      ? 'All pieces'
                      : PIECE_LABELS[r.pieceFilter]}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-[#f3f1ec]">
                    {r.score}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#d4cfc6]">
                    {r.accuracy}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#d4cfc6]">
                    {r.avgMs > 0 ? `${r.avgMs} ms` : '—'}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#d4cfc6]">
                    {r.bestStreak}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
