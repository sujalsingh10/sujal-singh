import {
  DRILL_META,
  PIECE_LABELS,
  type PieceType,
  type RoundRecord,
} from '../types';
import { ChessPieceSvg } from './ChessPieceSvg';

interface RoundSummaryProps {
  record: RoundRecord;
  isNewBest: boolean;
  onPlayAgain: () => void;
  onViewProgress: () => void;
}

const PIECE_ORDER: PieceType[] = ['P', 'N', 'B', 'R', 'Q', 'K'];

export function RoundSummary({
  record,
  isNewBest,
  onPlayAgain,
  onViewProgress,
}: RoundSummaryProps) {
  const activePieces =
    record.drillType === 'vision'
      ? []
      : PIECE_ORDER.filter((p) => {
          const stat = record.pieceStats[p];
          return stat.hits > 0 || stat.misses > 0;
        });

  return (
    <div className="w-full bg-[#1e1d19] border border-white/12 rounded-md p-6 sm:p-7 animate-panel-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-[#a8a298]">
            {DRILL_META[record.drillType]?.label ?? 'Target Move'}
            <span className="mx-2 text-white/25">·</span>
            {record.mode === 'timed' ? `${record.duration}s sprint complete` : 'Session complete'}
            {isNewBest && (
              <>
                <span className="mx-2 text-white/25">·</span>
                <span className="text-[#fbbf24]">New personal best</span>
              </>
            )}
          </p>
          <h3 className="mt-1 font-mono text-4xl font-bold text-[#f3f1ec] tabular-nums">
            {record.score}
            <span className="ml-2 font-sans text-lg font-medium text-[#9e978b]">
              {record.score === 1 ? 'hit' : 'hits'}
            </span>
          </h3>
        </div>
        <div className="text-right tabular-nums">
          <p className="text-xs text-[#a8a298]">Pace</p>
          <p className="font-mono text-xl font-semibold text-[#f3f1ec]">
            {record.movesPerSec.toFixed(2)}/s
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
        <div>
          <p className="text-xs text-[#9e978b]">Accuracy</p>
          <p className="mt-0.5 font-mono text-xl font-semibold text-[#f3f1ec]">
            {record.accuracy}%
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9e978b]">Avg speed</p>
          <p className="mt-0.5 font-mono text-xl font-semibold text-[#f3f1ec]">
            {record.avgMs > 0 ? `${record.avgMs} ms` : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9e978b]">Best streak</p>
          <p className="mt-0.5 font-mono text-xl font-semibold text-[#f3f1ec]">
            {record.bestStreak}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9e978b]">Errors</p>
          <p className="mt-0.5 font-mono text-xl font-semibold text-[#f3f1ec]">
            {record.misses}
          </p>
        </div>
      </div>

      {activePieces.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <p className="text-xs font-medium text-[#a8a298]">By piece</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {activePieces.map((piece) => {
              const s = record.pieceStats[piece];
              const attempts = s.hits + s.misses;
              const acc = attempts > 0 ? Math.round((s.hits / attempts) * 100) : 0;
              const avg = s.hits > 0 ? Math.round(s.totalMs / s.hits) : 0;
              return (
                <div
                  key={piece}
                  className="flex items-center justify-between gap-2 px-3 py-2 bg-white/[0.04] rounded-md text-xs tabular-nums"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-5 h-5 shrink-0">
                      <ChessPieceSvg piece={piece} color="w" pieceStyle="neo" className="w-full h-full" />
                    </div>
                    <span className="text-[#e6e2da] truncate">{PIECE_LABELS[piece]}</span>
                  </div>
                  <span className="font-mono text-[#c2bbb0] shrink-0">
                    {avg > 0 ? `${avg}ms` : `${acc}%`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          onClick={onPlayAgain}
          className="flex-1 min-w-[140px] px-5 py-2.5 text-sm font-semibold text-white bg-[#1e6091] hover:bg-[#2472ad] transition-colors rounded-md"
        >
          Play Again
        </button>
        <button
          onClick={onViewProgress}
          className="px-4 py-2.5 text-sm font-medium text-[#d4cfc6] hover:text-white border border-white/12 hover:border-white/25 transition-colors rounded-md whitespace-nowrap"
        >
          View Progress
        </button>
      </div>

      <p className="text-xs text-[#8f897e]">
        Press Space or Enter to start another round immediately.
      </p>
    </div>
  );
}
