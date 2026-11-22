// Hands component: procedural skinned geometry for one arm (skin surface and sleeve). No materials here.
//
// SKIN: the bind-pose arm is described as a signed-distance field (a lofted forearm-and-palm section,
// thenar and hypothenar pads, an elbow, and tapered round cones for every phalanx and the thumb), combined
// with smooth unions where flesh meets (palm-thumb web, finger bases) and a hard union between neighbouring
// fingers (no webbing). The surface is extracted with surface nets, so knuckles, the thumb web and the
// wrist are one continuous surface, not separate parts.
// WEIGHTS: finger and thumb vertices are weighted along their chain (blending across each joint over about
// half the joint radius); palm and forearm vertices by position along the arm (the forearm rotation is spread
// from elbow to wrist through the twist bone); palm vertices near a finger base also follow that finger.
// MARKS: per-vertex fields (nail, crease, palmar side, bind height) that the style's shader thresholds per
// pixel, so nails and creases keep crisp edges at any tessellation.
// SLEEVE: a lofted tube with real UVs (pattern textures), weighted like the forearm skin.
// The left arm is the right arm mirrored (x negated, winding reversed).
import * as THREE from 'three';
import { ADULT_MALE, FINGERS, type Anatomy } from './anatomy';
import { BONE_NAMES, bindLayout, bindWorld, type BoneName } from './skeleton';

const BI = Object.fromEntries(BONE_NAMES.map((n, i) => [n, i])) as Record<BoneName, number>;
type W = Partial<Record<BoneName, number>>;
const smoothstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smin = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

/** Round cone (tapered capsule) distance, after Inigo Quilez. */
function roundCone(px: number, py: number, pz: number, a: THREE.Vector3, b: THREE.Vector3, r1: number, r2: number): number {
  const bax = b.x - a.x, bay = b.y - a.y, baz = b.z - a.z;
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - a.x, pay = py - a.y, paz = pz - a.z;
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

function ellipsoid(px: number, py: number, pz: number, c: THREE.Vector3, r: THREE.Vector3): number {
  const x = (px - c.x) / r.x, y = (py - c.y) / r.y, z = (pz - c.z) / r.z;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  const x1 = x / r.x, y1 = y / r.y, z1 = z / r.z;
  const k1 = Math.sqrt(x1 * x1 + y1 * y1 + z1 * z1);
  return k1 > 1e-9 ? (k0 * (k0 - 1)) / k1 : -Math.min(r.x, r.y, r.z);
}

// ------------------------------------------------------------------------------------------ the field

interface Seg { a: THREE.Vector3; b: THREE.Vector3; r1: number; r2: number; bone: BoneName; lo: THREE.Vector3; hi: THREE.Vector3 }
interface Chain { name: string; segs: Seg[]; /** Arc length at each segment start, and joint blend half-widths. */ s0: number[]; blend: number[]; bones: BoneName[] }
interface Profile { y: number; rx: number; rz: number; n: number }

/** The arm's distance field and the data the weights need (bind space, right arm). */
export class ArmField {
  readonly chains: Chain[] = [];
  readonly profile: Profile[];
  readonly capY0: number; readonly capSlope: number; readonly capX0: number;
  readonly thenar: { c: THREE.Vector3; r: THREE.Vector3 };
  readonly hypo: { c: THREE.Vector3; r: THREE.Vector3 };
  readonly elbow: { c: THREE.Vector3; r: number };
  readonly yMin: number;
  readonly lo = new THREE.Vector3(Infinity, Infinity, Infinity);
  readonly hi = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  readonly palmCx: number;
  readonly bindW: Record<BoneName, THREE.Matrix4>;
  readonly lens: Record<string, number> = {};

  constructor(readonly a: Anatomy = ADULT_MALE) {
    const F = a.fore, P = a.palm;
    this.yMin = -0.13;
    this.palmCx = P.centreX;
    this.profile = [
      { y: this.yMin, rx: 0.043, rz: 0.043, n: 2 },
      { y: -0.04, rx: 0.041, rz: 0.039, n: 2 },
      { y: 0.0, rx: a.foreR.elbow[0], rz: a.foreR.elbow[1], n: 2 },
      { y: a.foreR.bellyAt, rx: a.foreR.belly[0], rz: a.foreR.belly[1], n: 2.1 },
      { y: F * 0.68, rx: (a.foreR.belly[0] + a.foreR.wrist[0]) * 0.5 - 0.002, rz: (a.foreR.belly[1] + a.foreR.wrist[1]) * 0.5 - 0.002, n: 2.2 },
      { y: F - 0.018, rx: a.foreR.wrist[0], rz: a.foreR.wrist[1], n: 2.4 },
      { y: F + 0.012, rx: (a.foreR.wrist[0] + P.wrist[0]) / 2, rz: (a.foreR.wrist[1] + P.wrist[1]) / 2, n: 2.6 },
      { y: F + 0.03, rx: P.wrist[0], rz: P.wrist[1], n: 2.9 },
      { y: F + P.length * 0.55, rx: P.mid[0], rz: P.mid[1], n: 3.3 },
      { y: F + P.length, rx: P.knuckle[0], rz: P.knuckle[1], n: 3.6 },
    ];
    const iM = a.fingers.index.mcp, lM = a.fingers.little.mcp;
    this.capSlope = (lM[1] - iM[1]) / (lM[0] - iM[0]);
    this.capX0 = iM[0];
    this.capY0 = F + iM[1] - 0.002;
    this.thenar = { c: new THREE.Vector3(-0.02, F + 0.036, -0.0085), r: new THREE.Vector3(0.0165, 0.027, 0.0125) };
    this.hypo = { c: new THREE.Vector3(0.0255, F + 0.042, -0.006), r: new THREE.Vector3(0.0115, 0.031, 0.0115) };
    this.elbow = { c: new THREE.Vector3(0, -0.006, 0.02), r: 0.019 };
    this.bindW = bindWorld(bindLayout(a, 1));
    const at = (n: BoneName, y = 0): THREE.Vector3 => new THREE.Vector3(0, y, 0).applyMatrix4(this.bindW[n]);
    const seg = (A: THREE.Vector3, B: THREE.Vector3, r1: number, r2: number, bone: BoneName): Seg => {
      const m = Math.max(r1, r2) + 0.004;
      return { a: A, b: B, r1, r2, bone, lo: new THREE.Vector3(Math.min(A.x, B.x) - m, Math.min(A.y, B.y) - m, Math.min(A.z, B.z) - m), hi: new THREE.Vector3(Math.max(A.x, B.x) + m, Math.max(A.y, B.y) + m, Math.max(A.z, B.z) + m) };
    };
    for (const f of FINGERS) {
      const s = a.fingers[f];
      const mcp = at(`${f}1`), pip = at(`${f}2`), dip = at(`${f}3`), tip = at(`${f}3`, s.len[2]);
      const dir = pip.clone().sub(mcp).normalize();
      const base = mcp.clone().addScaledVector(dir, -0.013).add(new THREE.Vector3(0, 0, 0.001));
      const segs = [seg(base, mcp, s.r[0] * 0.98, s.r[0], 'hand'), seg(mcp, pip, s.r[0], s.r[1], `${f}1`), seg(pip, dip, s.r[1], s.r[2], `${f}2`), seg(dip, tip, s.r[2], s.r[3], `${f}3`)];
      this.addChain(f, segs, [0.0055, s.r[1] * 0.55, s.r[2] * 0.52]);
      this.lens[f] = s.len[2];
    }
    {
      const t = a.thumb;
      const cmc = at('thumb1'), mcp = at('thumb2'), ip = at('thumb3'), tip = at('thumb3', t.len[2]);
      const dir = mcp.clone().sub(cmc).normalize();
      const base = cmc.clone().addScaledVector(dir, -0.01);
      const segs = [seg(base, cmc, t.r[0] * 0.9, t.r[0], 'hand'), seg(cmc, mcp, t.r[0], t.r[1], 'thumb1'), seg(mcp, ip, t.r[1], t.r[2], 'thumb2'), seg(ip, tip, t.r[2], t.r[3], 'thumb3')];
      this.addChain('thumb', segs, [0.012, t.r[1] * 0.55, t.r[2] * 0.52]);
      this.lens.thumb = t.len[2];
    }
    this.lo.min(new THREE.Vector3(-P.knuckle[0] - 0.006 + P.centreX, this.yMin, -0.046));
    this.hi.max(new THREE.Vector3(0.05, F + P.length + 0.01, 0.046));
  }

  private addChain(name: string, segs: Seg[], blend: number[]): void {
    const s0: number[] = [];
    let s = 0;
    for (const g of segs) { s0.push(s); s += g.a.distanceTo(g.b); this.lo.min(g.lo); this.hi.max(g.hi); }
    s0.push(s);
    this.chains.push({ name, segs, s0, blend, bones: segs.map((g) => g.bone) });
  }

  /** Lofted forearm-and-palm section. */
  loft(x: number, y: number, z: number): number {
    const P = this.profile;
    let i = 0;
    while (i < P.length - 2 && y > P[i + 1].y) i++;
    const t = Math.min(1, Math.max(0, (y - P[i].y) / (P[i + 1].y - P[i].y)));
    const e = t * t * (3 - 2 * t);
    const rx = P[i].rx + (P[i + 1].rx - P[i].rx) * e, rz = P[i].rz + (P[i + 1].rz - P[i].rz) * e, n = P[i].n + (P[i + 1].n - P[i].n) * t;
    const cx = this.palmCx * smoothstep(this.a.fore - 0.02, this.a.fore + 0.03, y);
    const ax = Math.abs(x - cx) / rx, az = Math.abs(z) / rz;
    const side = (Math.pow(Math.pow(ax, n) + Math.pow(az, n), 1 / n) - 1) * Math.min(rx, rz);
    const capTop = y - (this.capY0 + this.capSlope * (x - this.capX0));
    const capBot = this.yMin - y;
    const cap = Math.max(capTop, capBot);
    const rr = 0.009;
    const qx = side + rr, qy = cap + rr;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rr;
  }

  palm(x: number, y: number, z: number): number {
    let d = this.loft(x, y, z);
    d = smin(d, ellipsoid(x, y, z, this.thenar.c, this.thenar.r), 0.012);
    d = smin(d, ellipsoid(x, y, z, this.hypo.c, this.hypo.r), 0.01);
    d = smin(d, Math.hypot(x - this.elbow.c.x, y - this.elbow.c.y, z - this.elbow.c.z) - this.elbow.r, 0.02);
    return d;
  }

  chainDist(c: Chain, x: number, y: number, z: number, far = 0.03): number {
    let d = far;
    for (const g of c.segs) {
      if (x < g.lo.x || y < g.lo.y || z < g.lo.z || x > g.hi.x || y > g.hi.y || z > g.hi.z) continue;
      const v = roundCone(x, y, z, g.a, g.b, g.r1, g.r2);
      d = d === far ? v : smin(d, v, 0.002);
    }
    return d;
  }

  /** Full distance (negative inside). */
  dist(x: number, y: number, z: number): number {
    let d = this.palm(x, y, z);
    const thumb = this.chains[4];
    d = smin(d, this.chainDist(thumb, x, y, z), 0.013);
    let fm = 0.03;
    for (let i = 0; i < 4; i++) fm = Math.min(fm, this.chainDist(this.chains[i], x, y, z));
    return smin(d, fm, 0.0075);
  }

  /** Arc position along a chain (projection onto its nearest segment). */
  chainS(c: Chain, p: THREE.Vector3): { s: number; seg: number; t: number } {
    let best = Infinity, out = { s: 0, seg: 0, t: 0 };
    c.segs.forEach((g, i) => {
      const ab = g.b.clone().sub(g.a), l2 = ab.lengthSq();
      const t = Math.min(1, Math.max(0, p.clone().sub(g.a).dot(ab) / l2));
      const q = g.a.clone().addScaledVector(ab, t);
      const d = q.distanceTo(p) - (g.r1 + (g.r2 - g.r1) * t);
      if (d < best) { best = d; out = { s: c.s0[i] + t * Math.sqrt(l2), seg: i, t }; }
    });
    return out;
  }

  /** Weights along a chain: bone i up to joint i, blended over +-blend[i] around each joint. */
  chainWeights(c: Chain, s: number): W {
    const w: W = {};
    // joints sit at the start of segments 1..3 (MCP/CMC, PIP/MCP, DIP/IP)
    let carry = 1;
    for (let j = 0; j < 3; j++) {
      const sj = c.s0[j + 1], b = c.blend[j];
      const next = smoothstep(sj - b, sj + b, s);
      const here = carry * (1 - next);
      w[c.bones[j]] = (w[c.bones[j]] ?? 0) + here;
      carry *= next;
    }
    w[c.bones[3]] = (w[c.bones[3]] ?? 0) + carry;
    return w;
  }

  /** Forearm / palm weights from the bind height. `handCap` limits the hand bone's share (sleeves). */
  armWeights(y: number, handCap = 1): W {
    const F = this.a.fore;
    const upper = 1 - smoothstep(-0.035, 0.02, y);
    // across the wrist (F - 0.036 .. F + 0.026): twist -> wrist helper (half the bend) -> hand
    const s = Math.min(1, Math.max(0, (y - (F - 0.036)) / 0.062));
    const hand = Math.min(handCap, smoothstep(0.5, 1, s));
    const wrist = Math.min(1 - hand, smoothstep(0, 0.5, s));
    const twist = smoothstep(0.03, F * 0.62, y) * (1 - hand - wrist) * (1 - upper);
    const fore = Math.max(0, 1 - upper - hand - wrist - twist);
    return { upper, fore, twist, wrist, hand };
  }
}

// ------------------------------------------------------------------------------------------ surface nets

export interface MeshStats { vertices: number; triangles: number; gridCells: number; buildMs: number }

function mixW(a: W, b: W, t: number): W {
  const o: W = {};
  for (const k of Object.keys(a) as BoneName[]) o[k] = (o[k] ?? 0) + (a[k] ?? 0) * (1 - t);
  for (const k of Object.keys(b) as BoneName[]) o[k] = (o[k] ?? 0) + (b[k] ?? 0) * t;
  return o;
}

/** Owner of each skin vertex: 0..3 fingers, 4 thumb, 5 palm/forearm. */
export const CHAIN_PALM = 5;

/**
 * Build the right arm's skin geometry in bind space. Attributes: position, normal, skinIndex, skinWeight,
 * aMark (nail, crease, palmar, unused), aBindY, and aChain (owner chain, for contact solves).
 */
export function buildSkinGeometry(a: Anatomy = ADULT_MALE, cell = 0.0028): { geometry: THREE.BufferGeometry; field: ArmField; stats: MeshStats } {
  const t0 = performance.now();
  const F = new ArmField(a);
  const lo = F.lo.clone().subScalar(cell * 2), hi = F.hi.clone().addScalar(cell * 2);
  // the grid is finer across the arm than along the forearm (a smooth tube needs few rings)
  const ys: number[] = [];
  // (start low enough that the first two rows lie outside the arm, so the bottom cap closes)
  for (let y = lo.y - cell * 3; y < a.fore - 0.035; y += cell * 2.2) ys.push(y);
  for (let y = ys.length ? ys[ys.length - 1] + cell : lo.y; y <= hi.y + cell; y += cell) ys.push(y);
  const nx = Math.ceil((hi.x - lo.x) / cell) + 1, ny = ys.length, nz = Math.ceil((hi.z - lo.z) / cell) + 1;
  const val = new Float32Array(nx * ny * nz);
  const idx = (i: number, j: number, k: number): number => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = lo.x + i * cell, y = ys[j], z = lo.z + k * cell;
    val[idx(i, j, k)] = y < F.yMin - cell * 1.5 ? 0.01 : F.dist(x, y, z);
  }
  // one vertex per sign-changing cell: the mean of its edge crossings
  const cellVert = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const cidx = (i: number, j: number, k: number): number => i + (nx - 1) * (j + (ny - 1) * k);
  const pos: number[] = [];
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const corner = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      const v = val[idx(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
      corner[c] = v;
      if (v < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [e0, e1] of EDGES) {
      const v0 = corner[e0], v1 = corner[e1];
      if ((v0 < 0) === (v1 < 0)) continue;
      const t = v0 / (v0 - v1);
      sx += (e0 & 1) + ((e1 & 1) - (e0 & 1)) * t;
      sy += ((e0 >> 1) & 1) + (((e1 >> 1) & 1) - ((e0 >> 1) & 1)) * t;
      sz += ((e0 >> 2) & 1) + (((e1 >> 2) & 1) - ((e0 >> 2) & 1)) * t;
      n++;
    }
    cellVert[cidx(i, j, k)] = pos.length / 3;
    pos.push(lo.x + (i + sx / n) * cell, ys[j] + (ys[j + 1] - ys[j]) * (sy / n), lo.z + (k + sz / n) * cell);
  }
  // quads across every sign-changing grid edge, oriented outward along the field gradient
  const index: number[] = [];
  const grad = (x: number, y: number, z: number, e = 0.0006): THREE.Vector3 => new THREE.Vector3(
    F.dist(x + e, y, z) - F.dist(x - e, y, z), F.dist(x, y + e, z) - F.dist(x, y - e, z), F.dist(x, y, z + e) - F.dist(x, y, z - e)).normalize();
  const P = (v: number): THREE.Vector3 => new THREE.Vector3(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
  // The four cells around a sign-changing grid edge, listed in axis order, wind counter-clockwise about +x
  // (x edges), -y (y edges) and +z (z edges); flip when the outside lies the other way.
  const quad = (v0: number, v1: number, v2: number, v3: number, flip: boolean): void => {
    if (v0 < 0 || v1 < 0 || v2 < 0 || v3 < 0) return;
    const p0 = P(v0), p1 = P(v1), p2 = P(v2), p3 = P(v3);
    // split along the shorter diagonal
    const tris = p0.distanceToSquared(p2) <= p1.distanceToSquared(p3) ? [[v0, v1, v2], [v0, v2, v3]] : [[v0, v1, v3], [v1, v2, v3]];
    for (const [x, y, z] of tris) index.push(...(flip ? [x, z, y] : [x, y, z]));
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = val[idx(i, j, k)] < 0;
    if (inside !== (val[idx(i + 1, j, k)] < 0)) quad(cellVert[cidx(i, j - 1, k - 1)], cellVert[cidx(i, j, k - 1)], cellVert[cidx(i, j, k)], cellVert[cidx(i, j - 1, k)], !inside);
    if (inside !== (val[idx(i, j + 1, k)] < 0)) quad(cellVert[cidx(i - 1, j, k - 1)], cellVert[cidx(i, j, k - 1)], cellVert[cidx(i, j, k)], cellVert[cidx(i - 1, j, k)], inside);
    if (inside !== (val[idx(i, j, k + 1)] < 0)) quad(cellVert[cidx(i - 1, j - 1, k)], cellVert[cidx(i, j - 1, k)], cellVert[cidx(i, j, k)], cellVert[cidx(i - 1, j, k)], !inside);
  }
  const nv = pos.length / 3;
  const normal = new Float32Array(nv * 3), skinIndex = new Uint16Array(nv * 4), skinWeight = new Float32Array(nv * 4);
  const mark = new Float32Array(nv * 4), bindY = new Float32Array(nv), chain = new Uint8Array(nv);
  const inv: Record<string, THREE.Matrix4> = {};
  for (const n of BONE_NAMES) inv[n] = F.bindW[n].clone().invert();
  const p = new THREE.Vector3(), local = new THREE.Vector3();
  for (let v = 0; v < nv; v++) {
    p.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    const g = grad(p.x, p.y, p.z);
    normal.set([g.x, g.y, g.z], v * 3);
    bindY[v] = p.y;
    // owner chain
    const dPalm = F.palm(p.x, p.y, p.z);
    const dc = F.chains.map((c) => F.chainDist(c, p.x, p.y, p.z, 1));
    let owner = CHAIN_PALM, dMin = dPalm;
    dc.forEach((d, i) => { if (d < dMin - 1e-5) { dMin = d; owner = i; } });
    chain[v] = owner;
    let w: W;
    const tau = 0.0022;
    if (owner === CHAIN_PALM) {
      w = F.armWeights(p.y);
      const dTh = ellipsoid(p.x, p.y, p.z, F.thenar.c, F.thenar.r);
      const th = Math.exp(-Math.max(0, dTh - dPalm) / 0.004) * smoothstep(a.fore - 0.01, a.fore + 0.02, p.y);
      w = mixW(w, { hand: 0.5, thumb1: 0.5 }, th * 0.8);
      F.chains.forEach((c, i) => {
        const gap = dc[i] - dPalm;
        if (gap > 3 * tau) return;
        const al = 0.5 * Math.exp(-Math.max(0, gap) / tau);
        w = mixW(w, F.chainWeights(c, F.chainS(c, p).s), al);
      });
    } else {
      const c = F.chains[owner];
      w = F.chainWeights(c, F.chainS(c, p).s);
      // where a finger base meets the palm, the palm's own weights take part
      const gap = dPalm - dMin;
      if (gap < 3 * tau) w = mixW(w, F.armWeights(p.y), 0.5 * Math.exp(-Math.max(0, gap) / tau) * (w.hand ?? 0));
    }
    // top four influences
    const top = (Object.entries(w) as [BoneName, number][]).filter(([, x]) => x > 1e-4).sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = top.reduce((s, [, x]) => s + x, 0) || 1;
    top.forEach(([n, x], i) => { skinIndex[v * 4 + i] = BI[n]; skinWeight[v * 4 + i] = x / sum; });
    // marks
    let nail = -1, crease = -1, palmar = -1;
    if (owner < 5) {
      const c = F.chains[owner];
      const tipBone = c.bones[3];
      local.copy(p).applyMatrix4(inv[tipBone]);
      const r = c.segs[3].r1;
      const u = local.y / F.lens[owner === 4 ? 'thumb' : FINGERS[owner]];
      const lat = local.x / r, dor = local.z / r;
      nail = Math.min(1 - ((u - 0.66) / 0.36) ** 2 - (lat / 0.66) ** 2, (dor - 0.32) * 3);
      const { s, seg } = F.chainS(c, p);
      // short creases across the PIP and DIP joints (thumb: MCP and IP), both sides of the finger
      const bone = c.bones[Math.max(1, Math.min(3, seg))];
      local.copy(p).applyMatrix4(inv[bone]);
      const side = Math.abs(local.z) / (c.segs[Math.min(3, seg)].r1);
      let cr = -1;
      for (const jn of owner === 4 ? [3] : [2, 3]) cr = Math.max(cr, 1 - Math.abs(s - c.s0[jn] + 0.0008) / 0.0014);
      crease = Math.min(cr, (side - 0.6) * 4, 1 - Math.abs(local.x) / (c.segs[Math.min(3, seg)].r1 * 0.5));
      palmar = -local.z / c.segs[Math.min(3, seg)].r1 - 0.15;
    } else {
      // palmar side of the hand (lighter), and the palm's flexion creases across the finger bases
      const handY = p.y - a.fore;
      // palm-side lightness from depth below the palm's mid-plane (smooth on any bump, no patches)
      palmar = handY > -0.005 ? (-p.z - 0.006) * 250 : -1;
      const yc = F.capY0 + F.capSlope * (p.x - F.capX0) - 0.006;
      crease = handY > 0 && g.z < -0.6 && Math.abs(p.x - F.palmCx) < 0.03 ? 1 - Math.abs(p.y - yc) / 0.0018 : -1;
    }
    mark.set([nail, crease, palmar, 0], v * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  geo.setAttribute('aMark', new THREE.BufferAttribute(mark, 4));
  geo.setAttribute('aBindY', new THREE.BufferAttribute(bindY, 1));
  geo.setAttribute('aChain', new THREE.BufferAttribute(chain, 1));
  geo.setIndex(index);
  return { geometry: geo, field: F, stats: { vertices: nv, triangles: index.length / 3, gridCells: nx * ny * nz, buildMs: performance.now() - t0 } };
}

/** Mirror a right-arm geometry into the left arm (x negated, winding reversed). */
export function mirrorGeometry(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const m = g.clone();
  for (const name of ['position', 'normal']) {
    const at = m.getAttribute(name) as THREE.BufferAttribute;
    for (let i = 0; i < at.count; i++) at.setX(i, -at.getX(i));
  }
  const idx = m.getIndex()!;
  const arr = idx.array as Uint32Array | Uint16Array;
  for (let i = 0; i < arr.length; i += 3) { const t = arr[i + 1]; arr[i + 1] = arr[i + 2]; arr[i + 2] = t; }
  idx.needsUpdate = true;
  return m;
}

// ------------------------------------------------------------------------------------------ sleeve

export type SleeveLength = 'long' | 'rolled' | 'short';

export interface SleeveShape {
  length: SleeveLength;
  /** Extra room between skin and cloth (m). */
  ease: number;
  /** World size of one pattern repeat (m). */
  patternSize: number;
}

export const SLEEVE_DEFAULT: SleeveShape = { length: 'long', ease: 0.007, patternSize: 0.05 };

/** Bind height where the sleeve opening sits. */
export function sleeveEnd(a: Anatomy, length: SleeveLength): number {
  return length === 'long' ? a.fore - 0.022 : length === 'rolled' ? a.fore * 0.5 : -0.045;
}

/** Sleeve tube from above the elbow to its opening, with a cuff (long) or a rolled band (rolled/short). */
export function buildSleeveGeometry(field: ArmField, shape: SleeveShape = SLEEVE_DEFAULT): THREE.BufferGeometry {
  const a = field.a;
  const yEnd = sleeveEnd(a, shape.length);
  const yTop = -0.34;
  const seg = 28;
  const band = shape.length === 'long' ? 0.026 : 0.034;
  const bandOut = shape.length === 'long' ? 0.0028 : 0.0065;
  // radius of the skin at a height (sample the loft profile along x and z)
  const radius = (y: number): [number, number] => {
    const yy = Math.max(y, field.yMin);
    let rx = 0.02, rz = 0.02;
    for (let r = 0.06; r > 0.005; r -= 0.0005) if (field.loft(r, yy, 0) < 0) { rx = r; break; }
    for (let r = 0.06; r > 0.005; r -= 0.0005) if (field.loft(0, yy, r) < 0) { rz = r; break; }
    return [rx, rz];
  };
  const rings: { y: number; rx: number; rz: number; v: number; inner?: boolean }[] = [];
  const step = 0.008;
  const ys: number[] = [];
  for (let y = yTop; y < yEnd - band; y += step) ys.push(y);
  for (let i = 0; i <= 4; i++) ys.push(yEnd - band + (band * i) / 4);
  for (const y of ys) {
    const [rx, rz] = radius(Math.min(y, yEnd));
    const inBand = y > yEnd - band - 1e-6;
    const k = inBand ? bandOut * (shape.length === 'long' ? 1 : 0.6 + 0.4 * Math.sin(((y - (yEnd - band)) / band) * Math.PI)) : 0;
    const ease = shape.ease + (y < 0 ? 0.004 : 0) + k;
    rings.push({ y, rx: rx + ease, rz: rz + ease, v: y });
  }
  // the opening's lip turns inward and back up a short way (the cloth has thickness)
  const last = rings[rings.length - 1];
  rings.push({ y: yEnd + 0.0015, rx: last.rx - 0.002, rz: last.rz - 0.002, v: yEnd + 0.003, inner: true });
  rings.push({ y: yEnd - 0.03, rx: last.rx - bandOut - 0.0035, rz: last.rz - bandOut - 0.0035, v: yEnd + 0.033, inner: true });
  const pos: number[] = [], uv: number[] = [], nrm: number[] = [], si: number[] = [], sw: number[] = [], isBand: number[] = [];
  const circ = Math.PI * 2 * 0.04;
  for (const r of rings) {
    const w = field.armWeights(r.y, 0.22);
    // the cloth follows half the forearm rotation (it slides around the arm)
    const tw = (w.twist ?? 0) * 0.5;
    const ww: W = { upper: w.upper, fore: (w.fore ?? 0) + tw, twist: (w.twist ?? 0) - tw, hand: w.hand };
    const top = (Object.entries(ww) as [BoneName, number][]).filter(([, x]) => (x ?? 0) > 1e-4).sort((x, y) => y[1] - x[1]).slice(0, 4);
    const sum = top.reduce((s, [, x]) => s + x, 0);
    for (let s = 0; s <= seg; s++) {
      const th = (s / seg) * Math.PI * 2;
      const x = Math.cos(th) * r.rx, z = Math.sin(th) * r.rz;
      pos.push(x, r.y, z);
      const n = new THREE.Vector3(Math.cos(th) / r.rx, 0, Math.sin(th) / r.rz).normalize();
      if (r.inner) n.negate();
      nrm.push(n.x, n.y, n.z);
      uv.push((s / seg) * (circ / shape.patternSize), r.v / shape.patternSize);
      for (let i = 0; i < 4; i++) { si.push(top[i] ? BI[top[i][0]] : 0); sw.push(top[i] ? top[i][1] / sum : 0); }
      isBand.push(r.y > yEnd - band - 1e-6 || r.inner ? 1 : 0);
    }
  }
  const index: number[] = [];
  for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < seg; s++) {
    const a0 = r * (seg + 1) + s, a1 = a0 + 1, b0 = a0 + seg + 1, b1 = b0 + 1;
    // outward-facing winding for the outer tube; the inner lip faces inward
    index.push(a0, b0, a1, a1, b0, b1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.setAttribute('aBand', new THREE.Float32BufferAttribute(isBand, 1));
  geo.setIndex(index);
  return geo;
}
