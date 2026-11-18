// Hands component: object contact for a box held from its sides (configuration, contact field, grip solve
// and the reach-grip-lift-hold-lower-release timeline). Hand motion and object configuration are separate:
// everything object-specific is in InteractionConfig; the solve adapts the same hand rig to it.
//
// Grip solve (once per configuration, on the real skinned vertices):
//   1. Each hand is oriented on its side face (back of the hand outward, fingers leaning back by fingerTilt)
//      with the palm centre at the configured point.
//   2. The wrist is moved along the face normal until the palm's deepest vertex overlaps the box by the target
//      squeeze (skin compression, ~1 mm): the palm touches without sinking in.
//   3. Each finger closes (bisection on its curl) until its deepest vertex reaches the same overlap, plus the
//      finger's own offset: flat fingers rest on the face, fingers that overhang an edge curl over it.
//   4. The thumb closes towards the box the same way.
// Timeline: while gripping, both hands are placed relative to the box every frame (attached), so the box and
// the hands cannot slide against each other; the grip closes before the lift starts; the fingers open only
// after the box is back on the table.
import * as THREE from 'three';
import type { V3 } from './anatomy';
import { MonotoneTrack, keyToArray, targetFromArray, targetToKey, type BoxPose, type Clip, type SceneFrame } from './clips';
import { CHAIN_PALM } from './mesh';
import { lerpPose, type HandPose, type ThumbPose } from './pose';
import { FINGERS } from './anatomy';
import type { ArmTarget, Side } from './skeleton';
import { skinnedPositions, type Hands } from './hands';

// ------------------------------------------------------------------------------------------ configuration

export interface BoxConfig {
  /** Width (x), height (y), depth (z), metres. */
  size: V3;
  /** Base centre on the table (body frame x, z). */
  position: [number, number];
  /** Rotation about the vertical (degrees). */
  yaw: number;
}

export interface GripTarget {
  /** Palm centre height on the side face (0 = base, 1 = top). */
  height: number;
  /** Palm centre distance from the front face (0 = front edge, 1 = back edge). */
  depth: number;
  /** Fingers lean back from vertical by this many degrees. */
  fingerTilt: number;
  /** Extra gap per finger (index, middle, ring, little), metres: + = lighter touch, - = presses harder. */
  fingerOffsets: [number, number, number, number];
  thumbOffset: number;
}

export interface TableConfig { y: number; halfWidth: number; front: number; back: number }

/** Durations of the phases (seconds), from reference B; `scale` stretches them all. */
export interface BoxTiming { rest: number; reach: number; contact: number; grip: number; lift: number; hold: number; lower: number; settle: number; release: number; back: number; scale: number }

export interface InteractionConfig {
  box: BoxConfig;
  table: TableConfig;
  grip: { left: GripTarget; right: GripTarget };
  /** Pre-contact distance from each face (m). */
  standoff: number;
  /** Skin overlap at contact (m): ~1 mm reads as touching without visible sinking. */
  squeeze: number;
  /** Lift: up, and drawn towards the viewer (m). */
  lift: number;
  liftToward: number;
  timing: BoxTiming;
}

const GRIP: GripTarget = { height: 0.45, depth: 0.05, fingerTilt: 58, fingerOffsets: [0, 0, 0, 0], thumbOffset: 0 };

/** Reference B timing: rest 0-0.9 s, reach 0.9-2.0, contact 2.0-2.35, grip 2.35-3.0, lift 3.0-3.75, hold
 *  3.75-5.9, lower 5.9-6.8, settle 6.8-7.3, release 7.3-8.0; the return (8.0-9.2) is inferred. */
export const BOX_TIMING: BoxTiming = { rest: 0.9, reach: 1.1, contact: 0.35, grip: 0.65, lift: 0.75, hold: 2.15, lower: 0.9, settle: 0.5, release: 0.7, back: 1.2, scale: 1 };

/** Seated at a table: eye 0.46 m above the table top; a gift-sized box (22 x 16 x 18 cm, the production
 *  gift's scale) 0.43 m ahead. */
export const INTERACTION_DEFAULT: InteractionConfig = {
  box: { size: [0.22, 0.16, 0.18], position: [0, -0.43], yaw: 0 },
  table: { y: -0.46, halfWidth: 0.6, front: -0.2, back: -0.95 },
  grip: { left: { ...GRIP }, right: { ...GRIP } },
  standoff: 0.05,
  squeeze: 0.001,
  lift: 0.17,
  liftToward: 0.05,
  timing: { ...BOX_TIMING },
};

export function cloneConfig(c: InteractionConfig): InteractionConfig {
  return JSON.parse(JSON.stringify(c)) as InteractionConfig;
}

// ------------------------------------------------------------------------------------------ fields

export function boxRestPose(c: InteractionConfig): BoxPose {
  return { pos: new THREE.Vector3(c.box.position[0], c.table.y, c.box.position[1]), quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (c.box.yaw * Math.PI) / 180) };
}

/** Signed distance to the box (box-local point; origin at the base centre). */
export function boxSdf(size: V3, p: THREE.Vector3, round = 0.003): number {
  const qx = Math.abs(p.x) - size[0] / 2 + round, qy = Math.abs(p.y - size[1] / 2) - size[1] / 2 + round, qz = Math.abs(p.z) - size[2] / 2 + round;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - round;
}

/** Penetration (m, > 0 inside) of a sphere at a body-frame point: the same contract as src/hands/rig.ts
 *  ContactField, so the existing journeys can use this box. */
export type ContactField = (p: THREE.Vector3, r: number) => number;
export function boxContactField(size: V3, pose: BoxPose): ContactField {
  const inv = new THREE.Matrix4().compose(pose.pos, pose.quat, new THREE.Vector3(1, 1, 1)).invert();
  const l = new THREE.Vector3();
  return (p, r) => r - boxSdf(size, l.copy(p).applyMatrix4(inv));
}
/** Table top as a field (only above its footprint). */
export function tableContactField(t: TableConfig): ContactField {
  return (p, r) => (Math.abs(p.x) <= t.halfWidth && p.z <= t.front && p.z >= t.back ? r - (p.y - t.y) : -1);
}

// ------------------------------------------------------------------------------------------ measuring the mesh

/** Vertex index lists of one arm's skin by contact group: 0..3 fingers, 4 thumb beyond its knuckle (MCP),
 *  5 palm, thenar, thumb base and distal forearm (the fleshy part that lies flat on a face). */
export function chainVertices(h: Hands): number[][] {
  const g = h.right.skin.geometry, ch = g.getAttribute('aChain'), by = g.getAttribute('aBindY'), pos = g.getAttribute('position');
  const thumb = h.right.field.chains[4];
  const mcp = thumb.segs[2].a, dir = thumb.segs[2].b.clone().sub(mcp).normalize();
  const out: number[][] = [[], [], [], [], [], []];
  const p = new THREE.Vector3();
  for (let i = 0; i < ch.count; i++) {
    let c = ch.getX(i);
    if (c === CHAIN_PALM && by.getX(i) < h.anatomy.fore * 0.45) continue; // only the distal forearm can reach a held object
    if (c === 4 && p.fromBufferAttribute(pos, i).sub(mcp).dot(dir) < -0.004) c = CHAIN_PALM;
    out[c].push(i);
  }
  return out;
}

/** Skinned positions of an arm's vertices in the BODY frame (the hands group's local frame). */
export function bodyPositions(h: Hands, side: Side, verts: number[], out: number[] = []): number[] {
  const set = new Set(verts);
  skinnedPositions(h.arm(side).skin, (i) => set.has(i), out);
  const inv = new THREE.Matrix4().copy(h.group.matrixWorld).invert();
  const v = new THREE.Vector3();
  for (let i = 0; i < out.length; i += 3) { v.set(out[i], out[i + 1], out[i + 2]).applyMatrix4(inv); out[i] = v.x; out[i + 1] = v.y; out[i + 2] = v.z; }
  return out;
}

/** Skinned sleeve positions of an arm in the BODY frame (the cloth counts for table and box clearance). */
export function sleevePositions(h: Hands, side: Side): number[] {
  const out = skinnedPositions(h.arm(side).sleeve);
  const inv = new THREE.Matrix4().copy(h.group.matrixWorld).invert();
  const v = new THREE.Vector3();
  for (let i = 0; i < out.length; i += 3) { v.set(out[i], out[i + 1], out[i + 2]).applyMatrix4(inv); out[i] = v.x; out[i + 1] = v.y; out[i + 2] = v.z; }
  return out;
}

/** Deepest penetration (m) of a set of points into a field (negative = clear by that much). */
export function deepest(points: number[], field: ContactField): number {
  let m = -Infinity;
  const p = new THREE.Vector3();
  for (let i = 0; i < points.length; i += 3) m = Math.max(m, field(p.set(points[i], points[i + 1], points[i + 2]), 0));
  return m;
}

/** Palm centre on the palmar skin, in the right hand's bone frame (mirror x for the left). */
export function palmCentre(h: Hands): THREE.Vector3 {
  const g = h.right.skin.geometry, pos = g.getAttribute('position'), nrm = g.getAttribute('normal'), ch = g.getAttribute('aChain');
  const F = h.anatomy.fore, acc = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) - F;
    if (ch.getX(i) !== CHAIN_PALM || nrm.getZ(i) > -0.8 || y < 0.04 || y > 0.07 || Math.abs(pos.getX(i)) > 0.015) continue;
    acc.add(new THREE.Vector3(pos.getX(i), y, pos.getZ(i)));
    n++;
  }
  return n ? acc.divideScalar(n) : new THREE.Vector3(0, 0.055, -0.016);
}

// ------------------------------------------------------------------------------------------ grip solve

export interface GripReport {
  palm: number;
  /** How far the palm was raised above its configured height to clear the table (m). */
  raised: number;
  /** Finger lean used (deg): the configured one unless a wrist limit required a nudge (up to +-16 deg). */
  tilt: number;
  /** Palm distance from the front edge used (fraction of depth): moved back only if the lean was not enough. */
  depth: number;
  /** Per finger (index..little) and thumb: closing amount used, and deepest overlap (m; ~squeeze = touching). */
  close: number[];
  overlap: number[];
  touching: boolean[];
  twistClamp: number;
  wristClamp: number;
}

export interface GripSolution {
  side: Side;
  /** Contact placement in the box frame (standoff 0). */
  wrist: THREE.Vector3;
  fingers: THREE.Vector3;
  back: THREE.Vector3;
  contact: HandPose;
  open: HandPose;
  report: GripReport;
}

/** Thumb lifted back off the palm plane (clear of the face), and wrapped towards the box. */
/** Thumb opened forward and round the front edge (clear of both faces), and swept back onto the front face. */
const THUMB_OPEN: ThumbPose = { cmcFlex: -18, cmcAbd: 8, cmcRoll: 6, mcp: 2, ip: -4 };
const THUMB_WRAP: ThumbPose = { cmcFlex: 40, cmcAbd: 52, cmcRoll: 26, mcp: 30, ip: 30 };
/** Further open, for boxes where THUMB_OPEN would already touch the front face. */
const THUMB_WIDE: ThumbPose = { cmcFlex: -32, cmcAbd: -10, cmcRoll: 0, mcp: 0, ip: -8 };
/** Grip spread: fingers close together on the face (+ towards the thumb). */
const GRIP_ABD = [-4, 0, 3, 6];

/** A finger's closing path for the grip: from a lifted, gently arched finger (knuckle hyperextended) to a
 *  wrapping curl. On a flat face the pad touches while the middle of the finger arches; a finger that overhangs
 *  an edge curls round it. */
export function gripFinger(k: number): { mcp: number; pip: number; dip: number } {
  return { mcp: -22 + k * 92, pip: 20 + k * 62, dip: 12 + k * 46 };
}

function openPose(): HandPose {
  const f = (i: number) => ({ ...gripFinger(0), abd: GRIP_ABD[i] });
  return { index: f(0), middle: f(1), ring: f(2), little: f(3), thumb: { ...THUMB_OPEN } };
}

/** Place one hand on its face in the box frame (orientation and palm point; standoff along the normal). */
export function gripPlacement(c: InteractionConfig, side: Side, palm: THREE.Vector3, standoff = 0, tilt?: number, depth?: number): { wrist: THREE.Vector3; fingers: THREE.Vector3; back: THREE.Vector3 } {
  const g = side > 0 ? c.grip.right : c.grip.left;
  const [w, h, d] = c.box.size;
  const a = ((tilt ?? g.fingerTilt) * Math.PI) / 180;
  const fingers = new THREE.Vector3(0, Math.cos(a), -Math.sin(a));
  const back = new THREE.Vector3(side, 0, 0);
  const x = new THREE.Vector3().crossVectors(fingers, back);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, fingers, back));
  const pl = new THREE.Vector3(palm.x * side, palm.y, palm.z).applyQuaternion(q);
  const point = new THREE.Vector3(side * (w / 2 + standoff), h * g.height, d / 2 - d * (depth ?? g.depth));
  return { wrist: point.sub(pl), fingers, back };
}

const toBody = (pose: BoxPose, p: THREE.Vector3): THREE.Vector3 => p.clone().applyQuaternion(pose.quat).add(pose.pos);
const dirToBody = (pose: BoxPose, v: THREE.Vector3): THREE.Vector3 => v.clone().applyQuaternion(pose.quat);

/** Body-frame target of a hand attached to the box (`standoff` along the face normal). */
export function attachedTarget(s: GripSolution, box: BoxPose, standoff: number, pose: HandPose): ArmTarget {
  const wl = s.wrist.clone().add(new THREE.Vector3(s.side * standoff, 0, 0));
  return { wrist: toBody(box, wl), fingers: dirToBody(box, s.fingers), back: dirToBody(box, s.back), pose };
}

/** Solve one hand's grip against the box at rest (uses and leaves the rig posed). */
export function solveGrip(h: Hands, c: InteractionConfig, side: Side, chains = chainVertices(h)): GripSolution {
  const box = boxRestPose(c);
  const field = boxContactField(c.box.size, box);
  const arm = h.arm(side);
  const g = side > 0 ? c.grip.right : c.grip.left;
  const palmPt = palmCentre(h);
  const pose = openPose();
  let openThumb: ThumbPose = { ...THUMB_OPEN };
  // lifted, including the hold's sway extremes (see BoxTimeline.boxAt)
  const liftPos = box.pos.clone().add(new THREE.Vector3(0, c.lift, c.liftToward));
  const sway = (pitch: number): BoxPose => ({ pos: liftPos.clone(), quat: box.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, -SWAY.roll))) });
  const clampAt = (tilt: number, depth = g.depth): number => {
    let worst = 0;
    // poses in contact count fully; the hovering pre-contact pose at half weight (nothing touches there)
    for (const [so, bp, pole, w] of [[0, box, h.poleLow(side), 1], [c.standoff, box, h.poleLow(side), 0.5], [0, sway(SWAY.pitch), h.poleLift(side), 1], [0, sway(-SWAY.pitch), h.poleLift(side), 1]] as const) {
      const p = gripPlacement(c, side, palmPt, so, tilt, depth);
      arm.skeleton.solve({ wrist: toBody(bp, p.wrist), fingers: dirToBody(bp, p.fingers), back: dirToBody(bp, p.back), pose }, h.shoulder(side), pole);
      worst = Math.max(worst, w * Math.max(arm.skeleton.report.wristClamp, arm.skeleton.report.twistClamp));
    }
    return worst;
  };
  // 1. finger lean: the configured value, or the nearest within +-16 deg that keeps the wrist inside its
  //    limits on the face and with the box lifted and swaying (the hovering pre-contact pose counts half)
  //    if no lean is enough, the palm also moves back along the face (4 or 8 cm), which changes the forearm's angle
  let tilt = g.fingerTilt, depth = g.depth, best = clampAt(tilt, depth);
  for (const dd of [0, 0.04 / c.box.size[2], 0.08 / c.box.size[2]]) {
    if (best < 0.05) break;
    for (const dt of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10, 12, -12, 14, -14, 16, -16]) {
      if (best < 0.05) break;
      const cl = clampAt(g.fingerTilt + dt, g.depth + dd);
      if (cl < best - 0.05) { best = cl; tilt = g.fingerTilt + dt; depth = g.depth + dd; }
    }
  }
  const place = gripPlacement(c, side, palmPt, 0, tilt, depth);
  const target = (): ArmTarget => ({ wrist: toBody(box, place.wrist), fingers: dirToBody(box, place.fingers), back: dirToBody(box, place.back), pose });
  const solve = (): void => { arm.skeleton.solve(target(), h.shoulder(side), h.poleLow(side)); h.group.updateMatrixWorld(true); };
  const pen = (verts: number[]): number => deepest(bodyPositions(h, side, verts), field);
  // 2. palm onto the face; on a low box the hand is raised until its heel clears the table (2 mm)
  const n = new THREE.Vector3(side, 0, 0);
  const table = tableContactField(c.table);
  let palm = 0, raised = 0;
  for (let it = 0; it < 6; it++) {
    solve();
    palm = pen(chains[CHAIN_PALM]);
    place.wrist.addScaledVector(n, palm - c.squeeze);
    const low = Math.max(deepest(bodyPositions(h, side, chains.flat()), table), deepest(sleevePositions(h, side), table));
    if (low > -0.002) { const up = Math.min(low + 0.003, c.box.size[1] * 0.4 - raised); place.wrist.y += up; raised += up; }
  }
  // the open thumb must start clear of the faces (3 mm short of contact), and the palm must touch: open the thumb
  // further if needed, settle the palm again (the thumb's base is palm flesh), and repeat once
  const goalT = c.squeeze - g.thumbOffset;
  const setOpen = (u: number): void => { pose.thumb = lerpPose({ ...pose, thumb: THUMB_OPEN }, { ...pose, thumb: THUMB_WIDE }, u).thumb; arm.skeleton.applyPose(pose); h.group.updateMatrixWorld(true); };
  for (let round = 0; round < 2; round++) {
    solve();
    for (let u = 0; u <= 1.0001; u += 0.1) { setOpen(Math.min(1, u)); if (pen(chains[4]) <= goalT - 0.003) break; }
    openThumb = { ...pose.thumb };
    for (let it = 0; it < 3; it++) {
      solve();
      palm = pen(chains[CHAIN_PALM]);
      place.wrist.addScaledVector(n, palm - c.squeeze);
    }
  }
  solve();
  palm = pen(chains[CHAIN_PALM]);
  // 3. fingers close until touching (bisection on curl)
  const close: number[] = [], overlap: number[] = [], touching: boolean[] = [];
  const setFinger = (i: number, k: number): void => { pose[FINGERS[i]] = { ...gripFinger(k), abd: pose[FINGERS[i]].abd }; };
  const bisect = (apply: (k: number) => void, verts: number[], goal: number, lo: number, hi: number): [number, number] => {
    apply(lo); arm.skeleton.applyPose(pose); h.group.updateMatrixWorld(true);
    const p0 = pen(verts);
    if (p0 >= goal) return [lo, p0];
    apply(hi); arm.skeleton.applyPose(pose); h.group.updateMatrixWorld(true);
    const p1 = pen(verts);
    if (p1 <= goal) return [hi, p1];
    for (let it = 0; it < 16; it++) {
      const m = (lo + hi) / 2;
      apply(m); arm.skeleton.applyPose(pose); h.group.updateMatrixWorld(true);
      if (pen(verts) > goal) hi = m; else lo = m;
    }
    apply(lo); arm.skeleton.applyPose(pose); h.group.updateMatrixWorld(true);
    return [lo, pen(verts)];
  };
  for (let i = 0; i < 4; i++) {
    const goal = c.squeeze - g.fingerOffsets[i];
    const [k, p] = bisect((x) => setFinger(i, x), chains[i], goal, 0, 1);
    close.push(k); overlap.push(p); touching.push(Math.abs(p - goal) < 0.0012);
  }
  {
    // the thumb closes until it touches; the thenar pad at its base moves with it, so the closing also stops
    // before the palm group sinks more than 0.5 mm past its own contact
    const goal = c.squeeze - g.thumbOffset, palmLimit = palm + 0.0003;
    const setThumb = (x: number): void => { pose.thumb = lerpPose({ ...pose, thumb: openThumb }, { ...pose, thumb: THUMB_WRAP }, x).thumb; arm.skeleton.applyPose(pose); h.group.updateMatrixWorld(true); };
    const excess = (x: number): number => { setThumb(x); return Math.max(pen(chains[4]) - goal, pen(chains[CHAIN_PALM]) - palmLimit); };
    let lo = 0, hi = 1;
    if (excess(lo) > 0) hi = lo; else if (excess(hi) <= 0) lo = hi;
    else for (let it = 0; it < 16; it++) { const mid = (lo + hi) / 2; if (excess(mid) > 0) hi = mid; else lo = mid; }
    setThumb(lo);
    const p = pen(chains[4]);
    close.push(lo); overlap.push(p); touching.push(Math.abs(p - goal) < 0.0012);
  }
  const r = arm.skeleton.report;
  return {
    side, wrist: place.wrist.clone(), fingers: place.fingers.clone(), back: place.back.clone(),
    contact: JSON.parse(JSON.stringify(pose)) as HandPose, open: { ...openPose(), thumb: openThumb },
    report: { palm, raised, tilt, depth, close, overlap, touching, twistClamp: r.twistClamp, wristClamp: r.wristClamp },
  };
}

// ------------------------------------------------------------------------------------------ the timeline

export interface BoxPhases { rest: number; near: number; contact: number; gripped: number; lifted: number; holdEnd: number; lowered: number; releaseStart: number; released: number; end: number }

export function phases(t: BoxTiming): BoxPhases {
  const s = t.scale;
  let x = 0;
  const at = (d: number): number => (x += d * s);
  const rest = at(t.rest), near = at(t.reach), contact = at(t.contact), gripped = at(t.grip), lifted = at(t.lift), holdEnd = at(t.hold), lowered = at(t.lower), releaseStart = at(t.settle), released = at(t.release), end = at(t.back);
  return { rest, near, contact, gripped, lifted, holdEnd, lowered, releaseStart, released, end };
}

const ease = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const easeSettle = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return 1 - (1 - t) ** 3 * (1 + 3 * t); };

/** The held box's gentle sway (radians of pitch and roll at its peak). */
export const SWAY = { pitch: 0.02, roll: 0.018 };

/** Approach/return waypoint offsets (m): beside the face, in front of the front corner, and the lift off the
 *  table. Exported so a review can tune them; the defaults keep every configuration in the tests clear. */
export const WAY = { side: 0.05, up: 0.05, frontSide: 0.07, frontUp: 0.07, liftOut: 0.05 };

/** The whole box interaction as one timeline; named clips are windows of it. */
export class BoxTimeline implements Clip {
  readonly name = 'fullSequence';
  readonly source = 'reference B 0.00-8.00 s (return to rest after 8.0 s inferred)';
  readonly duration: number;
  readonly window: [number, number];
  readonly ph: BoxPhases;
  readonly rest: BoxPose;
  private approach: Record<'L' | 'R', MonotoneTrack>;
  private back: Record<'L' | 'R', MonotoneTrack>;

  /** `resolve` maps a frame to what the rig can reach (library.reachable); waypoints pass through it. */
  constructor(readonly c: InteractionConfig, readonly restFrame: SceneFrame, readonly grip: { L: GripSolution; R: GripSolution }, resolve: (f: SceneFrame) => SceneFrame = (f) => f, readonly poles: { L: THREE.Vector3; R: THREE.Vector3; liftL?: THREE.Vector3; liftR?: THREE.Vector3 } | null = null) {
    this.ph = phases(c.timing);
    this.duration = this.ph.end;
    this.window = [0, this.duration];
    this.rest = boxRestPose(c);
    // approach and return paths: rest -> lifted off the table -> beside and above the face -> pre-contact
    const way = (side: 'L' | 'R'): ArmTarget[] => {
      const s = grip[side], from = restFrame[side];
      const lowPole = this.poles ? { pole: this.poles[side].clone() } : {};
      const pre = { ...attachedTarget(s, this.rest, c.standoff, s.open), ...lowPole };
      const wp = attachedTarget(s, this.rest, c.standoff + WAY.side, s.open);
      wp.wrist.y += WAY.up;
      // ... reached from in front of the box's front corner (box frame, so a turned box is respected)
      const front = attachedTarget(s, this.rest, c.standoff + WAY.frontSide, s.open);
      front.wrist.add(new THREE.Vector3(0, WAY.frontUp, c.box.size[2] * 0.7).applyQuaternion(this.rest.quat));
      const up = { ...from, wrist: from.wrist.clone().add(new THREE.Vector3(Math.sign(from.wrist.x) * WAY.liftOut, 0.1, 0.02)), ...lowPole };
      Object.assign(front, lowPole); Object.assign(wp, lowPole);
      return [{ ...from, ...lowPole }, up, front, wp, pre];
    };
    const wL = way('L'), wR = way('R');
    const resolved = wL.map((_, i) => resolve({ L: wL[i], R: wR[i], box: this.rest }));
    // the end points are exact (rest, and the attached pre-contact pose the grip phase starts from)
    const lastI = resolved.length - 1;
    resolved[0] = { L: wL[0], R: wR[0], box: this.rest };
    resolved[lastI] = { L: wL[lastI], R: wR[lastI], box: this.rest };
    const track = (side: 'L' | 'R', t0: number, t1: number, reverse: boolean): MonotoneTrack => {
      const keys = resolved.map((f) => f[side]);
      const ks = reverse ? [...keys].reverse() : keys;
      const fr = reverse ? [0, 0.3, 0.55, 0.78, 1] : [0, 0.22, 0.45, 0.7, 1];
      const times = fr.map((x) => t0 + (t1 - t0) * x);
      return new MonotoneTrack(times, ks.map((k) => keyToArray(targetToKey(k))));
    };
    // resample each path at 20 Hz through `resolve`, so it never asks the wrist for more than it can do
    // between waypoints either (the end points stay exact)
    const dense = (t0: number, t1: number, reverse: boolean): Record<'L' | 'R', MonotoneTrack> => {
      const raw = { L: track('L', t0, t1, reverse), R: track('R', t0, t1, reverse) };
      const n = Math.max(2, Math.round((t1 - t0) * 20) + 1), times: number[] = [], kl: number[][] = [], kr: number[][] = [];
      for (let i = 0; i < n; i++) {
        const t = t0 + ((t1 - t0) * i) / (n - 1);
        let f: SceneFrame = { L: targetFromArray(raw.L.at(t)), R: targetFromArray(raw.R.at(t)), box: this.rest };
        if (i > 0 && i < n - 1) f = resolve(f);
        times.push(t); kl.push(keyToArray(targetToKey(f.L))); kr.push(keyToArray(targetToKey(f.R)));
      }
      return { L: new MonotoneTrack(times, kl), R: new MonotoneTrack(times, kr) };
    };
    this.approach = dense(this.ph.rest, this.ph.near, false);
    this.back = dense(this.ph.released, this.ph.end, true);
  }

  /** Box pose at timeline time t. */
  boxAt(t: number): BoxPose {
    const p = this.ph, c = this.c;
    const lift = new THREE.Vector3(0, c.lift, c.liftToward);
    let k = 0, sway = 0;
    if (t >= p.gripped && t < p.lifted) k = ease((t - p.gripped) / (p.lifted - p.gripped));
    else if (t >= p.lifted && t < p.holdEnd) { k = 1; sway = Math.sin(Math.PI * (t - p.lifted) / (p.holdEnd - p.lifted)); }
    else if (t >= p.holdEnd && t < p.lowered) k = 1 - easeSettle((t - p.holdEnd) / (p.lowered - p.holdEnd));
    const pos = this.rest.pos.clone().addScaledVector(lift, k);
    pos.y += 0.006 * sway * Math.sin(((t - p.lifted) / 1.1) * Math.PI * 2);
    const quat = this.rest.quat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(SWAY.pitch * sway * Math.sin((t - p.lifted) * 2.2), 0, -SWAY.roll * sway)));
    return { pos, quat };
  }

  /** Elbow direction while attached: the working direction, lowering with the box's lift (the forearm steepens,
   *  so the wrist is not asked for more extension than it has). The hands stay locked to the box throughout. */
  poleAt(side: 'L' | 'R', t: number): THREE.Vector3 {
    const p = this.poles!, low = p[side].clone(), up = side === 'L' ? p.liftL : p.liftR;
    if (!up) return low;
    const lift = this.c.lift > 1e-6 ? (this.boxAt(t).pos.y - this.rest.pos.y) / this.c.lift : 0;
    return low.lerp(up, Math.min(1, Math.max(0, lift))).normalize();
  }

  /** Hand standoff and closing (0 open .. 1 contact pose) at time t, for a side. */
  gripState(t: number): { attached: boolean; standoff: number; close: number } {
    const p = this.ph, s0 = this.c.standoff;
    if (t < p.near || t > p.released) return { attached: false, standoff: s0, close: 0 };
    if (t < p.contact) return { attached: true, standoff: s0 * (1 - ease((t - p.near) / (p.contact - p.near))), close: 0 };
    if (t < p.gripped) return { attached: true, standoff: 0, close: ease((t - p.contact) / (p.gripped - p.contact)) };
    if (t < p.releaseStart) return { attached: true, standoff: 0, close: 1 };
    const open = p.releaseStart + (p.released - p.releaseStart) * 0.45;
    if (t < open) return { attached: true, standoff: 0, close: 1 - ease((t - p.releaseStart) / (open - p.releaseStart)) };
    return { attached: true, standoff: s0 * ease((t - open) / (p.released - open)), close: 0 };
  }

  sample(t: number): SceneFrame {
    const p = this.ph;
    const box = this.boxAt(t);
    const st = this.gripState(t);
    const hand = (side: 'L' | 'R'): ArmTarget => {
      const s = this.grip[side];
      if (st.attached) return { ...attachedTarget(s, box, st.standoff, lerpPose(s.open, s.contact, st.close)), ...(this.poles ? { pole: this.poleAt(side, t) } : {}) };
      if (t <= p.rest) return { ...this.restFrame[side], wrist: this.restFrame[side].wrist.clone() };
      if (t < p.near) return targetFromArray(this.approach[side].at(t));
      if (t < p.end) return targetFromArray(this.back[side].at(t));
      return { ...this.restFrame[side], wrist: this.restFrame[side].wrist.clone() };
    };
    return { L: hand('L'), R: hand('R'), box };
  }

  /** Named, independently replayable windows of the timeline. */
  clips(): Clip[] {
    const p = this.ph;
    const win = (name: string, a: number, b: number, source: string): Clip => ({ name, duration: b - a, source, window: [a, b], sample: (t) => this.sample(a + t) });
    return [
      win('reach', p.rest, p.near, 'reference B 0.90-2.00 s'),
      win('grip', p.near, p.gripped, 'reference B 2.00-3.00 s'),
      win('liftHold', p.gripped, p.holdEnd, 'reference B 3.00-5.90 s'),
      win('lowerRelease', p.holdEnd, p.released, 'reference B 5.90-8.00 s'),
      win('returnRest', p.released, p.end, 'inferred (reference B shows the hands resting on the box top instead, 8.25-9.75 s)'),
      this,
    ];
  }
}
