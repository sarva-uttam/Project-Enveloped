// The owner-directed camera route: authored keyframes, sampled by time. Shared by every treatment.
import * as THREE from 'three';

export interface CamKey { u: number; pos: [number, number, number]; look: [number, number, number] }

/** Entrance -> inside -> arc right -> approach -> lean over the table. u is normalised route time. */
export const ROUTE: readonly CamKey[] = [
  { u: 0.0, pos: [0, 1.6, 3.7], look: [0, 1.35, 0] },
  { u: 0.28, pos: [0, 1.6, 2.15], look: [0.25, 1.25, -0.6] },
  { u: 0.6, pos: [0.8, 1.56, 0.55], look: [0, 0.95, -0.86] },
  { u: 0.84, pos: [0.22, 1.4, -0.12], look: [0, 0.8, -0.86] },
  { u: 1.0, pos: [0, 1.18, -0.56], look: [0, 0.74, -0.9] },
];

/** Fixed table poses after the route. */
export const TABLE_POSES = {
  lean: { pos: [0, 1.18, -0.56], look: [0, 0.74, -0.9] },
  present: { pos: [0, 1.24, -0.52], look: [0, 0.97, -0.84] },
  final: { pos: [0, 1.36, -0.18], look: [0, 0.8, -0.87] },
} as const;

const posCurve = new THREE.CatmullRomCurve3(ROUTE.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3(ROUTE.map((k) => new THREE.Vector3(...k.look)), false, 'centripetal');

/** Map route time u (0..1) to curve parameter so each keyframe is hit at its authored u. */
function curveParam(u: number): number {
  const n = ROUTE.length - 1;
  const c = Math.min(1, Math.max(0, u));
  for (let i = 0; i < n; i++) {
    const a = ROUTE[i], b = ROUTE[i + 1];
    if (c <= b.u) return (i + (c - a.u) / (b.u - a.u)) / n;
  }
  return 1;
}

export const easeInOut = (t: number): number => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** Camera on the route at normalised time u (eased at the ends so the walk starts and stops gently). */
export function routeAt(u: number, outPos = new THREE.Vector3(), outLook = new THREE.Vector3()): { pos: THREE.Vector3; look: THREE.Vector3 } {
  const e = easeInOut(u) * 0.5 + Math.min(1, Math.max(0, u)) * 0.5; // gentle ease, mostly constant speed
  const p = curveParam(e);
  posCurve.getPoint(p, outPos);
  lookCurve.getPoint(p, outLook);
  return { pos: outPos, look: outLook };
}

/** Reduced motion: held shots at three keyframes, joined by short fades instead of travel. */
export const REDUCED_SHOTS = [0, 2, 4] as const;
