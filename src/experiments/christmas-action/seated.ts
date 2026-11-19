// Christmas main action: the seated body that the first-person view sits in. Scene-specific and deliberately
// minimal: a low upholstered footstool at point 2, and neutral-clothed thighs, knees and shins. There is no
// torso, head or character model. The thighs give the gift a lap to rest on and let the guest read as sitting
// rather than crouching over the floor.
//
// Everything is in the SEAT frame: the origin is on the floor under the seated eye, -Z faces the fireplace, and
// heights are metres above the floor. The seated eye is at (0, SEATED.eye, 0) in this frame.
import * as THREE from 'three';
import { pixelTex } from './gift';

export interface SeatedLayout {
  /** Seated eye height (m above the floor). */
  eye: number;
  /** Footstool: width (x), depth (z), cushion-top height and centre offset along z. */
  stool: { w: number; d: number; top: number; z: number };
  /** Thigh centre line: hip and knee centres (right leg; mirrored), radii at hip and knee. */
  thigh: { hip: [number, number, number]; knee: [number, number, number]; r: [number, number] };
  /** Shin: ankle centre (right leg) and radius. */
  shin: { ankle: [number, number, number]; r: number };
}

export const SEATED: SeatedLayout = {
  eye: 0.9,
  stool: { w: 1.0, d: 0.5, top: 0.36, z: 0.06 },
  thigh: { hip: [0.1, 0.43, 0.04], knee: [0.115, 0.468, -0.46], r: [0.072, 0.058] },
  shin: { ankle: [0.125, 0.085, -0.53], r: 0.046 },
};

/** Top of the lap (the thighs' upper surface) at a depth z in the seat frame. */
export function lapTop(l: SeatedLayout, z: number): number {
  const { hip, knee, r } = l.thigh, k = Math.min(1, Math.max(0, (z - hip[2]) / (knee[2] - hip[2])));
  return hip[1] + (knee[1] - hip[1]) * k + r[0] + (r[1] - r[0]) * k;
}

/** A knee's top point (seat frame; side +1 right, -1 left). */
export function kneeTop(l: SeatedLayout, side = 1): THREE.Vector3 {
  const k = l.thigh.knee;
  return new THREE.Vector3(k[0] * side, k[1] + l.thigh.r[1], k[2]);
}

function cloth(base: string, a: string, b: string): THREE.DataTexture {
  // a fine knit: offset rows of two shades (16 x 16 texels, repeating)
  return pixelTex(16, 16, (set) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, (x + (y % 2) * 2) % 4 === 0 ? a : (x * 3 + y * 5) % 13 === 0 ? b : base); }, [3, 3]);
}

function upholstery(): THREE.DataTexture {
  return pixelTex(16, 16, (set) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, (x + y) % 8 === 0 ? '#5d4a3a' : (x * 5 + y * 3) % 11 === 0 ? '#7a6450' : '#6c5644'); }, [4, 2]);
}

/** A tube between two points with radii r0 and r1 (rounded at both ends). */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, m: THREE.Material): THREE.Group {
  const g = new THREE.Group(), len = a.distanceTo(b);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 14, 1, true), m);
  tube.position.copy(a).lerp(b, 0.5);
  tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  const capA = new THREE.Mesh(new THREE.SphereGeometry(r0, 14, 8), m); capA.position.copy(a);
  const capB = new THREE.Mesh(new THREE.SphereGeometry(r1, 14, 8), m); capB.position.copy(b);
  for (const mesh of [tube, capA, capB]) { mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); }
  return g;
}

export class SeatedBody {
  /** Placed at the seat on the floor (seat frame); shown only while the guest is seated. */
  readonly root = new THREE.Group();
  readonly materials: THREE.MeshStandardMaterial[] = [];

  constructor(readonly l: SeatedLayout = SEATED) {
    this.root.name = 'seatedBody';
    const trousers = new THREE.MeshStandardMaterial({ map: cloth('#4a4650', '#3e3a44', '#55515c'), roughness: 0.92 });
    const shoes = new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.6 });
    const fabric = new THREE.MeshStandardMaterial({ map: upholstery(), roughness: 0.95 });
    const piping = new THREE.MeshStandardMaterial({ color: '#b98a33', roughness: 0.55, metalness: 0.25 });
    const wood = new THREE.MeshStandardMaterial({ color: '#4a2a18', roughness: 0.7 });
    this.materials.push(trousers, shoes, fabric, piping, wood);
    const V = (v: [number, number, number], s = 1): THREE.Vector3 => new THREE.Vector3(v[0] * s, v[1], v[2]);
    // footstool: a cushioned box on four short legs, gold piping round the cushion's top edge
    const s = l.stool, legH = 0.06, body = s.top - legH;
    const stool = new THREE.Mesh(new THREE.BoxGeometry(s.w, body, s.d), fabric);
    stool.position.set(0, legH + body / 2, s.z); stool.castShadow = stool.receiveShadow = true;
    this.root.add(stool);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, legH, 8), wood);
      leg.position.set(dx * (s.w / 2 - 0.05), legH / 2, s.z + dz * (s.d / 2 - 0.05)); this.root.add(leg);
    }
    for (const dz of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.008, 0.01, 0.01), piping); p.position.set(0, s.top - 0.004, s.z + dz * s.d / 2); this.root.add(p); }
    for (const dx of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, s.d + 0.008), piping); p.position.set(dx * s.w / 2, s.top - 0.004, s.z); this.root.add(p); }
    // legs: thighs on the cushion, knees forward, shins down to plain shoes on the floor
    for (const side of [-1, 1]) {
      const hip = V(l.thigh.hip, side), knee = V(l.thigh.knee, side), ankle = V(l.shin.ankle, side);
      this.root.add(limb(hip, knee, l.thigh.r[0], l.thigh.r[1], trousers));
      this.root.add(limb(knee, ankle, l.thigh.r[1] * 0.92, l.shin.r, trousers));
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.25), shoes);
      shoe.position.set(ankle.x, 0.0375, ankle.z - 0.07); shoe.castShadow = true;
      this.root.add(shoe);
    }
  }

  /** Put the body at a seat position on the floor (world), facing the fireplace (-Z). */
  place(x: number, z: number): void { this.root.position.set(x, 0, z); this.root.quaternion.identity(); }
}
