// Choreography: camera, prop carrier, lid/card and hand targets as functions of the journey state.
// Shared by every treatment. Ownership changes are applied by the scene from journey events; this
// module only poses things for the current (phase, t).
import * as THREE from 'three';
import type { Journey, Phase } from './journey';
import { routeAt, ROUTE, TABLE_POSES, REDUCED_SHOTS, easeInOut } from './route';
import { PROP, TABLE } from './plan';
import { TIMING } from '../config/timing';
import { POSES, lerpPose, handFrame, ARM, type ArmTarget, type ContactField, type HandPose, type Side } from '../hands/rig';
import type { InvitationBox } from './prop';
import { SHOULDER } from '../hands/arms';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export interface CameraPose { pos: THREE.Vector3; look: THREE.Vector3; fade: number }

/** Reveal presentation, relative to the fixed present camera: the box sits on the view axis at DIST, a
 *  little below centre, with its open top turned to face the camera (TILT about x; the camera looks down
 *  ~50 degrees). Facing the camera keeps the card readable face-on and lets the lid stand
 *  nearly edge-on. Stage 1 held the box closer (0.34 m) and tilted only 0.5 rad, so it filled the width,
 *  the hands sat on the frame edges and the lid filled the top third. */
export const PRESENT = { dist: 0.35, below: 0.012, tilt: 0.8 } as const;
export function presentPose(): { pos: THREE.Vector3; q: THREE.Quaternion } {
  const eye = V(...TABLE_POSES.present.pos);
  const dir = V(...TABLE_POSES.present.look).sub(eye).normalize();
  const up = V(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize(); // camera up
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(PRESENT.tilt, 0, 0));
  // the box origin is its bottom centre: shift so the middle of the box (not its base) is on the axis
  const mid = V(0, PROP.h / 2, 0).applyQuaternion(q);
  return { pos: eye.addScaledVector(dir, PRESENT.dist).addScaledVector(up, -PRESENT.below).sub(mid), q };
}

export function tablePose(): { pos: THREE.Vector3; q: THREE.Quaternion } {
  return { pos: V(PROP.rest.x, PROP.rest.y, PROP.rest.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PROP.rest.yaw, 0)) };
}

const v3 = (a: readonly number[]): THREE.Vector3 => V(a[0], a[1], a[2]);

/** `sway` is the idle-sway weight (0..1) from the scene's Sway spring: it fades in and out instead of
 *  switching on at a beat (Stage 1 popped 3-4 mm at every await beat). */
export function cameraFor(phase: Phase, t: number, k: number, reduced: boolean, idle: number, sway = 0): CameraPose {
  const lean = TABLE_POSES.lean, present = TABLE_POSES.present, fin = TABLE_POSES.final;
  const out: CameraPose = { pos: V(), look: V(), fade: 0 };
  const mix = (a: { pos: readonly number[]; look: readonly number[] }, b: { pos: readonly number[]; look: readonly number[] }, e: number): void => {
    out.pos.lerpVectors(v3(a.pos), v3(b.pos), e);
    out.look.lerpVectors(v3(a.look), v3(b.look), e);
  };
  switch (phase) {
    case 'intro': out.pos.set(...ROUTE[0].pos); out.look.set(...ROUTE[0].look); break;
    case 'approach':
      if (reduced) {
        const n = REDUCED_SHOTS.length, seg = Math.min(n - 1, Math.floor(k * n));
        const key = ROUTE[REDUCED_SHOTS[seg]];
        out.pos.set(...key.pos); out.look.set(...key.look);
        const f = TIMING.reducedCutFade / TIMING.approach;
        for (let i = 1; i < n; i++) out.fade = Math.max(out.fade, 1 - Math.abs(k - i / n) / f);
        out.fade = clamp01(out.fade);
      } else {
        routeAt(k, out.pos, out.look);
        // gentle walking bob while moving
        const walk = Math.sin(Math.PI * k) ** 2; // squared: the bob's speed is zero where the walk starts and stops
        out.pos.y += Math.sin(t * 2 * Math.PI * 1.6) * 0.01 * walk;
      }
      break;
    case 'handsIn': case 'awaitPickup': case 'reach': case 'grip': mix(lean, lean, 0); break;
    case 'lift': mix(lean, present, easeInOut(k)); break;
    case 'reveal': case 'awaitPlace': case 'lidClose': mix(present, present, 0); break;
    case 'place': mix(present, lean, easeInOut(k)); break;
    case 'release': mix(lean, lean, 0); break;
    case 'withdraw': mix(lean, fin, easeInOut(k)); break;
    case 'done': mix(fin, fin, 0); break;
  }
  out.pos.y += Math.sin(idle * 1.4) * 0.004 * sway;
  return out;
}

/** Carrier (hands' hold frame) for the prop while the hands own it. */
export function carrierFor(phase: Phase, k: number, idle: number, sway = 0): { pos: THREE.Vector3; q: THREE.Quaternion } {
  const a = tablePose(), b = presentPose();
  let e = 1;
  if (phase === 'lift') e = easeInOut(k);
  else if (phase === 'place') e = 1 - easeInOut(k);
  else if (phase === 'grip' || phase === 'release' || phase === 'withdraw' || phase === 'done') e = 0;
  const pos = a.pos.clone().lerp(b.pos, e);
  pos.y += Math.sin(Math.PI * e) * 0.035 * (phase === 'lift' || phase === 'place' ? 1 : 0);
  const q = a.q.clone().slerp(b.q, e);
  pos.y += Math.sin(idle * 1.4 + 0.6) * 0.0012 * sway; // held-reveal breathing, small enough to read
  return { pos, q };
}

/** Lid and card progress. Both use the same smooth ease (zero speed at both ends); Stage 1's lid used a
 *  clamped overshoot curve whose speed changed abruptly at the clamp. */
export function lidCardFor(phase: Phase, k: number): { lid: number; card: number } {
  switch (phase) {
    case 'reveal': return { lid: easeInOut(k / 0.6), card: easeInOut((k - 0.4) / 0.6) };
    case 'awaitPlace': return { lid: 1, card: 1 };
    case 'lidClose': return { lid: 1 - easeInOut((k - 0.35) / 0.65), card: 1 - easeInOut(k / 0.55) };
    default: return { lid: 0, card: 0 };
  }
}

export function detailsOpacity(phase: Phase, t: number, k: number): number {
  if (phase === 'reveal') return clamp01((t - (TIMING.reveal - TIMING.detailsFade)) / TIMING.detailsFade) * (k > 0 ? 1 : 0);
  if (phase === 'awaitPlace') return 1;
  if (phase === 'lidClose') return 1 - clamp01(k / 0.3);
  return 0;
}

/** Yaw-only body frame at the eye. */
export function bodyFrame(cam: CameraPose): { pos: THREE.Vector3; q: THREE.Quaternion } {
  const d = cam.look.clone().sub(cam.pos);
  const yaw = Math.atan2(-d.x, -d.z);
  return { pos: cam.pos.clone(), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw) };
}

export function shoulderWorld(body: { pos: THREE.Vector3; q: THREE.Quaternion }, side: Side): THREE.Vector3 {
  return V(SHOULDER.x * side, SHOULDER.y, SHOULDER.z).applyQuaternion(body.q).add(body.pos);
}

/** Wrist target that puts the palm contact point on the box's grip anchor. */
export function gripTarget(box: InvitationBox, side: Side, open: number, pull: number): { wrist: THREE.Vector3; q: THREE.Quaternion } {
  const a = box.anchor(side);
  const q = handFrame(a.fingers, a.back);
  const pc = V(ARM.palmContact[0] * side, ARM.palmContact[1], ARM.palmContact[2]).applyQuaternion(q);
  const wrist = a.point.clone().sub(pc).addScaledVector(a.back, open).addScaledVector(a.fingers, -pull);
  return { wrist, q };
}

function bodyHand(body: { pos: THREE.Vector3; q: THREE.Quaternion }, side: Side, wrist: THREE.Vector3, fingers: THREE.Vector3, back: THREE.Vector3): { wrist: THREE.Vector3; q: THREE.Quaternion } {
  const w = V(wrist.x * side, wrist.y, wrist.z).applyQuaternion(body.q).add(body.pos);
  const f = V(fingers.x * side, fingers.y, fingers.z).applyQuaternion(body.q);
  const b = V(back.x * side, back.y, back.z).applyQuaternion(body.q);
  return { wrist: w, q: handFrame(f, b) };
}

// Rest hover: clear of the tabletop. Stage 1's rest (wrist 0.40 m below the eye, fingers pitched down)
// put the open fingers ~23 mm into the table while the guest waited at the pickup beat.
const REST = { wrist: V(0.17, -0.345, -0.25), fingers: V(-0.2, -0.22, -1), back: V(0.8, 1, -0.1) };
// Hidden: just outside the left/right frame edges, low and close to the body but above the tabletop, so
// the hands enter from the sides of the frame. Stage 1's hidden pose was 0.62 m below the eye and over the
// table, i.e. inside it: the hands rose out of the tabletop and sank back into it. (Below the frame is not
// usable here: the frame's lower edge points straight down and the shoulder is only ~9 cm above the table.)
const HIDDEN = { wrist: V(0.36, -0.355, -0.08), fingers: V(-0.55, -0.1, -1), back: V(0.7, 1, 0.2) };
/** The pre-grip placement hovers this far above the grip height, so the open fingers clear the runner
 *  and the hands lower onto the box as they close (Stage 1's pre placement put the little finger ~5 mm
 *  into the tabletop). */
const PRE_LIFT = 0.011;

function blend(a: { wrist: THREE.Vector3; q: THREE.Quaternion }, b: { wrist: THREE.Vector3; q: THREE.Quaternion }, e: number): { wrist: THREE.Vector3; q: THREE.Quaternion } {
  return { wrist: a.wrist.clone().lerp(b.wrist, e), q: a.q.clone().slerp(b.q, e) };
}

export interface HandFrameOut { visible: boolean; targets: Record<'1' | '-1', ArmTarget> | null }

/** A grip solved once (ArmRig.settleGrip) and held relative to the box. */
export interface SettledGrip { wristLocal: THREE.Vector3; pose: HandPose }
export type SettledGrips = Record<'1' | '-1', SettledGrip>;

/** Elbow pole for one side in the body frame (elbows out and down). */
export function poleFor(body: { q: THREE.Quaternion }, side: Side): THREE.Vector3 {
  return V(side * 0.75, -1, 0.35).applyQuaternion(body.q).normalize();
}

/** The final grip placement the settle solve starts from (box on the table, hold pose). */
export function gripSettleTarget(box: InvitationBox, side: Side, body: { q: THREE.Quaternion }): ArmTarget {
  const g = gripTarget(box, side, 0, 0);
  return { wrist: g.wrist, q: g.q, pose: POSES.hold, grip: 1, pole: poleFor(body, side) };
}

/**
 * Hand targets for the current phase. Every phase blends between fixed key placements with the same
 * easing for position, orientation and finger pose, and each phase starts exactly where the previous one
 * ended (speed zero at both ends), so the motion has no steps:
 *   rest -> pre (reach) -> settled grip (grip) -> held (lift .. place) -> pre (release) -> hidden.
 * `pre` and the settled grip are defined relative to the box, so the hands stay locked to it while it is
 * carried. No per-frame contact search runs; the settled grip was solved once against the box and table.
 */
export function handsFor(phase: Phase, k: number, cam: CameraPose, box: InvitationBox, idle: number, reduced: boolean, grips: SettledGrips | null): HandFrameOut {
  if (phase === 'intro' || phase === 'approach' || phase === 'done') return { visible: false, targets: null };
  const body = bodyFrame(cam);
  const out = {} as Record<'1' | '-1', ArmTarget>;
  const e = easeInOut(k);
  box.root.updateWorldMatrix(true, false);
  for (const side of [1, -1] as Side[]) {
    const rest = bodyHand(body, side, REST.wrist, REST.fingers, REST.back);
    if (!reduced) rest.wrist.y += Math.sin(idle * 1.4 + side) * 0.003;
    const hidden = bodyHand(body, side, HIDDEN.wrist, HIDDEN.fingers, HIDDEN.back);
    const pre = gripTarget(box, side, 0.05, 0.025);
    pre.wrist.y += PRE_LIFT;
    const g = grips?.[String(side) as '1' | '-1'];
    const held = g ? { wrist: g.wristLocal.clone().applyMatrix4(box.root.matrixWorld), q: pre.q.clone() } : gripTarget(box, side, 0, 0);
    const holdPose = g?.pose ?? POSES.hold;
    let h: { wrist: THREE.Vector3; q: THREE.Quaternion };
    let pose: HandPose = POSES.relaxed;
    switch (phase) {
      case 'handsIn': h = blend(hidden, rest, e); break;
      case 'awaitPickup': h = rest; break;
      case 'reach': h = blend(rest, pre, e); pose = lerpPose(POSES.relaxed, POSES.receive, e); break;
      case 'grip': h = blend(pre, held, e); pose = lerpPose(POSES.receive, holdPose, e); break;
      case 'lift': case 'reveal': case 'awaitPlace': case 'lidClose': case 'place': h = held; pose = holdPose; break;
      case 'release': h = blend(held, pre, e); pose = lerpPose(holdPose, POSES.release, e); break;
      case 'withdraw': default: h = blend(pre, hidden, e); pose = lerpPose(POSES.release, POSES.relaxed, e); break;
    }
    out[String(side) as '1' | '-1'] = { wrist: h.wrist, q: h.q, pose, grip: 0, pole: poleFor(body, side) };
  }
  return { visible: true, targets: out };
}

/** Table for the contact solve, world space: the top surface (runner included) with the solid extended
 *  well below the real 45 mm board. The hands only ever approach from above, and the push-out follows the
 *  field's gradient at the deepest sample; with a thin slab, a sample nearer the underside pointed the
 *  gradient DOWN, so the solver pushed the hand through the board on some frames and up on others
 *  (Stage 1 hitch: wrist jumping up to 125 mm between consecutive frames during the reach). */
const TABLE_SOLID_DEPTH = 0.4;
export const tableField: ContactField = (p, r) => {
  const top = TABLE.h + 0.004, bottom = top - TABLE_SOLID_DEPTH;
  const cy = (top + bottom) / 2, hy = (top - bottom) / 2;
  const qx = Math.abs(p.x - TABLE.x) - TABLE.w / 2, qy = Math.abs(p.y - cy) - hy, qz = Math.abs(p.z - TABLE.z) - TABLE.d / 2;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  return r - (outside + Math.min(Math.max(qx, qy, qz), 0));
};

export function journeyIdle(j: Journey): number { return j.t; }

/** Which idle sways should be active in a phase (targets for the Sway springs). */
export function swayTargets(phase: Phase, reduced: boolean): { camera: number; hold: number } {
  if (reduced) return { camera: 0, hold: 0 };
  return {
    // the camera holds still while the revealed card is being read (awaitPlace)
    camera: phase === 'awaitPickup' || phase === 'done' ? 1 : 0,
    hold: phase === 'reveal' || phase === 'awaitPlace' || phase === 'lidClose' ? 1 : 0,
  };
}

/** Critically damped spring toward a target, stepped with the exact solution, so the result does not
 *  depend on the frame rate (seek's 50 ms steps and a 120 Hz display reach the same value) and both the
 *  value and its speed stay continuous when the target changes. */
export class Sway {
  x = 0;
  v = 0;
  constructor(private readonly omega = 5) {}
  step(target: number, dt: number): number {
    if (!(dt > 0)) return this.x;
    const w = this.omega, c1 = this.x - target, c2 = this.v + w * c1, e = Math.exp(-w * dt);
    this.x = target + (c1 + c2 * dt) * e;
    this.v = (c2 - w * (c1 + c2 * dt)) * e;
    return this.x;
  }
  reset(): void { this.x = 0; this.v = 0; }
}
