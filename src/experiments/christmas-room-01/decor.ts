// Christmas room experiment 01: small decoration builders used across the room (garland runs, bows, baubles,
// bells, candles, lanterns, poinsettias, stars, nutcrackers, teddy bears, little houses, snow globes).
// Repeated pieces go into the shared instanced batches (Build.instance); pieces that carry a flame keep a
// separate mesh named 'flame' (the halo pass and the flicker read those).
import * as THREE from 'three';
import { frondGeometry } from '../../christmas/greenery';
import { Build, group, seeded, trs } from './core';
import { C, pixTexture } from './pixel';
import { houseTex, velvetTex } from './textures';

const X = new THREE.Vector3(1, 0, 0);

// ---------------------------------------------------------------- shared materials

export const mats = (b: Build) => ({
  needles: b.std('needles', { map: b.tex('needles', () => pixTexture(16, 8, (p) => { p.fill('#2f7a3c'); for (let x = 0; x < 16; x += 2) { p.vline(x, 0, 7, '#1f5a2c'); p.px(x + 1, (x * 3) % 8, '#58a050'); } p.hline(0, 15, 4, '#174a24'); })), rough: 0.9, kind: 'foliage', side: THREE.DoubleSide }),
  velvet: b.std('bow', { map: velvetTex(b), rough: 0.7, kind: 'cloth' }),
  gold: b.std('gold', { color: 0xe0a640, rough: 0.32, metal: 0.75 }),
  brass: b.std('brass', { color: 0xb07a26, rough: 0.36, metal: 0.75 }),
  bauble: b.std('bauble', { color: 0xffffff, rough: 0.28, metal: 0.45 }),
  berry: b.std('berry', { color: 0xd01c2c, rough: 0.35 }),
  cone: b.std('cone', { color: 0x6a3e1c, rough: 0.9, flat: true }),
  cream: b.std('cream', { color: 0xf2e2c0, rough: 0.8 }),
  white: b.std('white', { color: 0xfaf4ea, rough: 0.85 }),
  black: b.std('black', { color: 0x1c1418, rough: 0.6 }),
  red: b.std('redSolid', { color: 0xb3122a, rough: 0.55 }),
  green: b.std('greenSolid', { color: 0x1f6a34, rough: 0.6 }),
  skin: b.std('skin', { color: 0xf0c49c, rough: 0.8 }),
  fur: b.std('fur', { color: 0xa86a34, rough: 0.95, flat: true }),
  wood: b.std('woodSolid', { color: 0x7a4a26, rough: 0.75 }),
  darkWood: b.std('darkWood', { color: 0x4a2a14, rough: 0.7 }),
  flame: b.std('flame', { color: 0xffd070, emissive: 0xffb040, emissiveIntensity: 3 }),
});

const geos = (b: Build) => ({
  frond: b.geo('frond', () => frondGeometry(0.2, 0.55)),
  ball: b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)),
  ico: b.geo('ico', () => new THREE.IcosahedronGeometry(1, 0)),
  cone: b.geo('pinecone', () => new THREE.ConeGeometry(0.5, 1, 6, 2)),
  cyl: b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12)),
  cyl6: b.geo('cyl6', () => new THREE.CylinderGeometry(1, 1, 1, 6)),
  box: b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)),
  flame: b.geo('flameGeo', () => new THREE.ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0)),
});

// ---------------------------------------------------------------- garland

export interface GarlandOpts {
  /** Fronds per metre, frond length and spread around the rope. */
  density?: number; len?: number; thick?: number;
  /** Fairy-light spacing (m) or 0, berry clusters, pine cones and gold baubles per metre. */
  bulbs?: number; berries?: number; cones?: number; baubles?: number;
  /** Bias the fronds away from a wall (unit normal) so the garland is not buried in it. */
  away?: THREE.Vector3; seed?: number;
}

/** A garland rope along a curve (evergreen fronds, lights, berries, cones, gold baubles). */
export function garland(b: Build, curve: THREE.Curve<THREE.Vector3>, o: GarlandOpts = {}): void {
  const m = mats(b), g = geos(b), rnd = seeded(o.seed ?? 7);
  const L = curve.getLength(), n = Math.round(L * (o.density ?? 34)), len = o.len ?? 0.16, thick = o.thick ?? 0.07;
  const greens = [0x3a8a46, 0x2c7038, 0x4a9a4a, 0x24603a];
  const p = new THREE.Vector3(), t = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), qr = new THREE.Quaternion();
  const away = o.away;
  for (let i = 0; i < n; i++) {
    const u = (i + rnd() * 0.8) / n;
    curve.getPointAt(Math.min(1, u), p); curve.getTangentAt(Math.min(1, u), t);
    d.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
    d.addScaledVector(t, -d.dot(t)).normalize().addScaledVector(t, (rnd() - 0.5) * 0.9);
    if (away && d.dot(away) < 0) d.addScaledVector(away, -1.6 * d.dot(away));
    d.normalize();
    q.setFromUnitVectors(X, d); qr.setFromAxisAngle(d, rnd() * Math.PI * 2); q.premultiply(qr);
    const s = len * (0.75 + rnd() * 0.5);
    const base = p.clone().addScaledVector(d, -thick * 0.25);
    b.instance('fronds', g.frond, m.needles, new THREE.Matrix4().compose(base, q, new THREE.Vector3(s, s, s)), greens[Math.floor(rnd() * greens.length)]);
  }
  const each = (perM: number, fn: (pt: THREE.Vector3, k: number) => void): void => {
    const k = Math.round(L * perM);
    for (let i = 0; i < k; i++) { curve.getPointAt((i + 0.5) / k, p); const off = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(thick * (0.6 + rnd() * 0.5)); if (away && off.dot(away) < 0) off.addScaledVector(away, -2 * off.dot(away)); fn(p.clone().add(off), i); }
  };
  if ((o.bulbs ?? 0.12) > 0) each(1 / (o.bulbs ?? 0.12), (pt) => b.bulb(pt, 0.014));
  each(o.berries ?? 3, (pt) => { for (let j = 0; j < 3; j++) b.instance('berries', g.ico, m.berry, trs(pt.clone().add(new THREE.Vector3(rnd() * 0.03, rnd() * 0.03, rnd() * 0.03)), [0, 0, 0], 0.013)); });
  each(o.cones ?? 0.8, (pt) => b.instance('cones', g.cone, m.cone, trs(pt, [rnd() * 3, rnd() * 3, rnd() * 3], [0.045, 0.06, 0.045]), 0xffffff, 'cones', true));
  each(o.baubles ?? 1.2, (pt, k) => bauble(b, pt, 0.028, k % 3 === 0 ? 0xc81828 : 0xe8b040));
}

/** A shiny Christmas ball (instanced; colour per instance). */
export function bauble(b: Build, p: THREE.Vector3 | readonly number[], r: number, color: number): void {
  const g = geos(b), m = mats(b);
  b.instance('baubles', g.ball, m.bauble, trs(p, [0, 0, 0], r), color, 'baubles', false);
}

// ---------------------------------------------------------------- bows, ribbons, bells, stars

/** Red velvet bow: two loops, a knot and two tails (size = overall width). Faces +z. */
export function bow(b: Build, size: number, mat?: THREE.Material): THREE.Group {
  const m = mat ?? mats(b).velvet;
  const loop = b.geo('bowLoop', () => new THREE.TorusGeometry(0.5, 0.2, 6, 14));
  const tail = b.geo('bowTail', () => { const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.lineTo(0.12, 0); s.lineTo(0.2, -1); s.lineTo(0.02, -0.86); s.lineTo(-0.16, -1); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); });
  const g = group('bow');
  const s = size / 2.2;
  g.add(b.mesh(loop, m, [-0.55 * s, 0.05 * s, 0], [0, 0.35, 0.3], [s, s * 0.72, s]));
  g.add(b.mesh(loop, m, [0.55 * s, 0.05 * s, 0], [0, -0.35, -0.3], [s, s * 0.72, s]));
  g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m, [0, 0, 0.06 * s], [0, 0, 0], [0.28 * s, 0.24 * s, 0.2 * s]));
  g.add(b.mesh(tail, m, [-0.12 * s, -0.08 * s, 0], [0, 0, -0.35], [s, s * 1.15, s]));
  g.add(b.mesh(tail, m, [0.12 * s, -0.08 * s, 0], [0, 0, 0.35], [s, s * 1.1, s]));
  return g;
}

/** Gold bell (opening down), height h. */
export function bell(b: Build, h: number): THREE.Mesh {
  const geo = b.geo('bell', () => new THREE.LatheGeometry([[0, 1], [0.12, 0.98], [0.2, 0.86], [0.24, 0.6], [0.3, 0.3], [0.42, 0.06], [0.46, 0], [0.4, 0.02], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 12));
  return b.mesh(geo, mats(b).gold, [0, 0, 0], [0, 0, 0], h);
}

/** Pointed star shape (n points) extruded; used for hanging stars and the tree topper. */
export function starGeo(b: Build, n: number, inner = 0.42): THREE.BufferGeometry {
  return b.geo(`star${n}-${inner}`, () => {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? inner : 1; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 }).translate(0, 0, -0.06);
  });
}

// ---------------------------------------------------------------- lights: candles and lanterns

/** Pillar candle with a flame (height h, radius r). */
export function candle(b: Build, h: number, r: number): THREE.Group {
  const m = mats(b), g = geos(b), out = group('candle');
  out.add(b.mesh(g.cyl, m.cream, [0, h / 2, 0], [0, 0, 0], [r, h, r]));
  const f = b.mesh(g.flame, m.flame, [0, h + 0.004, 0], [0, 0, 0], [r * 0.55, r * 1.6 + 0.02, r * 0.55], 'flame');
  f.castShadow = false;
  out.add(f);
  return out;
}

/** Brass lantern with warm amber panes and a candle inside (height h). Origin at its base. */
export function lantern(b: Build, h: number, hex = false): THREE.Group {
  const m = mats(b), g = geos(b), out = group('lantern');
  const pane = b.std('lanternPane', { color: 0xffc070, emissive: 0xff9a30, emissiveIntensity: 0.3, rough: 0.2, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
  const w = h * 0.5, body = h * 0.58, y0 = h * 0.1, shape = hex ? g.cyl6 : g.box;
  const r = hex ? w * 0.5 : w * 0.46; // half width of the glass
  const span = (k: number): [number, number, number] => (hex ? [r * k, 1, r * k] : [r * 2 * k, 1, r * 2 * k]);
  const scaled = (k: number, hh: number): number[] => { const s = span(k); return [s[0], hh, s[2]]; };
  out.add(b.mesh(shape, m.brass, [0, y0 / 2, 0], [0, 0, 0], scaled(1.3, y0)));
  const glass = b.mesh(shape, pane, [0, y0 + body / 2, 0], [0, 0, 0], scaled(1, body));
  glass.castShadow = false; glass.renderOrder = 4;
  out.add(glass);
  out.add(b.mesh(g.cyl, m.cream, [0, y0 + h * 0.12, 0], [0, 0, 0], [h * 0.06, h * 0.24, h * 0.06]));
  for (const yy of [y0 + 0.02 * h, y0 + body - 0.02 * h]) out.add(b.mesh(shape, m.brass, [0, yy, 0], [0, 0, 0], scaled(1.12, h * 0.04)));
  const corners = hex ? 6 : 4;
  for (let i = 0; i < corners; i++) {
    const a = (i / corners) * Math.PI * 2 + (hex ? 0 : Math.PI / 4), rr = hex ? r * 1.02 : r * 1.38;
    out.add(b.mesh(g.box, m.brass, [Math.cos(a) * rr, y0 + body / 2, Math.sin(a) * rr], [0, -a, 0], [h * 0.05, body, h * 0.05]));
  }
  out.add(b.mesh(b.geo(hex ? 'roof6' : 'roof4', () => new THREE.ConeGeometry(1, 1, hex ? 6 : 4)), m.brass, [0, y0 + body + h * 0.1, 0], [0, hex ? 0 : Math.PI / 4, 0], [r * (hex ? 1.35 : 1.95), h * 0.2, r * (hex ? 1.35 : 1.95)]));
  out.add(b.mesh(g.ball, m.brass, [0, y0 + body + h * 0.22, 0], [0, 0, 0], h * 0.04));
  out.add(b.mesh(b.geo('ring', () => new THREE.TorusGeometry(1, 0.22, 5, 12)), m.brass, [0, h * 0.98, 0], [0, 0, 0], h * 0.07));
  const f = b.mesh(g.flame, m.flame, [0, y0 + h * 0.245, 0], [0, 0, 0], [h * 0.05, h * 0.12, h * 0.05], 'flame');
  f.castShadow = false;
  out.add(f);
  return out;
}

// ---------------------------------------------------------------- plants and figures

/** Poinsettia in a brass pot (overall height h). */
export function poinsettia(b: Build, h: number, seed = 3): THREE.Group {
  const m = mats(b), g = geos(b), out = group('poinsettia'), rnd = seeded(seed);
  const pot = b.geo('pot', () => new THREE.CylinderGeometry(1, 0.72, 1, 12));
  out.add(b.mesh(pot, m.brass, [0, h * 0.18, 0], [0, 0, 0], [h * 0.26, h * 0.36, h * 0.26]));
  out.add(b.mesh(g.cyl, b.std('soil', { color: 0x2a1a10, rough: 1 }), [0, h * 0.36, 0], [0, 0, 0], [h * 0.25, h * 0.02, h * 0.25]));
  const leaf = b.geo('leaf', () => frondGeometry(0.12, 0.85));
  const red = b.std('bract', { color: 0xffffff, rough: 0.75, kind: 'foliage', side: THREE.DoubleSide });
  // leaves are instanced (commitLeaves, once the plant is placed): local matrices and colours kept here
  const leaves: { matrix: THREE.Matrix4; color: number }[] = [];
  const place = (count: number, size: number, tilt: number, col: number, lift: number): void => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.4;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, tilt + (rnd() - 0.5) * 0.3, 'YXZ'));
      const s = size * (0.85 + rnd() * 0.3);
      leaves.push({ matrix: new THREE.Matrix4().compose(new THREE.Vector3(0, h * 0.62 + lift, 0), q, new THREE.Vector3(s, s, s)), color: col });
    }
  };
  place(9, h * 0.55, 0.35, 0x1f5a2c, -h * 0.08);
  place(8, h * 0.46, 0.2, 0xc81424, 0);
  place(6, h * 0.3, -0.05, 0xd8202c, h * 0.04);
  out.userData.leaves = leaves;
  out.userData.leafKey = { geo: leaf, mat: red };
  for (let i = 0; i < 5; i++) out.add(b.mesh(g.ico, m.gold, [Math.cos(i * 1.3) * h * 0.03, h * 0.66, Math.sin(i * 1.3) * h * 0.03], [0, 0, 0], h * 0.018));
  return out;
}

/** Register a placed poinsettia's leaves in the instanced batches (call after positioning it). */
export function commitLeaves(b: Build, plant: THREE.Group): void {
  plant.updateMatrixWorld(true);
  const key = plant.userData.leafKey as { geo: THREE.BufferGeometry; mat: THREE.Material } | undefined;
  const leaves = plant.userData.leaves as { matrix: THREE.Matrix4; color: number }[] | undefined;
  if (!key || !leaves) return;
  for (const l of leaves) b.instance('bracts', key.geo, key.mat, l.matrix.clone().premultiply(plant.matrixWorld), l.color);
}

/** Nutcracker soldier (height h), facing +z. */
export function nutcracker(b: Build, h: number, coat = 0xb3122a): THREE.Group {
  const m = mats(b), g = geos(b), out = group('nutcracker');
  const coatM = b.std(`coat-${coat}`, { color: coat, rough: 0.5 });
  const u = h / 10;
  out.add(b.mesh(g.box, m.black, [0, u * 0.4, 0], [0, 0, 0], [u * 2.4, u * 0.8, u * 1.6]));
  for (const x of [-0.55, 0.55]) out.add(b.mesh(g.cyl, m.white, [x * u, u * 1.9, 0], [0, 0, 0], [u * 0.5, u * 2.4, u * 0.5]));
  out.add(b.mesh(g.cyl, coatM, [0, u * 4.4, 0], [0, 0, 0], [u * 1.15, u * 2.8, u * 1.0]));
  out.add(b.mesh(g.cyl, m.gold, [0, u * 3.3, 0], [0, 0, 0], [u * 1.2, u * 0.35, u * 1.05]));
  for (const x of [-1.35, 1.35]) out.add(b.mesh(g.cyl, coatM, [x * u, u * 4.6, 0], [0, 0, x * 0.1], [u * 0.35, u * 2.2, u * 0.35]));
  out.add(b.mesh(g.cyl, m.skin, [0, u * 6.5, 0], [0, 0, 0], [u * 0.85, u * 1.5, u * 0.85]));
  out.add(b.mesh(g.box, m.white, [0, u * 6.0, u * 0.65], [0, 0, 0], [u * 1.3, u * 0.9, u * 0.4]));
  for (const x of [-0.3, 0.3]) out.add(b.mesh(g.box, m.black, [x * u, u * 6.8, u * 0.85], [0, 0, 0], [u * 0.18, u * 0.18, u * 0.05]));
  out.add(b.mesh(g.cyl, m.black, [0, u * 8.4, 0], [0, 0, 0], [u * 0.95, u * 2.4, u * 0.95]));
  out.add(b.mesh(g.cyl, m.gold, [0, u * 7.5, 0], [0, 0, 0], [u * 1.0, u * 0.3, u * 1.0]));
  out.add(b.mesh(g.ball, m.gold, [0, u * 9.7, 0], [0, 0, 0], u * 0.35));
  return out;
}

/** Teddy bear sitting (height h), facing +z, optionally in a Santa hat. */
export function teddy(b: Build, h: number, hat = true): THREE.Group {
  const m = mats(b), g = geos(b), out = group('teddy'), u = h / 10;
  out.add(b.mesh(g.ball, m.fur, [0, u * 3, 0], [0, 0, 0], [u * 2.6, u * 3, u * 2.2]));
  out.add(b.mesh(g.ball, m.fur, [0, u * 7, 0.2 * u], [0, 0, 0], u * 2.1));
  for (const x of [-1, 1]) {
    out.add(b.mesh(g.ball, m.fur, [x * u * 1.5, u * 8.8, 0], [0, 0, 0], u * 0.8));
    out.add(b.mesh(g.ball, m.fur, [x * u * 2.4, u * 3.6, u * 0.6], [0, 0, 0], [u * 0.8, u * 1.6, u * 0.8]));
    out.add(b.mesh(g.ball, m.fur, [x * u * 1.3, u * 0.9, u * 1.8], [0, 0, 0], [u * 0.9, u * 0.8, u * 1.5]));
  }
  out.add(b.mesh(g.ball, m.cream, [0, u * 6.4, u * 1.9], [0, 0, 0], [u * 0.8, u * 0.6, u * 0.5]));
  out.add(b.mesh(g.ball, m.black, [0, u * 6.7, u * 2.3], [0, 0, 0], u * 0.25));
  for (const x of [-0.7, 0.7]) out.add(b.mesh(g.ball, m.black, [x * u, u * 7.5, u * 1.8], [0, 0, 0], u * 0.2));
  const bowM = b.std('teddyBow', { color: 0xc01a2a, rough: 0.6 });
  out.add(b.mesh(g.box, bowM, [0, u * 5.1, u * 1.5], [0, 0, 0], [u * 1.6, u * 0.6, u * 0.4]));
  if (hat) {
    out.add(b.mesh(b.geo('hatCone', () => new THREE.ConeGeometry(1, 1, 10)), m.red, [u * 0.3, u * 9.9, 0], [0, 0, -0.45], [u * 1.9, u * 2.8, u * 1.9]));
    out.add(b.mesh(b.geo('hatBrim', () => new THREE.TorusGeometry(1, 0.35, 6, 14)), m.white, [0, u * 8.7, 0], [Math.PI / 2, 0, -0.1], u * 1.85));
    out.add(b.mesh(g.ball, m.white, [u * 1.6, u * 10.7, 0], [0, 0, 0], u * 0.55));
  }
  return out;
}

/** Little snow-roofed house (w x d x h body), facing +z. */
export function littleHouse(b: Build, w: number, d: number, h: number, wall: string): THREE.Group {
  const out = group('house');
  const m = b.std(`houseWall-${wall}`, { map: houseTex(b, wall), emissive: 0xffffff, emissiveMap: houseTex(b, wall), emissiveIntensity: 0.18, rough: 0.8 });
  out.add(b.mesh(geos(b).box, m, [0, h / 2, 0], [0, 0, 0], [w, h, d]));
  const roof = b.geo('roofPrism', () => { const s = new THREE.Shape(); s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0, 0.55); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); });
  out.add(b.mesh(roof, mats(b).white, [0, h, 0], [0, 0, 0], [w, w, d * 1.1]));
  return out;
}

/** Snow globe on a gold base (radius r). */
export function snowGlobe(b: Build, r: number): THREE.Group {
  const m = mats(b), g = geos(b), out = group('snowGlobe');
  out.add(b.mesh(b.geo('globeBase', () => new THREE.CylinderGeometry(0.8, 1, 0.5, 12)), m.brass, [0, r * 0.25, 0], [0, 0, 0], [r, r, r]));
  const glass = b.std('glass', { color: 0xcfe4ff, rough: 0.05, metal: 0, transparent: true, opacity: 0.28 });
  const sphere = b.mesh(g.ball, glass, [0, r * 1.25, 0], [0, 0, 0], r * 0.95);
  sphere.castShadow = false; sphere.renderOrder = 2;
  out.add(sphere);
  out.add(b.mesh(g.cyl, m.white, [0, r * 0.55, 0], [0, 0, 0], [r * 0.8, r * 0.06, r * 0.8]));
  const house = littleHouse(b, r * 0.5, r * 0.4, r * 0.4, '#8a3a2a'); house.position.y = r * 0.58; out.add(house);
  return out;
}

export { C };
