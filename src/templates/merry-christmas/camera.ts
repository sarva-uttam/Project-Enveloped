// Merry Christmas template: the owner-directed camera (no free look; guests only tap). Every position, look
// target, walking speed and the seated transition are data here (MERRY_CAMERA, MERRY_WALK); rendering and
// interaction code only ask cameraFor(beat, k).
//
// Owner direction (refinement, 16 November 2026): the room is admired WHILE WALKING. From the doorway to the
// cushion the camera travels on one continuous route (no sightseeing stops); the pace varies gently, the gaze
// blends from subject to subject (sofa, across the room to the tree, the window from a distance, the tree
// from star to base and gifts, the fire), and the walk eases straight into sitting. The only translation
// pauses are the intentional physical actions: the knob and door opening, and the seated interactions.
//
// Structure: the collision-safe path (a centripetal Catmull-Rom curve, sampled by arc length) and the time ->
// distance speed profile are separate from the small visual walking offset (vertical only, scaled by speed),
// so the offset never pushes the camera off the path. Gaze directions are keyed in time and joined with C1
// cubic Hermite curves, so angular speed is continuous across the walk. Each beat starts exactly where the
// previous one ended (tests/merry-christmas.test.ts checks position, gaze, speed and angular speed).
import * as THREE from 'three';
import type { Beat } from './timeline';
import type { V3 } from './plan';
import { DOOR, PORCH, EYE, SEAT_EYE, GIFT_REST, POKER, TREE, WINDOW, ROOM, BREAST_FRONT, SOFA, DOOR_SWING, doorState, knobWorld } from './plan';
import { MERRY_BEATS } from './timeline';

export interface CamKey { pos: V3; look: V3 }
export interface CameraPose { pos: THREE.Vector3; look: THREE.Vector3; fade: number }

const DX = DOOR.x;
/** The knob (closed door), porch side: x on the latch (left) edge. */
export const KNOB: V3 = knobWorld(0);
/** Where the left hand reaches the knob from: the eye just right of the knob (the knob comes straight in front of
 *  the LEFT shoulder, refinement direction 17 November 2026: "choose the hand that produces the most natural
 *  reach"), at a normal standing height, about 0.3 m back from the door face. No lean, no dip. */
const STANCE = { dx: 0.15, dz: 0.27 } as const;
/** Where the entrance hands over to the walk: inside the doorway, left of its centre line (the guest passes
 *  through the gap that opens on the latch side, with the leaf swinging away on the right). */
const ENTRY_END: V3 = [DX - 0.17, EYE.stand, ROOM.z1 - 0.62];
const FIRE_LOOK: V3 = [0.02, 0.44, BREAST_FRONT - 0.2];
const GIFT_C: V3 = [GIFT_REST[0], GIFT_REST[1] + 0.09, GIFT_REST[2]];
const SEAT: V3 = [SEAT_EYE.x, EYE.seated, SEAT_EYE.z];
const STAND_FIRE: V3 = [SEAT_EYE.x, EYE.stand, SEAT_EYE.z + 0.27];
const toward = (a: V3, b: V3, d: number, dy = 0): V3 => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz); return [a[0] + (dx / l) * d, a[1] + dy, a[2] + (dz / l) * d]; };

/** Named camera keys (proposals for owner review). */
export const MERRY_CAMERA = {
  porch: { pos: [DX, EYE.stand, PORCH.z0 + 2.3], look: [DX, 1.3, PORCH.z0] } as CamKey,
  /** Arriving at the door: upright, the knob just left of centre and within the left hand's reach. */
  knob: { pos: [KNOB[0] + STANCE.dx, EYE.stand, KNOB[2] + STANCE.dz], look: [KNOB[0] + 0.08, 1.06, KNOB[2] - 0.32] } as CamKey,
  standFire: { pos: STAND_FIRE, look: FIRE_LOOK } as CamKey,
  seated: { pos: SEAT, look: FIRE_LOOK } as CamKey,
  pokerLook: { pos: [SEAT[0] + 0.1, SEAT[1] - 0.02, SEAT[2] - 0.03], look: [POKER.x, 0.62, POKER.z] } as CamKey,
  pokeLean: { pos: [SEAT[0] + 0.03, SEAT[1] - 0.05, SEAT[2] - 0.1], look: [0.0, 0.3, BREAST_FRONT - 0.15] } as CamKey,
  giftLook: { pos: SEAT, look: GIFT_C } as CamKey,
  /** Still seated: lean toward the footstool for the pickup. */
  lean: { pos: toward(SEAT, GIFT_C, 0.06, -0.03), look: [GIFT_C[0] + 0.02, GIFT_C[1] - 0.03, GIFT_C[2]] } as CamKey,
  /** Seated, the box held in both palms in front of the chest (the body turned back toward the hearth). */
  hold: { pos: SEAT, look: [SEAT[0] - 0.12, SEAT[1] - 0.33, SEAT[2] - 0.36] } as CamKey,
  /** Seated, looking up a little toward the mantel: the reveal and reading view. */
  reading: { pos: SEAT, look: [SEAT[0] - 0.06, 1.22, BREAST_FRONT] } as CamKey,
  /** Seated fireside ending: the fire with the mantel garland, stockings and hearth decoration above it. */
  /** (sitting back a little: a wider, calmer fireside composition than the working views) */
  ending: { pos: [SEAT[0] - 0.02, SEAT[1] + 0.01, SEAT[2] + 0.12], look: [-0.1, 0.8, BREAST_FRONT] } as CamKey, // look raised 6 cm from 0.74 (visual refinement): more of the mantel garland, less bare hearth, controls still below the fire
};

/** The continuous walk: route points, gaze keys (time fraction -> target), speed profile and walking offset. */
export const MERRY_WALK = {
  /** Path points (eye height). Starts where the door action leaves the camera; ends behind the cushion. */
  points: [
    ENTRY_END, // where the entrance (porch, knob, door) hands over, already walking
    [DX - 0.05, EYE.stand, ROOM.z1 - 0.9],
    [-1.3, EYE.stand, 0.95],
    [-1.22, EYE.stand, 0.1], // the window 1.5 m to the left: seen from a comfortable distance
    [-1.05, EYE.stand, -0.25],
    [SEAT_EYE.x - 0.14, EYE.stand, SEAT_EYE.z + 0.69],
    STAND_FIRE,
  ] as V3[],
  /** Gaze keys: at fraction f of the walk's time, look at `look`. */
  gaze: [
    { f: 0, look: [DX - 0.2, 1.38, ROOM.z1 - 2.2] }, // into the room through the opening (the open leaf stays at the right edge)
    { f: 0.24, look: [SOFA.x - 0.35, 0.85, SOFA.z - 0.2] }, // right: the large sofa (once past the open door)
    { f: 0.43, look: [TREE.x + 0.1, 1.25, TREE.z] }, // across the room to the tree
    { f: 0.53, look: [ROOM.x0, 1.25, WINDOW.z - 0.6] }, // the window, while walking past at a distance (with the room around it)
    { f: 0.65, look: [TREE.x, TREE.h - 0.25, TREE.z] }, // the tree's star
    { f: 0.76, look: [TREE.x + 0.55, 0.3, TREE.z + 0.55] }, // its base and gifts
    { f: 0.88, look: [0.0, 0.75, BREAST_FRONT] }, // the fireplace
    { f: 1, look: FIRE_LOOK },
  ] as { f: number; look: V3 }[],
  /** Speed profile over the walk's time u = 0..1: ramps (fractions), gentle slowdowns while admiring. */
  speed: { startRatio: 1.25, rampIn: 0.12, rampOut: 0.16, endRatio: 0.36, slow: [{ a: 0.42, b: 0.6, amount: 0.22 }, { a: 0.62, b: 0.8, amount: 0.16 }] },
  /** Walking offset: vertical rise and fall per step, scaled by the current speed (no sway, no roll). */
  bob: { amp: 0.0065, step: 0.62 },
};

const v = (a: V3): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);
export const ease = (k: number): number => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const win = (k: number, a: number, b: number): number => ease((k - a) / (b - a));
const bump = (u: number, a: number, b: number): number => { const x = (u - a) / (b - a); return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 2; };

/** The walk's kinematics: arc-length path, time -> distance from the speed profile, gaze by time. */
class WalkRoute {
  readonly path: THREE.CatmullRomCurve3;
  readonly length: number;
  private readonly sOfU: Float32Array; // normalised distance at N+1 time samples
  private readonly N = 600;
  private readonly dirs: THREE.Vector3[];
  private readonly fs: number[];
  private readonly tans: THREE.Vector3[];

  constructor(readonly duration: number) {
    const W = MERRY_WALK;
    this.path = new THREE.CatmullRomCurve3(W.points.map(v), false, 'centripetal');
    this.path.arcLengthDivisions = 400;
    this.length = this.path.getLength();
    // integrate the speed shape
    const sh = (u: number): number => {
      const S = W.speed;
      const up = S.startRatio + (1 - S.startRatio) * ease(u / S.rampIn); // already walking when the walk begins (the entrance hands its velocity over)
      const down = S.endRatio + (1 - S.endRatio) * (1 - ease((u - (1 - S.rampOut)) / S.rampOut));
      let vary = 1;
      for (const z of S.slow) vary -= z.amount * bump(u, z.a, z.b);
      return up * down * vary;
    };
    this.sOfU = new Float32Array(this.N + 1);
    let acc = 0;
    for (let i = 1; i <= this.N; i++) { const u0 = (i - 1) / this.N, u1 = i / this.N; acc += (sh(u0) + 4 * sh((u0 + u1) / 2) + sh(u1)) / 6 / this.N; this.sOfU[i] = acc; }
    for (let i = 0; i <= this.N; i++) this.sOfU[i] /= acc;
    // gaze directions at the key times (from the camera's position at that time)
    this.fs = W.gaze.map((g) => g.f);
    this.dirs = W.gaze.map((g) => v(g.look).sub(this.posAtU(g.f, new THREE.Vector3())).normalize());
    this.tans = this.dirs.map((_, i) => {
      if (i === 0 || i === this.dirs.length - 1) return new THREE.Vector3();
      return this.dirs[i + 1].clone().sub(this.dirs[i - 1]).divideScalar(this.fs[i + 1] - this.fs[i - 1]);
    });
  }

  /** Normalised distance along the path at time fraction u. */
  sAt(u: number): number {
    const x = Math.min(1, Math.max(0, u)) * this.N, i = Math.min(this.N - 1, Math.floor(x)), f = x - i;
    return this.sOfU[i] + (this.sOfU[i + 1] - this.sOfU[i]) * f;
  }
  posAtU(u: number, out: THREE.Vector3): THREE.Vector3 { return this.path.getPointAt(Math.min(1, this.sAt(u)), out); }
  /** Speed (m/s) at time fraction u. */
  speedAt(u: number): number { const h = 1e-3; return ((this.sAt(Math.min(1, u + h)) - this.sAt(Math.max(0, u - h))) * this.length) / ((Math.min(1, u + h) - Math.max(0, u - h)) * this.duration); }
  /** Velocity vector (m/s) at time fraction u (horizontal travel direction times speed). */
  velocityAt(u: number, out: THREE.Vector3): THREE.Vector3 { return this.path.getTangentAt(Math.min(1, this.sAt(u)), out).multiplyScalar(this.speedAt(u)); }
  /** Gaze direction at time fraction u (C1 cubic Hermite through the keyed directions). */
  dirAt(u: number, out: THREE.Vector3): THREE.Vector3 {
    const fs = this.fs; let i = 0;
    while (i < fs.length - 2 && u > fs[i + 1]) i++;
    const h = fs[i + 1] - fs[i], t = Math.min(1, Math.max(0, (u - fs[i]) / h));
    const t2 = t * t, t3 = t2 * t;
    out.copy(this.dirs[i]).multiplyScalar(2 * t3 - 3 * t2 + 1)
      .addScaledVector(this.tans[i], (t3 - 2 * t2 + t) * h)
      .addScaledVector(this.dirs[i + 1], -2 * t3 + 3 * t2)
      .addScaledVector(this.tans[i + 1], (t3 - t2) * h);
    return out.normalize();
  }
  /** Distance walked (m) at time fraction u: drives the step phase. */
  walked(u: number): number { return this.sAt(u) * this.length; }
}

export const WALK = new WalkRoute(MERRY_BEATS.walk);

/** The entrance (refinement direction, 17 November 2026: the close lean into the door is rejected). ONE
 *  continuous move across approachDoor, reachKnob and openDoor: the guest walks up the porch at an even pace,
 *  slows (never stops) as the left hand reaches the knob from a normal standing height, keeps creeping forward
 *  while the fingers close and turn it, then follows the knob inward while the hand guides the door (the eye
 *  tracks the knob, so the reach stays constant), lets go at about 20 degrees and walks through as the leaf
 *  swings on, handing over to the walk with the walk's own starting velocity and gaze. Position is a C1 Hermite
 *  spline through timed keys (position and velocity); the gaze is a C1 Hermite curve through timed directions. */
const ENT_T = { approach: MERRY_BEATS.approachDoor, reach: MERRY_BEATS.reachKnob, open: MERRY_BEATS.openDoor } as const;
export const ENTRANCE_DURATION = ENT_T.approach + ENT_T.reach + ENT_T.open;
class EntranceRoute {
  readonly keys: { t: number; p: THREE.Vector3; v: THREE.Vector3 }[];
  private readonly gt: number[];
  private readonly gd: THREE.Vector3[];
  private readonly gm: THREE.Vector3[];
  readonly length: number;
  private readonly dist: Float32Array;
  private readonly N = 400;
  readonly cruise: number;

  constructor() {
    const A = ENT_T.approach, R = ENT_T.reach, T = ENTRANCE_DURATION;
    const stance = v(MERRY_CAMERA.knob.pos);
    // while the hand guides the door the eye keeps the knob at the stance's offset (constant reach)
    const follow = (s: number): THREE.Vector3 => { const k = knobWorld(s); return new THREE.Vector3(k[0] + STANCE.dx, EYE.stand, k[2] + STANCE.dz - 0.06); };
    const rel = A + R + DOOR_SWING.release;
    const sRel = doorState(DOOR_SWING.release), h = 0.02;
    const vRel = follow(doorState(DOOR_SWING.release + h)).sub(follow(doorState(DOOR_SWING.release - h))).divideScalar(2 * h);
    const vEnd = WALK.velocityAt(0, new THREE.Vector3());
    this.keys = [
      { t: 0, p: v(MERRY_CAMERA.porch.pos), v: new THREE.Vector3() },
      { t: A, p: stance.clone().add(new THREE.Vector3(0, 0, 0.03)), v: new THREE.Vector3(0, 0, -0.08) }, // arriving, slowing
      { t: A + R, p: stance.clone().add(new THREE.Vector3(0, 0, -0.06)), v: new THREE.Vector3(0, 0, -0.07) }, // creeping while the knob turns
      { t: rel, p: follow(sRel), v: vRel.multiplyScalar(0.7) }, // following the knob inward (the hand lets go here, so the reach may start to open)
      { t: T, p: v(ENTRY_END), v: vEnd }, // through the doorway, walking
    ];
    // distance travelled (for the step rhythm), and the cruise speed for scaling the walking offset
    this.dist = new Float32Array(this.N + 1);
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    this.posAt(0, a);
    for (let i = 1; i <= this.N; i++) { this.posAt((i / this.N) * T, b); this.dist[i] = this.dist[i - 1] + b.distanceTo(a); a.copy(b); }
    this.length = this.dist[this.N];
    this.cruise = WALK.length / WALK.duration;
    // gaze keys: the door, its knob side, the knob and hand, the opening, the walk's first gaze
    const look: [number, V3][] = [
      [0, MERRY_CAMERA.porch.look],
      [A * 0.62, [DX - 0.12, 1.2, PORCH.z0]],
      [A + R * 0.45, MERRY_CAMERA.knob.look],
      // during the push the eyes stay on the hand and knob as they travel with the door (not on bare wood)
      [A + R + 0.5, ((kn: V3): V3 => [kn[0] + 0.05, kn[1] + 0.02, kn[2] - 0.12])(knobWorld(doorState(0.55)))],
      [rel + 0.7, [DX - 0.45, 1.3, ROOM.z1 - 1.8]], // through the widening gap on the latch side (the leaf swings away on the right)
    ];
    this.gt = [...look.map((l) => l[0]), T];
    this.gd = look.map(([t, l]) => v(l).sub(this.posAt(t, new THREE.Vector3())).normalize());
    this.gd.push(WALK.dirAt(0, new THREE.Vector3()));
    // C1 tangents (finite differences), zero at both ends (the walk's gaze starts with zero turning speed)
    this.gm = this.gd.map((_, i) => (i === 0 || i === this.gd.length - 1 ? new THREE.Vector3() : this.gd[i + 1].clone().sub(this.gd[i - 1]).divideScalar(this.gt[i + 1] - this.gt[i - 1])));
  }

  posAt(t: number, out: THREE.Vector3): THREE.Vector3 {
    const K = this.keys; let i = 0;
    const tt = Math.min(K[K.length - 1].t, Math.max(0, t));
    while (i < K.length - 2 && tt > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], d = b.t - a.t, x = (tt - a.t) / d, x2 = x * x, x3 = x2 * x;
    return out.copy(a.p).multiplyScalar(2 * x3 - 3 * x2 + 1).addScaledVector(a.v, (x3 - 2 * x2 + x) * d).addScaledVector(b.p, -2 * x3 + 3 * x2).addScaledVector(b.v, (x3 - x2) * d);
  }
  speedAt(t: number): number { const h = 1e-3, a = this.posAt(t - h, new THREE.Vector3()), b = this.posAt(t + h, new THREE.Vector3()); return a.distanceTo(b) / (Math.min(t + h, ENTRANCE_DURATION) - Math.max(0, t - h)); }
  walked(t: number): number { const x = Math.min(1, Math.max(0, t / ENTRANCE_DURATION)) * this.N, i = Math.min(this.N - 1, Math.floor(x)); return this.dist[i] + (this.dist[i + 1] - this.dist[i]) * (x - i); }
  dirAt(t: number, out: THREE.Vector3): THREE.Vector3 {
    const g = this.gt; let i = 0;
    while (i < g.length - 2 && t > g[i + 1]) i++;
    const h = g[i + 1] - g[i], x = Math.min(1, Math.max(0, (t - g[i]) / h)), x2 = x * x, x3 = x2 * x;
    return out.copy(this.gd[i]).multiplyScalar(2 * x3 - 3 * x2 + 1).addScaledVector(this.gm[i], (x3 - 2 * x2 + x) * h)
      .addScaledVector(this.gd[i + 1], -2 * x3 + 3 * x2).addScaledVector(this.gm[i + 1], (x3 - x2) * h).normalize();
  }
  /** Walking offset: the same step rhythm as the walk, phased so it is exactly zero at the hand-over. */
  offset(t: number): number {
    const s = Math.min(1, this.speedAt(t) / this.cruise);
    return Math.sin(((this.walked(t) - this.length) / MERRY_WALK.bob.step) * Math.PI * 2) * MERRY_WALK.bob.amp * s * s;
  }
}
export const ENTRANCE = new EntranceRoute();
/** Seconds since the entrance began for (beat, k), or -1 outside it. */
export function entranceTime(beat: Beat, k: number): number {
  if (beat === 'approachDoor') return k * ENT_T.approach;
  if (beat === 'reachKnob') return ENT_T.approach + k * ENT_T.reach;
  if (beat === 'openDoor') return ENT_T.approach + ENT_T.reach + k * ENT_T.open;
  return -1;
}

/** Walking offset (m, vertical) at time fraction u: rises and falls once per step, scaled by speed. */
export function walkOffset(u: number): number {
  const cruise = WALK.length / WALK.duration;
  const s = Math.min(1, WALK.speedAt(u) / cruise);
  return Math.sin((WALK.walked(u) / MERRY_WALK.bob.step) * Math.PI * 2) * MERRY_WALK.bob.amp * s * s;
}

/** Sitting down onto the cushion, continuing the walk's last motion: horizontal travel is a Hermite curve that
 *  starts with the walk's final velocity and comes to rest over the seat; the eye drops with a small forward
 *  lean, dips slightly below its seated height, rises back a little and makes a small settling adjustment. */
function sitMotion(k: number, out: CameraPose): CameraPose {
  const p0 = WALK.path.getPointAt(1, new THREE.Vector3()), p1 = v(SEAT);
  const m0 = WALK.velocityAt(1, new THREE.Vector3()).multiplyScalar(MERRY_BEATS.sit);
  const t = Math.min(1, Math.max(0, k)), t2 = t * t, t3 = t2 * t;
  out.pos.set(0, 0, 0).addScaledVector(p0, 2 * t3 - 3 * t2 + 1).addScaledVector(m0, t3 - 2 * t2 + t).addScaledVector(p1, -2 * t3 + 3 * t2);
  const h = ease((k - 0.08) / 0.62);
  out.pos.y = EYE.stand + (EYE.seated - EYE.stand) * h;
  out.pos.y += -0.05 * Math.sin(Math.PI * win(k, 0.45, 0.8)) + 0.01 * Math.sin(Math.PI * win(k, 0.76, 0.96)); // uneven dip
  const fwd = v(FIRE_LOOK).sub(p1).setY(0).normalize();
  out.pos.addScaledVector(fwd, 0.06 * Math.sin(Math.PI * win(k, 0.15, 0.85))); // lean while lowering
  out.pos.x += 0.016 * Math.sin(Math.PI * win(k, 0.72, 1)); // settling shift
  const startLook = p0.clone().addScaledVector(WALK.dirAt(1, new THREE.Vector3()), 2);
  out.look.lerpVectors(startLook, v(FIRE_LOOK), ease(k / 0.85));
  out.look.y -= 0.1 * Math.sin(Math.PI * win(k, 0.15, 0.75)); // head dips with the lean
  return out;
}

const C = MERRY_CAMERA;
const mix = (a: CamKey, b: CamKey, e: number, out: CameraPose): CameraPose => {
  out.pos.lerpVectors(v(a.pos), v(b.pos), e);
  out.look.lerpVectors(v(a.look), v(b.look), e);
  return out;
};

/** Idle breathing and small gaze shifts while the camera waits (tiny, Q118: occasional small gaze shifts). */
function idle(out: CameraPose, time: number, amount: number): void {
  if (amount <= 0) return;
  out.pos.y += Math.sin(time * 1.3) * 0.003 * amount;
  out.look.x += (Math.sin(time * 0.23) * 0.05 + Math.sin(time * 0.071 + 1) * 0.06) * amount;
  out.look.y += Math.sin(time * 0.17 + 2) * 0.025 * amount;
}

/** Ending: a fire-tending gesture every `period` seconds (first at `first`), lasting `poke`; the guest leans in
 *  for it (the same lean as the poke beat), so the short placeholder arm reaches. */
export const ENDING = { period: 15, first: 6, poke: 4.2 } as const;
/** 0..1 lean into the ending's fire-tending gesture at `t` seconds into the ending. */
export function endingLean(t: number): number {
  const ph = t - ENDING.first, c = ph >= 0 ? ph % ENDING.period : -1;
  if (c < 0 || c >= ENDING.poke) return 0;
  const kk = c / ENDING.poke;
  return ease(kk / 0.22) * (1 - ease((kk - 0.8) / 0.2));
}

/** Camera for (beat, k). `time` drives idle motion; `t` is seconds into the beat (the ending's gestures). */
export function cameraFor(beat: Beat, k: number, time: number, reduced: boolean, out: CameraPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fade: 0 }, t = 0): CameraPose {
  out.fade = 0;
  if (reduced) return reducedCamera(beat, k, out);
  switch (beat) {
    case 'intro': mix(C.porch, C.porch, 0, out); idle(out, time, 0.25); break;
    case 'approachDoor': case 'reachKnob': case 'openDoor': {
      const te = entranceTime(beat, k);
      ENTRANCE.posAt(te, out.pos);
      out.look.copy(out.pos).addScaledVector(ENTRANCE.dirAt(te, new THREE.Vector3()), 2);
      const bob = ENTRANCE.offset(te);
      out.pos.y += bob; out.look.y += bob;
      break;
    }
    case 'walk': {
      WALK.posAtU(k, out.pos);
      const d = WALK.dirAt(k, new THREE.Vector3());
      out.look.copy(out.pos).addScaledVector(d, 2);
      out.pos.y += walkOffset(k);
      out.look.y += walkOffset(k);
      break;
    }
    case 'sit': sitMotion(k, out); break;
    case 'watch': mix(C.seated, C.seated, 0, out); idle(out, time, Math.sin(Math.PI * k) * 0.4); break;
    case 'pokerReach': mix(C.seated, C.pokerLook, ease(k / 0.7), out); break;
    case 'poke': mix(C.pokerLook, C.pokeLean, ease(k / 0.55), out); break;
    case 'pokerLower': {
      // withdraw upright, attention shifts left to the gift on its footstool
      const a = mix(C.pokeLean, C.giftLook, ease((k - 0.15) / 0.85), out);
      a.look.y += 0.05 * Math.sin(Math.PI * k);
      break;
    }
    case 'twinkle': mix(C.giftLook, C.giftLook, 0, out); break;
    case 'awaitPickup': mix(C.giftLook, C.giftLook, 0, out); idle(out, time, 0.3); break;
    case 'lean': mix(C.giftLook, C.lean, ease(k), out); break;
    case 'grip': mix(C.lean, C.lean, 0, out); break;
    case 'lift': mix(C.lean, C.hold, ease((k - 0.12) / 0.88), out); break; // sit back upright, turn toward the hearth
    case 'untie': case 'openLid': case 'awaitEnvelope': mix(C.hold, C.hold, 0, out); if (beat === 'awaitEnvelope') idle(out, time, 0.2); break;
    case 'flight': {
      // a small startle as the envelope escapes, then a calm look up toward the mantel (no tracking)
      const jerk = Math.sin(Math.PI * win(k, 0.03, 0.2));
      mix(C.hold, C.reading, ease((k - 0.05) / 0.5), out);
      out.look.y += 0.25 * jerk;
      out.pos.y += 0.018 * jerk;
      break;
    }
    case 'extract': case 'unfold': case 'arrive': case 'reading': mix(C.reading, C.reading, 0, out); break;
    case 'lower': mix(C.reading, C.ending, ease((k - 0.3) / 0.7), out); break;
    case 'ending': {
      const l = endingLean(t);
      out.pos.lerpVectors(v(C.ending.pos), v(C.pokeLean.pos), l);
      out.look.lerpVectors(v(C.ending.look), v(C.pokeLean.look), l * 0.6);
      idle(out, time, 1 - l);
      break;
    }
  }
  return out;
}

/** Reduced motion: calmer held shots joined by short fades instead of travelling; the same destinations and
 *  interactions (doors and objects still act), no walking offset. */
function reducedCamera(beat: Beat, k: number, out: CameraPose): CameraPose {
  const room: CamKey = { pos: [-1.5, EYE.stand, 0.6], look: [TREE.x + 0.4, 1.1, TREE.z] };
  const shot: Record<Beat, CamKey> = {
    intro: C.porch, approachDoor: C.porch, reachKnob: C.knob, openDoor: C.knob, walk: room, sit: C.seated, watch: C.seated,
    pokerReach: C.pokerLook, poke: C.pokeLean, pokerLower: C.giftLook, twinkle: C.giftLook, awaitPickup: C.giftLook, lean: C.lean,
    grip: C.lean, lift: C.hold, untie: C.hold, openLid: C.hold, awaitEnvelope: C.hold, flight: C.reading, extract: C.reading,
    unfold: C.reading, arrive: C.reading, reading: C.reading, lower: C.ending, ending: C.ending,
  };
  mix(shot[beat], shot[beat], 0, out);
  const cut: Beat[] = ['reachKnob', 'walk', 'sit', 'pokerReach', 'poke', 'pokerLower', 'lean', 'lift', 'flight', 'lower'];
  if (cut.includes(beat)) out.fade = k < 0.12 ? 1 - k / 0.12 : 0; // each shot fades in at its beat's start
  return out;
}
