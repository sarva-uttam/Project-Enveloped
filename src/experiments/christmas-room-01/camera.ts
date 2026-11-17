// Christmas room experiment 01: directed camera. Two composed shots (the threshold view after the reference,
// and the arrival view inside the room) and one short first-person move between them along a smooth path
// that keeps clear of the furniture. The guest never steers: `enter()` is the only input.
import * as THREE from 'three';
import { ENTER_SECONDS, FOOTPRINTS, PATH_CLEARANCE, PATH_MID, SHOTS, type Shot } from './layout';

export type RigState = 'start' | 'moving' | 'end';

const v = (a: readonly number[]): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);
/** Smooth start and stop (quintic smootherstep). The result is clamped too: just below 1 the polynomial can
 *  round to 1 + 7e-16, and CatmullRomCurve3.getPointAt(>1) reads past its arc-length table and throws
 *  ("Cannot read properties of undefined (reading 'x')", seen once at the end of a move). */
export const ease = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return Math.min(1, x * x * x * (x * (x * 6 - 15) + 10)); };

export const PATH = new THREE.CatmullRomCurve3([v(SHOTS.start.pos), v(PATH_MID), v(SHOTS.end.pos)], false, 'centripetal');

/** Camera pose along the move at progress k (0..1, eased inside). */
export function poseAt(k: number): Shot & { posV: THREE.Vector3; lookV: THREE.Vector3 } {
  const e = ease(k);
  const posV = PATH.getPointAt(e);
  // the gaze leads the body slightly: the look target settles a little earlier than the position
  const le = ease(Math.min(1, k * 1.12));
  const lookV = v(SHOTS.start.look).lerp(v(SHOTS.end.look), le);
  const hfov = THREE.MathUtils.lerp(SHOTS.start.hfov, SHOTS.end.hfov, e);
  return { pos: posV.toArray(), look: lookV.toArray(), hfov, posV, lookV };
}

/** Smallest distance from the sampled path to any furniture footprint (for the clearance check). */
export function pathClearance(samples = 200): { min: number; nearest: string } {
  let min = Infinity, nearest = '';
  for (let i = 0; i <= samples; i++) {
    const p = PATH.getPointAt(i / samples);
    for (const f of FOOTPRINTS) {
      const dx = Math.max(Math.abs(p.x - f.x) - f.hx, 0), dz = Math.max(Math.abs(p.z - f.z) - f.hz, 0);
      const d = Math.hypot(dx, dz);
      if (d < min) { min = d; nearest = f.name; }
    }
  }
  return { min, nearest };
}

export class CameraRig {
  state: RigState = 'start';
  /** Seconds into the move. */
  t = 0;
  /** Development slow motion. */
  speed = 1;
  readonly duration = ENTER_SECONDS;
  private aspect = 1;

  constructor(readonly camera: THREE.PerspectiveCamera) { this.apply(0); }

  /** Begin the move (ignored unless at the start shot: repeated taps are harmless). */
  enter(): boolean {
    if (this.state !== 'start') return false;
    this.state = 'moving'; this.t = 0;
    return true;
  }

  /** Jump to a shot (reduced motion, development controls). */
  jump(to: 'start' | 'end'): void { this.state = to; this.t = to === 'end' ? this.duration : 0; this.apply(to === 'end' ? 1 : 0); }

  /** Seek the move to progress k (development inspection; leaves the rig paused at that point). */
  seek(k: number): void { this.state = k >= 1 ? 'end' : k <= 0 ? 'start' : 'moving'; this.t = k * this.duration; this.apply(k); }

  update(dt: number): void {
    if (this.state !== 'moving') return;
    this.t = Math.min(this.duration, this.t + dt * this.speed);
    const k = this.t / this.duration;
    this.apply(k);
    if (k >= 1) this.state = 'end';
  }

  get progress(): number { return this.t / this.duration; }

  setAspect(aspect: number): void { this.aspect = aspect; this.camera.aspect = aspect; this.apply(this.progress); }

  private apply(k: number): void {
    const p = poseAt(k);
    this.camera.position.copy(p.posV);
    this.camera.lookAt(p.lookV);
    // keep the composed horizontal field on any portrait; cap the vertical field on very tall screens
    const vf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(p.hfov) / 2) / this.aspect);
    this.camera.fov = Math.min(100, THREE.MathUtils.radToDeg(vf));
    this.camera.updateProjectionMatrix();
  }
}

export { PATH_CLEARANCE };
