// Christmas room experiment 01, pass 4 (camera movement step 3): the one-tap sequence. One clock, in seconds
// from the tap, drives everything, so seek, reset, replay, a hidden tab and the recorder always agree:
//   door      the door opens inward on its hinges (src/components/hinged-door); the camera stays still on
//             the porch for at least ENTRY.minHold and until the leaf is ENTRY.entryFraction open;
//   walk      one continuous walk along the traced red route (layout.ROUTE_XZ): through the doorway, round the
//             left of the coffee table, to a stop in front of the fireplace. No intermediate stop.
//
// Position and viewing direction are independent:
// - Position: a centripetal Catmull-Rom curve through the route at standing eye height, by arc length, with a
//   trapezoid speed profile (cosine ramps: gentle start, steady walk, gentle stop).
// - Footsteps: a small vertical motion, one cycle per step of distance walked, scaled by walking speed (so it
//   fades in and out with the walk and is exactly zero at rest). The look direction is unaffected.
// - View: look targets keyed by the fraction of the path walked (layout.VIEW_KEYS), interpolated per
//   coordinate with a monotone cubic (C1, no overshoot, flat at both ends). The camera looks at the target
//   from wherever it is, with a world-up vector, so it never rolls. The last key is reached exactly as the
//   walk comes to rest, so the final view adjustment and the deceleration finish together.
import * as THREE from 'three';
import { distanceToSegment, leafRotation, openFraction, planEntry } from '../../components/hinged-door/motion';
import {
  DOOR, DOOR_CLEARANCE, DOOR_DECOR_DEPTH, DOOR_HINGE, DOOR_HINGE_CONFIG, DOOR_TIMING, DOOR_WREATH, ENTRY, EYE, FOOTPRINTS, FOOTSTEP,
  JOURNEY, PATH_CLEARANCE, ROUTE_XZ, VIEW, VIEW_KEYS,
} from './layout';

export type RigState = 'start' | 'moving' | 'held' | 'end' | 'inspect';

const D2R = Math.PI / 180;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Quintic smootherstep, clamped on both sides (floating-point rounding must not leave [0, 1]). */
export const ease = (t: number): number => { const x = clamp01(t); return Math.min(1, x * x * x * (x * (x * 6 - 15) + 10)); };

export const PATH = new THREE.CatmullRomCurve3(ROUTE_XZ.map(([x, z]) => new THREE.Vector3(x, EYE, z)), false, 'centripetal');
PATH.arcLengthDivisions = 800;
export const PATH_LENGTH = PATH.getLength();

// ------------------------------------------------------------------ sequence timing
/** When the door moves and when the walk begins (s after the tap), and the whole sequence's length. */
export const ENTRY_PLAN = planEntry(DOOR_TIMING, ENTRY);
export const SEQUENCE = { ...ENTRY_PLAN, walkSeconds: JOURNEY.seconds, total: ENTRY_PLAN.walkStart + JOURNEY.seconds } as const;
/** Door opening fraction at sequence time t. */
export const doorAt = (t: number): number => openFraction(t, DOOR_TIMING);
/** Walk progress (0..1 of the walk's duration) at sequence time t. */
export const walkK = (t: number): number => clamp01((t - SEQUENCE.walkStart) / SEQUENCE.walkSeconds);

/** Walking speed as a fraction of top speed at walk progress k (cosine ramps; 0 at both ends). */
export function speedFraction(k: number): number {
  const T = JOURNEY.seconds, a = JOURNEY.accel, d = JOURNEY.decel, t = clamp01(k) * T;
  if (t < a) return 0.5 - 0.5 * Math.cos((Math.PI * t) / a);
  if (t <= T - d) return 1;
  return 0.5 + 0.5 * Math.cos((Math.PI * (t - (T - d))) / d);
}

/** Fraction of the path walked at walk progress k (the integral of speedFraction, normalised). */
export function walked(k: number): number {
  const T = JOURNEY.seconds, a = JOURNEY.accel, d = JOURNEY.decel, t = clamp01(k) * T;
  const cruise = T - a - d, total = a / 2 + cruise + d / 2; // distance at unit top speed
  let s: number;
  if (t < a) s = t / 2 - (a / (2 * Math.PI)) * Math.sin((Math.PI * t) / a);
  else if (t < a + cruise) s = a / 2 + (t - a);
  else { const u = t - a - cruise; s = a / 2 + cruise + u / 2 + (d / (2 * Math.PI)) * Math.sin((Math.PI * u) / d); }
  return Math.min(1, Math.max(0, s / total));
}
/** Top walking speed (m/s). */
export const TOP_SPEED = PATH_LENGTH / (JOURNEY.seconds - JOURNEY.accel / 2 - JOURNEY.decel / 2);

/** Sequence time (s) at which the walk has covered path fraction s (bisection). */
export function timeAtPath(s: number): number {
  let lo = 0, hi = 1;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (walked(mid) >= s) hi = mid; else lo = mid; }
  return SEQUENCE.walkStart + hi * SEQUENCE.walkSeconds;
}

// ------------------------------------------------------------------ viewing intentions
/** Monotone cubic (Fritsch-Carlson) through (xs, ys): C1, no overshoot between keys, flat at both ends. */
function monotone(xs: readonly number[], ys: readonly number[]): (x: number) => number {
  const n = xs.length, h: number[] = [], dl: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h.push(xs[i + 1] - xs[i]); dl.push((ys[i + 1] - ys[i]) / h[i]); }
  for (let i = 1; i < n - 1; i++) {
    if (dl[i - 1] * dl[i] <= 0) continue;
    const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
    m[i] = (w1 + w2) / (w1 / dl[i - 1] + w2 / dl[i]);
  }
  return (x: number): number => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const t = (x - xs[i]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}
const KS = VIEW_KEYS.map((k) => k.s);
const TARGET = [0, 1, 2].map((c) => monotone(KS, VIEW_KEYS.map((k) => k.target[c])));
/** Look target at path fraction s. */
export const targetAt = (s: number): THREE.Vector3 => new THREE.Vector3(TARGET[0](s), TARGET[1](s), TARGET[2](s));

export interface Pose { posV: THREE.Vector3; lookV: THREE.Vector3; hfov: number; heading: number; pitch: number; bob: number }

/** Camera pose at walk progress k (0 = porch, 1 = in front of the fireplace); footstep = peak amount (m). */
export function poseAt(k: number, footstep: number = FOOTSTEP.amount): Pose {
  const s = walked(k);
  const base = PATH.getPointAt(s);
  const tg = targetAt(s), dx = tg.x - base.x, dz = tg.z - base.z;
  const heading = Math.atan2(dx, -dz); // 0 = towards -z (the fireplace wall), positive = right
  const pitch = Math.atan2(tg.y - base.y, Math.hypot(dx, dz));
  const bob = footstep * speedFraction(k) * Math.sin((2 * Math.PI * s * PATH_LENGTH) / FOOTSTEP.stepLength);
  const posV = base.clone(); posV.y += bob;
  const dir = new THREE.Vector3(Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), -Math.cos(heading) * Math.cos(pitch));
  const hfov = THREE.MathUtils.lerp(VIEW.startHfov, VIEW.endHfov, ease(s));
  return { posV, lookV: posV.clone().add(dir), hfov, heading, pitch, bob };
}
/** Camera pose at sequence time t (s after the tap). */
export const poseAtTime = (t: number, footstep: number = FOOTSTEP.amount): Pose => poseAt(walkK(t), footstep);

// ------------------------------------------------------------------ clearances
/** Smallest clearance between the sampled path and the furniture footprints, relative to each footprint's own
 *  requirement (margin >= 0 means every requirement is met). */
export function pathClearance(samples = 400): { min: number; nearest: string; margin: number } {
  let min = Infinity, nearest = '', margin = Infinity;
  for (let i = 0; i <= samples; i++) {
    const p = PATH.getPointAt(i / samples);
    for (const f of FOOTPRINTS) {
      const d = Math.hypot(Math.max(Math.abs(p.x - f.x) - f.hx, 0), Math.max(Math.abs(p.z - f.z) - f.hz, 0));
      const m = d - (f.clear ?? PATH_CLEARANCE);
      if (m < margin) { margin = m; min = d; nearest = f.name; }
    }
  }
  return { min, nearest, margin };
}

/** Smallest distance over the whole sequence between the camera and the moving door leaf, and when it occurs.
 *  The leaf is a segment of its own thickness; the wreath is a second segment across the wreath's width,
 *  standing off the leaf's outer face by its depth. */
export function doorClearance(samples = 1200): { min: number; at: number; margin: number; part: string } {
  let min = Infinity, at = 0, part = '';
  const w = DOOR_HINGE_CONFIG.width, cx = 0.01 + w / 2, off = DOOR.leaf + DOOR_DECOR_DEPTH;
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * SEQUENCE.total, p = poseAtTime(t, 0).posV, cam: [number, number] = [p.x, p.z];
    const a = leafRotation(doorAt(t), DOOR_HINGE_CONFIG);
    // leaf-local (along the leaf, off its outer face) -> world plan; rotation about +y as in three.js
    const at2 = (u: number, v: number): [number, number] => [DOOR_HINGE[0] + u * Math.cos(a) + v * Math.sin(a), DOOR_HINGE[1] - u * Math.sin(a) + v * Math.cos(a)];
    const leaf = distanceToSegment(cam, at2(0, DOOR.leaf / 2), at2(w, DOOR.leaf / 2)) - DOOR.leaf / 2;
    const wreath = distanceToSegment(cam, at2(cx - DOOR_WREATH.r - 0.04, off), at2(cx + DOOR_WREATH.r + 0.04, off));
    const d = Math.min(leaf, wreath);
    if (d < min) { min = d; at = t; part = leaf <= wreath ? 'leaf' : 'wreath'; }
  }
  return { min, at, margin: min - DOOR_CLEARANCE, part };
}

// ------------------------------------------------------------------ development sections (no guest pauses)
/** The sequence's sections, for independent review on the development panel. */
export const SECTIONS: readonly { label: string; t0: number; t1: number }[] = (() => {
  const s = (i: number): number => timeAtPath(VIEW_KEYS[i].s);
  return [
    { label: 'door opens (camera held)', t0: 0, t1: SEQUENCE.walkStart },
    { label: 'approach and threshold', t0: SEQUENCE.walkStart, t1: s(1) },
    { label: 'look to window and tree', t0: s(1), t1: s(3) },
    { label: 'turn to the fireplace', t0: s(3), t1: s(4) },
    { label: 'settle at the fireplace', t0: s(4), t1: SEQUENCE.total },
  ];
})();

// ------------------------------------------------------------------ the rig
export class CameraRig {
  state: RigState = 'start';
  /** Sequence time (s after the tap). */
  t = 0;
  /** Playback speed (development slow motion). */
  speed = 1;
  /** Footstep amount (m, peak); 0 for reduced motion. */
  footstep: number = FOOTSTEP.amount;
  readonly duration = SEQUENCE.total;
  private stopAt = SEQUENCE.total;
  /** Development: replay the door alone, camera held at the porch. */
  private doorOnly = false;
  private doorOverride: number | null = null;
  private aspect = 1;
  private inspectPose: { pos: THREE.Vector3; look: THREE.Vector3; hfov: number } | null = null;

  constructor(readonly camera: THREE.PerspectiveCamera) { this.apply(); }

  /** Begin the sequence (ignored unless at the start: repeated taps are harmless). */
  enter(): boolean {
    if (this.state !== 'start') return false;
    this.clearDev(); this.state = 'moving'; this.t = 0; this.stopAt = SEQUENCE.total;
    return true;
  }

  /** Development: play one stretch of the sequence and hold at its end. */
  playRange(t0: number, t1: number): void { this.clearDev(); this.state = 'moving'; this.t = t0; this.stopAt = Math.min(SEQUENCE.total, t1); this.apply(); }

  /** Development: replay the door opening alone, the camera held on the porch. */
  playDoor(): void { this.playRange(0, SEQUENCE.doorOpen); this.doorOnly = true; this.apply(); }

  /** Development: show the door at a fixed opening fraction (null: follow the sequence). */
  setDoor(fraction: number | null): void { this.doorOverride = fraction; }

  jump(to: 'start' | 'end'): void { this.clearDev(); this.state = to; this.t = to === 'end' ? SEQUENCE.total : 0; this.stopAt = SEQUENCE.total; this.apply(); }

  /** Pose the sequence at fraction k of its whole length (door, hold and walk). */
  seek(k: number): void { this.clearDev(); const c = clamp01(k); this.state = c >= 1 ? 'end' : c <= 0 ? 'start' : 'moving'; this.t = c * SEQUENCE.total; this.stopAt = SEQUENCE.total; this.apply(); }

  /** Development review view (fixed pose; the door keeps its current state). */
  inspect(pos: readonly number[], look: readonly number[], hfov: number): void {
    this.inspectPose = { pos: new THREE.Vector3(pos[0], pos[1], pos[2]), look: new THREE.Vector3(look[0], look[1], look[2]), hfov };
    this.state = 'inspect';
    this.applyInspect();
  }

  update(dt: number): void {
    if (this.state !== 'moving') return;
    this.t = Math.min(this.stopAt, this.t + dt * this.speed);
    this.apply();
    if (this.t >= SEQUENCE.total && !this.doorOnly) this.state = 'end';
    else if (this.t >= this.stopAt) this.state = 'held';
  }

  get progress(): number { return this.t / SEQUENCE.total; }
  /** Door opening fraction to show now. */
  get doorFraction(): number { return this.doorOverride ?? doorAt(this.t); }
  /** Current phase of the guest sequence. */
  get phase(): 'closed' | 'door' | 'walk' | 'arrived' {
    if (this.t <= 0) return 'closed';
    if (this.t < SEQUENCE.walkStart || this.doorOnly) return 'door';
    return this.t >= SEQUENCE.total ? 'arrived' : 'walk';
  }

  setAspect(aspect: number): void { this.aspect = aspect; this.camera.aspect = aspect; if (this.state === 'inspect') this.applyInspect(); else this.apply(); }

  private clearDev(): void { this.inspectPose = null; this.doorOnly = false; this.doorOverride = null; }

  private setFov(hfov: number): void {
    const vf = 2 * Math.atan(Math.tan((hfov * D2R) / 2) / this.aspect);
    this.camera.fov = Math.min(100, vf / D2R);
    this.camera.updateProjectionMatrix();
  }

  private apply(): void {
    const p = poseAtTime(this.doorOnly ? 0 : this.t, this.footstep);
    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(p.posV);
    this.camera.lookAt(p.lookV);
    this.setFov(p.hfov);
  }

  private applyInspect(): void {
    const v = this.inspectPose; if (!v) return;
    this.camera.position.copy(v.pos);
    // looking straight up or down: pick an up vector that keeps the view well defined
    const vertical = Math.abs(v.look.y - v.pos.y) > 4 * Math.hypot(v.look.x - v.pos.x, v.look.z - v.pos.z);
    this.camera.up.set(0, vertical ? 0 : 1, vertical ? -1 : 0);
    this.camera.lookAt(v.look);
    this.setFov(v.hfov);
  }
}

export { PATH_CLEARANCE };
