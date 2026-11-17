// Merry Christmas template audio (Q106-Q109). Music: the owner-supplied track "Christmas magic" (file in
// public/audio/merry-christmas/; licence to be confirmed, docs/ASSETS.md). Ambience: the owner-supplied
// campfire recording, looped, louder near the fireplace. Sound effects the questionnaire asks for (door,
// gentle footsteps, poking the fire, opening the box) plus the ribbon, confetti, magic and paper are
// synthesised here (PLACEHOLDERS: no recordings were supplied for them).
//
// Q106: barely audible when the link opens, fading up gently on the first tap. Browsers block sound until a
// gesture, so the music normally starts quietly on the start tap and fades in; if the browser already allows
// audio, it plays barely audible before the tap. Failures leave the experience running silently.

export const MUSIC_URL = 'audio/merry-christmas/christmas-magic.mp3';
export const FIRE_URL = 'audio/merry-christmas/campfire.mp3';

type Sfx = 'door' | 'step' | 'sit' | 'pokerLift' | 'poke' | 'pokerDown' | 'twinkle' | 'pickup' | 'ribbon' | 'lid' | 'confetti' | 'magic' | 'card' | 'paper' | 'start';

export class TemplateAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private music: AudioBufferSourceNode | null = null;
  private fire: AudioBufferSourceNode | null = null;
  private readonly sfx = new Map<Sfx, AudioBuffer>();
  muted = false;
  failed = false;
  started = false;
  /** Played SFX since load (checks). */
  readonly played: Sfx[] = [];
  /** Every cue the journey asked for (played or not, e.g. while suspended), for checks. */
  readonly requested: Sfx[] = [];
  readonly level = { music: 0.5, fireNear: 0.55, fireFar: 0.08, sfx: 0.7, quiet: 0.05 };

  constructor(private readonly musicData: ArrayBuffer | null, private readonly fireData: ArrayBuffer | null) {}

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain(); this.master.connect(ctx.destination);
      this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0; this.musicGain.connect(this.master);
      this.fireGain = ctx.createGain(); this.fireGain.gain.value = 0; this.fireGain.connect(this.master);
      this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = this.level.sfx; this.sfxGain.connect(this.master);
      this.setMuted(this.muted);
    } catch (e) { this.failed = true; console.warn('audio unavailable', e); }
    return this.ctx;
  }

  /** On load: if the browser already allows sound, start the music barely audible (no gesture needed). */
  async tryEarly(): Promise<void> {
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running') return;
    await this.beginSources();
    this.musicGain?.gain.setTargetAtTime(this.level.quiet, ctx.currentTime, 0.5);
  }

  /** From the start tap (a user gesture): resume, start the sources, fade the music up. */
  async start(): Promise<void> {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const resumed = ctx.resume();
      await this.beginSources();
      await resumed;
      const now = ctx.currentTime;
      this.musicGain!.gain.cancelScheduledValues(now);
      this.musicGain!.gain.setValueAtTime(Math.max(this.musicGain!.gain.value, 0.0001), now);
      this.musicGain!.gain.linearRampToValueAtTime(this.level.music, now + 3);
      this.started = true;
    } catch (e) { this.failed = true; console.warn('audio start failed', e); }
  }

  private sourcesBegun = false;
  private async beginSources(): Promise<void> {
    if (this.sourcesBegun || !this.ctx) return;
    this.sourcesBegun = true;
    const ctx = this.ctx;
    const decode = async (d: ArrayBuffer | null): Promise<AudioBuffer | null> => { if (!d) return null; try { return await ctx.decodeAudioData(d.slice(0)); } catch (e) { console.warn('decode failed', e); return null; } };
    const [m, f] = await Promise.all([decode(this.musicData), decode(this.fireData)]);
    if (m) { this.music = ctx.createBufferSource(); this.music.buffer = m; this.music.loop = true; this.music.connect(this.musicGain!); this.music.start(); }
    if (f) { this.fire = ctx.createBufferSource(); this.fire.buffer = f; this.fire.loop = true; this.fire.connect(this.fireGain!); this.fire.start(); }
    await this.renderSfx(ctx.sampleRate);
  }

  /** Campfire level from the guest's distance to the fire (m) and whether they are indoors. */
  setFireDistance(d: number, indoors: boolean): void {
    if (!this.ctx || !this.fireGain) return;
    const near = this.level.fireNear, far = this.level.fireFar;
    const v = indoors ? far + (near - far) * Math.max(0, Math.min(1, (4.5 - d) / 3.6)) : far * 0.4;
    this.fireGain.gain.setTargetAtTime(this.started ? v : 0, this.ctx.currentTime, 0.4);
  }

  play(id: Sfx): void {
    this.requested.push(id);
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const b = this.sfx.get(id);
    if (!b) return;
    const s = this.ctx.createBufferSource(); s.buffer = b;
    if (id === 'step') s.playbackRate.value = 0.92 + Math.random() * 0.16;
    s.connect(this.sfxGain); s.start();
    this.active.add(s); s.onended = () => this.active.delete(s);
    this.played.push(id);
  }

  /** Effects still sounding (stopped on replay). */
  private readonly active = new Set<AudioBufferSourceNode>();

  /** Replay: back to the idle opening. Stops any effect still sounding, takes the fire ambience out and brings
   *  the music back down to its barely audible pre-start level; the next start tap fades it up again. */
  idle(): void {
    for (const s of this.active) { try { s.stop(); } catch { /* ended */ } }
    this.active.clear();
    this.started = false;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.musicGain) { this.musicGain.gain.cancelScheduledValues(now); this.musicGain.gain.setTargetAtTime(this.ctx.state === 'running' ? this.level.quiet : 0, now, 0.4); }
    this.fireGain?.gain.setTargetAtTime(0, now, 0.3);
  }
  get activeEffects(): number { return this.active.size; }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05);
  }
  setPaused(p: boolean): void { if (this.ctx) void (p ? this.ctx.suspend() : this.ctx.resume()).catch(() => undefined); }
  get state(): string { return this.ctx?.state ?? 'none'; }
  musicLevel(): number { return this.musicGain?.gain.value ?? 0; }
  dispose(): void { try { this.music?.stop(); this.fire?.stop(); } catch { /* not started */ } void this.ctx?.close(); this.ctx = null; }

  /** Synthesised placeholder effects (OfflineAudioContext, deterministic). */
  private async renderSfx(sr: number): Promise<void> {
    const make = async (dur: number, draw: (c: OfflineAudioContext, out: AudioNode) => void): Promise<AudioBuffer> => {
      const c = new OfflineAudioContext(1, Math.ceil(sr * dur), sr);
      const g = c.createGain(); g.connect(c.destination);
      draw(c, g);
      return c.startRendering();
    };
    const noise = (c: BaseAudioContext, dur: number): AudioBufferSourceNode => {
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
      let s = 12345; for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = ((s >>> 0) / 4294967296) * 2 - 1; }
      const n = c.createBufferSource(); n.buffer = b; return n;
    };
    const env = (g: AudioParam, t: number, a: number, peak: number, dec: number): void => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + a); g.exponentialRampToValueAtTime(0.0001, t + a + dec); };
    const thump = (c: BaseAudioContext, out: AudioNode, t: number, f: number, peak: number, dec: number): void => {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
      env(g.gain, t, 0.004, peak, dec); o.connect(g).connect(out); o.start(t); o.stop(t + dec + 0.05);
    };
    const hiss = (c: BaseAudioContext, out: AudioNode, t: number, dur: number, freq: number, q: number, peak: number, type: BiquadFilterType = 'bandpass'): void => {
      const n = noise(c, dur + 0.1), f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      env(g.gain, t, Math.min(0.03, dur * 0.2), peak, dur); n.connect(f).connect(g).connect(out); n.start(t);
    };
    const bell = (c: BaseAudioContext, out: AudioNode, t: number, f: number, peak: number): void => {
      for (const [mul, amp, dec] of [[1, 1, 1.2], [2.76, 0.3, 0.5]] as const) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * mul; env(g.gain, t, 0.008, peak * amp, dec); o.connect(g).connect(out); o.start(t); o.stop(t + dec + 0.05); }
    };
    const list: [Sfx, number, (c: OfflineAudioContext, o: AudioNode) => void][] = [
      // door: latch click, a soft wooden creak (filtered noise sweep), the swing
      ['door', 1.6, (c, o) => { hiss(c, o, 0, 0.04, 3000, 2, 0.4); const n = noise(c, 1.4), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = 12; f.frequency.setValueAtTime(420, 0.1); f.frequency.linearRampToValueAtTime(260, 1.2); env(g.gain, 0.08, 0.2, 0.5, 1.1); n.connect(f).connect(g).connect(o); n.start(0); }],
      // gentle step on wood / rug
      ['step', 0.25, (c, o) => { thump(c, o, 0, 70, 0.35, 0.12); hiss(c, o, 0, 0.08, 900, 1, 0.07, 'lowpass'); }],
      ['sit', 0.6, (c, o) => { hiss(c, o, 0, 0.45, 500, 0.7, 0.18, 'lowpass'); thump(c, o, 0.05, 60, 0.25, 0.25); }],
      // poker: metal lift (light clink), pokes (dull knock on wood + a crackle burst), set down
      ['pokerLift', 0.5, (c, o) => { bell(c, o, 0, 1900, 0.06); hiss(c, o, 0, 0.1, 4000, 3, 0.05); }],
      ['poke', 0.7, (c, o) => { thump(c, o, 0, 120, 0.35, 0.12); for (let i = 0; i < 8; i++) hiss(c, o, 0.03 + i * 0.05 + (i % 3) * 0.013, 0.02, 2500 + i * 300, 4, 0.18); }],
      ['pokerDown', 0.4, (c, o) => { thump(c, o, 0, 140, 0.15, 0.1); bell(c, o, 0.01, 1500, 0.03); }],
      ['twinkle', 1.4, (c, o) => { [1568, 1976, 2349, 2637].forEach((f, i) => bell(c, o, i * 0.11, f, 0.07)); }],
      ['pickup', 0.4, (c, o) => { hiss(c, o, 0, 0.25, 1200, 0.8, 0.12); }],
      // ribbon: satin slide; lid: cardboard lift with a small pop; confetti: a soft puff and tiny bells
      ['ribbon', 0.9, (c, o) => { hiss(c, o, 0, 0.7, 2200, 1.2, 0.16); }],
      ['lid', 0.6, (c, o) => { hiss(c, o, 0, 0.3, 800, 1, 0.2); thump(c, o, 0.18, 200, 0.25, 0.08); }],
      ['confetti', 1.2, (c, o) => { hiss(c, o, 0, 0.18, 1800, 0.6, 0.3); [2093, 2637, 3136].forEach((f, i) => bell(c, o, 0.05 + i * 0.07, f, 0.05)); }],
      // magic: rising shimmer of bells and an airy whoosh
      ['magic', 3.0, (c, o) => { for (let i = 0; i < 12; i++) bell(c, o, i * 0.12, 1047 * Math.pow(2, (i % 6) / 6 + Math.floor(i / 6) * 0.5), 0.05); hiss(c, o, 0.1, 1.6, 1500, 0.5, 0.08); }],
      ['card', 0.8, (c, o) => { hiss(c, o, 0, 0.5, 3000, 0.8, 0.1); bell(c, o, 0.3, 1568, 0.05); }],
      ['paper', 0.6, (c, o) => { hiss(c, o, 0, 0.4, 2400, 0.9, 0.12); }],
      ['start', 1.0, (c, o) => { [784, 1047].forEach((f, i) => bell(c, o, i * 0.1, f, 0.06)); }],
    ];
    for (const [id, dur, draw] of list) this.sfx.set(id, await make(dur, draw));
  }
}
