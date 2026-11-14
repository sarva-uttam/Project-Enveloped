// Christmas camera/reveal demonstration (christmas.html, development review route; built only by
// `npm run build:review`). The shared invitation page (App) running the Christmas set, with a review panel
// beside the 384 x 832 portrait on a desktop (a "Review" drawer inside the stage on a phone):
//   presets      paused at each beat: opening, arrival, approach, contact, lift, reveal, placement, closing
//   ?view=<preset>  open paused at a beat        ?light=evening|neutral|night   ?glow=halo|none
//   ?palette=<id>   Christmas test palettes        ?speed=0.5   slow motion       ?panel=0  no panel
//   ?chrome=0       hide the page chrome (clean captures)
//   ?style=crisp    Crisp Pixel treatment (default Detailed 3D)   ?px=216|270|360  Crisp Pixel internal width target
// The orbit inspection is a separate mode (pauses the journey; never part of the invitation).
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Raycaster, Box3 } from 'three';
import { App, CHRISTMAS_MENU } from '../app/app';
import { COPY } from '../config/copy';
import { KIT_PALETTES } from '../config/template';
import { LIGHT_PRESETS, type LightPreset } from '../christmas/lighting';
import type { GlowMode } from '../christmas/glow';
import { CHRISTMAS_JOURNEY } from '../christmas/journey';
import { CHRISTMAS_STYLES, STYLE_LABELS } from '../christmas/style';
import { CRISP_RESOLUTIONS } from '../render/crisp';

const q = new URLSearchParams(location.search);
const light = (LIGHT_PRESETS as readonly string[]).includes(q.get('light') ?? '') ? (q.get('light') as LightPreset) : 'evening';
const glow: GlowMode = q.get('glow') === 'none' ? 'none' : 'halo';
const app = new App({ dev: true, design: 'christmas', designOpts: { light, glow } });
(window as unknown as { __app: App }).__app = app;
// three.js classes for the review probes (occlusion rays, clearance boxes); development route only
(window as unknown as { __THREE: unknown }).__THREE = { Raycaster, Box3 };
const state = app.designOpts as { light: LightPreset; glow: GlowMode };

if (q.get('chrome') === '0') {
  const s = document.createElement('style');
  s.textContent = '.topbar,.controls,.note,.prompt,.menu,.kitPanel,.kitDrawer,.pausedTag,.detailsBtn{display:none!important}';
  document.head.append(s);
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const panel = el('div', 'kitPanel');
{
  const inFrame = app.frameMode !== 'portrait';
  const wrap = inFrame ? el('details', 'kitDrawer') : el('div');
  if (inFrame) wrap.append(el('summary', '', 'Review'));
  wrap.append(panel);
  if (q.get('panel') !== '0') (inFrame ? document.getElementById('app')! : document.body).append(wrap);
}

let controls: OrbitControls | null = null;
const setInspect = (on: boolean): void => {
  const exp = app.exp;
  if (!exp) return;
  controls?.dispose(); controls = null;
  exp.inspect = on;
  app.pause.set('inspect', on);
  if (on) {
    controls = new OrbitControls(exp.camera, exp.canvas);
    if (exp.lastCam) controls.target.copy(exp.lastCam.look);
    controls.addEventListener('change', () => exp.render());
    controls.update();
  }
  sync();
};

const out = el('pre', 'kitStats');
function sync(): void {
  const exp = app.exp;
  const btn = (label: string, on: boolean, fn: () => void, data?: string): HTMLButtonElement => { const b = el('button', on ? 'on' : '', label); b.setAttribute('aria-pressed', String(on)); if (data) b.dataset.k = data; b.addEventListener('click', fn); return b; };
  const row = (title: string, ...kids: HTMLElement[]): HTMLElement => { const r = el('div', 'kitRow'); r.append(el('div', 'kitTitle', title), ...kids); return r; };
  const active = el('div', 'kitRow');
  active.innerHTML = '';
  const v = exp?.pipeline.view;
  const res = exp?.style === 'crisp' && v ? ` · ${v.renderW}×${v.renderH} art pixels, ×${v.scale}` : '';
  active.append(el('div', 'kitTitle', 'Active settings'), el('div', 'kitActive', `${STYLE_LABELS[app.designOpts.style ?? 'detailed']}${res} · ${KIT_PALETTES.find((p) => p.id === app.config.paletteId)?.label ?? app.config.paletteId} · ${state.light} light · ${state.glow} glow${exp?.inspect ? ' · orbit inspection' : ''}`));
  const tr = row('Treatment (keeps the journey moment)', ...CHRISTMAS_STYLES.map((id) => btn(STYLE_LABELS[id], app.designOpts.style === id, () => { if (exp?.inspect) setInspect(false); void app.setStyle(id).then(sync); }, `style-${id}`)));
  const px = app.designOpts.crisp?.targetWidth ?? 270;
  const dens = row('Pixel density (Crisp Pixel)', ...CRISP_RESOLUTIONS.map((w) => btn(`${w} wide`, px === w, () => { app.setPixelTarget(w); sync(); }, `px-${w}`)));
  const beats = row('Beats (paused)', ...CHRISTMAS_MENU.map((v) => btn(COPY.christmasViews[v] ?? v, false, () => { if (exp?.inspect) setInspect(false); void app.applyView(v); }, `view-${v}`)));
  const pal = row('Palette', ...KIT_PALETTES.map((p) => btn(p.label, app.config.paletteId === p.id, () => { app.setPalette(p.id); sync(); }, `pal-${p.id}`)));
  const lt = row('Lighting', ...LIGHT_PRESETS.map((l) => btn(l, state.light === l, () => { state.light = l; app.exp?.set?.setPreset(l); app.resize(); sync(); }, `light-${l}`)));
  const gl = row('Glow', ...(['halo', 'none'] as GlowMode[]).map((g) => btn(g, state.glow === g, () => { state.glow = g; app.exp?.set?.setGlow(g); app.resize(); sync(); }, `glow-${g}`)));
  const insp = row('Inspect', btn('Orbit (pauses the journey)', !!exp?.inspect, () => setInspect(!exp?.inspect), 'orbit'),
    ...['1', '0.5', '0.25'].map((v) => btn(`${v}x`, String(app.timeScale) === v, () => { app.timeScale = Number(v); sync(); }, `speed-${v}`)));
  const links = el('div', 'kitRow');
  links.innerHTML = '<div class="kitTitle">Related</div><a href="kit.html?view=vignette">Kit review</a> · <a href="kit.html?view=top">Top-down plan</a> · <a href="dev.html?t=detailed">Stage 2 box journey</a>';
  const note = el('div', 'kitRow');
  note.textContent = `Proposal (${CHRISTMAS_JOURNEY.status}). Camera keys, stops and timings: src/christmas/journey.ts.`;
  panel.replaceChildren(active, tr, ...(app.designOpts.style === 'crisp' ? [dens] : []), beats, pal, lt, gl, insp, out, links, note);
}
app.timeScale = Number(q.get('speed') ?? 1) || 1;
sync();

let synced: unknown = null;
let syncedView = '';
setInterval(() => {
  const exp = app.exp;
  if (!exp) { out.textContent = 'loading…'; return; }
  const vk = `${exp.pipeline.view.renderW}x${exp.pipeline.view.renderH}`;
  if (synced !== exp || syncedView !== vk) { synced = exp; syncedView = vk; sync(); }
  const s = exp.stats(), f = app.frameStats(), j = exp.journey;
  out.textContent = [
    `phase ${j.phase}  t=${j.t.toFixed(2)}  owner ${j.owner}`,
    `${s.style || 'detailed'}  render ${s.renderW}x${s.renderH} x${s.scale}  calls ${s.calls}  tris ${s.triangles}`,
    `geo ${s.geometries}  tex ${s.textures}  programs ${s.programs}  warm-up ${app.warmUpMs.toFixed(0)} ms`,
    `frame p50 ${f.p50} ms  p95 ${f.p95} ms  (software timings on a desktop are comparative only)`,
    `pickups ${j.counts.pickups} reveals ${j.counts.reveals} places ${j.counts.places} ignored taps ${j.counts.ignoredTaps}`,
    `pause [${app.pause.list().join(',')}]  audio ${app.audio.state}${app.audio.muted ? ' (muted)' : ''}`,
  ].join('\n');
}, 400);
