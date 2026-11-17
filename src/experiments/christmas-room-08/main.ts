// Christmas room 08: the eight-reference environment demo's review route (christmas-room-08.html; built only by
// `npm run build:review`). Free exploration for owner review, not a guest experience:
//   WASD / arrow keys walk, Q / E turn, mouse drag looks; touch: joystick (top-left toggle) and drag to look.
//   Keys 1-8 jump to the eight reference-matched views (development aid).
//   ?panel=1   development panel (views, live costs)    ?w=270|360   internal art width (default 360)
//   ?frame=fill fill the window (phones default)
import * as THREE from 'three';
import { applyFrame, detectFrameMode } from '../../app/frame';
import { ART_WIDTHS, DEFAULT_ART_WIDTH, RoomScene8 } from './scene';
import { WalkController } from './controls';
import { REFERENCE_VIEWS, START } from './layout';
import { COLLIDERS } from './nav';
import './page.css';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app')!;
const frameMode = detectFrameMode(true);
const artWidth = ART_WIDTHS.includes(Number(q.get('w')) as 270 | 360) ? Number(q.get('w')) : DEFAULT_ART_WIDTH;

const canvas = document.createElement('canvas');
canvas.className = 'c8Canvas';
// the temporary joystick toggle: icon only, with an accessible name (no visible wording)
const toggle = document.createElement('button');
toggle.type = 'button'; toggle.className = 'c8Toggle';
toggle.innerHTML = '<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" shape-rendering="crispEdges"><rect x="3" y="11" width="10" height="3" fill="currentColor"/><rect x="7" y="5" width="2" height="6" fill="currentColor"/><rect x="5" y="1" width="6" height="5" fill="currentColor"/><rect x="6" y="2" width="2" height="2" fill="#fff6dc"/></svg>';
const joystick = document.createElement('div'); joystick.className = 'c8Joy';
const knob = document.createElement('div'); knob.className = 'c8Knob'; joystick.append(knob);
const err = document.createElement('div'); err.className = 'c8Error'; err.hidden = true;
app.append(canvas, joystick, toggle, err);

let joyOn = matchMedia('(hover: none), (pointer: coarse)').matches;
const syncToggle = (): void => {
  joystick.hidden = !joyOn;
  toggle.setAttribute('aria-pressed', String(joyOn));
  toggle.setAttribute('aria-label', joyOn ? 'Hide walking joystick' : 'Show walking joystick');
};
toggle.addEventListener('click', () => { joyOn = !joyOn; syncToggle(); });
syncToggle();

let room: RoomScene8;
try { room = new RoomScene8(canvas, artWidth); }
catch (e) { err.hidden = false; err.textContent = 'This room could not start (WebGL unavailable).'; throw e; }
const walker = new WalkController(room.camera, START);
walker.attach(canvas, joystick, knob, () => joyOn);

const resize = (): void => {
  const scale = applyFrame(app, frameMode);
  room.resize(app.clientWidth, app.clientHeight, (window.devicePixelRatio || 1) * scale);
  frame();
};

// ------------------------------------------------------------------ loop (pauses while the tab is hidden)
let time = 0, last = 0, raf = 0, frozen = false;
const frameTimes: number[] = [];
function frame(): void { room.render(); }
function loop(now: number): void {
  raf = requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  if (last) { frameTimes.push(now - last); if (frameTimes.length > 240) frameTimes.shift(); }
  last = now;
  if (frozen) return;
  time += dt;
  walker.update(dt);
  room.tick(time);
  frame();
}
function start(): void { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
function stop(): void { cancelAnimationFrame(raf); raf = 0; }
document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
window.addEventListener('resize', resize);
window.addEventListener('keydown', (e) => { const n = Number(e.key); if (n >= 1 && n <= 8) view(n - 1); });
resize();
start();

function view(i: number): void { walker.lookAt(REFERENCE_VIEWS[i]); room.tick(time); frame(); }

// ------------------------------------------------------------------ hooks for scripted checks and captures
const exp = {
  room, walker, frameTimes, artWidth, views: REFERENCE_VIEWS.map((v) => `${v.ref}: ${v.label}`), colliders: COLLIDERS.length,
  view,
  clock: (): number => time,
  running: (): boolean => raf !== 0,
  freeze(t: number): void { frozen = true; time = t; room.tick(t); frame(); },
  unfreeze(): void { frozen = false; },
  /** Advance the walker with an explicit input for `seconds` in 1/60 s steps (collision as in play). */
  step(input: { forward?: number; strafe?: number; turn?: number }, seconds: number): void {
    const n = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < n; i++) walker.step({ forward: input.forward ?? 0, strafe: input.strafe ?? 0, turn: input.turn ?? 0 }, 1 / 60);
    frame();
  },
  look(dYaw: number, dPitch: number): void { walker.look(dYaw, dPitch); frame(); },
  pose: (): { pos: number[]; yaw: number; pitch: number; eye: number } => ({ pos: [...walker.pos], yaw: walker.yaw, pitch: walker.pitch, eye: room.camera.position.y }),
  joystickVisible: (): boolean => joyOn,
  ready: true,
};
(window as unknown as { __demo: typeof exp; __THREE: typeof THREE }).__demo = exp;

// ------------------------------------------------------------------ development panel (?panel=1 only)
if (q.get('panel') === '1') {
  const p = document.createElement('div'); p.className = 'c8Panel';
  const t = document.createElement('div'); t.textContent = 'Christmas room 08 (demo, not approved)'; p.append(t);
  REFERENCE_VIEWS.forEach((v, i) => { const b = document.createElement('button'); b.textContent = `${i + 1} ${v.label}`; b.addEventListener('click', () => view(i)); p.append(b); });
  const out = document.createElement('pre'); p.append(out);
  (frameMode === 'portrait' ? document.body : app).append(p);
  setInterval(() => {
    const s = room.stats(), f = [...frameTimes].sort((a, b) => a - b), pct = (x: number): number => f[Math.min(f.length - 1, Math.floor(f.length * x))] ?? 0;
    out.textContent = `pos ${walker.pos.map((v) => v.toFixed(2)).join(', ')} yaw ${(walker.yaw * 57.3).toFixed(0)}\nrender ${s.renderW}x${s.renderH} x${s.scale}\ncalls ${s.calls} tris ${s.triangles}\nhalos ${s.halos} instances ${s.instances}\nmerged ${room.merge.mergedMeshes}/${room.merge.meshesBefore}\nbuild ${room.buildMs.toFixed(0)} ms\nframe p50 ${pct(0.5).toFixed(1)} p95 ${pct(0.95).toFixed(1)} ms\n(software timings are comparative only)`;
  }, 500);
}
