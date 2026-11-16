// Merry Christmas set viewer (merry-christmas.html?stops=1, review route only): the checkpoint-1 stops.
// Checkpoint 1: the continuous set (porch, front door, living room) at the camera stops of the owner's
// journey drawing, with a separate orbit inspection. ?view=<stop>  ?orbit=1  ?door=0..1  ?panel=0
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as THREE from 'three';
import { MerryScene } from '../templates/merry-christmas/scene';
import { REVIEW_STOPS } from '../templates/merry-christmas/stops';
import { applyFrame, detectFrameMode } from '../app/frame';

export {};
const q = new URLSearchParams(location.search);
const app = document.getElementById('app')!;
const stage = document.createElement('div'); stage.id = 'stage'; app.append(stage);
const canvas = document.createElement('canvas'); stage.append(canvas);
const mode = detectFrameMode(true);
const ms = new MerryScene(canvas, undefined, Number(q.get('px')) || 270);
(window as unknown as { __merry: MerryScene; __THREE: typeof THREE }).__merry = ms;
(window as unknown as { __THREE: typeof THREE }).__THREE = THREE;

let view = q.get('view') && REVIEW_STOPS[q.get('view')!] ? q.get('view')! : 'porch';
let door = Number(q.get('door') ?? (view === 'porch' ? 0 : 1));
let controls: OrbitControls | null = null;
const place = (): void => {
  const s = REVIEW_STOPS[view];
  ms.camera.position.set(...s.pos); ms.camera.lookAt(new THREE.Vector3(...s.look));
  door = s.door ?? door; ms.set.door.setState(door);
  if (controls) { controls.target.set(...s.look); controls.update(); }
  ms.invalidateShadow();
};
const resize = (): void => {
  applyFrame(app, mode);
  const w = mode === 'portrait' ? 384 : innerWidth, h = mode === 'portrait' ? 832 : innerHeight;
  const scale = mode === 'portrait' ? Number(getComputedStyle(app).getPropertyValue('--frame-scale')) || 1 : 1;
  ms.resize(w, h, devicePixelRatio * scale);
};
addEventListener('resize', resize);
resize(); place();
if (q.get('orbit') === '1') { controls = new OrbitControls(ms.camera, canvas); place(); }

if (q.get('panel') !== '0') {
  const p = document.createElement('div'); p.className = 'mcReview';
  const title = document.createElement('div'); title.textContent = 'Review stops (checkpoint 1: set only)'; p.append(title);
  for (const k of Object.keys(REVIEW_STOPS)) {
    const b = document.createElement('button'); b.textContent = k; b.dataset.k = k;
    b.addEventListener('click', () => { view = k; place(); });
    p.append(b);
  }
  const o = document.createElement('button'); o.textContent = 'orbit'; o.addEventListener('click', () => { controls = controls ? (controls.dispose(), null) : new OrbitControls(ms.camera, canvas); place(); }); p.append(o);
  const stats = document.createElement('pre'); p.append(stats);
  (mode === 'portrait' ? document.body : app).append(p);
  setInterval(() => { const v = ms.pipeline.view; stats.textContent = `${view}\nrender ${v.renderW}x${v.renderH} x${v.scale}\ncalls ${ms.pipeline.last.calls} tris ${ms.pipeline.last.triangles}\nbatch ${JSON.stringify(ms.set.batch)}`; }, 500);
}

const t0 = performance.now();
const loop = (): void => {
  ms.tick((performance.now() - t0) / 1000);
  controls?.update();
  ms.render();
  requestAnimationFrame(loop);
};
loop();
