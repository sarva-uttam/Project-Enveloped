// Hands demo: optional skeleton and contact-target overlays (drawn on top of everything). Demo-only.
import * as THREE from 'three';
import { FINGERS, type FrameMeasure, type GripSolution, type Hands, type InteractionConfig, palmCentre } from '../../components/hands';

const TOUCH = 0.002;

export class Overlays {
  readonly group = new THREE.Group();
  private readonly lines: THREE.LineSegments;
  private readonly joints: THREE.InstancedMesh;
  private readonly tips: THREE.InstancedMesh;
  private readonly targets: THREE.InstancedMesh;
  private readonly palm: THREE.Vector3;
  showSkeleton = false;
  showContacts = false;

  constructor(readonly hands: Hands) {
    this.group.name = 'overlays';
    this.group.renderOrder = 10;
    const top = (m: THREE.Material): THREE.Material => { m.depthTest = false; m.depthWrite = false; m.transparent = true; return m; };
    this.lines = new THREE.LineSegments(new THREE.BufferGeometry(), top(new THREE.LineBasicMaterial({ color: '#ffe066' })));
    this.lines.frustumCulled = false;
    this.joints = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0035, 6, 4), top(new THREE.MeshBasicMaterial({ color: '#ffe066' })), 40);
    this.tips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.005, 8, 6), top(new THREE.MeshBasicMaterial({ color: '#ffffff' })), 12);
    this.targets = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.008), top(new THREE.MeshBasicMaterial({ color: '#5ad1ff', wireframe: true })), 2);
    for (const m of [this.lines, this.joints, this.tips, this.targets]) { m.renderOrder = 10; m.frustumCulled = false; this.group.add(m); }
    this.palm = palmCentre(hands);
  }

  /** Update from the posed rig; `m` (optional) colours the digits by their distance to the box. */
  update(m: FrameMeasure | null, grips: { L: GripSolution; R: GripSolution } | null, c: InteractionConfig, box: { pos: THREE.Vector3; quat: THREE.Quaternion }): void {
    this.lines.visible = this.joints.visible = this.showSkeleton;
    this.tips.visible = this.targets.visible = this.showContacts;
    const inv = new THREE.Matrix4().copy(this.hands.group.matrixWorld).invert();
    const at = (b: THREE.Object3D, y = 0): THREE.Vector3 => new THREE.Vector3(0, y, 0).applyMatrix4(b.matrixWorld).applyMatrix4(inv);
    const pos: number[] = [];
    let j = 0, tip = 0;
    const mat = new THREE.Matrix4(), col = new THREE.Color();
    for (const side of [-1, 1] as const) {
      const sk = this.hands.arm(side).skeleton, B = sk.bones, a = this.hands.anatomy;
      const seg = (p: THREE.Vector3, q: THREE.Vector3): void => { pos.push(p.x, p.y, p.z, q.x, q.y, q.z); };
      const S = at(B.upper), E = at(B.fore), W = at(B.hand);
      seg(S, E); seg(E, W);
      for (const p of [S, E, W]) this.joints.setMatrixAt(j++, mat.makeTranslation(p.x, p.y, p.z));
      const digits = [...FINGERS.map((f) => [`${f}1`, `${f}2`, `${f}3`, a.fingers[f].len[2]] as const), ['thumb1', 'thumb2', 'thumb3', a.thumb.len[2]] as const];
      digits.forEach(([b1, b2, b3, l3], d) => {
        const p1 = at(B[b1 as 'hand']), p2 = at(B[b2 as 'hand']), p3 = at(B[b3 as 'hand']), p4 = at(B[b3 as 'hand'], l3);
        seg(W, p1); seg(p1, p2); seg(p2, p3); seg(p3, p4);
        for (const p of [p1, p2, p3]) if (j < 40) this.joints.setMatrixAt(j++, mat.makeTranslation(p.x, p.y, p.z));
        // digit tip marker coloured by contact (green touching, amber near, grey clear)
        const gap = m ? m.digitGap[side > 0 ? 'R' : 'L'][d] : 1;
        col.set(gap <= TOUCH ? '#4cff7a' : gap <= 0.012 ? '#ffb347' : '#9aa0a6');
        this.tips.setColorAt(tip, col);
        this.tips.setMatrixAt(tip++, mat.makeTranslation(p4.x, p4.y, p4.z));
      });
      // palm centre marker
      const pc = new THREE.Vector3(this.palm.x * side, this.palm.y, this.palm.z).applyMatrix4(B.hand.matrixWorld).applyMatrix4(inv);
      const pg = m ? m.palmGap[side > 0 ? 'R' : 'L'] : 1;
      col.set(pg <= TOUCH ? '#4cff7a' : pg <= 0.012 ? '#ffb347' : '#9aa0a6');
      this.tips.setColorAt(tip, col);
      this.tips.setMatrixAt(tip++, mat.makeTranslation(pc.x, pc.y, pc.z));
      // configured palm target on the face (box frame -> body)
      if (grips) {
        const g = side > 0 ? c.grip.right : c.grip.left;
        const tp = new THREE.Vector3(side * c.box.size[0] / 2, c.box.size[1] * g.height, c.box.size[2] / 2 - c.box.size[2] * g.depth).applyQuaternion(box.quat).add(box.pos);
        this.targets.setMatrixAt(side > 0 ? 1 : 0, mat.makeTranslation(tp.x, tp.y, tp.z));
      }
    }
    this.joints.count = j;
    this.tips.count = tip;
    for (const im of [this.joints, this.tips, this.targets]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    this.lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  }
}
