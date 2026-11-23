// Palm-supported carry (Stage 2 invitation reveal, shared mechanism; REVIEW PROPOSAL). An adaptation of the
// existing grip system, not a second animation system: the same settled grips, director blends and
// ownership transfer, with two grips instead of one.
//
//   pickup   while the prop sits on its support the hands cannot get underneath it, so first contact is
//            the palms against the lower side walls, tilted slightly upward (the existing side grip,
//            lower and cupped)
//   support  once the prop is lifted clear, the hands roll under it: both palms under the base, fingers
//            curled gently around the lower edges, thumbs along the sides. Carried like this through the
//            reveal, reading and return
//
// The hands roll from pickup to support during the lift and back before the prop is set down (windows
// in PalmHold.transfer). Both grips are solved once (ArmRig.settleGrip) relative to the prop, so a hand
// stays locked to the prop while it moves; only the blend between them is per frame.
//
// The carry path (palmCarrier) replaces the level lift of the earlier presentation: clear the support
// vertically, draw the prop toward the viewer with a gentle rise and tilt, settle with a small dip; lower
// it out of the reading area while the invitation is read; raise it again to receive the card; set it
// down. Everything that shapes this is in PalmHold (anchors, windows, tilt, roll, distances), so a future
// prop or template supplies its own values.
import * as THREE from 'three';
import { easeInOut } from '../scene/route';
import type { Phase } from '../scene/journey';
import type { CamKey, GripSpec, Pose } from './types';

export interface PalmHold {
  /** First contact at the support (prop on the console). */
  pickup: GripSpec;
  /** Carry grip (palms under the base). Solved against the prop alone, at the presentation pose. */
  support: GripSpec;
  /** Fractions of the lift and place phases over which the hands roll pickup -> support (lift) and
   *  support -> pickup (place); `arc`: how far (m) the wrists swing out and down mid-roll, so the hands
   *  pass around the prop's lower edges instead of through them; `open`: how far the fingers open toward
   *  the grip's open pose mid-roll (0..1). */
  transfer: { lift: readonly [number, number]; place: readonly [number, number]; arc: number; open: number };
  /** Presentation relative to the present camera: distance along the view axis, how far below the axis,
   *  tilt toward the viewer about the prop's x axis, a slight roll (one hand a little higher) and yaw. */
  present: { dist: number; below: number; tilt: number; roll: number; yaw: number };
  /** Height (m) the prop rises straight up before travelling toward the viewer. */
  clear: number;
  /** Small dip (m) and tilt overshoot (rad) as the prop arrives in the palms (carried, not docked). */
  settle: { dip: number; tilt: number };
  /** Reading rest: while the invitation is read the prop is lowered (camera frame: `down` m, `back` m
   *  toward the body) to `tilt`, outside the reading area. Windows: fractions of the reveal (lowering)
   *  and of the close (raising again to receive the card). */
  lower: { down: number; back: number; tilt: number; reveal: readonly [number, number]; close: readonly [number, number] };
}

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const win = (k: number, w: readonly [number, number]): number => easeInOut((k - w[0]) / (w[1] - w[0]));
/** sin^2 bump over a window: zero value and zero speed at both ends. */
const bump = (k: number, w: readonly [number, number]): number => { const u = (k - w[0]) / (w[1] - w[0]); return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2; };

/** Camera axes of a camera key. */
function camAxes(c: CamKey): { eye: THREE.Vector3; dir: THREE.Vector3; up: THREE.Vector3; right: THREE.Vector3; flat: THREE.Vector3 } {
  const eye = V(...c.pos), dir = V(...c.look).sub(eye).normalize();
  const up = V(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize();
  const right = new THREE.Vector3().crossVectors(dir, up).normalize();
  const flat = V(dir.x, 0, dir.z).normalize();
  return { eye, dir, up, right, flat };
}

/** The presentation pose: on the view axis at `dist`, `below` under it, tilted toward the viewer. `mid`
 *  is the prop's middle relative to its origin (the box origin is its bottom centre). */
export function palmHoldPose(present: CamKey, h: PalmHold, mid: THREE.Vector3): Pose {
  const a = camAxes(present);
  const yaw = Math.atan2(-a.flat.x, -a.flat.z) + h.present.yaw;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(h.present.tilt, yaw, h.present.roll, 'YXZ'));
  const m = mid.clone().applyQuaternion(q);
  return { pos: a.eye.addScaledVector(a.dir, h.present.dist).addScaledVector(a.up, -h.present.below).sub(m), q };
}

/** The reading rest: the hold pose lowered and drawn toward the body, flatter. */
export function palmLowerPose(present: CamKey, h: PalmHold, hold: Pose): Pose {
  const a = camAxes(present);
  const yaw = Math.atan2(-a.flat.x, -a.flat.z) + h.present.yaw;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(h.lower.tilt, yaw, h.present.roll * 0.5, 'YXZ'));
  return { pos: hold.pos.clone().addScaledVector(a.up, -h.lower.down).addScaledVector(a.flat, -h.lower.back), q };
}

/** How far the hands have rolled from the pickup grip (0) to the support grip (1). */
export function palmTransfer(h: PalmHold, phase: Phase, k: number): number {
  switch (phase) {
    case 'lift': return win(k, h.transfer.lift);
    case 'reveal': case 'awaitPlace': case 'carry': return 1;
    case 'place': return 1 - win(k, h.transfer.place);
    default: return 0;
  }
}

function bezier(p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, s: number): THREE.Vector3 {
  const u = 1 - s;
  return p0.clone().multiplyScalar(u * u * u).addScaledVector(p1, 3 * u * u * s).addScaledVector(p2, 3 * u * s * s).addScaledVector(p3, s * s * s);
}

export type CarrierFn = (phase: Phase, k: number, idle: number, sway: number) => Pose;

/** Carry path for a palm-held prop between its support (`rest`/`place`) and the presentation. */
export function palmCarrier(h: PalmHold, rest: Pose, place: Pose, hold: Pose, lower: Pose, present: CamKey): CarrierFn {
  const a = camAxes(present);
  // the last stretch of the lift comes toward the viewer from slightly above and beyond the hold
  const approach = hold.pos.clone().addScaledVector(a.flat, 0.05).add(V(0, 0.02, 0));
  const up = (p: Pose): THREE.Vector3 => p.pos.clone().add(V(0, h.clear * 1.6, 0));
  const tiltAxis = V(1, 0, 0);
  return (phase, k, idle, sway) => {
    let pos: THREE.Vector3, q: THREE.Quaternion;
    switch (phase) {
      case 'lift': {
        const s = easeInOut(k);
        pos = bezier(rest.pos, up(rest), approach, hold.pos, s);
        q = rest.q.clone().slerp(hold.q, easeInOut((k - 0.2) / 0.8));
        // arriving in the palms: a small dip and a touch more tilt, both easing out to nothing
        pos.y -= h.settle.dip * bump(k, [0.72, 1]);
        q.multiply(new THREE.Quaternion().setFromAxisAngle(tiltAxis, h.settle.tilt * bump(k, [0.62, 1])));
        break;
      }
      case 'reveal': { const w = win(k, h.lower.reveal); pos = hold.pos.clone().lerp(lower.pos, w); q = hold.q.clone().slerp(lower.q, w); break; }
      case 'awaitPlace': pos = lower.pos.clone(); q = lower.q.clone(); break;
      case 'carry': { const w = win(k, h.lower.close); pos = lower.pos.clone().lerp(hold.pos, w); q = lower.q.clone().slerp(hold.q, w); break; }
      case 'place': {
        const s = easeInOut(k);
        pos = bezier(hold.pos, approach, up(place), place.pos, s);
        q = hold.q.clone().slerp(place.q, easeInOut(k / 0.75));
        break;
      }
      case 'release': case 'withdraw': case 'done': pos = place.pos.clone(); q = place.q.clone(); break;
      default: pos = rest.pos.clone(); q = rest.q.clone();
    }
    // breathing while held still in the palms (fades with the sway spring)
    pos.y += Math.sin(idle * 1.4 + 0.6) * 0.0012 * sway;
    return { pos, q };
  };
}
