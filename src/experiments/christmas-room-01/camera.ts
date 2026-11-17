// Christmas room experiment 01, pass 3: the directed journey from the annotated floor plan. One tap starts one
// continuous walk: from the porch (1), through the open door, around the left side of the coffee table, to a
// stop in front of the fireplace (2). There is no intermediate stop and no free navigation.
//
// Position and viewing direction are controlled separately:
// - Position runs along a centripetal Catmull-Rom curve through the traced route (layout.ROUTE_XZ) at constant
//   eye height (no head bob), parameterised by arc length.
// - Speed follows a trapezoid with cosine ramps (gentle start, steady walk, gentle stop; never zero mid-route).
// - Heading follows the walking direction, like the plan's green arrows, smoothed with a Gaussian window so a
//   bend becomes a gradual turn; over the last stretch it hands over to the fireplace.
// - Pitch and field of view ease between the start, mid-walk and end compositions.
// The camera looks with a world-up vector, so it never rolls.
import * as THREE from 'three';
import { EYE, FOOTPRINTS, JOURNEY, PATH_CLEARANCE, ROUTE_XZ, VIEW } from './layout';

export type RigState = 'start' | 'moving' | 'end' | 'inspect';

const D2R = Math.PI / 180;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
/** Quintic smootherstep, clamped on both sides (floating-point rounding must not leave [0, 1]). */
export const ease = (t: number): number => { const x = clamp01(t); return Math.min(1, x * x * x * (x * (x * 6 - 15) + 10)); };

export const PATH = new THREE.CatmullRomCurve3(ROUTE_XZ.map(([x, z]) => new THREE.Vector3(x, EYE, z)), false, 'centripetal');
PATH.arcLengthDivisions = 800;
export const PATH_LENGTH = PATH.getLength();

/** Fraction of the path walked at time fraction k: trapezoid speed with cosine ramps. */
export function walked(k: number): number {
  const T = JOURNEY.seconds, a = JOURNEY.accel, d = JOURNEY.decel, t = clamp01(k) * T;
  const cruise = T - a - d, total = a / 2 + cruise + d / 2; // distance at unit top speed
  let s: number;
  if (t < a) s = t / 2 - (a / (2 * Math.PI)) * Math.sin((Math.PI * t) / a);
  else if (t < a + cruise) s = a / 2 + (t - a);
  else { const u = t - a - cruise; s = a / 2 + cruise + u / 2 + (d / (2 * Math.PI)) * Math.sin((Math.PI * u) / d); }
  return Math.min(1, Math.max(0, s / total));
}

// heading table along the path (radians; 0 = looking towards -z, positive = turning right towards +x)
const N = 600;
const HEADING: Float32Array = (() => {
  const raw = new Float32Array(N + 1), tan = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { PATH.getTangentAt(i / N, tan); raw[i] = Math.atan2(tan.x, -tan.z); }
  const sigma = N * 0.06, out = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) {
    let sum = 0, w = 0;
    for (let j = Math.max(0, i - 3 * sigma); j <= Math.min(N, i + 3 * sigma); j++) { const g = Math.exp(-(((j - i) / sigma) ** 2) / 2); sum += raw[Math.round(j)] * g; w += g; }
    out[i] = sum / w;
  }
  return out;
})();
const headingAt = (s: number): number => { const f = clamp01(s) * N, i = Math.min(N - 1, Math.floor(f)); return THREE.MathUtils.lerp(HEADING[i], HEADING[i + 1], f - i); };

export interface Pose { posV: THREE.Vector3; lookV: THREE.Vector3; hfov: number; heading: number; pitch: number }

/** Camera pose at time fraction k of the journey. */
export function poseAt(k: number): Pose {
  const s = walked(k);
  const posV = PATH.getPointAt(s);
  // heading: walking direction (smoothed), handing over to the fireplace over the last 30 % of the path
  const toFire = Math.atan2(VIEW.endLook[0] - posV.x, -(VIEW.endLook[2] - posV.z));
  const handover = ease((s - 0.7) / 0.3);
  const heading = THREE.MathUtils.lerp(headingAt(s), toFire, handover);
  // pitch: start -> mid -> end, eased
  const pitch = (s < 0.5 ? THREE.MathUtils.lerp(VIEW.startPitch, VIEW.midPitch, ease(s / 0.5)) : THREE.MathUtils.lerp(VIEW.midPitch, VIEW.endPitch, ease((s - 0.5) / 0.5))) * D2R;
  const dir = new THREE.Vector3(Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), -Math.cos(heading) * Math.cos(pitch));
  const hfov = THREE.MathUtils.lerp(VIEW.startHfov, VIEW.endHfov, ease(s));
  return { posV, lookV: posV.clone().add(dir), hfov, heading, pitch };
}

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

export class CameraRig {
  state: RigState = 'start';
  t = 0;
  speed = 1;
  readonly duration = JOURNEY.seconds;
  private aspect = 1;
  private inspectPose: { pos: THREE.Vector3; look: THREE.Vector3; hfov: number } | null = null;

  constructor(readonly camera: THREE.PerspectiveCamera) { this.apply(0); }

  /** Begin the journey (ignored unless at the start: repeated taps are harmless). */
  enter(): boolean {
    if (this.state !== 'start') return false;
    this.state = 'moving'; this.t = 0;
    return true;
  }

  jump(to: 'start' | 'end'): void { this.inspectPose = null; this.state = to; this.t = to === 'end' ? this.duration : 0; this.apply(to === 'end' ? 1 : 0); }

  seek(k: number): void { this.inspectPose = null; this.state = k >= 1 ? 'end' : k <= 0 ? 'start' : 'moving'; this.t = k * this.duration; this.apply(k); }

  /** Development review view (fixed pose; leaves the journey untouched until a jump/seek). */
  inspect(pos: readonly number[], look: readonly number[], hfov: number): void {
    this.inspectPose = { pos: new THREE.Vector3(pos[0], pos[1], pos[2]), look: new THREE.Vector3(look[0], look[1], look[2]), hfov };
    this.state = 'inspect';
    this.applyInspect();
  }

  update(dt: number): void {
    if (this.state !== 'moving') return;
    this.t = Math.min(this.duration, this.t + dt * this.speed);
    const k = this.t / this.duration;
    this.apply(k);
    if (k >= 1) this.state = 'end';
  }

  get progress(): number { return this.t / this.duration; }

  setAspect(aspect: number): void { this.aspect = aspect; this.camera.aspect = aspect; if (this.state === 'inspect') this.applyInspect(); else this.apply(this.progress); }

  private setFov(hfov: number): void {
    const vf = 2 * Math.atan(Math.tan((hfov * D2R) / 2) / this.aspect);
    this.camera.fov = Math.min(100, vf / D2R);
    this.camera.updateProjectionMatrix();
  }

  private apply(k: number): void {
    const p = poseAt(k);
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
