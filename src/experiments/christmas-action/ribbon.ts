// Christmas main action: a soft fabric ribbon (controlled deformation, not a cloth simulation).
//
// SoftRibbon (reusable): a flat strip of constant length L drawn along a centre line. The centre line comes from
// authored keyframe paths blended by a single parameter; each blended path is resampled to N points at equal
// arc length (extending its free end if a blend came out short), so the ribbon never stretches, shrinks or
// breaks. The strip's width direction is carried along the path by parallel transport (no sudden twists); each
// key also carries a fold amount, a gentle roll of the width direction along the length, so loose fabric shows
// soft folds while a ribbon lying flat on the lid stays flat. One end can be pinned to a moving point (the
// fingers) with a smooth falloff along the ribbon.
//
// Christmas configuration (bowKeys): a simple releasable bow on the lid, pulled undone in one action drawn
// upwards and towards the guest so the pinching hand stays in the portrait frame: tied, loosened, loops
// collapsed, slipping off over the lid's back edge, then let go to fall under gravity and lie on the floor.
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

/** A ribbon key: its centre line and how much the loose fabric rolls into soft folds (radians). */
export interface RibbonKey { path: Path; fold: number }

export class SoftRibbon {
  readonly mesh: THREE.Mesh;
  readonly keys: Path[];
  readonly folds: number[];
  readonly L: number;
  /** Current centre line (n points, local to the mesh's parent). */
  points: Path;
  /** Current fold amount (radians). */
  fold = 0;
  /** Floor height in the ribbon's frame (the strip lies on it rather than passing through), if any. */
  floorY: number | null = null;
  /** Blends from this key on are linear in u (the caller supplies the timing, e.g. a gravity fall). */
  linearFrom = Infinity;
  private readonly geo: THREE.BufferGeometry;

  /**
   * `keys[0]` sets the length. `anchoredAtEnd[i]` marks keys whose far end is fixed (tucked under the lid):
   * those are measured from the far end, so any spare length appears at the free tail the fingers hold.
   */
  constructor(keys: RibbonKey[], material: THREE.Material, readonly width = 0.032, readonly n = 120, private readonly anchoredAtEnd: boolean[] = []) {
    this.L = pathLength(keys[0].path);
    this.keys = keys.map((k, i) => (anchoredAtEnd[i] ? resample([...k.path].reverse(), n, this.L).reverse() : resample(k.path, n, this.L)));
    this.folds = keys.map((k) => k.fold);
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
    const k = Math.min(this.keys.length - 1.0001, Math.max(0, u)), i = Math.floor(k), f = k - i, e = i >= this.linearFrom ? f : f * f * (3 - 2 * f);
    const j = Math.min(i + 1, this.keys.length - 1);
    const A = this.keys[i], B = this.keys[j];
    this.fold = this.folds[i] + (this.folds[j] - this.folds[i]) * e;
    let p: Path = A.map((a, m) => a.clone().lerp(B[m], e));
    if (pin) {
      const off = pin.clone().sub(p[0]).multiplyScalar(pinWeight);
      p = p.map((q, m) => { const s = (m / (this.n - 1)) * this.L, w = Math.max(0, 1 - s / pinReach); return q.clone().addScaledVector(off, w * w * (3 - 2 * w)); });
    }
    // between two anchored keys the far end stays fixed: measure from it, so the slack moves to the free tail
    // (a pinned tail is measured from the fingers instead: the far end then slides as the ribbon is drawn)
    const anchored = !(pin && pinWeight > 0.5) && !!this.anchoredAtEnd[i] && !!this.anchoredAtEnd[j];
    this.points = anchored ? resample([...p].reverse(), this.n, this.L).reverse() : resample(p, this.n, this.L);
    if (this.floorY !== null) { const f = this.floorY + 0.002; for (const q of this.points) if (q.y < f) q.y = f; }
    this.rebuild();
  }

  private rebuild(): void {
    const P = this.points, n = this.n, pos = this.geo.getAttribute('position') as THREE.BufferAttribute, nrm = this.geo.getAttribute('normal') as THREE.BufferAttribute;
    const t = new THREE.Vector3(), side = new THREE.Vector3(), normal = new THREE.Vector3(), prevT = new THREE.Vector3(), w = new THREE.Vector3();
    // initial width direction: across the first segment, horizontal where possible
    t.subVectors(P[1], P[0]).normalize();
    side.crossVectors(t, new THREE.Vector3(0, 1, 0));
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    prevT.copy(t);
    const q = new THREE.Quaternion(), roll = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      t.subVectors(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]).normalize();
      q.setFromUnitVectors(prevT, t);
      side.applyQuaternion(q).projectOnPlane(t).normalize();   // parallel transport: no sudden twists
      prevT.copy(t);
      // soft folds: the loose fabric rolls gently back and forth along its length (none where it lies flat)
      const s = (i / (n - 1)) * this.L;
      roll.setFromAxisAngle(t, this.fold * Math.sin(s * 38) * Math.min(1, s / 0.04));
      w.copy(side).applyQuaternion(roll);
      normal.crossVectors(t, w).normalize();   // matches the triangles' winding (front faces lit correctly)
      const h = this.width / 2;
      pos.setXYZ(i * 2, P[i].x - w.x * h, P[i].y - w.y * h, P[i].z - w.z * h);
      pos.setXYZ(i * 2 + 1, P[i].x + w.x * h, P[i].y + w.y * h, P[i].z + w.z * h);
      nrm.setXYZ(i * 2, normal.x, normal.y, normal.z); nrm.setXYZ(i * 2 + 1, normal.x, normal.y, normal.z);
    }
    pos.needsUpdate = true; nrm.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }

  /** The pulled end (point 0). */
  get end(): THREE.Vector3 { return this.points[0]; }

  /** The authored pulled-end position for key parameter u (the keys' point 0 blended, without resampling): a
   *  smooth path for the fingers to follow, which a pinned update then holds the ribbon to. */
  endAt(u: number): THREE.Vector3 {
    const k = Math.min(this.keys.length - 1.0001, Math.max(0, u)), i = Math.floor(k), f = k - i, e = i >= this.linearFrom ? f : f * f * (3 - 2 * f);
    return this.keys[i][0].clone().lerp(this.keys[Math.min(i + 1, this.keys.length - 1)][0], e);
  }
}

/** Gold satin: soft two-tone sheen across the width with darker selvedges (pixel texture). */
export function ribbonMaterial(): THREE.MeshStandardMaterial {
  const W = 8, H = 8, data = new Uint8Array(W * H * 4), col = new THREE.Color();
  // flat satin: an even face, a faint sheen running lengthwise and darker woven edges (no diagonal marks or
  // rounded highlight, which read as a twisted cord or a pipe)
  const across = ['#c4923a', '#dcac4e', '#dfb052', '#e6bb5e', '#e4b85a', '#ddad4f', '#d9a94b', '#c4923a'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { col.set(across[x]); data.set([col.r * 255, col.g * 255, col.b * 255, 255], (y * W + x) * 4); }
  const tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.needsUpdate = true;
  // matte and partly self-lit, so the strip's lighting stays even across its width (a flat band, not a tube)
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide });
}

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Where the ribbon falls, in the box base's frame while the box is held up. */
export interface RibbonRest {
  /** Horizontal direction (box frame) along which the fallen ribbon lies on the floor. */
  out: THREE.Vector3;
  /** Floor height in the box frame (negative: the box is held above the floor). */
  floorY: number;
}

/**
 * The bow's keyframes in the box base's frame (origin at the base centre, lid top at y = s.h, +z towards the
 * guest). Point 0 is the tail the fingers pull; the far end is tucked under the back of the lid's skirt.
 *   0 tied       the tail hanging over the lid's front edge, two upright loops at the knot facing the guest, the
 *                band across the lid and down its back
 *   1 loosened   the tail drawn up and towards the guest, loops shrinking as their length feeds the tail
 *   2 collapsed  no loops left; the ribbon runs from the raised tail over the front edge, the knot and the band
 *   3 sliding    the band slips off over the back edge; the ribbon curves over the lid from the hand
 *   4 fallen     let go: lying in soft curves on the floor below the box (reached by a gravity fall)
 */
export function bowKeys(s: GiftSize, rest: RibbonRest, side = 1): RibbonKey[] {
  const top = s.h + 0.004, hd = s.d / 2 + 0.006, k = V(0, top + 0.014, 0.012), x = side * 0.012;
  // upright loops in the plane facing the guest: out from the knot, up and over, down and back in
  // (the loops lean back over the lid, so from the guest's raised view they show their face, not their edge)
  const lean = (p: THREE.Vector3): THREE.Vector3 => { const dy = p.y - top; return V(p.x, top + dy * 0.75, p.z - dy * 0.75); };
  const loop = (dir: number, r = 1): THREE.Vector3[] => [V(dir * 0.022 * r, top + 0.034 * r, 0.012), V(dir * 0.048 * r, top + 0.064 * r, 0.008), V(dir * 0.074 * r, top + 0.05 * r, 0.004), V(dir * 0.07 * r, top + 0.018 * r, 0.006), V(dir * 0.032 * r, top + 0.01, 0.01)].map(lean);
  const band = [V(0, top + 0.004, -0.045), V(0, top + 0.002, -hd + 0.012), V(0, top - 0.004, -hd - 0.002), V(0, top - 0.02, -hd - 0.003), V(0, s.h - s.lidH + 0.004, -hd + 0.004)];
  const toKnot = [V(x, top + 0.004, hd - 0.008), V(x * 0.5, top + 0.008, 0.045)];
  const tied = smooth([V(x, top - 0.036, hd + 0.004), V(x, top - 0.012, hd + 0.003), ...toKnot, k, ...loop(-1), k.clone().add(V(0, 0.002, 0)), ...loop(1), k.clone().add(V(0, -0.002, -0.014)), ...band], 6);
  const L = pathLength(tied);
  // pulled up and out to the right; the slack the undone loops release droops down the box's front (constant length)
  const edge = V(x, top + 0.002, hd + 0.004);
  const drawn = (hand: THREE.Vector3, rest: THREE.Vector3[]): Path => { const r = smooth(rest, 6); return [...drape(hand, edge, L - pathLength(r) - edge.distanceTo(r[0]), hd + 0.008), ...r]; };
  const loosened = drawn(V(x + 0.02, top + 0.05, hd + 0.03), [V(x * 0.5, top + 0.008, 0.045), k, ...loop(-1, 0.6), k.clone().add(V(0, 0, -0.004)), ...loop(1, 0.55), k.clone().add(V(0, -0.002, -0.014)), ...band]);
  const collapsed = drawn(V(x + 0.035, top + 0.08, hd + 0.05), [V(x, top + 0.012, hd - 0.01), V(x * 0.5, top + 0.01, 0.03), V(0, top + 0.01, -0.012), ...band]);
  // from here the far end is free: it slips off over the back edge and hangs behind the box
  const sliding = smooth([V(x + 0.05, top + 0.1, hd + 0.065), V(x + 0.03, top + 0.05, hd + 0.03), V(x * 0.5, top + 0.014, 0.02), V(0, top + 0.012, -hd + 0.015), V(0, top - 0.006, -hd - 0.012), V(0, top - 0.05, -hd - 0.022), V(0, top - 0.12, -hd - 0.03)], 6);
  // let go: it falls and lies in loose curves on the floor, drifting a little towards the guest's feet (below
  // the view, so the fallen ribbon does not sit in the working composition)
  const o = rest.out.clone().setY(0).normalize(), fy = rest.floorY + 0.003;
  const fallen = onFloor(smooth([V(x + 0.1, fy, hd + 0.17), V(0.1, fy, hd + 0.13), V(0.06, fy, hd + 0.08), V(0.02, fy, hd + 0.04)], 8), L, o, fy);
  return [
    { path: tied, fold: 0 }, { path: loosened, fold: 0.18 }, { path: collapsed, fold: 0.3 },
    { path: sliding, fold: 0.34 }, { path: fallen, fold: 0.22 },
  ];
}

/** A drooping run from `a` to `b` whose length is `extra` beyond the straight distance (a parabolic sag down,
 *  kept in front of the plane z = zMin so it never passes into the box's front face). */
export function drape(a: THREE.Vector3, b: THREE.Vector3, length: number, zMin: number): Path {
  const make = (depth: number): Path => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) { const s = i / 8, p = a.clone().lerp(b, s); p.y -= depth * 4 * s * (1 - s); p.z = Math.max(p.z, zMin + 0.012 * Math.sin(Math.PI * s)); pts.push(p); }
    return smooth(pts, 6).slice(0, -1);
  };
  let lo = 0, hi = 0.4;
  if (pathLength(make(0)) >= length) return make(0);
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (pathLength(make(m)) + 0 < length) lo = m; else hi = m; }
  return make((lo + hi) / 2);
}

/** Keys 0-2 are anchored at the far end (tucked under the lid's back skirt). */
export const BOW_ANCHORED = [true, true, true, false, false];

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
