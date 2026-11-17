// Christmas room experiment 01: everything above head height and the doorway dressing. The heavy garland
// framing the doorway (up both posts and swagged across the top with a large red bow), gold bells low on the
// right post, garland swags along the trusses and wall plates, hanging gold stars and lace snowflakes, the
// bunting in front of the chimney, and the big brass lantern hanging from the ridge.
import * as THREE from 'three';
import { Build, group, seeded } from './core';
import { BUNTING, DOOR, LANTERN, ROOM, TRUSS_Z } from './layout';
import { bell, bow, candle, garland, mats, starGeo } from './decor';
import { flakeTex, pennantTex } from './textures';

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

export interface Overhead { root: THREE.Group; lantern: THREE.Object3D; swingers: THREE.Object3D[] }

export function buildOverhead(b: Build): Overhead {
  const root = group('overhead');
  dressDoorway(b, root);
  const swingers = hangings(b, root);
  // garland swags along the trusses (lights, berries, baubles)
  TRUSS_Z.forEach((z, k) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) { const x = -ROOM.halfW + 0.15 + i * ((2 * ROOM.halfW - 0.3) / 8); pts.push(V(x, ROOM.wallH - 0.1 - (i % 2 ? 0.16 : 0), z + 0.14)); }
    garland(b, new THREE.CatmullRomCurve3(pts), { density: 30, len: 0.15, thick: 0.07, bulbs: 0.1, seed: 200 + k, away: V(0, -0.3, 1).normalize() });
    for (const x of [-1.8, 0, 1.8]) { const bw = bow(b, 0.22); bw.position.set(x, ROOM.wallH - 0.02, z + 0.24); root.add(bw); }
  });
  // swags along both wall plates (front to back)
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) { const z = -0.3 - i * ((-ROOM.backZ - 0.6) / 12); pts.push(V(s * (ROOM.halfW - 0.2), ROOM.wallH - 0.12 - (i % 2 ? 0.14 : 0), z)); }
    garland(b, new THREE.CatmullRomCurve3(pts), { density: 26, bulbs: 0.11, seed: 210 + s, away: V(-s, -0.2, 0).normalize() });
  }
  // bunting in front of the chimney
  const { z, y, halfW, sag } = BUNTING, n = 11;
  const curve = new THREE.QuadraticBezierCurve3(V(-halfW, y, z), V(0, y - sag * 2, z), V(halfW, y, z));
  root.add(b.mesh(b.reg.geometry(new THREE.TubeGeometry(curve, 20, 0.006, 4)), mats(b).cream, [0, 0, 0]));
  const plane = b.geo('plane', () => new THREE.PlaneGeometry(1, 1));
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt((i + 0.5) / n);
    const red = i % 2 === 1;
    const f = b.mesh(plane, b.std(`pennant-${red}`, { map: pennantTex(b, red), alphaTest: 0.5, side: THREE.DoubleSide, rough: 0.8, kind: 'cloth' }), [p.x, p.y - 0.11, p.z], [0, 0, 0], [0.18, 0.22, 1]);
    root.add(f);
  }
  // the hanging lantern on a chain from the ridge
  const lan = hangingLantern(b, 0.62); lan.position.set(LANTERN.x, LANTERN.y - 0.62, LANTERN.z); root.add(lan);
  const link = b.geo('link', () => new THREE.TorusGeometry(0.025, 0.006, 4, 8));
  for (let yy = LANTERN.y + 0.02, i = 0; yy < ROOM.ridgeY - 0.2; yy += 0.045, i++) root.add(b.mesh(link, mats(b).brass, [LANTERN.x, yy, LANTERN.z], [0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2]));
  // candles inside the lantern glass are its own flame; a bow on top
  const top = bow(b, 0.24); top.position.set(LANTERN.x, LANTERN.y + 0.06, LANTERN.z + 0.08); root.add(top);
  return { root, lantern: lan, swingers };
}

/** Doorway: garland spiralling up both posts and a heavy swag across the top, big bow, bells. */
function dressDoorway(b: Build, root: THREE.Group): void {
  const x = DOOR.halfW + DOOR.postW / 2, zf = 0.2, top = DOOR.h + DOOR.lintelH;
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * Math.PI * 7; pts.push(V(s * x + Math.cos(a) * 0.13, 0.05 + t * (top + 0.1), zf * 0.6 + Math.sin(a) * 0.08)); }
    garland(b, new THREE.CatmullRomCurve3(pts), { density: 42, len: 0.17, thick: 0.09, bulbs: 0.09, berries: 4, baubles: 1.5, seed: 220 + s });
    for (const yy of [0.9, 1.75]) { const bw = bow(b, 0.22); bw.position.set(s * (x - 0.02), yy, zf + 0.06); root.add(bw); }
  }
  // the top: a heavy swag along the lintel face (the band across the top of the portrait), bows
  const swag: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, xx = -x - 0.4 + t * (2 * x + 0.8); swag.push(V(xx, top - 0.12 - Math.sin(t * Math.PI * 4) ** 2 * 0.1, zf + 0.06)); }
  garland(b, new THREE.CatmullRomCurve3(swag), { density: 70, len: 0.2, thick: 0.13, bulbs: 0.06, berries: 6, cones: 2, baubles: 3, seed: 230, away: V(0, 0, 1) });
  const big = bow(b, 0.46); big.position.set(0, top - 0.08, zf + 0.22); root.add(big);
  for (const s of [-1, 1]) { const bw = bow(b, 0.32); bw.position.set(s * x, top - 0.14, zf + 0.18); root.add(bw); }
  // gold bells with a bow, low on the right post
  const bells = group('bells', [x + 0.05, 0.72, zf + 0.12]);
  for (const [bx, by, h] of [[-0.08, 0, 0.17], [0.06, -0.04, 0.2]] as const) { const bl = bell(b, h); bl.position.set(bx, by - h, 0); bl.rotation.z = bx * 2; bells.add(bl); }
  const bb = bow(b, 0.2); bb.position.set(0, 0.04, 0.03); bells.add(bb);
  root.add(bells);
  const bells2 = group('bellsL', [-x - 0.04, 1.32, zf + 0.12]);
  const bl = bell(b, 0.13); bl.position.y = -0.13; bells2.add(bl);
  root.add(bells2);
}

/** Gold stars and lace snowflakes hanging on threads from the trusses (gently swaying). */
function hangings(b: Build, root: THREE.Group): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], rnd = seeded(241);
  const gold = b.std('starHang', { color: 0xf0c050, rough: 0.35, metal: 0.55, emissive: 0x6a4010, emissiveIntensity: 0.6 });
  const flake = b.std('flakeHang', { map: flakeTex(b), alphaTest: 0.5, side: THREE.DoubleSide, rough: 0.7, emissive: 0x202838, emissiveIntensity: 0.6 });
  const thread = b.geo('thread', () => new THREE.CylinderGeometry(0.003, 0.003, 1, 3).translate(0, -0.5, 0));
  const plane = b.geo('plane', () => new THREE.PlaneGeometry(1, 1));
  const items: [number, number, number, 'star' | 'flake', number][] = [
    // x, drop length, truss index, kind, size
    [-1.45, 0.42, 0, 'star', 0.17], [-0.6, 0.62, 0, 'flake', 0.2], [0.7, 0.5, 0, 'star', 0.15], [1.5, 0.35, 0, 'flake', 0.18],
    [-1.1, 0.5, 1, 'flake', 0.2], [-0.35, 0.3, 1, 'star', 0.13], [0.85, 0.5, 1, 'flake', 0.18], [1.55, 0.45, 1, 'star', 0.17],
    [-1.3, 0.45, 2, 'star', 0.15], [-0.4, 0.62, 2, 'flake', 0.16], [0.55, 0.4, 2, 'flake', 0.16], [1.3, 0.55, 2, 'star', 0.15],
  ];
  for (const [x, drop, ti, kind, size] of items) {
    const z = TRUSS_Z[ti] + 0.05 + (rnd() - 0.5) * 0.3;
    const pivot = group('hang', [x, ROOM.wallH - 0.08, z]);
    pivot.add(b.mesh(thread, mats(b).cream, [0, 0, 0], [0, 0, 0], [1, drop, 1]));
    const item = kind === 'star' ? b.mesh(starGeo(b, 8, 0.4), gold, [0, -drop - size, 0], [0, rnd(), 0], [size, size, size]) : b.mesh(plane, flake, [0, -drop - size, 0], [0, rnd() * 3, 0], [size * 2, size * 2, 1]);
    if (kind === 'flake') item.castShadow = false;
    pivot.add(item);
    pivot.userData.phase = rnd() * 6.28;
    root.add(pivot); out.push(pivot);
  }
  return out;
}

/** The big hanging lantern: hexagonal brass frame, amber glass, three candles inside, crown and finial. */
function hangingLantern(b: Build, h: number): THREE.Group {
  const g = group('hangingLantern'), m = mats(b);
  const hex = b.geo('cyl6', () => new THREE.CylinderGeometry(1, 1, 1, 6)), box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const glass = b.std('lanternGlass', { color: 0xb87030, emissive: 0xff8a20, emissiveIntensity: 0.25, rough: 0.2, transparent: true, opacity: 0.3, side: THREE.DoubleSide });
  const r = h * 0.34, y0 = h * 0.14, body = h * 0.56;
  g.add(b.mesh(b.geo('lanternBowl', () => new THREE.ConeGeometry(1, 1, 6).rotateX(Math.PI)), m.brass, [0, y0 * 0.5, 0], [0, 0, 0], [r * 1.05, y0, r * 1.05]));
  g.add(b.mesh(hex, m.brass, [0, y0, 0], [0, 0, 0], [r * 1.12, h * 0.03, r * 1.12]));
  const gl = b.mesh(hex, glass, [0, y0 + body / 2, 0], [0, 0, 0], [r, body, r]); gl.castShadow = false; gl.renderOrder = 4; g.add(gl);
  for (const yy of [y0 + body * 0.5, y0 + body]) g.add(b.mesh(hex, m.brass, [0, yy, 0], [0, 0, 0], [r * 1.06, h * 0.025, r * 1.06]));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(b.mesh(box, m.brass, [Math.cos(a) * r, y0 + body / 2, Math.sin(a) * r], [0, -a, 0], [h * 0.035, body, h * 0.035])); }
  for (const [x, z, hh] of [[0, 0.02, 0.2], [-0.06, -0.04, 0.15], [0.06, -0.03, 0.12]] as const) { const c = candle(b, hh * h * 1.6, h * 0.035); c.position.set(x * h * 1.6, y0 + 0.01, z * h * 1.6); g.add(c); }
  g.add(b.mesh(b.geo('crown', () => new THREE.ConeGeometry(1, 1, 6)), m.brass, [0, y0 + body + h * 0.1, 0], [0, 0, 0], [r * 1.25, h * 0.2, r * 1.25]));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.gold, [Math.cos(a) * r * 1.15, y0 + body + h * 0.02, Math.sin(a) * r * 1.15], [0, 0, 0], h * 0.025)); }
  g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.brass, [0, y0 + body + h * 0.23, 0], [0, 0, 0], h * 0.045));
  g.add(b.mesh(b.geo('ring', () => new THREE.TorusGeometry(1, 0.22, 5, 12)), m.brass, [0, h * 1.0, 0], [0, 0, 0], h * 0.06));
  return g;
}
