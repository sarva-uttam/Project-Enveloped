// Christmas room 08 (adapted from experiment 01's fireplace.ts): the stone fireplace on the north wall, its
// breast now tapering above the mantel into the vault (references 1 and 6).
// Experiment 01's description: Fieldstone chimney breast up into the
// roof, a dark firebox with logs, stepped flames and embers behind a brass fender, a raised hearth, the timber
// mantel with its garland, nutcrackers, candles and snowy village, six knitted stockings, the wreath above,
// and the brass fire tools.
import * as THREE from 'three';
import { Build, group, seeded, trs } from '../christmas-room-01/core';
import { CHIMNEY, ROOM, vaultY } from './layout';
import { beamTex, stockingTex, stoneTex } from '../christmas-room-01/textures';
import { bauble, bow, candle, garland, littleHouse, mats, nutcracker } from '../christmas-room-01/decor';
import { frondGeometry } from '../../christmas/greenery';
import { pixTexture } from '../christmas-room-01/pixel';

/** Box with texture tiles scaled to its faces (tile metres per texture repeat). */
export function tiledBox(b: Build, w: number, h: number, d: number, tile: number): THREE.BufferGeometry {
  return b.geo(`tiled-${w.toFixed(2)}-${h.toFixed(2)}-${d.toFixed(2)}-${tile}`, () => {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv');
    const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    dims.forEach(([u, v], f) => { for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * u / tile, uv.getY(i) * v / tile); });
    return g;
  });
}

export interface Fireplace { root: THREE.Group; flames: THREE.Mesh[] }

export function buildFireplace(b: Build): Fireplace {
  const root = group('fireplace');
  const { halfW: W, front: F, open: O, mantelY } = CHIMNEY;
  const back = ROOM.backZ, depth = F - back, top = CHIMNEY.taperFrom;
  const stoneM = b.std('stone', { map: stoneTex(b), rough: 0.92, kind: 'large' });
  const sootM = b.std('soot', { map: stoneTex(b), color: 0x3a2a24, rough: 1 });
  const zc = (back + F) / 2;
  const T = 0.75; // stone tile (m)
  // chimney breast around the opening
  root.add(b.mesh(tiledBox(b, W - O.halfW, top, depth, T), stoneM, [-(W + O.halfW) / 2, top / 2, zc]));
  root.add(b.mesh(tiledBox(b, W - O.halfW, top, depth, T), stoneM, [(W + O.halfW) / 2, top / 2, zc]));
  root.add(b.mesh(tiledBox(b, 2 * O.halfW, top - O.top, depth, T), stoneM, [0, (top + O.top) / 2, zc]));
  root.add(b.mesh(tiledBox(b, 2 * O.halfW, O.bottom, depth, T), stoneM, [0, O.bottom / 2, zc]));
  // the tapering upper breast, from the mantel zone up into the vault
  const upTop = vaultY(CHIMNEY.topHalfW) + 0.05, upH = upTop - top;
  const taper = b.geo('chimneyTaper', () => {
    const g = tiledBox(b, 2 * W, upH, depth, T).clone(), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * (CHIMNEY.topHalfW / W));
    g.computeVertexNormals(); return g;
  });
  root.add(b.mesh(taper, stoneM, [0, top + upH / 2, zc]));
  // lintel stones over the opening (slightly proud), a keystone
  for (let i = 0; i < 7; i++) {
    const x = -O.halfW - 0.06 + (i + 0.5) * ((2 * O.halfW + 0.12) / 7);
    root.add(b.mesh(tiledBox(b, 0.15, 0.2 + (i === 3 ? 0.06 : 0), 0.08, T), stoneM, [x, O.top + 0.1 + (i === 3 ? 0.03 : 0), F + 0.03]));
  }
  // firebox (soot-dark interior)
  const inner = F - O.depth;
  root.add(b.mesh(tiledBox(b, 2 * O.halfW, O.top - O.bottom, 0.04, T), sootM, [0, (O.top + O.bottom) / 2, inner]));
  for (const s of [-1, 1]) root.add(b.mesh(tiledBox(b, 0.04, O.top - O.bottom, O.depth, T), sootM, [s * O.halfW, (O.top + O.bottom) / 2, inner + O.depth / 2]));
  root.add(b.mesh(tiledBox(b, 2 * O.halfW, 0.04, O.depth, T), sootM, [0, O.top, inner + O.depth / 2]));
  // hearth
  const H = CHIMNEY.hearth;
  root.add(b.mesh(tiledBox(b, 2 * H.halfW, H.h, H.d, T), b.std('hearth', { map: stoneTex(b), color: 0xd8c8b0, rough: 0.8 }), [0, H.h / 2, F + H.d / 2]));
  // mantel: timber beam on stone corbels
  const beamM = b.std('mantel', { map: beamTex(b), color: 0xc08a5a, rough: 0.7 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  root.add(b.mesh(box, beamM, [0, mantelY, F + CHIMNEY.mantelD / 2 - 0.05], [0, 0, 0], [2 * CHIMNEY.mantelHalfW, 0.12, CHIMNEY.mantelD]));
  root.add(b.mesh(box, beamM, [0, mantelY - 0.09, F + 0.08], [0, 0, 0], [2 * CHIMNEY.mantelHalfW - 0.1, 0.06, 0.18]));
  for (const s of [-1, 1]) root.add(b.mesh(tiledBox(b, 0.16, 0.24, 0.16, T), stoneM, [s * (O.halfW + 0.2), mantelY - 0.2, F + 0.08]));

  const flames = buildFire(b, root, inner);
  decorateMantel(b, root);
  buildStockings(b, root);
  buildWreath(b, root, [0, 2.38, F + 0.02], 0.46);
  buildTools(b, root);
  return { root, flames };
}

/** Logs, stepped flames (separate meshes: flicker and halos), embers and the brass fender. */
function buildFire(b: Build, root: THREE.Group, inner: number): THREE.Mesh[] {
  const m = mats(b), O = CHIMNEY.open, F = CHIMNEY.front;
  const log = b.std('log', { color: 0x5a3418, rough: 0.9, flat: true });
  const cyl = b.geo('log', () => new THREE.CylinderGeometry(0.06, 0.07, 0.62, 7));
  const zc = inner + 0.2;
  root.add(b.mesh(cyl, log, [0, O.bottom + 0.1, zc + 0.04], [0, 0.15, Math.PI / 2]));
  root.add(b.mesh(cyl, log, [0.05, O.bottom + 0.2, zc - 0.04], [0, -0.2, Math.PI / 2 + 0.1]));
  root.add(b.mesh(cyl, log, [-0.12, O.bottom + 0.17, zc + 0.08], [0.4, 0.9, Math.PI / 2]));
  const ember = b.std('ember', { color: 0xff6a20, emissive: 0xff4a10, emissiveIntensity: 2.2 });
  root.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), ember, [0, O.bottom + 0.03, zc], [0, 0, 0], [2 * O.halfW - 0.28, 0.04, 0.26]));
  const flameOuter = b.std('flameOuter', { color: 0xff8a2a, emissive: 0xff6a18, emissiveIntensity: 2.6 });
  const flameInner = b.std('flameInner', { color: 0xffe08a, emissive: 0xffd060, emissiveIntensity: 3.2 });
  const fg = b.geo('fireFlame', () => new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0));
  const flames: THREE.Mesh[] = [];
  const rnd = seeded(23);
  for (let i = 0; i < 7; i++) {
    const x = (-0.3 + i * 0.1) * (O.halfW / 0.5), h = 0.32 + rnd() * 0.3 * (1 - Math.abs(x) * 1.2);
    const f = b.mesh(fg, i % 2 ? flameInner : flameOuter, [x, O.bottom + 0.16, zc + (rnd() - 0.5) * 0.08], [0, rnd(), 0], [0.17, h, 0.13], 'flame');
    f.castShadow = false; f.userData.h = h; f.userData.phase = rnd() * 6.28;
    flames.push(f); root.add(f);
  }
  // glow on the soot behind the fire (emissive, unlit)
  const glowM = b.std('fireGlow', { color: 0xff7a20, emissive: 0xff5a10, emissiveIntensity: 1.6, map: b.tex('fireGlowTex', () => fireGlowTexture()), emissiveMap: b.tex('fireGlowTex', () => fireGlowTexture()) });
  root.add(b.mesh(b.geo('plane', () => new THREE.PlaneGeometry(1, 1)), glowM, [0, O.bottom + 0.33, inner + 0.03], [0, 0, 0], [2 * O.halfW - 0.1, 0.66, 1]));
  // fender: brass rail and bars with a scroll band
  const bar = b.geo('fenderBar', () => new THREE.CylinderGeometry(0.008, 0.008, 1, 5));
  const fz = F + 0.18;
  for (let i = 0; i <= 22; i++) { const x = -(O.halfW + 0.02) + i * ((2 * O.halfW + 0.04) / 22); root.add(b.mesh(bar, m.brass, [x, CHIMNEY.hearth.h + 0.17, fz], [0, 0, 0], [1, 0.34, 1])); }
  for (const y of [0.12, 0.34, 0.44]) root.add(b.mesh(bar, m.brass, [0, CHIMNEY.hearth.h + y, fz], [0, 0, Math.PI / 2], [1.6, 2 * O.halfW + 0.08, 1.6]));
  for (let i = 0; i < 7; i++) root.add(b.mesh(b.geo('scroll', () => new THREE.TorusGeometry(0.05, 0.007, 4, 10)), m.brass, [-O.halfW + 0.09 + i * ((2 * O.halfW - 0.18) / 6), CHIMNEY.hearth.h + 0.23, fz], [0, 0, 0]));
  for (const s of [-1, 1]) root.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.brass, [s * (O.halfW + 0.03), CHIMNEY.hearth.h + 0.47, fz], [0, 0, 0], 0.025));
  return flames;
}

function decorateMantel(b: Build, root: THREE.Group): void {
  const y = CHIMNEY.mantelY + 0.06, F = CHIMNEY.front, zTop = F + 0.12;
  const m = mats(b);
  for (const s of [-1, 1]) {
    const edge = CHIMNEY.mantelHalfW - 0.18;
    const n = nutcracker(b, 0.46, s < 0 ? 0xb3122a : 0x1f5a34); n.position.set(s * edge, y, zTop); n.rotation.y = -s * 0.15; root.add(n);
    const holder = b.mesh(b.geo('holder', () => new THREE.CylinderGeometry(0.04, 0.06, 0.06, 10)), m.brass, [s * (edge - 0.2), y + 0.03, zTop]); root.add(holder);
    const c = candle(b, 0.28, 0.024); c.position.set(s * (edge - 0.2), y + 0.06, zTop); root.add(c);
    const c2 = candle(b, 0.17, 0.024); c2.position.set(s * (edge - 0.31), y + 0.06, zTop + 0.04); root.add(c2);
  }
  // snowy village along the shelf
  const walls = ['#e8d8b8', '#b8342e', '#f0e4c8', '#8a4a2e', '#e8d8b8', '#c84030', '#f0e4c8'];
  walls.forEach((w, i) => {
    const x = -0.66 + i * 0.22, h = 0.1 + ((i * 37) % 5) * 0.014;
    const house = littleHouse(b, 0.15, 0.11, h, w); house.position.set(x, y, zTop - 0.02 + (i % 2) * 0.03); root.add(house);
    if (i % 2) bauble(b, [x + 0.09, y + 0.05, zTop + 0.04], 0.02, 0xffffff);
  });
  for (let i = 0; i < 11; i++) b.bulb(new THREE.Vector3(-0.75 + i * 0.15, y + 0.04, zTop + 0.07), 0.01);
  // garland swagged along the mantel front, bow in the middle
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) { const x = -(CHIMNEY.mantelHalfW + 0.06) + i * ((2 * CHIMNEY.mantelHalfW + 0.12) / 12); pts.push(new THREE.Vector3(x, CHIMNEY.mantelY - 0.06 - (i % 4 === 2 ? 0.1 : i % 2 ? 0.06 : 0), F + 0.3)); }
  garland(b, new THREE.CatmullRomCurve3(pts), { density: 46, len: 0.15, thick: 0.08, bulbs: 0.1, away: new THREE.Vector3(0, 0, 1), seed: 31 });
  const centre = bow(b, 0.3); centre.position.set(0, CHIMNEY.mantelY - 0.04, F + 0.38); root.add(centre);
  for (const s of [-1, 1]) { const end = bow(b, 0.2); end.position.set(s * (CHIMNEY.mantelHalfW + 0.02), CHIMNEY.mantelY - 0.02, F + 0.34); root.add(end); }
}

/** Six knitted stockings hanging from the mantel (alternate reindeer and snowflake bands). */
function buildStockings(b: Build, root: THREE.Group): void {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.5); shape.lineTo(1, 1.5); shape.lineTo(1, 1.12); shape.lineTo(0.88, 1.12); shape.lineTo(0.88, 0.55);
  shape.quadraticCurveTo(1.2, 0.42, 1.2, 0.2); shape.quadraticCurveTo(1.2, 0, 0.95, 0); shape.lineTo(0.35, 0);
  shape.quadraticCurveTo(0.12, 0, 0.12, 0.25); shape.lineTo(0.12, 1.12); shape.lineTo(0, 1.12); shape.closePath();
  const geo = b.geo('stocking', () => new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1 }));
  const n = 6, scale = 0.3;
  for (let i = 0; i < n; i++) {
    const motif = i % 2 ? 'flake' : 'deer';
    const tex = stockingTex(b, motif); tex.repeat.set(1 / 1.2, 1 / 1.5); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const mat = b.std(`stocking-${motif}`, { map: tex, rough: 0.85, kind: 'cloth' });
    const x = -0.98 + i * (1.96 / (n - 1)) - 0.15;
    root.add(b.mesh(geo, mat, [x, CHIMNEY.mantelY - 0.1 - scale * 1.5, CHIMNEY.front + 0.2], [0, 0, (i % 3 - 1) * 0.03], [scale, scale, scale]));
  }
}

/** Evergreen wreath with berries, gold baubles, cones, lights and a red bow on top (facing +z). Pass 4 also
 *  hangs one on the entrance door, built in the door's own instancing scope so it turns with the leaf. */
export function buildWreath(b: Build, root: THREE.Group, p: readonly [number, number, number], r = 0.34, seed = 77): void {
  const m = mats(b), rnd = seeded(seed);
  root.add(b.mesh(b.geo('wreathRing', () => new THREE.TorusGeometry(1, 0.22, 6, 20)), b.std('wreathBase', { color: 0x163a20, rough: 1, kind: 'foliage' }), [p[0], p[1], p[2] + 0.03], [0, 0, 0], r));
  const frond = b.geo('frond', () => frondGeometry(0.2, 0.55));
  const centre = new THREE.Vector3(...p);
  const greens = [0x3a8a46, 0x2c7038, 0x4a9a4a, 0x24603a];
  for (let i = 0; i < 150; i++) {
    const a = rnd() * Math.PI * 2, rr = r + (rnd() - 0.5) * r * 0.45;
    const base = centre.clone().add(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, 0.05 + rnd() * 0.06));
    const dir = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(rnd() < 0.5 ? 1 : -1).add(new THREE.Vector3(Math.cos(a), Math.sin(a), 0.6).multiplyScalar((rnd() - 0.3) * 0.9)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    const s = r * (0.38 + rnd() * 0.2);
    b.instance('fronds', frond, m.needles, new THREE.Matrix4().compose(base, q, new THREE.Vector3(s, s, s)), greens[i % 4]);
  }
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rnd() * 0.2, rr = r + (rnd() - 0.5) * r * 0.3;
    const pt = centre.clone().add(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, 0.12));
    if (i % 3 === 0) bauble(b, pt, r * 0.08, 0xe8b040);
    else if (i % 3 === 1) for (let k = 0; k < 3; k++) b.instance('berries', b.geo('ico', () => new THREE.IcosahedronGeometry(1, 0)), m.berry, trs(pt.clone().add(new THREE.Vector3(k * 0.02, (k % 2) * 0.02, 0)), [0, 0, 0], r * 0.05));
    else b.instance('cones', b.geo('pinecone', () => new THREE.ConeGeometry(0.5, 1, 6, 2)), m.cone, trs(pt, [0, 0, a], [r * 0.12, r * 0.18, r * 0.12]), 0xffffff, 'cones', true);
    b.bulb(centre.clone().add(new THREE.Vector3(Math.cos(a + 0.12) * (r + 0.04), Math.sin(a + 0.12) * (r + 0.04), 0.14)), 0.012);
  }
  const top = bow(b, r * 1.1); top.position.set(p[0], p[1] + r * 0.95, p[2] + 0.16); root.add(top);
}

/** Brass fire tools on a stand, right of the hearth. */
function buildTools(b: Build, root: THREE.Group): void {
  const m = mats(b), x = CHIMNEY.open.halfW + 0.28, z = CHIMNEY.front + 0.22, y0 = CHIMNEY.hearth.h;
  const rod = b.geo('toolRod', () => new THREE.CylinderGeometry(0.008, 0.008, 1, 5));
  root.add(b.mesh(b.geo('toolBase', () => new THREE.CylinderGeometry(0.07, 0.09, 0.03, 10)), m.brass, [x, y0 + 0.015, z]));
  root.add(b.mesh(rod, m.brass, [x, y0 + 0.3, z], [0, 0, 0], [1.5, 0.6, 1.5]));
  root.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.brass, [x, y0 + 0.62, z], [0, 0, 0], 0.022));
  for (const [dx, dz, kind] of [[-0.05, 0, 0], [0.05, 0.01, 1], [0, 0.05, 2]] as const) {
    root.add(b.mesh(rod, m.brass, [x + dx, y0 + 0.3, z + dz], [dz * 2, 0, -dx * 1.2], [1, 0.52, 1]));
    if (kind === 1) root.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), m.brass, [x + dx + 0.004, y0 + 0.06, z + dz], [0, 0, 0], [0.06, 0.08, 0.01]));
    if (kind === 2) for (let i = 0; i < 5; i++) root.add(b.mesh(rod, m.black, [x + dx - 0.02 + i * 0.01, y0 + 0.06, z + dz], [0, 0, 0], [0.8, 0.09, 0.8]));
  }
}

/** Stepped fire glow: hot yellow at the base fading through orange to dark red (pixel bands). */
function fireGlowTexture(): THREE.Texture {
  return pixTexture(16, 12, (p) => {
    const bands = ['#2a0804', '#5a1206', '#8a2a08', '#c84a0c', '#f07a1a', '#ffb040', '#ffd870'];
    for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x - 7.5) / 8, (11 - y) / 11); const k = Math.max(0, Math.min(6, Math.floor((1 - d) * 7 + ((x + y) % 2) * 0.4))); p.px(x, y, bands[k]); }
  }, { seed: 171 });
}
