import { useEffect, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import {
  BOARD_THEMES,
  COORDINATE_OPTIONS,
  NOTATION_OPTIONS,
  PIECE_STYLE_OPTIONS,
  SOUND_THEME_OPTIONS,
  type BoardThemeId,
  type CoordinateMode,
  type DrillSettings,
  type NotationMode,
  type PieceStyle,
  type PieceType,
  type SoundThemeId,
} from '../types';
import { soundEngine } from '../utils/sound';
import { ChessPieceSvg } from './ChessPieceSvg';

interface SettingsModalProps {
  open: boolean;
  settings: DrillSettings;
  onClose: () => void;
  onSave: (next: DrillSettings) => void;
}

const BACK_RANK: PieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
const THEME_LIST: BoardThemeId[] = ['green', 'icy_sea', 'wood', 'slate', 'walnut'];

export function SettingsModal({ open, settings, onClose, onSave }: SettingsModalProps) {
  const [draft, setDraft] = useState<DrillSettings>(settings);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const theme = BOARD_THEMES[draft.boardTheme];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/68 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[440px] bg-[#262421] border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-panel-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/6">
          <h2 id="settings-modal-title" className="text-base font-semibold text-[#f3f1ec]">
            Settings
          </h2>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 text-[#a8a298] hover:text-white rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-5">
          {/* Live 8x3 Preview Board matching Chess.com Settings */}
          <div className="grid grid-cols-8 grid-rows-3 w-full aspect-[8/3] rounded-[4px] overflow-hidden border border-black/30 shadow-inner">
            {[0, 1, 2].map((row) =>
              BACK_RANK.map((piece, col) => {
                const isLight = (row + col) % 2 === 0;
                const bg = isLight ? theme.light : theme.dark;
                const bgImg = isLight ? theme.lightTexture : theme.darkTexture;
                const showPiece =
                  row === 0 ? piece : row === 1 ? ('P' as PieceType) : null;
                return (
                  <div
                    key={`${row}-${col}`}
                    className="flex items-center justify-center"
                    style={{
                      backgroundColor: bg,
                      backgroundImage: bgImg,
                    }}
                  >
                    {showPiece && (
                      <div className="w-[88%] h-[88%]">
                        <ChessPieceSvg
                          piece={showPiece}
                          color={draft.pieceColor}
                          pieceStyle={draft.pieceStyle}
                          className="w-full h-full"
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Dropdown rows matching Chess.com */}
          <div className="space-y-3">
            <SelectRow
              label="Pieces"
              value={draft.pieceStyle}
              options={PIECE_STYLE_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
              onChange={(v) => setDraft((d) => ({ ...d, pieceStyle: v as PieceStyle }))}
            />

            <SelectRow
              label="Board"
              value={draft.boardTheme}
              options={THEME_LIST.map((id) => ({ value: id, label: BOARD_THEMES[id].label }))}
              onChange={(v) => setDraft((d) => ({ ...d, boardTheme: v as BoardThemeId }))}
            />

            <SelectRow
              label="Sound Theme"
              value={draft.soundTheme}
              options={SOUND_THEME_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
              onChange={(v) => {
                const nextTheme = v as SoundThemeId;
                setDraft((d) => ({ ...d, soundTheme: nextTheme }));
                soundEngine.previewTheme(nextTheme);
              }}
            />

            <SelectRow
              label="Coordinates"
              value={draft.coordinateMode}
              options={COORDINATE_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
              onChange={(v) => setDraft((d) => ({ ...d, coordinateMode: v as CoordinateMode }))}
            />

            <SelectRow
              label="Piece Notation"
              value={draft.notationMode}
              options={NOTATION_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
              onChange={(v) => setDraft((d) => ({ ...d, notationMode: v as NotationMode }))}
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-sm text-[#e4e0d8]">Legal Move Dots</span>
              <button
                role="switch"
                aria-checked={draft.showLegalHints}
                onClick={() => setDraft((d) => ({ ...d, showLegalHints: !d.showLegalHints }))}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 ${
                  draft.showLegalHints ? 'bg-[#81b64c]' : 'bg-[#3c3934]'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-150 ${
                    draft.showLegalHints ? 'translate-x-[23px]' : 'translate-x-[4px]'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Footer buttons matching Chess.com Cancel / green Save */}
        <div className="grid grid-cols-2 gap-3 px-5 py-4 border-t border-white/6 bg-[#22201d]">
          <button
            onClick={onClose}
            className="h-11 rounded-md text-sm font-semibold text-[#e6e2da] bg-[#3a3732] hover:bg-[#47433d] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="h-11 rounded-md text-sm font-semibold text-white bg-[#769656] hover:bg-[#81a85c] transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

interface SelectRowProps {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}

function SelectRow({ label, value, options, onChange }: SelectRowProps) {
  return (
    <label className="grid grid-cols-[1fr_195px] items-center gap-3">
      <span className="text-sm text-[#e4e0d8]">{label}</span>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none bg-[#3a3732] hover:bg-[#43403a] text-[#f3f1ec] text-sm font-medium px-3.5 pr-9 py-2.5 rounded-md border border-white/8 focus:outline-none focus:border-[#81b64c] transition-colors cursor-pointer"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="bg-[#2c2a26] text-[#f3f1ec]">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-4 h-4 text-[#b4aea4] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
      </div>
    </label>
  );
}
