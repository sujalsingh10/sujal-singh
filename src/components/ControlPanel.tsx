import { memo } from 'react';
import { FlipVertical2, Settings, Volume2, VolumeX } from 'lucide-react';
import {
  BOARD_THEMES,
  DRILL_META,
  PIECE_LABELS,
  PIECE_STYLE_OPTIONS,
  SOUND_THEME_OPTIONS,
  type BoardThemeId,
  type DrillSettings,
  type DrillType,
  type DurationOption,
  type PieceFilter,
  type PieceType,
} from '../types';
import { ChessPieceSvg } from './ChessPieceSvg';

interface ControlPanelProps {
  settings: DrillSettings;
  onUpdate: <K extends keyof DrillSettings>(key: K, value: DrillSettings[K]) => void;
  onOpenSettings: () => void;
  bestScore: number;
  accuracy: number;
  avgMs: number;
  streak: number;
  misses: number;
  isPlaying: boolean;
  onPauseToggle: () => void;
  onFinishEndless: () => void;
}

const DRILL_ORDER: DrillType[] = ['target', 'capture_rush', 'sequence', 'knight_hops', 'vision'];
const DURATIONS: DurationOption[] = [15, 30, 60];
const PIECE_FILTERS: Array<{ value: PieceFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'P', label: 'P' },
  { value: 'N', label: 'N' },
  { value: 'B', label: 'B' },
  { value: 'R', label: 'R' },
  { value: 'Q', label: 'Q' },
  { value: 'K', label: 'K' },
];
const THEME_IDS: BoardThemeId[] = ['green', 'icy_sea', 'wood', 'slate', 'walnut'];

export const ControlPanel = memo(function ControlPanel({
  settings,
  onUpdate,
  onOpenSettings,
  bestScore,
  accuracy,
  avgMs,
  streak,
  misses,
  isPlaying,
  onPauseToggle,
  onFinishEndless,
}: ControlPanelProps) {
  const showPiecePicker = settings.drillType !== 'vision' && settings.drillType !== 'knight_hops';
  const showSpawnPicker = settings.drillType === 'target';
  const showInputPicker = settings.drillType !== 'vision';

  return (
    <aside className="w-full lg:w-[330px] shrink-0 space-y-5">
      {/* Live session metrics */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 pb-4 border-b border-white/10 tabular-nums">
        <div>
          <p className="text-xs text-[#9e978b]">
            {settings.mode === 'timed' ? `Best (${settings.duration}s)` : 'Streak'}
          </p>
          <p className="mt-0.5 font-mono text-2xl font-semibold text-[#f3f1ec]">
            {settings.mode === 'timed' ? bestScore : streak}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9e978b]">Accuracy</p>
          <p className="mt-0.5 font-mono text-2xl font-semibold text-[#f3f1ec]">
            {accuracy}%
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9e978b]">Avg speed</p>
          <p className="mt-0.5 font-mono text-lg font-medium text-[#e3dfd6]">
            {avgMs > 0 ? `${avgMs} ms` : '—'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#9e978b]">
            {settings.mode === 'timed' ? 'Streak / Miss' : 'Errors'}
          </p>
          <p className="mt-0.5 font-mono text-lg font-medium text-[#e3dfd6]">
            {settings.mode === 'timed' ? `${streak} / ${misses}` : misses}
          </p>
        </div>
      </div>

      {/* Drill Type */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#aba59b]">Drill</span>
          <span className="text-xs text-[#857f74]">{DRILL_META[settings.drillType].label}</span>
        </div>
        <div className="grid grid-cols-5 gap-1 p-1 bg-[#1e1d19] rounded-md">
          {DRILL_ORDER.map((dt) => {
            const active = settings.drillType === dt;
            return (
              <button
                key={dt}
                onClick={() => onUpdate('drillType', dt)}
                title={DRILL_META[dt].description}
                className={`py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap truncate px-1 ${
                  active
                    ? 'bg-[#2e2c26] text-[#f3f1ec]'
                    : 'text-[#9e978b] hover:text-[#e6e2da]'
                }`}
              >
                {DRILL_META[dt].shortLabel}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#8f897e] leading-snug">
          {DRILL_META[settings.drillType].description}
        </p>
      </div>

      {/* Timer / Mode */}
      <div className="space-y-2">
        <span className="block text-xs font-medium text-[#aba59b]">Timer</span>
        <div className="grid grid-cols-4 gap-1 p-1 bg-[#1e1d19] rounded-md">
          {DURATIONS.map((dur) => {
            const active = settings.mode === 'timed' && settings.duration === dur;
            return (
              <button
                key={dur}
                onClick={() => {
                  onUpdate('mode', 'timed');
                  onUpdate('duration', dur);
                }}
                className={`py-1.5 text-xs font-mono font-semibold rounded transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2e2c26] text-[#f3f1ec]'
                    : 'text-[#9e978b] hover:text-[#e6e2da]'
                }`}
              >
                {dur}s
              </button>
            );
          })}
          <button
            onClick={() => onUpdate('mode', 'endless')}
            className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              settings.mode === 'endless'
                ? 'bg-[#2e2c26] text-[#f3f1ec]'
                : 'text-[#9e978b] hover:text-[#e6e2da]'
            }`}
          >
            Free
          </button>
        </div>
      </div>

      {/* Piece Focus */}
      {showPiecePicker && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#aba59b]">Piece Focus</span>
            <span className="text-xs text-[#857f74]">
              {settings.pieceFilter === 'ALL' ? 'All pieces' : PIECE_LABELS[settings.pieceFilter]}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1 p-1 bg-[#1e1d19] rounded-md">
            {PIECE_FILTERS.map((item) => {
              const active = settings.pieceFilter === item.value;
              return (
                <button
                  key={item.value}
                  onClick={() => onUpdate('pieceFilter', item.value)}
                  title={item.value === 'ALL' ? 'All pieces' : PIECE_LABELS[item.value]}
                  aria-label={item.value === 'ALL' ? 'All pieces' : PIECE_LABELS[item.value]}
                  className={`h-9 flex items-center justify-center rounded transition-colors ${
                    active
                      ? 'bg-[#2e2c26] text-[#f3f1ec]'
                      : 'text-[#9e978b] hover:text-[#e6e2da]'
                  }`}
                >
                  {item.value === 'ALL' ? (
                    <span className="text-xs font-semibold">All</span>
                  ) : (
                    <div className="w-6 h-6">
                      <ChessPieceSvg
                        piece={item.value as PieceType}
                        color={settings.pieceColor}
                        pieceStyle={settings.pieceStyle}
                        className="w-full h-full"
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Spawning & Input */}
      {(showSpawnPicker || showInputPicker) && (
        <div className={`grid gap-3 ${showSpawnPicker && showInputPicker ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {showSpawnPicker && (
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#aba59b]">Spawning</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#1e1d19] rounded-md">
                <button
                  onClick={() => onUpdate('spawnMode', 'chain')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    settings.spawnMode === 'chain'
                      ? 'bg-[#2e2c26] text-[#f3f1ec]'
                      : 'text-[#9e978b] hover:text-[#e6e2da]'
                  }`}
                >
                  Chain
                </button>
                <button
                  onClick={() => onUpdate('spawnMode', 'respawn')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    settings.spawnMode === 'respawn'
                      ? 'bg-[#2e2c26] text-[#f3f1ec]'
                      : 'text-[#9e978b] hover:text-[#e6e2da]'
                  }`}
                >
                  Random
                </button>
              </div>
            </div>
          )}

          {showInputPicker && (
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#aba59b]">Input</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#1e1d19] rounded-md">
                <button
                  onClick={() => onUpdate('inputMode', 'both')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    settings.inputMode === 'both'
                      ? 'bg-[#2e2c26] text-[#f3f1ec]'
                      : 'text-[#9e978b] hover:text-[#e6e2da]'
                  }`}
                >
                  Both
                </button>
                <button
                  onClick={() => onUpdate('inputMode', 'drag')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    settings.inputMode === 'drag'
                      ? 'bg-[#2e2c26] text-[#f3f1ec]'
                      : 'text-[#9e978b] hover:text-[#e6e2da]'
                  }`}
                >
                  Drag
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Piece Style */}
      {settings.drillType !== 'vision' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#aba59b]">Pieces</span>
            <div className="flex items-center gap-1 text-xs">
              <button
                onClick={() => onUpdate('pieceColor', 'w')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  settings.pieceColor === 'w'
                    ? 'bg-[#2e2c26] text-[#f3f1ec] font-medium'
                    : 'text-[#9e978b] hover:text-[#e6e2da]'
                }`}
              >
                White
              </button>
              <button
                onClick={() => onUpdate('pieceColor', 'b')}
                className={`px-2 py-0.5 rounded transition-colors ${
                  settings.pieceColor === 'b'
                    ? 'bg-[#2e2c26] text-[#f3f1ec] font-medium'
                    : 'text-[#9e978b] hover:text-[#e6e2da]'
                }`}
              >
                Black
              </button>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#1e1d19] rounded-md">
            {PIECE_STYLE_OPTIONS.map((opt) => {
              const active = settings.pieceStyle === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onUpdate('pieceStyle', opt.id)}
                  className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#2e2c26] text-[#f3f1ec]'
                      : 'text-[#9e978b] hover:text-[#e6e2da]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Board Theme */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#aba59b]">Board</span>
          <button
            onClick={() => onUpdate('boardFlipped', !settings.boardFlipped)}
            className="flex items-center gap-1.5 text-xs font-medium text-[#c9c3b8] hover:text-white transition-colors"
            title="Flip board perspective (F)"
          >
            <FlipVertical2 className="w-3.5 h-3.5" />
            {settings.boardFlipped ? 'Black view' : 'White view'}
          </button>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {THEME_IDS.map((id) => {
            const theme = BOARD_THEMES[id];
            const active = settings.boardTheme === id;
            return (
              <button
                key={id}
                onClick={() => onUpdate('boardTheme', id)}
                title={theme.label}
                className={`flex flex-col items-center gap-1 p-1 rounded-md border transition-colors ${
                  active
                    ? 'border-[#81b64c] bg-[#21261c]'
                    : 'border-white/8 bg-[#1e1d19] hover:border-white/20'
                }`}
              >
                <div className="grid grid-cols-2 grid-rows-2 w-full h-5 overflow-hidden rounded-[2px]">
                  <span style={{ backgroundColor: theme.light, backgroundImage: theme.lightTexture }} />
                  <span style={{ backgroundColor: theme.dark, backgroundImage: theme.darkTexture }} />
                  <span style={{ backgroundColor: theme.dark, backgroundImage: theme.darkTexture }} />
                  <span style={{ backgroundColor: theme.light, backgroundImage: theme.lightTexture }} />
                </div>
                <span className="text-[10px] font-medium text-[#d4cfc6] whitespace-nowrap truncate max-w-full">
                  {theme.id === 'icy_sea' ? 'Icy Sea' : theme.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick toggles + Board Settings button */}
      <div className="pt-3.5 border-t border-white/10 space-y-2 text-sm">
        {settings.drillType !== 'vision' && (
          <ToggleRow
            label="Legal move dots"
            checked={settings.showLegalHints}
            onChange={(v) => onUpdate('showLegalHints', v)}
          />
        )}
        {settings.drillType === 'target' && (
          <ToggleRow
            label="Pawn diagonal captures"
            checked={settings.allowPawnCaptures}
            onChange={(v) => onUpdate('allowPawnCaptures', v)}
          />
        )}
        <div className="flex items-center justify-between py-1">
          <button
            onClick={() => onUpdate('soundEnabled', !settings.soundEnabled)}
            className="flex items-center gap-2 text-xs font-medium text-[#d4cfc6] hover:text-white transition-colors"
          >
            {settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#a8a298]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#6f6a61]" />
            )}
            Sound ({SOUND_THEME_OPTIONS.find((s) => s.id === settings.soundTheme)?.label ?? 'Default'})
          </button>
          <span className="text-xs font-mono text-[#9e978b]">
            {settings.soundEnabled ? 'On' : 'Off'}
          </span>
        </div>

        <button
          onClick={onOpenSettings}
          className="w-full mt-1 py-2 px-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#e6e2da] bg-[#24221d] hover:bg-[#2f2c26] border border-white/10 rounded-md transition-colors"
        >
          <Settings className="w-3.5 h-3.5 text-[#a8a298]" />
          Board & Sound Settings
        </button>
      </div>

      {/* Contextual active-run buttons */}
      {isPlaying && (
        <div className="pt-1 flex items-center gap-2">
          <button
            onClick={onPauseToggle}
            className="flex-1 py-2 text-xs font-medium text-[#e6e2da] bg-[#24221d] hover:bg-[#2e2c26] border border-white/10 rounded-md transition-colors whitespace-nowrap"
          >
            Pause (Esc)
          </button>
          {settings.mode === 'endless' && (
            <button
              onClick={onFinishEndless}
              className="flex-1 py-2 text-xs font-semibold text-white bg-[#1e6091] hover:bg-[#2472ad] rounded-md transition-colors whitespace-nowrap"
            >
              Finish & Save
            </button>
          )}
        </div>
      )}

      {/* Shortcut tip */}
      <p className="text-xs text-[#7e786e] leading-relaxed">
        Right-click drag draws arrows. <span className="font-mono text-[#a8a298]">R</span> restarts,{' '}
        <span className="font-mono text-[#a8a298]">F</span> flips,{' '}
        <span className="font-mono text-[#a8a298]">Esc</span> pauses.
      </p>
    </aside>
  );
});

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ label, checked, onChange }: ToggleRowProps) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between py-1 text-left text-[#d4cfc6] hover:text-white transition-colors"
    >
      <span className="text-xs font-medium">{label}</span>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-150 ${
          checked ? 'bg-[#81b64c]' : 'bg-white/14'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-150 ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}
