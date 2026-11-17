// Merry Christmas template: the running journey. Poses everything for (beat, t) on top of the scene: camera
// (camera.ts), door and knob, poker and the log it moves, the selected gift (flexible ribbon, lid, confetti),
// the reveal (reveal.ts), and the first-person hands (the shared Diva-derived arm rig, used as labelled
// PLACEHOLDER hands in a checked cranberry-and-cream sleeve, Q72).
//
// Hands (refinement direction, 16 November 2026): (1) the LEFT hand (the guest arrives just right of the
// knob: refinement direction 17 November 2026) reaches the knob on the door's left edge while the guest is
// still stepping forward, the fingers close round it, the wrist turns it, the hand guides the door inward as
// the guest follows, releases it and withdraws; (2) seated, the right hand closes round the poker's handle, the tip meets one log (the log
// shifts by the contact, a few embers rise), the poker withdraws and lowers out of view (no on-screen
// return, per the clarifications; off screen it lies on the floor beside the cushion); (3) still seated, both
// hands take the CLOSED box from its footstool, lift it clear, slide under it and bring it toward the guest;
// the right hand pinches the ribbon's tail and draws the ribbon off (ribbon.ts) while the left palm keeps
// supporting; the right hand opens the lid. At the ending the right hand occasionally tends the fire.
//
// Every pose is a function of (beat, t) and the scene's idle clock, so pause, seek, replay and resize hold or
// restore it exactly.
import * as THREE from 'three';
import { MerryScene } from './scene';
import { Timeline, MERRY_BEATS, atOrAfter, type Beat, type TimelineEvent } from './timeline';
import { cameraFor, ease, ENDING, type CameraPose } from './camera';
import { Confetti } from './envelope';
import { Reveal } from './reveal';
import { RIBBON } from './ribbon';
import { ginghamTexture, fixedMat } from './paint';
import { SEAT_EYE, GIFT, DOOR_SWING, doorState } from './plan';
import { ReferenceArms, SHOULDER } from '../../hands/arms';
import { ARM, POSES, lerpPose, handFrame, type ArmTarget, type HandPose, type Side } from '../../hands/rig';
import { bodyFrame, poleFor, ARM_FRAME } from '../../scene/director';

/** Audit (refinement): the placeholder arms reach only 0.35 m (upper 0.178 + forearm 0.170, about 60 % of an
 *  adult arm). The props are now placed within the seated and standing reach first (footstool, poker stand,
 *  knob-side stance); this template still carries the shoulder joint 9 cm forward of the shared default so the
 *  short arms meet the knob and hold the box at a reference-like framing without over-extension. The checks
 *  assert every contact stays within 0.92 of the arm's length. Production hands would remove the need. */
export const SHOULDER_FWD = 0.09;
export function shoulderWorld(body: { pos: THREE.Vector3; q: THREE.Quaternion }, side: Side): THREE.Vector3 {
  return new THREE.Vector3(SHOULDER.x * side, SHOULDER.y, SHOULDER.z - SHOULDER_FWD).applyQuaternion(body.q).add(body.pos);
}

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const win = (k: number, a: number, b: number): number => ease((k - a) / (b - a));
const bell = (k: number, a: number, b: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (k - a) / (b - a))));

export const GRIP: HandPose = { curl: [0.82, 0.88, 0.9, 0.94], spread: -0.1, thumbOpp: 0.65, thumbCurl: 0.45, thumbOpen: 0.1, cup: 0.4 };
/** Palm flat on a box side, fingers straight along it with the tips curled over the bottom edge, thumb along the
 *  top edge (the side grip that carries the gift). */
export const GRIP_BOX: HandPose = { curl: [0.22, 0.26, 0.3, 0.34], spread: 0.02, thumbOpp: 0.35, thumbCurl: 0.2, thumbOpen: 0.25, cup: 0.15 };
export const PINCH: HandPose = { curl: [0.55, 0.62, 0.7, 0.78], spread: -0.05, thumbOpp: 0.75, thumbCurl: 0.35, thumbOpen: 0.05, cup: 0.3 };
/** Fingers wrapped round a round door knob (a looser power grip than the poker's handle). */
export const KNOB_GRIP: HandPose = { curl: [0.62, 0.68, 0.72, 0.76], spread: 0.05, thumbOpp: 0.7, thumbCurl: 0.4, thumbOpen: 0.1, cup: 0.55 };
const PALM = V(...(ARM.palmContact as unknown as [number, number, number]));

/** Door timing (seconds from the start of openDoor; plan.ts DOOR_SWING, shared with the camera): one smooth
 *  curve; the LEFT hand guides it until `release`, the knob springs back, the door swings on as the guest walks
 *  through. */
export const DOOR_MOTION = DOOR_SWING;
/** Poker: grip -> tip length along the shaft, the approach gap and the deepest push past the log's surface. */
export const POKE = { tip: 0.82, gap: 0.05, depth: 0.018 } as const;

/** What the page needs each frame. */
export interface FrameInfo {
  beat: Beat; k: number; t: number; fade: number;
  /** Reading letter: entry from the top (0..1), lowering on close (0..1), and the room dim behind it. */
  enter: number; lowering: number; dim: number;
  /** Screen position (NDC) of the current tap target, for the prompt, or null. */
  target: THREE.Vector2 | null;
}

interface HandPlace { wrist: THREE.Vector3; q: THREE.Quaternion }
type Cue = 'door' | 'step' | 'sit' | 'pokerLift' | 'poke' | 'pokerDown' | 'twinkle' | 'pickup' | 'ribbon' | 'lid' | 'confetti' | 'magic' | 'card' | 'paper' | 'start';
/** Sound cues at (beat, seconds into it). */
const CUES: [Beat, number, Cue][] = [
  ['openDoor', 0.2, 'door'], ['sit', 1.3, 'sit'], ['pokerReach', 1.4, 'pokerLift'], ['pokerLower', 0.9, 'pokerDown'], ['twinkle', 0.3, 'twinkle'],
  ['grip', 0.5, 'pickup'], ['untie', 0.5, 'ribbon'], ['untie', 1.6, 'ribbon'], ['openLid', 0.5, 'lid'], ['openLid', 0.75, 'confetti'], ['flight', 0.05, 'magic'],
  ['extract', 1.1, 'card'], ['unfold', 0.15, 'paper'], ['lower', 0.05, 'paper'],
];
const WALKS: Beat[] = ['approachDoor', 'walk'];
const STEP = 0.62;
/** Pushes within the poke beat: three, over this window of k. */
const PUSH_WIN = [0.36, 0.92] as const;
const pushes = (kk: number, n: number): number => { let v = 0; for (let i = 0; i < n; i++) v = Math.max(v, bell(kk, i / n, (i + 0.7) / n)); return v; };

export class MerryExperience {
  readonly ms: MerryScene;
  readonly timeline = new Timeline({ ...MERRY_BEATS });
  readonly camera: THREE.PerspectiveCamera;
  arms: ReferenceArms | null = null;
  readonly reveal: Reveal;
  readonly confetti: Confetti;
  reduced = false;
  /** Inspection mode (development route): the journey pose is not applied to the camera. */
  inspect = false;
  /** Unpaused seconds since load (drives idle motion, flicker, snow; never reset by pause). */
  time = 0;
  readonly listeners: ((e: TimelineEvent | { type: 'cue'; cue: Cue }) => void)[] = [];
  lastCam: CameraPose = { pos: V(), look: V(), fade: 0 };
  /** Hands visible this frame (checks). */
  handsVisible = { R: false, L: false };
  /** Last wrist targets and shoulders (diagnostics and reach checks). */
  readonly lastTargets: Record<'R' | 'L', { wrist: THREE.Vector3; shoulder: THREE.Vector3 } | null> = { R: null, L: null };
  /** Diagnostics for the checks: knob contact, poker tip depth and log shift, ribbon state. */
  readonly diag = { knobHeld: false, knobDist: 0, pokerHeld: false, tipDepth: 0, logShift: 0, ribbonOnLid: 1, lidOpen: 0, giftClosed: true };
  private readonly pokerFloor = { pos: V(SEAT_EYE.x + 0.36, 0.014, SEAT_EYE.z - 0.18), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.2)) };
  /** Where the opened box rests after the reveal: on the floor beside its footstool, out of the ending's frame. */
  private readonly giftAfter = { pos: V(SEAT_EYE.x - 0.62, 0, SEAT_EYE.z + 0.02), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.6) };
  private readonly log: THREE.Object3D;
  private readonly logBase: { pos: THREE.Vector3; rx: number };

  constructor(readonly canvas: HTMLCanvasElement, opts: { paletteId?: string; targetWidth?: number } = {}) {
    this.ms = new MerryScene(canvas, opts.paletteId, opts.targetWidth ?? 270);
    this.camera = this.ms.camera;
    const kit = this.ms.kit;
    this.reveal = new Reveal(kit, this.ms.scene, this.ms.set.gift);
    this.confetti = new Confetti(kit);
    this.ms.set.gift.root.add(this.confetti.points);
    this.confetti.points.position.y = GIFT.h * 0.8;
    this.ms.adaptCrisp(this.reveal.envelope.root);
    this.ms.adaptCrisp(this.reveal.letter.root);
    // the log the poker meets: the top log on the grate (its holder; the log's axis is the holder's x)
    this.log = this.ms.set.fire.logs.children[2];
    this.logBase = { pos: this.log.position.clone(), rx: this.log.rotation.x };
    this.resetObjects();
  }

  async attachHands(buf: ArrayBuffer): Promise<void> {
    this.arms = await ReferenceArms.fromBuffer(buf, this.ms.kit);
    // checked cranberry-and-cream shirt sleeve and cuff (Q72), replacing the neutral woven sleeve
    const check = fixedMat(this.ms.kit, ginghamTexture(this.ms.kit), { rough: 0.92, side: THREE.DoubleSide });
    this.arms.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.Material).userData?.pattern === 'fabric') m.material = check; });
    this.ms.scene.add(this.arms.group);
    this.ms.adaptCrisp(this.arms.group);
    this.arms.group.visible = false;
  }

  /** Objects at their starting state (replay). */
  private resetObjects(): void {
    const s = this.ms.set;
    s.door.setState(0); s.door.setTurn(0);
    s.poker.position.copy(s.pokerRest.pos); s.poker.quaternion.copy(s.pokerRest.q);
    s.gift.root.position.copy(s.giftRest.pos); s.gift.root.quaternion.copy(s.giftRest.q);
    s.gift.setRibbon(0); s.gift.setLid(0); s.gift.setTwinkle(0, 0);
    this.reveal.home();
    this.confetti.set(-1);
    s.fire.stir = 0;
    this.setLogShift(0, V(0, 0, -1));
  }

  // ------------------------------------------------------------------ input and time
  tap(): TimelineEvent[] { const ev = this.timeline.tap(); this.emit(ev); return ev; }
  close(): TimelineEvent[] { const ev = this.timeline.close(); this.emit(ev); return ev; }
  replay(): void { this.emit(this.timeline.reset()); this.resetObjects(); }
  seek(beat: Beat, t = 0): void { this.timeline.seek(beat, t); }

  advance(dt: number): void {
    if (!(dt > 0)) return;
    const tl = this.timeline, b0 = tl.beat, t0 = tl.t;
    this.time += dt;
    const ev = tl.advance(dt);
    this.emit(ev);
    this.cues(b0, t0, tl.beat, tl.t);
  }

  private emit(ev: TimelineEvent[]): void { for (const e of ev) for (const fn of this.listeners) fn(e); }
  private cue(c: Cue): void { for (const fn of this.listeners) fn({ type: 'cue', cue: c }); }

  /** Sound cues crossed between (b0, t0) and (b1, t1) (only within one or two beats per frame). */
  private cues(b0: Beat, t0: number, b1: Beat, t1: number): void {
    const spans: [Beat, number, number][] = b0 === b1 ? [[b0, t0, t1]] : [[b0, t0, Infinity], [b1, 0, t1]];
    const d = MERRY_BEATS.poke;
    const pokeTimes = [0, 1, 2].map((i) => d * (PUSH_WIN[0] + ((i + 0.45) / 3) * (PUSH_WIN[1] - PUSH_WIN[0])));
    for (const [b, a, z] of spans) {
      for (const [cb, at, c] of CUES) if (cb === b && at > a && at <= z) this.cue(c);
      if (b === 'poke') for (const at of pokeTimes) if (at > a && at <= z) this.cue('poke');
      if (WALKS.includes(b)) { const dd = MERRY_BEATS[b]; for (let s = STEP * 0.8; s < dd - 0.5; s += STEP) if (s > a && s <= z) this.cue('step'); }
      if (b === 'ending') { const p0 = a - ENDING.first, p1 = Math.min(z, 1e6) - ENDING.first; if (p1 >= 0) for (const off of [1.7, 2.3]) { const n0 = Math.floor((p0 - off) / ENDING.period), n1 = Math.floor((p1 - off) / ENDING.period); if (n1 > n0 && p1 - off >= 0) this.cue('poke'); } }
    }
  }

  // ------------------------------------------------------------------ posing
  pose(): FrameInfo {
    const tl = this.timeline, s = this.ms.set, beat = tl.beat, k = tl.k, t = tl.t;
    const cam = cameraFor(beat, k, this.time, this.reduced, this.lastCam, t);
    if (!this.inspect) { this.camera.position.copy(cam.pos); this.camera.lookAt(cam.look); }
    this.camera.updateMatrixWorld();
    this.ms.tick(this.time);
    this.poseDoor(beat, k, t);
    // the room interior is skipped while the door is still fully closed (only the porch can be seen); it is
    // back one frame before the leaf starts to move, so nothing pops into view as the door opens
    s.setInteriorVisible(this.inspect || !(beat === 'intro' || beat === 'approachDoor' || beat === 'reachKnob' || (beat === 'openDoor' && t < DOOR_SWING.start * 0.5)));
    // the guest sits ON the cushion from the end of the sit: their own body would cover it, so it is not drawn
    s.seatCushion.visible = !(atOrAfter(beat, 'watch') || (beat === 'sit' && k > 0.55));
    const poker = this.posePoker(beat, k, t, cam);
    const untie = this.poseGift(beat, k, cam);
    const rv = this.reveal.pose(beat, k, this.camera, this.time);
    this.poseHands(beat, k, t, cam, poker, untie);
    // shadows follow moving hands and objects (only while something that casts a shadow moves)
    const moving: Beat[] = ['reachKnob', 'openDoor', 'pokerReach', 'poke', 'pokerLower', 'lean', 'grip', 'lift', 'untie', 'openLid'];
    if (moving.includes(beat) || (beat === 'walk' && t < 1.2) || (beat === 'flight' && k < 0.32) || this.handsVisible.R || this.handsVisible.L) this.ms.invalidateShadow();
    let target: THREE.Vector2 | null = null;
    if (beat === 'awaitPickup' || beat === 'awaitEnvelope') {
      const p = s.gift.root.localToWorld(V(0, GIFT.h * (beat === 'awaitPickup' ? 0.6 : 0.7), 0)).project(this.camera);
      target = new THREE.Vector2(p.x, p.y);
    }
    const lowering = beat === 'lower' ? win(k, 0, 0.5) : 0;
    return { beat, k, t, fade: cam.fade, enter: rv.enter, lowering, dim: rv.dim, target };
  }

  /** Seconds since the door started opening (openDoor, then the walk), or -1 before. */
  private doorTime(beat: Beat, t: number): number {
    if (beat === 'openDoor') return t;
    if (beat === 'walk') return MERRY_BEATS.openDoor + t;
    return atOrAfter(beat, 'walk') ? 1e3 : -1;
  }

  private poseDoor(beat: Beat, k: number, t: number): void {
    const d = this.ms.set.door, M = DOOR_MOTION, T = this.doorTime(beat, t);
    d.setState(T < 0 ? 0 : doorState(T));
    const turn = beat === 'reachKnob' ? win(k, 0.62, 0.95) : beat === 'openDoor' ? 1 - win(T, M.release, M.release + M.spring) : 0;
    d.setTurn(turn);
  }

  /** Poker pose; returns whether the right hand holds it and the grip frame. Moves the log on contact. */
  private posePoker(beat: Beat, k: number, t: number, cam: CameraPose): { held: number; place: HandPlace } {
    const s = this.ms.set, p = s.poker, fire = s.fire;
    const rest = s.pokerRest, floor = this.pokerFloor;
    const body = bodyFrame(cam);
    const right = V(1, 0, 0).applyQuaternion(body.q);
    const shoulder = shoulderWorld(body, 1);
    // the contact point: the top log's upper front surface (at rest)
    const contact = fire.group.localToWorld(this.logBase.pos.clone().add(V(0.03, 0.04, 0.042)));
    const dir = contact.clone().sub(shoulder).normalize();
    const aim = (push: number, out = 0): { pos: THREE.Vector3; q: THREE.Quaternion; depth: number } => {
      const gap = POKE.gap + out * 0.1 - push * (POKE.gap + POKE.depth);
      return { pos: contact.clone().addScaledVector(dir, -(POKE.tip + gap)), q: shaftQ(dir, right), depth: Math.max(0, -gap) };
    };
    const lifted = (): { pos: THREE.Vector3; q: THREE.Quaternion } => ({ pos: rest.pos.clone().add(V(-0.04, 0.12, 0.06)), q: shaftQ(V(0.1, -1, -0.25).normalize(), right) });
    // withdrawn and lowered to the hip at the guest's right (a seated arm's natural low reach), the shaft
    // pointing forward and a little down, below the frame
    const hip = shoulder.clone().addScaledVector(right, 0.04).add(V(0, -0.26, 0)).addScaledVector(V(0, 0, -1).applyQuaternion(body.q), 0.05);
    const lowered = (from: { pos: THREE.Vector3; q: THREE.Quaternion }, e: number): { pos: THREE.Vector3; q: THREE.Quaternion } => ({
      pos: from.pos.clone().lerp(hip, e),
      q: from.q.clone().slerp(shaftQ(V(0, -0.33, -1).applyQuaternion(body.q).normalize(), right), e),
    });
    const blendP = (a: { pos: THREE.Vector3; q: THREE.Quaternion }, b: { pos: THREE.Vector3; q: THREE.Quaternion }, e: number) => ({ pos: a.pos.clone().lerp(b.pos, e), q: a.q.clone().slerp(b.q, e) });
    // the deepest push so far in the poke beat moves the log (it stays where it was pushed)
    const pokeDepth = (kk: number): number => { let m = 0; for (let i = 0; i <= 48; i++) { const x = (i / 48) * kk; m = Math.max(m, aim(pushes((x - PUSH_WIN[0]) / (PUSH_WIN[1] - PUSH_WIN[0]), 3)).depth); } return m; };
    let pose: { pos: THREE.Vector3; q: THREE.Quaternion } = rest, held = 0, depth = 0;
    const done = atOrAfter(beat, 'pokerLower');
    let shift = done ? pokeDepth(1) : 0;
    switch (beat) {
      case 'pokerReach':
        held = k >= 0.62 ? 1 : 0;
        pose = k < 0.62 ? rest : blendP(rest, lifted(), win(k, 0.62, 1));
        break;
      case 'poke': {
        held = 1;
        const pu = pushes((k - PUSH_WIN[0]) / (PUSH_WIN[1] - PUSH_WIN[0]), 3);
        const a = aim(pu);
        pose = blendP(lifted(), a, win(k, 0, PUSH_WIN[0]));
        depth = k >= PUSH_WIN[0] ? a.depth : 0;
        shift = pokeDepth(k);
        // a brief, restrained ember response while the tip is in contact
        fire.stir = Math.max(fire.stir * 0.94, depth > 0 ? 0.55 * Math.min(1, depth / 0.008) : 0);
        break;
      }
      case 'pokerLower': {
        // withdraw, lower to the hip (hand holding, out of view), then set it down beside the cushion (off screen)
        held = k < 0.72 ? 1 : 0;
        const low = lowered(aim(0, win(k, 0, 0.3)), win(k, 0.25, 0.72));
        pose = k < 0.72 ? low : blendP(lowered(aim(0, 1), 1), floor, win(k, 0.72, 1));
        fire.stir *= 0.95;
        break;
      }
      case 'ending': {
        const ph = t - ENDING.first, c = ph >= 0 ? ph % ENDING.period : -1;
        if (c >= 0 && c < ENDING.poke) {
          const kk = c / ENDING.poke, pu = pushes((kk - 0.3) / 0.42, 2) * 0.9; // reaches the moved log, no deeper
          const up = win(kk, 0, 0.28), down = win(kk, 0.74, 1);
          const a = aim(pu);
          pose = kk < 0.28 ? lowered(a, 1 - up) : kk > 0.74 ? lowered(a, down) : a;
          held = 1;
          depth = Math.min(a.depth, shift);
          fire.stir = Math.max(fire.stir * 0.96, depth > 0 ? 0.4 : 0);
        } else { pose = floor; fire.stir *= 0.97; }
        break;
      }
      default:
        pose = done ? floor : rest;
        if (done) fire.stir *= 0.97;
    }
    this.setLogShift(shift, dir);
    p.position.copy(pose.pos); p.quaternion.copy(pose.q);
    p.updateMatrixWorld(true);
    this.diag.pokerHeld = held > 0; this.diag.tipDepth = depth; this.diag.logShift = shift;
    // right-hand grip on the poker: palm on the +x side of the grip, fingers wrapping forward (poker frame)
    const gp = p.localToWorld(V(0.016, 0.005, 0));
    const fingers = V(0, 0, -1).applyQuaternion(p.quaternion), back = V(1, 0, 0).applyQuaternion(p.quaternion);
    return { held, place: placeHand(gp, fingers, back) };
  }

  /** Move the contacted log by `shift` metres along the push direction (world), with a slight roll. */
  private setLogShift(shift: number, dirWorld: THREE.Vector3): void {
    const fireInv = new THREE.Matrix3().setFromMatrix4(this.ms.set.fire.group.matrixWorld).invert();
    const local = dirWorld.clone().applyMatrix3(fireInv).normalize();
    this.log.position.copy(this.logBase.pos).addScaledVector(local, shift);
    this.log.rotation.x = this.logBase.rx - shift * 6;
  }

  /** Selected gift: on its footstool, lifted closed, held, the ribbon drawn off, the lid opened, lowered out
   *  of frame at the reveal and set back (off screen). Returns the ribbon pinch point (world) while untying. */
  private poseGift(beat: Beat, k: number, cam: CameraPose): { pinch: THREE.Vector3 | null; released: boolean } {
    const s = this.ms.set, g = s.gift, rest = s.giftRest;
    const hold = this.holdPose(cam);
    let pos = rest.pos, q = rest.q;
    const lerpPose = (a: { pos: THREE.Vector3; q: THREE.Quaternion }, b: { pos: THREE.Vector3; q: THREE.Quaternion }, e: number): void => { pos = a.pos.clone().lerp(b.pos, e); q = a.q.clone().slerp(b.q, e); };
    switch (beat) {
      case 'lift': {
        // straight up off the footstool (closed), then toward the guest as the palms slide under, then settle
        const clear = rest.pos.clone().add(V(0, 0.07, 0));
        if (k < 0.25) lerpPose(rest, { pos: clear, q: rest.q }, win(k, 0, 0.25));
        else lerpPose({ pos: clear, q: rest.q }, hold, win(k, 0.25, 0.86));
        if (k > 0.82) pos = pos.clone().add(V(0, -0.008 * bell(k, 0.82, 1), 0)); // a small settling dip in the palms
        break;
      }
      case 'untie': case 'openLid': case 'awaitEnvelope': pos = hold.pos; q = hold.q; break;
      case 'flight':
        if (k < 0.3) { const down = { pos: hold.pos.clone().add(V(0, -0.45, 0)).addScaledVector(V(0, 0, 1).applyQuaternion(bodyFrame(cam).q), 0.05), q: hold.q }; lerpPose(hold, down, win(k, 0, 0.3)); }
        else { pos = this.giftAfter.pos; q = this.giftAfter.q; } // set down on the floor beside the stool (off screen)
        break;
      default:
        if (atOrAfter(beat, 'flight')) { pos = this.giftAfter.pos; q = this.giftAfter.q; }
        break;
    }
    g.root.position.copy(pos); g.root.quaternion.copy(q);
    g.root.updateMatrixWorld(true);
    // ribbon: the pinch path in the gift's frame (tail end -> pulled -> lifted to the right -> released)
    const rb = g.ribbonStrips;
    let pinchLocal: THREE.Vector3 | null = null, released = false;
    if (beat === 'untie') {
      const u = k, pulled = rb.tailEnd.clone().add(V(0.05, 0.02, 0));
      const lifted = V(rb.handEnd.x - 0.05, rb.handEnd.y - 0.03, 0.0);
      const H = u < RIBBON.pinch ? rb.tailEnd.clone()
        : u < RIBBON.pulled ? rb.tailEnd.clone().lerp(pulled, win(u, RIBBON.pinch, RIBBON.pulled))
          : u < RIBBON.liftEnd ? pulled.clone().lerp(lifted, win(u, RIBBON.pulled, RIBBON.liftEnd))
            : lifted.clone().lerp(rb.handEnd, win(u, RIBBON.liftEnd, RIBBON.hang));
      released = u >= RIBBON.hang;
      g.setRibbon(u, H, released ? (u - RIBBON.hang) * MERRY_BEATS.untie : 0);
      pinchLocal = H;
    } else if (beat === 'openLid') {
      // the ribbon is still falling when the lid beat begins: its fall carries on (out of the frame), no pop
      g.setRibbon(1, undefined, (1 - RIBBON.hang) * MERRY_BEATS.untie + k * MERRY_BEATS.openLid);
    } else g.setRibbon(atOrAfter(beat, 'openLid') ? 1 : 0, undefined, atOrAfter(beat, 'openLid') ? 9 : 0);
    // lid
    const opened = atOrAfter(beat, 'flight');
    if (beat === 'openLid') g.setLid(k < 0.78 ? win(k, 0.2, 0.62) : 1 + win(k, 0.78, 1));
    else if (beat === 'awaitEnvelope') g.setLid(2);
    else if (opened) this.lidBeside();
    else g.setLid(0);
    g.lid.visible = !(beat === 'awaitEnvelope' || (beat === 'flight' && k < 0.3));
    g.setTwinkle(beat === 'twinkle' ? bell(k, 0.05, 0.95) : 0, this.time);
    this.confetti.set(beat === 'openLid' ? (k - 0.45) * MERRY_BEATS.openLid : -1);
    g.root.updateMatrixWorld(true);
    this.diag.ribbonOnLid = rb.onLid; this.diag.lidOpen = g.lidOpen; this.diag.giftClosed = g.lidOpen <= 0.001;
    return { pinch: pinchLocal ? g.root.localToWorld(pinchLocal.clone()) : null, released };
  }

  /** The lid set down beside the box on the footstool (off screen, after the reveal). */
  private lidBeside(): void {
    const g = this.ms.set.gift;
    g.setLid(1);
    g.lid.position.set(0.2, -0.01, 0.12);
    g.lid.rotation.set(0, 0.6, 0);
    g.lid.visible = true;
  }

  /** Box held in both palms in front of the chest, tilted gently toward the viewer (yaw follows the body). */
  private holdPose(cam: CameraPose): { pos: THREE.Vector3; q: THREE.Quaternion } {
    const body = bodyFrame(cam);
    const pos = V(0, -0.41, -0.35).applyQuaternion(body.q).add(cam.pos); // side grips within the placeholder arms' reach, both hands in view
    const q = body.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.26));
    return { pos, q };
  }

  // ------------------------------------------------------------------ hands
  private poseHands(beat: Beat, k: number, t: number, cam: CameraPose, poker: { held: number; place: HandPlace }, untie: { pinch: THREE.Vector3 | null; released: boolean }): void {
    const arms = this.arms;
    this.diag.knobHeld = false;
    const body = bodyFrame(cam);
    const hidden = (side: Side): HandPlace => bodyPlace(body, side, ARM_FRAME.hidden);
    const rest = (side: Side): HandPlace => bodyPlace(body, side, ARM_FRAME.rest);
    const out: Partial<Record<'1' | '-1', { h: HandPlace; pose: HandPose; vis: boolean }>> = {};
    const set = (side: Side, h: HandPlace, pose: HandPose, vis = true): void => { out[String(side) as '1' | '-1'] = { h, pose, vis }; };
    const g = this.ms.set.gift, d = this.ms.set.door;
    // Gift contact poses (refinement direction, 17 November 2026: comfortable poses first, the box placed
    // around them). 'side': palm on a side face near its front edge, fingers along it and down toward the far
    // bottom corner, the thumb on the front face; the forearm turned in a little so the back of the hand faces
    // out and toward the eye (outside the box's silhouette, so both hands read): the wrist stays in line with the forearm coming from the
    // shoulder. 'support': the LEFT palm under the box's left end, fingers following the forearm's line
    // (forward and a little inward), as a tray is carried. 'pre': just outside the side grip, before contact.
    const giftPlace = (side: Side, kind: 'side' | 'pre' | 'support'): HandPlace => {
      const m = g.root.matrixWorld, q = g.root.getWorldQuaternion(new THREE.Quaternion());
      let point: THREE.Vector3, fingers: THREE.Vector3, back: THREE.Vector3;
      if (kind === 'side' || kind === 'pre') { point = V(side * (GIFT.w / 2 + 0.006), 0.1, 0.02); fingers = V(-side * 0.1, -1, -0.55); back = V(side, 0.75, 0.25); }
      else { point = V(side * 0.055, -0.014, 0.012); fingers = V(-side * 0.4, 0.02, -1); back = V(0.1 * side, -1, 0.15); }
      const wp = point.clone().applyMatrix4(m), wf = fingers.normalize().applyQuaternion(q), wb = back.normalize().applyQuaternion(q);
      if (kind === 'pre') wp.addScaledVector(wb, 0.06).add(V(0, 0.025, 0));
      return placeHand(wp, wf, wb);
    };
    const blend = (a: HandPlace, b: HandPlace, e: number): HandPlace => ({ wrist: a.wrist.clone().lerp(b.wrist, e), q: a.q.clone().slerp(b.q, e) });
    // the knob grip: palm on the knob's face, fingers wrapping toward the latch edge, turned with the knob
    const knobPlace = (turn: number): HandPlace => {
      d.leaf.updateWorldMatrix(true, true);
      const lq = d.leaf.getWorldQuaternion(new THREE.Quaternion());
      const n = V(0, 0, 1).applyQuaternion(lq), latch = V(-1, 0, 0).applyQuaternion(lq);
      const c = d.knobPoint.getWorldPosition(V());
      const base = placeHand(c.clone().addScaledVector(n, 0.028), latch.clone().multiplyScalar(0.72).add(V(0, -0.62, 0)).addScaledVector(n, -0.25).normalize(), n.clone().multiplyScalar(0.9).add(V(0, 0.25, 0)).addScaledVector(latch, -0.2).normalize());
      const tw = new THREE.Quaternion().setFromAxisAngle(n, -turn * DOOR_MOTION.turnAngle);
      const q = tw.multiply(base.q);
      return { wrist: c.clone().addScaledVector(n, 0.028).sub(PALM.clone().applyQuaternion(q)), q };
    };
    switch (beat) {
      case 'reachKnob': {
        const turn = win(k, 0.62, 0.95);
        const contact = knobPlace(turn), open0 = knobPlace(0);
        const pre = { wrist: open0.wrist.clone().add(V(0, -0.02, 0.09)), q: open0.q };
        let h: HandPlace, pose: HandPose;
        if (k < 0.1) { h = hidden(-1); pose = POSES.relaxed; }
        else if (k < 0.45) { h = blend(hidden(-1), pre, win(k, 0.1, 0.45)); pose = lerpPose(POSES.relaxed, POSES.open, win(k, 0.1, 0.4)); }
        else if (k < 0.58) { h = blend(pre, contact, win(k, 0.45, 0.58)); pose = POSES.open; }
        else { h = contact; pose = lerpPose(POSES.open, KNOB_GRIP, win(k, 0.5, 0.64)); }
        this.diag.knobHeld = k >= 0.62;
        set(-1, h, pose, k > 0.06);
        set(1, hidden(1), POSES.relaxed, false);
        break;
      }
      case 'openDoor': {
        const M = DOOR_MOTION;
        const turn = 1 - win(t, M.release, M.release + M.spring);
        // until the release the hand is wherever the knob is (it guides the door); then it lets go and withdraws
        let h: HandPlace, pose: HandPose, vis = true;
        if (t < M.release) { h = knobPlace(turn); pose = KNOB_GRIP; this.diag.knobHeld = true; }
        else {
          const keep = d.hinge.rotation.y;
          d.setState(doorState(M.release));
          const r = knobPlace(1);
          d.hinge.rotation.y = keep; d.leaf.updateWorldMatrix(true, true);
          const backOff = { wrist: r.wrist.clone().add(V(0.03, -0.03, 0.06)), q: r.q };
          if (t < M.withdraw[0]) { h = blend(r, backOff, win(t, M.release, M.withdraw[0])); pose = lerpPose(KNOB_GRIP, POSES.open, win(t, M.release, M.release + 0.18)); }
          else { h = blend(backOff, hidden(-1), win(t, M.withdraw[0], M.withdraw[1])); pose = lerpPose(POSES.open, POSES.relaxed, win(t, M.withdraw[0], M.withdraw[1])); vis = t < M.withdraw[1] - 0.05; }
        }
        set(-1, h, pose, vis);
        set(1, hidden(1), POSES.relaxed, false);
        break;
      }
      case 'pokerReach': case 'poke': case 'pokerLower': case 'ending': {
        const gp = poker.place;
        const pre = { wrist: gp.wrist.clone().add(V(0, 0.05, 0)).addScaledVector(V(0, 0, 1).applyQuaternion(body.q), 0.06), q: gp.q };
        let h: HandPlace = hidden(1), pose = POSES.relaxed, vis = false;
        if (beat === 'pokerReach') {
          if (k > 0.25) { vis = true; h = k < 0.5 ? blend(hidden(1), pre, win(k, 0.25, 0.5)) : blend(pre, gp, win(k, 0.5, 0.6)); pose = k < 0.5 ? lerpPose(POSES.relaxed, POSES.open, win(k, 0.25, 0.5)) : lerpPose(POSES.open, GRIP, win(k, 0.5, 0.62)); }
        } else if (poker.held > 0) {
          h = gp; pose = GRIP; vis = true;
          if (beat === 'pokerLower' && k > 0.62) vis = false; // below the frame
        }
        set(1, h, pose, vis);
        set(-1, hidden(-1), POSES.relaxed, false);
        break;
      }
      case 'lean': {
        const e = win(k, 0.35, 1);
        for (const side of [1, -1] as Side[]) set(side, blend(hidden(side), rest(side), e), POSES.relaxed, k > 0.3);
        break;
      }
      case 'grip': {
        for (const side of [1, -1] as Side[]) {
          const h = k < 0.5 ? blend(rest(side), giftPlace(side, 'pre'), win(k, 0, 0.5)) : blend(giftPlace(side, 'pre'), giftPlace(side, 'side'), win(k, 0.5, 1));
          set(side, h, k < 0.5 ? lerpPose(POSES.relaxed, POSES.open, win(k, 0, 0.5)) : lerpPose(POSES.open, POSES.hold, win(k, 0.5, 1)));
        }
        break;
      }
      case 'lift': {
        // both hands keep the same side grip while the box rises clear and comes toward the guest (no support
        // transfer mid-lift: the grip is fixed in the box's frame, so it cannot slide); a firmer hold as it lifts
        for (const side of [1, -1] as Side[]) set(side, giftPlace(side, 'side'), lerpPose(POSES.hold, GRIP_BOX, win(k, 0, 0.3)));
        break;
      }
      case 'untie': case 'openLid': case 'awaitEnvelope': {
        // the left hand eases from its side grip to under the box's left end (while the right still holds) and
        // keeps supporting it; the right hand works the ribbon and the lid, then returns to its side grip
        const shift = beat === 'untie' ? win(k, 0, 0.09) : 1;
        set(-1, blend(giftPlace(-1, 'side'), giftPlace(-1, 'support'), shift), lerpPose(GRIP_BOX, POSES.receive, shift));
        const under = giftPlace(1, 'side');
        if (beat === 'untie' && untie.pinch) {
          const camR = V(1, 0, 0).applyQuaternion(body.q);
          const pinchAt = (p: THREE.Vector3): HandPlace => placeHand(p.clone().add(V(0, 0.028, 0)).addScaledVector(camR, 0.008), V(0, -0.25, -1).applyQuaternion(body.q).normalize(), V(0.3, 1, 0.4).applyQuaternion(body.q).normalize());
          const pinch = pinchAt(untie.pinch);
          let h: HandPlace, pose: HandPose;
          if (k < RIBBON.pinch) { h = blend(under, pinch, win(k, 0.05, RIBBON.pinch)); pose = lerpPose(GRIP_BOX, PINCH, win(k, 0.06, RIBBON.pinch)); }
          else if (k < RIBBON.hang) { h = pinch; pose = PINCH; }
          else { const relAt = pinchAt(g.root.localToWorld(g.ribbonStrips.handEnd.clone())); h = blend(relAt, under, win(k, RIBBON.hang + 0.03, 1)); pose = lerpPose(lerpPose(PINCH, POSES.release, win(k, RIBBON.hang, RIBBON.hang + 0.05)), GRIP_BOX, win(k, RIBBON.hang + 0.05, 1)); }
          set(1, h, pose);
        } else if (beat === 'openLid') {
          const lq = g.lid.getWorldQuaternion(new THREE.Quaternion());
          // fingers over the lid's front edge (toward the guest), thumb beneath: lifts it in view
          const edge = g.lid.localToWorld(V(GIFT.w * 0.12, GIFT.lidH * 0.7, GIFT.d / 2 + 0.006));
          const lidHand = placeHand(edge, V(0, 0.15, -1).applyQuaternion(lq).normalize(), V(0, 1, 0.25).applyQuaternion(lq).normalize());
          let h: HandPlace, pose = POSES.hold, vis = true;
          if (k < 0.2) { h = blend(under, lidHand, win(k, 0, 0.2)); pose = lerpPose(GRIP_BOX, POSES.hold, win(k, 0, 0.2)); }
          else if (k < 0.92) { h = lidHand; vis = k < 0.88; }
          else { h = blend(hidden(1), under, win(k, 0.92, 1)); pose = GRIP_BOX; }
          set(1, h, pose, vis || k >= 0.92);
        } else set(1, under, GRIP_BOX);
        break;
      }
      case 'flight': {
        for (const side of [1, -1] as Side[]) set(side, side < 0 ? giftPlace(-1, 'support') : giftPlace(1, 'side'), side < 0 ? POSES.receive : GRIP_BOX, k < 0.3);
        break;
      }
      default:
        set(1, hidden(1), POSES.relaxed, false); set(-1, hidden(-1), POSES.relaxed, false);
    }
    // the knob's distance from the palm (checks: the grip stays connected while the door is guided)
    const r = out['-1'];
    if (r && (beat === 'reachKnob' || beat === 'openDoor')) this.diag.knobDist = r.h.wrist.clone().add(PALM.clone().applyQuaternion(r.h.q)).distanceTo(d.knobPoint.getWorldPosition(V()));
    let any = false;
    for (const side of [1, -1] as Side[]) {
      const o = out[String(side) as '1' | '-1'];
      if (!o) continue;
      const sh = shoulderWorld(body, side);
      this.lastTargets[side > 0 ? 'R' : 'L'] = { wrist: o.h.wrist.clone(), shoulder: sh.clone() };
      this.handsVisible[side > 0 ? 'R' : 'L'] = o.vis;
      any ||= o.vis;
      if (arms) arms.solve(side, sh, { wrist: o.h.wrist, q: o.h.q, pose: o.pose, grip: 0, pole: poleFor(body, side) } as ArmTarget, () => -1);
    }
    if (arms) arms.group.visible = any;
  }

  resize(cssW: number, cssH: number, dpr: number): void { this.ms.resize(cssW, cssH, dpr); }
  render(): void { this.ms.render(); }
  dispose(): void { this.listeners.length = 0; this.ms.dispose(); }

  /** Diagnostics for the review route and checks. */
  stats(): Record<string, number | string> {
    const v = this.ms.pipeline.view, info = this.ms.pipeline.renderer.info;
    return { beat: this.timeline.beat, t: +this.timeline.t.toFixed(2), calls: this.ms.pipeline.last.calls, triangles: this.ms.pipeline.last.triangles, renderW: v.renderW, renderH: v.renderH, scale: v.scale, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0 };
  }
}

/** Hand frame and wrist so the palm centre sits on `point` (fingers and back-of-hand directions, world). */
export function placeHand(point: THREE.Vector3, fingers: THREE.Vector3, back: THREE.Vector3): HandPlace {
  const q = handFrame(fingers.clone().normalize(), back.clone().normalize());
  return { wrist: point.clone().sub(PALM.clone().applyQuaternion(q)), q };
}

/** A body-relative hand placement (rest, hidden) in world space; the left hand mirrors x. */
function bodyPlace(body: { pos: THREE.Vector3; q: THREE.Quaternion }, side: Side, p: { wrist: THREE.Vector3; fingers: THREE.Vector3; back: THREE.Vector3 }): HandPlace {
  const w = V(p.wrist.x * side, p.wrist.y, p.wrist.z).applyQuaternion(body.q).add(body.pos);
  const f = V(p.fingers.x * side, p.fingers.y, p.fingers.z).applyQuaternion(body.q);
  const b = V(p.back.x * side, p.back.y, p.back.z).applyQuaternion(body.q);
  return { wrist: w, q: handFrame(f.normalize(), b.normalize()) };
}

/** Poker orientation from its shaft direction (grip -> tip) and a reference right vector. */
function shaftQ(d: THREE.Vector3, right: THREE.Vector3): THREE.Quaternion {
  const y = d.clone().negate().normalize();
  const x = right.clone().addScaledVector(y, -right.dot(y)).normalize();
  const z = new THREE.Vector3().crossVectors(x, y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
