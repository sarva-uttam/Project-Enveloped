// Decoration: bauble set, warm string-light section, wrapped gifts, candlestick, and the approved lantern
// (src/props/lantern.ts) reused as an ambient decoration.
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { ComponentDef, Built } from './types';
import { kitMaterials } from './materials';
import { addBaubles, addBulbs } from './tree';
import { FrondBatch, seeded, newGrowth, buildGarlandPath, sharedFrond } from './greenery';
import { sharedGeometry } from './batch';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Mask } from '../render/textures';
import type { Slot } from '../render/registry';
import { Lantern } from '../props/lantern';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

export const baubleSet: ComponentDef<{ r: number }> = {
  id: 'baubles', label: 'Baubles (three finishes)', category: 'decoration',
  describe: 'Baubles of radius 26–42 mm in five finishes: mirror gold, glossy cranberry, ivory pearl, champagne gold and matte cranberry velvet, each with a brass cap and thread; shown hanging from a rail. Hanging point = top of the thread.',
  defaults: { r: 0.034 }, slots: ['metal', 'berry', 'card', 'champagne'],
  build(kit, o) {
    const { r } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('baubles');
    const rail = kit.mesh(kit.cyl(0.004, 0.004, 0.5, 0.3), m.brass(0.4), 0, 0.2, 0, g, 'displayRail');
    rail.rotation.z = Math.PI / 2;
    // five baubles 100 mm apart (largest radius 41 mm: they never touch), one per finish
    const pts = [-0.2, -0.1, 0, 0.1, 0.2].map((x, i) => ({ at: V(x, 0.2, 0), r: r * [0.8, 1.0, 1.2, 0.9, 1.1][i], finish: i }));
    addBaubles(kit, g, pts);
    return { group: g, size: V(0.5, 0.25, 0.1), anchors: pts.map((p, i) => ({ name: `hang${i}`, pos: p.at, kind: 'hang' as const })) };
  },
};

/** Catenary between two points with sag `s` (m). */
function sagPath(a: THREE.Vector3, b: THREE.Vector3, s: number): (u: number) => THREE.Vector3 {
  return (u) => a.clone().lerp(b, u).add(V(0, -s * 4 * u * (1 - u), 0));
}

export const stringLights: ComponentDef<{ len: number; sag: number; spacing: number }> = {
  id: 'lights', label: 'Warm string-light section', category: 'decoration',
  describe: 'Fine dark wire, length 1.0 m (default) with 60 mm sag, amber bulbs every 100 mm (small emissive sources, controlled intensity). No light per bulb: the scene shares one warm fill. Attachment points at both ends.',
  defaults: { len: 1.0, sag: 0.06, spacing: 0.1 }, slots: ['bulb', 'foliage'],
  variants: { tight: { sag: 0.02 }, dense: { spacing: 0.07 } },
  build(kit, o) {
    const { len, sag, spacing } = { ...this.defaults, ...o };
    const g = group('stringLights');
    const path = sagPath(V(-len / 2, 0, 0), V(len / 2, 0, 0), sag);
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => path(i / 12)));
    const wire = kit.mesh(kit.reg.geometry(new THREE.TubeGeometry(curve, 48, 0.0013, 4, false)), kit.mat({ slot: 'foliage', tint: 0.3, roughness: 0.6 }), 0, 0, 0, g, 'wire');
    wire.castShadow = false;
    const n = Math.max(2, Math.round(len / spacing));
    addBulbs(kit, g, Array.from({ length: n }, (_, i) => path((i + 0.5) / n).add(V(0, -0.012, 0))), 0.0075);
    return { group: g, size: V(len, sag + 0.03, 0.02), anchors: [{ name: 'endL', pos: path(0), kind: 'attach' }, { name: 'endR', pos: path(1), kind: 'attach' }] };
  },
};

// ------------------------------------------------------------------ gifts
export interface GiftOpts {
  w: number; h: number; d: number; paper: number; ribbon: number; bow: number;
  /** Patterned paper (refinement pass): mask plus the second and third colours drawn over the base. */
  wrap?: { mask: Mask; base: Slot; second: Slot; third: Slot; tile?: number };
}
const PAPERS = ['giftA', 'giftB', 'card', 'berry'] as const;
const RIBBONS = ['metal', 'berry', 'card', 'champagne', 'copper'] as const;

/** One box of a wrapped gift (local, metres): `mat` says which material it takes. */
export interface GiftPart { name: string; mat: 'paper' | 'ribbon'; w: number; h: number; d: number; r: number; x: number; y: number; z: number }

/** The gift's boxes as data: body, lid with a 4 mm overhang and a defined rim, ribbon bands 2 mm proud
 *  crossing lid and sides. The two lid bands: the second lies over the first (1.2 mm higher) and both stop
 *  1 mm short of the rim bands' outer faces, so no two visible faces share a plane (unit-tested). */
export function giftParts(o: GiftOpts): GiftPart[] {
  const { w, h, d } = o, lidH = Math.min(0.045, h * 0.2), ov = 0.004, band = Math.min(0.026, Math.min(w, d) * 0.13), rt = 0.002;
  const P: GiftPart[] = [
    { name: 'giftBody', mat: 'paper', w, h: h - lidH * 0.6, d, r: 0.004, x: 0, y: (h - lidH * 0.6) / 2, z: 0 },
    { name: 'giftLid', mat: 'paper', w: w + 2 * ov, h: lidH, d: d + 2 * ov, r: 0.004, x: 0, y: h - lidH / 2, z: 0 },
    { name: 'ribbon', mat: 'ribbon', w: band, h: rt, d: d + 2 * ov + 2 * rt - 0.002, r: 0.0008, x: 0, y: h + rt / 2, z: 0 },
    { name: 'ribbon', mat: 'ribbon', w: w + 2 * ov + 2 * rt - 0.002, h: rt, d: band, r: 0.0008, x: 0, y: h + rt / 2 + 0.0012, z: 0 },
  ];
  for (const s of [-1, 1]) {
    P.push({ name: 'ribbon', mat: 'ribbon', w: band, h: h - lidH, d: rt, r: 0.0008, x: 0, y: (h - lidH) / 2, z: s * (d / 2 + rt / 2) });
    P.push({ name: 'ribbon', mat: 'ribbon', w: rt, h: h - lidH, d: band, r: 0.0008, x: s * (w / 2 + rt / 2), y: (h - lidH) / 2, z: 0 });
    P.push({ name: 'ribbon', mat: 'ribbon', w: band, h: lidH, d: rt, r: 0.0008, x: 0, y: h - lidH / 2, z: s * (d / 2 + ov + rt / 2) });
    P.push({ name: 'ribbon', mat: 'ribbon', w: rt, h: lidH, d: band, r: 0.0008, x: s * (w / 2 + ov + rt / 2), y: h - lidH / 2, z: 0 });
  }
  if (o.bow) P.push({ name: 'bowKnot', mat: 'ribbon', w: band * 1.1, h: band * 0.7, d: band * 1.1, r: 0.003, x: 0, y: h + band * 0.3, z: 0 });
  return P;
}

/** Wrapped box built from giftParts. Pieces sharing a material are merged into one mesh (paper, ribbon +
 *  bow): 2 draw calls per gift instead of 13. Origin at the base centre. */
export function buildGift(kit: Kit, o: GiftOpts): Built {
  const m = kitMaterials(kit);
  const g = group('gift');
  const paper = o.wrap ? m.wrap(o.wrap.base, o.wrap.second, o.wrap.third, o.wrap.mask, giftRepeat(o)) : m.paper(PAPERS[o.paper % PAPERS.length]);
  const ribbon = m.ribbon(RIBBONS[o.ribbon % RIBBONS.length]);
  const parts = giftParts(o);
  const geos: Record<'paper' | 'ribbon', THREE.BufferGeometry[]> = { paper: [], ribbon: [] };
  for (const p of parts) {
    const r = Math.min(p.r, Math.min(p.w, p.h, p.d) * 0.45);
    // rounding below 1.5 mm is invisible at any viewing distance but cost ~300 triangles per band
    const bg = r > 0.0015 ? new RoundedBoxGeometry(p.w, p.h, p.d, kit.t.geometry.roundSegments, r) : new THREE.BoxGeometry(p.w, p.h, p.d);
    geos[p.mat].push(bg.translate(p.x, p.y, p.z));
  }
  if (o.bow) {
    const { w, d, h } = o, s0 = Math.min(w, d) * 0.22;
    for (const s of [-1, 1]) {
      const loop = new THREE.TorusGeometry(1, 0.22, 6, 16);
      loop.applyMatrix4(new THREE.Matrix4().compose(V(s * s0 * 0.75, h + s0 * 0.32, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * 0.35)), V(s0 * 0.75, s0 * 0.42, s0 * 0.42)));
      geos.ribbon.push(loop);
    }
  }
  for (const k of ['paper', 'ribbon'] as const) {
    const merged = mergeGeometries(geos[k].map(flat), false);
    geos[k].forEach((x) => x.dispose());
    kit.mesh(kit.reg.geometry(merged!), k === 'paper' ? paper : ribbon, 0, 0, 0, g, k === 'paper' ? 'giftPaper' : 'giftRibbon');
  }
  const { w, h, d } = o, rt = 0.002;
  return { group: g, size: V(w + 0.008, h + (o.bow ? Math.min(w, d) * 0.4 : rt), d + 0.008), anchors: [{ name: 'top', pos: V(0, h + rt, 0), kind: 'support', size: [w, d] }] };
}
/** Non-indexed copy (rounded boxes are non-indexed, boxes and tori indexed: merging needs one kind). */
const flat = (g: THREE.BufferGeometry): THREE.BufferGeometry => (g.index ? g.toNonIndexed() : g);

/** Pattern repeat so a tile is ~`tile` m on the gift's largest face. */
const giftRepeat = (o: GiftOpts): [number, number] => { const t = o.wrap?.tile ?? 0.11, s = Math.max(o.w, o.h, o.d); return [Math.max(1, Math.round(s / t)), Math.max(1, Math.round(s / t))]; };

export const GIFT_VARIANTS: Record<string, GiftOpts> = {
  tall: { w: 0.16, h: 0.26, d: 0.16, paper: 0, ribbon: 0, bow: 1 },
  flat: { w: 0.32, h: 0.09, d: 0.24, paper: 1, ribbon: 0, bow: 1, wrap: { mask: 'stripes', base: 'giftB', second: 'card', third: 'metal' } },
  cube: { w: 0.2, h: 0.2, d: 0.2, paper: 2, ribbon: 1, bow: 1, wrap: { mask: 'stars', base: 'card', second: 'card', third: 'metal', tile: 0.09 } },
  small: { w: 0.12, h: 0.1, d: 0.12, paper: 3, ribbon: 2, bow: 0 },
  long: { w: 0.42, h: 0.12, d: 0.14, paper: 0, ribbon: 0, bow: 1, wrap: { mask: 'plaid', base: 'giftA', second: 'berry', third: 'metal', tile: 0.14 } },
  slim: { w: 0.11, h: 0.36, d: 0.11, paper: 1, ribbon: 3, bow: 1, wrap: { mask: 'dots', base: 'giftB', second: 'card', third: 'champagne', tile: 0.12 } },
  big: { w: 0.3, h: 0.22, d: 0.26, paper: 2, ribbon: 1, bow: 1, wrap: { mask: 'diamonds', base: 'card', second: 'giftB', third: 'metal', tile: 0.15 } },
  tiny: { w: 0.09, h: 0.075, d: 0.09, paper: 0, ribbon: 4, bow: 1 },
};

export const giftSet: ComponentDef<{ spacing: number }> = {
  id: 'gifts', label: 'Wrapped gifts (eight proportions)', category: 'decoration',
  describe: 'Eight wrapped boxes: tall 16×26×16 cm, flat 32×9×24, cube 20, small 12×10×12 (no bow), long 42×12×14, slim 11×36×11, big 30×22×26, tiny 9×7.5×9 cm. Plain papers (evergreen, cranberry) and patterned papers (cranberry candy stripe with gold pinstripes, ivory with gold stars, evergreen tartan, cranberry polka dot, ivory harlequin); satin ribbons in gold, cranberry, ivory, champagne and copper; 2 mm ribbons, 4 mm lid overhang. Each gift is 2 draw calls (paper, ribbon). Static: the approved interactive invitation box is reused where a gift must be picked up.',
  defaults: { spacing: 0.05 }, slots: ['giftA', 'giftB', 'card', 'berry', 'metal', 'champagne', 'copper'],
  build(kit, o) {
    const { spacing } = { ...this.defaults, ...o };
    const g = group('gifts');
    let x = 0;
    const built = Object.entries(GIFT_VARIANTS).map(([k, v]) => { const b = buildGift(kit, v); b.group.name = `gift-${k}`; return b; });
    const total = built.reduce((s, b) => s + b.size.x, 0) + spacing * (built.length - 1);
    x = -total / 2;
    for (const b of built) { b.group.position.x = x + b.size.x / 2; x += b.size.x + spacing; g.add(b.group); }
    return { group: g, size: V(total, 0.38, 0.26), anchors: built.map((b, i) => ({ name: `${Object.keys(GIFT_VARIANTS)[i]}Top`, pos: b.anchors[0].pos.clone().add(b.group.position), kind: 'support' as const })) };
  },
};

// ------------------------------------------------------------------ clusters, ends, rug, bowl
/** Satin bow: two loops, knot and two tails, centred on the origin, facing +z. Merged into one mesh. */
export function buildBow(kit: Kit, slot: 'berry' | 'metal' | 'card' | 'champagne' | 'copper' | 'velvet', s = 1): THREE.Mesh {
  const merged = bowGeometry(s);
  const mesh = kit.mesh(kit.reg.geometry(merged), slot === 'velvet' ? kitMaterials(kit).velvet() : kitMaterials(kit).ribbon(slot));
  mesh.name = 'bow';
  return mesh;
}

/** Bow geometry (two loops, knot, two tails; 0.15 m across at s = 1), facing +z. */
export function bowGeometry(s = 1): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const M = (x: number, y: number, z: number, rz: number, sx: number, sy: number, sz: number): THREE.Matrix4 => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), V(sx, sy, sz));
  for (const k of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.03, 0.021, 6, 16).applyMatrix4(M(k * 0.04 * s, 0, 0.012 * s, k * 0.25, s, 0.62 * s, 0.5 * s))); // full loops: read as folded ribbon, not rings
    parts.push(new THREE.BoxGeometry(0.024, 0.11, 0.004).applyMatrix4(M(k * 0.022 * s, -0.062 * s, 0.006 * s + (k > 0 ? 0.003 : 0), k * 0.3, s, s, s))); // one tail over the other
  }
  parts.push(new THREE.BoxGeometry(0.028, 0.026, 0.022).applyMatrix4(M(0, 0, 0.02 * s, 0, s, s, s)));
  const merged = mergeGeometries(parts.map(flat), false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

/** Instanced velvet bows (one shared geometry per scene): tree, garland swags. `dir` = facing direction. */
export function addBows(kit: Kit, parent: THREE.Object3D, at: { pos: THREE.Vector3; dir: THREE.Vector3; s: number; roll?: number }[]): THREE.InstancedMesh {
  const geo = sharedGeometry(kit, 'bow', () => bowGeometry(1));
  const bows = new THREE.InstancedMesh(geo, kitMaterials(kit).velvet(), at.length);
  const q = new THREE.Quaternion(), r = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  at.forEach((b, i) => {
    const d = b.dir.clone().setY(0).normalize();
    q.setFromUnitVectors(V(0, 0, 1), d.lengthSq() > 0 ? d : V(0, 0, 1));
    r.setFromAxisAngle(V(0, 0, 1), b.roll ?? 0);
    bows.setMatrixAt(i, mtx.compose(b.pos, q.multiply(r), V(b.s, b.s, b.s)));
  });
  bows.name = 'velvetBows';
  bows.castShadow = false; bows.receiveShadow = kit.t.renderer.shadows;
  parent.add(bows);
  return bows;
}

/** Instanced pine cones (lathe with scale ridges) at the given points, pointing along `dir`. */
export function addCones(kit: Kit, parent: THREE.Object3D, at: { pos: THREE.Vector3; dir: THREE.Vector3; s: number }[]): void {
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, base = Math.sin(Math.PI * Math.pow(t, 0.8)) * (1 - t * 0.35); prof.push(new THREE.Vector2(0.022 * base * (1 + 0.16 * ((i % 2) ? 1 : -1)), 0.06 * t)); }
  const geo = sharedGeometry(kit, 'pineCone', () => new THREE.LatheGeometry(prof, 9));
  const cones = new THREE.InstancedMesh(geo, kitMaterials(kit).bark(), at.length);
  const q = new THREE.Quaternion(), mtx = new THREE.Matrix4();
  at.forEach((c, i) => { q.setFromUnitVectors(V(0, 1, 0), c.dir.clone().normalize()); cones.setMatrixAt(i, mtx.compose(c.pos, q, V(c.s, c.s, c.s))); });
  cones.name = 'pineCones';
  cones.castShadow = false; cones.receiveShadow = kit.t.renderer.shadows;
  parent.add(cones);
}

export const garlandCorner: ComponentDef<{ s: number }> = {
  id: 'garlandCorner', label: 'Garland corner cluster', category: 'decoration',
  describe: 'Cluster that covers the joint where garland runs meet (door and window corners): burgundy velvet bow, three baubles (gold, champagne, cranberry), two pine cones and a spray of short fronds. About 0.24 × 0.22 m, 0.1 m deep; back on z = 0, centre at the joint.',
  defaults: { s: 1 }, slots: ['foliage', 'velvet', 'berry', 'metal', 'champagne'],
  variants: { small: { s: 0.75 } },
  build(kit, o) {
    const { s } = { ...this.defaults, ...o };
    const g = group('garlandCorner');
    const b = new FrondBatch(), rnd = seeded(77);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + rnd() * 0.3, inner = i % 2; b.add(V(0, 0, (inner ? 0.035 : 0.02) * s), V(Math.cos(a), Math.sin(a), inner ? 0.7 : 0.3), (inner ? 0.085 : 0.13 + rnd() * 0.04) * s, rnd() * 3, i % 3 === 0 ? newGrowth(1) : 0.9 + rnd() * 0.2); }
    const cf = b.build(kit, sharedFrond(kit), kitMaterials(kit).foliage(), 'cornerFronds');
    cf.castShadow = false;
    g.add(cf);
    const bow = buildBow(kit, 'velvet', s * 0.8); bow.position.set(0, 0.015 * s, 0.055 * s); g.add(bow);
    addBaubles(kit, g, [
      { at: V(-0.05 * s, -0.04 * s, 0.07 * s), r: 0.03 * s, finish: 0 },
      { at: V(0.055 * s, -0.05 * s, 0.065 * s), r: 0.026 * s, finish: 3 },
      { at: V(0.004 * s, -0.085 * s, 0.075 * s), r: 0.022 * s, finish: 1 },
    ]);
    addCones(kit, g, [{ pos: V(-0.075 * s, 0.03 * s, 0.05 * s), dir: V(-0.8, 0.5, 0.3), s }, { pos: V(0.08 * s, 0.025 * s, 0.05 * s), dir: V(0.8, 0.6, 0.3), s: s * 0.9 }]);
    return { group: g, size: V(0.24 * s, 0.22 * s, 0.1 * s), anchors: [{ name: 'joint', pos: V(0, 0, 0), kind: 'attach', normal: V(0, 0, 1) }] };
  },
};

export const garlandEnd: ComponentDef<{ len: number; lights: number }> = {
  id: 'garlandEnd', label: 'Garland end drop', category: 'decoration',
  describe: 'Tapered end piece: the garland rope turns down and narrows over 0.45 m (default), finished with a pine cone and a small gold bauble; warm lights optionally continue down it. Top (attachment) at the origin, back on z = 0.',
  defaults: { len: 0.45, lights: 1 }, slots: ['foliage', 'metal', 'bulb'],
  variants: { long: { len: 0.7 }, unlit: { lights: 0 } },
  build(kit, o) {
    const { len, lights } = { ...this.defaults, ...o };
    const r = buildGarlandPath(kit, [V(0, 0, 0.06), V(0.012, -len * 0.5, 0.06), V(0, -len, 0.055)], { taperEnd: 0.7, lightSpacing: lights ? 0.09 : 0 });
    const g = r.group; g.name = 'garlandEnd';
    addCones(kit, g, [{ pos: V(-0.01, -len - 0.005, 0.06), dir: V(0, -1, 0.15), s: 0.85 }]);
    addBaubles(kit, g, [{ at: V(0.022, -len + 0.02, 0.08), r: 0.02, finish: 0 }]);
    return { group: g, size: V(0.14, len + 0.06, 0.12), anchors: [{ name: 'top', pos: V(0, 0, 0), kind: 'attach' }] };
  },
};

export const rug: ComponentDef<{ w: number; d: number }> = {
  id: 'rug', label: 'Rug (cranberry field, gold border)', category: 'decoration',
  describe: 'Woven rug 1.9 × 1.25 m (default), 6 mm thick: a quiet cranberry field with only a soft pile texture, a slightly deeper border band between fine gold lines carrying a gold vine scroll, corner rosettes and a hairline inner guard; ivory fringe on the short ends. The pattern is drawn to the rug\'s own proportions. Origin at the floor centre; top surface is a support anchor.',
  defaults: { w: 1.9, d: 1.25 }, slots: ['rug', 'metal', 'card'],
  variants: { runner: { w: 1.6, d: 0.7 }, small: { w: 1.2, d: 0.8 } },
  build(kit, o) {
    const { w, d } = { ...this.defaults, ...o };
    const g = group('rug');
    const t = 0.006;
    const mat = kitMaterials(kit).wrap('rug', 'rug', 'metal', 'rug', [1, 1], { relief: 'fabric', rough: 0.96, foilRough: 0.55, foilMetal: 0.35, aspect: d / w, size: w > 1.7 ? 1024 : 512 });
    const body = kit.mesh(kit.box(w, t, d, 0.002), mat, 0, t / 2, 0, g, 'rugBody');
    body.castShadow = false;
    // fringe: instanced tassels along both short ends
    const n = Math.round(d / 0.025);
    const tas = new THREE.InstancedMesh(kit.box(0.045, 0.003, 0.008, 0), kitMaterials(kit).ivory(0.9), n * 2);
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion();
    let i = 0;
    for (const sx of [-1, 1]) for (let k = 0; k < n; k++) tas.setMatrixAt(i++, mtx.compose(V(sx * (w / 2 + 0.02), 0.0015, -d / 2 + (k + 0.5) * (d / n)), q.setFromEuler(new THREE.Euler(0, (k % 3 - 1) * 0.12, 0)), V(1, 1, 1)));
    tas.name = 'rugFringe'; tas.castShadow = false; tas.receiveShadow = kit.t.renderer.shadows;
    g.add(tas);
    return { group: g, size: V(w + 0.09, t, d), anchors: [{ name: 'top', pos: V(0, t, 0), kind: 'support', size: [w - 0.04, d - 0.04] }] };
  },
};

export const treeSkirt: ComponentDef<{ r: number }> = {
  id: 'treeSkirt', label: 'Velvet tree skirt', category: 'decoration',
  describe: 'Round burgundy velvet skirt, radius 0.72 m (default), 3 mm (12 mm rolled edge), lying on the floor round the tree stand (centre hole 0.2 m): deeper border ring between gold lines with a gold vine running round it, and a soft rolled velvet edge. Gifts stand on the floor through it. Origin at the floor centre.',
  defaults: { r: 0.72 }, slots: ['velvet', 'metal'],
  variants: { small: { r: 0.55 } },
  build(kit, o) {
    const { r } = { ...this.defaults, ...o };
    const g = group('treeSkirt');
    const m = kitMaterials(kit);
    const disc = new THREE.Mesh(kit.reg.geometry(new THREE.RingGeometry(0.2, r, 64, 1).rotateX(-Math.PI / 2)), m.wrap('velvet', 'velvet', 'metal', 'skirt', [1, 1], { velvet: true, size: 512, foilMetal: 0.7, foilRough: 0.35, relief: 'fabric' }));
    // RingGeometry UVs span the outer square (u = x / 2r + 0.5): the drawn circle fits it exactly
    disc.position.y = 0.003; disc.name = 'skirtCloth'; disc.receiveShadow = kit.t.renderer.shadows;
    g.add(disc);
    const edge = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(r, 0.006, 5, 72).rotateX(Math.PI / 2)), m.velvet(), 0, 0.006, 0, g, 'skirtEdge'); // rests on the floor (lowest point y = 0)
    edge.castShadow = false;
    return { group: g, size: V(2 * r + 0.016, 0.014, 2 * r + 0.016), anchors: [{ name: 'floor', pos: V(0, 0, 0), kind: 'support', size: [2 * r, 2 * r] }] };
  },
};

export const baubleBowl: ComponentDef<{ d: number }> = {
  id: 'baubleBowl', label: 'Brass bowl of baubles', category: 'decoration',
  describe: 'Shallow turned brass bowl, 0.2 m across (default), 55 mm high, heaped with eleven baubles in the five finishes and a sprig of greenery. A small decorative grouping for a mantel or console side area. Origin at the base centre.',
  defaults: { d: 0.2 }, slots: ['metal', 'berry', 'card', 'champagne', 'foliage'],
  variants: { small: { d: 0.16 } },
  build(kit, o) {
    const { d } = { ...this.defaults, ...o };
    const g = group('baubleBowl');
    const R = d / 2;
    const prof = [[0, 0], [R * 0.42, 0], [R * 0.45, 0.008], [R * 0.4, 0.014], [R * 0.75, 0.03], [R, 0.052], [R * 0.97, 0.056], [R * 0.72, 0.034], [R * 0.36, 0.02], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y));
    kit.mesh(kit.reg.geometry(new THREE.LatheGeometry(prof, 28)), kitMaterials(kit).brass(0.2), 0, 0, 0, g, 'bowl');
    const pts: { at: THREE.Vector3; r: number; finish: number }[] = [];
    const ring = [[0, 0, 0.034, 0], [0.045, 0.01, 0.028, 1], [-0.042, 0.018, 0.03, 2], [0.01, -0.046, 0.027, 3], [-0.03, -0.035, 0.025, 4], [0.04, 0.045, 0.025, 4], [-0.012, 0.048, 0.026, 0], [0.058, -0.03, 0.022, 2]];
    // 'at' for resting baubles = centre + radius + cap allowance (22 mm); centres sit on the bowl's inner
    // surface (floor at 20 mm rising toward the rim), the top three rest on the ring below
    const k = d / 0.2;
    const inner = (rho: number): number => 0.02 + 0.39 * Math.max(0, rho - 0.036 * k);
    for (const [x, z, r, f] of ring) pts.push({ at: V(x * k, inner(Math.hypot(x, z) * k) + 2 * r + 0.022, z * k), r, finish: f });
    for (const [x, z, r, f] of [[0.02, 0.012, 0.024, 1], [-0.018, -0.008, 0.023, 3], [0.004, 0.024, 0.02, 2]]) pts.push({ at: V(x * k, 0.02 + 0.05 + 2 * r + 0.022, z * k), r, finish: f });
    addBaubles(kit, g, pts, false);
    const b = new FrondBatch();
    // sprig tucked in at the back of the heap, rising (kept inside the bowl's footprint and above its base)
    for (let i = 0; i < 6; i++) { const a = -0.6 + i * 0.25; b.add(V(-R * 0.35, 0.05, -R * 0.2), V(-Math.cos(a) * 0.6, 0.75, Math.sin(a) * 0.6), 0.065, i, i % 2 ? newGrowth(1) : 0.95); }
    const bf = b.build(kit, sharedFrond(kit), kitMaterials(kit).foliage(), 'bowlFronds');
    bf.castShadow = false;
    g.add(bf);
    return { group: g, size: V(d, 0.16, d), anchors: [{ name: 'base', pos: V(0, 0, 0), kind: 'support', size: [d * 0.45, d * 0.45] }] };
  },
};

// ------------------------------------------------------------------ candlestick and lantern
export const candlestick: ComponentDef<{ h: number }> = {
  id: 'candle', label: 'Brass candlestick', category: 'decoration',
  describe: 'Turned brass candlestick 0.17 m with drip pan, ivory taper candle 0.16 m (default), small unlit-colour flame that flickers gently (same fixed flame colour and flicker as the accepted lantern). Origin at the base centre.',
  defaults: { h: 0.16 }, slots: ['metal', 'card'],
  variants: { short: { h: 0.1 } },
  build(kit, o) {
    const { h } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('candlestick');
    const prof = [[0, 0], [0.05, 0], [0.052, 0.008], [0.03, 0.02], [0.012, 0.04], [0.01, 0.1], [0.016, 0.13], [0.012, 0.15], [0.03, 0.16], [0.032, 0.168], [0.013, 0.17], [0, 0.17]].map(([x, y]) => new THREE.Vector2(x, y));
    kit.mesh(kit.reg.geometry(new THREE.LatheGeometry(prof, 24)), m.brass(0.26), 0, 0, 0, g, 'candlestickBody');
    kit.mesh(kit.cyl(0.0105, 0.0115, h, 0.5), m.ivory(0.55), 0, 0.17 + h / 2, 0, g, 'taper');
    const flame = new THREE.Mesh(kit.sphere(0.008, 0.5), kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xffb04a, toneMapped: false })));
    flame.position.set(0, 0.17 + h + 0.014, 0); flame.name = 'flame'; flame.castShadow = false;
    g.add(flame);
    const tick = (time: number): void => { const f = 1 + 0.06 * Math.sin(time * 9.1) * Math.sin(time * 3.7 + 1); flame.scale.set(0.75 * f, 1.8 * f, 0.75 * f); };
    tick(0);
    return { group: g, size: V(0.104, 0.17 + h + 0.03, 0.104), anchors: [{ name: 'base', pos: V(0, 0, 0), kind: 'support', size: [0.1, 0.1] }], tick };
  },
};

export const lanternDecor: ComponentDef<{ lit: number }> = {
  id: 'lantern', label: 'Lantern (approved prop, as decoration)', category: 'decoration',
  describe: 'The approved Stage 2 lantern (src/props/lantern.ts): 10 × 10 cm brass frame, glass, candle and accepted flame behaviour, handle on top. Placed as ambient decoration; the hand interaction stays on the lantern review journey.',
  defaults: { lit: 1 }, slots: ['accent', 'card'],
  build(kit, o) {
    const { lit } = { ...this.defaults, ...o };
    const l = new Lantern(kit);
    l.animate(lit ? 'awaitPlace' : 'intro', 1, 0);
    const g = group('lanternDecor');
    g.add(l.root);
    return { group: g, size: V(0.106, 0.21, 0.106), anchors: [{ name: 'handleTop', pos: V(0, 0.2085, 0), kind: 'hang' }], tick: (t) => l.animate(lit ? 'awaitPlace' : 'intro', 1, t) };
  },
};
