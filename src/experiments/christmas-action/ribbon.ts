// Christmas main action: a soft ribbon (controlled deformation, not a cloth simulation).
//
// SoftRibbon (reusable): a strip of constant length L drawn along a centre line. The centre line comes from
// authored keyframe paths blended by a single parameter; each blended path is resampled to N points at equal
// arc length (extending its free end if a blend came out short), so the ribbon never stretches, shrinks or
// breaks. The strip's width direction is carried along the path by parallel transport (no sudden twists), and
// one end can be pinned to a moving point (the fingers) with a smooth falloff along the ribbon.
//
// Christmas configuration (bowKeys): the gold bow on the lid and the stages of pulling it undone: tied, loosened,
// loops collapsed, sliding over the lid's edge, cleared, and settled in soft curves on the floor.
import * as THREE from 'three';
import type { GiftSize } from './gift';

export type Path = THREE.Vector3[];

/** Resample a polyline to n points at equal arc length over total length L (from its first point). */
export function resample(path: Path, n: number, L: number): Path {
  const out: Path = [], seg: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) { const d = path[i].distanceTo(path[i - 1]); seg.push(d); total += d; }
  let i = 0, acc = 0;
  for (let k = 0; k < n; k++) {
    const s = (k / (n - 1)) * L;
    if (s >= total) {
      // extend straight on from the last segment (a free end hanging or lying on)
      const a = path[path.length - 2], b = path[path.length - 1];
      out.push(b.clone().addScaledVector(b.clone().sub(a).normalize(), s - total));
      continue;
    }
    while (i < seg.length - 1 && acc + seg[i] < s) { acc += seg[i]; i++; }
    const t = seg[i] > 1e-9 ? (s - acc) / seg[i] : 0;
    out.push(path[i].clone().lerp(path[i + 1], t));
  }
  return out;
}

export const pathLength = (p: Path): number => { let L = 0; for (let i = 1; i < p.length; i++) L += p[i].distanceTo(p[i - 1]); return L; };

/** Smooth an authored polyline with Catmull-Rom (dense points for resampling). */
export function smooth(points: THREE.Vector3[], perSeg = 8): Path {
  return new THREE.CatmullRomCurve3(points, false, 'centripetal').getPoints((points.length - 1) * perSeg);
}

export class SoftRibbon {
  readonly mesh: THREE.Mesh;
  readonly keys: Path[];
  readonly L: number;
  /** Current centre line (n points, local to the mesh's parent). */
  points: Path;
  private readonly geo: THREE.BufferGeometry;

  /**
   * `keys[0]` sets the length. `anchoredAtEnd[i]` marks keys whose far end is fixed (tucked under the lid):
   * those are measured from the far end, so any spare length appears at the free tail the fingers hold.
   */
  constructor(keys: Path[], material: THREE.Material, readonly width = 0.022, readonly n = 120, private readonly anchoredAtEnd: boolean[] = []) {
    this.L = pathLength(keys[0]);
    this.keys = keys.map((k, i) => (anchoredAtEnd[i] ? resample([...k].reverse(), n, this.L).reverse() : resample(k, n, this.L)));
    this.points = this.keys[0].map((p) => p.clone());
    this.geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 2 * 3), nrm = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx: number[] = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    for (let i = 0; i < n; i++) { uv.set([0, i / (n - 1) * 30, 1, i / (n - 1) * 30], i * 4); }
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(this.geo, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.update(0);
  }

  /**
   * Set the shape for a key parameter u (0 = key 0 .. keys-1 = last key; fractional values blend neighbours with
   * smoothstep). `pin` (optional) holds point 0 (the pulled end) at a position, blended along the ribbon over
   * `pinReach` metres, by `pinWeight` (0..1).
   */
  update(u: number, pin?: THREE.Vector3, pinReach = 0.12, pinWeight = 1): void {
    const k = Math.min(this.keys.length - 1.0001, Math.max(0, u)), i = Math.floor(k), f = k - i, e = f * f * (3 - 2 * f);
    const A = this.keys[i], B = this.keys[Math.min(i + 1, this.keys.length - 1)];
    let p: Path = A.map((a, j) => a.clone().lerp(B[j], e));
    if (pin) {
      const off = pin.clone().sub(p[0]).multiplyScalar(pinWeight);
      p = p.map((q, j) => { const s = (j / (this.n - 1)) * this.L, w = Math.max(0, 1 - s / pinReach); return q.clone().addScaledVector(off, w * w * (3 - 2 * w)); });
    }
    // between two anchored keys the far end stays fixed: measure from it, so the slack moves to the free tail
    // (a pinned tail is measured from the fingers instead: the far end then slides as the ribbon is drawn)
    const anchored = !(pin && pinWeight > 0.5) && !!this.anchoredAtEnd[i] && !!this.anchoredAtEnd[Math.min(i + 1, this.keys.length - 1)];
    this.points = anchored ? resample([...p].reverse(), this.n, this.L).reverse() : resample(p, this.n, this.L);
    this.rebuild();
  }

  private rebuild(): void {
    const P = this.points, n = this.n, pos = this.geo.getAttribute('position') as THREE.BufferAttribute, nrm = this.geo.getAttribute('normal') as THREE.BufferAttribute;
    const t = new THREE.Vector3(), side = new THREE.Vector3(), normal = new THREE.Vector3(), prevT = new THREE.Vector3();
    // initial width direction: across the first segment, horizontal where possible
    t.subVectors(P[1], P[0]).normalize();
    side.crossVectors(t, new THREE.Vector3(0, 1, 0));
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    prevT.copy(t);
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      t.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
      q.setFromUnitVectors(prevT, t);
      side.applyQuaternion(q).projectOnPlane(t).normalize();   // parallel transport: no sudden twists
      prevT.copy(t);
      normal.crossVectors(t, side).normalize();   // matches the triangles' winding (front faces lit correctly)
      const h = this.width / 2;
      pos.setXYZ(i * 2, P[i].x - side.x * h, P[i].y - side.y * h, P[i].z - side.z * h);
      pos.setXYZ(i * 2 + 1, P[i].x + side.x * h, P[i].y + side.y * h, P[i].z + side.z * h);
      nrm.setXYZ(i * 2, normal.x, normal.y, normal.z); nrm.setXYZ(i * 2 + 1, normal.x, normal.y, normal.z);
    }
    pos.needsUpdate = true; nrm.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }

  /** The pulled end (point 0). */
  get end(): THREE.Vector3 { return this.points[0]; }
}

/** Gold satin: two-tone stripes along the ribbon with a bright edge (pixel texture). */
export function ribbonMaterial(): THREE.MeshStandardMaterial {
  const data = new Uint8Array(4 * 8 * 4), col = new THREE.Color();
  const cols = ['#b07b25', '#e2ae46', '#f6d27a', '#e2ae46'];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { col.set(x === 0 || x === 3 ? '#9a6a1f' : cols[(y + x) % 4]); data.set([col.r * 255, col.g * 255, col.b * 255, 255], (y * 4 + x) * 4); }
  const tex = new THREE.DataTexture(data, 4, 8, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.08, emissive: new THREE.Color('#5a3a08'), emissiveIntensity: 0.35, side: THREE.DoubleSide });
}

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/**
 * The bow's keyframes in the box base's frame (origin at the base centre on the floor, lid top at y = s.h).
 * Point 0 is the tail the fingers pull; the far end is tucked under the back of the lid's skirt.
 *   0 tied       the tail on the lid, two loops at the knot, the band across the lid and down its back skirt
 *   1 loosened   the tail lifted, loops shrinking as their length feeds the tail
 *   2 collapsed  no loops left; the ribbon runs from the raised tail over the knot and the band
 *   3 sliding    the band has slipped up over the back edge; the ribbon curves over the lid from the hand
 *   4 cleared    hanging from the hand beside the box, swinging slightly
 *   5 settled    lying on the floor beside the box in soft curves (the fingers have let go)
 */
export function bowKeys(s: GiftSize, side = 1): Path[] {
  const top = s.h + 0.004, hw = s.w / 2, hd = s.d / 2 + 0.006, k = V(0, top + 0.012, 0.01);
  const tail0 = V(side * 0.075, top + 0.002, 0.07);
  const loop = (dir: number): THREE.Vector3[] => [V(dir * 0.03, top + 0.03, 0.0), V(dir * 0.055, top + 0.045, -0.012), V(dir * 0.05, top + 0.022, -0.03), V(dir * 0.015, top + 0.012, -0.004)];
  const band = [V(0, top + 0.004, -0.04), V(0, top + 0.002, -hd + 0.01), V(0, top - 0.004, -hd - 0.002), V(0, top - 0.02, -hd - 0.003), V(0, s.h - s.lidH + 0.004, -hd + 0.004)];
  const tied = smooth([tail0, V(side * 0.035, top + 0.006, 0.04), k, ...loop(-1), k.clone().add(V(0, 0.002, 0)), ...loop(1), k.clone().add(V(0, -0.002, -0.012)), ...band], 6);
  const L = pathLength(tied);
  const loosened = smooth([V(side * 0.09, top + 0.09, 0.08), V(side * 0.05, top + 0.05, 0.05), k, V(-0.02, top + 0.024, 0), V(-0.032, top + 0.03, -0.012), V(-0.025, top + 0.016, -0.02), k.clone().add(V(0, 0, -0.004)), V(0.018, top + 0.022, -0.004), V(0.026, top + 0.026, -0.016), V(0.012, top + 0.012, -0.012), ...band], 6);
  const collapsed = smooth([V(side * 0.12, top + 0.2, 0.1), V(side * 0.07, top + 0.1, 0.06), V(side * 0.02, top + 0.03, 0.02), V(0, top + 0.01, -0.01), ...band], 6);
  // from here the far end is free: it slides over the back edge, drops to the floor and lies in soft curves
  const sliding = onFloor(smooth([V(side * 0.14, top + 0.2, 0.08), V(side * 0.06, top + 0.1, 0.02), V(0.01, top + 0.03, -0.04), V(0, top + 0.012, -hd + 0.01), V(0, top - 0.01, -hd - 0.012), V(0, top - 0.06, -hd - 0.02), V(0, 0.03, -hd - 0.03)], 6), L, V(side * 0.4, 0, -1));
  const cleared = onFloor(smooth([V(side * (hw + 0.1), top + 0.16, 0.02), V(side * (hw + 0.1), top + 0.06, 0.0), V(side * (hw + 0.09), top - 0.06, -0.01), V(side * (hw + 0.085), 0.02, -0.015)], 6), L, V(side * 0.3, 0, -1));
  const settled = onFloor(smooth([V(side * (hw + 0.09), 0.003, 0.08), V(side * (hw + 0.13), 0.003, 0.04), V(side * (hw + 0.1), 0.003, -0.01)], 8), L, V(side * 0.25, 0, -1));
  return [tied, loosened, collapsed, sliding, cleared, settled];
}

/** Keys 0-2 are anchored at the far end (tucked under the lid's back skirt). */
export const BOW_ANCHORED = [true, true, true, false, false, false];

/** Continue a path that reaches the floor with soft S-curves lying on it until it is at least L long. */
export function onFloor(path: Path, L: number, dir: THREE.Vector3, y = 0.003): Path {
  const out = path.map((p) => p.clone());
  const last = out[out.length - 1];
  if (last.y > y + 0.001) out.push(V(last.x, y, last.z));
  const d = dir.clone().setY(0).normalize(), n = V(-d.z, 0, d.x);
  const start = out[out.length - 1].clone();
  for (let i = 1; pathLength(out) < L + 0.02 && i < 400; i++) {
    const a = i * 0.012;
    out.push(start.clone().addScaledVector(d, a * 0.8).addScaledVector(n, Math.sin(a * 14) * 0.025).setY(y));
  }
  return out;
}
