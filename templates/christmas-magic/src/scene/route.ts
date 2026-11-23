// The owner-directed camera route: authored keyframes, sampled by time. Shared by every treatment.
import * as THREE from 'three';

export interface CamKey { pos: [number, number, number]; look: [number, number, number] }

/** Entrance -> inside -> arc right -> approach -> lean over the table. Timing comes from distance along
 *  the path (see routeAt). */
export const ROUTE: readonly CamKey[] = [
  { pos: [0, 1.6, 3.7], look: [0, 1.35, 0] },
  { pos: [0, 1.6, 2.15], look: [0.25, 1.25, -0.6] },
  { pos: [0.8, 1.56, 0.55], look: [0, 0.95, -0.86] },
  { pos: [0.22, 1.4, -0.12], look: [0, 0.8, -0.86] },
  { pos: [0, 1.18, -0.56], look: [0, 0.74, -0.9] },
];

/** Fixed table poses after the route. */
export const TABLE_POSES = {
  lean: { pos: [0, 1.18, -0.56], look: [0, 0.74, -0.9] },
  present: { pos: [0, 1.24, -0.52], look: [0, 0.97, -0.84] },
  final: { pos: [0, 1.36, -0.18], look: [0, 0.8, -0.87] },
} as const;


export const easeInOut = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Walk progress with a trapezoidal speed profile: accelerate over the first RAMP of the route, walk at
 *  constant speed, decelerate to a standstill over the last RAMP. Speed is continuous everywhere and zero
 *  at both ends (Stage 1 used a half-linear blend that still moved at 0.19 m/s at the last frame and then
 *  stopped dead as the hands came in). */
const RAMP = 0.2;
export function walkProgress(u: number): number {
  const c = Math.min(1, Math.max(0, u)), r = RAMP, vmax = 1 / (1 - r);
  if (c < r) return (vmax * c * c) / (2 * r);
  if (c > 1 - r) { const d = 1 - c; return 1 - (vmax * d * d) / (2 * r); }
  return vmax * (c - r / 2);
}

export type RouteSampler = (u: number, outPos?: THREE.Vector3, outLook?: THREE.Vector3) => { pos: THREE.Vector3; look: THREE.Vector3 };

/** A camera route through authored keys (any design): position and look-at curves (centripetal
 *  Catmull-Rom), sampled by walk progress. */
export function makeRoute(keys: readonly { pos: readonly number[]; look: readonly number[] }[]): RouteSampler {
  const posCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k.pos[0], k.pos[1], k.pos[2])), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k.look[0], k.look[1], k.look[2])), false, 'centripetal');
  posCurve.arcLengthDivisions = 2000; // fine arc-length table: the speed stays even between table entries
  return (u, outPos = new THREE.Vector3(), outLook = new THREE.Vector3()) => {
    // walk progress is distance along the path (arc length), so speed between the ramps is constant. Stage 1
    // timed each keyframe segment separately, which changed speed abruptly at every keyframe (up to 6.5 m/s^2
    // at the u = 0.84 key). The look curve uses the same curve parameter, so it stays paired with its keys.
    const p = posCurve.getUtoTmapping(walkProgress(u), 0);
    posCurve.getPoint(p, outPos);
    lookCurve.getPoint(p, outLook);
    return { pos: outPos, look: outLook };
  };
}

/** Camera on the Stage 1 route at normalised time u (starts and stops gently, constant speed in between). */
export const routeAt: RouteSampler = makeRoute(ROUTE);

/** Reduced motion: held shots at three keyframes, joined by short fades instead of travel. */
export const REDUCED_SHOTS = [0, 2, 4] as const;
