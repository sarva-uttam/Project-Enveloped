// Merry Christmas template: the selected gift's flexible satin ribbon (refinement direction, 16 November
// 2026: "the ribbon is flexible fabric, not a rigid ring"). An authored, deterministic deformation, not a
// cloth simulation: eight thin strips (four band halves over the lid and down the walls, two bow loops, two
// tails) in one dynamic mesh, rebuilt each frame from (u, the pinching hand's point).
//
//   u 0.00-0.12  the hand reaches the pulled tail (ribbon at rest, tied)
//   u 0.12-0.35  pull: the bow's loops collapse into the knot while the pulled tail lengthens toward the hand
//   u 0.35-0.62  the knot rides up in the hand; each band lifts off the lid top and its end slides UP the wall
//                and round the lid's edge (the band's length is conserved: what leaves the box hangs free)
//   u 0.62-0.85  the band ends leave the corners and swing in under the hand: the ribbon hangs from the pinch
//   u 0.85-1.00  released: the ribbon drops away below the box and out of the frame (hidden once fallen)
//
// Coordinates are the gift's local frame (origin bottom centre, y up, the guest at +z). The strips never
// pass through the lid (points over the lid are kept above it) and the hanging ribbon is offset away from
// the guest (-z), behind the pinching hand. Called by gift.ts (construction) and the journey (update).
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Ribbon phases (fractions of u); the journey times the hand to these. */
export const RIBBON = { pinch: 0.12, pulled: 0.35, liftEnd: 0.62, hang: 0.85, bandW: 0.03, loopW: 0.026 } as const;

interface Strip { n: number; width: THREE.Vector3; halfW: number }
interface Band { surf: THREE.Vector3[]; cum: number[]; len: number; edge: number; out: THREE.Vector3 }

export class Ribbon {
  readonly mesh: THREE.Mesh;
  private readonly geo: THREE.BufferGeometry;
  private readonly strips: Strip[] = [];
  private readonly bands: Band[] = [];
  private readonly pts: THREE.Vector3[][] = [];
  /** The knot at rest and the end of the pulled tail (where the hand pinches). */
  readonly knot: THREE.Vector3;
  readonly tailEnd: THREE.Vector3;
  private readonly lidTop: number;
  private readonly hx: number; private readonly hz: number;
  private readonly bx: number; private readonly bz: number; private readonly under: number;
  /** Where the hand ends up (the journey's pinch path ends here); local. */
  readonly handEnd: THREE.Vector3;
  /** Fraction of the ribbon still touching the lid's top (0 once it has cleared the lid). */
  onLid = 1;
  gone = false;

  constructor(kit: Kit, dims: { w: number; d: number; top: number; lidH: number }, mat: THREE.Material) {
    const o = 0.0016; // just outside the surfaces
    const hx = dims.w / 2 + 0.004 + o, hz = dims.d / 2 + 0.004 + o; // lid overhang
    const bx = dims.w / 2 + o, bz = dims.d / 2 + o; // body walls
    const top = dims.top + o, under = dims.top - dims.lidH;
    this.lidTop = top; this.hx = hx; this.hz = hz; this.bx = bx; this.bz = bz; this.under = under;
    this.knot = V(0, top, 0);
    this.tailEnd = V(0.045, top, 0.05);
    this.handEnd = V(hx + 0.02, top + 0.06, -0.02); // released just beyond the box's right edge (within reach)
    const mk = (pts: THREE.Vector3[], out: THREE.Vector3): Band => {
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
      return { surf: pts, cum, len: cum[cum.length - 1], edge: cum[1], out };
    };
    for (const s of [1, -1]) {
      this.bands.push(mk([V(0, top, 0), V(s * hx, top, 0), V(s * hx, under, 0), V(s * bx, under, 0), V(s * bx, 0.003, 0)], V(s, 0, 0)));
      this.bands.push(mk([V(0, top, 0), V(0, top, s * hz), V(0, under, s * hz), V(0, under, s * bz), V(0, 0.003, s * bz)], V(0, 0, s)));
    }
    const N = 16;
    for (let i = 0; i < 4; i++) this.strips.push({ n: N, width: i % 2 === 0 ? V(0, 0, 1) : V(1, 0, 0), halfW: RIBBON.bandW / 2 });
    for (let i = 0; i < 2; i++) this.strips.push({ n: 12, width: V(0, 0, 1), halfW: RIBBON.loopW / 2 }); // loops
    for (let i = 0; i < 2; i++) this.strips.push({ n: 6, width: V(-0.6, 0, 0.8).normalize(), halfW: RIBBON.loopW / 2 }); // tails
    let verts = 0;
    const index: number[] = [];
    for (const s of this.strips) {
      this.pts.push(Array.from({ length: s.n }, () => V()));
      for (let i = 0; i + 1 < s.n; i++) { const a = verts + i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      verts += s.n * 2;
    }
    this.geo = kit.reg.geometry(new THREE.BufferGeometry());
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    this.geo.setIndex(index);
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.name = 'giftRibbon'; this.mesh.castShadow = false; this.mesh.frustumCulled = false;
    this.update(0, this.tailEnd);
  }

  /** Point on a band's surface path at arc length `s`. */
  private surfAt(b: Band, s: number, out: THREE.Vector3): THREE.Vector3 {
    const c = b.cum; let i = 1;
    while (i < c.length - 1 && s > c[i]) i++;
    const f = Math.min(1, Math.max(0, (s - c[i - 1]) / (c[i] - c[i - 1])));
    return out.lerpVectors(b.surf[i - 1], b.surf[i], f);
  }

  /** A length-preserving sagging curve from a to b: a quadratic Bezier whose control point is displaced by
   *  `s` along `away` (outward and down), with `s` solved by bisection so the curve's arc length is `len`. */
  private sagCurve(a: THREE.Vector3, b: THREE.Vector3, len: number, t: number, out: THREE.Vector3, away = V()): THREE.Vector3 {
    const c = a.distanceTo(b);
    // bands billow outward (away from the box) and slightly up, so slack never folds into the lid; with no
    // outward direction (the tails) the slack simply hangs down
    const d = away.lengthSq() > 0 ? away.clone().add(V(0, 0.25, 0)).normalize() : V(0, -1, 0);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const ctrl = (s: number): THREE.Vector3 => mid.clone().addScaledVector(d, s);
    let s = 0;
    if (len > c * 1.0005) {
      const arc = (m: THREE.Vector3): number => { let L = 0, px = a.x, py = a.y, pz = a.z; for (let i = 1; i <= 16; i++) { const u = i / 16, w = 1 - u; const x = a.x * w * w + m.x * 2 * w * u + b.x * u * u, y = a.y * w * w + m.y * 2 * w * u + b.y * u * u, z = a.z * w * w + m.z * 2 * w * u + b.z * u * u; L += Math.hypot(x - px, y - py, z - pz); px = x; py = y; pz = z; } return L; };
      let lo = 0, hi = len;
      for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (arc(ctrl(m)) < len) lo = m; else hi = m; }
      s = (lo + hi) / 2;
    }
    const m = ctrl(s), u = 1 - t;
    return out.set(0, 0, 0).addScaledVector(a, u * u).addScaledVector(m, 2 * u * t).addScaledVector(b, t * t);
  }

  /** Keep a point out of the box: a point inside the lid or the body is pushed out through the nearest face
   *  (the space under the lid's overhang, beside the walls, is outside and left alone). */
  private clear(p: THREE.Vector3): void {
    const push = (x0: number, z0: number, y0: number, y1: number, top: boolean): void => {
      if (Math.abs(p.x) >= x0 || Math.abs(p.z) >= z0 || p.y <= y0 || p.y >= y1) return;
      const dx = x0 - Math.abs(p.x), dz = z0 - Math.abs(p.z), dy = top ? y1 - p.y : Infinity;
      if (dy <= dx && dy <= dz) p.y = y1;
      else if (dx <= dz) p.x = Math.sign(p.x || 1) * x0;
      else p.z = Math.sign(p.z || 1) * z0;
    };
    push(this.hx, this.hz, this.under, this.lidTop, true); // the lid
    push(this.bx, this.bz, 0, this.under, false); // the body walls
  }

  /** Pose the ribbon for untie progress `u` (0..1) with the pinching hand at `hand` (gift local). After u
   *  passes RIBBON.hang the ribbon falls; `fall` is seconds since release (derived by the caller from u). */
  update(u: number, hand: THREE.Vector3, fall = 0): void {
    const pull = sstep(RIBBON.pinch, RIBBON.pulled, u);
    const lift = sstep(RIBBON.pulled, RIBBON.liftEnd, u);
    const swing = sstep(RIBBON.liftEnd, RIBBON.hang, u);
    const released = u >= RIBBON.hang;
    const H = released ? this.handEnd.clone() : hand.clone();
    // the knot: fixed while the loops pull through, then rides up into the hand
    const K = this.knot.clone().lerp(H, sstep(RIBBON.pulled, RIBBON.pulled + 0.08, u));
    const tmp = V();
    // band halves
    let onLid = 0;
    this.bands.forEach((b, bi) => {
      const P = this.pts[bi], n = P.length;
      const corner = b.surf[1];
      // where the band's end lies on the surface path: it slides up with the lift, and further (round the
      // corner, onto the lid top) whenever the rising knot needs the length: the band never stretches
      let e = b.len - lift * (b.len - b.edge);
      e = Math.min(e, b.len + b.edge - K.distanceTo(corner) * 1.01);
      if (e < b.edge) { let s = b.edge; while (s > 0 && K.distanceTo(this.surfAt(b, s, tmp)) > b.len * 0.98) s -= 0.004; e = Math.max(0, s); }
      const endPt = this.surfAt(b, Math.min(e, b.edge), V());
      // it hangs from the pinch just outside the box's right side (behind the hand, away from the guest)
      const hang = H.clone().add(V(Math.max(0.03, this.hx + 0.03 - H.x), -0.55 * b.len, -0.04 + 0.012 * bi));
      for (let i = 0; i < n; i++) {
        const sig = (i / (n - 1)) * b.len; // material position from the knot end
        if (lift <= 0) { this.surfAt(b, sig, P[i]); continue; }
        if (swing <= 0 && e >= b.edge) {
          const freeLen = b.len - (e - b.edge);
          if (sig <= freeLen) this.sagCurve(K, corner, freeLen, sig / freeLen, P[i], b.out);
          else this.surfAt(b, e - (b.len - sig), P[i]);
        } else {
          // the end leaves the surface and swings in to hang under the hand (arching over, never through)
          const over = endPt.clone().lerp(hang, 0.5).add(V(0, 0.09 * (1 - swing), 0));
          const t = swing, w = 1 - t;
          const end = V().addScaledVector(endPt, w * w).addScaledVector(over, 2 * w * t).addScaledVector(hang, t * t);
          this.sagCurve(K, end, b.len, sig / b.len, P[i], b.out);
        }
        this.clear(P[i]);
      }
      onLid += lift <= 0 ? 1 : swing > 0 ? 0 : Math.max(0, Math.min(1, (e - b.edge) / (b.len - b.edge)) * (1 - lift));
    });
    this.onLid = onLid / this.bands.length;
    // bow loops: collapse toward the knot as the pulled tail draws them through
    const ls = 1 - pull;
    for (let li = 0; li < 2; li++) {
      const P = this.pts[4 + li], n = P.length, s = li === 0 ? 1 : -1;
      const dir = V(s * 0.95, 0.15, 0.3).normalize(), up = V(0, 1, 0.25).normalize();
      for (let i = 0; i < n; i++) {
        const th = (i / (n - 1)) * Math.PI * 2;
        P[i].copy(K).addScaledVector(dir, ls * 0.055 * (1 - Math.cos(th)) / 2 * 1.6).addScaledVector(up, ls * 0.022 * Math.sin(th) + ls * 0.012);
        this.clear(P[i]);
      }
    }
    // tails: the pulled tail runs from the knot to the hand; the other shortens into the knot
    {
      const P = this.pts[6], n = P.length;
      for (let i = 0; i < n; i++) { this.sagCurve(K, H, Math.max(K.distanceTo(H), 0.06 * (1 - lift)), i / (n - 1), P[i]); this.clear(P[i]); }
      const Q = this.pts[7], end = K.clone().add(V(-0.035, -0.002, 0.05).multiplyScalar(ls));
      for (let i = 0; i < Q.length; i++) { Q[i].lerpVectors(K, end, i / (Q.length - 1)); this.clear(Q[i]); }
    }
    // released: the whole ribbon drops away
    if (released) {
      const drop = V(0.04 * fall, -4.9 * fall * fall, -0.05 * fall);
      for (const P of this.pts) for (const p of P) p.add(drop);
    }
    this.gone = released && fall > 0.5;
    this.mesh.visible = !this.gone;
    this.write();
  }

  private write(): void {
    const pos = this.geo.getAttribute('position') as THREE.BufferAttribute;
    let v = 0;
    this.strips.forEach((s, si) => {
      for (const p of this.pts[si]) {
        pos.setXYZ(v++, p.x - s.width.x * s.halfW, p.y - s.width.y * s.halfW, p.z - s.width.z * s.halfW);
        pos.setXYZ(v++, p.x + s.width.x * s.halfW, p.y + s.width.y * s.halfW, p.z + s.width.z * s.halfW);
      }
    });
    pos.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.geo.computeBoundingSphere();
  }

  /** Every ribbon point (local), for the checks. */
  points(): THREE.Vector3[] { return this.pts.flat().map((p) => p.clone()); }
}
