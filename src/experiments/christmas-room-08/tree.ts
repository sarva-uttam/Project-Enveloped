// Christmas room 08 (copied from experiment 01, positions from this demo's layout). Experiment 01's description: Christmas room experiment 01: the tree corner. A dense evergreen cone of instanced fronds over a dark core,
// red and gold baubles, fairy lights, two red ribbons spiralling down, bows, gingerbread men, candy canes,
// lace snowflakes, a gold star; presents under it, a toy train circling the front, a teddy in a Santa hat, and
// the cream rocking horse nearer the doorway.
import * as THREE from 'three';
import { frondGeometry } from '../../christmas/greenery';
import { Build, group, seeded, trs } from '../christmas-room-01/core';
import { HORSE, TRAIN, TREE } from './layout';
import { bauble, bow, mats, starGeo, teddy } from '../christmas-room-01/decor';
import { candyTex, flakeTex, gingerManTex, ribbonTex, velvetTex, wrapTex, type Wrap } from '../christmas-room-01/textures';

const FOLIAGE_Y0 = 0.28, FOLIAGE_Y1 = 2.25;

/** Radius of the foliage cone at height y. */
const coneR = (y: number): number => TREE.r * Math.max(0, 1 - (y - FOLIAGE_Y0) / (FOLIAGE_Y1 - FOLIAGE_Y0)) ** 0.92 + 0.04;

export function buildTreeCorner(b: Build): THREE.Group {
  const root = group('treeCorner');
  root.add(buildTree(b));
  buildPresents(b, root);
  root.add(buildTrain(b));
  const bear = teddy(b, 0.42); bear.position.set(TRAIN.x + 0.05, 0, TRAIN.z + 0.02); bear.rotation.y = 0.35; root.add(bear);
  root.add(buildRockingHorse(b));
  return root;
}

function buildTree(b: Build): THREE.Group {
  const g = group('tree', [TREE.x, 0, TREE.z]);
  const m = mats(b), rnd = seeded(101);
  const centre = new THREE.Vector3(TREE.x, 0, TREE.z);
  // core, trunk, velvet skirt
  g.add(b.mesh(b.geo('treeCore', () => new THREE.ConeGeometry(1, 1, 12)), b.std('treeCore', { color: 0x0e3418, rough: 1, kind: 'foliage' }), [0, (FOLIAGE_Y0 + FOLIAGE_Y1) / 2, 0], [0, 0, 0], [TREE.r * 0.82, FOLIAGE_Y1 - FOLIAGE_Y0, TREE.r * 0.82]));
  g.add(b.mesh(b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12)), m.darkWood, [0, 0.16, 0], [0, 0, 0], [0.07, 0.32, 0.07]));
  g.add(b.mesh(b.geo('skirt', () => new THREE.CylinderGeometry(1, 1.05, 0.04, 20)), b.std('skirt', { map: velvetTex(b), rough: 0.7, kind: 'cloth' }), [0, 0.02, 0], [0, 0, 0], [0.78, 1, 0.78]));
  g.add(b.mesh(b.geo('skirtTrim', () => new THREE.TorusGeometry(1, 0.03, 4, 24)), m.gold, [0, 0.04, 0], [Math.PI / 2, 0, 0], 0.8));
  // fronds over the cone surface, pointing out and down
  const frond = b.geo('frond', () => frondGeometry(0.2, 0.55));
  const greens = [0x2e7a3a, 0x24683a, 0x3c8c44, 0x1c5a30, 0x4a9a48];
  const N = 1100;
  for (let i = 0; i < N; i++) {
    // denser towards the wide bottom (density proportional to the cone's circumference)
    const yy = FOLIAGE_Y0 + (FOLIAGE_Y1 - FOLIAGE_Y0) * (1 - Math.sqrt(1 - rnd()));
    const a = rnd() * Math.PI * 2, r = coneR(yy) * (0.55 + rnd() * 0.35);
    const base = new THREE.Vector3(Math.cos(a) * r, yy, Math.sin(a) * r);
    const out = new THREE.Vector3(Math.cos(a), -0.25 - rnd() * 0.3, Math.sin(a)).add(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)).multiplyScalar((rnd() - 0.5) * 0.9)).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), out);
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(out, rnd() * Math.PI));
    const s = 0.2 + 0.14 * (coneR(yy) / TREE.r) + rnd() * 0.06;
    b.instance('fronds', frond, m.needles, new THREE.Matrix4().compose(base.add(centre), q, new THREE.Vector3(s, s, s)), greens[Math.floor(rnd() * greens.length)]);
  }
  // surface points for ornaments (slightly outside the foliage)
  const surface = (y: number, a: number, out = 1.02): THREE.Vector3 => new THREE.Vector3(Math.cos(a) * coneR(y) * out, y, Math.sin(a) * coneR(y) * out).add(centre);
  for (let i = 0; i < 110; i++) { const y = FOLIAGE_Y0 + 0.08 + rnd() * (FOLIAGE_Y1 - FOLIAGE_Y0 - 0.2); bauble(b, surface(y, rnd() * Math.PI * 2, 0.98), 0.03 + rnd() * 0.028, [0xc81828, 0xe8b040, 0xc81828, 0xf0d070, 0x9a1020][i % 5]); }
  for (let i = 0; i < 190; i++) { const y = FOLIAGE_Y0 + rnd() * (FOLIAGE_Y1 - FOLIAGE_Y0); b.bulb(surface(y, rnd() * Math.PI * 2, 1.04), 0.015); }
  // two ribbons spiralling down (strip meshes, slightly outside the foliage)
  const ribbonM = b.std('ribbon', { map: ribbonTex(b), color: 0xffffff, rough: 0.6, side: THREE.DoubleSide });
  for (const phase of [0, Math.PI]) g.add(b.mesh(b.reg.geometry(spiralRibbon(phase, 0.085)), ribbonM, [0, 0, 0]));
  // bows, gingerbread men, snowflakes, candy canes
  const facing = (p: THREE.Vector3): number => Math.atan2(p.x - centre.x, p.z - centre.z);
  for (let i = 0; i < 9; i++) { const y = 0.55 + (i / 9) * 1.5, a = (i * 2.4) % (Math.PI * 2); const p = surface(y, a, 1.06); const bw = bow(b, 0.14 + (1 - y / 2.3) * 0.08); bw.position.copy(p).sub(centre); bw.rotation.y = facing(p); g.add(bw); }
  const card = (tex: THREE.Texture, key: string): THREE.MeshStandardMaterial => b.std(key, { map: tex, alphaTest: 0.5, side: THREE.DoubleSide, rough: 0.8 });
  const gm = card(gingerManTex(b), 'gingerCard'), fm = card(flakeTex(b), 'flakeCard'), plane = b.geo('plane', () => new THREE.PlaneGeometry(1, 1));
  for (let i = 0; i < 18; i++) {
    const y = 0.5 + rnd() * 1.6, a = rnd() * Math.PI * 2, p = surface(y, a, 1.04);
    const ginger = i % 2 === 0;
    b.instance(ginger ? 'gingerMen' : 'treeFlakes', plane, ginger ? gm : fm, trs(p, [0, facing(p), (rnd() - 0.5) * 0.4], ginger ? [0.09, 0.115, 1] : [0.11, 0.11, 1]));
  }
  const cane = b.geo('cane', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.14, 0], [0.01, 0.17, 0], [0.04, 0.18, 0], [0.06, 0.155, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 10, 0.008, 5));
  const caneM = b.std('cane', { map: candyTex(b), rough: 0.4 });
  for (let i = 0; i < 10; i++) { const y = 0.5 + rnd() * 1.5, a = rnd() * Math.PI * 2, p = surface(y, a, 1.02); b.instance('canes', cane, caneM, trs(p, [0, facing(p) + Math.PI / 2, 0], 1)); }
  // star topper with rays, a big bow below it
  const star = b.mesh(starGeo(b, 8, 0.45), b.std('starGold', { color: 0xffd060, emissive: 0xffb030, emissiveIntensity: 1.2, rough: 0.3, metal: 0.4 }), [0, FOLIAGE_Y1 + 0.16, 0], [0, 0.3, 0], [0.15, 0.15, 0.15], 'flame');
  g.add(star);
  const top = bow(b, 0.26); top.position.set(0.1, FOLIAGE_Y1 - 0.12, 0.2); top.rotation.y = 0.5; g.add(top);
  return g;
}

/** A ribbon strip spiralling down the cone (two turns), in the tree group's local coordinates. */
function spiralRibbon(phase: number, width: number): THREE.BufferGeometry {
  const seg = 80, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, y = FOLIAGE_Y1 - 0.15 - t * (FOLIAGE_Y1 - FOLIAGE_Y0 - 0.25), a = phase + t * Math.PI * 4.2, r = coneR(y) * 1.03 + 0.02;
    const sag = Math.sin(t * Math.PI * 8) * 0.03;
    for (const s of [-0.5, 0.5]) { pos.push(Math.cos(a) * r, y + s * width + sag, Math.sin(a) * r); uv.push(t * 30, s + 0.5); }
  }
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Wrapped present (w x h x d) with crossing ribbon bands and a bow. */
export function present(b: Build, w: number, h: number, d: number, paper: Wrap, ribbon: 'gold' | 'red'): THREE.Group {
  const g = group('present');
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const tex = wrapTex(b, paper);
  g.add(b.mesh(box, b.std(`paper-${paper}`, { map: tex, rough: 0.6 }), [0, h / 2, 0], [0, 0, 0], [w, h, d]));
  const rm = ribbon === 'gold' ? mats(b).gold : b.std('ribbonRed', { color: 0xc01426, rough: 0.45 });
  const t = Math.min(w, d) * 0.16;
  g.add(b.mesh(box, rm, [0, h / 2, 0], [0, 0, 0], [w + 0.004, h + 0.004, t]));
  g.add(b.mesh(box, rm, [0, h / 2, 0], [0, 0, 0], [t, h + 0.004, d + 0.004]));
  const bw = bow(b, Math.min(w, d) * 0.7, rm); bw.position.set(0, h + 0.02, 0); bw.rotation.x = -0.6; g.add(bw);
  return g;
}

function buildPresents(b: Build, root: THREE.Group): void {
  const list: [number, number, number, number, number, Wrap, 'gold' | 'red', number][] = [
    // x, z offsets from the tree, w, h, d, paper, ribbon, rotation
    [0.55, 0.42, 0.34, 0.26, 0.3, 'red', 'gold', 0.2], [0.2, 0.66, 0.28, 0.2, 0.28, 'cream', 'red', -0.3],
    [0.62, 0.0, 0.3, 0.34, 0.3, 'plaid', 'gold', 0.5], [-0.15, 0.62, 0.36, 0.18, 0.3, 'gold', 'red', 0.1],
    [0.4, 0.72, 0.18, 0.16, 0.18, 'green', 'gold', 0.7], [0.75, 0.32, 0.22, 0.42, 0.22, 'green', 'red', -0.2],
    [-0.62, 0.4, 0.32, 0.3, 0.32, 'red', 'gold', -0.4], [-0.75, -0.1, 0.4, 0.24, 0.34, 'cream', 'red', 0.3],
    [0.48, 0.4, 0.2, 0.2, 0.2, 'gold', 'red', 0.4],
  ];
  list.forEach(([dx, dz, w, h, d, paper, ribbon, rot], i) => {
    const p = present(b, w, h, d, paper, ribbon);
    p.position.set(TREE.x + dx, i === 8 ? 0.26 : 0, TREE.z + dz); p.rotation.y = rot;
    root.add(p);
  });
  // a stack in the corner behind the tree's left side
  const sz = TREE.z - 0.95; // the back-left corner of the display area, behind the tree
  const stack: [number, number, number, number, Wrap][] = [[-2.2, sz, 0.4, 0.3, 'plaid'], [-2.15, sz + 0.35, 0.32, 0.26, 'red'], [-2.2, sz, 0.26, 0.2, 'cream']];
  stack.forEach(([x, z, w, h, paper], i) => { const p = present(b, w, h, w, paper, i % 2 ? 'gold' : 'red'); p.position.set(x, i === 2 ? 0.3 : 0, z); p.rotation.y = i * 0.5; root.add(p); });
}

/** Toy train on a circular track. */
function buildTrain(b: Build): THREE.Group {
  const g = group('train', [TRAIN.x, 0, TRAIN.z]);
  const m = mats(b);
  const rail = b.geo('rail', () => new THREE.TorusGeometry(1, 0.012, 4, 48));
  for (const r of [TRAIN.r - 0.035, TRAIN.r + 0.035]) g.add(b.mesh(rail, m.brass, [0, 0.02, 0], [Math.PI / 2, 0, 0], [r, r, 1]));
  const tie = b.geo('tie', () => new THREE.BoxGeometry(0.03, 0.012, 0.11));
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; b.instance('ties', tie, m.darkWood, trs([TRAIN.x + Math.cos(a) * TRAIN.r, 0.008, TRAIN.z + Math.sin(a) * TRAIN.r], [0, -a, 0])); }
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), cyl = b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12));
  const car = (a: number, body: THREE.Material, loco: boolean): void => {
    const c = group('car', [Math.cos(a) * TRAIN.r, 0.03, Math.sin(a) * TRAIN.r], -a - Math.PI / 2);
    c.add(b.mesh(box, body, [0, 0.06, 0], [0, 0, 0], [0.09, 0.07, 0.17]));
    c.add(b.mesh(box, m.gold, [0, 0.1, 0], [0, 0, 0], [0.095, 0.012, 0.175]));
    for (const z of [-0.05, 0.05]) for (const x of [-0.05, 0.05]) c.add(b.mesh(cyl, m.black, [x, 0.022, z], [0, 0, Math.PI / 2], [0.022, 0.012, 0.022]));
    if (loco) {
      c.add(b.mesh(cyl, m.black, [0, 0.1, 0.04], [Math.PI / 2, 0, 0], [0.04, 0.14, 0.04]));
      c.add(b.mesh(cyl, m.black, [0, 0.16, 0.08], [0, 0, 0], [0.016, 0.06, 0.016]));
      c.add(b.mesh(box, body, [0, 0.14, -0.05], [0, 0, 0], [0.09, 0.07, 0.07]));
      c.add(b.mesh(box, m.gold, [0, 0.07, 0.11], [0, 0, 0], [0.08, 0.03, 0.02]));
    } else c.add(b.mesh(box, b.std('cargo', { color: 0xe8b040, rough: 0.5 }), [0, 0.11, 0], [0, 0, 0], [0.06, 0.03, 0.12]));
    g.add(c);
  };
  car(1.15, m.red, true); car(0.7, m.green, false); car(0.28, m.red, false);
  return g;
}

/** Cream rocking horse with a red saddle on red-and-gold rockers (faces -x locally). */
function buildRockingHorse(b: Build): THREE.Group {
  const g = group('rockingHorse', [HORSE.x, 0, HORSE.z], HORSE.rot);
  const m = mats(b);
  const creamM = b.std('horseCream', { color: 0xf2e0c0, rough: 0.6 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), cyl = b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12)), ball = b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7));
  const rocker = b.geo('rocker', () => new THREE.TorusGeometry(1.1, 0.03, 5, 20, 0.85).rotateZ(Math.PI * 1.5 - 0.425));
  for (const z of [-0.13, 0.13]) {
    g.add(b.mesh(rocker, m.red, [0, 1.15, z], [0, 0, 0], [1, 1, 1]));
    g.add(b.mesh(b.geo('rockerTrim', () => new THREE.TorusGeometry(1.1, 0.012, 4, 20, 0.85).rotateZ(Math.PI * 1.5 - 0.425)), m.gold, [0, 1.17, z], [0, 0, 0], [1, 1, 1]));
  }
  for (const x of [-0.3, 0, 0.3]) g.add(b.mesh(box, m.red, [x, 0.06 + Math.abs(x) * 0.08, 0], [0, 0, 0], [0.05, 0.03, 0.3]));
  // horse: body, legs, neck, head, saddle, mane, tail
  g.add(b.mesh(b.geo('horseBody', () => new THREE.CapsuleGeometry(0.11, 0.3, 4, 10).rotateZ(Math.PI / 2)), creamM, [0, 0.42, 0]));
  for (const [x, z] of [[-0.17, -0.07], [-0.17, 0.07], [0.17, -0.07], [0.17, 0.07]] as const) g.add(b.mesh(cyl, creamM, [x * 1.1, 0.22, z], [0, 0, x * 1.4], [0.028, 0.32, 0.028]));
  g.add(b.mesh(box, creamM, [-0.24, 0.58, 0], [0, 0, -0.75], [0.1, 0.26, 0.1]));
  g.add(b.mesh(b.geo('horseHead', () => new THREE.CapsuleGeometry(0.06, 0.12, 4, 8).rotateZ(Math.PI / 2)), creamM, [-0.34, 0.68, 0], [0, 0, -0.35]));
  for (const z of [-0.035, 0.035]) { g.add(b.mesh(b.geo('ear', () => new THREE.ConeGeometry(0.02, 0.06, 4)), creamM, [-0.29, 0.77, z])); g.add(b.mesh(ball, m.black, [-0.37, 0.71, z * 1.7], [0, 0, 0], 0.012)); }
  const mane = b.std('mane', { color: 0xc89040, rough: 0.8, flat: true });
  for (let i = 0; i < 6; i++) g.add(b.mesh(box, mane, [-0.16 - i * 0.03, 0.56 + i * 0.035, 0], [0, 0, -0.75], [0.04, 0.05, 0.06]));
  g.add(b.mesh(box, mane, [0.27, 0.42, 0], [0, 0, -0.9], [0.05, 0.18, 0.05]));
  g.add(b.mesh(box, m.red, [0.02, 0.53, 0], [0, 0, 0], [0.18, 0.03, 0.25]));
  g.add(b.mesh(box, m.gold, [0.02, 0.515, 0], [0, 0, 0], [0.2, 0.012, 0.26]));
  g.add(b.mesh(box, m.red, [-0.31, 0.65, 0], [0, 0, -0.35], [0.03, 0.08, 0.13])); // bridle
  return g;
}
