// Development route (dev.html): the same comparison page plus diagnostics. Never linked from the
// comparison page and excluded from `npm run build` (only `npm run build:review` includes it).
//   ?hud=0     hide the diagnostics panel          ?chrome=0  hide page chrome (clean captures)
//   ?inspect=1 start in orbit inspection mode       ?pw=240    pixel treatment logical width
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { App } from '../app/app';
import { TREATMENT_IDS } from '../config/template';
import { makeTreatment } from '../treatments';

const q = new URLSearchParams(location.search);
const app = new App({ dev: true });
(window as unknown as { __app: App }).__app = app;

if (q.get('chrome') === '0') {
  const s = document.createElement('style');
  s.textContent = '.topbar,.controls,.note,.prompt,.menu,.devpanel,.pausedTag{display:none!important}';
  document.head.append(s);
}

const panel = document.createElement('div');
panel.className = 'devpanel';
panel.hidden = q.get('hud') === '0';
document.getElementById('app')!.append(panel);
const out = document.createElement('div');
const tools = document.createElement('div');
panel.append(out, tools);

let controls: OrbitControls | null = null;
const inspectBtn = document.createElement('button');
inspectBtn.textContent = 'Inspect (orbit)';
const setInspect = (on: boolean): void => {
  const exp = app.exp;
  if (!exp) return;
  controls?.dispose();
  controls = null;
  exp.inspect = on;
  app.pause.set('inspect', on);
  inspectBtn.textContent = on ? 'Back to journey' : 'Inspect (orbit)';
  if (on) {
    controls = new OrbitControls(exp.camera, exp.canvas);
    const look = exp.lastCam?.look;
    if (look) controls.target.copy(look);
    controls.addEventListener('change', () => { exp.render(); });
    controls.update();
  }
};
inspectBtn.addEventListener('click', () => setInspect(!(app.exp?.inspect ?? false)));
const pw = document.createElement('select');
for (const w of [200, 240, 288, 320, 400]) { const o = document.createElement('option'); o.value = String(w); o.textContent = `pixel width ${w}`; pw.append(o); }
pw.value = q.get('pw') ?? '288';
const applyPw = (): void => { if (app.exp) { app.exp.pipeline.pixelWidth = Number(pw.value); window.dispatchEvent(new Event('resize')); const r = app.stage.getBoundingClientRect(); app.exp.resize(r.width, r.height, devicePixelRatio); } };
pw.addEventListener('change', applyPw);
const hide = document.createElement('button');
hide.textContent = 'Hide panel';
hide.addEventListener('click', () => { panel.hidden = true; });
tools.append(inspectBtn, pw, hide);

const summaries = Object.fromEntries(TREATMENT_IDS.map((id) => [id, makeTreatment(id).summary]));
let lastPhase = '';
setInterval(() => {
  const exp = app.exp;
  if (!exp) { out.textContent = 'no scene'; return; }
  if (q.get('pw') && exp.treatment.id === 'pixel' && exp.pipeline.pixelWidth !== Number(pw.value)) applyPw();
  if (q.get('inspect') === '1' && !exp.inspect && lastPhase === '') setInspect(true);
  const s = exp.stats();
  const f = app.frameStats();
  const j = exp.journey;
  lastPhase = j.phase;
  out.textContent = [
    `${s.treatment}  ${exp.pipeline.view.cssW}x${exp.pipeline.view.cssH}@${exp.pipeline.view.dpr}`,
    `render ${s.renderW}x${s.renderH} scale ${s.scale}`,
    `calls ${s.calls}  tris ${s.triangles}`,
    `geo ${s.geometries}  tex ${s.textures}  progs ${s.programs}`,
    `frame p50 ${f.p50}ms p95 ${f.p95}ms max ${f.max}  ~${f.fps}fps (n=${f.n})`,
    `phase ${j.phase} t=${j.t.toFixed(2)} owner ${j.owner}`,
    `pickups ${j.counts.pickups} reveals ${j.counts.reveals} places ${j.counts.places} ignored ${j.counts.ignoredTaps}`,
    `pen R ${s.penR}mm L ${s.penL}mm  pause [${app.pause.list().join(',')}]`,
    `audio ${app.audio.state}${app.audio.failed ? ' (failed)' : ''}`,
  ].join('\n');
  out.title = summaries[s.treatment as string] ?? '';
}, 400);
