// Christmas room experiment 01: everything above head height and the doorway dressing: garland framing the
// entrance door on both faces with bows, bells and a porch-beam swag; garland swags along the trusses and wall
// plates; hanging gold stars and lace snowflakes (kept above 1.95 m over the walk); the bunting in front of the
// chimney; and the brass-and-glass lantern hanging over the coffee table.
import * as THREE from 'three';
import { Build, group, seeded } from './core';
import { BUNTING, DOOR, LANTERN, PORCH, ROOM, TRUSS_Z } from './layout';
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
  // the hanging lantern (refinement pass 2: smaller, clear glass, brass frame) on a chain from a ceiling canopy
  const lan = hangingLantern(b, LANTERN_H); lan.position.set(LANTERN.x, LANTERN.y - LANTERN_H, LANTERN.z); root.add(lan);
  const brass = mats(b).brass;
  const link = b.geo('link', () => new THREE.TorusGeometry(0.022, 0.0055, 4, 8));
  const chainTop = ROOM.ridgeY - 0.25;
  for (let yy = LANTERN.y + 0.06, i = 0; yy < chainTop; yy += 0.04, i++) root.add(b.mesh(link, brass, [LANTERN.x, yy, LANTERN.z], [0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2]));
  root.add(b.mesh(b.geo('canopy', () => new THREE.CylinderGeometry(0.05, 0.065, 0.04, 12)), b.std('agedBrass', { color: 0x4a3012, rough: 0.6, metal: 0.55 }), [LANTERN.x, chainTop + 0.02, LANTERN.z]));
  root.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), brass, [LANTERN.x, chainTop - 0.01, LANTERN.z], [0, 0, 0], 0.018));
  return { root, lantern: lan, swingers };
}

/** Doorway (pass 3; pass 4: the door closes, its own wreath and ribbon are in shell.ts): garland with warm
 *  fairy lights framing the door on both faces of the entrance wall, fixed to the frame; outside, a big bow,
 *  gold bells on the right jamb and a lit swag along the porch beam; inside, a smaller bow over the door. */
function dressDoorway(b: Build, root: THREE.Group): void {
  const xr = DOOR.x + DOOR.halfW + 0.08, top = DOOR.h + 0.18;
  for (const [zf, seed, side] of [[0.2, 220, 1], [-0.22, 224, -1]] as const) {
    // inside, the hinge-side run stands further out so the opening leaf (pass 4) passes clear of it
    const xl = DOOR.x - DOOR.halfW - (side > 0 ? 0.08 : 0.26);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) pts.push(V(xl + Math.sin(i * 1.7) * 0.03, 0.15 + (i / 6) * (top - 0.15), zf));
    for (let i = 1; i <= 6; i++) pts.push(V(xl + (i / 7) * (xr - xl), top + 0.04 - Math.sin((i / 7) * Math.PI) * 0.06, zf));
    for (let i = 6; i >= 0; i--) pts.push(V(xr - Math.sin(i * 1.3) * 0.03, 0.15 + (i / 6) * (top - 0.15), zf));
    garland(b, new THREE.CatmullRomCurve3(pts), { density: side > 0 ? 48 : 36, len: 0.16, thick: 0.09, bulbs: 0.09, berries: 4, baubles: 1.5, seed, away: V(0, 0, side) });
    const bw = bow(b, side > 0 ? 0.4 : 0.28); bw.position.set(DOOR.x, top + 0.08, zf + side * 0.1); if (side < 0) bw.rotation.y = Math.PI; root.add(bw);
  }
  // porch beam swag with lights
  const beam: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; beam.push(V(PORCH.x0 + t * (PORCH.x1 - PORCH.x0), PORCH.roofY - 0.12 - Math.sin(t * Math.PI * 3) ** 2 * 0.12, PORCH.z1 - 0.05)); }
  garland(b, new THREE.CatmullRomCurve3(beam), { density: 40, bulbs: 0.08, berries: 3, seed: 232, away: V(0, -0.2, 1).normalize() });
  // gold bells with a bow on the right jamb, outside
  const bells = group('bells', [xr + 0.04, 1.25, 0.26]);
  for (const [bx, by, h] of [[-0.06, 0, 0.15], [0.05, -0.04, 0.18]] as const) { const bl = bell(b, h); bl.position.set(bx, by - h, 0); bl.rotation.z = bx * 2; bells.add(bl); }
  const bb = bow(b, 0.18); bb.position.set(0, 0.04, 0.03); bells.add(bb);
  root.add(bells);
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
  for (const [x, drawnDrop, ti, kind, size] of items) {
    // nothing hangs below 1.95 m (the walk passes under the trusses at eye height 1.52 m)
    const drop = Math.max(0.08, Math.min(drawnDrop, ROOM.wallH - 0.08 - 1.95 - 2 * size));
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

/** Hanging lantern height (m); the fixture spans LANTERN.y - LANTERN_H .. LANTERN.y. */
export const LANTERN_H = 0.5;

/** The hanging lantern, refinement pass 2: a hexagonal brass frame (posts, rings, arched pane heads, a crown
 *  with a gallery of balls and a finial, three scroll arms up to the chain ring, a drop finial below), clear
 *  glass, and three candles inside. The glass is unlit (MeshBasicMaterial), so the room lights cannot burn it
 *  white. Its light is the candles inside and the downward spot under it (scene.ts). */
function hangingLantern(b: Build, h: number): THREE.Group {
  const g = group('hangingLantern'), m = mats(b), brass = m.brass;
  const aged = b.std('agedBrass', { color: 0x4a3012, rough: 0.6, metal: 0.55 }); // base and crown: dark inside, seen from below
  const hex = b.geo('cyl6', () => new THREE.CylinderGeometry(1, 1, 1, 6)), box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), ball = b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7));
  const glass = b.reg.material(new THREE.MeshBasicMaterial({ color: 0x6a4420, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
  const r = h * 0.3, y0 = h * 0.18, body = h * 0.5, top = y0 + body;
  // drop finial and base
  g.add(b.mesh(b.geo('dropFinial', () => new THREE.ConeGeometry(1, 1, 6).rotateX(Math.PI)), brass, [0, y0 * 0.45, 0], [0, 0, 0], [r * 0.55, y0 * 0.9, r * 0.55]));
  g.add(b.mesh(ball, brass, [0, 0.01, 0], [0, 0, 0], h * 0.025));
  g.add(b.mesh(hex, aged, [0, y0, 0], [0, 0, 0], [r * 1.18, h * 0.035, r * 1.18]));
  // glass prism (unlit, faint)
  const gl = new THREE.Mesh(hex, glass); gl.position.y = y0 + body / 2; gl.scale.set(r, body, r); gl.renderOrder = 4; gl.name = 'lanternGlass';
  g.add(gl);
  // glints: thin pale streaks on three panes so the clear glass reads as glass
  const glint = b.reg.material(new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: 0.4, depthWrite: false }));
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const rr = r * Math.cos(Math.PI / 6) + 0.002, gm = new THREE.Mesh(box, glint);
    gm.position.set(Math.cos(a) * rr + Math.sin(a) * r * 0.2, y0 + body * 0.62, Math.sin(a) * rr - Math.cos(a) * r * 0.2); gm.rotation.y = -a + Math.PI / 2; gm.scale.set(0.006, body * 0.42, 0.002); gm.renderOrder = 5;
    g.add(gm);
  }
  // frame: six posts, a middle ring, a top ring, arched heads between the posts
  // CylinderGeometry(6) puts the prism's corners at 30 + 60k degrees (from +x towards +z) and its face centres
  // at 60k degrees: posts on the corners, arched heads and glints on the faces
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    g.add(b.mesh(box, brass, [Math.cos(a) * r, y0 + body / 2, Math.sin(a) * r], [0, -a, 0], [h * 0.03, body, h * 0.03]));
    const am = a - Math.PI / 6, rr = r * Math.cos(Math.PI / 6);
    g.add(b.mesh(b.geo('paneArch', () => new THREE.TorusGeometry(1, 0.12, 4, 10, Math.PI)), brass, [Math.cos(am) * rr, top - h * 0.07, Math.sin(am) * rr], [0, -am + Math.PI / 2, 0], r * 0.42));
  }
  // hollow hexagonal rings (a solid disc here read as an orange plate across the lantern, lit from below)
  const hexRing = b.geo('hexRing', () => new THREE.TorusGeometry(1, 0.06, 3, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 2));
  for (const [yy, k] of [[y0 + body * 0.32, 1.0], [top, 1.06]] as const) g.add(b.mesh(hexRing, brass, [0, yy, 0], [0, 0, 0], [r * k, r * k * 0.8, r * k]));
  // crown, gallery, finial and the ring for the chain
  g.add(b.mesh(b.geo('crown', () => new THREE.ConeGeometry(1, 1, 6)), aged, [0, top + h * 0.09, 0], [0, 0, 0], [r * 1.1, h * 0.18, r * 1.1]));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(b.mesh(ball, m.gold, [Math.cos(a) * r * 1.12, top + h * 0.02, Math.sin(a) * r * 1.12], [0, 0, 0], h * 0.022)); }
  g.add(b.mesh(ball, brass, [0, top + h * 0.2, 0], [0, 0, 0], h * 0.04));
  const ringY = h * 1.12;
  g.add(b.mesh(b.geo('ring', () => new THREE.TorusGeometry(1, 0.22, 5, 12)), brass, [0, ringY, 0], [0, 0, 0], h * 0.05));
  // three scroll arms from the crown's edge up to the ring
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const pts = [[r * 0.95, top + h * 0.03], [r * 1.05, top + h * 0.14], [r * 0.6, top + h * 0.26], [r * 0.15, ringY - h * 0.03]].map(([q, y]) => new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q));
    g.add(b.mesh(b.reg.geometry(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, h * 0.008, 4)), brass, [0, 0, 0]));
  }
  // three candles inside (flames: flicker and halos)
  for (const [x, z, hh] of [[0, 0.03, 0.2], [-0.045, -0.025, 0.15], [0.045, -0.02, 0.12]] as const) { const c = candle(b, hh * h * 1.4, h * 0.03); c.position.set(x * h * 2, y0 + 0.015, z * h * 2); g.add(c); }
  return g;
}
