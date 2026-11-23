// Evergreen foliage: one frond geometry (a bent, tapered strip with a raised centre rib, needle texture
// along it) instanced with seeded variation for the tree, the wreath and the garland. Opaque, double-
// sided geometry: no alpha cards, so no sorting or alpha-test overdraw (see the review's cost notes).
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { ComponentDef } from './types';
import { kitMaterials } from './materials';
import { addBulbs, addBaubles } from './tree';
import { buildBow, addCones } from './decor';
import { sharedGeometry } from './batch';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

/** Seeded random (xorshift) so every build is identical. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1_000_000) / 1_000_000; };
}

/** Unit frond: length 1 along +x from the origin, up to `wide` (default 0.5) across, tapering to a point,
 *  centre rib raised, drooping by `droop` at the tip. The outline is serrated (edge vertices alternate
 *  between full and 55 % width) so a frond reads as a spray of needles rather than a leaf, without alpha
 *  cut-outs. 10 segments x 2 sides = 40 triangles (reference pass: 12 -> 10, five teeth per side; the
 *  silhouette difference is below a pixel at the portrait viewing distances). */
export function frondGeometry(droop = 0.18, wide = 0.5): THREE.BufferGeometry {
  const seg = 10, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const env = wide * Math.sin(Math.PI * Math.min(1, u * 1.5 + 0.08)) * (1 - u * 0.35);
    const width = env * (i % 2 ? 1 : 0.55);
    const y = -droop * u * u;
    for (const [side, v] of [[-1, 0], [0, 0.5], [1, 1]] as const) {
      pos.push(u + (side !== 0 && i % 2 ? 0.02 : 0), y + (side === 0 ? 0.04 * (1 - u) : -0.025 * (1 - u)), side * width / 2);
      uv.push(u, v);
    }
  }
  for (let i = 0; i < seg; i++) for (let k = 0; k < 2; k++) {
    const a = i * 3 + k, b = a + 1, c = a + 3, d = a + 4;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Brighter, slightly yellower new-growth tone (relative to the foliage slot colour, so palettes still
 *  control the green): the brighter green accents among deep evergreen. */
export const newGrowth = (tone: number): [number, number, number] => [tone * 1.18, tone * 1.38, tone * 0.9];

/** The frond geometry shared by every component in a scene (so garland runs, clusters and bowls batch). */
export const sharedFrond = (kit: Kit, droop = 0.1, wide = 0.5): THREE.BufferGeometry => sharedGeometry(kit, `frond:${droop}:${wide}`, () => frondGeometry(droop, wide));

/** Collects frond transforms and builds one InstancedMesh with per-instance tonal variation. */
export class FrondBatch {
  readonly mats: THREE.Matrix4[] = [];
  /** Per-instance colour multiplier: a grey tone, or an [r, g, b] multiplier (new-growth tips). */
  readonly tones: (number | [number, number, number])[] = [];
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  /** Frond starting at `at`, pointing along `dir`, rolled by `roll` about its axis, length `len`. */
  add(at: THREE.Vector3, dir: THREE.Vector3, len: number, roll = 0, tone: number | [number, number, number] = 1): void {
    const d = dir.clone().normalize();
    this.q.setFromUnitVectors(V(1, 0, 0), d);
    const r = new THREE.Quaternion().setFromAxisAngle(d, roll);
    this.q.premultiply(r);
    this.m.compose(at, this.q, V(len, len, len * 0.9));
    this.mats.push(this.m.clone());
    this.tones.push(tone);
  }
  build(kit: Kit, geo: THREE.BufferGeometry, mat: THREE.Material, name: string): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(kit.reg.geometry(geo), mat, this.mats.length);
    mesh.name = name;
    const c = new THREE.Color();
    this.mats.forEach((mm, i) => { const t = this.tones[i]; mesh.setMatrixAt(i, mm); mesh.setColorAt(i, typeof t === 'number' ? c.setScalar(t) : c.setRGB(t[0], t[1], t[2])); });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = kit.t.renderer.shadows;
    mesh.receiveShadow = kit.t.renderer.shadows;
    mesh.computeBoundingSphere();
    return mesh;
  }
}

// ------------------------------------------------------------------ wreath
export const wreath: ComponentDef<{ d: number }> = {
  id: 'wreath', label: 'Wreath', category: 'decoration',
  describe: 'Evergreen wreath, outer diameter 0.46 m (default), ~90 mm deep: three rows of fronds round a ring (count scales with the size), red berry clusters, gold and champagne baubles and pine cones in five groups, a burgundy velvet bow at the bottom. Back on z = 0; hangs from the hook point at the top.',
  defaults: { d: 0.46 }, slots: ['foliage', 'berry', 'velvet', 'metal', 'champagne'],
  variants: { small: { d: 0.34 }, large: { d: 0.56 } },
  build(kit, o) {
    const { d } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('wreath');
    const k = d / 0.46, R = d / 2 - 0.06 * k, rnd = seeded(31);
    // dark ring core so gaps between fronds read as depth, not holes
    const core = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(R, 0.03 * k, 8, 40)), m.foliageCore(), 0, 0, 0.012, g, 'wreathCore');
    core.scale.z = 0.5; // flat, recessed base: the frond rows sit in front of it
    core.castShadow = false;
    const b = new FrondBatch();
    const n = Math.round(108 * k);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.05;
      const layer = i % 3; // inner, middle, outer rows, all swept in one direction round the ring
      const rr = R + (layer - 1) * 0.034 * k;
      const at = V(Math.cos(a) * rr, Math.sin(a) * rr, 0.03 + layer * 0.014 + (1 - Math.abs(layer - 1)) * 0.012);
      const tangent = V(-Math.sin(a), Math.cos(a), 0);
      const outward = V(Math.cos(a), Math.sin(a), 0);
      const dir = tangent.clone().addScaledVector(outward, (layer - 1) * 0.3 + (rnd() - 0.5) * 0.14).add(V(0, 0, 0.12 + rnd() * 0.1));
      b.add(at, dir, (0.095 + rnd() * 0.035) * k, (rnd() - 0.5) * 0.6 + Math.PI / 2, i % 7 === 0 ? newGrowth(1) : 0.86 + rnd() * 0.2);
    }
    g.add(b.build(kit, sharedFrond(kit, 0.1, 0.5), m.foliage(), 'wreathFronds'));
    // five decoration groups round the ring (the bow takes the bottom): berries, a bauble pair, a cone
    const berries = new THREE.InstancedMesh(kit.sphere(0.009, 0.4), m.berry(0.18, 0), 15);
    const bm = new THREE.Matrix4();
    const baubles: { at: THREE.Vector3; r: number; finish: number }[] = [], cones: { pos: THREE.Vector3; dir: THREE.Vector3; s: number }[] = [];
    for (let j = 0; j < 5; j++) {
      const a = Math.PI / 2 + (j - 2) * 0.95 + (j > 2 ? 0.35 : j < 2 ? -0.35 : 0); // spread over the top four-fifths
      const c = V(Math.cos(a) * R, Math.sin(a) * R, 0);
      for (let q = 0; q < 3; q++) berries.setMatrixAt(j * 3 + q, bm.makeTranslation(c.x + (q - 1) * 0.012 * k + Math.cos(a) * 0.03 * k, c.y + (q % 2) * 0.011 + Math.sin(a) * 0.03 * k, 0.08));
      const side = V(-Math.sin(a), Math.cos(a), 0);
      // 'at' for resting baubles = centre + radius + cap allowance (they sit in the foliage, cap toward the ring)
      baubles.push({ at: c.clone().addScaledVector(side, 0.03 * k).add(V(0, 0.024 * k + 0.022, 0.07)), r: 0.024 * k, finish: j % 2 ? 3 : 0 });
      baubles.push({ at: c.clone().addScaledVector(side, -0.022 * k).add(V(0, 0.018 * k + 0.022, 0.075)), r: 0.018 * k, finish: j === 2 ? 1 : 0 });
      cones.push({ pos: c.clone().addScaledVector(side, -0.055 * k).add(V(0, 0, 0.06)), dir: side.clone().negate().add(V(0, 0, 0.4)), s: 0.85 * k });
    }
    berries.name = 'berries'; berries.castShadow = false; berries.receiveShadow = kit.t.renderer.shadows;
    g.add(berries);
    addBaubles(kit, g, baubles, false);
    addCones(kit, g, cones);
    const bow = buildBow(kit, 'velvet', 1.05 * k);
    bow.position.set(0, -R - 0.01 * k, 0.07);
    bow.name = 'wreathBow';
    g.add(bow);
    return { group: g, size: V(d, d + 0.08 * k, 0.11), anchors: [{ name: 'hook', pos: V(0, R + 0.035 * k, 0), kind: 'hang' }] };
  },
};

// ------------------------------------------------------------------ garland
export interface GarlandPathOpts {
  /** Thickness scale (1 = ~0.13 m across). */
  thick: number;
  /** Fraction of the length over which the fronds shrink at the start / end (tapered end pieces). */
  taperStart: number;
  taperEnd: number;
  /** Threaded warm lights: bulbs every `lightSpacing` m wound round the rope (0 = none). */
  lightSpacing: number;
  /** Direction away from the supporting surface (fronds are kept off it). */
  out: THREE.Vector3;
  /** Brighter new-growth tips: share of fronds lightened and warmed (0..1). */
  tips: number;
}
const PATH_DEFAULTS: GarlandPathOpts = { thick: 1, taperStart: 0, taperEnd: 0, lightSpacing: 0, out: V(0, 0, 1), tips: 0.25 };

/** Greenery rope along any polyline (smoothed): fronds swept along the rope in a pattern that repeats
 *  every 8 fronds (so straight sections tile without a seam), kept off the wall behind, optional tapered
 *  ends, optional lights threaded through it (bulbs wound round the rope, wire hidden inside). Returns the
 *  group, the curve and the bulb mesh (for glow). */
export function buildGarlandPath(kit: Kit, pts: THREE.Vector3[], opts: Partial<GarlandPathOpts> = {}): { group: THREE.Group; curve: THREE.Curve<THREE.Vector3>; bulbs: THREE.InstancedMesh | null; length: number } {
  const o = { ...PATH_DEFAULTS, ...opts };
  const m = kitMaterials(kit);
  const g = group('garland');
  const curve = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const length = curve.getLength();
  const spacing = 0.035, n = Math.max(2, Math.round(length / spacing)), period = 8;
  const pattern = Array.from({ length: period }, (_, i) => { const r = seeded(101 + i); return { roll: r() * Math.PI * 2, len: 0.13 + r() * 0.04, tilt: (r() - 0.5) * 0.6, tone: 0.8 + r() * 0.35, tip: r() }; });
  const rope = kit.reg.geometry(new THREE.TubeGeometry(curve, Math.max(8, Math.round(length * 30)), 0.019 * o.thick, 7, false));
  const core = kit.mesh(rope, m.foliageCore(), 0, 0, 0, g, 'garlandCore');
  core.castShadow = false;
  const b = new FrondBatch();
  const taper = (u: number): number => {
    let k = 1;
    if (o.taperStart > 0 && u < o.taperStart) k = Math.min(k, 0.35 + 0.65 * (u / o.taperStart));
    if (o.taperEnd > 0 && u > 1 - o.taperEnd) k = Math.min(k, 0.35 + 0.65 * ((1 - u) / o.taperEnd));
    return k;
  };
  const out = o.out.clone().normalize();
  const frame = (u: number): { at: THREE.Vector3; t: THREE.Vector3; side: THREE.Vector3; nrm: THREE.Vector3 } => {
    const at = curve.getPointAt(u), t = curve.getTangentAt(u).normalize();
    let nrm = out.clone().addScaledVector(t, -out.dot(t));
    if (nrm.lengthSq() < 1e-4) nrm = V(0, 1, 0).addScaledVector(t, -t.y);
    nrm.normalize();
    return { at, t, side: new THREE.Vector3().crossVectors(t, nrm).normalize(), nrm };
  };
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, p = pattern[i % period], k = taper(u);
    const { at, t, side, nrm } = frame(u);
    for (const q of [0, 1, 2, 3]) {
      const ang = p.roll + (q * Math.PI * 2) / 4;
      // radial direction round the rope; the half toward the wall is folded flat along it (fronds stay off it)
      let ny = Math.sin(ang);
      if (ny < -0.05) ny = -0.05;
      const radial = side.clone().multiplyScalar(Math.cos(ang)).addScaledVector(nrm, ny).normalize();
      const dir = t.clone().multiplyScalar(0.8).addScaledVector(radial, 0.6 + p.tilt * 0.3);
      const tone = p.tone * (q === 2 ? 0.9 : 1);
      b.add(at.clone().addScaledVector(radial, 0.012 * o.thick), dir, p.len * (q === 0 ? 1 : 0.85) * o.thick * k, ang, q === 0 && p.tip < o.tips ? newGrowth(tone) : tone);
    }
    // a shorter frond toward the viewer on alternate stations covers the rope's front face
    if (i % 2 === 0) {
      const fwd = side.clone().multiplyScalar(Math.cos(p.roll) * 0.4).addScaledVector(nrm, 0.9).normalize();
      b.add(at.clone().addScaledVector(nrm, 0.012 * o.thick), t.clone().multiplyScalar(0.7).addScaledVector(fwd, 0.7), p.len * 0.7 * o.thick * k, p.roll, p.tone * 1.05);
    }
  }
  const fronds = b.build(kit, sharedFrond(kit), m.foliage(), 'garlandFronds');
  fronds.castShadow = false; // wall-hugging: its speckled shadow on the plaster read as noise, and it saves the shadow pass
  g.add(fronds);
  let bulbs: THREE.InstancedMesh | null = null;
  if (o.lightSpacing > 0) {
    // lights wound round the rope (about one turn per 0.3 m), sitting among the frond bases, front half only
    // shown as bulbs (the back half would be hidden against the wall)
    const nb = Math.max(2, Math.round(length / o.lightSpacing));
    const turns = length / 0.3;
    const at: THREE.Vector3[] = [], wire: THREE.Vector3[] = [];
    for (let i = 0; i <= nb * 4; i++) {
      const u = i / (nb * 4), { at: c, side, nrm } = frame(u);
      const a = u * turns * Math.PI * 2;
      const r = 0.05 * o.thick * taper(u);
      const pnt = c.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(nrm, Math.abs(Math.sin(a)) * r * 0.9 + 0.01);
      wire.push(pnt);
      if (i % 4 === 2) at.push(pnt);
    }
    const w = kit.mesh(kit.reg.geometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), wire.length * 2, 0.0012, 4, false)), kit.mat({ slot: 'foliage', tint: 0.3, roughness: 0.6 }), 0, 0, 0, g, 'wire');
    w.castShadow = false;
    bulbs = addBulbs(kit, g, at, 0.0085);
  }
  return { group: g, curve, bulbs, length };
}

/** A garland section that tiles without a visible seam: fronds are spaced evenly with the first and last
 *  half a spacing in from the ends, and their roll/length pattern repeats every `period` fronds, so two
 *  sections placed end to end continue the pattern. */
export const garland: ComponentDef<{ len: number; sag: number; lights: number }> = {
  id: 'garland', label: 'Greenery garland section', category: 'decoration',
  describe: 'Evergreen garland, length 0.8 m (default) along x, ~0.13 m thick, optional sag (default 0 = straight, for a shelf edge), optional warm lights threaded through it (bulbs every 90 mm wound round the rope). Attachment points at both ends; sections tile end to end without a seam. The same rope follows any path (doorway and window frames) with tapered ends.',
  defaults: { len: 0.8, sag: 0, lights: 0 }, slots: ['foliage', 'berry', 'bulb'],
  variants: { swag: { len: 1.0, sag: 0.12 }, short: { len: 0.4 }, lit: { lights: 1 } },
  build(kit, o) {
    const { len, sag, lights } = { ...this.defaults, ...o };
    const path = (u: number): THREE.Vector3 => V(-len / 2 + u * len, -sag * 4 * u * (1 - u), 0);
    const r = buildGarlandPath(kit, sag > 0 ? Array.from({ length: 9 }, (_, i) => path(i / 8)) : [path(0), path(1)], { lightSpacing: lights ? 0.09 : 0, tips: 0 });
    return {
      group: r.group, size: V(len + 0.1, 0.13 + sag, 0.13),
      anchors: [{ name: 'endL', pos: path(0), kind: 'attach' }, { name: 'endR', pos: path(1), kind: 'attach' }],
    };
  },
};
