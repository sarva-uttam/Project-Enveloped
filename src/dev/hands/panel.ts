// Hands demo: the review controls (DOM only; talks to main.ts through callbacks). Demo-only.
import { CLIP_ORDER, SKIN_TONES, type InteractionConfig, type SleeveLength, type SleevePattern } from '../../components/hands';
import { REF_FILES, REF_POSES, type RefPose } from './refposes';

export interface PanelHandlers {
  play(name: string): void;
  togglePause(): void;
  replay(): void;
  reset(): void;
  seek(t: number): void;
  speed(x: number): void;
  view(v: string): void;
  overlay(kind: 'skeleton' | 'contacts', on: boolean): void;
  config(c: InteractionConfig): void;
  look(skin: keyof typeof SKIN_TONES, length: SleeveLength, pattern: SleevePattern, colour: string): void;
  reference(p: RefPose): void;
  referenceFile(ref: 'A' | 'B', f: File): void;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text) e.textContent = text;
  return e;
};

export class Panel {
  readonly root = el('aside', { class: 'hpPanel', 'aria-label': 'Hands demo controls' });
  readonly toggle = el('button', { class: 'hpToggle', type: 'button', 'aria-expanded': 'true', 'aria-controls': 'hpPanel' }, 'Controls');
  private readonly clipSel = el('select', { 'aria-label': 'Animation clip' });
  private readonly playBtn = el('button', { type: 'button' }, 'Pause');
  private readonly scrub = el('input', { type: 'range', min: '0', max: '1', step: '0.001', 'aria-label': 'Timeline' });
  private readonly timeLbl = el('span', { class: 'hpTime' });
  private readonly source = el('p', { class: 'hpSource' });
  readonly readout = el('pre', { class: 'hpReadout', 'aria-live': 'off' });
  private scrubbing = false;
  private gripSide: 'both' | 'left' | 'right' = 'both';

  constructor(private cfg: InteractionConfig, private readonly h: PanelHandlers, open: boolean) {
    this.root.id = 'hpPanel';
    this.toggle.addEventListener('click', () => this.setOpen(Boolean(this.root.hidden)));
    // playback
    for (const n of CLIP_ORDER) this.clipSel.append(el('option', { value: n }, n));
    this.clipSel.addEventListener('change', () => h.play(this.clipSel.value));
    this.playBtn.addEventListener('click', () => h.togglePause());
    const replay = el('button', { type: 'button' }, 'Replay');
    replay.addEventListener('click', () => h.replay());
    const reset = el('button', { type: 'button' }, 'Reset');
    reset.addEventListener('click', () => h.reset());
    const speed = el('select', { 'aria-label': 'Playback speed' });
    for (const s of ['0.1', '0.25', '0.5', '1', '1.5', '2']) speed.append(el('option', { value: s, ...(s === '1' ? { selected: '' } : {}) }, `${s}x`));
    speed.addEventListener('change', () => h.speed(Number(speed.value)));
    this.scrub.addEventListener('input', () => { this.scrubbing = true; h.seek(Number(this.scrub.value)); });
    this.scrub.addEventListener('change', () => { this.scrubbing = false; });
    this.root.append(this.section('Playback', [this.row([this.clipSel]), this.row([this.playBtn, replay, reset, speed]), this.row([this.scrub, this.timeLbl]), this.source]));
    // views and overlays
    const views = this.row(['first person', 'front', 'side', 'top', 'contact right', 'contact left below', 'orbit'].map((v) => { const b = el('button', { type: 'button' }, v); b.addEventListener('click', () => h.view(v)); return b; }));
    const check = (label: string, kind: 'skeleton' | 'contacts'): HTMLLabelElement => { const l = el('label'); const c = el('input', { type: 'checkbox' }); c.addEventListener('change', () => h.overlay(kind, c.checked)); l.append(c, ` ${label}`); return l; };
    this.root.append(this.section('View', [views, this.row([check('Skeleton', 'skeleton'), check('Contact targets', 'contacts')])]));
    // reference poses (timestamp-labelled), with an optional locally chosen reference video beside the model
    const refSel = el('select', { 'aria-label': 'Reference pose' });
    refSel.append(el('option', { value: '' }, 'Jump to a reference pose...'));
    REF_POSES.forEach((p, i) => refSel.append(el('option', { value: String(i) }, `${p.ref} ${p.t.toFixed(2)} s - ${p.pose}`)));
    refSel.addEventListener('change', () => { if (refSel.value !== '') h.reference(REF_POSES[Number(refSel.value)]); });
    const files = (['A', 'B'] as const).map((r) => {
      const l = el('label', { class: 'hpFile' });
      const i = el('input', { type: 'file', accept: 'video/mp4,video/*', 'aria-label': `Local copy of reference ${r}` });
      i.addEventListener('change', () => { if (i.files?.[0]) h.referenceFile(r, i.files[0]); });
      l.append(`${r}: `, i);
      return l;
    });
    const note = el('p', { class: 'hpSource' }, `Optional: choose your local copies (${REF_FILES.A}, ${REF_FILES.B}) to see the reference frame beside the model. They are played from your disk only; nothing is uploaded or bundled.`);
    this.root.append(this.section('Reference poses', [this.row([refSel]), note, ...files]));
    // box
    const box = this.cfg.box;
    this.root.append(this.section('Test box', [
      this.slider('Width (cm)', 18, 36, 0.5, box.size[0] * 100, (v) => { this.cfg.box.size[0] = v / 100; }),
      this.slider('Height (cm)', 12, 28, 0.5, box.size[1] * 100, (v) => { this.cfg.box.size[1] = v / 100; }),
      this.slider('Depth (cm)', 14, 30, 0.5, box.size[2] * 100, (v) => { this.cfg.box.size[2] = v / 100; }),
      this.slider('Across (cm)', -6, 6, 0.5, box.position[0] * 100, (v) => { this.cfg.box.position[0] = v / 100; }),
      this.slider('Distance (cm)', 36, 50, 0.5, -box.position[1] * 100, (v) => { this.cfg.box.position[1] = -v / 100; }),
      this.slider('Turn (deg)', -15, 15, 1, box.yaw, (v) => { this.cfg.box.yaw = v; }),
      this.slider('Lift (cm)', 6, 24, 0.5, this.cfg.lift * 100, (v) => { this.cfg.lift = v / 100; }),
      this.slider('Duration scale', 0.6, 1.8, 0.05, this.cfg.timing.scale, (v) => { this.cfg.timing.scale = v; }),
    ]));
    // grip targets
    const sideSel = el('select', { 'aria-label': 'Grip side to edit' });
    for (const s of ['both', 'left', 'right']) sideSel.append(el('option', { value: s }, s));
    sideSel.addEventListener('change', () => { this.gripSide = sideSel.value as 'both'; });
    const g = this.cfg.grip.right;
    const setG = (k: 'height' | 'depth' | 'fingerTilt', v: number): void => {
      if (this.gripSide !== 'left') this.cfg.grip.right[k] = v;
      if (this.gripSide !== 'right') this.cfg.grip.left[k] = v;
    };
    this.root.append(this.section('Grip targets', [
      this.row([el('span', {}, 'Edit'), sideSel]),
      this.slider('Palm height (%)', 30, 70, 1, g.height * 100, (v) => setG('height', v / 100)),
      this.slider('Palm from front (%)', 20, 60, 1, g.depth * 100, (v) => setG('depth', v / 100)),
      this.slider('Finger lean (deg)', 40, 75, 1, g.fingerTilt, (v) => setG('fingerTilt', v)),
      this.slider('Finger touch offset (mm)', -2, 4, 0.5, 0, (v) => {
        const o = v / 1000;
        for (const side of this.gripSide === 'both' ? ['left', 'right'] as const : [this.gripSide]) this.cfg.grip[side].fingerOffsets = [o, o, o, o];
      }),
    ]));
    // look
    const skin = el('select', { 'aria-label': 'Skin tone' });
    for (const s of Object.keys(SKIN_TONES)) skin.append(el('option', { value: s }, s));
    const len = el('select', { 'aria-label': 'Sleeve length' });
    for (const s of ['long', 'rolled', 'short']) len.append(el('option', { value: s }, s));
    const pat = el('select', { 'aria-label': 'Sleeve pattern' });
    for (const [v, label] of [['plain', 'plain'], ['knit', 'knit'], ['plaid', 'plaid'], ['gingham', 'gingham (Christmas example)']]) pat.append(el('option', { value: v }, label));
    const colour = el('input', { type: 'color', value: '#6b7280', 'aria-label': 'Sleeve colour' });
    const look = (): void => h.look(skin.value as keyof typeof SKIN_TONES, len.value as SleeveLength, pat.value as SleevePattern, colour.value);
    for (const s of [skin, len, pat]) s.addEventListener('change', look);
    colour.addEventListener('input', look);
    this.root.append(this.section('Look', [this.row([skin, len, pat, colour])]));
    this.root.append(this.section('Measurements', [this.readout]));
    this.setOpen(open);
  }

  private section(title: string, kids: HTMLElement[]): HTMLElement {
    const s = el('section');
    s.append(el('h2', {}, title), ...kids);
    return s;
  }
  private row(kids: (HTMLElement | string)[]): HTMLElement { const r = el('div', { class: 'hpRow' }); r.append(...kids); return r; }
  private slider(label: string, min: number, max: number, step: number, value: number, set: (v: number) => void): HTMLElement {
    const l = el('label', { class: 'hpSlider' });
    const out = el('output', {}, String(value.toFixed(step < 1 ? 1 : 0)));
    const i = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
    i.addEventListener('input', () => { out.textContent = Number(i.value).toFixed(step < 1 ? 1 : 0); set(Number(i.value)); this.h.config(this.cfg); });
    l.append(el('span', {}, label), i, out);
    return l;
  }

  setOpen(open: boolean): void {
    this.root.hidden = !open;
    this.toggle.setAttribute('aria-expanded', String(open));
  }

  /** Reflect playback state (called every frame). */
  sync(clip: string, requested: string, t: number, duration: number, playing: boolean, source: string): void {
    if (this.clipSel.value !== requested) this.clipSel.value = requested;
    this.playBtn.textContent = playing ? 'Pause' : 'Play';
    if (!this.scrubbing) { this.scrub.max = String(duration); this.scrub.value = String(t); }
    this.timeLbl.textContent = `${t.toFixed(2)} / ${duration.toFixed(2)} s`;
    this.source.textContent = clip === requested ? `Source: ${source}` : `${clip} (on the way to ${requested})`;
  }
}
