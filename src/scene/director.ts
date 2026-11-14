// Choreography: camera, prop carrier and hand targets as functions of the journey state. Shared by every
// treatment and every prop: the prop supplies its grips and staging keys (src/props/), this module eases
// between them. Ownership changes are applied by the scene from journey events; this module only poses
// things for the current (phase, t).
import * as THREE from 'three';
import type { Journey, Phase } from './journey';
import { routeAt, ROUTE, REDUCED_SHOTS, easeInOut } from './route';
import { TABLE } from './plan';
import { TIMING } from '../config/timing';
import { POSES, lerpPose, handFrame, type ArmTarget, type ContactField, type HandPose, type Side } from '../hands/rig';
import { SHOULDER } from '../hands/arms';
import type { CamKey, GripSpec, HeldProp, PropStaging } from '../props/types';
import { palmTransfer } from '../props/palm-hold';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

export interface CameraPose { pos: THREE.Vector3; look: THREE.Vector3; fade: number }

const v3 = (a: readonly number[]): THREE.Vector3 => V(a[0], a[1], a[2]);

/** `sway` is the idle-sway weight (0..1) from the scene's Sway spring: it fades in and out instead of
 *  switching on at a beat (Stage 1 popped 3-4 mm at every await beat). */
export function cameraFor(phase: Phase, t: number, k: number, reduced: boolean, idle: number, sway: number, staging: PropStaging): CameraPose {
  const { lean, present, carry, placeLean, final: fin } = staging.camera;
  const out: CameraPose = { pos: V(), look: V(), fade: 0 };
  const mix = (a: CamKey, b: CamKey, e: number): void => {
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
        // the route ends at the shared lean pose; blend into this prop's lean over the last stretch
        const sb = easeInOut((k - 0.75) / 0.25);
        if (sb > 0) { out.pos.lerp(v3(lean.pos), sb); out.look.lerp(v3(lean.look), sb); }
        // gentle walking bob while moving
        const walk = Math.sin(Math.PI * k) ** 2; // squared: the bob's speed is zero where the walk starts and stops
        out.pos.y += Math.sin(t * 2 * Math.PI * 1.6) * 0.01 * walk;
      }
      break;
    case 'handsIn': case 'awaitPickup': case 'reach': case 'grip': mix(lean, lean, 0); break;
    case 'lift': mix(lean, present, easeInOut(k)); break;
    case 'reveal': case 'awaitPlace': mix(present, present, 0); break;
    case 'carry': mix(present, carry, easeInOut(k)); break;
    case 'place': mix(carry, placeLean, easeInOut(k)); break;
    case 'release': mix(placeLean, placeLean, 0); break;
    case 'withdraw': mix(placeLean, fin, easeInOut(k)); break;
    case 'done': mix(fin, fin, 0); break;
  }
  out.pos.y += Math.sin(idle * 1.4) * 0.004 * sway;
  return out;
}

/** Carrier (hands' hold frame) for the prop while the hands own it: support -> hold (lift, with an arc),
 *  hold (held beat), hold -> carryEnd (carry), carryEnd -> place (placement, arc), then on the support. */
export function carrierFor(phase: Phase, k: number, idle: number, sway: number, staging: PropStaging): { pos: THREE.Vector3; q: THREE.Quaternion } {
  if (staging.carrier) return staging.carrier(phase, k, idle, sway);
  const { rest, hold, carryEnd, place, arc } = staging;
  const e = easeInOut(k);
  let a = rest, b = rest, w = 0, bump = 0;
  switch (phase) {
    case 'lift': a = rest; b = hold; w = e; bump = Math.sin(Math.PI * e); break;
    case 'reveal': case 'awaitPlace': a = hold; b = hold; break;
    case 'carry': a = hold; b = carryEnd; w = e; break;
    case 'place': a = carryEnd; b = place; w = e; bump = Math.sin(Math.PI * e); break;
    case 'release': case 'withdraw': case 'done': a = place; b = place; break;
  }
  const pos = a.pos.clone().lerp(b.pos, w);
  pos.y += bump * arc;
  const q = a.q.clone().slerp(b.q, w);
  pos.y += Math.sin(idle * 1.4 + 0.6) * 0.0012 * sway; // held-beat breathing, small enough to read
  return { pos, q };
}

export function detailsOpacity(phase: Phase, t: number, k: number): number {
  if (phase === 'reveal') return clamp01((t - (TIMING.reveal - TIMING.detailsFade)) / TIMING.detailsFade) * (k > 0 ? 1 : 0);
  if (phase === 'awaitPlace') return 1;
  if (phase === 'carry') return 1 - clamp01(k / 0.3);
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

/** A grip anchor in world space (left hand: mirrored in x). */
export function gripAnchor(prop: HeldProp, spec: GripSpec, side: Side): { point: THREE.Vector3; fingers: THREE.Vector3; back: THREE.Vector3 } {
  prop.root.updateWorldMatrix(true, false);
  const q = prop.root.getWorldQuaternion(new THREE.Quaternion());
  const m = (v: THREE.Vector3): THREE.Vector3 => V(v.x * side, v.y, v.z);
  return {
    point: m(spec.point).applyMatrix4(prop.root.matrixWorld),
    fingers: m(spec.fingers).applyQuaternion(q).normalize(),
    back: m(spec.back).applyQuaternion(q).normalize(),
  };
}

/** Wrist target that puts the grip's hand point on its anchor, offset by `open` along the back-of-hand
 *  normal and `pull` back against the fingers (the approach clearance). */
export function gripTarget(prop: HeldProp, spec: GripSpec, side: Side, open: number, pull: number): { wrist: THREE.Vector3; q: THREE.Quaternion } {
  const a = gripAnchor(prop, spec, side);
  const q = handFrame(a.fingers, a.back);
  const hp = V(spec.handPoint[0] * side, spec.handPoint[1], spec.handPoint[2]).applyQuaternion(q);
  const wrist = a.point.clone().sub(hp).addScaledVector(a.back, open).addScaledVector(a.fingers, -pull);
  return { wrist, q };
}

function bodyHand(body: { pos: THREE.Vector3; q: THREE.Quaternion }, side: Side, wrist: THREE.Vector3, fingers: THREE.Vector3, back: THREE.Vector3): { wrist: THREE.Vector3; q: THREE.Quaternion } {
  const w = V(wrist.x * side, wrist.y, wrist.z).applyQuaternion(body.q).add(body.pos);
  const f = V(fingers.x * side, fingers.y, fingers.z).applyQuaternion(body.q);
  const b = V(back.x * side, back.y, back.z).applyQuaternion(body.q);
  return { wrist: w, q: handFrame(f, b) };
}

/** Arm framing (body frame at the eye, right side; the left mirrors x). Shoulder joint, elbow pole, and
 *  the hand placements that are not tied to a prop: rest (waiting) and hidden (entry/exit). Tuned so the
 *  normal camera sees hands, wrists and forearms while the upper arms and shoulders stay out of frame
 *  (see docs/reviews/STAGE-2-HANDS-OBJECTS.md). Exported as one object so the framing can be measured. */
export const ARM_FRAME = {
  // elbows out and down (Stage 1: 0.75, -1, 0.35 let the elbows and lower upper arms into the bottom
  // corners at contact and placement, 16% of the upper-arm mesh visible)
  pole: V(1, -1.4, 0.2),
  // waiting: lower, nearer the centre and closer to the body, so the forearms rise into the frame from
  // below (Stage 1: wrists at the frame's side edges, 3-4% of the forearm visible, hands looked detached)
  rest: { wrist: V(0.12, -0.33, -0.28), fingers: V(-0.15, -0.1, -1), back: V(0.8, 1, -0.1) },
  hidden: { wrist: V(0.36, -0.355, -0.08), fingers: V(-0.55, -0.1, -1), back: V(0.7, 1, 0.2) },
};

function blend(a: { wrist: THREE.Vector3; q: THREE.Quaternion }, b: { wrist: THREE.Vector3; q: THREE.Quaternion }, e: number): { wrist: THREE.Vector3; q: THREE.Quaternion } {
  return { wrist: a.wrist.clone().lerp(b.wrist, e), q: a.q.clone().slerp(b.q, e) };
}

export interface HandFrameOut { visible: boolean; targets: Record<'1' | '-1', ArmTarget> | null }

/** A grip solved once (ArmRig.settleGrip) and held relative to the prop. */
export interface SettledGrip { wristLocal: THREE.Vector3; pose: HandPose }
export type SettledGrips = Record<'1' | '-1', SettledGrip>;

/** Elbow pole for one side in the body frame (elbows out and down). */
export function poleFor(body: { q: THREE.Quaternion }, side: Side): THREE.Vector3 {
  const p = ARM_FRAME.pole;
  return V(side * p.x, p.y, p.z).applyQuaternion(body.q).normalize();
}

/** The final grip placement the settle solve starts from (prop on its support, the grip's pose). */
export function gripSettleTarget(prop: HeldProp, spec: GripSpec, side: Side, body: { q: THREE.Quaternion }): ArmTarget {
  const g = gripTarget(prop, spec, side, 0, 0);
  return { wrist: g.wrist, q: g.q, pose: spec.pose, grip: 1, pole: poleFor(body, side) };
}

/**
 * Hand targets for the current phase. Every phase blends between fixed key placements with the same
 * easing for position, orientation and finger pose, and each phase starts exactly where the previous one
 * ended (speed zero at both ends), so the motion has no steps:
 *   rest -> pre (reach) -> settled grip (grip) -> held (lift .. place) -> pre (release) -> hidden.
 * `pre` and the settled grip are defined relative to the prop, so a holding hand stays locked to it while
 * it is carried. A hand without a grip on this prop stays relaxed at rest. No per-frame contact search
 * runs; each settled grip was solved once against the prop and table.
 */
export function handsFor(phase: Phase, k: number, cam: CameraPose, prop: HeldProp, idle: number, reduced: boolean, grips: SettledGrips | null, support: SettledGrips | null = null): HandFrameOut {
  if (phase === 'intro' || phase === 'arrive' || phase === 'approach' || phase === 'done') return { visible: false, targets: null };
  const body = bodyFrame(cam);
  const out = {} as Record<'1' | '-1', ArmTarget>;
  const e = easeInOut(k);
  prop.root.updateWorldMatrix(true, false);
  for (const side of [1, -1] as Side[]) {
    const key = String(side) as '1' | '-1';
    const rest = bodyHand(body, side, ARM_FRAME.rest.wrist, ARM_FRAME.rest.fingers, ARM_FRAME.rest.back);
    if (!reduced) rest.wrist.y += Math.sin(idle * 1.4 + side) * 0.003;
    const hidden = bodyHand(body, side, ARM_FRAME.hidden.wrist, ARM_FRAME.hidden.fingers, ARM_FRAME.hidden.back);
    const spec = prop.grips[key];
    let h: { wrist: THREE.Vector3; q: THREE.Quaternion };
    let pose: HandPose = POSES.relaxed;
    if (!spec) {
      // a hand with no grip on this prop: waits with the other, then lowers out of view as the other
      // hand reaches (it would otherwise hover beside, or collide with, a one-handed carry)
      h = phase === 'handsIn' ? blend(hidden, rest, e) : phase === 'awaitPickup' ? rest : phase === 'reach' ? blend(rest, hidden, e) : hidden;
    } else {
      const pre = gripTarget(prop, spec, side, spec.approach.open, spec.approach.pull);
      pre.wrist.y += spec.approach.lift;
      const g = grips?.[key];
      let held = g ? { wrist: g.wristLocal.clone().applyMatrix4(prop.root.matrixWorld), q: pre.q.clone() } : gripTarget(prop, spec, side, 0, 0);
      let holdPose = g?.pose ?? spec.pose;
      // palm-supported carry: roll from the pickup grip to the support grip under the base (and back before
      // setting down), both settled relative to the prop; mid-roll the wrist swings out and down so the
      // hand passes around the lower edge
      const palm = prop.staging.palm, sg = support?.[key];
      const w = palm && sg ? palmTransfer(palm, phase, k) : 0;
      if (palm && sg && w > 0) {
        const sq = gripTarget(prop, palm.support, side, 0, 0).q;
        const sw = sg.wristLocal.clone().applyMatrix4(prop.root.matrixWorld);
        const e2 = w; // palmTransfer is already eased
        const swing = new THREE.Vector3(side * 0.7, -0.7, 0).normalize().transformDirection(prop.root.matrixWorld).multiplyScalar(palm.transfer.arc * Math.sin(Math.PI * w));
        // the wrist swings out and down first, then passes under (position and turn lag the swing slightly)
        const pw = easeInOut((e2 - 0.15) / 0.85), qw = easeInOut((e2 - 0.08) / 0.84);
        held = { wrist: held.wrist.lerp(sw, pw).add(swing), q: held.q.slerp(sq, qw) };
        holdPose = lerpPose(lerpPose(holdPose, sg.pose, e2), palm.support.openPose, palm.transfer.open * Math.sin(Math.PI * e2));
      }
      switch (phase) {
        case 'handsIn': h = blend(hidden, rest, e); break;
        case 'awaitPickup': h = rest; break;
        case 'reach': h = blend(rest, pre, e); pose = lerpPose(POSES.relaxed, spec.openPose, e); break;
        case 'grip': h = blend(pre, held, e); pose = lerpPose(spec.openPose, holdPose, e); break;
        case 'lift': case 'reveal': case 'awaitPlace': case 'carry': case 'place': h = held; pose = holdPose; break;
        case 'release': h = blend(held, pre, e); pose = lerpPose(holdPose, spec.releasePose, e); break;
        case 'withdraw': default: h = blend(pre, hidden, e); pose = lerpPose(spec.releasePose, POSES.relaxed, e); break;
      }
    }
    let pole = poleFor(body, side);
    const palmPole = prop.staging.palm?.support.pole;
    if (palmPole) {
      const w = palmTransfer(prop.staging.palm!, phase, k);
      if (w > 0) { const gp = V(palmPole.x * side, palmPole.y, palmPole.z).applyQuaternion(body.q).normalize(); pole = pole.lerp(gp, easeInOut(w)).normalize(); }
    }
    if (spec?.pole) {
      const w = phase === 'reach' ? e : phase === 'withdraw' ? 1 - e : phase === 'handsIn' || phase === 'awaitPickup' ? 0 : 1;
      const gp = V(spec.pole.x * side, spec.pole.y, spec.pole.z).applyQuaternion(body.q).normalize();
      pole = pole.lerp(gp, w).normalize();
    }
    out[key] = { wrist: h.wrist, q: h.q, pose, grip: 0, pole };
  }
  return { visible: true, targets: out };
}

/** Table for the contact solve, world space: the top surface (runner included) with the solid extended
 *  well below the real 45 mm board. The hands only ever approach from above, and the push-out follows the
 *  field's gradient at the deepest sample; with a thin slab, a sample nearer the underside pointed the
 *  gradient DOWN, so the solver pushed the hand through the board on some frames and up on others
 *  (Stage 1 hitch: wrist jumping up to 125 mm between consecutive frames during the reach). */
const TABLE_SOLID_DEPTH = 0.4;
/** Contact field of a rectangular support top (any design's table or console): top surface at `top`
 *  (runner included), solid extended TABLE_SOLID_DEPTH below it. */
export function supportField(s: { x: number; z: number; w: number; d: number; top: number }): ContactField {
  return (p, r) => {
    const top = s.top, bottom = top - TABLE_SOLID_DEPTH;
    const cy = (top + bottom) / 2, hy = (top - bottom) / 2;
    const qx = Math.abs(p.x - s.x) - s.w / 2, qy = Math.abs(p.y - cy) - hy, qz = Math.abs(p.z - s.z) - s.d / 2;
    const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
    return r - (outside + Math.min(Math.max(qx, qy, qz), 0));
  };
}
export const tableField: ContactField = supportField({ x: TABLE.x, z: TABLE.z, w: TABLE.w, d: TABLE.d, top: TABLE.h + 0.004 });

export function journeyIdle(j: Journey): number { return j.t; }

/** Which idle sways should be active in a phase (targets for the Sway springs). */
export function swayTargets(phase: Phase, reduced: boolean): { camera: number; hold: number } {
  if (reduced) return { camera: 0, hold: 0 };
  return {
    // the camera holds still while the revealed card is being read (awaitPlace)
    camera: phase === 'awaitPickup' || phase === 'done' ? 1 : 0,
    hold: phase === 'reveal' || phase === 'awaitPlace' ? 1 : 0,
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
