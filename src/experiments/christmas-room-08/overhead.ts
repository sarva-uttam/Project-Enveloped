// Christmas room 08 (adapted from experiment 01's overhead.ts): everything above head height under the barrel
// vault, and the doorway dressing. Garlands with lights, berries and cones follow the curved ribs (references
// 1, 3, 4, 5) and run along both wall plates and the end walls; big red bows at the rib ends; gold stars, white
// snowflakes and small red bows hang on threads from the ribs (reference 5); the brass lantern hangs on its
// chain from the crown beam. The doorway: a garland with fairy lights fixed to the frame on both faces, with
// three red bows outside (reference 7) and one inside (reference 4).
// Kept from experiment 01 unchanged: the hanging-lantern model and the swaying hangings' mechanism.
import * as THREE from 'three';
import { Build, group, seeded } from '../christmas-room-01/core';
import { DOOR, LANTERN, RIBS_Z, ROOM, VAULT, vaultY } from './layout';
import { bow, candle, garland, mats, starGeo } from '../christmas-room-01/decor';
import { flakeTex } from '../christmas-room-01/textures';

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

export interface Overhead { root: THREE.Group; lantern: THREE.Object3D; swingers: THREE.Object3D[] }

/** A point under the rib at x (the rib's lower face), with a little sag between the lights. */
const underRib = (x: number, z: number, drop = 0.2): THREE.Vector3 => V(x, vaultY(x) - drop, z);

export function buildOverhead(b: Build): Overhead {
  const root = group('overhead');
  dressDoorway(b, root);
  const swingers = hangings(b, root);
  const W = ROOM.halfW, H = ROOM.wallH;
  // garlands along the ribs (every rib but the one over the doorway, which the door garland already frames)
  RIBS_Z.forEach((z, k) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) { const x = -W + 0.12 + i * ((2 * W - 0.24) / 14); pts.push(underRib(x, z + 0.12, 0.2 + (i % 2 ? 0.05 : 0))); }
    garland(b, new THREE.CatmullRomCurve3(pts), { density: 28, len: 0.15, thick: 0.08, bulbs: 0.11, berries: 3, cones: 1, seed: 300 + k, away: V(0, -0.4, 1).normalize() });
    for (const s of [-1, 1]) { const bw = bow(b, 0.34); bw.position.set(s * (W - 0.2), H + 0.02, z + 0.2); root.add(bw); }
  });
  { const bw = bow(b, 0.42); bw.position.set(0, ROOM.ridgeY - 0.3, RIBS_Z[2] + 0.18); root.add(bw); }
  // swags along both wall plates and across the end walls just under the vault
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) { const z = -0.25 - i * ((-ROOM.backZ - 0.5) / 14); pts.push(V(s * (W - 0.18), H - 0.14 - (i % 2 ? 0.16 : 0), z)); }
    garland(b, new THREE.CatmullRomCurve3(pts), { density: 26, bulbs: 0.11, cones: 1, seed: 310 + s, away: V(-s, -0.2, 0).normalize() });
  }
  for (const [z, dir] of [[ROOM.backZ + 0.12, 1], [-0.12, -1]] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) { const x = -W + 0.2 + i * ((2 * W - 0.4) / 16); pts.push(V(x, Math.min(vaultY(x) - 0.2, H + (vaultY(x) - H) * 0.7) - (i % 2 ? 0.08 : 0), z)); }
    garland(b, new THREE.CatmullRomCurve3(pts), { density: 26, bulbs: 0.11, cones: 1, seed: 320 + dir, away: V(0, -0.2, dir).normalize() });
  }
  // the lantern on its chain from the crown beam
  const lan = hangingLantern(b, LANTERN_H); lan.position.set(LANTERN.x, LANTERN.y - LANTERN_H, LANTERN.z); root.add(lan);
  const brass = mats(b).brass, link = b.geo('link', () => new THREE.TorusGeometry(0.022, 0.0055, 4, 8));
  const chainTop = ROOM.ridgeY - 0.25;
  for (let yy = LANTERN.y + 0.06, i = 0; yy < chainTop; yy += 0.04, i++) root.add(b.mesh(link, brass, [LANTERN.x, yy, LANTERN.z], [0, i % 2 ? Math.PI / 2 : 0, Math.PI / 2]));
  root.add(b.mesh(b.geo('canopy', () => new THREE.CylinderGeometry(0.06, 0.075, 0.05, 12)), b.std('agedBrass', { color: 0x4a3012, rough: 0.6, metal: 0.55 }), [LANTERN.x, chainTop + 0.02, LANTERN.z]));
  void VAULT;
  return { root, lantern: lan, swingers };
}

/** The doorway: garland with fairy lights on both faces of the frame (fixed to it), three red bows outside
 *  (top centre and the two top corners, reference 7) and one over the door inside (reference 4). */
function dressDoorway(b: Build, root: THREE.Group): void {
  const xr = DOOR.x + DOOR.halfW + 0.1, top = DOOR.h + 0.2;
  for (const [zf, seed, side] of [[0.3, 220, 1], [-0.22, 224, -1]] as const) {
    // inside, the hinge-side run stands further out so the open leaf passes clear of it
    const xl = DOOR.x - DOOR.halfW - (side > 0 ? 0.1 : 0.26);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) pts.push(V(xl + Math.sin(i * 1.7) * 0.03, 0.12 + (i / 6) * (top - 0.12), zf));
    for (let i = 1; i <= 6; i++) pts.push(V(xl + (i / 7) * (xr - xl), top + 0.04 - Math.sin((i / 7) * Math.PI) * 0.05, zf));
    for (let i = 6; i >= 0; i--) pts.push(V(xr - Math.sin(i * 1.3) * 0.03, 0.12 + (i / 6) * (top - 0.12), zf));
    garland(b, new THREE.CatmullRomCurve3(pts), { density: side > 0 ? 52 : 40, len: 0.17, thick: 0.1, bulbs: 0.08, berries: 5, baubles: 0.6, cones: 1, seed, away: V(0, 0, side) });
    const bows: [number, number, number][] = side > 0 ? [[DOOR.x, top + 0.1, 0.42], [xl + 0.06, top - 0.05, 0.3], [xr - 0.06, top - 0.05, 0.3]] : [[DOOR.x, top + 0.08, 0.3]];
    for (const [x, y, size] of bows) { const bw = bow(b, size); bw.position.set(x, y, zf + side * 0.1); if (side < 0) bw.rotation.y = Math.PI; root.add(bw); }
  }
}

/** Gold stars, white snowflakes and small red bows hanging on threads from the ribs (gently swaying). */
function hangings(b: Build, root: THREE.Group): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], rnd = seeded(241);
  const gold = b.std('starHang', { color: 0xf0c050, rough: 0.35, metal: 0.55, emissive: 0x6a4010, emissiveIntensity: 0.6 });
  const flake = b.std('flakeHang', { map: flakeTex(b), alphaTest: 0.5, side: THREE.DoubleSide, rough: 0.7, emissive: 0x202838, emissiveIntensity: 0.6 });
  const thread = b.geo('thread', () => new THREE.CylinderGeometry(0.003, 0.003, 1, 3).translate(0, -0.5, 0));
  const plane = b.geo('plane', () => new THREE.PlaneGeometry(1, 1));
  const items: [number, number, number, 'star' | 'flake' | 'bow', number][] = [
    // x, drop length, rib index, kind, size (reference 5: stars outside, snowflakes inside, bows on the second row)
    [-1.5, 0.5, 1, 'star', 0.17], [-0.65, 0.55, 1, 'flake', 0.17], [0.65, 0.55, 1, 'flake', 0.17], [1.5, 0.5, 1, 'star', 0.17],
    [-1.45, 0.55, 2, 'bow', 0.16], [1.45, 0.55, 2, 'bow', 0.16],
    [-1.5, 0.5, 3, 'star', 0.16], [-0.65, 0.6, 3, 'flake', 0.16], [0.65, 0.6, 3, 'flake', 0.16], [1.5, 0.5, 3, 'star', 0.16],
    [-1.05, 0.4, 4, 'flake', 0.15], [1.05, 0.4, 4, 'star', 0.15],
  ];
  for (const [x, drawnDrop, ti, kind, size] of items) {
    // hung from the rib's underside; nothing hangs below 2.05 m (eye height 1.6 m)
    const y0 = vaultY(x) - 0.17, drop = Math.max(0.08, Math.min(drawnDrop, y0 - 2.05 - 2 * size));
    const z = RIBS_Z[ti] + 0.15 + (rnd() - 0.5) * 0.2;
    const pivot = group('hang', [x, y0, z]);
    pivot.add(b.mesh(thread, mats(b).cream, [0, 0, 0], [0, 0, 0], [1, drop, 1]));
    let item: THREE.Object3D;
    if (kind === 'bow') { item = bow(b, size * 2); item.position.set(0, -drop - size, 0); }
    else item = kind === 'star' ? b.mesh(starGeo(b, 8, 0.4), gold, [0, -drop - size, 0], [0, rnd(), 0], [size, size, size]) : b.mesh(plane, flake, [0, -drop - size, 0], [0, rnd() * 3, 0], [size * 2, size * 2, 1]);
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
export function hangingLantern(b: Build, h: number): THREE.Group {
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
