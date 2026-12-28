import type { SoundThemeId } from '../types';

type SoundKey = 'move' | 'capture' | 'error' | 'lowtime' | 'notify' | 'confirm';

function buildSoundUrl(theme: SoundThemeId, key: SoundKey): string {
  if (theme === 'default') return `/sounds/${key}.mp3`;
  return `/sounds/${theme}/${key}.mp3`;
}

/**
 * Multi-theme low-latency chess sound engine backed by real recorded acoustic
 * audio packs bundled in /public/sounds/.
 */
class ChessSoundEngine {
  private ctx: AudioContext | null = null;
  private currentTheme: SoundThemeId = 'default';
  private cache = new Map<string, AudioBuffer>();
  private loadingThemes = new Set<SoundThemeId>();

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setTheme(theme: SoundThemeId) {
    this.currentTheme = theme;
    void this.preloadTheme(theme);
  }

  public async preloadTheme(theme: SoundThemeId) {
    if (this.loadingThemes.has(theme)) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const keys: SoundKey[] = ['move', 'capture', 'error', 'lowtime', 'notify', 'confirm'];
    const missing = keys.filter((k) => !this.cache.has(`${theme}:${k}`));
    if (missing.length === 0) return;

    this.loadingThemes.add(theme);
    await Promise.all(
      missing.map(async (key) => {
        try {
          const url = buildSoundUrl(theme, key);
          const res = await fetch(url);
          if (!res.ok) return;
          const arrayBuffer = await res.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arrayBuffer);
          this.cache.set(`${theme}:${key}`, decoded);
        } catch {
          // fallback handles decode errors
        }
      })
    );
    this.loadingThemes.delete(theme);
  }

  private play(key: SoundKey, volume = 0.85, themeOverride?: SoundThemeId) {
    const theme = themeOverride ?? this.currentTheme;
    const ctx = this.getContext();
    const cacheKey = `${theme}:${key}`;
    const buffer = this.cache.get(cacheKey);

    if (ctx && buffer) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return;
    }

    void this.preloadTheme(theme);

    if (typeof Audio !== 'undefined') {
      try {
        const audio = new Audio(buildSoundUrl(theme, key));
        audio.volume = Math.min(1, volume);
        audio.play().catch(() => {});
      } catch {
        // ignore autoplay restrictions
      }
    }
  }

  public unlock() {
    this.getContext();
    void this.preloadTheme(this.currentTheme);
  }

  public previewTheme(theme: SoundThemeId) {
    this.play('move', 0.9, theme);
    window.setTimeout(() => {
      this.play('capture', 0.88, theme);
    }, 170);
  }

  public playMove(isCapture = false) {
    if (isCapture) {
      this.play('capture', 0.92);
    } else {
      this.play('move', 0.88);
    }
  }

  public playWrong() {
    this.play('error', 0.78);
  }

  public playTick() {
    this.play('lowtime', 0.6);
  }

  public playStart() {
    this.play('confirm', 0.65);
  }

  public playFinish() {
    this.play('notify', 0.75);
  }

  public playChainComplete() {
    this.play('move', 0.92);
    window.setTimeout(() => {
      this.play('capture', 0.68);
    }, 68);
  }
}

export const soundEngine = new ChessSoundEngine();
