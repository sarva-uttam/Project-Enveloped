// Decoration: bauble set, warm string-light section, wrapped gifts, candlestick, and the approved lantern
// (src/props/lantern.ts) reused as an ambient decoration.
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { ComponentDef, Built } from './types';
import { kitMaterials } from './materials';
import { addBaubles, addBulbs } from './tree';
import { Lantern } from '../props/lantern';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

export const baubleSet: ComponentDef<{ r: number }> = {
  id: 'baubles', label: 'Baubles (three finishes)', category: 'decoration',
  describe: 'Baubles of radius 26–42 mm in antique brass (polished metal), burgundy satin and ivory matte, each with a brass cap and thread; shown hanging from a rail. Hanging point = top of the thread.',
  defaults: { r: 0.034 }, slots: ['metal', 'berry', 'card'],
  build(kit, o) {
    const { r } = { ...this.defaults, ...o };
    const m = kitMaterials(kit);
    const g = group('baubles');
    const rail = kit.mesh(kit.cyl(0.004, 0.004, 0.5, 0.3), m.brass(0.4), 0, 0.2, 0, g, 'displayRail');
    rail.rotation.z = Math.PI / 2;
    // five baubles 100 mm apart (largest radius 41 mm: they never touch), two sizes per finish
    const pts = [-0.2, -0.1, 0, 0.1, 0.2].map((x, i) => ({ at: V(x, 0.2, 0), r: r * [0.8, 1.0, 1.2, 0.9, 1.1][i], finish: i % 3 }));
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
export interface GiftOpts { w: number; h: number; d: number; paper: number; ribbon: number; bow: number }
const PAPERS = ['giftA', 'giftB', 'card', 'berry'] as const;
const RIBBONS = ['metal', 'berry', 'card'] as const;

/** Wrapped box: body, lid with a 4 mm overhang and a defined rim, ribbon bands 2 mm proud crossing lid and
 *  sides, restrained two-loop bow. Origin at the base centre. */
export function buildGift(kit: Kit, o: GiftOpts): Built {
  const m = kitMaterials(kit);
  const g = group('gift');
  const paper = m.paper(PAPERS[o.paper % PAPERS.length]);
  const ribbon = m.ribbon(RIBBONS[o.ribbon % RIBBONS.length]);
  const { w, h, d } = o, lidH = Math.min(0.045, h * 0.2), ov = 0.004, band = Math.min(0.026, Math.min(w, d) * 0.13), rt = 0.002;
  kit.mesh(kit.box(w, h - lidH * 0.6, d, 0.004), paper, 0, (h - lidH * 0.6) / 2, 0, g, 'giftBody');
  kit.mesh(kit.box(w + 2 * ov, lidH, d + 2 * ov, 0.004), paper, 0, h - lidH / 2, 0, g, 'giftLid');
  // bands: over the lid and down the lid rim and body sides (each a thin box proud of the surface it covers)
  // the two lid bands: the second lies over the first (1.2 mm higher) and both stop 1 mm short of the rim
  // bands' outer faces, so no two visible faces share a plane
  kit.mesh(kit.box(band, rt, d + 2 * ov + 2 * rt - 0.002, 0.0008), ribbon, 0, h + rt / 2, 0, g, 'ribbon');
  kit.mesh(kit.box(w + 2 * ov + 2 * rt - 0.002, rt, band, 0.0008), ribbon, 0, h + rt / 2 + 0.0012, 0, g, 'ribbon');
  for (const s of [-1, 1]) {
    kit.mesh(kit.box(band, h - lidH, rt, 0.0008), ribbon, 0, (h - lidH) / 2, s * (d / 2 + rt / 2), g, 'ribbon');
    kit.mesh(kit.box(rt, h - lidH, band, 0.0008), ribbon, s * (w / 2 + rt / 2), (h - lidH) / 2, 0, g, 'ribbon');
    kit.mesh(kit.box(band, lidH, rt, 0.0008), ribbon, 0, h - lidH / 2, s * (d / 2 + ov + rt / 2), g, 'ribbon');
    kit.mesh(kit.box(rt, lidH, band, 0.0008), ribbon, s * (w / 2 + ov + rt / 2), h - lidH / 2, 0, g, 'ribbon');
  }
  if (o.bow) {
    const s0 = Math.min(w, d) * 0.22;
    for (const s of [-1, 1]) {
      const loop = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(1, 0.22, 6, 16)), ribbon, s * s0 * 0.75, h + s0 * 0.32, 0, g, 'bowLoop');
      loop.scale.set(s0 * 0.75, s0 * 0.42, s0 * 0.42);
      loop.rotation.set(0, 0, s * 0.35);
    }
    kit.mesh(kit.box(band * 1.1, band * 0.7, band * 1.1, 0.003), ribbon, 0, h + band * 0.3, 0, g, 'bowKnot');
  }
  return { group: g, size: V(w + 2 * ov, h + (o.bow ? Math.min(w, d) * 0.4 : rt), d + 2 * ov), anchors: [{ name: 'top', pos: V(0, h + rt, 0), kind: 'support', size: [w, d] }] };
}

export const GIFT_VARIANTS: Record<string, GiftOpts> = {
  tall: { w: 0.16, h: 0.26, d: 0.16, paper: 0, ribbon: 0, bow: 1 },
  flat: { w: 0.32, h: 0.09, d: 0.24, paper: 1, ribbon: 0, bow: 1 },
  cube: { w: 0.2, h: 0.2, d: 0.2, paper: 2, ribbon: 1, bow: 1 },
  small: { w: 0.12, h: 0.1, d: 0.12, paper: 3, ribbon: 2, bow: 0 },
  long: { w: 0.42, h: 0.12, d: 0.14, paper: 0, ribbon: 1, bow: 1 },
};

export const giftSet: ComponentDef<{ spacing: number }> = {
  id: 'gifts', label: 'Wrapped gifts (five proportions)', category: 'decoration',
  describe: 'Five wrapped boxes: tall 16×26×16 cm, flat 32×9×24, cube 20 cm, small 12×10×12 (no bow), long 42×12×14 cm. Papers evergreen / burgundy / ivory / berry, ribbons brass / burgundy / ivory, 2 mm ribbon thickness, 4 mm lid overhang. Static: the approved interactive invitation box is reused where a gift must be picked up.',
  defaults: { spacing: 0.06 }, slots: ['giftA', 'giftB', 'card', 'berry', 'metal'],
  build(kit, o) {
    const { spacing } = { ...this.defaults, ...o };
    const g = group('gifts');
    let x = 0;
    const built = Object.entries(GIFT_VARIANTS).map(([k, v]) => { const b = buildGift(kit, v); b.group.name = `gift-${k}`; return b; });
    const total = built.reduce((s, b) => s + b.size.x, 0) + spacing * (built.length - 1);
    x = -total / 2;
    for (const b of built) { b.group.position.x = x + b.size.x / 2; x += b.size.x + spacing; g.add(b.group); }
    return { group: g, size: V(total, 0.3, 0.24), anchors: built.map((b, i) => ({ name: `${Object.keys(GIFT_VARIANTS)[i]}Top`, pos: b.anchors[0].pos.clone().add(b.group.position), kind: 'support' as const })) };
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
