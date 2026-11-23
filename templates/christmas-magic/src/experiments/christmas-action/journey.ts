// The guided walk (automatic camera journey) for the Christmas review demo, and the hand-back between it and free
// exploration. The route and its viewing intentions reuse room 01's recorded plan — porch, straight through the
// doorway, round the left of the coffee table, ending in front of the fireplace, looking through the doorway,
// then left to the window and tree, then right to the fireplace — re-fitted to room 08's own coordinates (its
// door is at x = -1.0 and its coffee table at x 0.09..0.81, so room 01's points could not be copied). The route
// is validated against room 08's walking colliders (nav.ts): every sample keeps WALK.radius + clearance free.
//
// One controller drives the camera at a time: the page either steps this journey and writes its pose into the
// walker (guided), or lets the walker take input (exploring). The journey is a pure function of its own state
// (arc length, speed, an optional rejoin), so pausing (dt = 0) and hidden tabs freeze it exactly.
import * as THREE from 'three';
import { COLLIDERS, distanceTo, isFree, type XZ } from '../christmas-room-08/nav';
import { CHIMNEY, DOOR, START, WALK } from '../christmas-room-08/layout';

/** Route control points (x, z), room 08 metres. Ends inside the point-2 trigger in front of the fireplace. */
export const ROUTE_XZ: readonly XZ[] = [
  [START.pos[0], START.pos[2]],  // porch, facing the door (the exploration start)
  [DOOR.x + 0.06, 1.2],
  [DOOR.x + 0.12, 0.0],          // threshold, right of centre: the open leaf swings in on the left (hinge x -1.475)
  [DOOR.x + 0.14, -0.7],         // straight on into the room
  [-0.76, -1.3],
  [-0.62, -1.95],                // left of the coffee table (x 0.09..0.81)
  [-0.48, -2.6],
  [-0.28, -3.2],
  [0, -3.72],                    // point 2 (the seat marker at z = -4.0, radius 0.46)
];

export interface ViewKey { s: number; target: [number, number, number]; label: string }
/** Viewing intentions keyed by the fraction of the route walked (room 01's plan, room 08 targets). */
export const VIEW_KEYS: readonly ViewKey[] = [
  { s: 0.0, target: [DOOR.x, 1.3, -5.8], label: 'through the doorway' },
  { s: 0.38, target: [DOOR.x, 1.3, -5.8], label: 'through the doorway' },
  { s: 0.55, target: [-2.1, 1.25, -4.2], label: 'window and tree' },
  { s: 0.66, target: [-1.9, 1.25, -4.6], label: 'window and tree' },
  { s: 0.86, target: [0.5, 1.25, -5.3], label: 'fireplace and shelving' },
  { s: 1.0, target: [0, 1.3, CHIMNEY.front], label: 'fireplace' },
];

export const JOURNEY = {
  /** Cruising speed (m/s), the ease-in from rest (s) and the slowing distance before the end (m). */
  speed: 0.68, accel: 1.6, decelDist: 1.1,
  /** Free space kept around the walker's radius along the route (m). */
  clearance: 0.12,
  /** Hand-back from exploring: how far ahead of the nearest route point to rejoin (m) and the rejoin speed (m/s). */
  rejoinAhead: 0.6, rejoinSpeed: 0.75, rejoinMin: 0.7, rejoinMax: 2.6,
} as const;

export interface NavPose { x: number; z: number; yaw: number; pitch: number }

const smooth = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
const wrap = (a: number): number => { let x = a; while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; };
const lookAngles = (x: number, y: number, z: number, t: [number, number, number]): { yaw: number; pitch: number } => {
  const dx = t[0] - x, dy = t[1] - y, dz = t[2] - z;
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
};

export class GuidedJourney {
  readonly curve = new THREE.CatmullRomCurve3(ROUTE_XZ.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
  readonly length = this.curve.getLength();
  /** Arc length walked (m), current speed (m/s) and time since the walk (re)started from rest (s). */
  s = 0; v = 0; private sinceRest = 0;
  private rejoin: { from: NavPose; to: number; dur: number; k: number } | null = null;
  eye: number = WALK.eye;

  reset(): void { this.s = 0; this.v = 0; this.sinceRest = 0; this.rejoin = null; }

  get done(): boolean { return this.s >= this.length - 1e-4 && !this.rejoin; }
  get rejoining(): boolean { return this.rejoin !== null; }

  pointAt(s: number): XZ { const p = this.curve.getPointAt(Math.min(1, Math.max(0, s / this.length))); return [p.x, p.z]; }

  /** The camera pose on the route at arc length s: position and the interpolated viewing intention. */
  poseAt(s: number): NavPose {
    const [x, z] = this.pointAt(s), f = Math.min(1, Math.max(0, s / this.length));
    let i = 0; while (i < VIEW_KEYS.length - 2 && f > VIEW_KEYS[i + 1].s) i++;
    const A = VIEW_KEYS[i], B = VIEW_KEYS[i + 1], k = smooth((f - A.s) / Math.max(1e-6, B.s - A.s));
    const t: [number, number, number] = [A.target[0] + (B.target[0] - A.target[0]) * k, A.target[1] + (B.target[1] - A.target[1]) * k, A.target[2] + (B.target[2] - A.target[2]) * k];
    return { x, z, ...lookAngles(x, this.eye, z, t) };
  }

  /** Nearest arc length to p, never behind sMin (no replaying the entrance after exploring). */
  nearestAhead(p: XZ, sMin: number): number {
    let best = sMin, bd = Infinity;
    for (let s = sMin; s <= this.length; s += 0.05) { const q = this.pointAt(s), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = s; } }
    return best;
  }

  /** Start rejoining the route from a free pose: to a point a little ahead of the nearest route point whose
   *  straight approach is free of furniture (tried further along if blocked), blended in position and view. */
  beginRejoin(from: NavPose): void {
    const p: XZ = [from.x, from.z], s0 = this.nearestAhead(p, this.s);
    let to = s0; // the nearest point is the fallback
    for (let s = Math.min(this.length, s0 + JOURNEY.rejoinAhead); s <= this.length + 1e-6; s += 0.1) { if (segmentFree(p, this.pointAt(s))) { to = s; break; } }
    const q = this.pointAt(to), dist = Math.hypot(q[0] - p[0], q[1] - p[1]);
    this.rejoin = { from: { ...from }, to, dur: Math.min(JOURNEY.rejoinMax, Math.max(JOURNEY.rejoinMin, dist / JOURNEY.rejoinSpeed)), k: 0 };
    this.v = 0;
  }

  /** Advance by dt (0 while paused) and return the camera pose. */
  update(dt: number): NavPose {
    const r = this.rejoin;
    if (r) {
      r.k = Math.min(1, r.k + dt / r.dur);
      const e = smooth(r.k), target = this.poseAt(r.to);
      const pose: NavPose = {
        x: r.from.x + (target.x - r.from.x) * e, z: r.from.z + (target.z - r.from.z) * e,
        yaw: r.from.yaw + wrap(target.yaw - r.from.yaw) * e, pitch: r.from.pitch + (target.pitch - r.from.pitch) * e,
      };
      if (r.k >= 1) { this.s = r.to; this.rejoin = null; this.sinceRest = 0; }
      return pose;
    }
    if (dt > 0 && this.s < this.length) {
      this.sinceRest += dt;
      const ramp = smooth(this.sinceRest / JOURNEY.accel), toEnd = this.length - this.s;
      this.v = JOURNEY.speed * ramp * Math.max(0.3, Math.min(1, toEnd / JOURNEY.decelDist));
      this.s = Math.min(this.length, this.s + this.v * dt);
    }
    return this.poseAt(this.s);
  }

  /** Smallest free distance (m) beyond the walker's radius along the route, sampled every 5 cm. */
  clearance(): number {
    let min = Infinity;
    for (let s = 0; s <= this.length; s += 0.05) { const p = this.pointAt(s); for (const c of COLLIDERS) min = Math.min(min, distanceTo(p, c) - WALK.radius); }
    return min;
  }
}

/** Whether the walker can travel straight from a to b without touching furniture. */
export function segmentFree(a: XZ, b: XZ): boolean {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
  for (let i = 0; i <= n; i++) { const k = i / n; if (!isFree([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], WALK.radius)) return false; }
  return true;
}
