// Background music for the Christmas review demo: one looping track, started by the Play gesture, paused with Pause
// and hidden tabs, restarted by Replay. Mute is remembered locally where storage is available. A load or playback
// failure marks the music unavailable (the Sound control then says so) without affecting the invitation.
//
// Fades (Step 5): Play / Replay fade in from silence to `volume`; the first time the invitation settles into its
// reading position the music fades to `volume * reading.level` and stays there (finale, Eye, RSVP). Fades only
// change the element's volume, advanced by `tick(dt)` on the scene clock: they freeze with Pause and hidden tabs and
// never call play() or touch `muted`, so no fade can resume paused audio or unmute it.
export interface MusicConfig {
  src: string;
  /** Full level 0..1. */
  volume: number;
  /** Seconds from silence to `volume` on Play and Replay. */
  fadeIn: number;
  /** While reading and after: `level` (fraction of `volume`), reached over `fade` seconds. */
  reading: { level: number; fade: number };
}

const KEY = 'xc.muted';

/** A linear volume ramp advanced by elapsed seconds (pure; the scene clock drives it). */
export class VolumeFade {
  value: number;
  private from = 0; private to = 0; private dur = 0; private t = 0;
  constructor(value = 0) { this.value = value; this.to = value; }
  get active(): boolean { return this.t < this.dur; }
  /** Start a ramp from the current value (replaces any running ramp). */
  start(to: number, seconds: number): void { this.from = this.value; this.to = to; this.dur = Math.max(0, seconds); this.t = 0; if (this.dur === 0) this.value = to; }
  /** Jump to a value and cancel any ramp. */
  set(v: number): void { this.value = this.from = this.to = v; this.dur = this.t = 0; }
  tick(dt: number): number {
    if (!this.active || dt <= 0) return this.value;
    this.t = Math.min(this.dur, this.t + dt);
    this.value = this.from + (this.to - this.from) * (this.t / this.dur);
    return this.value;
  }
}

export class Music {
  private readonly audio: HTMLAudioElement;
  private wanted = false;      // the experience is running and wants music
  private quiet = false;       // the reading level has been reached or requested (until Replay)
  readonly fade = new VolumeFade(0);
  failed = false;
  muted: boolean;
  onChange: () => void = () => {};

  constructor(private readonly cfg: MusicConfig) {
    this.audio = new Audio();
    this.audio.src = cfg.src; this.audio.loop = true; this.audio.preload = 'auto'; this.audio.volume = 0;
    let m = false; try { m = localStorage.getItem(KEY) === '1'; } catch { /* storage unavailable: not remembered */ }
    this.muted = m; this.audio.muted = m;
    this.audio.addEventListener('error', () => this.fail());
  }

  get available(): boolean { return !this.failed; }
  get playing(): boolean { return !this.audio.paused; }
  get time(): number { return this.audio.currentTime; }
  get volume(): number { return this.audio.volume; }

  private fail(): void { this.failed = true; this.audio.pause(); this.onChange(); }

  private play(): void {
    if (this.failed || !this.wanted) return;
    const p = this.audio.play();
    if (p) p.catch((e: DOMException) => { if (e?.name !== 'AbortError') this.fail(); });
  }

  private apply(): void { this.audio.volume = Math.min(1, Math.max(0, this.fade.value)); }

  /** Advance the current fade by scene seconds (0 while paused; not called while the tab is hidden). */
  tick(dt: number): void { this.fade.tick(dt); this.apply(); }

  /** From the beginning (Play, Replay): must be called from a user gesture the first time. Fades in from silence. */
  restart(): void {
    this.wanted = true; this.quiet = false;
    this.fade.set(0); this.fade.start(this.cfg.volume, this.cfg.fadeIn); this.apply();
    try { this.audio.currentTime = 0; } catch { /* not loaded yet */ }
    this.play();
  }
  /** The invitation has settled for reading: the quieter level from now on (once per run). */
  settleForReading(): void {
    if (this.quiet || !this.wanted) return;
    this.quiet = true;
    this.fade.start(this.cfg.volume * this.cfg.reading.level, this.cfg.reading.fade);
  }
  /** Pause / resume from the same position (Pause, hidden tab). */
  pause(): void { this.audio.pause(); }
  resume(): void { this.play(); }
  /** Stop and cancel any fade (reset, before Replay). */
  stop(): void { this.wanted = false; this.quiet = false; this.audio.pause(); this.fade.set(0); this.apply(); }

  toggleMute(): void {
    this.muted = !this.muted; this.audio.muted = this.muted;
    try { localStorage.setItem(KEY, this.muted ? '1' : '0'); } catch { /* not remembered */ }
    this.onChange();
  }
}
