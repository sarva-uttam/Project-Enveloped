// Controlled audio sample: both music tracks and the reveal chime are synthesised here at start-up
// (OfflineAudioContext). Original, no recordings, no external files. Audio starts only from the guest's
// intentional tap; failures leave the experience running silently.
const LOOP = 16;

function bell(ctx: BaseAudioContext, out: AudioNode, t: number, f: number, g: number): void {
  for (const [mul, amp, dec] of [[1, 1, 2.2], [2.76, 0.35, 0.9], [5.4, 0.12, 0.4]] as const) {
    const o = ctx.createOscillator();
    const a = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f * mul;
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(g * amp, t + 0.01);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    o.connect(a).connect(out);
    o.start(t);
    o.stop(t + dec + 0.05);
  }
}

async function renderTrack(id: string, sr: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, sr * LOOP, sr);
  const master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  if (id === 'bells-loop') {
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 0, 3, 4, 5, 3, 2, 1, 2];
    pattern.forEach((n, i) => bell(ctx, master, i * (LOOP / pattern.length), scale[n], 0.18));
    // soft drone
    for (const f of [130.81, 196.0]) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f; g.gain.value = 0.035;
      o.connect(g).connect(master); o.start(0); o.stop(LOOP);
    }
  } else {
    const chords = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(master);
    chords.forEach((ch, i) => {
      const t0 = i * (LOOP / 4), t1 = t0 + LOOP / 4;
      for (const f of ch) for (const det of [-6, 6]) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.03, t0 + 1.2);
        g.gain.setValueAtTime(0.03, t1 - 1.2);
        g.gain.linearRampToValueAtTime(0.0001, t1);
        o.connect(g).connect(lp); o.start(t0); o.stop(t1);
      }
    });
  }
  return ctx.startRendering();
}

async function renderChime(sr: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, sr * 2.5, sr);
  const g = ctx.createGain(); g.gain.value = 0.6; g.connect(ctx.destination);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(ctx, g, i * 0.09, f, 0.16));
  return ctx.startRendering();
}

export class AudioPlayer {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private src: AudioBufferSourceNode | null = null;
  private readonly buffers = new Map<string, AudioBuffer>();
  private chime: AudioBuffer | null = null;
  muted = false;
  failed = false;
  trackId = '';

  /** Must be called from a user gesture (the start tap). */
  async start(trackId: string): Promise<void> {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AC();
        this.gain = this.ctx.createGain();
        this.gain.connect(this.ctx.destination);
      }
      // resume synchronously inside the gesture, then render
      const resumed = this.ctx.resume();
      await this.play(trackId);
      await resumed;
      this.setMuted(this.muted);
    } catch (e) {
      this.failed = true;
      console.warn('audio unavailable', e);
    }
  }

  async play(trackId: string): Promise<void> {
    if (!this.ctx || !this.gain) return;
    this.trackId = trackId;
    let buf = this.buffers.get(trackId);
    if (!buf) { buf = await renderTrack(trackId, this.ctx.sampleRate); this.buffers.set(trackId, buf); }
    if (!this.chime) this.chime = await renderChime(this.ctx.sampleRate);
    this.src?.stop();
    this.src?.disconnect();
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.loop = true;
    s.connect(this.gain);
    s.start();
    this.src = s;
  }

  playChime(): void {
    if (!this.ctx || !this.gain || !this.chime || this.ctx.state !== 'running') return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.chime;
    s.connect(this.gain);
    s.start();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.gain && this.ctx) this.gain.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  setPaused(p: boolean): void {
    if (!this.ctx) return;
    void (p ? this.ctx.suspend() : this.ctx.resume()).catch(() => undefined);
  }

  get state(): string { return this.ctx?.state ?? 'none'; }

  dispose(): void {
    this.src?.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}
