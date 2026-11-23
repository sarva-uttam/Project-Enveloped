// Christmas main action: review route (christmas-action.html; built only by `npm run build:review`).
// Opening (frame, light dimming, Play) -> free exploration of room 08 -> entering point 2 starts the
// directed action once -> the floating letter is read -> close (it leaves diagonally left) -> the guest settles
// deeper and gazes between the fireplace and the tree, with the light dimming back and the frame returning.
// Step 5 screen controls (ui/): Play, Pause, Sound, Share; in the finale Eye (re-read), Replay and RSVP.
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
import { CHRISTMAS_SCENE, CHRISTMAS_UI } from './config';
import { GuidedJourney } from './journey';
import { DecorativeFrame } from './ui/frame';
import { ScreenControls } from './ui/controls';
import { createIconButton } from './ui/button';
import { INVITATION_CARD, RsvpDialog } from './ui/rsvp';
import { createBrandMark } from './ui/brand';
import { Music } from './ui/music';
import { shareLink, shareTarget } from './ui/share';
import '../christmas-room-08/page.css';
import './page.css';
import './ui/ui.css';

type Phase = 'opening' | 'explore' | 'action' | 'reading' | 'closing' | 'ending';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app')!;
const frameMode = detectFrameMode(true);
const artWidth = ART_WIDTHS.includes(Number(q.get('w')) as 270 | 360) ? Number(q.get('w')) : DEFAULT_ART_WIDTH;
const cfg = CHRISTMAS_SCENE, ui = CHRISTMAS_UI;

// ------------------------------------------------------------------ page structure
const canvas = document.createElement('canvas'); canvas.className = 'c8Canvas';
const joystick = document.createElement('div'); joystick.className = 'c8Joy';
const knob = document.createElement('div'); knob.className = 'c8Knob'; joystick.append(knob);
const dim = document.createElement('div'); dim.className = 'caDim';
const veil = document.createElement('div'); veil.className = 'caVeil';
const err = document.createElement('div'); err.className = 'c8Error'; err.hidden = true;
const frame = new DecorativeFrame(app);
const music = new Music(ui.music);
const controls = new ScreenControls({
  play: () => beginExploring(), replay: () => replayFromFinale(), eye: () => reread(), rsvp: () => openRsvp(),
  pause: () => togglePause(), share: () => void shareInvitation(), sound: () => music.toggleMute(), nav: () => switchNav(),
}, music, ui.sizes);
const rsvpDialog = new RsvpDialog(ui.rsvp.kind === 'whatsapp' ? ui.rsvp : { number: null, title: ui.shareTitle, card: INVITATION_CARD });
// scene branding: bottom-centre inside the frame, only on the opening and finale screens (never with a card or letter)
const sceneBrand = createBrandMark('dark', 'xcBrandScene');
music.onChange = () => controls.syncSound();
app.append(canvas, joystick, veil, dim, frame.root, sceneBrand, controls.root, err, rsvpDialog.root);

let room: RoomScene8;
try { room = new RoomScene8(canvas, artWidth); }
catch (e) { err.hidden = false; err.textContent = 'This room could not start (WebGL unavailable).'; throw e; }
const walker = new WalkController(room.camera, START);
walker.settings = { ...DEFAULT_SETTINGS };
// Navigation: the guided walk (default) or exploring freely, switched by the navigation button while exploring.
// Exactly one controller drives the camera: the journey writes its pose into the walker, or the walker takes input.
type NavMode = 'guided' | 'manual';
let nav: NavMode = 'guided';
const journey = new GuidedJourney();
const coarse = matchMedia('(hover: none), (pointer: coarse)').matches; // the virtual joystick is for touch screens
walker.attach(canvas, joystick, knob, () => coarse && phase === 'explore' && nav === 'manual');
walker.enabled = false;
const syncToggle = (): void => {
  const exploring = phase === 'explore';
  joystick.hidden = !(exploring && nav === 'manual' && coarse);
  controls.setNav(exploring, nav === 'manual');
};
/** Guided <-> manual: manual starts at the current pose (no jump); guided rejoins the route a little ahead of the
 *  nearest point with a clear approach. Held input is cleared on every change. Works while paused. */
function switchNav(): void {
  if (phase !== 'explore') return;
  walker.enabled = false;                       // clears held keys, joystick and look drags
  if (nav === 'guided') nav = 'manual';
  else { nav = 'guided'; journey.beginRejoin({ x: walker.pos[0], z: walker.pos[1], yaw: walker.yaw, pitch: walker.pitch }); }
  walker.enabled = nav === 'manual' && !userPaused;
  syncToggle();
}
/** Write the journey's pose into the walker (the walker then places the camera). */
function driveGuided(dt: number): void {
  const p = journey.update(dt);
  walker.pos = [p.x, p.z]; walker.yaw = p.yaw; walker.pitch = p.pitch; walker.apply();
}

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
// the letter's close control: the same medallion as the screen controls (ivory cross)
invitation.close.classList.add('xcBtn', 'xcBtn--top');
invitation.close.innerHTML = createIconButton({ id: 'close', label: 'Close', icon: 'close', size: 'top' }).el.innerHTML;
// the flying paper carries the same text, painted from the reader's layout
action.envelope.letter.painter = (ctx, scale) => invitation.paintText(ctx, scale);

// ------------------------------------------------------------------ the sequence state
let phase: Phase = 'opening';
let time = 0;          // ambient clock (fire, snow, glow)
let actionT = 0;       // action clock (seconds since the trigger)
let paused = false;    // development pause (the action clock only)
let userPaused = false; // the guest's Pause: every scene timeline and exploration input stops
let rereading = false;  // the finale's Eye: the letter reopened over the reading view
let replaying = false;  // a Replay is under way (repeated taps are ignored)
const log: { phase: Phase; t: number; time: number }[] = [];
const setPhase = (p: Phase): void => { phase = p; log.push({ phase: p, t: actionT, time }); syncToggle(); app.dataset.phase = p; };

// Fades run on the scene clock (not CSS timers), so they pause with a hidden tab and record frame-exactly.
interface Fade { from: number; to: number; t0: number; dur: number }
const fadeValue = (f: Fade): number => (f.dur <= 0 ? f.to : f.from + (f.to - f.from) * Math.min(1, Math.max(0, (time - f.t0) / f.dur)));
const fadeTo = (f: Fade, to: number, dur: number): void => { f.from = fadeValue(f); f.to = to; f.t0 = time; f.dur = dur; };
const uiFade: Fade = { from: 1, to: 1, t0: 0, dur: 0 }, topFade: Fade = { from: 0, to: 0, t0: 0, dur: 0 };
const overlayFade: Fade = { from: 1, to: 1, t0: 0, dur: 0 }, veilFade: Fade = { from: 0, to: 0, t0: 0, dur: 0 }, inviteFade: Fade = { from: 0, to: 0, t0: 0, dur: 0 };
let pending: { at: number; fn: () => void } | null = null;
const overlays = (on: boolean, seconds: number): void => fadeTo(overlayFade, on ? 1 : 0, seconds);
function drawFades(): void {
  const o = fadeValue(overlayFade), e = o * o * (3 - 2 * o);
  dim.style.opacity = String(e * cfg.dim);
  const u = fadeValue(uiFade), ue = u * u * (3 - 2 * u);
  frame.opacity = ue;
  sceneBrand.style.opacity = String(ue * 0.88);
  sceneBrand.hidden = !(phase === 'opening' || phase === 'ending') || rsvpDialog.open || ue <= 0;
  controls.setOpacity(ue, fadeValue(topFade));
  veil.style.opacity = String(fadeValue(veilFade));
  const iv = fadeValue(inviteFade);
  invitation.root.style.opacity = String(iv);
  if (!invitation.open && !invitation.hidden && iv <= 0 && phase !== 'action') invitation.finish();
}

function opening(): void {
  setPhase('opening');
  walker.enabled = false;
  walker.lookAt(START);
  nav = 'guided'; journey.reset(); journey.eye = walker.settings.eye;
  room.camera.fov = DEFAULT_SETTINGS.fov; room.camera.updateProjectionMatrix();
  hands.group.visible = false;
  action.closeT = null; actionT = 0;
  trigger.reset(); marker.reset();
  invitation.hide(); invitation.finish(); invitation.reset();
  action.idle(time);
  overlays(true, 0);
  music.stop();
  userPaused = false; rereading = false; paused = false; rereadAnim = null; action.rereadPaper = false;
  if (rsvpDialog.open) rsvpDialog.close();
  controls.setPaused(false); controls.setMode('opening');
  fadeTo(uiFade, 1, 0); fadeTo(topFade, 0, 0);
  fadeTo(veilFade, 0, 0); fadeTo(inviteFade, 0, 0); pending = null;
}

const uiSeconds = (s: number): number => (reduced() ? Math.min(s, ui.fade.reduced) : s);

function beginExploring(): void {
  if (phase !== 'opening') return;
  overlays(false, cfg.fade.opening);
  music.restart();                              // the Play gesture starts the music (Replay: from the beginning)
  controls.setMode('interaction');
  fadeTo(uiFade, 0, uiSeconds(ui.fade.frameOut));
  fadeTo(topFade, 1, uiSeconds(ui.fade.top));
  setPhase('explore');
  walker.enabled = nav === 'manual';
  if (reduced()) reducedWalk();
  canvas.focus?.();
}

/** Pause/resume everything that moves (action, closing, ending clocks, fades, exploration). Resuming continues
 *  from the same state: the frame loop drops the paused time, it never accumulates. */
function togglePause(): void {
  if (!(phase === 'explore' || phase === 'action' || phase === 'closing')) return;
  userPaused = !userPaused;
  walker.enabled = !userPaused && phase === 'explore' && nav === 'manual'; // disabling clears held keys, joystick and look drags
  controls.setPaused(userPaused);
  if (userPaused) music.pause(); else music.resume();
}

/** Finale Eye: the letter is brought back up from below into the reading position in front of the paused finale
 *  view (no sitting, gift or reveal replay); closing lowers it back below and the finale resumes where it was. */
let rereadAnim: { dir: 1 | -1; t0: number } | null = null;
const REREAD = { up: 0.5, down: 0.55 };
const belowY = (): number => action.sheetBase.vh - action.sheetBase.top + 12;
function reread(): void {
  if (phase !== 'ending' || rereading || replaying || rereadAnim) return;
  rereading = true;
  controls.setMode('reading');
  fadeTo(uiFade, 0, uiSeconds(ui.fade.reread)); fadeTo(topFade, 0, uiSeconds(ui.fade.reread));
  overlays(false, REREAD.up);
  setPhase('reading');                        // the finale's head-turn clock holds (it runs only in the ending)
  action.rereadPaper = true;
  if (invitation.open) invitation.hide();     // a closed reader is a precondition for presenting it again
  invitation.reset();                         // each reopening starts at the top of the letter
  invitation.present(); invitation.setOffset(0, belowY(), 3); fadeTo(inviteFade, 1, 0);
  rereadAnim = { dir: 1, t0: time };
}

function closeReread(): void {
  if (rereadAnim) return;
  setPhase('closing');
  rereadAnim = { dir: -1, t0: time };
}

/** Step the Eye raise / lower (scene clock: pauses with Pause and hidden tabs). */
function stepReread(): void {
  const r = rereadAnim; if (!r) return;
  const dur = reduced() ? 0.2 : r.dir > 0 ? REREAD.up : REREAD.down;
  const k = Math.min(1, (time - r.t0) / dur), e = k * k * (3 - 2 * k), lift = r.dir > 0 ? 1 - e : e;
  invitation.setOffset(0, belowY() * lift, 3 * lift);
  if (k < 1) return;
  rereadAnim = null;
  if (r.dir > 0) { invitation.show(); return; }
  invitation.finish(); fadeTo(inviteFade, 0, 0);
  action.rereadPaper = false; rereading = false;
  setPhase('ending');
  overlays(true, ui.fade.reread);
  controls.setMode('finale'); fadeTo(uiFade, 1, uiSeconds(ui.fade.reread)); fadeTo(topFade, 1, uiSeconds(ui.fade.reread));
  controls.eye.el.focus({ preventScroll: true });
}

/** Finale Replay: a complete reset (props, hands, camera, trigger, scroll, timelines) and a fresh start, no reload. */
function replayFromFinale(): void {
  if (phase !== 'ending' || rereading || replaying) return;
  replaying = true;
  controls.lockRow();
  const d = uiSeconds(ui.fade.reread);
  fadeTo(veilFade, 1, d);
  pending = { at: time + d, fn: () => {
    opening();
    beginExploring();
    veilFade.from = 1; veilFade.to = 0; veilFade.t0 = time; veilFade.dur = d;
    replaying = false;
  } };
}

let sharing = false;
async function shareInvitation(): Promise<void> {
  if (sharing) return;
  sharing = true;
  const url = shareTarget(ui.shareUrl);
  try {
    const outcome = await shareLink(url, ui.shareTitle);
    if (outcome === 'copied') controls.notify('Invitation link copied.');
    else if (outcome === 'copy-failed') controls.notify(`The link could not be copied. Copy it here: ${url}`, 8);
    // 'shared' needs no message; 'cancelled' is quiet
  } finally { sharing = false; }
}

function openRsvp(): void {
  if (phase !== 'ending' || rereading) return;
  if (ui.rsvp.kind === 'link') { window.open(ui.rsvp.url, '_blank', 'noopener,noreferrer'); return; }
  controls.blocked = true;
  sceneBrand.hidden = true;                     // the card carries its own signature (no duplicate)
  rsvpDialog.show(controls.rsvp.el);
}
rsvpDialog.onClose = () => { controls.blocked = false; };

trigger.onStart((e: ActionStartEvent) => {
  if (phase !== 'explore') return;
  walker.enabled = false;                       // clears held input
  marker.fadeOut(time);
  action.start({ pos: room.camera.position.clone(), yaw: walker.yaw, pitch: walker.pitch, fov: room.camera.fov });
  actionT = 0;
  hands.group.visible = true;
  setPhase('action');
  log.push({ phase: 'action', t: e.n, time });
  if (reduced()) reducedJump(action.duration);
});

/** Reduced motion: a brief fade to the next restrained tableau instead of the moving sequence. */
/** Reduced motion, guided walk: a brief fade to the end of the route (point 2) instead of the moving walk. */
function reducedWalk(): void {
  if (nav !== 'guided') return;
  fadeTo(veilFade, 1, cfg.fade.reduced);
  // (if the guest switched to exploring during the fade, they stay where they are)
  pending = { at: time + cfg.fade.reduced, fn: () => { if (nav === 'guided') { journey.s = journey.length; driveGuided(0); } fadeTo(veilFade, 0, cfg.fade.reduced); } };
}

function reducedJump(to: number, then?: () => void): void {
  fadeTo(veilFade, 1, cfg.fade.reduced);
  pending = { at: time + cfg.fade.reduced, fn: () => { actionT = to; then?.(); fadeTo(veilFade, 0, cfg.fade.reduced); } };
}

/** The arriving letter: the HTML text rides the paper (no input yet) from the off-screen handover on. */
function presentSheet(): void {
  invitation.present(); fadeTo(inviteFade, 1, 0);
  // the letter is arriving: the scene controls step aside so they never sit over it
  controls.setMode('reading'); fadeTo(topFade, 0, uiSeconds(ui.fade.top));
}

/** The letter has left the screen after closing: the interaction controls come back (Pause until the finale). */
function restoreAfterClose(): void {
  if (phase !== 'closing' || controls.current !== 'reading') return;
  controls.setMode('interaction'); fadeTo(topFade, 1, uiSeconds(ui.fade.top));
}

function showInvitation(): void {
  if (phase === 'reading') return;
  actionT = action.duration;
  setPhase('reading');
  music.settleForReading();                     // first settle into reading: the quieter level from now on
  controls.setMode('reading'); fadeTo(topFade, 0, uiSeconds(ui.fade.top));
  if (!invitation.open) { invitation.show(); fadeTo(inviteFade, 1, reduced() ? 0.2 : 0); }
}

function closeInvitation(): void {
  // closed while the letter was still sliding into place: finish the arrival first
  if (phase === 'action' && actionT >= action.at.arrive) { actionT = action.duration; setPhase('reading'); }
  if (phase !== 'reading') return;
  if (rereading) { closeReread(); return; }
  setPhase('closing');
  action.reducedEnding = reduced();
  action.closeT = 0;
  // reduced motion: a brief fade straight to the settled fireside view (no exit flight, no alternating views)
  // (the text stays on its paper until the veil is opaque, so no blank sheet ever shows)
  if (reduced()) reducedJump(actionT, () => { action.closeT = action.closeDuration; invitation.finish(); fadeTo(inviteFade, 0, 0); restoreAfterClose(); });
}

function ending(): void {
  setPhase('ending');
  userPaused = false; controls.setPaused(false);
  overlays(true, action.cfg.close.dim);
  // the frame returns with the dimming; Pause goes, Sound and Share stay, the finale row appears
  controls.setMode('finale');
  fadeTo(uiFade, 1, uiSeconds(action.cfg.close.dim)); fadeTo(topFade, 1, uiSeconds(ui.fade.top));
}

// ------------------------------------------------------------------ frame loop (pauses while the tab is hidden)
let last = 0, raf = 0;
const frameTimes: number[] = [];
/** Place the reading sheet for the current moment (arrival slide or diagonal exit) and hand it to the action, so
 *  the 3D paper lies exactly under the text. */
function syncSheet(): void {
  action.sheetBase = invitation.base;
  stepReread();
  if (phase === 'action' && actionT >= action.at.sweep && !reduced()) { const o = action.sheetOffset(actionT); invitation.setOffset(o.x, o.y, o.roll); }
  else if ((phase === 'closing' || phase === 'ending') && action.closeT !== null && !action.reducedEnding && !rereading) {
    const o = action.exitOffset(action.closeT); invitation.setOffset(o.x, o.y, o.roll);
    if (action.closeT >= action.cfg.close.exit && !invitation.hidden) { invitation.finish(); fadeTo(inviteFade, 0, 0); restoreAfterClose(); }
  }
  action.reading = invitation.current;
}
function advance(dt: number): void {
  if (userPaused) dt = 0;
  time += dt;
  music.tick(dt);                               // music fades run on the scene clock (frozen while paused/hidden)
  invitation.update(dt);
  if (pending && time >= pending.at) { const p = pending; pending = null; p.fn(); }
  if (phase === 'explore') {
    if (nav === 'guided') driveGuided(dt); else walker.update(dt);
    trigger.check(walker.pos[0], walker.pos[1]);   // the same one-shot trigger for either mode
  }
  marker.update(time);
  room.tick(time);
  if (phase === 'opening' || phase === 'explore') action.idle(time);
  else {
    if (phase === 'action' && !paused) {
      actionT = Math.min(action.duration, actionT + dt);
      // the paper is off-screen above the view: the live text takes over from the painted text here
      if (actionT >= action.at.sweep && invitation.hidden && !reduced()) presentSheet();
      if (actionT >= action.duration) showInvitation();
    }
    if ((phase === 'closing' || phase === 'ending') && action.closeT !== null && !paused && !rereading) {
      // the close clock keeps running through the ending: it drives the peaceful alternating views
      action.closeT += dt;
      if (phase === 'closing' && action.closeT >= action.closeDuration) ending();
    }
    syncSheet();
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
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stop(); music.pause(); } else { start(); if (!userPaused && phase !== 'opening') music.resume(); }
});
const resize = (): void => {
  const scale = applyFrame(app, frameMode);
  frame.resize(app.clientWidth, app.clientHeight);
  room.resize(app.clientWidth, app.clientHeight, (window.devicePixelRatio || 1) * scale);
  measureSheet(false);
  room.render();
};
/** The letter is sized and inked from the reading layout (its border and ornaments sit where the text leaves room). */
function measureSheet(reink: boolean): void {
  const sheet = invitation.layout(app.clientWidth, app.clientHeight);
  action.envelope.letter.resize(sheet.width, sheet.height, reink);
  action.sheetBase = invitation.base;
  action.reading = invitation.current;
}
// re-measure when the sheet's own layout changes (web fonts, content), not only on window resize
invitation.onLayout = () => { measureSheet(true); room.render(); };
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
    overlays(false, 0);
    trigger.start('development', [walker.pos[0], walker.pos[1]]);
  }
  invitation.hide(); invitation.finish(); invitation.reset();
  action.closeT = null; action.reducedEnding = false;
  hands.group.visible = true;
  actionT = Math.max(0, Math.min(action.duration, t));
  fadeTo(inviteFade, 0, 0);
  userPaused = false; rereading = false; replaying = false; pending = null; fadeTo(veilFade, 0, 0);
  controls.setPaused(false); controls.setMode('interaction'); fadeTo(uiFade, 0, 0); fadeTo(topFade, 1, 0);
  setPhase('action');
  if (actionT >= action.duration) showInvitation();
  else if (actionT >= action.at.sweep) presentSheet();
  overlays(false, 0);
  syncSheet();
  action.apply(actionT, room.camera, time);
  marker.update(time); drawFades();
  room.render();
}

// development controls and check hooks exist only in development and review builds, never in `npm run build`
const DEV_TOOLS = import.meta.env.MODE !== 'production';
if (DEV_TOOLS && q.get('dev') === '1') {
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
  room, walker, hands, action, marker, trigger, invitation, frameTimes, log, controls, frame, rsvpDialog,
  phase: (): Phase => phase,
  t: (): number => actionT,
  clock: (): number => time,
  running: (): boolean => raf !== 0,
  begin: beginExploring,
  replay: opening,
  jump,
  setPaused: (p: boolean): void => { paused = p; },
  userPaused: (): boolean => userPaused,
  journey, music,
  nav: (): NavMode => nav,
  /** Switch navigation mode (as the button does); no-op if already in that mode. */
  setNav: (m: NavMode): void => { if (m !== nav) switchNav(); },
  rereading: (): boolean => rereading,
  closeInvitation: (): void => invitation.close.click(),
  /** Development: put the scene at a moment after closing (seconds since the close; ending once settled). */
  jumpClose(ct: number): void {
    jump(action.duration);
    closeInvitation();
    action.closeT = Math.max(0, ct);
    if (action.closeT >= action.closeDuration) ending();
    syncSheet();
    action.apply(actionT, room.camera, time);
    drawFades(); room.render();
  },
  /** Advance by `seconds` in 1/60 s steps with an optional walking input (deterministic captures). */
  step(seconds: number, input: { forward?: number; strafe?: number; turn?: number } = {}): void {
    const n = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < n; i++) {
      if (phase === 'explore' && !userPaused && nav === 'manual') walker.step({ forward: input.forward ?? 0, strafe: input.strafe ?? 0, turn: input.turn ?? 0 }, 1 / 60);
      advance(1 / 60);
    }
    room.render();
  },
  look(dYaw: number, dPitch: number): void { walker.look(dYaw, dPitch); room.render(); },
  render: (): void => room.render(),
  stop, start,
  ready: true,
};
if (DEV_TOOLS) (window as unknown as { __ca: typeof exp; __THREE: typeof THREE }).__ca = exp;
