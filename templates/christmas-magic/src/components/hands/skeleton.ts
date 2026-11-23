// Hands component: the articulated skeleton of one arm, its bind layout, inverse kinematics and pose
// application. Independent of mesh and styling (tests run it without WebGL).
//
// Bones (20 per arm): upper (shoulder) > fore (elbow hinge) > twist (mid-forearm, a third of the forearm rotation)
// > wrist (a helper at the wrist joint: a third of the rotation and half the flexion/deviation) > hand (the last
// third of the rotation and the other half of the flexion/deviation) > index1..3, middle1..3, ring1..3, little1..3 (MCP, PIP, DIP) and
// thumb1..3 (CMC, MCP, IP). Spreading the rotation over three skin blends keeps linear blending from pinching
// the wrist or collapsing the forearm. The hand's world transform is unchanged.
//
// Local axes of every bone: +Y along the bone, +Z the back (dorsal) side, +X = Y x Z. Flexion is a rotation
// about -X (bends towards the palm side); rotations about Y and Z are mirrored for the left arm (side = -1).
import * as THREE from 'three';
import { ADULT_MALE, FINGERS, LIMITS, type Anatomy, type Finger, type V3 } from './anatomy';
import type { HandPose } from './pose';

export type Side = 1 | -1; // +1 right arm, -1 left arm
export type BoneName = 'upper' | 'fore' | 'twist' | 'wrist' | 'hand' | `${Finger | 'thumb'}${1 | 2 | 3}`;

export const BONE_NAMES: readonly BoneName[] = [
  'upper', 'fore', 'twist', 'wrist', 'hand',
  ...FINGERS.flatMap((f) => [`${f}1`, `${f}2`, `${f}3`] as BoneName[]),
  'thumb1', 'thumb2', 'thumb3',
];

const D2R = Math.PI / 180;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const qAxis = (axis: THREE.Vector3, deg: number): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(axis, deg * D2R);
const basisQ = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3): THREE.Quaternion => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));

/** Positive pronation turns the right forearm about its +Y axis by this sign (mirrored for the left). */
export const PRONATION_SIGN = -1;

export interface BindBone {
  name: BoneName;
  parent: BoneName | null;
  /** Local position relative to the parent (bind pose). */
  pos: THREE.Vector3;
  /** Local rest rotation relative to the parent. */
  rest: THREE.Quaternion;
}

/** Bone layout of one arm in its bind space (elbow at the origin, forearm along +Y). */
export function bindLayout(a: Anatomy = ADULT_MALE, side: Side = 1): BindBone[] {
  const m = (v: V3): THREE.Vector3 => new THREE.Vector3(v[0] * side, v[1], v[2]);
  const out: BindBone[] = [
    { name: 'upper', parent: null, pos: new THREE.Vector3(0, -a.upper, 0), rest: new THREE.Quaternion() },
    { name: 'fore', parent: 'upper', pos: new THREE.Vector3(0, a.upper, 0), rest: new THREE.Quaternion() },
    { name: 'twist', parent: 'fore', pos: new THREE.Vector3(0, a.fore / 2, 0), rest: new THREE.Quaternion() },
    { name: 'wrist', parent: 'twist', pos: new THREE.Vector3(0, a.fore / 2, 0), rest: new THREE.Quaternion() },
    { name: 'hand', parent: 'wrist', pos: new THREE.Vector3(0, 0, 0), rest: new THREE.Quaternion() },
  ];
  for (const f of FINGERS) {
    const s = a.fingers[f];
    out.push({ name: `${f}1`, parent: 'hand', pos: m(s.mcp), rest: qAxis(Z, s.bindAbd * side) });
    out.push({ name: `${f}2`, parent: `${f}1`, pos: new THREE.Vector3(0, s.len[0], 0), rest: new THREE.Quaternion() });
    out.push({ name: `${f}3`, parent: `${f}2`, pos: new THREE.Vector3(0, s.len[1], 0), rest: new THREE.Quaternion() });
  }
  const t = a.thumb;
  const ty = m(t.dir).normalize();
  const tz = m(t.nail).projectOnPlane(ty).normalize();
  const tx = new THREE.Vector3().crossVectors(ty, tz);
  out.push({ name: 'thumb1', parent: 'hand', pos: m(t.cmc), rest: basisQ(tx, ty, tz) });
  out.push({ name: 'thumb2', parent: 'thumb1', pos: new THREE.Vector3(0, t.len[0], 0), rest: new THREE.Quaternion() });
  out.push({ name: 'thumb3', parent: 'thumb2', pos: new THREE.Vector3(0, t.len[1], 0), rest: new THREE.Quaternion() });
  return out;
}

/** Bind-space world matrices of every bone (for mesh building and skin weights). */
export function bindWorld(layout: BindBone[]): Record<BoneName, THREE.Matrix4> {
  const out = {} as Record<BoneName, THREE.Matrix4>;
  for (const b of layout) {
    const local = new THREE.Matrix4().compose(b.pos, b.rest, new THREE.Vector3(1, 1, 1));
    out[b.name] = b.parent ? out[b.parent].clone().multiply(local) : local;
  }
  return out;
}

/** What a clip asks of one arm (container space). */
export interface ArmTarget {
  /** Wrist joint (hand bone origin). */
  wrist: THREE.Vector3;
  /** Direction the fingers point (hand +Y). */
  fingers: THREE.Vector3;
  /** Direction the back of the hand faces (hand +Z; orthogonalised against `fingers`). */
  back: THREE.Vector3;
  pose: HandPose;
  /** Elbow direction for this target (container space); the Hands body default is used when absent. */
  pole?: THREE.Vector3;
}

export interface SolveReport {
  /** Shoulder-to-wrist distance / full arm length (> 1: the target was out of reach and was clamped). */
  reach: number;
  elbow: number;
  /** Forearm rotation used (degrees, + pronation) and the amount clamped away by the limits. */
  twist: number;
  twistClamp: number;
  /** Wrist flexion and deviation used (degrees) and the amount clamped away. */
  wristFlex: number;
  wristDev: number;
  wristClamp: number;
}

/** One arm's skeleton. Bones are three.js Bones parented under `root` (the container's child). */
export class ArmSkeleton {
  readonly bones = {} as Record<BoneName, THREE.Bone>;
  readonly rest = {} as Record<BoneName, THREE.Quaternion>;
  readonly list: THREE.Bone[] = [];
  report: SolveReport = { reach: 0, elbow: 0, twist: 0, twistClamp: 0, wristFlex: 0, wristDev: 0, wristClamp: 0 };

  constructor(readonly side: Side, readonly anatomy: Anatomy = ADULT_MALE) {
    for (const b of bindLayout(anatomy, side)) {
      const bone = new THREE.Bone();
      bone.name = `${b.name}.${side > 0 ? 'R' : 'L'}`;
      bone.position.copy(b.pos);
      bone.quaternion.copy(b.rest);
      this.rest[b.name] = b.rest.clone();
      if (b.parent) this.bones[b.parent].add(bone);
      this.bones[b.name] = bone;
      this.list.push(bone);
    }
  }

  get root(): THREE.Bone { return this.bones.upper; }

  /** Return every bone to the bind pose (the mesh is bound in this state). */
  toBind(): void {
    for (const b of bindLayout(this.anatomy, this.side)) {
      this.bones[b.name].position.copy(b.pos);
      this.bones[b.name].quaternion.copy(b.rest);
    }
  }

  /** Finger and thumb joints from a pose (degrees; the pose is assumed clamped). */
  applyPose(p: HandPose): void {
    const s = this.side;
    for (const f of FINGERS) {
      const j = p[f];
      this.bones[`${f}1`].quaternion.copy(this.rest[`${f}1`]).multiply(qAxis(Z, j.abd * s)).multiply(qAxis(X, -j.mcp));
      this.bones[`${f}2`].quaternion.copy(qAxis(X, -j.pip));
      this.bones[`${f}3`].quaternion.copy(qAxis(X, -j.dip));
    }
    // thumb base, in the HAND frame: lift away from the palm plane (about Z x dir), then sweep about the palm
    // normal towards the fingers, then roll about the thumb's own axis
    const t = p.thumb;
    const dir = Y.clone().applyQuaternion(this.rest.thumb1);
    const abdAxis = new THREE.Vector3().crossVectors(Z, dir).normalize();
    this.bones.thumb1.quaternion.copy(qAxis(Z, -t.cmcFlex * s)).multiply(qAxis(abdAxis, t.cmcAbd)).multiply(this.rest.thumb1).multiply(qAxis(Y, t.cmcRoll * s));
    this.bones.thumb2.quaternion.copy(qAxis(X, -t.mcp));
    this.bones.thumb3.quaternion.copy(qAxis(X, -t.ip));
  }

  /**
   * Solve the arm to a target (container space): two-bone IK for shoulder-elbow-wrist (elbow towards `pole`),
   * the forearm rotation split between the twist and hand bones, wrist swing clamped to its limits, then the
   * finger pose. `shoulder` is the upper-arm root in container space.
   */
  solve(t: ArmTarget, shoulder: THREE.Vector3, pole: THREE.Vector3): SolveReport {
    const a = this.anatomy, s = this.side;
    const L1 = a.upper, L2 = a.fore;
    const dv = t.wrist.clone().sub(shoulder);
    const dist = dv.length();
    const reach = dist / (L1 + L2);
    const d = Math.min(L1 + L2 - 1e-4, Math.max(Math.abs(L1 - L2) + 0.02, dist));
    const dir = dv.normalize();
    const W = shoulder.clone().addScaledVector(dir, d);
    const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    const pp = pole.clone().projectOnPlane(dir);
    if (pp.lengthSq() < 1e-10) pp.set(0, -1, 0).projectOnPlane(dir);
    pp.normalize();
    const E = shoulder.clone().addScaledVector(dir, along).addScaledVector(pp, h);
    const yu = E.clone().sub(shoulder).normalize();
    const dEW = W.clone().sub(E).normalize();
    const n = dEW.clone().projectOnPlane(yu);
    const zu = n.lengthSq() > 1e-8 ? n.normalize().negate() : pp.clone().projectOnPlane(yu).normalize();
    const xu = new THREE.Vector3().crossVectors(yu, zu);
    const qu = basisQ(xu, yu, zu);
    const elbow = Math.acos(Math.min(1, Math.max(-1, yu.dot(dEW)))) / D2R;
    this.bones.upper.position.copy(shoulder);
    this.bones.upper.quaternion.copy(qu);
    const qfLocal = qAxis(X, -elbow);
    this.bones.fore.quaternion.copy(qfLocal);
    const qf = qu.clone().multiply(qfLocal);

    // desired hand frame
    const yh = t.fingers.clone().normalize();
    const zh = t.back.clone().projectOnPlane(yh);
    if (zh.lengthSq() < 1e-10) zh.copy(Z).projectOnPlane(yh);
    zh.normalize();
    const xh = new THREE.Vector3().crossVectors(yh, zh);
    const qh = basisQ(xh, yh, zh);
    const R = qf.clone().invert().multiply(qh);
    // twist about the forearm axis (R = T * S, S a swing with its axis perpendicular to Y)
    const tw = new THREE.Quaternion(0, R.y, 0, R.w);
    if (tw.lengthSq() < 1e-12) tw.set(0, 0, 0, 1); else tw.normalize();
    const swing = tw.clone().invert().multiply(R);
    const twistRad = 2 * Math.atan2(tw.y, tw.w);
    const twistDeg = wrapDeg((twistRad / D2R) * PRONATION_SIGN * s);
    const twistC = Math.min(LIMITS.twist[1], Math.max(LIMITS.twist[0], twistDeg));
    const third = qAxis(Y, (twistC * PRONATION_SIGN * s) / 3);
    // wrist swing as flexion / deviation of the fingers' direction, clamped
    const y1 = Y.clone().applyQuaternion(swing);
    const flex = Math.atan2(-y1.z, y1.y) / D2R;
    const dev = Math.atan2(-s * y1.x, y1.y) / D2R;
    const flexC = Math.min(LIMITS.wristFlex[1], Math.max(LIMITS.wristFlex[0], flex));
    const devC = Math.min(LIMITS.wristDev[1], Math.max(LIMITS.wristDev[0], dev));
    let swingC = swing;
    if (flexC !== flex || devC !== dev || y1.y <= 0) {
      const yc = new THREE.Vector3(-s * Math.tan(devC * D2R), 1, -Math.tan(flexC * D2R)).normalize();
      swingC = new THREE.Quaternion().setFromUnitVectors(Y, yc);
    }
    // linear blending contracts the surface by cos(angle / 2) across each blend, so the forearm rotation is spread
    // over three blends: a third at mid-forearm, a third plus half the swing at the wrist helper, the last third
    // plus the other half swing at the hand. World result: twist * wrist * hand = fullTwist * swing (unchanged).
    const halfSwing = new THREE.Quaternion().slerp(swingC, 0.5);
    this.bones.twist.quaternion.copy(third);
    this.bones.wrist.quaternion.copy(third.clone().multiply(halfSwing));
    this.bones.hand.quaternion.copy(halfSwing.clone().invert().multiply(third).multiply(swingC));
    this.applyPose(t.pose);
    this.report = { reach, elbow, twist: twistC, twistClamp: Math.abs(twistDeg - twistC), wristFlex: flexC, wristDev: devC, wristClamp: Math.max(Math.abs(flex - flexC), Math.abs(dev - devC)) };
    return this.report;
  }
}

/** Anatomical forearm rotation expressed as the turn (x, x + 360 or x - 360) nearest the reachable range, so a
 *  demand just past either limit clamps to that limit rather than wrapping round to the other one. */
const wrapDeg = (d: number): number => {
  let x = d % 360;
  if (x > 180) x -= 360;
  if (x <= -180) x += 360;
  const [lo, hi] = LIMITS.twist;
  const off = (v: number): number => (v < lo ? lo - v : v > hi ? v - hi : 0);
  return [x, x + 360, x - 360].reduce((b, v) => (off(v) < off(b) ? v : b), x);
};
