// Loads the reference first-person arms and dresses them with the active treatment's materials.
// PLACEHOLDER hands (Diva-2026 "Bloo arms v1" mesh with a neutral sleeve and no bangles).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ArmRig, type ArmTarget, type ContactField, type Side } from './rig';
import type { Kit } from '../scene/kit';
import { SHADOW_LAYERS } from '../treatments/types';

export const HANDS_URL = 'models/reference-hands/bloo-arms-v1.glb';

/** Shoulder joint relative to the eye in the yaw-only body frame (right side; mirror x for left).
 *  Diva used (0.142, -0.272, -0.11) for a shallow carry pitch. Stage 1 used (0.142, -0.33, 0.02). Stage 2
 *  moves it wider and slightly further back so that, with the elbow pole in src/scene/director.ts, the
 *  upper arms and shoulders stay outside the portrait frame at every action beat while the forearms show
 *  (measured on the skinned mesh: src/hands/framing.ts). Reach stays <= 0.9 of full extension. */
export const SHOULDER = new THREE.Vector3(0.21, -0.34, 0.03);

export class ReferenceArms {
  readonly group = new THREE.Group();
  readonly right: ArmRig;
  readonly left: ArmRig;
  triangles = 0;

  private constructor(gltfScene: THREE.Object3D, kit: Kit) {
    this.group.name = 'referenceArms';
    this.group.add(gltfScene);
    const skin = kit.reg.material(kit.t.skin());
    const nail = kit.reg.material(kit.t.nail());
    // sleeve and cuff: matte woven cotton (weave normal, no specular sheen); fixed scale for this mesh's UVs
    const sleeve = kit.mat({ slot: 'sleeve', pattern: 'fabric', repeat: [3, 3], roughness: 0.95, bump: 0.9, side: THREE.DoubleSide, close: 2 });
    const cuff = kit.mat({ slot: 'card', pattern: 'fabric', repeat: [3, 3], tint: 0.93, roughness: 0.92, bump: 0.7, side: THREE.DoubleSide, close: 2 });
    gltfScene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.frustumCulled = false;
      if (o.name.startsWith('Bangle')) { m.visible = false; return; }
      const src = m.material as THREE.MeshStandardMaterial;
      const n = src.name;
      src.map?.dispose();
      src.dispose();
      m.material = n.includes('skin') ? skin : n.includes('nail') ? nail : n.includes('cuff') ? cuff : sleeve;
      m.castShadow = kit.t.renderer.shadows;
      m.receiveShadow = kit.t.renderer.shadows;
      m.layers.enable(SHADOW_LAYERS.table); // moving: lamp shadow only
      const g = m.geometry;
      kit.reg.geometry(g);
      this.triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    this.right = new ArmRig(gltfScene.getObjectByName('Arm.R') ?? gltfScene.getObjectByName('ArmR')!, 1);
    this.left = new ArmRig(gltfScene.getObjectByName('Arm.L') ?? gltfScene.getObjectByName('ArmL')!, -1);
  }

  static async fromBuffer(buf: ArrayBuffer, kit: Kit): Promise<ReferenceArms> {
    const gltf = await new GLTFLoader().parseAsync(buf.slice(0), '');
    return new ReferenceArms(gltf.scene, kit);
  }

  arm(side: Side): ArmRig { return side > 0 ? this.right : this.left; }

  /** Solve one arm: IK to the target, then (when gripping) the contact solve against the field. */
  solve(side: Side, shoulder: THREE.Vector3, t: ArmTarget, field: ContactField, frame?: THREE.Matrix4): void {
    const a = this.arm(side);
    a.solveArm(shoulder, t);
    if (t.grip > 0 || t.avoid) a.solveContact(shoulder, t, field, t.grip, frame);
  }
}
