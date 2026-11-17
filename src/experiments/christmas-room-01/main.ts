// Christmas room experiment 01: review route (christmas-room-01.html; built only by `npm run build:review`).
// The guest-facing view is the portrait with one "Enter room" control. A development panel beside the
// portrait offers shots, slow motion, an orbit inspection, the internal width and live cost figures.
//   ?panel=0     clean view (captures)          ?w=270|360   internal art width (default 360)
//   ?reduced=1   force reduced motion           ?frame=fill  fill the window (phones default)
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as THREE from 'three';
import { applyFrame, detectFrameMode } from '../../app/frame';
import { ART_WIDTHS, DEFAULT_ART_WIDTH, RoomScene } from './scene';
import { pathClearance, PATH_CLEARANCE } from './camera';
import './page.css';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app')!;
const frameMode = detectFrameMode(true);
const reducedMotion = q.get('reduced') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const artWidth = ART_WIDTHS.includes(Number(q.get('w')) as 270 | 360) ? Number(q.get('w')) : DEFAULT_ART_WIDTH;

const canvas = document.createElement('canvas');
canvas.className = 'crRoomCanvas';
const enterBtn = document.createElement('button');
enterBtn.className = 'crEnter'; enterBtn.type = 'button'; enterBtn.textContent = 'Enter room';
const fade = document.createElement('div'); fade.className = 'crFade';
const err = document.createElement('div'); err.className = 'crError'; err.hidden = true;
app.append(canvas, fade, enterBtn, err);

let room: RoomScene;
try { room = new RoomScene(canvas, artWidth); }
catch (e) {
  err.hidden = false; err.textContent = 'This room could not start (WebGL unavailable).';
  enterBtn.remove();
  throw e;
}

const resize = (): void => {
  const scale = applyFrame(app, frameMode);
  room.resize(app.clientWidth, app.clientHeight, (window.devicePixelRatio || 1) * scale);
  frame();
};

// ------------------------------------------------------------------ loop (pauses while the tab is hidden)
let time = 0, last = 0, raf = 0, frozen = false, inspecting = false;
const frameTimes: number[] = [];
function frame(): void { room.render(); }
function loop(now: number): void {
  raf = requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  if (last) { frameTimes.push(now - last); if (frameTimes.length > 240) frameTimes.shift(); }
  last = now;
  if (frozen) return;
  time += dt;
  if (!inspecting) room.rig.update(dt);
  room.tick(time);
  frame();
  if (room.rig.state === 'end') document.body.dataset.crState = 'end';
}
function start(): void { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
function stop(): void { cancelAnimationFrame(raf); raf = 0; }
document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

// ------------------------------------------------------------------ the one guest control
function enter(): void {
  // repeated taps do nothing (the disabled flag also covers the reduced-motion cut's short delay)
  if (room.rig.state !== 'start' || enterBtn.disabled) return;
  enterBtn.disabled = true; enterBtn.classList.add('crGone');
  document.body.dataset.crState = 'moving';
  if (!reducedMotion) { room.rig.enter(); return; }
  // reduced motion: a short dip to dark and a cut, no travel
  fade.classList.add('crOn');
  setTimeout(() => { room.rig.jump('end'); room.tick(time); frame(); fade.classList.remove('crOn'); document.body.dataset.crState = 'end'; }, 260);
}
enterBtn.addEventListener('click', enter);

/** Back to the threshold view (development panel only). */
function reset(): void {
  room.rig.jump('start'); enterBtn.disabled = false; enterBtn.classList.remove('crGone');
  document.body.dataset.crState = 'start'; frame();
}

window.addEventListener('resize', resize);
resize();
document.body.dataset.crState = 'start';
start();

// ------------------------------------------------------------------ hooks for scripted review captures
const clearance = pathClearance();
const exp = {
  room, enter, reset, frameTimes, reducedMotion, artWidth, clearance,
  /** Ambient clock (seconds; stops while the tab is hidden). */
  clock: (): number => time,
  running: (): boolean => raf !== 0,
  /** Stop the clock at time t (deterministic stills); seek(k) poses the move at progress k. */
  freeze(t: number): void { frozen = true; time = t; room.tick(t); frame(); },
  unfreeze(): void { frozen = false; },
  seek(k: number): void { room.rig.seek(k); room.tick(time); frame(); },
  ready: true,
};
(window as unknown as { __exp: typeof exp; __THREE: typeof THREE }).__exp = exp;
(window as unknown as { __THREE: typeof THREE }).__THREE = THREE;

// ------------------------------------------------------------------ development panel
if (q.get('panel') !== '0') {
  const p = document.createElement('div'); p.className = 'crPanel';
  const h = (t: string): void => { const d = document.createElement('div'); d.className = 't'; d.textContent = t; p.append(d); };
  const btn = (label: string, fn: () => void): void => { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', fn); p.append(b); };
  h('Christmas room 01 (experiment, not approved)');
  btn('start shot', reset);
  btn('enter (guest)', enter);
  btn('end shot', () => { room.rig.jump('end'); enterBtn.classList.add('crGone'); frame(); });
  h('Move');
  for (const s of [1, 0.5, 0.25]) btn(`${s}x`, () => { room.rig.speed = s; });
  for (const k of [0.25, 0.5, 0.75]) btn(`at ${k}`, () => exp.seek(k));
  h('Inspect');
  let orbit: OrbitControls | null = null;
  btn('orbit', () => {
    if (orbit) { orbit.dispose(); orbit = null; inspecting = false; room.rig.seek(room.rig.progress); return; }
    inspecting = true;
    orbit = new OrbitControls(room.camera, canvas);
    orbit.target.copy(new THREE.Vector3(0, 1, -4)); orbit.update();
  });
  btn(frozen ? 'run' : 'freeze', () => { frozen = !frozen; });
  h('Internal width (reloads)');
  for (const w of ART_WIDTHS) btn(`${w}${w === artWidth ? ' ✓' : ''}`, () => { q.set('w', String(w)); location.search = q.toString(); });
  const out = document.createElement('pre'); p.append(out);
  (frameMode === 'portrait' ? document.body : app).append(p);
  setInterval(() => {
    const s = room.stats(), f = [...frameTimes].sort((a, b) => a - b);
    const pct = (x: number): number => f[Math.min(f.length - 1, Math.floor(f.length * x))] ?? 0;
    out.textContent = `state ${room.rig.state} ${(room.rig.progress * 100).toFixed(0)}%\nrender ${s.renderW}x${s.renderH} x${s.scale}\ncalls ${s.calls} tris ${s.triangles}\ngeo ${s.geometries} tex ${s.textures} prog ${s.programs}\nhalos ${s.halos} instances ${s.instances}\nmerged ${room.merge.mergedMeshes}/${room.merge.meshesBefore} meshes\nbuild ${room.buildMs.toFixed(0)} ms\nframe p50 ${pct(0.5).toFixed(1)} p95 ${pct(0.95).toFixed(1)} ms\n(software timings are comparative only)\npath clearance ${clearance.min.toFixed(2)} m (${clearance.nearest}; need ${PATH_CLEARANCE})\nreduced motion ${reducedMotion}`;
  }, 500);
}
