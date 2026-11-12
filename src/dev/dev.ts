// Development route (dev.html): the same comparison page plus diagnostics. Never linked from the
// comparison page and excluded from `npm run build` (only `npm run build:review` includes it).
//   ?hud=0     hide the diagnostics panel          ?chrome=0  hide page chrome (clean captures)
//   ?inspect=1 start in orbit inspection mode       ?pw=240    pixel treatment logical width
//   ?frame=wide fill the desktop window (wider inspection; the default is the phone portrait)
//   ?pr=1.5    pixel-ratio cap for Soft/Detailed (resolution comparison on a phone)
//   ?prop=lantern second test prop (also accepted by the comparison page)
//   ?speed=0.25 journey playback speed (slow-motion inspection of the hand action)
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { App } from '../app/app';
import { ARM_FRAME } from '../scene/director';
import { SHOULDER } from '../hands/arms';
import { TREATMENT_IDS } from '../config/template';
import { makeTreatment } from '../treatments';
import { PROP_IDS, type PropId } from '../props';
import { COPY } from '../config/copy';

const q = new URLSearchParams(location.search);
const app = new App({ dev: true });
(window as unknown as { __app: App }).__app = app;
// arm-framing parameters, live (framing measurement and tuning from the browser console or probes)
(window as unknown as { __tune: unknown }).__tune = { ARM_FRAME, SHOULDER };

if (q.get('chrome') === '0') {
  const s = document.createElement('style');
  s.textContent = '.topbar,.controls,.note,.prompt,.menu,.devpanel,.pausedTag,.detailsBtn{display:none!important}';
  document.head.append(s);
}

const panel = document.createElement('div');
panel.className = 'devpanel';
panel.hidden = q.get('hud') === '0';
// diagnostics sit outside the portrait stage on a desktop (inside it when the stage fills a phone)
(app.frameMode === 'portrait' ? document.body : document.getElementById('app')!).append(panel);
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
const applyPw = (): void => { if (app.exp) { app.exp.pipeline.pixelWidth = Number(pw.value); app.resize(); } };
pw.addEventListener('change', applyPw);
// render resolution (full-resolution treatments): compare the measured resolution lever on a real phone
const pr = document.createElement('select');
for (const [v, label] of [['', 'resolution: treatment default'], ['1', 'pixel ratio 1'], ['1.5', 'pixel ratio 1.5'], ['2', 'pixel ratio 2'], ['3', 'pixel ratio 3 (device)']]) { const o = document.createElement('option'); o.value = v; o.textContent = label; pr.append(o); }
pr.value = q.get('pr') ?? '';
const applyPr = (): void => { if (!app.exp) return; app.exp.pipeline.pixelRatioOverride = pr.value ? Number(pr.value) : null; app.resize(); };
pr.addEventListener('change', applyPr);
// slow-motion inspection (e.g. the repaired pickup): journey time runs at this fraction of real time
const speed = document.createElement('select');
for (const v of ['1', '0.5', '0.25', '0.1']) { const o = document.createElement('option'); o.value = v; o.textContent = `speed ${v}x`; speed.append(o); }
speed.value = q.get('speed') ?? '1';
const applySpeed = (): void => { app.timeScale = Number(speed.value); };
speed.addEventListener('change', applySpeed);
applySpeed();
const slowPickup = document.createElement('button');
slowPickup.textContent = 'Slow pickup (0.25x)';
slowPickup.addEventListener('click', () => { speed.value = '0.25'; applySpeed(); app.seek({ phase: 'awaitPickup', t: 0.5 }, false); });
// component comparison: which prop the shared hand mechanism handles (development control only)
const propSel = document.createElement('select');
for (const id of PROP_IDS) { const o = document.createElement('option'); o.value = id; o.textContent = `prop: ${COPY.props[id]}`; propSel.append(o); }
propSel.value = app.propId;
propSel.addEventListener('change', () => void app.setProp(propSel.value as PropId));
const hide = document.createElement('button');
hide.textContent = 'Hide panel';
hide.addEventListener('click', () => { panel.hidden = true; });
tools.append(propSel, inspectBtn, slowPickup, speed, pw, pr, hide);

const summaries = Object.fromEntries(TREATMENT_IDS.map((id) => [id, makeTreatment(id).summary]));
let lastPhase = '';
setInterval(() => {
  const exp = app.exp;
  if (!exp) { out.textContent = 'no scene'; return; }
  if (q.get('pw') && exp.treatment.id === 'pixel' && exp.pipeline.pixelWidth !== Number(pw.value)) applyPw();
  if (pr.value && exp.pipeline.pixelRatioOverride !== Number(pr.value)) applyPr();
  if (q.get('inspect') === '1' && !exp.inspect && lastPhase === '') setInspect(true);
  const s = exp.stats();
  const f = app.frameStats();
  const j = exp.journey;
  lastPhase = j.phase;
  out.textContent = [
    `${s.treatment}  ${exp.pipeline.view.cssW}x${exp.pipeline.view.cssH}@${exp.pipeline.view.dpr}`,
    `render ${s.renderW}x${s.renderH} scale ${s.scale}  warm-up ${app.warmUpMs.toFixed(0)}ms`,
    `calls ${s.calls}  tris ${s.triangles}`,
    `geo ${s.geometries}  tex ${s.textures}  progs ${s.programs}`,
    `frame p50 ${f.p50}ms p95 ${f.p95}ms max ${f.max}  ~${f.fps}fps (n=${f.n})`,
    `${exp.prop.id}  phase ${j.phase} t=${j.t.toFixed(2)} owner ${j.owner}  speed ${app.timeScale}x`,
    `pickups ${j.counts.pickups} reveals ${j.counts.reveals} places ${j.counts.places} ignored ${j.counts.ignoredTaps}`,
    `pen R ${s.penR}mm L ${s.penL}mm  pause [${app.pause.list().join(',')}]`,
    `audio ${app.audio.state}${app.audio.failed ? ' (failed)' : ''}`,
  ].join('\n');
  out.title = summaries[s.treatment as string] ?? '';
}, 400);
