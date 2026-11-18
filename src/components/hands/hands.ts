// Hands component: two articulated arms (skeleton + skinned skin + sleeve) behind one small API.
//
//   const hands = new Hands({ crisp: pipeline.crisp?.materialUniforms ?? null });
//   cameraRig.add(hands.group);               // the group is the BODY frame: eye at its origin, -Z forward
//   hands.apply(frame);                       // a Frame from a clip player (or any ArmTargets)
//
// Geometry is built once per anatomy and shared by both arms (the left arm is the right mirrored).
import * as THREE from 'three';
import { ADULT_MALE, type Anatomy } from './anatomy';
import { ArmField, buildSkinGeometry, buildSleeveGeometry, mirrorGeometry, sleeveEnd, SLEEVE_DEFAULT, type MeshStats, type SleeveShape } from './mesh';
import { ArmSkeleton, type ArmTarget, type Side, type SolveReport } from './skeleton';
import { STYLE_DEFAULT, skinMaterial, sleeveMaterial, type HandStyle, type SkinUniforms } from './style';
import type { CrispMaterialUniforms } from '../../render/crisp';

/** Shoulder and elbow-pole placement in the body frame (right arm; mirrored for the left). */
export interface BodyConfig {
  shoulder: [number, number, number];
  /** Direction the elbow points (body frame) with the hands raised. */
  pole: [number, number, number];
  /** Direction the elbow points with the hands low, working at a table (elbows out, kept above its top). */
  poleLow?: [number, number, number];
  /** Wrist heights (body frame) over which the elbow direction blends from `poleLow` (at or below the first)
   *  to `pole` (at or above the second). */
  lowY?: [number, number];
}

/** Seated first-person body: shoulders 0.2 m out, 0.27 m below and 0.1 m behind the eyes; elbows mostly
 *  down and a little out, so upper arms and elbow bends stay below the first-person frame while the forearms
 *  enter from its lower corners (measured: never inside the 384 x 832 view; 14 % of frames at 16:9). */
export const BODY_DEFAULT: BodyConfig = { shoulder: [0.2, -0.27, 0.1], pole: [0.4, -0.88, 0.25], poleLow: [0.88, -0.25, 0.35], lowY: [-0.4, -0.27] };

export interface Frame { L: ArmTarget; R: ArmTarget }

const cache = new Map<string, { right: THREE.BufferGeometry; left: THREE.BufferGeometry; field: ArmField; stats: MeshStats }>();
function skinFor(a: Anatomy, cell: number): { right: THREE.BufferGeometry; left: THREE.BufferGeometry; field: ArmField; stats: MeshStats } {
  const key = `${JSON.stringify(a)}|${cell}`;
  let g = cache.get(key);
  if (!g) {
    const b = buildSkinGeometry(a, cell);
    g = { right: b.geometry, left: mirrorGeometry(b.geometry), field: b.field, stats: b.stats };
    cache.set(key, g);
  }
  return g;
}

export class Arm {
  readonly group = new THREE.Group();
  readonly skeleton: ArmSkeleton;
  readonly skin: THREE.SkinnedMesh;
  sleeve: THREE.SkinnedMesh;
  readonly skel: THREE.Skeleton;
  private skinU: SkinUniforms;

  constructor(readonly side: Side, readonly anatomy: Anatomy, geo: THREE.BufferGeometry, readonly field: ArmField, style: HandStyle, private crisp: CrispMaterialUniforms | null, private sleeveShape: SleeveShape) {
    this.group.name = side > 0 ? 'armR' : 'armL';
    this.skeleton = new ArmSkeleton(side, anatomy);
    this.group.add(this.skeleton.root);
    this.group.updateMatrixWorld(true);
    this.skel = new THREE.Skeleton(this.skeleton.list);
    const sm = skinMaterial(style.skin, sleeveEnd(anatomy, style.sleeve.length), crisp);
    this.skinU = sm.uniforms;
    this.skin = new THREE.SkinnedMesh(geo, sm.material);
    this.skin.name = `${this.group.name}.skin`;
    this.sleeve = this.makeSleeve(style);
    for (const m of [this.skin, this.sleeve]) this.attach(m);
  }

  private makeSleeve(style: HandStyle): THREE.SkinnedMesh {
    let g = buildSleeveGeometry(this.field, { ...this.sleeveShape, length: style.sleeve.length });
    if (this.side < 0) g = mirrorGeometry(g);
    const m = new THREE.SkinnedMesh(g, sleeveMaterial(style.sleeve, this.crisp));
    m.name = `${this.group.name}.sleeve`;
    return m;
  }

  private attach(m: THREE.SkinnedMesh): void {
    m.frustumCulled = false;
    m.castShadow = true;
    m.receiveShadow = true;
    // The skeleton's inverse bind matrices were taken in the bind pose with the group at identity (in the
    // constructor), so binding with an identity bind matrix is exact wherever the group is now ('attached'
    // mode cancels the mesh's own transform: world = sum(w * bone.matrixWorld * boneInverse) * position).
    this.group.add(m);
    m.bind(this.skel, new THREE.Matrix4());
  }

  setStyle(style: HandStyle): void {
    const u = this.skinU;
    u.uSkin.value.set(style.skin.skin); u.uPalm.value.set(style.skin.palm); u.uCrease.value.set(style.skin.crease);
    u.uNail.value.set(style.skin.nail); u.uRim.value.set(style.skin.rim);
    u.uSleeveEnd.value = sleeveEnd(this.anatomy, style.sleeve.length);
    this.group.remove(this.sleeve);
    this.sleeve.geometry.dispose();
    const old = this.sleeve.material as THREE.MeshStandardMaterial;
    old.map?.dispose(); old.dispose();
    this.sleeve = this.makeSleeve(style);
    this.attach(this.sleeve);
  }

  dispose(): void {
    this.sleeve.geometry.dispose();
    (this.skin.material as THREE.Material).dispose();
    const sm = this.sleeve.material as THREE.MeshStandardMaterial;
    sm.map?.dispose(); sm.dispose();
    this.skel.dispose();
  }
}

export interface HandsOptions {
  anatomy?: Anatomy;
  /** Surface cell size (m): smaller = finer mesh. */
  cell?: number;
  style?: HandStyle;
  crisp?: CrispMaterialUniforms | null;
  body?: BodyConfig;
  sleeve?: SleeveShape;
}

export class Hands {
  readonly group = new THREE.Group();
  readonly left: Arm;
  readonly right: Arm;
  readonly anatomy: Anatomy;
  readonly stats: MeshStats;
  body: BodyConfig;
  style: HandStyle;
  reports: { L: SolveReport; R: SolveReport } | null = null;

  constructor(o: HandsOptions = {}) {
    this.anatomy = o.anatomy ?? ADULT_MALE;
    this.body = o.body ?? BODY_DEFAULT;
    this.style = o.style ?? STYLE_DEFAULT;
    const g = skinFor(this.anatomy, o.cell ?? 0.0028);
    this.stats = g.stats;
    const crisp = o.crisp ?? null;
    const sleeve = o.sleeve ?? SLEEVE_DEFAULT;
    this.right = new Arm(1, this.anatomy, g.right, g.field, this.style, crisp, sleeve);
    this.left = new Arm(-1, this.anatomy, g.left, g.field, this.style, crisp, sleeve);
    this.group.name = 'hands';
    this.group.add(this.left.group, this.right.group);
  }

  arm(side: Side): Arm { return side > 0 ? this.right : this.left; }

  shoulder(side: Side): THREE.Vector3 { const s = this.body.shoulder; return new THREE.Vector3(s[0] * side, s[1], s[2]); }
  /** Elbow direction while working at a table (the box timeline uses it throughout, so the elbows never swing
   *  while the box is held). */
  poleLow(side: Side): THREE.Vector3 { const p = this.body.poleLow ?? this.body.pole; return new THREE.Vector3(p[0] * side, p[1], p[2]).normalize(); }

  /** Elbow direction with the box lifted: part-way from the working direction towards the raised one. */
  poleLift(side: Side, k = 0.3): THREE.Vector3 { return this.poleLow(side).lerp(this.pole(side), k).normalize(); }

  /** Elbow direction for a free wrist target: blended by wrist height between the low and raised directions. */
  pole(side: Side, wrist?: THREE.Vector3): THREE.Vector3 {
    const b = this.body, hi = new THREE.Vector3(b.pole[0] * side, b.pole[1], b.pole[2]);
    if (!b.poleLow || !b.lowY || !wrist) return hi;
    const lo = new THREE.Vector3(b.poleLow[0] * side, b.poleLow[1], b.poleLow[2]);
    const t = Math.min(1, Math.max(0, (wrist.y - b.lowY[0]) / (b.lowY[1] - b.lowY[0])));
    return lo.lerp(hi, t * t * (3 - 2 * t)).normalize();
  }

  /** Solve both arms for a frame (targets in the body frame) and update the bone matrices. */
  apply(f: Frame): { L: SolveReport; R: SolveReport } {
    const L = this.left.skeleton.solve(f.L, this.shoulder(-1), f.L.pole ?? this.pole(-1, f.L.wrist));
    const R = this.right.skeleton.solve(f.R, this.shoulder(1), f.R.pole ?? this.pole(1, f.R.wrist));
    this.group.updateMatrixWorld(true);
    this.reports = { L: { ...L }, R: { ...R } };
    return this.reports;
  }

  setStyle(style: HandStyle): void {
    this.style = style;
    this.left.setStyle(style);
    this.right.setStyle(style);
  }

  get triangles(): number {
    let n = 0;
    for (const a of [this.left, this.right]) for (const m of [a.skin, a.sleeve]) n += (m.geometry.getIndex()?.count ?? 0) / 3;
    return n;
  }

  dispose(): void { this.left.dispose(); this.right.dispose(); }
}

// ------------------------------------------------------------------------------------------ CPU skinning

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _acc = new THREE.Vector3();

/** Skinned vertex positions (world space) of a mesh, optionally only the vertices `pick` accepts.
 *  Bone world matrices must be current (Hands.apply updates them). */
export function skinnedPositions(mesh: THREE.SkinnedMesh, pick?: (i: number) => boolean, out: number[] = []): number[] {
  const g = mesh.geometry;
  const pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight');
  const sk = mesh.skeleton;
  const mats = sk.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]));
  out.length = 0;
  for (let i = 0; i < pos.count; i++) {
    if (pick && !pick(i)) continue;
    _acc.set(0, 0, 0);
    for (let k = 0; k < 4; k++) {
      const w = sw.getComponent(i, k);
      if (w <= 0) continue;
      _v.fromBufferAttribute(pos, i).applyMatrix4(_m.copy(mats[si.getComponent(i, k)]));
      _acc.addScaledVector(_v, w);
    }
    out.push(_acc.x, _acc.y, _acc.z);
  }
  return out;
}
