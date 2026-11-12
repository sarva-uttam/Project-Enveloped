// Arm framing measurement: which parts of the skinned arm mesh the camera actually sees. Each vertex is
// assigned to the part its strongest bone belongs to (upper arm, forearm incl. wrist twist, hand incl.
// fingers), skinned to its current pose, and projected. Used by the development panel, the review
// checks and the framing tuning (the owner's rule: hands, wrists and forearms in frame; upper arms and
// shoulders out of it).
import * as THREE from 'three';

export type ArmPart = 'upper' | 'fore' | 'hand';
export interface PartFraming { visible: number; total: number }
export type ArmFraming = Record<ArmPart, PartFraming>;

interface Sample { mesh: THREE.SkinnedMesh; index: number; part: ArmPart; side: 'R' | 'L' }

const partOf = (boneName: string): ArmPart => {
  const n = boneName.replace(/[._]?[RL]$/, '').toLowerCase();
  if (n.startsWith('upperarm')) return 'upper';
  if (n.startsWith('forearm')) return 'fore';
  return 'hand';
};

export class FramingProbe {
  private readonly samples: Sample[] = [];
  private readonly v = new THREE.Vector3();

  /** `stride`: measure every n-th vertex (the arms have ~7k vertices each). */
  constructor(root: THREE.Object3D, stride = 3) {
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh || !m.visible) return;
      const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
      if (!si || !sw) return;
      for (let i = 0; i < si.count; i += stride) {
        let best = 0, bw = -1;
        for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > bw) { bw = w; best = si.getComponent(i, c); } }
        const bone = m.skeleton.bones[best];
        if (!bone) continue;
        const side = /[._]?L$/.test(bone.name) ? 'L' : 'R';
        this.samples.push({ mesh: m, index: i, part: partOf(bone.name), side });
      }
    });
  }

  /** Visible fraction per part and side for the camera's current pose. `margin` shrinks the frame (NDC). */
  measure(camera: THREE.Camera, margin = 0): Record<'R' | 'L', ArmFraming> {
    camera.updateMatrixWorld();
    const out = { R: blank(), L: blank() };
    const lim = 1 - margin;
    for (const s of this.samples) {
      s.mesh.getVertexPosition(s.index, this.v);
      this.v.applyMatrix4(s.mesh.matrixWorld).project(camera);
      const f = out[s.side][s.part];
      f.total++;
      if (Math.abs(this.v.x) <= lim && Math.abs(this.v.y) <= lim && this.v.z < 1 && this.v.z > -1) f.visible++;
    }
    return out;
  }
}

const blank = (): ArmFraming => ({ upper: { visible: 0, total: 0 }, fore: { visible: 0, total: 0 }, hand: { visible: 0, total: 0 } });
export const frac = (p: PartFraming): number => (p.total ? p.visible / p.total : 0);
