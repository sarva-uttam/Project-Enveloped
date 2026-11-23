// Background music for the Christmas review demo: one looping track, started by the Play gesture, paused with Pause
// and hidden tabs, restarted by Replay. Mute is remembered locally where storage is available. A load or playback
// failure marks the music unavailable (the Sound control then says so) without affecting the invitation.
export interface MusicConfig { src: string; volume: number }

const KEY = 'xc.muted';

export class Music {
  private readonly audio: HTMLAudioElement;
  private wanted = false;      // the experience is running and wants music
  failed = false;
  muted: boolean;
  onChange: () => void = () => {};

  constructor(cfg: MusicConfig) {
    this.audio = new Audio();
    this.audio.src = cfg.src; this.audio.loop = true; this.audio.preload = 'auto'; this.audio.volume = cfg.volume;
    let m = false; try { m = localStorage.getItem(KEY) === '1'; } catch { /* storage unavailable: not remembered */ }
    this.muted = m; this.audio.muted = m;
    this.audio.addEventListener('error', () => this.fail());
  }

  get available(): boolean { return !this.failed; }
  get playing(): boolean { return !this.audio.paused; }
  get time(): number { return this.audio.currentTime; }

  private fail(): void { this.failed = true; this.audio.pause(); this.onChange(); }

  private play(): void {
    if (this.failed || !this.wanted) return;
    const p = this.audio.play();
    if (p) p.catch((e: DOMException) => { if (e?.name !== 'AbortError') this.fail(); });
  }

  /** From the beginning (Play, Replay): must be called from a user gesture the first time. */
  restart(): void { this.wanted = true; try { this.audio.currentTime = 0; } catch { /* not loaded yet */ } this.play(); }
  /** Pause / resume from the same position (Pause, hidden tab). */
  pause(): void { this.audio.pause(); }
  resume(): void { this.play(); }
  stop(): void { this.wanted = false; this.audio.pause(); }

  toggleMute(): void {
    this.muted = !this.muted; this.audio.muted = this.muted;
    try { localStorage.setItem(KEY, this.muted ? '1' : '0'); } catch { /* not remembered */ }
    this.onChange();
  }
}
