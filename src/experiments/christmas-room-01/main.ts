// Christmas room experiment 01: review route (christmas-room-01.html; built only by `npm run build:review`).
// The guest-facing view is the portrait with one "Enter room" control (pass 4: the tap opens the door and
// starts the whole sequence). A development panel beside the
// portrait offers shots, slow motion, an orbit inspection, the internal width and live cost figures.
//   ?panel=0     clean view (captures)          ?w=270|360   internal art width (default 360)
//   ?reduced=1   force reduced motion           ?frame=fill  fill the window (phones default)
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as THREE from 'three';
import { applyFrame, detectFrameMode } from '../../app/frame';
import { ART_WIDTHS, DEFAULT_ART_WIDTH, RoomScene } from './scene';
import { doorClearance, pathClearance, SECTIONS, SEQUENCE } from './camera';
import { FOOTSTEP } from './layout';
import './page.css';

/** Development-only review views (fixed poses covering every side of the room; never offered to guests). */
const REVIEW_VIEWS: Record<string, { pos: number[]; look: number[]; hfov: number }> = {
  'entrance wall': { pos: [0.3, 1.6, -5.0], look: [0.0, 1.35, 0.5], hfov: 84 },
  'window wall (left)': { pos: [1.7, 1.6, -3.1], look: [-2.5, 1.3, -3.1], hfov: 96 },
  'seating wall (right)': { pos: [-1.6, 1.6, -3.0], look: [2.5, 1.0, -3.0], hfov: 96 },
  'fireplace wall': { pos: [0.0, 1.6, -0.7], look: [0.0, 1.45, -6.2], hfov: 80 },
  ceiling: { pos: [0.0, 1.3, -3.1], look: [0.0, 3.8, -3.1], hfov: 104 },
  floor: { pos: [0.9, 3.55, -2.6], look: [0.9, 0.0, -2.6], hfov: 104 },
  'porch (outside)': { pos: [-0.73, 1.6, 3.6], look: [-0.73, 1.35, 0.0], hfov: 70 },
  // the door from above (hinge position and swing; use with the door controls)
  'door from above': { pos: [-0.95, 3.1, -0.6], look: [-0.95, 0.0, -0.6], hfov: 70 },
  'door (inside)': { pos: [1.0, 1.6, -2.7], look: [-1.0, 1.1, -0.2], hfov: 66 },
};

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
try { room = new RoomScene(canvas, artWidth); if (reducedMotion) room.rig.footstep = 0; }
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
// (the door's opening is applied from the rig's clock in room.render(), so every path through the code agrees)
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
  // reduced motion: a short dip to dark and a cut to the arrival view (door open, no travel, no footsteps)
  fade.classList.add('crOn');
  setTimeout(() => { room.rig.jump('end'); room.tick(time); frame(); fade.classList.remove('crOn'); document.body.dataset.crState = 'end'; }, 260);
}
enterBtn.addEventListener('click', enter);

/** Back to the closed-door porch view: camera, door and sequence clock all return to their start (development
 *  panel only; a guest never needs it). */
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
const doorClear = doorClearance();
const exp = {
  room, enter, reset, frameTimes, reducedMotion, artWidth, clearance, doorClear, sequence: SEQUENCE, sections: SECTIONS,
  /** Ambient clock (seconds; stops while the tab is hidden). */
  clock: (): number => time,
  running: (): boolean => raf !== 0,
  /** Stop the clock at time t (deterministic stills); seek(k) poses the move at progress k. */
  freeze(t: number): void { frozen = true; time = t; room.tick(t); frame(); },
  unfreeze(): void { frozen = false; },
  seek(k: number): void { room.rig.seek(k); enterBtn.classList.toggle('crGone', k > 0); room.tick(time); frame(); },
  /** Pose the sequence at time t (s after the tap). */
  at(t: number): void { exp.seek(t / SEQUENCE.total); },
  /** Development: play one stretch of the sequence, or the door alone (camera held), or fix the door. */
  playRange(t0: number, t1: number): void { enterBtn.classList.add('crGone'); room.rig.playRange(t0, t1); },
  playDoor(): void { enterBtn.classList.add('crGone'); room.rig.playDoor(); },
  setDoor(f: number | null): void { room.rig.setDoor(f); frame(); },
  setFootstep(m: number): void { room.rig.footstep = reducedMotion ? 0 : m; },
  /** Development review view by name (see REVIEW_VIEWS). */
  view(name: string): void { const v = REVIEW_VIEWS[name]; if (!v) throw new Error(`unknown view ${name}`); enterBtn.classList.add('crGone'); room.rig.inspect(v.pos, v.look, v.hfov); room.tick(time); frame(); },
  views: Object.keys(REVIEW_VIEWS),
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
  btn('replay sequence', () => { reset(); enter(); });
  h('Sections (each plays alone; the guest sequence has no pauses)');
  for (const sct of SECTIONS) btn(sct.label, () => exp.playRange(sct.t0, sct.t1));
  h('Door (hinge component, development review)');
  btn('replay door only', () => { reset(); exp.playDoor(); });
  for (const f of [0, 0.5, 1]) btn(`door ${f}`, () => exp.setDoor(f));
  btn('door follows sequence', () => exp.setDoor(null));
  h('Motion');
  for (const s of [1, 0.5, 0.25]) btn(`${s}x`, () => { room.rig.speed = s; });
  for (const [label, m] of [['footsteps off', 0], ['footsteps default', FOOTSTEP.amount], ['footsteps 2x', FOOTSTEP.amount * 2]] as const) btn(label, () => exp.setFootstep(m));
  for (const k of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) btn(`at ${k}`, () => exp.seek(k));
  h('Room review views (development only)');
  for (const name of Object.keys(REVIEW_VIEWS)) btn(name, () => exp.view(name));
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
    out.textContent = `state ${room.rig.state} ${room.rig.phase} t ${room.rig.t.toFixed(2)}/${SEQUENCE.total.toFixed(2)} s\ndoor ${room.door.fraction.toFixed(2)} footstep ${room.rig.footstep.toFixed(3)} m\nrender ${s.renderW}x${s.renderH} x${s.scale}\ncalls ${s.calls} tris ${s.triangles}\ngeo ${s.geometries} tex ${s.textures} prog ${s.programs}\nhalos ${s.halos} instances ${s.instances}\nmerged ${room.merge.mergedMeshes}/${room.merge.meshesBefore} meshes\nbuild ${room.buildMs.toFixed(0)} ms\nframe p50 ${pct(0.5).toFixed(1)} p95 ${pct(0.95).toFixed(1)} ms\n(software timings are comparative only)\npath clearance ${clearance.min.toFixed(2)} m (${clearance.nearest}; margin ${clearance.margin.toFixed(2)})\ndoor clearance ${doorClear.min.toFixed(2)} m (${doorClear.part} at ${doorClear.at.toFixed(2)} s)\nreduced motion ${reducedMotion}`;
  }, 500);
}
