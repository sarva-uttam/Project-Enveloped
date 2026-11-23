// Christmas main action: where the first-person guest sits. Scene-specific and deliberately minimal: a low
// upholstered footstool at point 2. There is no body geometry at all (no torso, legs, knees or lap): sitting is
// told by the camera lowering and settling, and the hands and forearms are the only parts of the guest shown.
//
// Everything is in the SEAT frame: the origin is on the floor under the seated eye, -Z faces the fireplace, and
// heights are metres above the floor. The seated eye is at (0, SEATED.eye, 0) in this frame.
import * as THREE from 'three';
import { pixelTex } from './gift';

export interface SeatedLayout {
  /** Seated eye height (m above the floor), and how much lower the guest settles after reading. */
  eye: number;
  settle: number;
  /** Bench: width (x), depth (z), cushion-top height and centre offset (x, z) in the frame of the working view
   *  (it is turned to face between the tree and the fireplace, so the guest leans out past its front edge). */
  stool: { w: number; d: number; top: number; x: number; z: number };
}

export const SEATED: SeatedLayout = {
  eye: 0.9,
  settle: 0.07,
  stool: { w: 1.08, d: 0.58, top: 0.36, x: 0.02, z: 0.13 },
};

function upholstery(): THREE.DataTexture {
  return pixelTex(16, 16, (set) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, (x + y) % 8 === 0 ? '#5d4a3a' : (x * 5 + y * 3) % 11 === 0 ? '#7a6450' : '#6c5644'); }, [4, 2]);
}

export class SeatedBody {
  /** The footstool, placed at the seat on the floor (seat frame); shown only while the guest is seated. */
  readonly root = new THREE.Group();
  readonly materials: THREE.MeshStandardMaterial[] = [];

  constructor(readonly l: SeatedLayout = SEATED) {
    this.root.name = 'seat';
    const fabric = new THREE.MeshStandardMaterial({ map: upholstery(), roughness: 0.95 });
    const piping = new THREE.MeshStandardMaterial({ color: '#b98a33', roughness: 0.55, metalness: 0.25 });
    const wood = new THREE.MeshStandardMaterial({ color: '#4a2a18', roughness: 0.7 });
    this.materials.push(fabric, piping, wood);
    // footstool: a cushioned box on four short legs, gold piping round the cushion's top edge
    const s = l.stool, legH = 0.06, body = s.top - legH;
    const stool = new THREE.Mesh(new THREE.BoxGeometry(s.w, body, s.d), fabric);
    stool.position.set(s.x, legH + body / 2, s.z); stool.castShadow = stool.receiveShadow = true;
    this.root.add(stool);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, legH, 8), wood);
      leg.position.set(s.x + dx * (s.w / 2 - 0.05), legH / 2, s.z + dz * (s.d / 2 - 0.05)); this.root.add(leg);
    }
    for (const dz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.008, 0.01, 0.01), piping); p.position.set(s.x, s.top - 0.004, s.z + dz * s.d / 2); this.root.add(p); }
    for (const dx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, s.d + 0.008), piping); p.position.set(s.x + dx * s.w / 2, s.top - 0.004, s.z); this.root.add(p); }
  }

  /** Put the bench at a seat position on the floor (world), turned to the working view's yaw. */
  place(x: number, z: number, yaw = 0): void { this.root.position.set(x, 0, z); this.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw); }
}
