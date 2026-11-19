// Christmas main action: review route (christmas-action.html; built only by `npm run build:review`).
// Opening (light dimming, Begin) -> free exploration of room 08 -> entering point 2 starts the
// directed action once -> the held letter is read -> close -> seated ending with the dimming back. No restart.
//   ?dev=1   development controls: stage jumps, scrub, pause, replay, jump to the invitation
//   ?w=270|360 art width     ?frame=fill fill the window     ?motion=reduce force reduced motion
import * as THREE from 'three';
import { applyFrame, detectFrameMode } from '../../app/frame';
import { ART_WIDTHS, DEFAULT_ART_WIDTH, RoomScene8 } from '../christmas-room-08/scene';
import { WalkController } from '../christmas-room-08/controls';
import { START } from '../christmas-room-08/layout';
import { ActionMarker } from '../christmas-room-08/marker';
import { DEFAULT_MARKER, DEFAULT_SETTINGS } from '../christmas-room-08/planning';
import { ActionTrigger, type ActionStartEvent } from '../../components/action-trigger/trigger';
import { Hands } from '../../components/hands';
import { adaptTree, crispMaterialUniforms } from '../../render/crisp';
import { CHRISTMAS_READER_SECTIONS, SAMPLE_CONTENT } from '../../config/invitation-content';
import { MainAction, STAGES, type StageName } from './action';
import { LetterReader } from './reader';
import { CHRISTMAS_SCENE } from './config';
import '../christmas-room-08/page.css';
import './page.css';

type Phase = 'opening' | 'explore' | 'action' | 'reading' | 'closing' | 'ending';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app')!;
const frameMode = detectFrameMode(true);
const artWidth = ART_WIDTHS.includes(Number(q.get('w')) as 270 | 360) ? Number(q.get('w')) : DEFAULT_ART_WIDTH;
const cfg = CHRISTMAS_SCENE;

// ------------------------------------------------------------------ page structure
const canvas = document.createElement('canvas'); canvas.className = 'c8Canvas';
const toggle = document.createElement('button');
toggle.type = 'button'; toggle.className = 'c8Toggle';
toggle.innerHTML = '<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" shape-rendering="crispEdges"><rect x="3" y="11" width="10" height="3" fill="currentColor"/><rect x="7" y="5" width="2" height="6" fill="currentColor"/><rect x="5" y="1" width="6" height="5" fill="currentColor"/><rect x="6" y="2" width="2" height="2" fill="#fff6dc"/></svg>';
const joystick = document.createElement('div'); joystick.className = 'c8Joy';
const knob = document.createElement('div'); knob.className = 'c8Knob'; joystick.append(knob);
const dim = document.createElement('div'); dim.className = 'caDim';
const begin = document.createElement('button'); begin.type = 'button'; begin.className = 'caBegin'; begin.textContent = 'Begin';
const veil = document.createElement('div'); veil.className = 'caVeil';
const err = document.createElement('div'); err.className = 'c8Error'; err.hidden = true;
app.append(canvas, joystick, toggle, veil, dim, begin, err);

let room: RoomScene8;
try { room = new RoomScene8(canvas, artWidth); }
catch (e) { err.hidden = false; err.textContent = 'This room could not start (WebGL unavailable).'; throw e; }
const walker = new WalkController(room.camera, START);
walker.settings = { ...DEFAULT_SETTINGS };
let joyOn = matchMedia('(hover: none), (pointer: coarse)').matches;
walker.attach(canvas, joystick, knob, () => joyOn && phase === 'explore');
walker.enabled = false;
const syncToggle = (): void => {
  const show = phase === 'explore';
  toggle.hidden = !show;
  joystick.hidden = !(show && joyOn);
  toggle.setAttribute('aria-pressed', String(joyOn));
  toggle.setAttribute('aria-label', joyOn ? 'Hide walking joystick' : 'Show walking joystick');
};
toggle.addEventListener('click', () => { joyOn = !joyOn; syncToggle(); });

// ------------------------------------------------------------------ hands, props, marker and trigger
const crisp = room.pipeline.crisp ? crispMaterialUniforms(room.pipeline.crisp.settings) : null;
const hands = new Hands({ crisp, style: cfg.handStyle });
hands.group.visible = false;
room.scene.add(hands.group);
const action = new MainAction(hands);
room.scene.add(action.gift.root, action.seated.root);
if (crisp) {
  adaptTree(action.gift.root, crisp, () => ({ band: 1, hueKeep: 0.4, outline: 1, detail: 1 }));
  adaptTree(action.seated.root, crisp, () => ({ band: 1, hueKeep: 0.4, outline: 1, detail: 1 }));
}
const marker = new ActionMarker({ ...DEFAULT_MARKER, x: action.cfg.seat.x, z: action.cfg.seat.z });
room.scene.add(marker.group);
const trigger = new ActionTrigger({ x: action.cfg.seat.x, z: action.cfg.seat.z, radius: DEFAULT_MARKER.radius });
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
const reduced = (): boolean => q.get('motion') === 'reduce' || reducedQuery.matches;
marker.reducedMotion = reduced();
reducedQuery.addEventListener?.('change', () => { marker.reducedMotion = reduced(); });

const invitation = new LetterReader(SAMPLE_CONTENT, CHRISTMAS_READER_SECTIONS, () => closeInvitation());
app.append(invitation.root);

// ------------------------------------------------------------------ the sequence state
let phase: Phase = 'opening';
let time = 0;          // ambient clock (fire, snow, glow)
let actionT = 0;       // action clock (seconds since the trigger)
let paused = false;    // development pause
const log: { phase: Phase; t: number; time: number }[] = [];
const setPhase = (p: Phase): void => { phase = p; log.push({ phase: p, t: actionT, time }); syncToggle(); app.dataset.phase = p; };

// Fades run on the scene clock (not CSS timers), so they pause with a hidden tab and record frame-exactly.
interface Fade { from: number; to: number; t0: number; dur: number }
const fadeValue = (f: Fade): number => (f.dur <= 0 ? f.to : f.from + (f.to - f.from) * Math.min(1, Math.max(0, (time - f.t0) / f.dur)));
const fadeTo = (f: Fade, to: number, dur: number): void => { f.from = fadeValue(f); f.to = to; f.t0 = time; f.dur = dur; };
const overlayFade: Fade = { from: 1, to: 1, t0: 0, dur: 0 }, veilFade: Fade = { from: 0, to: 0, t0: 0, dur: 0 }, inviteFade: Fade = { from: 0, to: 0, t0: 0, dur: 0 };
let pending: { at: number; fn: () => void } | null = null;
const overlays = (on: boolean, seconds: number): void => fadeTo(overlayFade, on ? 1 : 0, seconds);
function drawFades(): void {
  const o = fadeValue(overlayFade), e = o * o * (3 - 2 * o);
  dim.style.opacity = String(e * cfg.dim);
  begin.style.opacity = String(phase === 'opening' ? e : 0);
  veil.style.opacity = String(fadeValue(veilFade));
  const iv = fadeValue(inviteFade);
  invitation.root.style.opacity = String(iv);
  if (!invitation.open && !invitation.hidden && iv <= 0) invitation.finish();
}

function opening(): void {
  setPhase('opening');
  walker.enabled = false;
  walker.lookAt(START);
  room.camera.fov = DEFAULT_SETTINGS.fov; room.camera.updateProjectionMatrix();
  hands.group.visible = false;
  action.closeT = null; actionT = 0;
  trigger.reset(); marker.reset();
  invitation.hide(); invitation.finish();
  handShift = 0;
  action.idle(time);
  overlays(true, 0);
  begin.hidden = false; begin.disabled = false;
  fadeTo(veilFade, 0, 0); fadeTo(inviteFade, 0, 0); pending = null;
}

function beginExploring(): void {
  if (phase !== 'opening') return;
  begin.disabled = true;
  overlays(false, cfg.fade.opening);
  setPhase('explore');
  pending = { at: time + cfg.fade.opening, fn: () => { begin.hidden = true; } };
  walker.enabled = true;
  canvas.focus?.();
}
begin.addEventListener('click', beginExploring);

trigger.onStart((e: ActionStartEvent) => {
  if (phase !== 'explore') return;
  walker.enabled = false;                       // clears held input
  marker.fadeOut(time);
  action.start({ pos: room.camera.position.clone(), yaw: walker.yaw, pitch: walker.pitch, fov: room.camera.fov });
  actionT = 0;
  hands.group.visible = true;
  setPhase('action');
  log.push({ phase: 'action', t: e.n, time });
  if (reduced()) reducedJump(action.at.handoff + action.cfg.timing.handoff);
});

/** Reduced motion: a brief fade to the next restrained tableau instead of the moving sequence. */
function reducedJump(to: number, then?: () => void): void {
  fadeTo(veilFade, 1, cfg.fade.reduced);
  pending = { at: time + cfg.fade.reduced, fn: () => { actionT = to; then?.(); fadeTo(veilFade, 0, cfg.fade.reduced); } };
}

function showInvitation(): void {
  if (phase === 'reading') return;
  actionT = action.duration;
  setPhase('reading');
  if (!invitation.open) { invitation.show(); fadeTo(inviteFade, 1, reduced() ? 0.2 : 0.6); }
}

function closeInvitation(): void {
  // closed while it was still blending in over the letter: finish the handoff first
  if (phase === 'action' && actionT >= action.at.handoff) { actionT = action.duration; setPhase('reading'); }
  if (phase !== 'reading') return;
  fadeTo(inviteFade, 0, reduced() ? 0.2 : cfg.fade.close);
  setPhase('closing');
  action.closeT = 0;
  if (reduced()) reducedJump(actionT, () => { action.closeT = action.closeDuration; });
}

function ending(): void {
  setPhase('ending');
  overlays(true, action.cfg.close.dim);
}

// ------------------------------------------------------------------ frame loop (pauses while the tab is hidden)
let last = 0, raf = 0;
const frameTimes: number[] = [];
/** The letter drags the holding hand a little while it moves, and the hand settles back as it slides through. */
let handShift = 0;
function syncReading(dt: number): void {
  invitation.update(dt);
  const pull = Math.max(-24, Math.min(24, -invitation.velocity * 0.035));
  handShift += (pull - handShift) * (1 - Math.exp(-dt * 8));
  action.reading = { ...invitation.current, handShift };
}
function advance(dt: number): void {
  time += dt;
  syncReading(dt);
  if (pending && time >= pending.at) { const p = pending; pending = null; p.fn(); }
  if (phase === 'explore') { walker.update(dt); trigger.check(walker.pos[0], walker.pos[1]); }
  marker.update(time);
  room.tick(time);
  if (phase === 'opening' || phase === 'explore') action.idle(time);
  else {
    if (phase === 'action' && !paused) {
      actionT = Math.min(action.duration, actionT + dt);
      // the flying letter blends into the panel: it fades in over the paper during the handoff
      if (actionT >= action.at.handoff && !invitation.open && !reduced()) { invitation.show(); fadeTo(inviteFade, 1, action.cfg.timing.handoff); }
      if (actionT >= action.duration) showInvitation();
    }
    if (phase === 'closing' && action.closeT !== null && !paused) {
      action.closeT = Math.min(action.closeDuration, action.closeT + dt);
      if (action.closeT >= action.closeDuration) ending();
    }
    action.apply(actionT, room.camera, time);
  }
  drawFades();
}
function loop(now: number): void {
  raf = requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  if (last) { frameTimes.push(now - last); if (frameTimes.length > 240) frameTimes.shift(); }
  last = now;
  advance(dt);
  room.render();
}
function start(): void { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
function stop(): void { cancelAnimationFrame(raf); raf = 0; }
document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
const resize = (): void => {
  const scale = applyFrame(app, frameMode);
  room.resize(app.clientWidth, app.clientHeight, (window.devicePixelRatio || 1) * scale);
  // the letter is sized from the reading layout (its border and ornaments sit where the text leaves room)
  const sheet = invitation.layout(app.clientWidth, app.clientHeight);
  action.envelope.letter.resize(sheet.width, sheet.height);
  action.reading = { ...invitation.current, handShift };
  room.render();
};
window.addEventListener('resize', resize);
room.camera.fov = DEFAULT_SETTINGS.fov; room.camera.updateProjectionMatrix();
opening();
resize();
start();

// ------------------------------------------------------------------ development controls (?dev=1)
/** Jump to an action time (development): skips the trigger and puts everything at that moment. */
function jump(t: number): void {
  // the marker is already gone, as it is a moment after a real trigger (the development clock does not run
  // during a jump, so its fade is started in the past; set before the trigger, whose handler would start it now)
  if (marker.active) marker.fadeOut(time - 10);
  if (phase === 'opening' || phase === 'explore') {
    overlays(false, 0); begin.hidden = true;
    trigger.start('development', [walker.pos[0], walker.pos[1]]);
  }
  invitation.hide(); invitation.finish();
  action.closeT = null;
  hands.group.visible = true;
  actionT = Math.max(0, Math.min(action.duration, t));
  fadeTo(inviteFade, 0, 0);
  if (actionT >= action.duration) { setPhase('action'); showInvitation(); } else setPhase('action');
  overlays(false, 0);
  action.apply(actionT, room.camera, time);
  marker.update(time); drawFades();
  room.render();
}

if (q.get('dev') === '1') {
  const bar = document.createElement('div'); bar.className = 'caDev';
  const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Jump to stage');
  for (const s of STAGES) { const o = document.createElement('option'); o.value = s; o.textContent = s; sel.append(o); }
  const scrub = document.createElement('input'); scrub.type = 'range'; scrub.min = '0'; scrub.max = String(action.duration); scrub.step = '0.01'; scrub.setAttribute('aria-label', 'Scrub action time');
  const btn = (label: string, fn: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); return b; };
  const pauseB = btn('Pause', () => { paused = !paused; pauseB.textContent = paused ? 'Play' : 'Pause'; });
  const info = document.createElement('output');
  sel.addEventListener('change', () => jump(action.at[sel.value as StageName]));
  scrub.addEventListener('input', () => { paused = true; pauseB.textContent = 'Play'; jump(Number(scrub.value)); });
  bar.append(sel, scrub, pauseB, btn('Invitation', () => jump(action.duration)), btn('Replay', () => { paused = false; opening(); }), info);
  document.body.append(bar);
  setInterval(() => { info.value = `${phase} ${actionT.toFixed(2)}s ${action.stageAt(actionT)}${action.closeT !== null ? ` close ${action.closeT.toFixed(2)}` : ''}`; if (!paused) scrub.value = String(actionT); }, 200);
}

// ------------------------------------------------------------------ hooks for scripted checks and captures
const exp = {
  room, walker, hands, action, marker, trigger, invitation, frameTimes, log,
  phase: (): Phase => phase,
  t: (): number => actionT,
  clock: (): number => time,
  running: (): boolean => raf !== 0,
  begin: beginExploring,
  replay: opening,
  jump,
  setPaused: (p: boolean): void => { paused = p; },
  closeInvitation: (): void => invitation.close.click(),
  /** Advance by `seconds` in 1/60 s steps with an optional walking input (deterministic captures). */
  step(seconds: number, input: { forward?: number; strafe?: number; turn?: number } = {}): void {
    const n = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < n; i++) {
      if (phase === 'explore') walker.step({ forward: input.forward ?? 0, strafe: input.strafe ?? 0, turn: input.turn ?? 0 }, 1 / 60);
      advance(1 / 60);
    }
    room.render();
  },
  look(dYaw: number, dPitch: number): void { walker.look(dYaw, dPitch); room.render(); },
  render: (): void => room.render(),
  stop, start,
  ready: true,
};
(window as unknown as { __ca: typeof exp; __THREE: typeof THREE }).__ca = exp;
