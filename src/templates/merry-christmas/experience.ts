// Merry Christmas template: the running journey. Poses everything for (beat, t) on top of the scene:
// camera (camera.ts), door, poker, the selected gift (ribbon, lid, confetti), the envelope's flight and the
// card's handover to the reading view, and the first-person hands (the shared Diva-derived arm rig, used as
// labelled PLACEHOLDER hands in a checked cranberry-and-cream sleeve, Q72).
//
// Hands (clarifications Q73/Q77/Q78): (1) the right hand and forearm push the door inward, then lower out of
// view; (2) the right hand takes the poker, nudges the logs, and the hand and poker lower below the frame as
// attention moves away (no return-to-holder action; off screen the poker is laid on the floor beside the
// cushion); (3) both hands reach for the closed box, grip opposite sides near its base, lift it clear, slide
// both palms underneath and hold it at chest height tilted toward the viewer; the box opens in the hands;
// when the envelope escapes and the camera looks up, hands and box leave the frame (off screen the box is
// set back on its present with its lid beside it). At the ending the right hand occasionally returns with
// the poker to tend the fire.
//
// Every pose is a function of (beat, t) and the scene's idle clock, so pause, seek, replay and resize hold
// or restore it exactly. Objects keep their identity and world positions from every viewpoint.
import * as THREE from 'three';
import { MerryScene } from './scene';
import { Timeline, MERRY_BEATS, atOrAfter, type Beat, type TimelineEvent } from './timeline';
import { cameraFor, ease, MERRY_CAMERA, type CameraPose } from './camera';
import { Envelope, Trail, Confetti, CARD, ENV } from './envelope';
import { ginghamTexture, fixedMat } from './paint';
import { CUSHION, GIFT, DOOR } from './plan';
import { ReferenceArms } from '../../hands/arms';
import { ARM, POSES, lerpPose, handFrame, type ArmTarget, type HandPose, type Side } from '../../hands/rig';
import { bodyFrame, poleFor, ARM_FRAME } from '../../scene/director';
import { SHOULDER } from '../../hands/arms';

/** This template carries the arms' shoulder joint 9 cm further forward than the shared default (still a
 *  plausible shoulder for a first-person body), so the placeholder arms' short reach can hold the gift at a
 *  reference-like framing and push the door from a comfortable distance. */
const SHOULDER_FWD = 0.09;
function shoulderWorld(body: { pos: THREE.Vector3; q: THREE.Quaternion }, side: Side): THREE.Vector3 {
  return new THREE.Vector3(SHOULDER.x * side, SHOULDER.y, SHOULDER.z - SHOULDER_FWD).applyQuaternion(body.q).add(body.pos);
}

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const win = (k: number, a: number, b: number): number => ease((k - a) / (b - a));
const bell = (k: number, a: number, b: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (k - a) / (b - a))));

export const GRIP: HandPose = { curl: [0.82, 0.88, 0.9, 0.94], spread: -0.1, thumbOpp: 0.65, thumbCurl: 0.45, thumbOpen: 0.1, cup: 0.4 };
export const PINCH: HandPose = { curl: [0.55, 0.62, 0.7, 0.78], spread: -0.05, thumbOpp: 0.75, thumbCurl: 0.35, thumbOpen: 0.05, cup: 0.3 };
const PALM = V(...(ARM.palmContact as unknown as [number, number, number]));

/** Rectangle of the reading view's card head on screen (NDC: centre and size). */
export interface ReadingRect { cx: number; cy: number; w: number; h: number }
/** What the page needs each frame. */
export interface FrameInfo {
  beat: Beat; k: number; t: number; fade: number;
  /** Reading view opacity (handover from the 3D card) and the room dim/blur behind it. */
  reader: number; dim: number;
  /** Screen position (NDC) of the current tap target, for the prompt, or null. */
  target: THREE.Vector2 | null;
}

interface HandPlace { wrist: THREE.Vector3; q: THREE.Quaternion }
type Cue = 'door' | 'step' | 'sit' | 'pokerLift' | 'poke' | 'pokerDown' | 'twinkle' | 'pickup' | 'ribbon' | 'lid' | 'confetti' | 'magic' | 'card' | 'paper' | 'start';
/** Sound cues at (beat, seconds into it). */
const CUES: [Beat, number, Cue][] = [
  ['push', 1.0, 'door'], ['sit', 1.2, 'sit'], ['pokerReach', 1.5, 'pokerLift'], ['poke', 1.25, 'poke'], ['poke', 1.75, 'poke'], ['poke', 2.25, 'poke'],
  ['pokerLower', 0.9, 'pokerDown'], ['twinkle', 0.3, 'twinkle'], ['grip', 0.5, 'pickup'], ['untie', 0.5, 'ribbon'], ['openLid', 0.5, 'lid'], ['openLid', 0.72, 'confetti'],
  ['flight', 0.05, 'magic'], ['card', 0.2, 'card'], ['lower', 0.05, 'paper'], ['sitEnd', 1.2, 'sit'],
];
const WALKS: Beat[] = ['approachDoor', 'enter', 'lookTree', 'window', 'toFire', 'toGift', 'toSeat'];
const STEP = 0.56;
/** Ending: a fire-tending gesture every ENDING_PERIOD seconds, lasting ENDING_POKE. */
export const ENDING = { period: 15, first: 6, poke: 4.2 } as const;

export class MerryExperience {
  readonly ms: MerryScene;
  readonly timeline = new Timeline({ ...MERRY_BEATS });
  readonly camera: THREE.PerspectiveCamera;
  arms: ReferenceArms | null = null;
  readonly envelope: Envelope;
  readonly trail: Trail;
  readonly confetti: Confetti;
  reduced = false;
  /** Inspection mode (development route): the journey pose is not applied to the camera. */
  inspect = false;
  /** Unpaused seconds since load (drives idle motion, flicker, snow; never reset by pause). */
  time = 0;
  readingRect: ReadingRect = { cx: 0, cy: 0.35, w: 1.76, h: 0.6 };
  readonly listeners: ((e: TimelineEvent | { type: 'cue'; cue: Cue }) => void)[] = [];
  lastCam: CameraPose = { pos: V(), look: V(), fade: 0 };
  /** Hands visible this frame (checks). */
  handsVisible = { R: false, L: false };
  /** Last wrist targets and shoulders (diagnostics and reach checks). */
  readonly lastTargets: Record<'R' | 'L', { wrist: THREE.Vector3; shoulder: THREE.Vector3 } | null> = { R: null, L: null };
  private readonly pokerFloor = { pos: V(CUSHION.x + 0.36, 0.014, CUSHION.z - 0.06), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.2)) };

  constructor(readonly canvas: HTMLCanvasElement, opts: { paletteId?: string; targetWidth?: number } = {}) {
    this.ms = new MerryScene(canvas, opts.paletteId, opts.targetWidth ?? 270);
    this.camera = this.ms.camera;
    const kit = this.ms.kit;
    this.envelope = new Envelope(kit);
    this.trail = new Trail(kit);
    this.confetti = new Confetti(kit);
    this.ms.set.gift.inside.add(this.envelope.root);
    this.ms.set.gift.root.add(this.confetti.points);
    this.confetti.points.position.y = GIFT.h * 0.8;
    this.ms.scene.add(this.trail.points);
    this.ms.adaptCrisp(this.envelope.root);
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
    s.door.setState(0);
    s.poker.position.copy(s.pokerRest.pos); s.poker.quaternion.copy(s.pokerRest.q);
    s.gift.root.position.copy(s.giftRest.pos); s.gift.root.quaternion.copy(s.giftRest.q);
    s.gift.setRibbon(0); s.gift.setLid(0); s.gift.setTwinkle(0, 0);
    this.envelopeHome();
    this.trail.reset(); this.confetti.set(-1);
    s.fire.stir = 0;
  }

  /** The envelope lies face up inside the box (hidden by the lid until it opens). */
  private envelopeHome(): void {
    const e = this.envelope;
    if (e.root.parent !== this.ms.set.gift.inside) this.ms.set.gift.inside.add(e.root);
    e.root.position.set(0, ENV.t / 2 + 0.002, 0.004); e.root.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    e.root.scale.setScalar(1); e.setFlap(0); e.setGlow(0); e.card.visible = false; e.root.visible = true;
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
    for (const [b, a, z] of spans) {
      for (const [cb, at, c] of CUES) if (cb === b && at > a && at <= z) this.cue(c);
      if (WALKS.includes(b)) { const d = MERRY_BEATS[b]; for (let s = STEP * 0.6; s < d - 0.25; s += STEP) if (s > a && s <= z) this.cue('step'); }
      if (b === 'ending') { const p0 = a - ENDING.first, p1 = Math.min(z, 1e6) - ENDING.first; if (p1 >= 0) for (const off of [1.7, 2.3]) { const n0 = Math.floor((p0 - off) / ENDING.period), n1 = Math.floor((p1 - off) / ENDING.period); if (n1 > n0 && p1 - off >= 0) this.cue('poke'); } }
    }
  }

  // ------------------------------------------------------------------ posing
  pose(): FrameInfo {
    const tl = this.timeline, s = this.ms.set, beat = tl.beat, k = tl.k, t = tl.t;
    const cam = cameraFor(beat, k, this.time, this.reduced, this.lastCam);
    if (!this.inspect) { this.camera.position.copy(cam.pos); this.camera.lookAt(cam.look); }
    this.camera.updateMatrixWorld();
    this.ms.tick(this.time);
    // door
    s.door.setState(beat === 'intro' || beat === 'approachDoor' ? 0 : beat === 'push' ? win(k, 0.36, 0.95) : 1);
    // poker, gift, envelope
    const poker = this.posePoker(beat, k, t, cam);
    this.poseGift(beat, k, cam);
    const card = this.poseEnvelope(beat, k);
    // hands
    this.poseHands(beat, k, cam, poker);
    // shadows follow moving hands and objects
    // (only while something that casts a shadow moves: the hands, the poker, the box, the door)
    const moving: Beat[] = ['push', 'pokerReach', 'poke', 'pokerLower', 'kneel', 'grip', 'lift', 'untie', 'openLid'];
    if (moving.includes(beat) || (beat === 'flight' && k < 0.32) || this.handsVisible.R || this.handsVisible.L) this.ms.invalidateShadow();
    let target: THREE.Vector2 | null = null;
    if (beat === 'awaitPickup' || beat === 'awaitEnvelope') {
      const p = (beat === 'awaitPickup' ? s.gift.root.localToWorld(V(0, GIFT.h * 0.6, 0)) : s.gift.root.localToWorld(V(0, GIFT.h * 0.7, 0))).project(this.camera);
      target = new THREE.Vector2(p.x, p.y);
    }
    return { beat, k, t, fade: cam.fade, reader: card.reader, dim: card.dim, target };
  }

  /** Poker pose for this moment; returns whether the right hand holds it (and its grip frame). */
  private posePoker(beat: Beat, k: number, t: number, cam: CameraPose): { held: number; reach: number; place: HandPlace | null } {
    const s = this.ms.set, p = s.poker;
    const rest = s.pokerRest, floor = this.pokerFloor;
    const body = bodyFrame(cam);
    const right = V(1, 0, 0).applyQuaternion(body.q);
    const logs = s.fire.group.localToWorld(V(0, 0.12, 0.08));
    const shoulder = shoulderWorld(body, 1);
    const aim = (push: number, out = 0): { pos: THREE.Vector3; q: THREE.Quaternion } => {
      const L = logs.clone().addScaledVector(right, 0.03);
      const dir = L.clone().sub(shoulder).normalize();
      const tipLen = 0.82;
      const dist = THREE.MathUtils.clamp(L.distanceTo(shoulder) - tipLen, 0.18, 0.36);
      const G = shoulder.clone().addScaledVector(dir, dist + push * 0.07 - out * 0.08);
      G.y += 0.03;
      const d = L.clone().sub(G).normalize();
      return { pos: G, q: shaftQ(d, right) };
    };
    const lifted = (): { pos: THREE.Vector3; q: THREE.Quaternion } => ({ pos: rest.pos.clone().add(V(-0.04, 0.12, 0.06)), q: shaftQ(V(0.1, -1, -0.25).normalize(), right) });
    const lowered = (from: { pos: THREE.Vector3; q: THREE.Quaternion }, e: number): { pos: THREE.Vector3; q: THREE.Quaternion } => ({
      pos: from.pos.clone().addScaledVector(right, 0.12 * e).add(V(0, -0.5 * e, 0)).addScaledVector(V(0, 0, 1).applyQuaternion(body.q), 0.08 * e),
      q: from.q.clone().slerp(shaftQ(V(0, -0.3, -1).applyQuaternion(body.q).normalize(), right), e * 0.7),
    });
    let pose = rest, held = 0, reach = 0;
    const blendP = (a: { pos: THREE.Vector3; q: THREE.Quaternion }, b: { pos: THREE.Vector3; q: THREE.Quaternion }, e: number) => ({ pos: a.pos.clone().lerp(b.pos, e), q: a.q.clone().slerp(b.q, e) });
    const pushes = (kk: number, n: number): number => { let v = 0; for (let i = 0; i < n; i++) v = Math.max(v, bell(kk, i / n, (i + 0.7) / n)); return v; };
    const after = atOrAfter(beat, 'pokerLower');
    switch (beat) {
      case 'pokerReach':
        reach = win(k, 0.25, 0.62); held = k >= 0.62 ? 1 : 0;
        pose = k < 0.62 ? rest : blendP(rest, lifted(), win(k, 0.62, 1));
        break;
      case 'poke': {
        held = 1;
        const pu = pushes((k - 0.36) / 0.56, 3);
        pose = blendP(lifted(), aim(pu), win(k, 0, 0.36));
        s.fire.stir = Math.max(s.fire.stir * 0.96, pu * 0.9);
        s.fire.logs.rotation.y = 0.05 * win(k, 0.4, 0.9);
        break;
      }
      case 'pokerLower': {
        held = k < 0.72 ? 1 : 0;
        const w = aim(0, win(k, 0, 0.3));
        pose = k < 0.72 ? lowered(w, win(k, 0.25, 0.72)) : floor;
        s.fire.stir *= 0.95;
        break;
      }
      case 'ending': {
        const ph = t - ENDING.first, c = ph >= 0 ? (ph % ENDING.period) : -1;
        if (c >= 0 && c < ENDING.poke) {
          const kk = c / ENDING.poke, pu = pushes((kk - 0.3) / 0.42, 2);
          const up = win(kk, 0, 0.28), down = win(kk, 0.74, 1);
          const a = aim(pu);
          pose = kk < 0.28 ? lowered(a, 1 - up) : kk > 0.74 ? lowered(a, down) : a;
          held = 1;
          s.fire.stir = Math.max(s.fire.stir * 0.96, pu * 0.8);
        } else { pose = floor; s.fire.stir *= 0.97; }
        break;
      }
      default:
        pose = after ? floor : rest;
        if (after) s.fire.stir *= 0.97;
    }
    p.position.copy(pose.pos); p.quaternion.copy(pose.q);
    p.updateMatrixWorld(true);
    // right-hand grip on the poker: palm on the +x side of the grip, fingers wrapping forward (poker frame)
    const gp = p.localToWorld(V(0.016, 0.005, 0));
    const fingers = V(0, 0, -1).applyQuaternion(p.quaternion), back = V(1, 0, 0).applyQuaternion(p.quaternion);
    return { held, reach, place: placeHand(gp, fingers, back) };
  }

  /** Selected gift: on its present, lifted and held at chest height (camera-relative), opened, lowered out
   *  of frame and set back with its lid beside it (off screen). */
  private poseGift(beat: Beat, k: number, cam: CameraPose): void {
    const s = this.ms.set, g = s.gift, rest = s.giftRest;
    const hold = this.holdPose(cam);
    let pos = rest.pos, q = rest.q;
    const lerpPose = (a: { pos: THREE.Vector3; q: THREE.Quaternion }, b: { pos: THREE.Vector3; q: THREE.Quaternion }, e: number): void => { pos = a.pos.clone().lerp(b.pos, e); q = a.q.clone().slerp(b.q, e); };
    switch (beat) {
      case 'lift': {
        const clear = rest.pos.clone().add(V(0, 0.07, 0.03));
        if (k < 0.25) lerpPose(rest, { pos: clear, q: rest.q }, win(k, 0, 0.25));
        else lerpPose({ pos: clear, q: rest.q }, hold, win(k, 0.25, 1));
        break;
      }
      case 'untie': case 'openLid': case 'awaitEnvelope': pos = hold.pos; q = hold.q; break;
      case 'flight':
        if (k < 0.3) { const down = { pos: hold.pos.clone().add(V(0, -0.45, 0)).addScaledVector(V(0, 0, 1).applyQuaternion(bodyFrame(cam).q), 0.05), q: hold.q }; lerpPose(hold, down, win(k, 0, 0.3)); }
        break;
      default: break;
    }
    g.root.position.copy(pos); g.root.quaternion.copy(q);
    // ribbon, lid, twinkle, confetti
    const opened = atOrAfter(beat, 'flight') && beat !== 'flight' ? true : beat === 'flight' && k >= 0.3;
    g.setRibbon(beat === 'untie' ? win(k, 0.3, 0.9) : atOrAfter(beat, 'openLid') ? 1 : 0);
    if (beat === 'openLid') g.setLid(k < 0.78 ? win(k, 0.2, 0.62) : 1 + win(k, 0.78, 1));
    else if (atOrAfter(beat, 'awaitEnvelope') && !opened) g.setLid(2);
    else if (opened) this.lidBeside();
    else g.setLid(0);
    g.lid.visible = !(beat === 'awaitEnvelope' || (beat === 'flight' && k < 0.3));
    g.setTwinkle(beat === 'twinkle' ? bell(k, 0.05, 0.95) : 0, this.time);
    this.confetti.set(beat === 'openLid' ? (k - 0.45) * MERRY_BEATS.openLid : -1);
    g.root.updateMatrixWorld(true);
  }

  /** The lid set down on the floor beside the box's present (off screen, after the reveal). */
  private lidBeside(): void {
    const g = this.ms.set.gift;
    g.setLid(1);
    g.lid.position.set(0.3, -GIFT.base.h + 0.002, 0.1);
    g.lid.rotation.set(0, 0.6, 0);
    g.lid.visible = true;
    g.setRibbon(1);
  }

  /** Box held in both palms in front of the chest, tilted gently toward the viewer (yaw follows the body). */
  private holdPose(cam: CameraPose): { pos: THREE.Vector3; q: THREE.Quaternion } {
    const body = bodyFrame(cam);
    const pos = V(0, -0.37, -0.36).applyQuaternion(body.q).add(cam.pos);
    const q = body.q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.26));
    return { pos, q };
  }

  /** Envelope flight and the card's handover. Returns the reading view opacity and the room dim. */
  private poseEnvelope(beat: Beat, k: number): { reader: number; dim: number } {
    const e = this.envelope, s = this.ms.set;
    if (!atOrAfter(beat, 'flight')) { this.envelopeHome(); this.trail.reset(); return { reader: 0, dim: 0 }; }
    if (beat === 'flight' || beat === 'card') {
      if (e.root.parent !== this.ms.scene) this.ms.scene.add(e.root);
      // the flight is staged in the live camera's frame (the camera rises and turns during it); at the end
      // the camera is at the reading stop, where the card hands over to the reading view
      const E = this.camera.position.clone(), f = this.camera.getWorldDirection(V()), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
      const at = (x: number, y: number, z: number): THREE.Vector3 => E.clone().addScaledVector(r, x).addScaledVector(u, y).addScaledVector(f, z);
      const readQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, f.clone().negate()));
      // reading distance: the envelope spans ~86 % of the screen width
      const tx = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.camera.aspect;
      const dRead = ENV.w / (0.86 * 2 * tx);
      const start = s.gift.inside.localToWorld(V(0, ENV.t, 0));
      const path = (kk: number): THREE.Vector3 => {
        if (kk < 0.14) return start.clone().lerp(at(0.02, -0.1, 0.55), ease(kk / 0.14)).add(V(0, 0.06 * Math.sin(Math.PI * kk / 0.14), 0));
        if (kk < 0.48) { const c = new THREE.CatmullRomCurve3([at(0.02, -0.1, 0.55), at(0.12, -0.02, 0.6), at(-0.13, 0.02, 0.58), at(0.09, 0.13, 0.62)], false, 'centripetal'); return c.getPoint(ease((kk - 0.14) / 0.34)); }
        if (kk < 0.6) return at(0.09, 0.13, 0.62).lerp(at(0.42, 0.62, 0.8), ease((kk - 0.48) / 0.12));
        const top = at(0, 0.62, dRead + 0.05);
        if (kk < 0.64) return top;
        const dk = (kk - 0.64) / 0.36, slow = 1 - (1 - dk) ** 3; // decelerating drop
        return top.lerp(at(0, 0, dRead), slow);
      };
      let pos: THREE.Vector3, q: THREE.Quaternion;
      let reader = 0, dim = 0;
      if (beat === 'flight') {
        pos = path(k);
        const spin = k < 0.6 ? (k / 0.6) * Math.PI * 4 : k < 0.64 ? 0 : (1 - ease((k - 0.64) / 0.36)) * Math.PI * 1.5;
        q = readQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(k * 9) * 0.5 * (1 - win(k, 0.64, 1)), spin, Math.sin(k * 13) * 0.35 * (1 - win(k, 0.64, 1)))));
        if (k < 0.14) q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).premultiply(s.gift.root.quaternion).slerp(q, ease(k / 0.14));
        e.setFlap(win(k, 0.08, 0.22));
        e.setGlow(0.75 * bell(k, 0.02, 0.98) + 0.25 * win(k, 0.8, 1));
        const samples: THREE.Vector3[] = [];
        for (let i = 0; i < 24; i++) { const kk = k - (i / 24) * 0.09; if (kk > 0.02 && !(kk > 0.6 && kk < 0.64)) samples.push(path(kk)); }
        this.trail.setFromPath(samples, 1 - win(k, 0.85, 1), this.time);
        e.card.visible = false;
        dim = 0.3 * win(k, 0.7, 1);
      } else {
        // the card slides up out of the open envelope, then comes forward onto the reading view's card head
        pos = at(0, 0, dRead).add(V(0, -0.25 * win(k, 0.35, 0.9), 0)); q = readQ;
        e.setFlap(1); e.setGlow(0.25 * (1 - win(k, 0, 0.5)));
        this.trail.reset();
        e.card.visible = k < 0.97;
        const out = win(k, 0, 0.38);
        const cardLocal = V(0, 0.105 * out, 0.003);
        const target = this.cardReadingWorld(cardLocal, pos, q);
        const w = win(k, 0.35, 0.9);
        // blend the card from its place in the envelope to the reading rectangle (world), parented to envelope
        const inEnv = cardLocal.clone().applyQuaternion(q).add(pos);
        const world = inEnv.lerp(target.pos, w);
        const inv = new THREE.Matrix4().compose(pos, q, V(1, 1, 1)).invert();
        e.card.position.copy(world.applyMatrix4(inv));
        const sc = THREE.MathUtils.lerp(1, target.scale, w);
        e.card.scale.setScalar(sc);
        e.card.quaternion.identity();
        reader = win(k, 0.86, 1);
        dim = 0.3 + 0.3 * win(k, 0.2, 0.9);
      }
      e.root.position.copy(pos); e.root.quaternion.copy(q); e.root.visible = true;
      return { reader, dim };
    }
    // reading and after: the 3D envelope is back in the box (set down off screen); the HTML view takes over
    this.envelopeHome(); this.envelope.setFlap(1); this.trail.reset();
    if (beat === 'reading') return { reader: 1, dim: 0.6 };
    if (beat === 'lower') return { reader: 1 - win(k, 0, 1), dim: 0.6 * (1 - win(k, 0, 1)) };
    return { reader: 0, dim: 0 };
  }

  /** Where the 3D card must be (world position and scale) so its face covers the reading view's card head. */
  private cardReadingWorld(_local: THREE.Vector3, _envPos: THREE.Vector3, _q: THREE.Quaternion): { pos: THREE.Vector3; scale: number } {
    const R = MERRY_CAMERA.reading, rect = this.readingRect;
    const E = V(...R.pos), f = V(...R.look).sub(E).normalize(), r = new THREE.Vector3().crossVectors(f, V(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
    const ty = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2), tx = ty * this.camera.aspect;
    const d = 0.32; // in front of the envelope's reading distance
    const scale = (rect.w * tx * d) / CARD.w;
    const pos = E.clone().addScaledVector(f, d).addScaledVector(r, rect.cx * d * tx).addScaledVector(u, rect.cy * d * ty);
    return { pos, scale };
  }

  // ------------------------------------------------------------------ hands
  private poseHands(beat: Beat, k: number, cam: CameraPose, poker: { held: number; reach: number; place: HandPlace | null }): void {
    const arms = this.arms;
    if (!arms) return;
    const body = bodyFrame(cam);
    const hidden = (side: Side): HandPlace => bodyPlace(body, side, ARM_FRAME.hidden);
    const rest = (side: Side): HandPlace => bodyPlace(body, side, ARM_FRAME.rest);
    const out: Partial<Record<'1' | '-1', { h: HandPlace; pose: HandPose; vis: boolean }>> = {};
    const set = (side: Side, h: HandPlace, pose: HandPose, vis = true): void => { out[String(side) as '1' | '-1'] = { h, pose, vis }; };
    const g = this.ms.set.gift, d = this.ms.set.door;
    // gift grips (gift local, right hand; the left mirrors x)
    const giftPlace = (side: Side, kind: 'side' | 'pre' | 'under' | 'centre'): HandPlace => {
      const m = g.root.matrixWorld, q = g.root.getWorldQuaternion(new THREE.Quaternion());
      let point: THREE.Vector3, fingers: THREE.Vector3, back: THREE.Vector3;
      if (kind === 'side' || kind === 'pre') { point = V(side * (GIFT.w / 2 + 0.006), 0.055, 0.01); fingers = V(0, -0.35, -1); back = V(side, 0, 0); }
      else { point = V(kind === 'centre' ? 0 : side * 0.068, -0.022, 0.0); fingers = V(-side * 0.22, 0, -1); back = V(0, -1, 0); }
      fingers.x *= kind === 'side' || kind === 'pre' ? side : 1;
      const wp = point.clone().applyMatrix4(m), wf = fingers.normalize().applyQuaternion(q), wb = back.applyQuaternion(q);
      if (kind === 'pre') wp.addScaledVector(wb, 0.07).add(V(0, 0.03, 0));
      return placeHand(wp, wf, wb);
    };
    const blend = (a: HandPlace, b: HandPlace, e: number): HandPlace => ({ wrist: a.wrist.clone().lerp(b.wrist, e), q: a.q.clone().slerp(b.q, e) });
    switch (beat) {
      case 'push': {
        // right palm flat on the door's latch half, fingers up; follows the door as it starts to swing
        d.leaf.updateWorldMatrix(true, false);
        const lq = d.leaf.getWorldQuaternion(new THREE.Quaternion());
        const n = V(0, 0, 1).applyQuaternion(lq), hingeward = V(-1, 0, 0).applyQuaternion(lq);
        const pp = d.pushPoint.getWorldPosition(V()).addScaledVector(n, 0.012);
        const contact = placeHand(pp, V(0, 1, 0).addScaledVector(hingeward, 0.25).normalize(), n);
        const pre = { wrist: contact.wrist.clone().addScaledVector(n, 0.12).add(V(0, -0.04, 0)), q: contact.q };
        let h: HandPlace;
        if (k < 0.1) h = hidden(1);
        else if (k < 0.3) h = blend(hidden(1), pre, win(k, 0.1, 0.3));
        else if (k < 0.4) h = blend(pre, contact, win(k, 0.3, 0.4));
        else if (k < 0.52) h = contact;
        else h = blend(contact, hidden(1), win(k, 0.52, 0.9));
        set(1, h, k < 0.3 ? lerpPose(POSES.relaxed, POSES.open, win(k, 0.1, 0.3)) : k > 0.6 ? lerpPose(POSES.open, POSES.relaxed, win(k, 0.6, 0.9)) : POSES.open, k > 0.06 && k < 0.92);
        set(-1, hidden(-1), POSES.relaxed, false);
        break;
      }
      case 'pokerReach': case 'poke': case 'pokerLower': case 'ending': {
        const gp = poker.place!;
        const pre = { wrist: gp.wrist.clone().add(V(0, 0.05, 0)).addScaledVector(V(0, 0, 1).applyQuaternion(body.q), 0.06), q: gp.q };
        let h: HandPlace = hidden(1), pose = POSES.relaxed, vis = false;
        if (beat === 'pokerReach') {
          if (k > 0.25) { vis = true; h = k < 0.5 ? blend(hidden(1), pre, win(k, 0.25, 0.5)) : blend(pre, gp, win(k, 0.5, 0.62)); pose = k < 0.5 ? lerpPose(POSES.relaxed, POSES.open, win(k, 0.25, 0.5)) : lerpPose(POSES.open, GRIP, win(k, 0.5, 0.62)); }
        } else if (poker.held > 0) {
          h = gp; pose = GRIP; vis = true;
          if (beat === 'pokerLower' && k > 0.62) vis = false; // below the frame
        }
        if (beat === 'ending' && poker.held === 0) vis = false;
        set(1, h, pose, vis);
        set(-1, hidden(-1), POSES.relaxed, false);
        break;
      }
      case 'kneel': {
        const e = win(k, 0.45, 1);
        for (const side of [1, -1] as Side[]) set(side, blend(hidden(side), rest(side), e), POSES.relaxed, k > 0.4);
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
        const roll = win(k, 0.35, 0.75);
        for (const side of [1, -1] as Side[]) {
          const swing = V(side * 0.03, -0.03, 0).multiplyScalar(Math.sin(Math.PI * roll));
          const h = blend(giftPlace(side, 'side'), giftPlace(side, 'under'), roll);
          h.wrist.add(swing);
          set(side, h, lerpPose(lerpPose(POSES.hold, POSES.receive, roll), POSES.open, 0.5 * Math.sin(Math.PI * roll)));
        }
        break;
      }
      case 'untie': case 'openLid': case 'awaitEnvelope': {
        // left palm moves to the centre under the box; the right hand pulls the ribbon, then lifts the lid
        set(-1, giftPlace(-1, 'under'), POSES.receive);
        const under = giftPlace(1, 'under');
        if (beat === 'untie') {
          const bow = g.bow.getWorldPosition(V());
          const camR = V(1, 0, 0).applyQuaternion(body.q);
          const pinch = placeHand(bow.clone().add(V(0, 0.03, 0)).addScaledVector(camR, 0.01), V(0, -0.2, -1).applyQuaternion(body.q).normalize(), V(0.3, 1, 0.4).applyQuaternion(body.q).normalize());
          const pulled = { wrist: pinch.wrist.clone().addScaledVector(camR, 0.09).add(V(0, 0.07, 0)), q: pinch.q };
          const h = k < 0.3 ? blend(under, pinch, win(k, 0, 0.3)) : k < 0.75 ? blend(pinch, pulled, win(k, 0.35, 0.75)) : blend(pulled, under, win(k, 0.78, 1));
          set(1, h, k < 0.3 ? lerpPose(POSES.receive, PINCH, win(k, 0.05, 0.3)) : k < 0.78 ? PINCH : lerpPose(PINCH, POSES.receive, win(k, 0.78, 1)));
        } else if (beat === 'openLid') {
          const lq = g.lid.getWorldQuaternion(new THREE.Quaternion());
          // fingers over the lid's front edge (toward the guest), thumb beneath: lifts it in view
          const edge = g.lid.localToWorld(V(GIFT.w * 0.12, GIFT.lidH * 0.7, GIFT.d / 2 + 0.006));
          const lidHand = placeHand(edge, V(0, 0.15, -1).applyQuaternion(lq).normalize(), V(0, 1, 0.25).applyQuaternion(lq).normalize());
          let h: HandPlace, pose = POSES.hold, vis = true;
          if (k < 0.2) { h = blend(under, lidHand, win(k, 0, 0.2)); pose = lerpPose(POSES.receive, POSES.hold, win(k, 0, 0.2)); }
          else if (k < 0.92) { h = lidHand; vis = k < 0.88; }
          else { h = blend(hidden(1), under, win(k, 0.92, 1)); pose = POSES.receive; }
          set(1, h, pose, vis || k >= 0.92);
        } else set(1, under, POSES.receive);
        break;
      }
      case 'flight': {
        for (const side of [1, -1] as Side[]) set(side, giftPlace(side, 'under'), POSES.receive, k < 0.3);
        break;
      }
      default:
        set(1, hidden(1), POSES.relaxed, false); set(-1, hidden(-1), POSES.relaxed, false);
    }
    let any = false;
    for (const side of [1, -1] as Side[]) {
      const o = out[String(side) as '1' | '-1'];
      if (!o) continue;
      const target: ArmTarget = { wrist: o.h.wrist, q: o.h.q, pose: o.pose, grip: 0, pole: poleFor(body, side) };
      const sh = shoulderWorld(body, side);
      this.lastTargets[side > 0 ? 'R' : 'L'] = { wrist: o.h.wrist.clone(), shoulder: sh.clone() };
      arms.solve(side, sh, target, () => -1);
      this.handsVisible[side > 0 ? 'R' : 'L'] = o.vis;
      any ||= o.vis;
    }
    arms.group.visible = any;
    // a single arm mesh carries both arms; hide the one that is out of the frame by parking it lower still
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

export { DOOR };
