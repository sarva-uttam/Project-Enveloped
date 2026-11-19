// Christmas main action (step 4): the explicit sequence controller. One function, sample(t), places the
// camera (head), the body and arm frame, both hands, the gift, its lid and ribbon, the envelope and letter for
// any time t, so playback, scrubbing, jumping between stages, pausing and resizing all stay synchronised.
//
// Frames: the BODY frame (the hands' group: seated torso position, torso yaw and lean) is separate from the
// HEAD (camera yaw and pitch relative to the body), so turning the head to the gift does not swing the arms.
// Reusable parts come from src/components/hands (rig, grip solve, attachment, poses); everything specific to
// this Christmas scene is in ActionConfig (positions, timings, styling) and the props (gift, ribbon, envelope).
import * as THREE from 'three';
import {
  ArmSkeleton, Hands, INTERACTION_DEFAULT, SHAPES, attachedTarget, cloneConfig, lerpFrame, lerpPose, shape, solveGrip,
  type ArmTarget, type GripSolution, type HandPose, type SceneFrame,
} from '../../components/hands';
import { Gift } from './gift';
import { BOW_ANCHORED, SoftRibbon, bowKeys, ribbonMaterial } from './ribbon';
import { Envelope } from './envelope';

// ------------------------------------------------------------------------------------------ configuration

export interface ActionConfig {
  /** Seat at point 2 (floor x, z), seated eye height, action field of view. */
  seat: { x: number; z: number; eye: number; fov: number };
  /** Gift on the floor: distance from the seat along the reaching direction, and that direction (torso yaw). */
  gift: { reachYaw: number; dist: number };
  /** Side grip on the gift: palm height on the side face (0..1) and finger lean from vertical (degrees). */
  grip: { height: number; fingerTilt: number };
  /** Torso yaw while working on the box in front, and where it is set down (distance ahead). */
  work: { yaw: number; dist: number };
  /** Lean forward / down (m) when reaching for the gift and while working. */
  lean: { reach: [number, number]; work: [number, number] };
  /** Stage durations (seconds). */
  timing: Record<StageName, number>;
  close: { fade: number; rest: number; turn: number; settle: number; dim: number };
}

export const STAGES = [
  'takeover', 'sit', 'rise', 'warm', 'notice', 'look', 'withdraw', 'turn', 'reach', 'grip', 'lift', 'place',
  'toTail', 'pinch', 'pull', 'clear', 'back', 'toLid', 'lidGrip', 'lidLift', 'lidPlace', 'lidBack',
  'peer', 'tremble', 'flight', 'flap', 'slip', 'unfold', 'toScreen', 'handoff',
] as const;
export type StageName = typeof STAGES[number];

export const CHRISTMAS_ACTION: ActionConfig = {
  seat: { x: 0, z: -4.0, eye: 0.9, fov: 74 },
  gift: { reachYaw: 1.22, dist: 0.42 },
  grip: { height: 0.5, fingerTilt: 100 },
  work: { yaw: 0.36, dist: 0.36 },
  lean: { reach: [0.14, 0.14], work: [0.13, 0.1] },
  timing: {
    takeover: 1.8, sit: 1.4, rise: 1.3, warm: 2.4, notice: 1.6, look: 0.8, withdraw: 0.8, turn: 1.0, reach: 1.0, grip: 0.6, lift: 1.1, place: 1.3,
    toTail: 0.8, pinch: 0.35, pull: 2.6, clear: 1.0, back: 0.5, toLid: 0.6, lidGrip: 0.3, lidLift: 0.6, lidPlace: 1.0, lidBack: 0.5,
    peer: 0.6, tremble: 1.1, flight: 2.4, flap: 0.7, slip: 0.7, unfold: 1.2, toScreen: 0.9, handoff: 0.5,
  },
  close: { fade: 0.5, rest: 1.0, turn: 1.6, settle: 0.5, dim: 1.2 },
};

// ------------------------------------------------------------------------------------------ helpers

const ease = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const easeOut = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return 1 - (1 - t) ** 3; };
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const yawQ = (y: number): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(UP, y);
const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

interface Pose { pos: THREE.Vector3; quat: THREE.Quaternion }
const mat = (p: Pose): THREE.Matrix4 => new THREE.Matrix4().compose(p.pos, p.quat, V(1, 1, 1));
const fromMat = (m: THREE.Matrix4): Pose => { const pos = V(0, 0, 0), quat = new THREE.Quaternion(), s = V(1, 1, 1); m.decompose(pos, quat, s); return { pos, quat }; };
const lerpPoseQ = (a: Pose, b: Pose, k: number): Pose => ({ pos: a.pos.clone().lerp(b.pos, k), quat: a.quat.clone().slerp(b.quat, k) });

/** A hand target in the body frame. */
const tgt = (w: [number, number, number], f: [number, number, number], b: [number, number, number], pose: HandPose): ArmTarget => ({ wrist: V(...w), fingers: V(...f).normalize(), back: V(...b).normalize(), pose });
const mirror = (t: ArmTarget): ArmTarget => ({ wrist: V(-t.wrist.x, t.wrist.y, t.wrist.z), fingers: V(-t.fingers.x, t.fingers.y, t.fingers.z), back: V(-t.back.x, t.back.y, t.back.z), pose: t.pose });

/** Restrained, relaxed open hands for warming (slightly curved fingers; the left a little different). */
const WARM_R = shape({ curl: [0.16, 0.2, 0.24, 0.3], spread: 0.25, thumbOpp: 0.15, thumbCurl: 0.15, thumbOpen: 0.4 });
const WARM_L = shape({ curl: [0.2, 0.22, 0.27, 0.33], spread: 0.35, thumbOpp: 0.1, thumbCurl: 0.2, thumbOpen: 0.45 });
const PINCH = shape({ curl: [0.42, 0.62, 0.7, 0.76], claw: 0.2, spread: -0.2, thumbOpp: 0.75, thumbCurl: 0.35, thumbOpen: 0.45 });
const PINCH_OPEN = shape({ curl: [0.22, 0.45, 0.55, 0.62], spread: -0.1, thumbOpp: 0.5, thumbCurl: 0.15, thumbOpen: 0.7 });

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

/** Camera state the action assumes before any takeover (restored on reset, so replay matches page load). */
const initialFrom = (): CameraState => ({ pos: V(0, 1.6, -3.5), yaw: 0, pitch: 0, fov: 84 });

export class MainAction {
  readonly gift: Gift;
  readonly ribbon: SoftRibbon;
  readonly envelope: Envelope;
  /** Stage start times (s) and the total length to the reading handoff. */
  readonly at: Record<StageName, number> = {} as Record<StageName, number>;
  readonly duration: number;
  /** Where the camera was when the action took over. */
  private from: CameraState = initialFrom();
  private grip!: { L: GripSolution; R: GripSolution };
  private readonly pinchLocal: THREE.Vector3;
  readonly giftPose: Pose;
  readonly workPose: Pose;
  /** Close sequence progress (seconds since the guest closed the invitation; null until then). */
  closeT: number | null = null;
  readonly closeDuration: number;

  constructor(readonly hands: Hands, readonly cfg: ActionConfig = CHRISTMAS_ACTION) {
    let acc = 0;
    for (const s of STAGES) { this.at[s] = acc; acc += cfg.timing[s]; }
    this.duration = acc;
    this.closeDuration = cfg.close.fade + cfg.close.rest + cfg.close.turn + cfg.close.settle;
    this.gift = new Gift();
    this.ribbon = new SoftRibbon(bowKeys(this.gift.s, 1), ribbonMaterial(), 0.022, 120, BOW_ANCHORED);
    this.envelope = new Envelope();
    this.gift.root.add(this.ribbon.mesh, this.envelope.root, this.gift.glow);
    this.pinchLocal = pinchOffset(hands);
    const s = cfg.seat, dir = (y: number): THREE.Vector3 => V(-Math.sin(y), 0, -Math.cos(y));
    // the gift waits on the floor along the reaching direction, its front (+z) facing the guest
    this.giftPose = { pos: V(s.x, 0, s.z).addScaledVector(dir(cfg.gift.reachYaw), cfg.gift.dist), quat: yawQ(cfg.gift.reachYaw) };
    this.workPose = { pos: V(s.x, 0, s.z).addScaledVector(dir(cfg.work.yaw), cfg.work.dist), quat: yawQ(cfg.work.yaw) };
    this.solveGrips();
  }

  // ---------------------------------------------------------------------------- body and head

  /** The body frame (torso) at time t: seated position with lean, torso yaw. */
  body(t: number): Pose {
    const c = this.cfg, a = this.at, T = c.timing;
    let yaw = 0, lf = 0, ld = 0, eye = c.seat.eye;
    const reachYaw = c.gift.reachYaw, workYaw = c.work.yaw;
    if (t < a.sit) {
      // standing: the body follows the camera during the takeover
      const k = ease(t / T.takeover);
      return { pos: this.from.pos.clone().lerp(V(c.seat.x, this.from.pos.y, c.seat.z), k), quat: yawQ(lerp(this.from.yaw, 0, k)) };
    }
    if (t < a.rise) eye = lerp(this.from.pos.y, c.seat.eye, ease((t - a.sit) / T.sit));
    const kTurn = ease((t - a.turn) / T.turn), kPlace = ease((t - a.lift) / (T.lift + T.place));
    yaw = lerp(0, reachYaw, kTurn);
    lf = lerp(0, c.lean.reach[0], kTurn); ld = lerp(0, c.lean.reach[1], kTurn);
    if (t >= a.lift) { yaw = lerp(reachYaw, workYaw, kPlace); lf = lerp(c.lean.reach[0], c.lean.work[0], kPlace); ld = lerp(c.lean.reach[1], c.lean.work[1], kPlace); }
    if (this.closeT !== null) {
      const ct = this.closeT, cc = c.close, k = ease((ct - cc.fade - cc.rest * 0.4) / cc.turn);
      yaw = lerp(workYaw, 0, k); lf = lerp(c.lean.work[0], 0, k); ld = lerp(c.lean.work[1], 0, k);
    }
    const d = V(-Math.sin(yaw), 0, -Math.cos(yaw));
    return { pos: V(c.seat.x, eye - ld, c.seat.z).addScaledVector(d, lf), quat: yawQ(yaw) };
  }

  /** Head (camera) yaw and pitch relative to the body at time t. */
  head(t: number): { yaw: number; pitch: number } {
    const a = this.at, T = this.cfg.timing;
    if (t < a.sit) { const k = ease(t / T.takeover); return { yaw: 0, pitch: lerp(this.from.pitch, -0.12, k) }; }
    const key: [number, number, number][] = [
      // [time, yaw, pitch] relative to the body
      [a.sit, 0, -0.12], [a.rise, 0, -0.22], [a.warm + T.warm * 0.6, 0.06, -0.2], [a.notice, 0, -0.2],
      [a.look, 1.18, -0.95], [a.withdraw, 1.18, -0.95], [a.turn + T.turn, 0.05, -1.0], [a.grip, 0.02, -1.05], [a.lift, 0.02, -1.0],
      [a.place + T.place, 0, -0.95], [a.pull, 0.02, -0.85], [a.clear + T.clear, -0.22, -0.9], [a.toLid, 0.04, -0.95], [a.lidPlace + T.lidPlace * 0.5, 0.16, -0.95],
      [a.peer + T.peer, 0, -1.1], [a.tremble + T.tremble, 0, -1.05], [a.flight + T.flight, 0, -0.32], [a.handoff + T.handoff, 0, -0.3],
    ];
    if (this.closeT !== null) {
      const cc = this.cfg.close, k = ease((this.closeT - cc.fade - cc.rest * 0.4) / cc.turn);
      return { yaw: lerp(0, 0, k), pitch: lerp(-0.3, -0.16, k) };
    }
    let i = 0;
    while (i < key.length - 2 && t > key[i + 1][0]) i++;
    const [t0, y0, p0] = key[i], [t1, y1, p1] = key[i + 1], k = ease((t - t0) / Math.max(1e-6, t1 - t0));
    return { yaw: lerp(y0, y1, k), pitch: lerp(p0, p1, k) };
  }

  /** Camera pose at time t (world). */
  camera(t: number): CameraState {
    const b = this.body(t), h = this.head(t), byaw = new THREE.Euler().setFromQuaternion(b.quat, 'YXZ').y;
    const fov = t < a(this, 'sit') ? lerp(this.from.fov, this.cfg.seat.fov, ease(t / this.cfg.timing.takeover)) : this.cfg.seat.fov;
    return { pos: b.pos.clone(), yaw: byaw + h.yaw, pitch: h.pitch, fov };
  }

  // ---------------------------------------------------------------------------- objects

  /** The gift base's world pose at time t (on the floor, lifted and carried, set down in front, rocking). */
  box(t: number): Pose {
    const a = this.at, T = this.cfg.timing;
    if (t < a.lift) return this.giftPose;
    if (t < a.place + T.place) {
      const k = ease((t - a.lift) / (T.lift + T.place));
      const p = lerpPoseQ(this.giftPose, this.workPose, k);
      p.pos.y = Math.sin(Math.PI * Math.min(1, (t - a.lift) / (T.lift + T.place * 0.9))) * 0.07;
      return p;
    }
    const p: Pose = { pos: this.workPose.pos.clone(), quat: this.workPose.quat.clone() };
    // the envelope's tremble rocks the box a little on the floor
    const tr = (t - a.tremble) / T.tremble;
    if (tr > 0 && tr < 1.2) {
      const amp = Math.sin(Math.PI * Math.min(1, tr)) * 0.025;
      p.quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(amp * Math.sin(t * 31), 0, amp * Math.sin(t * 23 + 1))));
      p.pos.y += Math.abs(amp * Math.sin(t * 27)) * 0.06;
    }
    return p;
  }

  /** The lid's world pose (seated on the box, lifted by the right hand, resting on the floor to the right). */
  lid(t: number): Pose {
    const a = this.at, T = this.cfg.timing, b = this.box(t), s = this.gift.s;
    const seated = fromMat(mat(b).multiply(new THREE.Matrix4().makeTranslation(0, s.h - s.lidH, 0)));
    const wp = this.workPose;
    // resting on the floor to the right, towards the guest (clear of where the ribbon settles)
    const rest: Pose = fromMat(mat(wp).multiply(new THREE.Matrix4().compose(V(s.w / 2 + 0.15, 0, 0.22), yawQ(-0.25), V(1, 1, 1))));
    if (t < a.lidLift) return seated;
    if (t < a.lidPlace) { const k = ease((t - a.lidLift) / T.lidLift); const p = lerpPoseQ(seated, seated, 0); p.pos.y += 0.11 * k; p.pos.add(V(0, 0, 0)); return p; }
    const lifted = { pos: seated.pos.clone().add(V(0, 0.11, 0)), quat: seated.quat.clone() };
    const k = ease((t - a.lidPlace) / T.lidPlace);
    const p = lerpPoseQ(lifted, rest, k);
    p.pos.y = lerp(lifted.pos.y, rest.pos.y, k) + Math.sin(Math.PI * k) * 0.05;
    return t >= a.lidPlace + T.lidPlace ? rest : p;
  }

  /** Ribbon key parameter (0 tied .. 5 settled). */
  ribbonU(t: number): number {
    const a = this.at, T = this.cfg.timing;
    if (t < a.pull) return 0;
    if (t < a.clear) return 3 * ease((t - a.pull) / T.pull);
    if (t < a.back) return 3 + 2 * ease((t - a.clear) / T.clear);
    return 5;
  }

  /** The envelope's world pose, flap opening and the letter's pose and unfolding. */
  paper(t: number, cam: CameraState): { env: Pose; flap: number; letter: Pose; unfold: number; letterVisible: boolean; letterOpacity: number } {
    const a = this.at, T = this.cfg.timing, b = this.box(t), s = this.gift.s;
    // resting in the box: lying flat, front up
    const inBox: Pose = fromMat(mat(b).multiply(new THREE.Matrix4().compose(V(0, s.wall + 0.004, 0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.12)), V(1, 1, 1))));
    const camQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(cam.pitch, cam.yaw, 0, 'YXZ'));
    const front: Pose = { pos: cam.pos.clone().add(V(0, -0.035, -0.38).applyQuaternion(camQ)), quat: camQ.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0))) };
    let env = inBox;
    const tr = (t - a.tremble) / T.tremble;
    if (tr > 0 && t < a.flight) {
      const amp = Math.min(1, tr) * 0.07;
      env = { pos: inBox.pos.clone().add(V(0, Math.abs(Math.sin(t * 40)) * 0.004 * Math.min(1, tr * 2), 0)), quat: inBox.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(amp * Math.sin(t * 37), amp * 0.6 * Math.sin(t * 29), amp * Math.sin(t * 43)))) };
    }
    if (t >= a.flight && t < a.flap) {
      // a short graceful flight: up out of the box, out towards the fire, round and back to the front of the view
      const k = (t - a.flight) / T.flight, e = ease(k);
      const p0 = inBox.pos, p3 = front.pos;
      const c1 = p0.clone().add(V(0, 0.42, 0)).add(V(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)).multiplyScalar(0.3));
      const c2 = p3.clone().add(V(0.18, 0.2, 0)).add(V(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)).multiplyScalar(0.25));
      const pos = new THREE.CubicBezierCurve3(p0, c1, c2, p3).getPoint(e);
      const flip = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 2 * easeOut(k), Math.PI * 2 * ease(k), 0));
      env = { pos, quat: inBox.quat.clone().slerp(front.quat, e).multiply(flip) };
    }
    if (t >= a.flap) env = front;
    // after the letter leaves, the envelope drifts back down into the box (settled by the reading handoff)
    const back = (t - a.toScreen) / (T.toScreen + T.handoff);
    if (back > 0) env = lerpPoseQ(front, inBox, ease(back));
    const flap = t < a.flap ? 0 : ease((t - a.flap) / T.flap);
    // the letter: inside the envelope, slips up out of it, falls a little, then rises, unfolds and flies to the screen
    const inEnv: Pose = fromMat(mat(env).multiply(new THREE.Matrix4().makeTranslation(0, -0.006, 0.0005)));
    let letter = inEnv, unfold = 0, visible = t >= a.flap - 0.01, opacity = 1;
    if (t >= a.slip) {
      const k = (t - a.slip) / T.slip;
      const out = fromMat(mat(front).multiply(new THREE.Matrix4().makeTranslation(0, 0.1 * ease(Math.min(1, k * 1.6)), 0.003)));
      out.pos.y -= 0.035 * ease(Math.max(0, k * 1.6 - 0.6));            // released, it falls a little
      letter = out;
    }
    if (t >= a.unfold) {
      const k = ease((t - a.unfold) / T.unfold);
      const lifted: Pose = { pos: cam.pos.clone().add(V(0, 0.01, -0.33).applyQuaternion(camQ)), quat: camQ.clone() };
      const start = fromMat(mat(front).multiply(new THREE.Matrix4().makeTranslation(0, 0.065, 0.003)));
      letter = lerpPoseQ(start, lifted, k);
      letter.quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.sin(Math.PI * k) * 0.5, Math.sin(Math.PI * k) * 0.25)));
      unfold = k;
    }
    if (t >= a.toScreen) {
      const k = ease((t - a.toScreen) / T.toScreen);
      const near: Pose = { pos: cam.pos.clone().add(V(0, 0, -0.14).applyQuaternion(camQ)), quat: camQ.clone() };
      letter = lerpPoseQ({ pos: cam.pos.clone().add(V(0, 0.01, -0.33).applyQuaternion(camQ)), quat: camQ.clone() }, near, k);
      unfold = 1;
    }
    if (t >= a.handoff + T.handoff) visible = false;
    return { env, flap, letter, unfold, letterVisible: visible, letterOpacity: opacity };
  }

  // ---------------------------------------------------------------------------- hands

  private solveGrips(): void {
    // the grip is solved once, in the body frame of the reaching pose, with the floor as the support surface
    const tReach = this.at.reach;
    const bodyR = this.body(tReach + 0.0001), inv = mat(bodyR).invert();
    const g = fromMat(inv.clone().multiply(mat(this.giftPose)));
    const yawDeg = (new THREE.Euler().setFromQuaternion(g.quat, 'YXZ').y * 180) / Math.PI;
    const c = cloneConfig(INTERACTION_DEFAULT);
    c.box = { size: [this.gift.s.w, this.gift.s.h, this.gift.s.d], position: [g.pos.x, g.pos.z], yaw: yawDeg };
    c.table = { y: g.pos.y, halfWidth: 4, front: 4, back: -4 };
    c.grip.left = { ...c.grip.left, ...this.cfg.grip }; c.grip.right = { ...c.grip.right, ...this.cfg.grip };
    const saved = this.hands.group.matrix.clone();
    this.hands.group.position.set(0, 0, 0); this.hands.group.quaternion.identity(); this.hands.group.updateMatrixWorld(true);
    this.grip = { L: solveGrip(this.hands, c, -1), R: solveGrip(this.hands, c, 1) };
    this.hands.group.matrix.copy(saved); this.hands.group.matrix.decompose(this.hands.group.position, this.hands.group.quaternion, this.hands.group.scale);
    this.gripCfgBoxYaw = yawDeg;
  }
  gripCfgBoxYaw = 0;

  /** A hand attached to the box (grip solution, box frame) expressed in the body frame at time t. */
  private onBox(side: 'L' | 'R', t: number, standoff: number, close: number): ArmTarget {
    const body = this.body(t), boxW = this.box(t), s = this.grip[side];
    // the grip solution's box frame is the box pose in the reach body frame; rebuild that relation now
    const local = fromMat(mat(body).invert().multiply(mat(boxW)));
    return attachedTarget(s, { pos: local.pos, quat: local.quat }, standoff, lerpPose(s.open, s.contact, close));
  }

  /** The right hand pinching at a world point, fingers pointing down towards it (body frame). */
  private pinchAt(t: number, pointW: THREE.Vector3, pose: HandPose): ArmTarget {
    const body = this.body(t), inv = mat(body).invert();
    const local = pointW.clone().applyMatrix4(inv), sh = this.hands.shoulder(1), arm = this.hands.right.skeleton;
    // the hand continues the forearm (as solved for this pinch point) with the wrist flexed down towards the
    // ribbon or lid and the back of the hand up: two passes, since the wrist position depends on the orientation
    let fingers = local.clone().sub(sh).normalize().multiplyScalar(0.55).add(V(0, -0.45, 0)).normalize();
    let target: ArmTarget = { wrist: local.clone(), fingers, back: V(0, 1, 0), pose };
    for (let pass = 0; pass < 2; pass++) {
      const back = V(0.25, 1, 0).projectOnPlane(fingers).normalize();
      const x = new THREE.Vector3().crossVectors(fingers, back);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, fingers, back));
      target = { wrist: local.clone().sub(this.pinchLocal.clone().applyQuaternion(q)), fingers, back, pose };
      arm.solve(target, sh, this.hands.pole(1, target.wrist));
      arm.root.updateMatrixWorld(true);
      const elbow = this.hands.right.group.worldToLocal(arm.bones.fore.getWorldPosition(V(0, 0, 0)));
      const wristNow = this.hands.right.group.worldToLocal(arm.bones.hand.getWorldPosition(V(0, 0, 0)));
      const fore = wristNow.sub(elbow).normalize();
      fingers = fore.clone().add(V(0, -0.75, 0).projectOnPlane(fore).normalize().multiplyScalar(0.6)).normalize();
    }
    return target;
  }

  /** Both hand targets (body frame) at time t. */
  handsAt(t: number): { L: ArmTarget; R: ArmTarget } {
    const a = this.at, T = this.cfg.timing;
    const HIDE_R = tgt([0.24, -0.66, 0.02], [0.05, -0.3, -1], [0.3, 0.95, 0], SHAPES.relaxed), HIDE_L = mirror(HIDE_R);
    const sway = (k: number): number => Math.sin(t * 1.7 + k) * 0.006;
    const WARM_RT = tgt([0.145 + sway(0), -0.31 + sway(1), -0.44], [-0.1, 0.8, -0.58], [0.05, 0.55, 0.83], WARM_R);
    const WARM_LT = { ...mirror(tgt([0.15 + sway(2), -0.32 + sway(3), -0.43], [-0.14, 0.78, -0.6], [0.07, 0.56, 0.82], WARM_L)), pose: WARM_L };
    const LOW_R = tgt([0.2, -0.5, -0.22], [0.0, -0.1, -1], [0.25, 0.95, 0.1], SHAPES.relaxed), LOW_L = mirror(LOW_R);
    const REST_R = tgt([0.18, -0.6, -0.3], [-0.1, -0.35, -0.93], [0.15, 0.9, -0.35], lerpPose(SHAPES.relaxed, SHAPES.claw, 0.2)), REST_L = mirror(REST_R);
    const blend = (A: ArmTarget, B: ArmTarget, k: number): ArmTarget => lerpFrame({ L: A, R: A, box: { pos: V(0, 0, 0), quat: new THREE.Quaternion() } }, { L: B, R: B, box: { pos: V(0, 0, 0), quat: new THREE.Quaternion() } }, k).L;
    if (this.closeT !== null) {
      // the left hand eases off the box and both lower to rest (the box is already down on the floor)
      const ct = this.closeT, cc = this.cfg.close, k = ease((ct - cc.fade * 0.5) / cc.rest);
      const saved = this.closeT; this.closeT = null;
      const held = this.handsAt(this.duration), off = this.onBox('L', this.duration, 0.04, 0.2);
      this.closeT = saved;
      const L = k < 0.35 ? blend(held.L, off, ease(k / 0.35)) : blend(off, REST_L, ease((k - 0.35) / 0.65));
      return { L, R: blend(held.R, REST_R, k) };
    }
    if (t < a.rise) return { L: HIDE_L, R: HIDE_R };
    if (t < a.warm) { const k = ease((t - a.rise) / T.rise); return { L: blend(HIDE_L, WARM_LT, k), R: blend(HIDE_R, WARM_RT, k) }; }
    if (t < a.withdraw) {
      // holding to the fire, with restrained breathing in the fingers; they settle a little lower as the head turns
      const br = (x: HandPose, k: number): HandPose => lerpPose(x, lerpPose(x, SHAPES.relaxed, 0.35), 0.5 + 0.5 * Math.sin(t * 1.3 + k));
      const sink = V(0, -0.1, 0.08).multiplyScalar(ease((t - a.notice) / (T.notice + T.look)));
      return { L: { ...WARM_LT, wrist: WARM_LT.wrist.clone().add(sink), pose: br(WARM_L, 1) }, R: { ...WARM_RT, wrist: WARM_RT.wrist.clone().add(sink), pose: br(WARM_R, 0) } };
    }
    if (t < a.reach) { const k = ease((t - a.withdraw) / (T.withdraw + T.turn * 0.4)), sink = V(0, -0.1, 0.08); return { L: blend({ ...WARM_LT, wrist: WARM_LT.wrist.clone().add(sink) }, LOW_L, k), R: blend({ ...WARM_RT, wrist: WARM_RT.wrist.clone().add(sink) }, LOW_R, k) }; }
    if (t < a.grip) {
      const k = ease((t - a.reach) / T.reach);
      return { L: blend(LOW_L, this.onBox('L', t, 0.05, 0), k), R: blend(LOW_R, this.onBox('R', t, 0.05, 0), k) };
    }
    if (t < a.lift) { const k = ease((t - a.grip) / T.grip); const so = 0.05 * (1 - Math.min(1, k * 1.6)), cl = Math.max(0, k * 1.6 - 0.6); return { L: this.onBox('L', t, so, cl), R: this.onBox('R', t, so, cl) }; }
    const L = this.onBox('L', t, 0, 1);
    if (t < a.toTail) return { L, R: this.onBox('R', t, 0, 1) };
    // the right hand lets go and works the ribbon, then the lid; the left keeps steadying the box
    const boxW = this.box(t), boxM = mat(boxW);
    const tailW = (u: number): THREE.Vector3 => { const r = this.ribbonEnd(u); return r.applyMatrix4(boxM); };
    const rOff = this.onBox('R', t, 0.04, 0);
    if (t < a.pinch) { const k = ease((t - a.toTail) / T.toTail); return { L, R: blend(rOff, this.pinchAt(t, tailW(0).add(V(0, 0.02, 0)), PINCH_OPEN), k) }; }
    if (t < a.pull) { const k = ease((t - a.pinch) / T.pinch); return { L, R: this.pinchAt(t, tailW(0).add(V(0, 0.02 * (1 - k), 0)), lerpPose(PINCH_OPEN, PINCH, k)) }; }
    if (t < a.back) { const u = this.ribbonU(Math.min(t, a.clear + T.clear * 0.6)); const rel = t > a.clear + T.clear * 0.6 ? ease((t - a.clear - T.clear * 0.6) / (T.clear * 0.4)) : 0; return { L, R: this.pinchAt(t, tailW(Math.min(u, 4)), lerpPose(PINCH, PINCH_OPEN, rel)) }; }
    const lidEdge = (tt: number): THREE.Vector3 => { const lp = this.lid(tt), s = this.gift.s; return V(s.w / 2 + 0.004, s.lidH + 0.002, 0.02).applyMatrix4(mat(lp)); };
    const afterRibbon = this.pinchAt(a.back, tailW(4), PINCH_OPEN);
    if (t < a.toLid) { const k = ease((t - a.back) / T.back); return { L, R: blend(afterRibbon, blend(afterRibbon, this.pinchAt(t, lidEdge(t).add(V(0.02, 0.05, 0)), PINCH_OPEN), 0.5), k) }; }
    if (t < a.lidGrip) { const k = ease((t - a.toLid) / T.toLid); return { L, R: blend(this.pinchAt(t, lidEdge(t).add(V(0.02, 0.025, 0)), PINCH_OPEN), this.pinchAt(t, lidEdge(t), PINCH_OPEN), k) }; }
    if (t < a.lidBack) { const k = t < a.lidLift ? ease((t - a.lidGrip) / T.lidGrip) : 1; return { L, R: this.pinchAt(t, lidEdge(t), lerpPose(PINCH_OPEN, PINCH, k)) }; }
    if (t < a.peer) { const k = ease((t - a.lidBack) / T.lidBack); return { L, R: blend(this.pinchAt(a.lidBack, lidEdge(a.lidBack), PINCH_OPEN), LOW_R, k) }; }
    // the left hand stays on the box (it follows the box as the envelope rocks it); the right rests on the knee
    // and starts a little when the envelope trembles
    const KNEE_R = tgt([0.24, -0.62, -0.28], [0.05, -0.55, -0.83], [0.2, 0.83, -0.5], lerpPose(SHAPES.relaxed, SHAPES.claw, 0.15));
    const tr = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a.tremble) / T.tremble)));
    const knee = { ...KNEE_R, wrist: KNEE_R.wrist.clone().add(V(0.01 * tr, 0.03 * tr, -0.015 * tr)) };
    if (t < a.peer + T.peer) return { L, R: blend(blend(this.pinchAt(a.lidBack, lidEdge(a.lidBack), PINCH_OPEN), LOW_R, 1), knee, ease((t - a.peer) / T.peer)) };
    return { L, R: knee };
  }

  /** The ribbon's pulled end in the box frame for key parameter u (before any pinning). */
  private ribbonEnd(u: number): THREE.Vector3 {
    this.ribbon.update(u);
    return this.ribbon.end.clone();
  }

  // ---------------------------------------------------------------------------- applying a time

  /** Before the action: the gift waits on the floor, closed and glowing; the hands are hidden. */
  idle(time: number): void {
    this.closeT = null;
    const g = this.giftPose;
    this.gift.base.position.copy(g.pos); this.gift.base.quaternion.copy(g.quat);
    this.gift.placeLid();
    this.ribbon.mesh.position.copy(g.pos); this.ribbon.mesh.quaternion.copy(g.quat);
    this.ribbon.update(0);
    this.gift.glow.position.set(g.pos.x, 0.0015, g.pos.z);
    this.gift.setGlow(1, time);
    const p = this.paper(0, { pos: V(0, 1.6, 0), yaw: 0, pitch: 0, fov: 84 });
    this.envelope.root.position.copy(p.env.pos); this.envelope.root.quaternion.copy(p.env.quat);
    this.envelope.setFlap(0);
    const L = this.envelope.letter; L.root.position.set(0, -0.006, 0.0005); L.root.quaternion.identity(); L.setUnfold(0); L.root.visible = true;
    L.material.opacity = 1; L.material.transparent = false;
    // hands back to their (hidden) starting pose, so a replay leaves no pose from the previous run
    this.from = initialFrom();
    const body = this.body(0);
    this.hands.group.position.copy(body.pos); this.hands.group.quaternion.copy(body.quat); this.hands.group.updateMatrixWorld(true);
    const h = this.handsAt(0);
    this.hands.apply({ L: h.L, R: h.R });
  }

  start(from: CameraState): void { this.from = { pos: from.pos.clone(), yaw: wrapAngle(from.yaw), pitch: from.pitch, fov: from.fov }; this.closeT = null; }

  /** Place everything for time t (and the close sequence when closing). Returns the camera state. */
  apply(t: number, camera: THREE.PerspectiveCamera, time: number): CameraState {
    const tt = Math.min(t, this.duration);
    const body = this.body(tt);
    this.hands.group.position.copy(body.pos);
    this.hands.group.quaternion.copy(body.quat);
    this.hands.group.updateMatrixWorld(true);
    const h = this.handsAt(tt);
    const frame: SceneFrame = { L: h.L, R: h.R, box: { pos: V(0, 0, 0), quat: new THREE.Quaternion() } };
    this.hands.apply(frame);
    // gift, lid, ribbon (its frame stays where the box was set down once the ribbon is off)
    const bw = this.box(tt);
    this.gift.base.position.copy(bw.pos); this.gift.base.quaternion.copy(bw.quat);
    const lw = this.lid(tt), inv = mat(bw).invert();
    const ll = fromMat(inv.multiply(mat(lw)));
    this.gift.lid.position.copy(ll.pos); this.gift.lid.quaternion.copy(ll.quat);
    const rb = tt < this.at.place + this.cfg.timing.place ? bw : this.workPose;
    this.ribbon.mesh.position.copy(rb.pos); this.ribbon.mesh.quaternion.copy(rb.quat);
    // while pinched, the ribbon's end is held at the solved fingertips (closing the gap the arm limits leave)
    const T = this.cfg.timing, a = this.at, relStart = a.clear + T.clear * 0.6;
    const w = tt < a.pinch || tt > a.back ? 0 : tt < a.pull ? ease((tt - a.pinch) / T.pinch) : tt < relStart ? 1 : 1 - ease((tt - relStart) / (a.back - relStart));
    if (w > 0) {
      this.ribbon.mesh.updateMatrixWorld(true);
      const pinW = this.pinchLocal.clone().applyMatrix4(this.hands.right.skeleton.bones.hand.matrixWorld);
      this.ribbon.update(this.ribbonU(tt), this.ribbon.mesh.worldToLocal(pinW), 0.15, w);
    } else this.ribbon.update(this.ribbonU(tt));
    this.gift.glow.position.set(this.giftPose.pos.x, 0.0015, this.giftPose.pos.z);
    this.gift.setGlow(tt < this.at.reach ? 1 : 1 - ease((tt - this.at.reach) / this.cfg.timing.reach), time);
    const cam = this.camera(tt);
    if (this.closeT !== null) { const hh = this.head(tt); cam.yaw = new THREE.Euler().setFromQuaternion(body.quat, 'YXZ').y + hh.yaw; cam.pitch = hh.pitch; }
    camera.position.copy(cam.pos);
    camera.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ');
    if (camera.fov !== cam.fov) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld(true);
    const p = this.paper(tt, cam);
    this.envelope.root.position.copy(p.env.pos); this.envelope.root.quaternion.copy(p.env.quat);
    this.envelope.setFlap(p.flap);
    const L = this.envelope.letter;
    // the letter flies free of the envelope once it slips out: place it in the envelope's frame from the world pose
    const lInv = mat(p.env).invert().multiply(mat(p.letter));
    lInv.decompose(L.root.position, L.root.quaternion, L.root.scale);
    L.setUnfold(p.unfold);
    L.root.visible = p.letterVisible || tt < this.at.flap;
    L.material.opacity = p.letterOpacity; L.material.transparent = p.letterOpacity < 1;
    return cam;
  }

  /** Stage name at time t. */
  stageAt(t: number): StageName {
    let s: StageName = 'takeover';
    for (const n of STAGES) if (t >= this.at[n]) s = n;
    return s;
  }
}

function a(m: MainAction, s: StageName): number { return m.at[s]; }
