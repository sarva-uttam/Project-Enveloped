// Christmas main action (step 4, owner's revised scenario): the explicit sequence controller. One function per
// object places the camera (head), the torso and arm frame, both hands, the gift, its lid and ribbon, the envelope
// and the letter for any time t, so playback, scrubbing, jumping between stages, pausing and resizing all stay
// synchronised.
//
// Frames: the SEAT frame is fixed on the floor at point 2 (the footstool lives there). The BODY frame (the hands'
// group: seated torso with its turn and lean) moves on top of it from authored keys only, never from a prop, so
// the camera does not follow the shaking box. The HEAD (camera yaw and pitch) turns relative to the body, so a
// glance does not swing the arms.
// Reusable parts come from src/components/hands (rig, grip solve, attachment, poses); everything specific to this
// Christmas scene is in staging.ts (positions, timings, targets) and the props (gift, ribbon, envelope, seated).
import * as THREE from 'three';
import {
  ArmSkeleton, Hands, INTERACTION_DEFAULT, attachedTarget, cloneConfig, lerpFrame, lerpPose, solveGrip,
  type ArmTarget, type GripSolution, type HandPose, type SceneFrame,
} from '../../components/hands';
import { Gift } from './gift';
import { BOW_ANCHORED, SoftRibbon, bowKeys, ribbonMaterial } from './ribbon';
import { ENV, ENV_T, Envelope } from './envelope';
import type { SheetLayout } from './reader';
import { SEATED, SeatedBody } from './seated';
import {
  CHRISTMAS_ACTION, HIDE_R, LID_HOLD, LID_OPEN, PINCH, PINCH_OPEN, REST_POSE, STAGES, SUPPORT, WARM_LT, WARM_RT, mirror,
  type ActionConfig, type BodyKey, type HeadKey, type StageName,
} from './staging';

export { CHRISTMAS_ACTION, STAGES, type ActionConfig, type StageName };

// ------------------------------------------------------------------------------------------ helpers

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const ease = (x: number): number => { const t = clamp01(x); return t * t * (3 - 2 * t); };
/** Smoother start and finish for slow head turns. */
const ease5 = (x: number): number => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const yawQ = (y: number): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(UP, y);
const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const dirOf = (yaw: number): THREE.Vector3 => V(-Math.sin(yaw), 0, -Math.cos(yaw));
const eulerQ = (x: number, y: number, z: number): THREE.Quaternion => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

export interface Pose { pos: THREE.Vector3; quat: THREE.Quaternion }
const mat = (p: Pose): THREE.Matrix4 => new THREE.Matrix4().compose(p.pos, p.quat, V(1, 1, 1));
const fromMat = (m: THREE.Matrix4): Pose => { const pos = V(0, 0, 0), quat = new THREE.Quaternion(), s = V(1, 1, 1); m.decompose(pos, quat, s); return { pos, quat }; };
const lerpPoseQ = (a: Pose, b: Pose, k: number): Pose => ({ pos: a.pos.clone().lerp(b.pos, k), quat: a.quat.clone().slerp(b.quat, k) });
const local = (p: Pose, offset: THREE.Vector3, q = new THREE.Quaternion()): Pose => fromMat(mat(p).multiply(new THREE.Matrix4().compose(offset, q, V(1, 1, 1))));
const NO_BOX = { pos: V(0, 0, 0), quat: new THREE.Quaternion() };
/** Blend two arm targets (positions, directions and finger pose). */
const blend = (A: ArmTarget, B: ArmTarget, k: number): ArmTarget => {
  const out = lerpFrame({ L: A, R: A, box: NO_BOX }, { L: B, R: B, box: NO_BOX }, k).L;
  if (A.pole || B.pole) out.pole = (A.pole ?? B.pole!).clone().lerp(B.pole ?? A.pole!, k).normalize();
  return out;
};
const smooth01 = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** Piecewise smoothstep through keyframes [time, ...values]; holds the first / last values outside them. */
function keyed(keys: readonly number[][], t: number): number[] {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], k = ease((t - a[0]) / Math.max(1e-6, b[0] - a[0]));
  return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
}
/** Elbows out and down while the hands hold or work on the box (keeps the upper arms outside the portrait view). */
const PINCH_POLE = V(0.6, -0.76, 0.25).normalize();
const BOX_POLE = (side: 1 | -1): THREE.Vector3 => V(0.5 * side, -0.86, 0.1).normalize();
/** The right elbow while it carries the lid down beside the hip (out and down, a little back). */
const LID_POLE = V(0.5, -0.82, 0.28).normalize();
/** Seconds for the released ribbon to fall from the held box to the floor (about sqrt(2h / g)). */
const RIBBON_FALL = 0.36;

/** Pinch point (between index and thumb tips) in the right hand's bone frame, for the pinch pose. */
function pinchOffset(h: Hands): THREE.Vector3 {
  const sk = new ArmSkeleton(1, h.anatomy);
  sk.applyPose(PINCH);
  sk.root.updateMatrixWorld(true);
  const inv = sk.bones.hand.matrixWorld.clone().invert();
  const tip = (b: 'index3' | 'thumb3', len: number): THREE.Vector3 => V(0, len, 0).applyMatrix4(sk.bones[b].matrixWorld).applyMatrix4(inv);
  return tip('index3', h.anatomy.fingers.index.len[2] * 0.85).add(tip('thumb3', h.anatomy.thumb.len[2] * 0.85)).multiplyScalar(0.5);
}

// ------------------------------------------------------------------------------------------ the controller

export interface CameraState { pos: THREE.Vector3; yaw: number; pitch: number; fov: number }
/** A presentation offset for the reading sheet (CSS px) and its roll (degrees, clockwise). */
export interface SheetOffset { x: number; y: number; roll: number }

/** Camera state the action assumes before any takeover (restored on reset, so replay matches page load). */
const initialFrom = (): CameraState => ({ pos: V(0, 1.6, -3.5), yaw: 0, pitch: 0, fov: 84 });

export class MainAction {
  readonly gift: Gift;
  readonly ribbon: SoftRibbon;
  readonly envelope: Envelope;
  readonly seated: SeatedBody;
  /** Stage start times (s) and the total length to the letter's arrival in the reading position. */
  readonly at: Record<StageName, number> = {} as Record<StageName, number>;
  readonly duration: number;
  private from: CameraState = initialFrom();
  private grips!: { floor: { L: GripSolution; R: GripSolution }; hold: { L: GripSolution; R: GripSolution } };
  private readonly pinchLocal: THREE.Vector3;
  private readonly bodyKeys: BodyKey[];
  private readonly headKeys: HeadKey[];
  /** Seat origin on the floor (world). */
  readonly seatOrigin: THREE.Vector3;
  /** The body frame of the working view between the tree and the fireplace. */
  readonly viewBody: Pose;
  /** The gift waiting on the floor near the tree, held up for opening, and put down beside the seat (base, world). */
  readonly giftPose: Pose;
  readonly holdPose: Pose;
  readonly boxRestPose: Pose;
  /** The lid put down on the footstool (world). */
  readonly lidRestPose: Pose;
  /** The reading sheet without scroll or offset (from the reader), and as displayed now. The page updates both. */
  sheetBase: SheetLayout = { vw: 384, vh: 832, width: 338, height: 1100, left: 23, top: 42 };
  reading: SheetLayout = { ...this.sheetBase };
  /** Seconds since the guest closed the invitation (null until then); keeps running through the ending. */
  closeT: number | null = null;
  /** Finale Eye: the reading paper is shown in front of the (paused) finale view. */
  rereadPaper = false;
  /** Reduced motion: a stable fireside ending instead of the alternating views. */
  reducedEnding = false;
  /** The exit and the settling, after which the page shows the ending. */
  readonly closeDuration: number;

  constructor(readonly hands: Hands, readonly cfg: ActionConfig = CHRISTMAS_ACTION) {
    let acc = 0;
    for (const s of STAGES) { this.at[s] = acc; acc += cfg.timing[s]; }
    this.duration = acc;
    this.closeDuration = cfg.close.exit + cfg.close.settle;
    hands.body = cfg.body;
    const a = this.at, T = cfg.timing, R = cfg.reach, gy = cfg.gift.yaw * R.turn;
    this.bodyKeys = [
      [a.withdraw + T.withdraw * 0.4, 0, 0, 0],
      [a.lean + T.lean, gy, R.lean[0], R.lean[1]],
      [a.grip + T.grip, gy, R.lean[0], R.lean[1]],
      [a.draw + T.draw, gy, R.lean[0] * 0.8, R.lean[1] * 0.85],
      [a.lift + T.lift, lerp(gy, cfg.viewYaw, 0.35), R.lean[0] * 0.4, R.lean[1] * 0.35],
      [a.settle + T.settle, cfg.viewYaw, 0, 0],
    ];
    this.headKeys = [
      [a.sit, 0, -0.12], [a.raise + T.raise, 0, -0.3], [a.warm + T.warm * 0.6, 0.03, -0.28], [a.notice, 0, -0.3],
      [a.notice + T.notice, 0.86, -0.38], [a.withdraw, 0.87, -0.38], [a.withdraw + T.withdraw, 0.85, -0.55],
      [a.lean + T.lean, 0.12, -0.82], [a.grip + T.grip, 0.1, -0.86], [a.draw + T.draw, 0.08, -0.85], [a.lift + T.lift, 0.04, -0.72],
      [a.settle + T.settle, 0, -0.55], [a.tug + T.tug * 0.6, 0, -0.5], [a.drop + T.drop, 0, -0.5], [a.toLid + T.toLid, 0, -0.55], [a.shake + T.shake, 0, -0.57],
      [a.flight + T.flight * 0.85, 0, -0.16], [a.unfold, 0, -0.12], [a.up + T.up, 0, -0.07], [a.arrive, 0, -0.1], [a.arrive + T.arrive, 0, -0.1],
    ];
    this.gift = new Gift();
    const s = cfg.seat, g = this.gift.s;
    this.seatOrigin = V(s.x, 0, s.z);
    this.viewBody = { pos: V(s.x, s.eye, s.z), quat: yawQ(cfg.viewYaw) };
    this.giftPose = { pos: this.seatOrigin.clone().addScaledVector(dirOf(cfg.gift.yaw), cfg.gift.dist), quat: yawQ(cfg.gift.yaw) };
    this.holdPose = local(this.viewBody, V(...cfg.hold));
    const onStool = (p: Pose): Pose => { p.pos.y = SEATED.stool.top; return p; };
    this.boxRestPose = onStool(local(this.viewBody, V(...cfg.boxRest)));
    this.lidRestPose = onStool(local(this.viewBody, V(...cfg.lidRest.at), yawQ(cfg.lidRest.yaw)));
    // the ribbon falls in the frame of the held box: express the floor and a sideways direction there
    const out = V(1, 0, -0.6).normalize();
    this.ribbon = new SoftRibbon(bowKeys(g, { out, floorY: -this.holdPose.pos.y }, 1), ribbonMaterial(), 0.024, 140, BOW_ANCHORED);
    this.ribbon.floorY = -this.holdPose.pos.y;
    this.ribbon.linearFrom = 3;
    this.envelope = new Envelope();
    this.seated = new SeatedBody();
    this.seated.place(s.x, s.z, cfg.viewYaw);
    this.seated.root.visible = false;
    this.gift.root.add(this.ribbon.mesh, this.envelope.root, this.gift.glow);
    this.pinchLocal = pinchOffset(hands);
    this.grips = { floor: this.solveGripAt(a.grip, this.giftPose, cfg.grip.floor), hold: this.solveGripAt(a.toTail, this.holdPose, cfg.grip.hold) };
  }

  // ---------------------------------------------------------------------------- body and head

  /** The body frame (torso) at time t: seated position with its authored turn and lean. */
  body(t: number): Pose {
    const c = this.cfg, a = this.at, T = c.timing;
    if (t < a.sit) {
      // standing: the body follows the camera during the takeover
      const k = ease(t / T.takeover);
      return { pos: this.from.pos.clone().lerp(V(c.seat.x, this.from.pos.y, c.seat.z), k), quat: yawQ(lerp(this.from.yaw, 0, k)) };
    }
    let eye = t < a.raise ? lerp(this.from.pos.y, c.seat.eye, ease((t - a.sit) / T.sit)) : c.seat.eye;
    let [yaw, lf, ld] = keyed(this.bodyKeys, t);
    if (this.closeT !== null) {
      // after reading: settle a little deeper into the seat (once) and turn to the fireplace
      const cc = c.close, k = (this.closeT - cc.exit) / cc.settle;
      eye -= SEATED.settle * ease(k / 0.8);
      yaw = lerp(c.viewYaw, 0, ease5(k));
      lf = ld = 0;
    }
    return { pos: V(c.seat.x, eye - ld, c.seat.z).addScaledVector(dirOf(yaw), lf), quat: yawQ(yaw) };
  }

  /** Head (camera) yaw and pitch relative to the body at time t. */
  head(t: number): { yaw: number; pitch: number } {
    if (this.closeT !== null) return this.endingHead(this.closeT);
    if (t < this.at.sit) { const k = ease(t / this.cfg.timing.takeover); return { yaw: 0, pitch: lerp(this.from.pitch, -0.12, k) }; }
    const [yaw, pitch] = keyed(this.headKeys, t);
    return { yaw, pitch };
  }

  /** After reading: level out to the fire, then (unless reduced motion) long holds on the fireplace and the tree
   *  joined by slow head turns, forever, without restarting anything. A pure function of the close clock. */
  endingHead(ct: number): { yaw: number; pitch: number } {
    const cc = this.cfg.close, readPitch = this.headKeys[this.headKeys.length - 1][2];
    let yaw = 0, pitch = lerp(readPitch, cc.firePitch, ease5((ct - cc.exit * 0.5) / cc.settle));
    const start = cc.exit + cc.settle + cc.holdFire, period = 2 * cc.look + cc.holdTree + cc.holdFire;
    if (!this.reducedEnding && ct > start) {
      const u = (ct - start) % period;
      const w = u < cc.look ? ease5(u / cc.look) : u < cc.look + cc.holdTree ? 1 : 1 - ease5((u - cc.look - cc.holdTree) / cc.look);
      yaw = cc.treeYaw * w; pitch = lerp(cc.firePitch, cc.treePitch, w);
    }
    return { yaw, pitch };
  }

  /** Camera pose at time t (world). */
  camera(t: number): CameraState {
    const b = this.body(t), h = this.head(t), byaw = new THREE.Euler().setFromQuaternion(b.quat, 'YXZ').y;
    const fov = t < this.at.sit ? lerp(this.from.fov, this.cfg.seat.fov, ease(t / this.cfg.timing.takeover)) : this.cfg.seat.fov;
    return { pos: b.pos.clone(), yaw: byaw + h.yaw, pitch: h.pitch, fov };
  }

  /** Camera at an action time ignoring the close (fixed composition points for the envelope and letter). */
  private camAt(t: number): CameraState { const c = this.closeT; this.closeT = null; const cam = this.camera(t); this.closeT = c; return cam; }

  private camQ(cam: CameraState): THREE.Quaternion { return new THREE.Quaternion().setFromEuler(new THREE.Euler(cam.pitch, cam.yaw, 0, 'YXZ')); }

  // ---------------------------------------------------------------------------- the gift

  /** Shake strength (0..1) and phase at time t: slow and subtle, growing to a vigorous peak, then gone. The phase
   *  integrates the rising frequency, so the shake never jitters as it speeds up. */
  shakeAt(t: number): { amp: number; phase: number } {
    const a = this.at, T = this.cfg.timing.shake, { f0, f1 } = this.cfg.shake, s = t - a.shake;
    if (s <= 0) return { amp: 0, phase: 0 };
    if (s < T) return { amp: (s / T) ** 2, phase: 2 * Math.PI * (f0 * s + ((f1 - f0) * s * s) / (2 * T)) };
    const after = s - T;
    return { amp: Math.max(0, 1 - after / 0.3) ** 2, phase: 2 * Math.PI * (f0 * T + ((f1 - f0) * T) / 2 + f1 * after) };
  }

  /** The gift base's world pose at time t: on the floor, drawn in and lifted, held up, shaken, put down. */
  box(t: number): Pose {
    const a = this.at, T = this.cfg.timing, g = this.giftPose;
    if (t < a.draw) return g;
    const toSeat = dirOf(this.cfg.gift.yaw).negate();
    const pulled: Pose = { pos: g.pos.clone().addScaledVector(toSeat, 0.12), quat: g.quat };
    if (t < a.lift) return lerpPoseQ(g, pulled, ease((t - a.draw) / T.draw));
    const lifted: Pose = { pos: pulled.pos.clone().addScaledVector(toSeat, 0.08).setY(0.3), quat: g.quat.clone().slerp(this.holdPose.quat, 0.3) };
    if (t < a.settle) return lerpPoseQ(pulled, lifted, ease((t - a.lift) / T.lift));
    const lowerAt = a.hover, lowerDur = T.hover + T.flap + T.slip;
    if (t < a.settle + T.settle) {
      const k = ease((t - a.settle) / T.settle), p0 = lifted.pos, p3 = this.holdPose.pos;
      const pos = new THREE.CubicBezierCurve3(p0, p0.clone().add(V(0, 0.1, 0)), p3.clone().add(V(0, 0.03, 0)), p3).getPoint(k);
      return { pos, quat: lifted.quat.clone().slerp(this.holdPose.quat, k) };
    }
    if (t >= lowerAt) {
      // once the envelope is the focus, the box is lowered out of view and put down beside the seat
      const k = ease((t - lowerAt) / lowerDur), p0 = this.holdPose.pos, p3 = this.boxRestPose.pos;
      const pos = new THREE.CubicBezierCurve3(p0, p0.clone().add(V(0, -0.08, 0)), p3.clone().add(V(0, 0.12, 0)), p3).getPoint(k);
      return { pos, quat: this.holdPose.quat.clone().slerp(this.boxRestPose.quat, k) };
    }
    const p: Pose = { pos: this.holdPose.pos.clone(), quat: this.holdPose.quat.clone() };
    const { amp, phase } = this.shakeAt(t);
    if (amp > 0) {
      // rock about the box's centre with a small hop; the hands are attached to the box and move with it
      const { tilt, lift } = this.cfg.shake, c = V(0, this.gift.s.h / 2, 0);
      const rot = eulerQ(tilt * amp * Math.sin(phase), tilt * 0.35 * amp * Math.sin(1.3 * phase + 1), tilt * amp * Math.sin(0.9 * phase + 0.5));
      const pivot = c.clone().applyQuaternion(p.quat).add(p.pos);
      p.quat.multiply(rot);
      p.pos.copy(pivot).sub(c.clone().applyQuaternion(p.quat)).add(V(0, lift * amp * Math.abs(Math.sin(phase)), 0));
    }
    return p;
  }

  /** The lid's world pose: seated on the box, lifted by the right hand, put down on the footstool. */
  lid(t: number): Pose {
    const a = this.at, T = this.cfg.timing, s = this.gift.s;
    const seated = local(this.box(t), V(0, s.h - s.lidH, 0));
    if (t < a.lidLift) return seated;
    const lifted = { pos: seated.pos.clone().add(V(0, 0.09, 0)).addScaledVector(V(1, 0, 0).applyQuaternion(this.holdPose.quat), 0.02), quat: seated.quat.clone() };
    if (t < a.lidAway) return lerpPoseQ(seated, lifted, ease((t - a.lidLift) / T.lidLift));
    if (t >= a.lidAway + T.lidAway) return this.lidRestPose;
    const k = ease((t - a.lidAway) / T.lidAway), p = lerpPoseQ(lifted, this.lidRestPose, k);
    p.pos.y = lerp(lifted.pos.y, this.lidRestPose.pos.y, k) + Math.sin(Math.PI * k) * 0.04;
    return p;
  }

  /** Ribbon key parameter: 0 tied .. 3 slipping off (one continuous pull), then 3 .. 4 a gravity fall. */
  ribbonU(t: number): number {
    const a = this.at, T = this.cfg.timing;
    if (t < a.tug) return 0;
    if (t < a.drop) return 3 * ease((t - a.tug) / T.tug);
    return 3 + Math.min(1, ((t - a.drop) / RIBBON_FALL) ** 2);
  }

  /** How firmly the fingers hold the ribbon's end (0 free .. 1 pinned); let go at once at the end of the pull. */
  pinWeight(t: number): number {
    const a = this.at, T = this.cfg.timing;
    if (t < a.pinch) return 0;
    if (t < a.tug) return ease((t - a.pinch) / T.pinch);
    if (t < a.drop) return 1;
    return 1 - ease((t - a.drop) / 0.08);
  }

  // ---------------------------------------------------------------------------- envelope and letter

  /** Reading geometry for a sheet layout: the depth at which the paper's width matches the sheet's CSS width,
   *  metres per CSS pixel, and the sheet centre in camera space. */
  private readingGeom(cam: CameraState, L: SheetLayout): { D: number; wpp: number; cx: number; cy: number } {
    const tan = Math.tan((cam.fov * Math.PI) / 360);
    const D = (this.envelope.letter.w * L.vh) / (L.width * 2 * tan), wpp = (2 * D * tan) / L.vh;
    return { D, wpp, cx: (L.left + L.width / 2 - L.vw / 2) * wpp, cy: (L.vh / 2 - (L.top + L.height / 2)) * wpp };
  }

  /** The letter floating for reading: facing the eye, exactly under the HTML text (moves with it, rolls with it). */
  readingPose(cam: CameraState, L: SheetLayout = this.reading): Pose {
    const g = this.readingGeom(cam, L), q = this.camQ(cam);
    return { pos: cam.pos.clone().add(V(g.cx, g.cy, -g.D).applyQuaternion(q)), quat: q.clone().multiply(eulerQ(0, 0, -((L.roll ?? 0) * Math.PI) / 180)) };
  }

  /** The sheet's presentation offset while it arrives: in from above, down past the view, back up into place. */
  sheetOffset(t: number): SheetOffset {
    const a = this.at, T = this.cfg.timing, L = this.sheetBase;
    // one entry: the sheet waits just below the view (where the flying letter hands over to it, out of sight)
    // and slides up into the reading position once
    const below = L.vh - L.top + 12;
    if (t < a.arrive) return { x: 0, y: below, roll: 3 };
    const k = ease((t - a.arrive) / T.arrive);
    return { x: 0, y: lerp(below, 0, k), roll: lerp(3, 0, k) };
  }

  /** The diagonal exit to the left after closing (text and paper together), from the reading position. */
  exitOffset(ct: number): SheetOffset {
    const L = this.sheetBase, k = ease(ct / this.cfg.close.exit), roll = -7 * k;
    const spill = L.height * 0.5 * Math.sin((Math.abs(roll) * Math.PI) / 180);
    return { x: -(L.left + L.width + spill + 40) * k, y: -0.4 * L.vh * k, roll };
  }

  /** Whether the reading sheet (HTML text over plain paper) carries the letter at time t, rather than the 3D flight. */
  sheetMode(t: number): boolean { return this.closeT !== null || t >= this.at.sweep; }

  /** The envelope's world pose and flap, and the letter's pose, unfolding, flex, visibility and ink. */
  paper(t: number, cam: CameraState): { env: Pose; flap: number; letter: Pose; unfold: number; flex: number; wave: number; phase: number; letterVisible: boolean; inked: boolean } {
    const a = this.at, T = this.cfg.timing, s = this.gift.s;
    // resting in the box on the insert: lying flat, flap side up
    const inBox = (b: Pose): Pose => local(b, V(0, s.insert + ENV_T / 2 + 0.0006, 0.004), eulerQ(Math.PI / 2, 0, 0.12));
    const hoverCam = this.camAt(a.hover), hq = this.camQ(hoverCam);
    const front: Pose = { pos: hoverCam.pos.clone().add(V(...this.cfg.hover.at).applyQuaternion(hq)), quat: hq.clone().multiply(eulerQ(0, Math.PI, this.cfg.hover.roll)) };
    let env = inBox(this.box(t));
    const { amp, phase } = this.shakeAt(t);
    if (t < a.flight && amp > 0) env = { pos: env.pos.clone().add(V(0, Math.abs(Math.sin(phase * 1.1)) * 0.007 * amp, 0)), quat: env.quat };
    if (t >= a.flight && t < a.hover) {
      // jumps out at the peak, loops up and round with a flip, and comes to rest diagonally in front of the view
      const k = (t - a.flight) / T.flight, e = ease(k), p0 = inBox(this.box(a.flight));
      const fwd = dirOf(hoverCam.yaw), right = V(1, 0, 0).applyQuaternion(yawQ(hoverCam.yaw));
      const c1 = p0.pos.clone().add(V(0, 0.36, 0)).addScaledVector(fwd, 0.16).addScaledVector(right, -0.1);
      const c2 = front.pos.clone().add(V(0, 0.14, 0)).addScaledVector(fwd, 0.16).addScaledVector(right, 0.2);
      const pos = new THREE.CubicBezierCurve3(p0.pos, c1, c2, front.pos).getPoint(e);
      env = { pos, quat: p0.quat.clone().slerp(front.quat, e).multiply(eulerQ(Math.PI * 2 * ease(Math.min(1, k * 1.3)), Math.PI * 2 * e, 0)) };
    }
    if (t >= a.hover) env = front;
    // as the letter unfolds, the empty envelope drifts down out of view into the box beside the seat
    const back = this.closeT !== null ? 1 : ease((t - a.unfold - T.unfold * 0.3) / (T.unfold * 0.7 + T.up));
    if (back > 0) env = lerpPoseQ(front, inBox(this.box(t)), back);
    const flap = t < a.flap ? 0 : ease((t - a.flap) / T.flap) * (1 - 0.92 * back);
    if (this.sheetMode(t)) return { env, flap, letter: this.readingPose(cam), unfold: 1, flex: 0, wave: 0, phase: 0, letterVisible: this.rereadPaper || this.closeT === null || this.closeT < this.cfg.close.exit, inked: false };
    // the letter: folded in the envelope, slips out of its open top, unfolds in front of the view (inked: it
    // already carries the invitation's text) and flies up out of the view; the reading sheet takes over off-screen
    const panel = this.envelope.letter.panel;
    // inside the pocket's gap, it slides up through the opening until its folded stack is clear of the top edge
    const rest = -0.006, out = ENV.h / 2 - rest + panel / 2 + 0.005;
    // printed side towards the flap (the side the guest sees), so the text never reads mirrored
    const slipped = (k: number): Pose => local(front, V(0, rest + out * ease(Math.min(1, k * 1.25)), 0), eulerQ(0, Math.PI, 0));
    const ucam = this.camAt(a.unfold), uq = this.camQ(ucam);
    const unfolded: Pose = { pos: ucam.pos.clone().add(V(...this.cfg.unfoldAt).applyQuaternion(uq)), quat: uq.clone().multiply(eulerQ(0, 0, 0.12)) };
    let letter = local(env, V(0, rest, 0), eulerQ(0, Math.PI, 0)), unfold = 0, flex = 0, wave = 0, wph = 0;
    if (t >= a.slip) letter = slipped((t - a.slip) / T.slip);
    if (t >= a.unfold) {
      const k = (t - a.unfold) / T.unfold;
      letter = lerpPoseQ(slipped(1), unfolded, ease(k));
      letter.quat.multiply(eulerQ(Math.sin(Math.PI * k) * 0.2, 0, Math.sin(Math.PI * k) * 0.1));
      unfold = ease(k * 1.1); flex = Math.sin(Math.PI * clamp01(k)) * 1.2;
      wave = 0.1 * Math.sin(Math.PI * clamp01(k)); wph = k * Math.PI * 2.4;
    }
    if (t >= a.up) {
      // a brief magical flight: it lifts and swirls aside with travelling ripples, then glides down past the bottom
      // edge, ending exactly where the waiting reading sheet lies (out of sight), which then slides up once
      const kk = clamp01((t - a.up) / T.up), k = ease(kk), off = this.sheetOffset(a.sweep);
      const below = this.readingPose(this.camAt(a.sweep), { ...this.sheetBase, left: this.sheetBase.left + off.x, top: this.sheetBase.top + off.y, roll: off.roll });
      const up = V(0, 1, 0).applyQuaternion(uq), right = V(1, 0, 0).applyQuaternion(uq), back = V(0, 0, 1).applyQuaternion(uq);
      const c1 = unfolded.pos.clone().addScaledVector(up, 0.09).addScaledVector(right, 0.08).addScaledVector(back, -0.03);
      const c2 = below.pos.clone().addScaledVector(up, 0.12).addScaledVector(right, -0.1);
      letter = { pos: new THREE.CubicBezierCurve3(unfolded.pos, c1, c2, below.pos).getPoint(k),
        quat: unfolded.quat.clone().slerp(below.quat, k).multiply(eulerQ(Math.sin(Math.PI * k) * 0.28, Math.sin(2 * Math.PI * k) * 0.14, -Math.sin(Math.PI * k) * 0.2)) };
      unfold = 1; flex = Math.sin(Math.PI * kk) * 0.45;
      wave = 0.2 * Math.sin(Math.PI * kk); wph = kk * Math.PI * 4.5;
    }
    return { env, flap, letter, unfold, flex, wave, phase: wph, letterVisible: t >= a.slip, inked: true };
  }

  // ---------------------------------------------------------------------------- hands

  private solveGripAt(t: number, boxPose: Pose, grip: { height: number; fingerTilt: number }): { L: GripSolution; R: GripSolution } {
    const g = fromMat(mat(this.body(t)).invert().multiply(mat(boxPose)));
    const yawDeg = (new THREE.Euler().setFromQuaternion(g.quat, 'YXZ').y * 180) / Math.PI;
    const c = cloneConfig(INTERACTION_DEFAULT);
    // solved against the lid's outer size: the lid's skirt overhangs the walls, so a grip solved on the walls alone
    // pushed the upper fingers and thumb through the skirt (clearance pass, Step 6)
    const s = this.gift.s, ow = s.w + 2 * (s.wall * 0.5 + s.overhang), od = s.d + 2 * (s.wall * 0.5 + s.overhang);
    c.box = { size: [ow, s.h, od], position: [g.pos.x, g.pos.z], yaw: yawDeg };
    c.table = { y: g.pos.y, halfWidth: 4, front: 4, back: -4 };
    c.grip.left = { ...c.grip.left, ...grip }; c.grip.right = { ...c.grip.right, ...grip };
    const saved = this.hands.group.matrix.clone();
    this.hands.group.position.set(0, 0, 0); this.hands.group.quaternion.identity(); this.hands.group.updateMatrixWorld(true);
    const out = { L: solveGrip(this.hands, c, -1), R: solveGrip(this.hands, c, 1) };
    this.hands.group.matrix.copy(saved); this.hands.group.matrix.decompose(this.hands.group.position, this.hands.group.quaternion, this.hands.group.scale);
    return out;
  }

  /** The box's pose in the body frame at time t. */
  private boxLocal(t: number): Pose { return fromMat(mat(this.body(t)).invert().multiply(mat(this.box(t)))); }

  /** The left hand supporting the held box from below (body frame): palm up under its left half, thumb along the
   *  side. Attached to the box, so it moves with every shake. `standoff` lowers it away from the box. */
  private support(t: number, standoff: number, k = 1): ArmTarget {
    const b = this.boxLocal(t), m = mat(b), sp = this.cfg.support;
    const wrist = V(...sp.wrist).add(V(-standoff * 0.5, -standoff, standoff * 0.3)).applyMatrix4(m);
    return { wrist, fingers: V(...sp.fingers).normalize().applyQuaternion(b.quat), back: V(...sp.backDir).normalize().applyQuaternion(b.quat), pose: lerpPose(REST_POSE, SUPPORT, k), pole: BOX_POLE(-1) };
  }

  /** A hand on the box (body frame): the side grips while reaching and lifting, then the right side grip and the
   *  left support from below once it is held up. */
  private onBox(side: 'L' | 'R', t: number, standoff: number, close: number): ArmTarget {
    const a = this.at, T = this.cfg.timing, b = this.boxLocal(t), box = { pos: b.pos, quat: b.quat };
    const on = (s: GripSolution): ArmTarget => ({ ...attachedTarget(s, box, standoff, lerpPose(s.open, s.contact, close)), pole: BOX_POLE(side === 'L' ? -1 : 1) });
    const k = t < a.lift ? 0 : ease((t - a.lift) / (T.lift + T.settle * 0.8));
    const floor = on(this.grips.floor[side]);
    const held = side === 'R' ? on(this.grips.hold.R) : this.support(t, standoff, close);
    if (k <= 0) return floor;
    if (k >= 1) return held;
    const mid = blend(floor, held, k);
    return this.arc(mid, t, side === 'L' ? 'support' : 'hold', k);
  }

  /** Bow a moving hand out around the gift (authored clearance arc, peak at mid-move, in the box frame). */
  private arc(target: ArmTarget, t: number, name: 'support' | 'hold' | 'toTail' | 'toLid' | 'regrip', k: number): ArmTarget {
    const c = this.cfg.arcs[name], amt = Math.sin(Math.PI * clamp01(k)) * c.peak;
    if (amt <= 0) return target;
    return { ...target, wrist: target.wrist.clone().add(V(...c.dir).normalize().applyQuaternion(this.boxLocal(t).quat).multiplyScalar(amt)) };
  }

  /** The right hand pinching at a world point (body frame): fingers up and a little forward, thumb and index
   *  towards the guest, the wrist near neutral. Two passes, since the wrist depends on the orientation. */
  private pinchAt(t: number, pointW: THREE.Vector3, pose: HandPose): ArmTarget {
    const inv = mat(this.body(t)).invert();
    const at = pointW.clone().applyMatrix4(inv), sh = this.hands.shoulder(1), arm = this.hands.right.skeleton;
    let fingers = V(...this.cfg.pinch.fingers).normalize();
    let target: ArmTarget = { wrist: at.clone(), fingers, back: V(1, 0, 0.3), pose };
    for (let pass = 0; pass < 3; pass++) {
      const back = V(...this.cfg.pinch.back).projectOnPlane(fingers).normalize();
      const x = new THREE.Vector3().crossVectors(fingers, back);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, fingers, back));
      target = { wrist: at.clone().sub(this.pinchLocal.clone().applyQuaternion(q)), fingers, back, pose, pole: PINCH_POLE };
      arm.solve(target, sh, PINCH_POLE);
      arm.root.updateMatrixWorld(true);
      const elbow = this.hands.right.group.worldToLocal(arm.bones.fore.getWorldPosition(V(0, 0, 0)));
      const wristNow = this.hands.right.group.worldToLocal(arm.bones.hand.getWorldPosition(V(0, 0, 0)));
      fingers = wristNow.sub(elbow).normalize().add(V(0, 0.05, -0.3)).normalize();
    }
    return target;
  }

  /** The right hand gripping the lid's right edge (body frame): palm against the outer skirt, fingers along it
   *  towards the far side, thumb over the top. `standoff` moves the hand clear of the skirt. */
  private onLid(t: number, standoff: number, pose: HandPose): ArmTarget {
    const s = this.gift.s, lw = s.w + 2 * (s.wall * 0.5 + s.overhang), ld = s.d + 2 * (s.wall * 0.5 + s.overhang);
    const m = mat(this.body(t)).invert().multiply(mat(this.lid(t)));
    const q = new THREE.Quaternion(); m.decompose(V(0, 0, 0), q, V(1, 1, 1));
    const g = this.cfg.lidGrip;
    const wrist = V(lw / 2 + g.out + standoff, s.lidH * 0.5 + g.up + standoff * 0.5, ld / 2 + g.back).applyMatrix4(m);
    return { wrist, fingers: V(...g.fingers).normalize().applyQuaternion(q), back: V(...g.backDir).normalize().applyQuaternion(q), pose, pole: LID_POLE };
  }

  /** The ribbon's pulled end in the box frame for key parameter u (the authored path the fingers follow). */
  private ribbonEnd(u: number): THREE.Vector3 { return this.ribbon.endAt(u); }

  /** Both hand targets (body frame) at time t, with the floor guard: while the hands come down to the gift on the
   *  floor, no wrist goes lower than the floor plus a hand's clearance (they used to dip through the boards). */
  handsAt(t: number): { L: ArmTarget; R: ArmTarget } {
    const h = this.handsRaw(t), a = this.at, T = this.cfg.timing;
    if (t < a.lean || t >= a.grip) return h;
    // full clearance on the way down, released over the end of the approach so the grip itself is unchanged
    const min = this.cfg.floorClear * (1 - smooth01((t - a.lean - T.lean * 0.7) / (T.lean * 0.3)));
    const m = mat(this.body(t)), inv = m.clone().invert();
    const guard = (x: ArmTarget): ArmTarget => { const w = x.wrist.clone().applyMatrix4(m); if (w.y >= min) return x; w.y = min; return { ...x, wrist: w.applyMatrix4(inv) }; };
    return { L: guard(h.L), R: guard(h.R) };
  }

  private handsRaw(t: number): { L: ArmTarget; R: ArmTarget } {
    const a = this.at, T = this.cfg.timing;
    const HIDE_L = mirror(HIDE_R);
    const lowerAt = a.hover, lowerDur = T.hover + T.flap + T.slip;
    // the hands rest out of view once the box is down: through the letter, the reading and the ending
    if (this.closeT !== null || t >= lowerAt + lowerDur) return { L: HIDE_L, R: HIDE_R };
    if (t < a.raise) return { L: HIDE_L, R: HIDE_R };
    const sway = (k: number): number => Math.sin(t * 1.15 + k * 1.7) * 0.004 + Math.sin(t * 0.55 + k) * 0.003;
    const WR = WARM_RT(sway), WL = WARM_LT(sway);
    // forearms rise from below the view and extend forward towards the fire
    if (t < a.warm) { const k = ease((t - a.raise) / T.raise); return { L: blend(HIDE_L, WL, k), R: blend(HIDE_R, WR, k) }; }
    if (t < a.withdraw) {
      // a comfortable hold with restrained breathing in the fingers; the hands stay put while the head turns left
      const br = (x: HandPose, k: number): HandPose => lerpPose(x, lerpPose(x, REST_POSE, 0.3), 0.5 + 0.5 * Math.sin(t * 1.3 + k));
      return { L: { ...WL, pose: br(WL.pose, 1) }, R: { ...WR, pose: br(WR.pose, 0) } };
    }
    // withdraw the hands below the view, then bring them to the gift as the guest leans down to it
    if (t < a.lean) { const k = ease((t - a.withdraw) / T.withdraw); return { L: blend(WL, HIDE_L, k), R: blend(WR, HIDE_R, k) }; }
    const ready = (side: 'L' | 'R'): ArmTarget => this.onBox(side, t, 0.12, 0);
    if (t < a.grip) { const k = ease((t - a.lean - T.lean * 0.3) / (T.lean * 0.7)); return { L: blend(HIDE_L, ready('L'), k), R: blend(HIDE_R, ready('R'), k) }; }
    // contact first, then the fingers close, then the box moves (it is drawn in only after the grip)
    if (t < a.draw) { const k = ease((t - a.grip) / T.grip); const so = 0.12 * (1 - Math.min(1, k * 1.5)), cl = Math.max(0, k * 1.6 - 0.6); return { L: this.onBox('L', t, so, cl), R: this.onBox('R', t, so, cl) }; }
    if (t >= lowerAt) {
      // the right hand lets go as the box is lowered; the left carries it down onto the bench beside the hip and
      // slides out from under it
      const k = (t - lowerAt) / lowerDur;
      const R = blend(this.onBox('R', t, 0.04 * ease(k / 0.25), 1 - ease(k / 0.25)), HIDE_R, ease((k - 0.15) / 0.45));
      const L = blend(this.onBox('L', t, 0, 1), HIDE_L, ease((k - 0.82) / 0.18));
      return { L, R };
    }
    const L = this.onBox('L', t, 0, 1);
    if (t < a.toTail) return { L, R: this.onBox('R', t, 0, 1) };
    // the right hand works the ribbon, then the lid, then takes the box again; the left keeps supporting it
    const boxM = mat(this.box(t));
    const tailW = (u: number): THREE.Vector3 => this.ribbonEnd(u).add(V(...this.cfg.pinch.out)).applyMatrix4(boxM);
    // the hand steps out from the side grip before its fingers open, so they never sweep through the lid's skirt
    if (t < a.pinch) { const k = ease((t - a.toTail) / T.toTail); return { L, R: this.arc(blend(this.onBox('R', t, 0.05 * Math.min(1, k * 4), 1 - clamp01((k - 0.2) / 0.5)), this.pinchAt(t, tailW(0).add(V(0, 0.025, 0.01)), PINCH_OPEN), ease(clamp01((k - 0.15) / 0.85))), t, 'toTail', k) }; }
    if (t < a.tug) { const k = ease((t - a.pinch) / T.pinch); return { L, R: this.pinchAt(t, tailW(0).add(V(0, 0.025 * (1 - k), 0.01 * (1 - k))), lerpPose(PINCH_OPEN, PINCH, k)) }; }
    if (t < a.drop) return { L, R: this.pinchAt(t, tailW(this.ribbonU(t)), PINCH) };
    // let go: the fingers open and the hand follows through a little as the ribbon falls away
    const released = (tt: number): ArmTarget => { const k = clamp01((tt - a.drop) / T.drop); return this.pinchAt(tt, tailW(3).add(V(0.012, 0.03, 0.01).multiplyScalar(ease(k))), lerpPose(PINCH, PINCH_OPEN, ease(k / 0.3))); };
    if (t < a.toLid) return { L, R: released(t) };
    if (t < a.lidGrip) { const k = ease((t - a.toLid) / T.toLid); return { L, R: this.arc(blend(released(a.toLid), this.onLid(t, 0.06, LID_OPEN), k), t, 'toLid', k) }; }
    if (t < a.lidLift) { const k = ease((t - a.lidGrip) / T.lidGrip); return { L, R: this.onLid(t, 0.06 * (1 - Math.min(1, k * 1.5)), lerpPose(LID_OPEN, LID_HOLD, Math.max(0, k * 1.5 - 0.5))) }; }
    if (t < a.regrip) return { L, R: this.onLid(t, 0, LID_HOLD) };
    if (t < a.shake) {
      const k = (t - a.regrip) / T.regrip;
      const off = this.onLid(t, 0.05 * ease(k / 0.4), lerpPose(LID_HOLD, LID_OPEN, ease(k / 0.3)));
      const back = this.onBox('R', t, 0.05 * (1 - ease((k - 0.55) / 0.3)), ease((k - 0.75) / 0.25));
      const kb = ease((k - 0.4) / 0.45);
      return { L, R: k < 0.4 ? off : this.arc(blend(off, back, kb), t, 'regrip', kb) };
    }
    // both hands hold the box through the shaking (attached, so they move with it)
    return { L, R: this.onBox('R', t, 0, 1) };
  }

  // ---------------------------------------------------------------------------- applying a time

  /** Before the action: the gift waits on the floor, closed and glowing; the hands and the seat are hidden. */
  idle(time: number): void {
    this.closeT = null; this.reducedEnding = false;
    const g = this.giftPose;
    this.gift.base.position.copy(g.pos); this.gift.base.quaternion.copy(g.quat);
    this.gift.placeLid();
    this.ribbon.mesh.position.copy(g.pos); this.ribbon.mesh.quaternion.copy(g.quat);
    this.ribbon.update(0);
    this.gift.glow.position.set(g.pos.x, 0.0015, g.pos.z);
    this.gift.setGlow(1, time);
    this.gift.setInnerGlow(0);
    this.seated.root.visible = false;
    const env = local(g, V(0, this.gift.s.insert + 0.0025, 0.004), eulerQ(Math.PI / 2, 0, 0.12));
    this.envelope.root.position.copy(env.pos); this.envelope.root.quaternion.copy(env.quat);
    this.envelope.setFlap(0);
    const L = this.envelope.letter; L.root.position.set(0, -0.006, 0); L.root.quaternion.identity(); L.setUnfold(0, 0, 0, 0); L.setInked(true); L.root.visible = true;
    // hands back to their (hidden) starting pose, so a replay leaves no pose from the previous run
    this.from = initialFrom();
    const body = this.body(0);
    this.hands.group.position.copy(body.pos); this.hands.group.quaternion.copy(body.quat); this.hands.group.updateMatrixWorld(true);
    const h = this.handsAt(0);
    this.hands.apply({ L: h.L, R: h.R });
  }

  start(from: CameraState): void { this.from = { pos: from.pos.clone(), yaw: wrapAngle(from.yaw), pitch: from.pitch, fov: from.fov }; this.closeT = null; }

  /** Place everything for time t (and the close and ending when closed). Returns the camera state. */
  apply(t: number, camera: THREE.PerspectiveCamera, time: number): CameraState {
    const tt = Math.min(t, this.duration), a = this.at, T = this.cfg.timing;
    this.seated.root.visible = tt >= a.sit;
    const body = this.body(tt);
    this.hands.group.position.copy(body.pos);
    this.hands.group.quaternion.copy(body.quat);
    this.hands.group.updateMatrixWorld(true);
    const h = this.handsAt(tt);
    const frame: SceneFrame = { L: h.L, R: h.R, box: NO_BOX };
    this.hands.apply(frame);
    const bw = this.box(tt);
    this.gift.base.position.copy(bw.pos); this.gift.base.quaternion.copy(bw.quat);
    const ll = fromMat(mat(bw).invert().multiply(mat(this.lid(tt))));
    this.gift.lid.position.copy(ll.pos); this.gift.lid.quaternion.copy(ll.quat);
    // the ribbon rides the box until it is let go; then it falls in the (still) frame of the held box
    const rb = tt < a.drop ? bw : this.holdPose;
    this.ribbon.mesh.position.copy(rb.pos); this.ribbon.mesh.quaternion.copy(rb.quat);
    const w = this.pinWeight(tt);
    if (w > 0) {
      this.ribbon.mesh.updateMatrixWorld(true);
      const pinW = this.pinchLocal.clone().applyMatrix4(this.hands.right.skeleton.bones.hand.matrixWorld);
      this.ribbon.update(this.ribbonU(tt), this.ribbon.mesh.worldToLocal(pinW), 0.15, w);
    } else this.ribbon.update(this.ribbonU(tt));
    this.gift.glow.position.set(this.giftPose.pos.x, 0.0015, this.giftPose.pos.z);
    this.gift.setGlow(1 - ease((tt - a.grip) / T.grip), time);
    const stir = clamp01((tt - a.shake) / T.shake) * (1 - ease((tt - a.flight) / T.flight));
    this.gift.setInnerGlow(stir * (0.75 + 0.25 * Math.sin(time * 5)));
    const cam = this.camera(tt);
    camera.position.copy(cam.pos);
    camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
    if (camera.fov !== cam.fov) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(true);
    const p = this.paper(tt, cam);
    this.envelope.root.position.copy(p.env.pos); this.envelope.root.quaternion.copy(p.env.quat);
    this.envelope.setFlap(p.flap);
    const L = this.envelope.letter;
    // the letter flies free of the envelope once it slips out: place it in the envelope's frame from the world pose
    mat(p.env).invert().multiply(mat(p.letter)).decompose(L.root.position, L.root.quaternion, L.root.scale);
    L.setUnfold(p.unfold, p.flex, p.wave, p.phase);
    L.setInked(p.inked);
    L.root.visible = p.letterVisible;
    return cam;
  }

  /** Stage name at time t. */
  stageAt(t: number): StageName {
    let s: StageName = 'takeover';
    for (const n of STAGES) if (t >= this.at[n]) s = n;
    return s;
  }
}
