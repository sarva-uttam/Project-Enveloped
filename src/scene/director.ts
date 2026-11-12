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
const easeOutBack = (t: number): number => { const c = clamp01(t), s = 1.4; return 1 + (s + 1) * Math.pow(c - 1, 3) + s * Math.pow(c - 1, 2); };

export interface CameraPose { pos: THREE.Vector3; look: THREE.Vector3; fade: number }

/** Where the box is held for the reveal (world), derived from the fixed present camera pose. */
export function presentPose(): { pos: THREE.Vector3; q: THREE.Quaternion } {
  const eye = V(...TABLE_POSES.present.pos);
  return { pos: eye.add(V(0, -0.2, -0.27)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0)) };
}

export function tablePose(): { pos: THREE.Vector3; q: THREE.Quaternion } {
  return { pos: V(PROP.rest.x, PROP.rest.y, PROP.rest.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PROP.rest.yaw, 0)) };
}

const v3 = (a: readonly number[]): THREE.Vector3 => V(a[0], a[1], a[2]);

export function cameraFor(phase: Phase, t: number, k: number, reduced: boolean, idle: number): CameraPose {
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
        const walk = Math.sin(Math.PI * k);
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
  if (!reduced && (phase === 'awaitPickup' || phase === 'awaitPlace' || phase === 'done')) out.pos.y += Math.sin(idle * 1.4) * 0.004;
  return out;
}

/** Carrier (hands' hold frame) for the prop while the hands own it. */
export function carrierFor(phase: Phase, k: number, reduced: boolean, idle: number): { pos: THREE.Vector3; q: THREE.Quaternion } {
  const a = tablePose(), b = presentPose();
  let e = 1;
  if (phase === 'lift') e = easeInOut(k);
  else if (phase === 'place') e = 1 - easeInOut(k);
  else if (phase === 'grip' || phase === 'release' || phase === 'withdraw' || phase === 'done') e = 0;
  const pos = a.pos.clone().lerp(b.pos, e);
  pos.y += Math.sin(Math.PI * e) * 0.035 * (phase === 'lift' || phase === 'place' ? 1 : 0);
  const q = a.q.clone().slerp(b.q, e);
  if (!reduced && (phase === 'reveal' || phase === 'awaitPlace' || phase === 'lidClose')) pos.y += Math.sin(idle * 1.4 + 0.6) * 0.003;
  return { pos, q };
}

export function lidCardFor(phase: Phase, k: number): { lid: number; card: number } {
  switch (phase) {
    case 'reveal': return { lid: Math.min(1.04, easeOutBack(k / 0.55)), card: easeInOut((k - 0.4) / 0.6) };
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

const REST = { wrist: V(0.17, -0.40, -0.25), fingers: V(-0.2, -0.35, -1), back: V(0.35, 1, -0.1) };
const HIDDEN = { wrist: V(0.2, -0.62, -0.1), fingers: V(-0.1, -0.2, -1), back: V(0.4, 1, 0) };

function blend(a: { wrist: THREE.Vector3; q: THREE.Quaternion }, b: { wrist: THREE.Vector3; q: THREE.Quaternion }, e: number): { wrist: THREE.Vector3; q: THREE.Quaternion } {
  return { wrist: a.wrist.clone().lerp(b.wrist, e), q: a.q.clone().slerp(b.q, e) };
}

export interface HandFrameOut { visible: boolean; targets: Record<'1' | '-1', ArmTarget> | null }

export function handsFor(phase: Phase, k: number, cam: CameraPose, box: InvitationBox, idle: number, reduced: boolean): HandFrameOut {
  if (phase === 'intro' || phase === 'approach' || phase === 'done') return { visible: false, targets: null };
  const body = bodyFrame(cam);
  const out = {} as Record<'1' | '-1', ArmTarget>;
  for (const side of [1, -1] as Side[]) {
    const rest = bodyHand(body, side, REST.wrist, REST.fingers, REST.back);
    if (!reduced) rest.wrist.y += Math.sin(idle * 1.4 + side) * 0.003;
    const hidden = bodyHand(body, side, HIDDEN.wrist, HIDDEN.fingers, HIDDEN.back);
    const pre = gripTarget(box, side, 0.05, 0.025);
    let h: { wrist: THREE.Vector3; q: THREE.Quaternion };
    let pose: HandPose = POSES.relaxed;
    let grip = 0;
    switch (phase) {
      case 'handsIn': h = blend(hidden, rest, easeInOut(k)); break;
      case 'awaitPickup': h = rest; break;
      case 'reach': h = blend(rest, pre, easeInOut(k)); pose = lerpPose(POSES.relaxed, POSES.receive, k); break;
      case 'grip': h = blend(pre, gripTarget(box, side, 0, 0), easeInOut(k)); pose = lerpPose(POSES.receive, POSES.hold, k); grip = easeInOut(k); break;
      case 'lift': case 'reveal': case 'awaitPlace': case 'lidClose': case 'place': h = gripTarget(box, side, 0, 0); pose = POSES.hold; grip = 1; break;
      case 'release': h = blend(gripTarget(box, side, 0, 0), pre, easeInOut(k)); pose = lerpPose(POSES.hold, POSES.release, k); grip = 1 - easeInOut(k); break;
      case 'withdraw': default: h = blend(pre, hidden, easeInOut(k)); pose = lerpPose(POSES.release, POSES.relaxed, k); break;
    }
    const pole = V(side * 0.75, -1, 0.35).applyQuaternion(body.q).normalize();
    out[String(side) as '1' | '-1'] = { wrist: h.wrist, q: h.q, pose, grip, pole, avoid: phase === 'reach' || phase === 'release' || phase === 'withdraw' };
  }
  return { visible: true, targets: out };
}

/** Solid table top (+ runner) for the contact solve, world space. */
export const tableField: ContactField = (p, r) => {
  const cy = (TABLE.h - 0.045 + TABLE.h + 0.004) / 2, hy = (0.045 + 0.004) / 2;
  const qx = Math.abs(p.x - TABLE.x) - TABLE.w / 2, qy = Math.abs(p.y - cy) - hy, qz = Math.abs(p.z - TABLE.z) - TABLE.d / 2;
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
  return r - (outside + Math.min(Math.max(qx, qy, qz), 0));
};

export function journeyIdle(j: Journey): number { return j.t; }
