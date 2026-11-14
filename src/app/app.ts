// The comparison page: treatment selector, palette choice, repeatable view presets, journey lifecycle
// (loading, failure, pause/resume, hidden tab, mute, restart, reduced motion, resize, disposal).
import { COPY } from '../config/copy';
import { DEFAULT_CONFIG, PALETTES, KIT_PALETTES, CHRISTMAS_LUMINOUS_PALETTE, MUSIC, TREATMENT_IDS, parseConfig, type InvitationConfig, type TreatmentId, type Palette } from '../config/template';
import { Experience, type FrameInfo, type DesignId, type DesignOptions, type SetFactory, type Moment } from './experience';
import { CHRISTMAS_STYLES, STYLE_LABELS, type ChristmasStyle } from '../christmas/style';
import { CRISP_RESOLUTIONS } from '../render/crisp';
import { AudioPlayer } from './audio';
import { PauseController } from './pause';
import { fetchWithProgress, webglAvailable, AssetError } from './assets';
import { HANDS_URL } from '../hands/arms';
import { clearPatternCache } from '../render/textures';
import type { Phase } from '../scene/journey';
import { applyFrame, detectFrameMode, type FrameMode } from './frame';
import { PROP_IDS, type PropId } from '../props';
import { phaseDuration } from '../scene/journey';
import { InvitationReader } from './reader';
import { SAMPLE_CONTENT, LONG_SAMPLE_CONTENT, CHRISTMAS_READER_SECTIONS, cardText, contentText, type InvitationContent } from '../config/invitation-content';
import { PROP } from '../scene/plan';

export type ViewPreset = string;
export interface PresetDef { phase: Phase; t?: number; k?: number }
/** Repeatable view/action presets: the journey is replayed to this exact state, then paused. `k` is a
 *  fraction of the phase (phase lengths differ per prop), `t` seconds into an untimed beat. */
export const PRESETS: Record<string, PresetDef> = {
  opening: { phase: 'approach', t: 1.2 },
  reach: { phase: 'reach', k: 0.55 },
  contact: { phase: 'grip', k: 0.985 }, // grip formed, prop still on its support
  lift: { phase: 'lift', k: 0.5 },
  hold: { phase: 'awaitPlace', t: 0.6 },
  place: { phase: 'place', k: 0.985 }, // resting on the support, before the hands let go
  release: { phase: 'release', k: 0.5 },
  // Stage 1 names kept so earlier review links still work
  interaction: { phase: 'lift', t: 0 },
  reveal: { phase: 'awaitPlace', t: 0.6 },
};
export const MENU_PRESETS: readonly ViewPreset[] = ['opening', 'reach', 'contact', 'lift', 'hold', 'place', 'release', 'journey'];

/** Christmas demonstration review presets (paused at each beat; review proposal). */
export const CHRISTMAS_PRESETS: Record<string, PresetDef> = {
  opening: { phase: 'intro', t: 0 },
  arrival: { phase: 'arrive', t: 3.6 }, // door open, the camera stepping through the doorway
  lookaround: { phase: 'approach', t: 1.7 }, // the measured look across the room, mid-sweep (the tree)
  approach: { phase: 'approach', t: 4.6 }, // turning from the look-around to the console
  reach: { phase: 'reach', k: 0.6 },
  contact: { phase: 'grip', k: 0.985 }, // palms meet the lower sides of the box, still on the runner
  hold: { phase: 'reveal', t: 0.02 }, // carried in both palms, drawn toward the viewer
  emerging: { phase: 'reveal', k: 0.27 }, // the card rising out of the open box
  midflip: { phase: 'reveal', k: 0.42 }, // the card mid-turn on its way to the viewer
  settled: { phase: 'reveal', k: 0.775 }, // the 3D card settled face-on in the reading position, just before the hand-over
  reading: { phase: 'awaitPlace', t: 0.6 }, // the invitation reading view
  placement: { phase: 'place', k: 0.82 }, // returning: the box being set back on the console
  closing: { phase: 'done', t: 1.0 },
  // earlier review names kept so their links still open a sensible beat
  lift: { phase: 'lift', k: 0.5 },
  reveal: { phase: 'awaitPlace', t: 0.6 },
};
export const CHRISTMAS_MENU: readonly ViewPreset[] = ['opening', 'arrival', 'lookaround', 'approach', 'reach', 'contact', 'hold', 'emerging', 'midflip', 'reading', 'placement', 'closing', 'journey'];

export interface AppOptions { dev: boolean; design?: DesignId; designOpts?: DesignOptions }

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};

export class App {
  exp: Experience | null = null;
  config: InvitationConfig;
  readonly pause = new PauseController();
  readonly audio = new AudioPlayer();
  private readonly root = document.getElementById('app')!;
  readonly stage = el('div');
  private readonly ui: Record<string, HTMLElement> = {};
  private last = 0;
  private raf = 0;
  private dirty = true;
  private building: Promise<void> | null = null;
  reducedForced: boolean | null = null;
  readonly frameTimes: number[] = [];
  readonly onFrame: ((info: FrameInfo, dt: number) => void)[] = [];
  private lastInfo: FrameInfo | null = null;
  private resizeObs: ResizeObserver | null = null;
  /** Component demonstration prop (development comparison choice, not part of the invitation config). */
  propId: PropId = 'box';
  /** Portrait frame on desktop, fill on phones (src/app/frame.ts). */
  frameMode: FrameMode = 'fill';
  /** Visual scale of the portrait frame (1 when filling). The canvas renders at dpr x scale. */
  frameScale = 1;

  /** Which set the journey runs in (development choice per route, not part of the invitation config). */
  readonly design: DesignId;
  readonly palettes: readonly Palette[];
  readonly presets: Record<string, PresetDef>;
  readonly menu: readonly ViewPreset[];
  /** Christmas route: styling treatment, light, glow and pixel settings of the next build (kept across
   *  rebuilds, so switching treatment keeps the other review choices). */
  readonly designOpts: DesignOptions;
  /** Christmas route: the invitation's structured content and its reading view. */
  readonly content: InvitationContent | null;
  reader: InvitationReader | null = null;
  /** Christmas route: look-around variant (?look=short|0; review only). */
  readonly look: string | null;

  constructor(readonly opts: AppOptions) {
    const q = new URLSearchParams(location.search);
    this.design = opts.design ?? 'test-room';
    const xmas = this.design === 'christmas';
    const st = q.get('style') as ChristmasStyle | null;
    const px = Number(q.get('px'));
    this.designOpts = { ...opts.designOpts, style: st && CHRISTMAS_STYLES.includes(st) ? st : opts.designOpts?.style ?? 'detailed', crisp: { ...opts.designOpts?.crisp, ...(px >= 96 && px <= 1080 ? { targetWidth: Math.round(px) } : {}) } };
    // the Christmas demonstration offers the Christmas test palettes (cranberry & gold evening first) and
    // runs in Detailed 3D; the comparison page keeps its treatments and palettes
    this.palettes = xmas ? KIT_PALETTES : PALETTES;
    this.presets = xmas ? CHRISTMAS_PRESETS : PRESETS;
    this.menu = xmas ? CHRISTMAS_MENU : MENU_PRESETS;
    const t = q.get('t') as TreatmentId | null;
    const candidate = {
      ...DEFAULT_CONFIG,
      treatment: xmas ? 'detailed' as const : t && TREATMENT_IDS.includes(t) ? t : DEFAULT_CONFIG.treatment,
      paletteId: this.palettes.some((p) => p.id === q.get('palette')) ? q.get('palette')! : xmas ? CHRISTMAS_LUMINOUS_PALETTE.id : DEFAULT_CONFIG.paletteId,
      musicId: MUSIC.some((m) => m.id === q.get('music')) ? q.get('music')! : DEFAULT_CONFIG.musicId,
    };
    // the customer configuration rules (parseConfig) cover the comparison template; the Christmas review
    // route's test palette ids are validated against its own list above
    const parsed = xmas ? { ok: true as const, config: candidate } : parseConfig(candidate);
    this.config = parsed.ok ? parsed.config : DEFAULT_CONFIG;
    // Christmas: the card prints the short fields of the structured invitation content (sample content,
    // or the long-content check with ?content=long)
    this.content = xmas ? (q.get('content') === 'long' ? LONG_SAMPLE_CONTENT : SAMPLE_CONTENT) : null;
    if (this.content) this.config = { ...this.config, text: cardText(this.content) };
    this.look = xmas ? q.get('look') : null;
    const pr = q.get('prop') as PropId | null;
    this.propId = !xmas && pr && PROP_IDS.includes(pr) ? pr : 'box';
    if (q.get('reduced') === '1') this.reducedForced = true;
    if (q.get('reduced') === '0') this.reducedForced = false;
    this.frameMode = detectFrameMode(opts.dev);
    this.frameScale = applyFrame(this.root, this.frameMode);
    window.addEventListener('resize', () => { this.frameScale = applyFrame(this.root, this.frameMode); this.resize(); });
    this.buildUI();
    this.pause.onChange((p) => { this.audio.setPaused(p); this.syncControls(); this.dirty = true; });
    document.addEventListener('visibilitychange', () => this.pause.set('hidden', document.visibilityState === 'hidden'));
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => this.applyReduced());
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(this.stage);
    window.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && (e.target === document.body || e.target === this.stage)) { e.preventDefault(); this.tap(); }
    });
    const view = q.get('view') as ViewPreset | null;
    void this.build(view && view in this.presets ? { preset: view } : undefined);
    this.raf = requestAnimationFrame(this.loop);
  }

  get reduced(): boolean { return this.reducedForced ?? matchMedia('(prefers-reduced-motion: reduce)').matches; }
  private applyReduced(): void { if (this.exp) { this.exp.reduced = this.reduced; this.dirty = true; } }

  // ------------------------------------------------------------------ UI
  private buildUI(): void {
    const r = this.root;
    this.stage.id = 'stage';
    this.stage.tabIndex = 0;
    this.stage.setAttribute('aria-label', 'Interactive 3D invitation. Tap or press Space at each prompt.');
    r.append(this.stage);
    const fade = el('div', 'fade'); r.append(fade); this.ui.fade = fade;

    const top = el('div', 'topbar');
    const seg = el('div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Graphics treatment');
    for (const id of this.design === 'christmas' ? [] : TREATMENT_IDS) {
      const b = el('button', '', COPY.treatmentLabels[id]);
      b.dataset.treatment = id;
      b.addEventListener('click', () => void this.setTreatment(id));
      seg.append(b);
    }
    if (this.design === 'christmas') {
      // the Christmas styling comparison: both treatments over the same room, camera, timing and hands
      seg.setAttribute('aria-label', 'Graphics treatment');
      for (const id of CHRISTMAS_STYLES) {
        const b = el('button', 'styleBtn', STYLE_LABELS[id]);
        b.dataset.style = id;
        b.addEventListener('click', (e) => { e.stopPropagation(); void this.setStyle(id); });
        seg.append(b);
      }
    }
    if (seg.childElementCount) top.append(seg);
    const sw = el('div', 'seg');
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', 'Colour palette');
    for (const p of this.palettes) {
      const b = el('button', 'swatch');
      b.dataset.palette = p.id;
      b.title = p.label;
      b.setAttribute('aria-label', `Palette: ${p.label}`);
      const s = el('span');
      const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
      s.style.background = this.design === 'christmas'
        ? `linear-gradient(135deg, ${hex(p.panel)} 0 33%, ${hex(p.foliage)} 33% 66%, ${hex(p.metal)} 66%)`
        : `linear-gradient(135deg, ${hex(p.wall)} 0 33%, ${hex(p.tableCloth)} 33% 66%, ${hex(p.propBase)} 66%)`;
      b.append(s);
      b.addEventListener('click', () => this.setPalette(p.id));
      sw.append(b);
    }
    top.append(sw);
    top.append(el('div', 'spacer'));
    const viewsBtn = el('button', 'iconbtn', 'Views');
    viewsBtn.setAttribute('aria-haspopup', 'true');
    viewsBtn.setAttribute('aria-expanded', 'false');
    top.append(viewsBtn);
    r.append(top);

    const menu = el('div', 'menu');
    menu.setAttribute('role', 'menu');
    for (const v of this.menu) {
      const b = el('button', '', (this.design === 'christmas' ? COPY.christmasViews[v] : undefined) ?? COPY.views[v] ?? v);
      b.setAttribute('role', 'menuitem');
      b.dataset.view = v;
      b.addEventListener('click', () => { menu.classList.remove('open'); viewsBtn.setAttribute('aria-expanded', 'false'); void this.applyView(v); });
      menu.append(b);
    }
    menu.append(el('div', 'sep'));
    for (const m of MUSIC) {
      const b = el('button', '', `Music: ${m.label}`);
      b.dataset.music = m.id;
      b.addEventListener('click', () => { menu.classList.remove('open'); this.setMusic(m.id); });
      menu.append(b);
    }
    viewsBtn.addEventListener('click', () => { const o = menu.classList.toggle('open'); viewsBtn.setAttribute('aria-expanded', String(o)); });
    r.append(menu);
    this.ui.menu = menu;

    const ctr = el('div', 'controls');
    const pauseB = el('button', 'iconbtn', COPY.pause);
    pauseB.addEventListener('click', () => this.pause.set('user', !this.pause.has('user')));
    const muteB = el('button', 'iconbtn', COPY.mute);
    muteB.addEventListener('click', () => { this.audio.setMuted(!this.audio.muted); this.syncControls(); });
    const restartB = el('button', 'iconbtn', COPY.restart);
    restartB.addEventListener('click', () => this.replay());
    ctr.append(pauseB, muteB, restartB);
    r.append(ctr);
    Object.assign(this.ui, { pauseB, muteB, restartB });

    const prompt = el('button', 'prompt');
    prompt.hidden = true;
    prompt.addEventListener('click', (e) => { e.stopPropagation(); this.tap(); });
    r.append(prompt);
    this.ui.prompt = prompt;
    this.stage.addEventListener('click', () => {
      menu.classList.remove('open');
      // an open details sheet takes the tap (closes) instead of advancing the journey
      if (this.detailsOpen) { this.setDetails(false); return; }
      this.tap();
    });

    const note = el('div', 'note', this.design === 'christmas' ? COPY.christmasNote : COPY.placeholderNote);
    r.append(note);

    const t = this.config.text;
    // Invitation details. The printed card is the visual focus of the reveal and carries the same text;
    // this HTML copy is (1) announced to screen readers when the card is revealed, (2) a readable text
    // sheet the guest can open with the Details button while the card is held, and (3) the fallback when
    // the 3D room cannot start. It is never shown over the reveal unasked.
    const details = el('section', 'details');
    details.setAttribute('aria-label', COPY.showDetails);
    details.hidden = true;
    details.innerHTML = `<h2></h2><p class="hosts"></p><p class="occ"></p><p class="when"></p><p class="venue"></p><p class="small"></p><button class="close"></button>`;
    details.querySelector('.close')!.textContent = COPY.closeDetails;
    details.addEventListener('click', (e) => { e.stopPropagation(); this.setDetails(false); });
    details.querySelector('h2')!.textContent = t.heading;
    details.querySelector('.hosts')!.textContent = t.hosts;
    details.querySelector('.occ')!.textContent = t.occasion;
    details.querySelector('.when')!.textContent = `${t.date} · ${t.time}`;
    details.querySelector('.venue')!.textContent = t.venue;
    details.querySelector('.small')!.textContent = t.note;
    r.append(details);
    this.ui.details = details;
    const detailsB = el('button', 'detailsBtn', COPY.details);
    detailsB.hidden = true;
    detailsB.setAttribute('aria-haspopup', 'dialog');
    detailsB.addEventListener('click', (e) => { e.stopPropagation(); this.setDetails(true); });
    r.append(detailsB);
    this.ui.detailsB = detailsB;
    const sr = el('div', 'srOnly');
    sr.setAttribute('role', 'status');
    r.append(sr);
    this.ui.sr = sr;

    const paused = el('div', 'pausedTag', COPY.paused);
    paused.hidden = true;
    r.append(paused);
    this.ui.paused = paused;

    const loading = el('div', 'overlay');
    loading.setAttribute('role', 'status');
    loading.innerHTML = `<p></p><div class="bar"><div></div></div>`;
    loading.querySelector('p')!.textContent = COPY.loading;
    r.append(loading);
    this.ui.loading = loading;

    const err = el('div', 'overlay');
    err.hidden = true;
    err.setAttribute('role', 'alert');
    err.innerHTML = `<h1></h1><p class="msg"></p><button class="retry"></button><button class="secondary show"></button>`;
    err.querySelector('h1')!.textContent = COPY.errorTitle;
    err.querySelector('.retry')!.textContent = COPY.retry;
    err.querySelector('.show')!.textContent = COPY.showDetails;
    err.querySelector('.retry')!.addEventListener('click', () => void this.build());
    err.querySelector('.show')!.addEventListener('click', () => {
      // Christmas: the complete invitation in the reading view; the comparison page: the details sheet
      if (this.reader) this.reader.openStatic(() => { err.hidden = false; (err.querySelector('.show') as HTMLButtonElement).focus(); });
      else this.setDetails(true);
      err.hidden = true;
    });
    r.append(err);
    this.ui.error = err;
    if (this.content) {
      const read = el('button', 'readBtn', 'Read the invitation');
      read.hidden = true;
      read.setAttribute('aria-haspopup', 'dialog');
      read.addEventListener('click', (e) => { e.stopPropagation(); this.reader?.openStatic(); });
      r.append(read);
      this.ui.read = read;
      // last child of the stage: everything before it is made inert while it is open
      this.reader = new InvitationReader(r, { content: this.content, sections: CHRISTMAS_READER_SECTIONS, cardAspect: PROP.card.w / PROP.card.h, onClose: () => this.closeReading() });
    }
    this.syncControls();
  }

  private syncControls(): void {
    this.ui.pauseB.textContent = this.pause.has('user') ? COPY.resume : COPY.pause;
    this.ui.pauseB.setAttribute('aria-pressed', String(this.pause.has('user')));
    this.ui.muteB.textContent = this.audio.muted ? COPY.unmute : COPY.mute;
    this.ui.paused.hidden = !this.pause.has('user');
    this.root.querySelectorAll<HTMLButtonElement>('[data-treatment]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.treatment === this.config.treatment)));
    this.root.querySelectorAll<HTMLButtonElement>('[data-style]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === this.designOpts.style)));
    if (this.design === 'christmas') this.root.dataset.activeStyle = this.designOpts.style;
    this.root.querySelectorAll<HTMLButtonElement>('[data-palette]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.palette === this.config.paletteId)));
    if (this.reader) this.reader.setPalette(this.palettes.find((p) => p.id === this.config.paletteId) ?? this.palettes[0]);
    this.root.querySelectorAll<HTMLButtonElement>('[data-music]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.music === this.config.musicId)));
  }

  private showError(kind: 'webgl' | 'asset', detail = ''): void {
    this.ui.loading.hidden = true;
    this.ui.error.hidden = false;
    this.ui.error.querySelector('.msg')!.textContent = kind === 'webgl' ? COPY.errorWebGL : COPY.errorAsset;
    this.ui.error.dataset.kind = kind;
    if (detail) console.warn(detail);
  }

  // ------------------------------------------------------------------ build / switch
  /** Build (or rebuild) the scene for the current config, optionally restoring a journey state. */
  async build(restore?: { preset: string } | { phase: Phase; t: number; paused: boolean; moment?: Moment }): Promise<void> {
    if (this.building) await this.building;
    this.building = this.doBuild(restore);
    try { await this.building; } finally { this.building = null; }
  }

  private async doBuild(restore?: { preset: string } | { phase: Phase; t: number; paused: boolean; moment?: Moment }): Promise<void> {
    this.ui.error.hidden = true;
    this.ui.loading.hidden = false;
    const bar = this.ui.loading.querySelector('.bar > div') as HTMLElement;
    bar.style.width = '5%';
    this.disposeExperience();
    if (!webglAvailable()) { this.showError('webgl'); return; }
    let buf: ArrayBuffer;
    try {
      buf = await fetchWithProgress(HANDS_URL, (l, t) => { bar.style.width = `${t ? Math.round((l / t) * 90) : 50}%`; });
    } catch (e) {
      this.showError('asset', e instanceof AssetError ? e.message : String(e));
      return;
    }
    // the Christmas set is loaded only by the Christmas route (kept out of the comparison page's bundle)
    let makeSet: SetFactory | undefined;
    if (this.design === 'christmas') {
      try {
        const { ChristmasSet, arrivalVariant } = await import('../christmas/journey');
        const arrival = arrivalVariant(this.look);
        makeSet = (kit, scene, reg, renderer, text) => new ChristmasSet(kit, scene, reg, renderer, text, arrival);
      } catch (e) { this.showError('asset', String(e)); return; }
    }
    const canvas = document.createElement('canvas');
    this.stage.append(canvas);
    let exp: Experience;
    try {
      exp = new Experience(canvas, this.config, this.propId, makeSet, this.designOpts);
      await exp.attachHands(buf);
    } catch (e) {
      canvas.remove();
      this.showError(String(e).includes('WebGL') ? 'webgl' : 'asset', String(e));
      return;
    }
    exp.reduced = this.reduced;
    exp.listeners.push((ev) => {
      if (ev.type === 'start') void this.audio.start(this.config.musicId);
      if (ev.type === 'reveal') this.audio.playChime();
    });
    // only the active scene's canvas counts: disposing a previous scene deliberately loses its context
    canvas.addEventListener('webglcontextlost', (e) => { if (this.exp?.canvas !== canvas) return; e.preventDefault(); this.showError('webgl', 'context lost'); });
    this.exp = exp;
    this.resize();
    this.warmUpMs = exp.warmUp(); // compile and upload everything behind the loading screen
    bar.style.width = '100%';
    if (restore && 'preset' in restore) this.seekPreset(restore.preset);
    else if (restore) { this.seek(restore, restore.paused); if (restore.moment) exp.restoreMoment(restore.moment); }
    this.ui.loading.hidden = true;
    this.dirty = true;
    this.syncControls();
  }

  private disposeExperience(): void {
    if (!this.exp) return;
    const c = this.exp.canvas;
    this.exp.dispose();
    c.remove();
    clearPatternCache();
    this.exp = null;
  }

  async setTreatment(id: TreatmentId): Promise<void> {
    if (id === this.config.treatment && this.exp) return;
    const j = this.exp?.journey;
    const keep = j ? { phase: j.phase, t: j.t, paused: this.pause.has('user') } : undefined;
    this.config = { ...this.config, treatment: id };
    this.updateUrl();
    await this.build(keep);
  }

  /** Christmas route: switch styling treatment. The scene is rebuilt (the previous renderer and every GPU
   *  resource it held are released) and the journey is restored to the same moment: phase, time, idle clock
   *  and sway, so the camera and hands are exactly where they were, paused or running as before. */
  async setStyle(id: ChristmasStyle): Promise<void> {
    if (this.design !== 'christmas' || (id === this.designOpts.style && this.exp)) return;
    if (this.building) await this.building;
    const exp = this.exp;
    const keep = exp ? { phase: exp.journey.phase, t: exp.journey.t, paused: this.pause.has('user'), moment: exp.moment() } : undefined;
    this.designOpts.style = id;
    this.updateUrl();
    this.syncControls();
    await this.build(keep);
  }

  /** Crisp Pixel internal width target (review comparison; no rebuild: only the passes are resized). */
  setPixelTarget(w: number): void {
    this.designOpts.crisp = { ...this.designOpts.crisp, targetWidth: w };
    const c = this.exp?.pipeline.crisp;
    if (c) { c.settings.targetWidth = w; this.resize(); }
    this.updateUrl();
  }
  static readonly PIXEL_TARGETS = CRISP_RESOLUTIONS;

  /** Switch the demonstration prop: a new scene with the same treatment and palette; the journey restarts
   *  at the same moment (a time past the new prop's phase length carries into its next phase). */
  async setProp(id: PropId): Promise<void> {
    if (id === this.propId && this.exp) return;
    const j = this.exp?.journey;
    this.propId = id;
    this.updateUrl();
    await this.build(j ? { phase: j.phase, t: j.t, paused: this.pause.has('user') } : undefined);
    this.syncControls();
  }

  /** Replay to a named preset and pause there. */
  seekPreset(v: ViewPreset): void {
    const p = this.presets[v];
    if (!p) return;
    const t = p.k !== undefined ? p.k * phaseDuration(p.phase, this.exp?.journey.durations) : (p.t ?? 0);
    this.seek({ phase: p.phase, t }, true);
  }

  setPalette(id: string): void {
    this.config = { ...this.config, paletteId: id };
    this.exp?.setPalette(id);
    this.updateUrl();
    this.syncControls();
    this.dirty = true;
  }

  setMusic(id: string): void {
    this.config = { ...this.config, musicId: id };
    if (this.audio.state !== 'none') void this.audio.play(id);
    this.updateUrl();
    this.syncControls();
  }

  private updateUrl(): void {
    const q = new URLSearchParams(location.search);
    if (this.design === 'christmas') {
      q.delete('t');
      if (this.designOpts.style === 'crisp') q.set('style', 'crisp'); else q.delete('style');
      const px = this.designOpts.crisp?.targetWidth;
      if (this.designOpts.style === 'crisp' && px) q.set('px', String(px)); else q.delete('px');
    } else q.set('t', this.config.treatment);
    q.set('palette', this.config.paletteId);
    q.set('music', this.config.musicId);
    if (this.propId === 'box') q.delete('prop'); else q.set('prop', this.propId);
    q.delete('view');
    history.replaceState(null, '', `${location.pathname}?${q.toString()}`);
  }

  async applyView(v: ViewPreset): Promise<void> {
    if (this.building) await this.building;
    if (!this.exp) return;
    if (v === 'journey') { this.replay(); this.pause.set('user', false); return; }
    this.seekPreset(v);
  }

  /** Replay the journey from the entrance to an exact (phase, t), tapping at beats. Deterministic. */
  seek(target: { phase: Phase; t: number }, pauseAfter: boolean): void {
    const exp = this.exp;
    if (!exp) return;
    exp.replay();
    const listeners = exp.listeners.splice(0); // no audio while fast-forwarding
    for (let i = 0; i < 4000; i++) {
      const j = exp.journey;
      if (j.phase === target.phase) { exp.advance(Math.max(0, target.t - j.t)); break; }
      if (j.phase === 'intro' || j.phase === 'awaitPickup' || j.phase === 'awaitPlace') exp.tap();
      else exp.advance(0.05);
    }
    exp.listeners.push(...listeners);
    this.pause.set('user', pauseAfter);
    this.dirty = true;
  }

  // ------------------------------------------------------------------ interaction
  /** Close from the reading view: the journey's tap at the reading beat (returns the card to the box). A
   *  guest pause is lifted first, so Close always does what it says. */
  closeReading(): void {
    if (!this.exp) return;
    if (this.pause.has('user')) this.pause.set('user', false);
    this.tap();
  }

  tap(): void {
    if (!this.exp || this.pause.paused) return;
    const ev = this.exp.tap();
    if (ev.length) this.dirty = true;
  }

  replay(): void {
    this.exp?.replay();
    this.pause.set('user', false);
    this.dirty = true;
  }

  resize(): void {
    if (!this.exp) return;
    // layout size (unaffected by the frame's CSS scale); render at the scaled device resolution
    this.exp.resize(Math.max(1, this.stage.clientWidth), Math.max(1, this.stage.clientHeight), (window.devicePixelRatio || 1) * this.frameScale);
    if (this.reader) { this.reader.layout(); this.exp.readingRect = this.reader.ndcCardRect(); }
    this.dirty = true;
  }

  // ------------------------------------------------------------------ loop
  private readonly loop = (now: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    if (this.last) { this.frameTimes.push(now - this.last); if (this.frameTimes.length > 600) this.frameTimes.shift(); }
    this.last = now;
    const exp = this.exp;
    if (!exp) return;
    const running = !this.pause.paused;
    if (running) exp.advance(dt * this.timeScale);
    if (running || this.dirty) {
      const info = exp.pose();
      exp.render();
      this.lastInfo = info;
      this.dirty = false;
      this.updateOverlay(info);
      for (const fn of this.onFrame) fn(info, dt);
    }
  };

  private updateOverlay(info: FrameInfo): void {
    if (this.reader) {
      this.reader.apply(info.reader);
      (this.ui.read as HTMLButtonElement).hidden = !(info.phase === 'done' && !this.reader.open);
    }
    const revealed = info.details > 0.5;
    (this.ui.detailsB as HTMLButtonElement).hidden = !revealed;
    if (!revealed && this.detailsOpen && this.exp) this.setDetails(false);
    // announce the revealed invitation once per reveal
    const sr = this.ui.sr;
    const text = revealed ? this.detailsText() : '';
    if (sr.textContent !== text) sr.textContent = text;
    this.ui.fade.style.opacity = String(info.fade);
    const p = this.ui.prompt as HTMLButtonElement;
    const label = info.phase === 'intro' ? `${COPY.start}<small>${COPY.startHint}</small>` : info.phase === 'awaitPickup' ? COPY.pickUp : info.phase === 'awaitPlace' ? COPY.placeBack : info.phase === 'done' ? COPY.replay : '';
    p.hidden = !label || !!this.reader?.open || (!!this.reader && info.phase === 'awaitPlace');
    if (p.dataset.phase !== info.phase) { p.innerHTML = label; p.dataset.phase = info.phase; }
    p.onclick = info.phase === 'done' ? (e) => { e.stopPropagation(); this.replay(); } : null;
  }

  get info(): FrameInfo | null { return this.lastInfo; }

  /** Journey playback speed (dev route slow-motion inspection; 1 on the comparison page). */
  timeScale = 1;
  /** Time spent compiling/uploading in the last build's warm-up (diagnostics). */
  warmUpMs = 0;
  detailsOpen = false;
  setDetails(open: boolean): void {
    this.detailsOpen = open;
    this.ui.details.hidden = !open;
    if (open) (this.ui.details.querySelector('.close') as HTMLButtonElement).focus({ preventScroll: true });
  }

  private detailsText(): string {
    if (this.content) return contentText(this.content, CHRISTMAS_READER_SECTIONS);
    const t = this.config.text;
    return [t.heading, t.hosts, t.occasion, `${t.date}, ${t.time}`, t.venue].join('. ');
  }

  /** Frame interval statistics (ms) over the recorded window. */
  frameStats(): { n: number; p50: number; p95: number; max: number; fps: number } {
    const a = [...this.frameTimes].sort((x, y) => x - y);
    if (!a.length) return { n: 0, p50: 0, p95: 0, max: 0, fps: 0 };
    const q = (f: number): number => a[Math.min(a.length - 1, Math.floor(f * a.length))];
    const mean = a.reduce((s, x) => s + x, 0) / a.length;
    return { n: a.length, p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +a[a.length - 1].toFixed(2), fps: +(1000 / mean).toFixed(1) };
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.resizeObs?.disconnect();
    this.disposeExperience();
    this.audio.dispose();
  }
}
