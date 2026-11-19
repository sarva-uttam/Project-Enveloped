// Christmas main action (step 4): the explicit sequence controller. One function per object places the camera
// (head), the torso and arm frame, both hands, the gift, its lid and ribbon, the envelope and the letter for any
// time t, so playback, scrubbing, jumping between stages, pausing and resizing all stay synchronised.
//
// Frames: the SEAT frame is fixed on the floor at point 2 (the footstool and legs live there and the gift rests
// on the lap in it). The BODY frame (the hands' group: seated torso with its turn and lean) moves on top of it,
// and the HEAD (camera yaw and pitch) turns relative to the body, so a glance does not swing the arms.
// Reusable parts come from src/components/hands (rig, grip solve, attachment, poses); everything specific to this
// Christmas scene is in staging.ts (positions, timings, targets) and the props (gift, ribbon, envelope, seated).
import * as THREE from 'three';
import {
  ArmSkeleton, Hands, INTERACTION_DEFAULT, attachedTarget, cloneConfig, lerpFrame, lerpPose, solveGrip,
  type ArmTarget, type GripSolution, type HandPose, type SceneFrame,
} from '../../components/hands';
import { Gift } from './gift';
import { BOW_ANCHORED, SoftRibbon, bowKeys, ribbonMaterial } from './ribbon';
import { Envelope } from './envelope';
import type { SheetLayout } from './reader';
import { SEATED, SeatedBody, kneeTop, lapTop } from './seated';
import {
  CHRISTMAS_ACTION, HIDE_R, LETTER_HOLD, LID_HOLD, LID_OPEN, PINCH, PINCH_OPEN, REST_R, REST_SIDE_R, STAGES, WARM_LT, WARM_RT, mirror,
  type ActionConfig, type StageName,
} from './staging';

export { CHRISTMAS_ACTION, STAGES, type ActionConfig, type StageName };

// ------------------------------------------------------------------------------------------ helpers

const ease = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const easeOut = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return 1 - (1 - t) ** 3; };
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const yawQ = (y: number): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(UP, y);
const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const dirOf = (yaw: number): THREE.Vector3 => V(-Math.sin(yaw), 0, -Math.cos(yaw));

export interface Pose { pos: THREE.Vector3; quat: THREE.Quaternion }
const mat = (p: Pose): THREE.Matrix4 => new THREE.Matrix4().compose(p.pos, p.quat, V(1, 1, 1));
const fromMat = (m: THREE.Matrix4): Pose => { const pos = V(0, 0, 0), quat = new THREE.Quaternion(), s = V(1, 1, 1); m.decompose(pos, quat, s); return { pos, quat }; };
const lerpPoseQ = (a: Pose, b: Pose, k: number): Pose => ({ pos: a.pos.clone().lerp(b.pos, k), quat: a.quat.clone().slerp(b.quat, k) });
const NO_BOX = { pos: V(0, 0, 0), quat: new THREE.Quaternion() };
/** Blend two arm targets (positions, directions and finger pose). */
const blend = (A: ArmTarget, B: ArmTarget, k: number): ArmTarget => {
  const out = lerpFrame({ L: A, R: A, box: NO_BOX }, { L: B, R: B, box: NO_BOX }, k).L;
  // an explicit elbow direction on either side blends against the other side's (or the default it implies)
  if (A.pole || B.pole) out.pole = (A.pole ?? B.pole!).clone().lerp(B.pole ?? A.pole!, k).normalize();
  return out;
};
/** Elbows out and down while the hands hold or carry the box (keeps the upper arms outside the portrait view). */
const PINCH_POLE = V(0.6, -0.76, 0.25).normalize();
const BOX_POLE = (side: 1 | -1): THREE.Vector3 => V(0.68 * side, -0.7, 0.24).normalize();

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
  readonly seated: SeatedBody;
  /** Stage start times (s) and the total length to the reading handoff. */
  readonly at: Record<StageName, number> = {} as Record<StageName, number>;
  readonly duration: number;
  /** Where the camera was when the action took over. */
  private from: CameraState = initialFrom();
  /** Side grips solved for the box on the floor (reach) and on the lap (seated upright). */
  private grips!: { floor: { L: GripSolution; R: GripSolution }; lap: { L: GripSolution; R: GripSolution } };
  private readonly pinchLocal: THREE.Vector3;
  /** Seat origin on the floor (world). */
  readonly seatOrigin: THREE.Vector3;
  /** The gift waiting on the floor, and resting on the lap (base centre, world). */
  readonly giftPose: Pose;
  readonly lapPose: Pose;
  /** The lid set aside on the footstool (world). */
  readonly lidRestPose: Pose;
  /** Where the reading sheet is on screen (CSS px, from the reader) and how far the holding hand has been drawn
   *  along by the moving letter (CSS px, + down). The page updates both every frame. */
  reading: SheetLayout & { handShift: number } = { vw: 384, vh: 832, width: 346, height: 1100, left: 19, top: 42, handShift: 0 };
  /** Close sequence progress (seconds since the guest closed the invitation; null until then). */
  closeT: number | null = null;
  readonly closeDuration: number;

  constructor(readonly hands: Hands, readonly cfg: ActionConfig = CHRISTMAS_ACTION) {
    let acc = 0;
    for (const s of STAGES) { this.at[s] = acc; acc += cfg.timing[s]; }
    this.duration = acc;
    const c = cfg.close;
    this.closeDuration = c.fade + c.lower + c.rest + c.turn + c.settle;
    hands.body = cfg.body;
    this.gift = new Gift();
    const s = cfg.seat, g = this.gift.s;
    this.seatOrigin = V(s.x, 0, s.z);
    this.giftPose = { pos: this.seatOrigin.clone().addScaledVector(dirOf(cfg.gift.yaw), cfg.gift.dist), quat: yawQ(cfg.gift.yaw) };
    // on the lap: the base rests on the thighs' top (taken at its far edge, where the thighs are highest)
    const lapY = lapTop(SEATED, cfg.lap.z - g.d / 2);
    this.lapPose = { pos: this.seatOrigin.clone().add(V(cfg.lap.x, lapY, cfg.lap.z)), quat: yawQ(cfg.lap.yaw) };
    this.lidRestPose = { pos: this.seatOrigin.clone().add(V(cfg.lidRest.x, SEATED.stool.top, cfg.lidRest.z)), quat: yawQ(cfg.lidRest.yaw) };
    // the ribbon comes to rest over the outside of the right knee: express the knee in the box-on-lap frame
    const toBox = mat(this.lapPose).invert();
    const knee = kneeTop(SEATED, 1).add(this.seatOrigin).applyMatrix4(toBox);
    const out = V(1, 0, 0).applyQuaternion(this.lapPose.quat.clone().invert());
    this.ribbon = new SoftRibbon(bowKeys(g, { knee, out, floorY: -lapY }, 1), ribbonMaterial(), 0.027, 140, BOW_ANCHORED);
    this.ribbon.floorY = -lapY;
    this.envelope = new Envelope();
    this.seated = new SeatedBody();
    this.seated.place(s.x, s.z);
    this.seated.root.visible = false;
    this.gift.root.add(this.ribbon.mesh, this.envelope.root, this.gift.glow);
    this.pinchLocal = pinchOffset(hands);
    this.solveGrips();
  }

  // ---------------------------------------------------------------------------- body and head

  /** The body frame (torso) at time t: seated position with its turn and lean. */
  body(t: number): Pose {
    const c = this.cfg, a = this.at, T = c.timing;
    if (t < a.sit) {
      // standing: the body follows the camera during the takeover
      const k = ease(t / T.takeover);
      return { pos: this.from.pos.clone().lerp(V(c.seat.x, this.from.pos.y, c.seat.z), k), quat: yawQ(lerp(this.from.yaw, 0, k)) };
    }
    const eye = t < a.rise ? lerp(this.from.pos.y, c.seat.eye, ease((t - a.sit) / T.sit)) : c.seat.eye;
    // turn and lean towards the gift for the reach; while it is carried the torso keeps facing it (so neither arm
    // crosses in front of the face) and comes back upright as it reaches the lap
    const kTurn = ease((t - a.turn) / T.turn), kBack = ease((t - a.lift - T.lift * 0.4) / (T.lift * 0.6 + T.place * 0.8));
    let yaw = c.gift.yaw * c.reach.turn * kTurn;
    if (t >= a.lift) { const bp = this.box(t).pos.clone().sub(this.seatOrigin); yaw = Math.atan2(-bp.x, -bp.z) * c.reach.turn; }
    const k = kTurn * (1 - kBack), lf = c.reach.lean[0] * k, ld = c.reach.lean[1] * k;
    return { pos: V(c.seat.x, eye - ld, c.seat.z).addScaledVector(dirOf(yaw), lf), quat: yawQ(yaw) };
  }

  /** Head (camera) yaw and pitch relative to the body at time t. */
  head(t: number): { yaw: number; pitch: number } {
    const a = this.at, T = this.cfg.timing;
    if (this.closeT !== null) {
      // after reading: from the letter, down to the box as the letter is put away, then up to the fire
      const cc = this.cfg.close, ct = this.closeT;
      const kDown = ease((ct - cc.fade * 0.5) / cc.lower), kUp = ease((ct - cc.fade - cc.lower - cc.rest * 0.5) / cc.turn);
      return { yaw: 0, pitch: lerp(lerp(-0.25, -0.62, kDown), -0.3, kUp) };
    }
    if (t < a.sit) { const k = ease(t / T.takeover); return { yaw: 0, pitch: lerp(this.from.pitch, -0.12, k) }; }
    const key: [number, number, number][] = [
      // [time, yaw, pitch] relative to the body
      [a.sit, 0, -0.12], [a.rise + T.rise, 0, -0.34], [a.warm + T.warm * 0.55, 0.035, -0.31], [a.notice, 0, -0.33],
      [a.look, 0.47, -0.4], [a.withdraw, 0.49, -0.41], [a.withdraw + T.withdraw * 0.6, 0.44, -0.46], [a.turn + T.turn * 0.4, 0.3, -0.7],
      [a.turn + T.turn, 0.05, -0.92], [a.grip, 0.02, -0.98], [a.lift, 0.02, -0.95], [a.lift + T.lift, 0.0, -0.66],
      [a.place + T.place, 0, -0.46], [a.pinch, 0.02, -0.47], [a.pull + T.pull * 0.85, 0.0, -0.25], [a.clear + T.clear, -0.22, -0.44],
      [a.back + T.back, -0.08, -0.48], [a.lidGrip, 0.0, -0.48], [a.lidLift + T.lidLift, -0.1, -0.44], [a.lidPlace + T.lidPlace * 0.75, -0.8, -0.66],
      [a.lidBack + T.lidBack, -0.04, -0.5], [a.peer + T.peer, 0, -0.62], [a.tremble + T.tremble, 0, -0.6], [a.flight + T.flight, 0, -0.34], [a.handoff + T.handoff, 0, -0.25],
    ];
    let i = 0;
    while (i < key.length - 2 && t > key[i + 1][0]) i++;
    const [t0, y0, p0] = key[i], [t1, y1, p1] = key[i + 1], k = ease((t - t0) / Math.max(1e-6, t1 - t0));
    return { yaw: lerp(y0, y1, k), pitch: lerp(p0, p1, k) };
  }

  /** Camera pose at time t (world). */
  camera(t: number): CameraState {
    const b = this.body(t), h = this.head(t), byaw = new THREE.Euler().setFromQuaternion(b.quat, 'YXZ').y;
    const fov = t < this.at.sit ? lerp(this.from.fov, this.cfg.seat.fov, ease(t / this.cfg.timing.takeover)) : this.cfg.seat.fov;
    return { pos: b.pos.clone(), yaw: byaw + h.yaw, pitch: h.pitch, fov };
  }

  // ---------------------------------------------------------------------------- objects

  /** Where the box base is lifted to before it swings over the knee to the lap. */
  private liftPose(): Pose {
    const toLap = this.lapPose.pos.clone().sub(this.giftPose.pos).setY(0).multiplyScalar(0.15);
    return { pos: this.giftPose.pos.clone().add(toLap).setY(this.lapPose.pos.y + 0.05), quat: this.giftPose.quat.clone().slerp(this.lapPose.quat, 0.25) };
  }

  /** The gift base's world pose at time t: on the floor, lifted, carried over the knee, resting on the lap. */
  box(t: number): Pose {
    const a = this.at, T = this.cfg.timing;
    if (t < a.lift) return this.giftPose;
    const up = this.liftPose();
    // carried, the box tilts back a little towards the body (its far edge up), as a held box does
    const tilt = (q: THREE.Quaternion): THREE.Quaternion => q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), this.cfg.carryTilt * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a.lift) / (T.lift + T.place * 0.85))))));
    if (t < a.place) {
      const k = ease((t - a.lift) / T.lift);
      return { pos: this.giftPose.pos.clone().lerp(up.pos, k), quat: tilt(this.giftPose.quat.clone().slerp(up.quat, k)) };
    }
    if (t < a.place + T.place) {
      // a short arc across, high enough to clear the left knee, settling down onto the thighs
      const k = ease((t - a.place) / T.place), p0 = up.pos, p3 = this.lapPose.pos;
      const c1 = p0.clone().lerp(p3, 0.35).setY(p0.y + 0.045), c2 = p3.clone().add(V(0, 0.05, 0));
      return { pos: new THREE.CubicBezierCurve3(p0, c1, c2, p3).getPoint(k), quat: tilt(up.quat.clone().slerp(this.lapPose.quat, k)) };
    }
    const p: Pose = { pos: this.lapPose.pos.clone(), quat: this.lapPose.quat.clone() };
    // the envelope's tremble rocks the box a little on the lap
    const tr = (t - a.tremble) / T.tremble;
    if (tr > 0 && tr < 1.2) {
      const amp = Math.sin(Math.PI * Math.min(1, tr)) * 0.022;
      p.quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(amp * Math.sin(t * 31), 0, amp * Math.sin(t * 23 + 1))));
      p.pos.y += Math.abs(amp * Math.sin(t * 27)) * 0.05;
    }
    return p;
  }

  /** The lid's world pose: seated on the box, lifted by the right hand, set aside on the footstool. */
  lid(t: number): Pose {
    const a = this.at, T = this.cfg.timing, b = this.box(t), s = this.gift.s;
    const seated = fromMat(mat(b).multiply(new THREE.Matrix4().makeTranslation(0, s.h - s.lidH, 0)));
    if (t < a.lidLift) return seated;
    const lifted = { pos: seated.pos.clone().add(V(0.02, 0.09, 0.01)), quat: seated.quat.clone() };
    if (t < a.lidPlace) { const k = ease((t - a.lidLift) / T.lidLift); return lerpPoseQ(seated, lifted, k); }
    if (t >= a.lidPlace + T.lidPlace) return this.lidRestPose;
    const k = ease((t - a.lidPlace) / T.lidPlace);
    const p = lerpPoseQ(lifted, this.lidRestPose, k);
    p.pos.y = lerp(lifted.pos.y, this.lidRestPose.pos.y, k) + Math.sin(Math.PI * k) * 0.06;
    return p;
  }

  /** Ribbon key parameter (0 tied .. 3 sliding off .. 4 held above the knee .. 5 settled). */
  ribbonU(t: number): number {
    const a = this.at, T = this.cfg.timing;
    if (t < a.pull) return 0;
    if (t < a.clear) return 3 * ease((t - a.pull) / T.pull);
    if (t < a.back) return 3 + ease((t - a.clear) / T.clear);
    return 4 + ease((t - a.back - T.back * 0.15) / (T.back * 0.7));
  }

  /** How firmly the fingers hold the ribbon's end (0 free .. 1 pinned). */
  pinWeight(t: number): number {
    const a = this.at, T = this.cfg.timing;
    if (t < a.pinch || t > a.back + T.back * 0.3) return 0;
    if (t < a.pull) return ease((t - a.pinch) / T.pinch);
    if (t < a.back) return 1;
    return 1 - ease((t - a.back) / (T.back * 0.3));
  }

  /** Camera orientation for a camera state. */
  private camQ(cam: CameraState): THREE.Quaternion { return new THREE.Quaternion().setFromEuler(new THREE.Euler(cam.pitch, cam.yaw, 0, 'YXZ')); }

  /** Reading geometry: the depth at which the paper's width matches the sheet's CSS width, metres per CSS pixel,
   *  and the sheet centre in camera space for the current sheet layout. */
  private readingGeom(cam: CameraState): { D: number; wpp: number; cx: number; cy: number } {
    const L = this.reading, tan = Math.tan((cam.fov * Math.PI) / 360);
    const D = (this.envelope.letter.w * L.vh) / (L.width * 2 * tan), wpp = (2 * D * tan) / L.vh;
    return { D, wpp, cx: (L.left + L.width / 2 - L.vw / 2) * wpp, cy: (L.vh / 2 - (L.top + L.height / 2)) * wpp };
  }

  /** The letter held for reading: facing the eye, exactly under the HTML text (moves with the scroll). */
  readingPose(cam: CameraState): Pose {
    const g = this.readingGeom(cam), q = this.camQ(cam);
    return { pos: cam.pos.clone().add(V(g.cx, g.cy, -g.D).applyQuaternion(q)), quat: q };
  }

  /** Where the left hand holds the letter's left edge, in the letter's own frame: low on the screen, drawn a
   *  little along by the moving paper, always on the paper. */
  private gripLocal(cam: CameraState): THREE.Vector3 {
    const L = this.reading, g = this.readingGeom(cam);
    const yCss = Math.min(L.top + L.height - 30, Math.max(L.top + 80, L.vh * this.cfg.letterGrip.screenY + L.handShift));
    return V(-this.envelope.letter.w / 2, (L.vh / 2 - yCss) * g.wpp - g.cy, 0);
  }

  /** The envelope's world pose and flap, and the letter's pose, unfolding and flex. */
  paper(t: number, cam: CameraState): { env: Pose; flap: number; letter: Pose; unfold: number; flex: number; letterVisible: boolean } {
    const a = this.at, T = this.cfg.timing, b = this.box(t), s = this.gift.s;
    // resting in the box on the insert: lying flat, flap side up
    const inBox: Pose = fromMat(mat(b).multiply(new THREE.Matrix4().compose(V(0, s.insert + 0.0025, 0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0.12)), V(1, 1, 1))));
    const camQ = this.camQ(cam);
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
      const p0 = inBox.pos, p3 = front.pos, fwd = dirOf(cam.yaw);
      const c1 = p0.clone().add(V(0, 0.3, 0)).addScaledVector(fwd, 0.28);
      const c2 = p3.clone().add(V(0.14, 0.16, 0)).addScaledVector(fwd, 0.22);
      const pos = new THREE.CubicBezierCurve3(p0, c1, c2, p3).getPoint(e);
      const flip = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * 2 * easeOut(k), Math.PI * 2 * ease(k), 0));
      env = { pos, quat: inBox.quat.clone().slerp(front.quat, e).multiply(flip) };
    }
    if (t >= a.flap) env = front;
    // once the letter is out, the envelope drifts back down into the box (settled by the reading handoff)
    const back = (t - a.unfold - T.unfold * 0.15) / (T.unfold * 0.85 + T.toScreen + T.handoff * 0.5);
    if (back > 0) env = lerpPoseQ(front, inBox, ease(back));
    // the flap opens for the letter, and folds closed again as the empty envelope settles back into the box
    const flap = t < a.flap ? 0 : ease((t - a.flap) / T.flap) * (1 - 0.92 * ease(back));
    // the letter: folded in the envelope, slips up out of it, falls a little and is caught, then rises, turns to
    // face the reader while unfolding (the paper flexing), and comes to rest in the reader's hand for reading
    const panel = this.envelope.letter.panel;
    let letter: Pose = fromMat(mat(env).multiply(new THREE.Matrix4().makeTranslation(0, -0.004, 0.0005))), unfold = 0, flex = 0;
    const slipped = (k: number): Pose => {
      const out = fromMat(mat(front).multiply(new THREE.Matrix4().makeTranslation(0, panel * 0.95 * ease(Math.min(1, k * 1.6)), 0.004)));
      out.pos.y -= 0.03 * ease(Math.max(0, k * 1.6 - 0.6));
      return out;
    };
    const lifted: Pose = { pos: cam.pos.clone().add(V(0, 0.035, -0.34).applyQuaternion(camQ)), quat: camQ.clone() };
    if (t >= a.slip) letter = slipped((t - a.slip) / T.slip);
    if (t >= a.unfold) {
      const k = ease((t - a.unfold) / T.unfold);
      letter = lerpPoseQ(slipped(1), lifted, k);
      letter.quat.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(Math.PI * k) * 0.18, 0, Math.sin(Math.PI * k) * 0.12)));
      unfold = k; flex = Math.sin(Math.PI * k) * 1.3;
    }
    if (t >= a.toScreen) {
      const k = ease((t - a.toScreen) / T.toScreen);
      letter = lerpPoseQ(lifted, this.readingPose(cam), k);
      unfold = 1; flex = 0.25 * (1 - k);
    }
    if (this.closeT !== null) {
      // put away: lowered with the hand towards the box, let go, and it folds itself back into the box
      const cc = this.cfg.close, k = ease((this.closeT - cc.fade * 0.6) / cc.lower), rel = this.cfg.letterGrip.release;
      const held = this.readingPose(cam);
      const lowered: Pose = fromMat(mat(b).multiply(new THREE.Matrix4().compose(V(0, s.h + 0.16, 0.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.9, 0, 0)), V(1, 1, 1))));
      const rest: Pose = fromMat(mat(inBox).multiply(new THREE.Matrix4().compose(V(0, 0.002, -0.006), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, -0.2)), V(1, 1, 1))));
      if (k < rel) { letter = lerpPoseQ(held, lowered, ease(k / rel)); unfold = 1; flex = Math.sin(Math.PI * k / rel) * 0.3; }
      else { const k2 = ease((k - rel) / (1 - rel)); letter = lerpPoseQ(lowered, rest, k2); unfold = 1 - k2; flex = Math.sin(Math.PI * k2) * 0.8; }
    }
    return { env, flap, letter, unfold, flex, letterVisible: t >= a.flap - 0.01 };
  }

  // ---------------------------------------------------------------------------- hands

  private solveGrips(): void {
    // each grip is solved once in the body frame where it is used, with the box's support as the surface
    const a = this.at, T = this.cfg.timing;
    this.grips = { floor: this.solveGripAt(a.reach + 0.0001, this.giftPose, this.cfg.grip.floor), lap: this.solveGripAt(a.place + T.place, this.lapPose, this.cfg.grip.lap) };
  }

  private solveGripAt(t: number, boxPose: Pose, grip: { height: number; fingerTilt: number }): { L: GripSolution; R: GripSolution } {
    const g = fromMat(mat(this.body(t)).invert().multiply(mat(boxPose)));
    const yawDeg = (new THREE.Euler().setFromQuaternion(g.quat, 'YXZ').y * 180) / Math.PI;
    const c = cloneConfig(INTERACTION_DEFAULT);
    c.box = { size: [this.gift.s.w, this.gift.s.h, this.gift.s.d], position: [g.pos.x, g.pos.z], yaw: yawDeg };
    c.table = { y: g.pos.y, halfWidth: 4, front: 4, back: -4 };
    c.grip.left = { ...c.grip.left, ...grip }; c.grip.right = { ...c.grip.right, ...grip };
    const saved = this.hands.group.matrix.clone();
    this.hands.group.position.set(0, 0, 0); this.hands.group.quaternion.identity(); this.hands.group.updateMatrixWorld(true);
    const out = { L: solveGrip(this.hands, c, -1), R: solveGrip(this.hands, c, 1) };
    this.hands.group.matrix.copy(saved); this.hands.group.matrix.decompose(this.hands.group.position, this.hands.group.quaternion, this.hands.group.scale);
    return out;
  }

  /** A hand attached to the box (grip solution, box frame) expressed in the body frame at time t. */
  private onBox(side: 'L' | 'R', t: number, standoff: number, close: number): ArmTarget {
    const a = this.at, T = this.cfg.timing, body = this.body(t), boxW = this.box(t);
    const local = fromMat(mat(body).invert().multiply(mat(boxW))), box = { pos: local.pos, quat: local.quat };
    const sgn = side === 'L' ? -1 : 1;
    const on = (s: GripSolution): ArmTarget => ({ ...attachedTarget(s, box, standoff, lerpPose(s.open, s.contact, close)), pole: BOX_POLE(sgn) });
    // while the box is carried from the floor to the lap the hands settle from the reaching grip into the seated one
    const k = t < a.lift ? 0 : ease((t - a.lift) / (T.lift + T.place * 0.3));
    if (k <= 0) return on(this.grips.floor[side]);
    if (k >= 1) return on(this.grips.lap[side]);
    return blend(on(this.grips.floor[side]), on(this.grips.lap[side]), k);
  }

  /** The right hand pinching at a world point (body frame). The hand continues the rising forearm, fingers up and a
   *  little forward, thumb and index towards the guest, so the pinch stays visible while the ribbon is drawn up
   *  towards the body and the wrist stays near neutral. Two passes, since the wrist depends on the orientation. */
  private pinchAt(t: number, pointW: THREE.Vector3, pose: HandPose): ArmTarget {
    const body = this.body(t), inv = mat(body).invert();
    const local = pointW.clone().applyMatrix4(inv), sh = this.hands.shoulder(1), arm = this.hands.right.skeleton;
    let fingers = V(-0.15, 0.75, -0.65).normalize();
    let target: ArmTarget = { wrist: local.clone(), fingers, back: V(1, 0, 0.3), pose };
    for (let pass = 0; pass < 3; pass++) {
      const back = V(0.9, -0.1, 0.45).projectOnPlane(fingers).normalize();
      const x = new THREE.Vector3().crossVectors(fingers, back);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, fingers, back));
      // elbow out and down, so the upper arm stays below and outside the portrait view as the ribbon is drawn up
      target = { wrist: local.clone().sub(this.pinchLocal.clone().applyQuaternion(q)), fingers, back, pose, pole: PINCH_POLE };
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
    return { wrist, fingers: V(...g.fingers).normalize().applyQuaternion(q), back: V(...g.backDir).normalize().applyQuaternion(q), pose, pole: BOX_POLE(1) };
  }

  /** The left hand holding the letter's lower left edge (body frame): fingers behind the paper, thumb over its
   *  front margin, wrist and forearm coming up from below. `standoff` moves the hand back off the paper. */
  private onLetter(t: number, standoff: number, pose: HandPose): ArmTarget {
    const cam = this.camera(t), p = this.paper(t, cam).letter, g = this.cfg.letterGrip;
    const m = mat(this.body(t)).invert().multiply(mat(p)), q = new THREE.Quaternion(); m.decompose(V(0, 0, 0), q, V(1, 1, 1));
    const grip = this.gripLocal(cam);
    const wrist = grip.clone().add(V(...g.wrist)).add(V(-standoff * 0.5, -standoff, standoff)).applyMatrix4(m);
    return { wrist, fingers: V(...g.fingers).normalize().applyQuaternion(q), back: V(...g.backDir).normalize().applyQuaternion(q), pose, pole: V(-0.35, -0.85, 0.4).normalize() };
  }

  /** Both hand targets (body frame) at time t. */
  handsAt(t: number): { L: ArmTarget; R: ArmTarget } {
    const a = this.at, T = this.cfg.timing;
    const sway = (k: number): number => Math.sin(t * 1.15 + k * 1.7) * 0.004 + Math.sin(t * 0.55 + k) * 0.003;
    const HIDE_L = mirror(HIDE_R), REST_L = mirror(REST_R), WR = WARM_RT(sway), WL = WARM_LT(sway);
    if (this.closeT !== null) {
      // the left hand lowers the letter with it, lets go above the box and relaxes beside it on the lap
      const cc = this.cfg.close, k = ease((this.closeT - cc.fade * 0.6) / cc.lower), rel = this.cfg.letterGrip.release;
      const hold = this.onLetter(t, 0, LETTER_HOLD);
      if (k < rel) return { L: hold, R: REST_SIDE_R };
      const k2 = (k - rel) / (1 - rel), off = this.onLetter(t, 0.03 * ease(k2 / 0.3), lerpPose(LETTER_HOLD, REST_R.pose, ease(k2 / 0.3)));
      return { L: k2 < 0.3 ? off : blend(off, mirror(REST_SIDE_R), ease((k2 - 0.3) / 0.7)), R: REST_SIDE_R };
    }
    if (t < a.rise) return { L: HIDE_L, R: HIDE_R };
    if (t < a.warm) { const k = ease((t - a.rise) / T.rise); return { L: blend(HIDE_L, WL, k), R: blend(HIDE_R, WR, k) }; }
    if (t < a.withdraw) {
      // a comfortable hold with restrained breathing in the fingers; the hands stay put while the head turns
      const br = (x: HandPose, k: number): HandPose => lerpPose(x, lerpPose(x, REST_R.pose, 0.3), 0.5 + 0.5 * Math.sin(t * 1.3 + k));
      return { L: { ...WL, pose: br(WL.pose, 1) }, R: { ...WR, pose: br(WR.pose, 0) } };
    }
    // withdraw the hands to the thighs before the torso turns; they lift off again as it turns to reach
    if (t < a.turn) { const k = ease((t - a.withdraw) / T.withdraw); return { L: blend(WL, REST_L, k), R: blend(WR, REST_R, k) }; }
    const ready = (side: 'L' | 'R', tt: number): ArmTarget => blend(side === 'L' ? REST_L : REST_R, this.onBox(side, tt, 0.12, 0), 0.6);
    if (t < a.reach) { const k = ease((t - a.turn - T.turn * 0.35) / (T.turn * 0.65)); return { L: blend(REST_L, ready('L', t), k), R: blend(REST_R, ready('R', t), k) }; }
    if (t < a.grip) { const k = ease((t - a.reach) / T.reach); return { L: blend(ready('L', t), this.onBox('L', t, 0.04, 0), k), R: blend(ready('R', t), this.onBox('R', t, 0.04, 0), k) }; }
    // contact first, then the fingers close, then the box moves (lift starts after grip)
    if (t < a.lift) { const k = ease((t - a.grip) / T.grip); const so = 0.04 * (1 - Math.min(1, k * 1.6)), cl = Math.max(0, k * 1.6 - 0.6); return { L: this.onBox('L', t, so, cl), R: this.onBox('R', t, so, cl) }; }
    const L = this.onBox('L', t, 0, 1);
    if (t < a.toTail) return { L, R: this.onBox('R', t, 0, 1) };
    // the right hand lets go and works the ribbon, then the lid; the left keeps steadying the box on the lap
    const boxM = mat(this.box(t));
    const tailW = (u: number): THREE.Vector3 => this.ribbonEnd(u).applyMatrix4(boxM);
    const rOff = this.onBox('R', t, 0.04, 0.3);
    if (t < a.pinch) { const k = ease((t - a.toTail) / T.toTail); return { L, R: blend(rOff, this.pinchAt(t, tailW(0).add(V(0, 0.025, 0.01)), PINCH_OPEN), k) }; }
    if (t < a.pull) { const k = ease((t - a.pinch) / T.pinch); return { L, R: this.pinchAt(t, tailW(0).add(V(0, 0.025 * (1 - k), 0.01 * (1 - k))), lerpPose(PINCH_OPEN, PINCH, k)) }; }
    if (t < a.back) return { L, R: this.pinchAt(t, tailW(this.ribbonU(t)), PINCH) };
    // let go above the knee, then reach for the lid
    const heldAt = tailW(4);
    if (t < a.toLid) {
      const k = (t - a.back) / T.back;
      const open = this.pinchAt(t, heldAt.clone().add(V(0, 0.02 * ease(k / 0.4), 0)), lerpPose(PINCH, PINCH_OPEN, ease(k / 0.3)));
      return { L, R: k < 0.4 ? open : blend(open, this.onLid(t, 0.07, LID_OPEN), ease((k - 0.4) / 0.6)) };
    }
    if (t < a.lidGrip) { const k = ease((t - a.toLid) / T.toLid); return { L, R: this.onLid(t, 0.07 - 0.05 * k, LID_OPEN) }; }
    if (t < a.lidLift) { const k = ease((t - a.lidGrip) / T.lidGrip); return { L, R: this.onLid(t, 0.02 * (1 - Math.min(1, k * 1.5)), lerpPose(LID_OPEN, LID_HOLD, Math.max(0, k * 1.5 - 0.5))) }; }
    if (t < a.lidBack) return { L, R: this.onLid(t, 0, LID_HOLD) };
    if (t < a.peer) {
      const k = (t - a.lidBack) / T.lidBack;
      const off = this.onLid(t, 0.05 * ease(k / 0.5), lerpPose(LID_HOLD, LID_OPEN, ease(k / 0.4)));
      return { L, R: k < 0.5 ? off : blend(off, REST_SIDE_R, ease((k - 0.5) / 0.5)) };
    }
    // the right hand rests beside the box and starts a little when the envelope trembles
    const tr = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - a.tremble) / T.tremble)));
    const R = { ...REST_SIDE_R, wrist: REST_SIDE_R.wrist.clone().add(V(0.008 * tr, 0.025 * tr, -0.012 * tr)) };
    // the left hand leaves the box to take the arriving letter by its lower left edge
    const take = ease((t - a.toScreen - T.toScreen * 0.25) / (T.toScreen * 0.75 + T.handoff * 0.6));
    if (take <= 0) return { L, R };
    const reachIn = this.onLetter(t, 0.035 * (1 - take), lerpPose(REST_R.pose, LETTER_HOLD, Math.min(1, take * 1.2)));
    return { L: take >= 1 ? reachIn : blend(L, reachIn, take), R };
  }

  /** The ribbon's pulled end in the box frame for key parameter u (before any pinning). */
  private ribbonEnd(u: number): THREE.Vector3 {
    this.ribbon.update(u);
    return this.ribbon.end.clone();
  }

  // ---------------------------------------------------------------------------- applying a time

  /** Before the action: the gift waits on the floor, closed and glowing; the hands and seated body are hidden. */
  idle(time: number): void {
    this.closeT = null;
    const g = this.giftPose;
    this.gift.base.position.copy(g.pos); this.gift.base.quaternion.copy(g.quat);
    this.gift.placeLid();
    this.ribbon.mesh.position.copy(g.pos); this.ribbon.mesh.quaternion.copy(g.quat);
    this.ribbon.update(0);
    this.gift.glow.position.set(g.pos.x, 0.0015, g.pos.z);
    this.gift.setGlow(1, time);
    this.gift.setInnerGlow(0);
    this.seated.root.visible = false;
    const p = this.paper(0, { pos: V(0, 1.6, 0), yaw: 0, pitch: 0, fov: 84 });
    this.envelope.root.position.copy(p.env.pos); this.envelope.root.quaternion.copy(p.env.quat);
    this.envelope.setFlap(0);
    const L = this.envelope.letter; L.root.position.set(0, -0.004, 0.0005); L.root.quaternion.identity(); L.setUnfold(0, 0); L.root.visible = true;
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
    const a = this.at, T = this.cfg.timing;
    this.seated.root.visible = tt >= a.sit;
    const body = this.body(tt);
    this.hands.group.position.copy(body.pos);
    this.hands.group.quaternion.copy(body.quat);
    this.hands.group.updateMatrixWorld(true);
    const h = this.handsAt(tt);
    const frame: SceneFrame = { L: h.L, R: h.R, box: NO_BOX };
    this.hands.apply(frame);
    // gift, lid, ribbon (its frame stays on the lap once the box is down)
    const bw = this.box(tt);
    this.gift.base.position.copy(bw.pos); this.gift.base.quaternion.copy(bw.quat);
    const lw = this.lid(tt), inv = mat(bw).invert();
    const ll = fromMat(inv.multiply(mat(lw)));
    this.gift.lid.position.copy(ll.pos); this.gift.lid.quaternion.copy(ll.quat);
    const rb = tt < a.place + T.place ? bw : this.lapPose;
    this.ribbon.mesh.position.copy(rb.pos); this.ribbon.mesh.quaternion.copy(rb.quat);
    // while pinched, the ribbon's end is held at the solved fingertips
    const w = this.pinWeight(tt);
    if (w > 0) {
      this.ribbon.mesh.updateMatrixWorld(true);
      const pinW = this.pinchLocal.clone().applyMatrix4(this.hands.right.skeleton.bones.hand.matrixWorld);
      this.ribbon.update(this.ribbonU(tt), this.ribbon.mesh.worldToLocal(pinW), 0.15, w);
    } else this.ribbon.update(this.ribbonU(tt));
    this.gift.glow.position.set(this.giftPose.pos.x, 0.0015, this.giftPose.pos.z);
    this.gift.setGlow(tt < a.reach ? 1 : 1 - ease((tt - a.reach) / T.reach), time);
    const stir = Math.min(1, Math.max(0, (tt - a.peer) / T.peer)) * (1 - ease((tt - a.flight - T.flight * 0.5) / T.flight));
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
    const lInv = mat(p.env).invert().multiply(mat(p.letter));
    lInv.decompose(L.root.position, L.root.quaternion, L.root.scale);
    L.setUnfold(p.unfold, p.flex);
    L.root.visible = p.letterVisible || tt < a.flap;
    return cam;
  }

  /** Stage name at time t. */
  stageAt(t: number): StageName {
    let s: StageName = 'takeover';
    for (const n of STAGES) if (t >= this.at[n]) s = n;
    return s;
  }
}
