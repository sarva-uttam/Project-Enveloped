// Christmas room experiment 01: the right side of the room. A button-tufted red velvet sofa along the wall
// with tartan, snowflake and holly cushions and two knitted throws spilling over its front, a red wingback
// armchair with a teddy and a Santa hat near the back corner, and the decorated shelving beside the chimney
// (books, carousel, snow globe, nutcrackers, little trees, advent house, village) under a garland arch.
import * as THREE from 'three';
import { Build, group, seeded, trs } from './core';
import { ARMCHAIR, CHIMNEY, ROOM, SHELF, SOFA } from './layout';
import { bow, garland, lantern, littleHouse, mats, nutcracker, snowGlobe, teddy } from './decor';
import { pixTexture, C } from './pixel';
import { adventTex, booksTex, cushionTex, knitTex, plaidTex, tuftTex, velvetTex } from './textures';

const box = (b: Build): THREE.BufferGeometry => b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
const cyl = (b: Build): THREE.BufferGeometry => b.geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 12));

/** Plump cushion: a subdivided box whose faces bulge and whose edges pinch (unit size, faces +z). */
function pillowGeo(b: Build): THREE.BufferGeometry {
  return b.geo('pillow', () => {
    const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 2), p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = Math.cos(x * Math.PI * 0.95) * Math.cos(y * Math.PI * 0.95);
      p.setZ(i, z * (0.25 + 0.75 * k));
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Cloth strip draped along a profile (local y/z points), across a width in x, with gentle folds. */
function drape(profile: [number, number][], width: number, folds: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], nx = 10;
  let len = 0;
  profile.forEach(([y, z], j) => {
    if (j) len += Math.hypot(y - profile[j - 1][0], z - profile[j - 1][1]);
    for (let i = 0; i <= nx; i++) { const u = i / nx, x = (u - 0.5) * width; pos.push(x, y, z + Math.sin(u * Math.PI * folds) * 0.02 * (j / profile.length)); uv.push(u * width / 0.18, len / 0.18); }
  });
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, c = a + nx + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function buildSeating(b: Build): THREE.Group {
  const root = group('seating');
  root.add(buildSofa(b));
  root.add(buildArmchair(b));
  root.add(buildShelf(b));
  const sz = (ARMCHAIR.z + SOFA.z0) / 2;
  const sconce = lantern(b, 0.3); sconce.position.set(ROOM.halfW - 0.14, 1.55, sz); root.add(sconce);
  root.add(b.mesh(box(b), mats(b).brass, [ROOM.halfW - 0.05, 1.9, sz], [0, 0, 0], [0.1, 0.03, 0.03]));
  return root;
}

function buildSofa(b: Build): THREE.Group {
  const L = SOFA.z1 - SOFA.z0, d = SOFA.d;
  const g = group('sofa', [SOFA.x, 0, (SOFA.z0 + SOFA.z1) / 2], -Math.PI / 2); // local +z = seat front (towards the room)
  const velvet = b.std('sofaVelvet', { map: velvetTex(b), rough: 0.65, kind: 'cloth' });
  const deep = b.std('sofaDeep', { map: velvetTex(b, 'deep'), rough: 0.7, kind: 'cloth' });
  const tuft = b.std('sofaTuft', { map: tuftTex(b), rough: 0.65, kind: 'cloth' });
  const m = mats(b), bx = box(b), cy = cyl(b);
  g.add(b.mesh(bx, deep, [0, 0.2, 0], [0, 0, 0], [L - 0.1, 0.2, d - 0.05]));
  for (let i = 0; i < 3; i++) g.add(b.mesh(pillowGeo(b), velvet, [-L / 2 + 0.3 + (i + 0.5) * ((L - 0.6) / 3), 0.37, 0.08], [-Math.PI / 2, 0, 0], [(L - 0.6) / 3 - 0.02, d - 0.24, 0.17]));
  g.add(b.mesh(bx, tuft, [0, 0.62, -d / 2 + 0.13], [-0.08, 0, 0], [L - 0.3, 0.6, 0.24]));
  g.add(b.mesh(cy, velvet, [0, 0.93, -d / 2 + 0.11], [0, 0, Math.PI / 2], [0.13, L - 0.3, 0.13]));
  for (const s of [-1, 1]) {
    g.add(b.mesh(bx, velvet, [s * (L / 2 - 0.13), 0.42, 0.02], [0, 0, 0], [0.24, 0.42, d - 0.06]));
    g.add(b.mesh(cy, velvet, [s * (L / 2 - 0.12), 0.64, 0.02], [Math.PI / 2, 0, 0], [0.15, d - 0.04, 0.15]));
    g.add(b.mesh(cy, m.gold, [s * (L / 2 - 0.12), 0.64, d / 2 - 0.01], [Math.PI / 2, 0, 0], [0.09, 0.02, 0.09]));
    for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) g.add(b.mesh(cy, m.darkWood, [s * (L / 2 - 0.12), 0.05, z], [0, 0, 0], [0.04, 0.1, 0.04]));
  }
  // cushions leaning on the back (far to near: tartan, tartan, snowflake, holly, tartan)
  const fronts: [number, THREE.Material][] = [
    [-0.85, b.std('cushPlaid', { map: plaidTex(b), rough: 0.8, kind: 'cloth' })], [-0.35, b.std('cushPlaidG', { map: plaidTex(b, 'green'), rough: 0.8, kind: 'cloth' })],
    [0.15, b.std('cushSnow', { map: cushionTex(b, 'snow'), rough: 0.8, kind: 'cloth' })], [0.62, b.std('cushHolly', { map: cushionTex(b, 'holly'), rough: 0.8, kind: 'cloth' })],
  ];
  for (const [x, mat] of fronts) g.add(b.mesh(pillowGeo(b), mat, [x, 0.68, -d / 2 + 0.33], [-0.3, (x % 0.3) * 0.4, (x * 7 % 1 - 0.5) * 0.25], [0.42, 0.42, 0.16]));
  // throws over the near end: cream cable knit across the seat, red knit over the arm, both to the floor
  const cream = b.std('throwCream', { map: knitTex(b, 'cream'), rough: 0.95, kind: 'cloth', side: THREE.DoubleSide });
  const red = b.std('throwRed', { map: knitTex(b, 'red'), rough: 0.95, kind: 'cloth', side: THREE.DoubleSide });
  const t1 = b.mesh(b.reg.geometry(drape([[0.62, -0.25], [0.5, 0.05], [0.47, 0.3], [0.44, 0.44], [0.3, 0.5], [0.1, 0.52], [0.0, 0.56]], 0.6, 3)), cream, [L / 2 - 0.62, 0, 0]);
  const t2 = b.mesh(b.reg.geometry(drape([[0.68, -0.3], [0.74, 0.0], [0.72, 0.3], [0.62, 0.48], [0.35, 0.53], [0.08, 0.56], [0.0, 0.62]], 0.5, 4)), red, [L / 2 - 0.2, 0, 0.01]);
  g.add(t1, t2);
  const fr = b.geo('fringe', () => new THREE.BoxGeometry(0.012, 0.07, 0.012));
  g.updateMatrixWorld(true);
  for (const [cx, w, z, mat] of [[L / 2 - 0.62, 0.6, 0.56, cream], [L / 2 - 0.2, 0.5, 0.62, red]] as const) {
    for (let i = 0; i < 14; i++) { const p = new THREE.Vector3(cx - w / 2 + (i + 0.5) * (w / 14), 0.03, z).applyMatrix4(g.matrixWorld); b.instance(`fringe-${mat.name}`, fr, mat, trs(p, [0, -Math.PI / 2, 0])); }
  }
  return g;
}

function buildArmchair(b: Build): THREE.Group {
  const g = group('armchair', [ARMCHAIR.x, 0, ARMCHAIR.z], ARMCHAIR.rot);
  const velvet = b.std('sofaVelvet', { map: velvetTex(b), rough: 0.65, kind: 'cloth' });
  const tuft = b.std('sofaTuft', { map: tuftTex(b), rough: 0.65, kind: 'cloth' });
  const m = mats(b), bx = box(b), cy = cyl(b), W = 0.92, D = 0.86;
  g.add(b.mesh(bx, velvet, [0, 0.24, 0], [0, 0, 0], [W - 0.1, 0.28, D - 0.06]));
  g.add(b.mesh(pillowGeo(b), velvet, [0, 0.42, 0.06], [-Math.PI / 2, 0, 0], [W - 0.36, D - 0.25, 0.14]));
  g.add(b.mesh(bx, tuft, [0, 0.78, -D / 2 + 0.1], [-0.08, 0, 0], [W - 0.12, 0.85, 0.18]));
  g.add(b.mesh(cy, velvet, [0, 1.2, -D / 2 + 0.08], [0, 0, Math.PI / 2], [0.1, W - 0.12, 0.1]));
  for (const s of [-1, 1]) {
    g.add(b.mesh(bx, velvet, [s * (W / 2 - 0.08), 0.44, 0], [0, 0, 0], [0.16, 0.38, D - 0.08]));
    g.add(b.mesh(cy, velvet, [s * (W / 2 - 0.08), 0.64, 0.02], [Math.PI / 2, 0, 0], [0.11, D - 0.08, 0.11]));
    g.add(b.mesh(bx, velvet, [s * (W / 2 - 0.06), 0.95, -D / 2 + 0.2], [0, s * 0.3, 0], [0.12, 0.5, 0.3])); // wings
    for (const z of [-D / 2 + 0.08, D / 2 - 0.08]) g.add(b.mesh(cy, m.darkWood, [s * (W / 2 - 0.08), 0.05, z], [0, 0, 0], [0.035, 0.1, 0.035]));
  }
  g.add(b.mesh(pillowGeo(b), b.std('cushPlaid', { map: plaidTex(b), rough: 0.8, kind: 'cloth' }), [0.18, 0.66, -D / 2 + 0.3], [-0.25, -0.3, 0.1], [0.36, 0.36, 0.14]));
  const bear = teddy(b, 0.36, false); bear.position.set(-0.16, 0.47, 0.0); bear.rotation.y = 0.2; g.add(bear);
  // Santa hat resting on the top of the back
  g.add(b.mesh(b.geo('hatCone', () => new THREE.ConeGeometry(1, 1, 10)), m.red, [0.22, 1.36, -D / 2 + 0.1], [0, 0, -1.0], [0.12, 0.26, 0.12]));
  g.add(b.mesh(b.geo('hatBrim', () => new THREE.TorusGeometry(1, 0.35, 6, 14)), m.white, [0.16, 1.3, -D / 2 + 0.1], [Math.PI / 2, 0.3, 0], 0.11));
  g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.white, [0.42, 1.3, -D / 2 + 0.12], [0, 0, 0], 0.045));
  return g;
}

function buildShelf(b: Build): THREE.Group {
  const g = group('shelf');
  const { x0, x1, h, d } = SHELF, z = ROOM.backZ + d / 2, cx = (x0 + x1) / 2, W = x1 - x0;
  const wood = b.std('shelfWood', { color: 0x6e3e1e, rough: 0.7 }), backM = b.std('shelfBack', { color: 0x3e2212, rough: 0.9 });
  const m = mats(b), bx = box(b);
  g.add(b.mesh(bx, backM, [cx, h / 2, ROOM.backZ + 0.02], [0, 0, 0], [W, h, 0.03]));
  for (const x of [x0 + 0.03, x1 - 0.03]) g.add(b.mesh(bx, wood, [x, h / 2, z], [0, 0, 0], [0.06, h, d]));
  g.add(b.mesh(bx, wood, [cx, h - 0.03, z + 0.02], [0, 0, 0], [W + 0.12, 0.08, d + 0.06]));
  g.add(b.mesh(bx, wood, [cx, h - 0.1, z + d / 2], [0, 0, 0], [W, 0.08, 0.03]));
  for (const y of SHELF.shelves) g.add(b.mesh(bx, wood, [cx, y, z], [0, 0, 0], [W - 0.06, 0.035, d]));
  // lower cupboard doors
  for (const s of [-1, 1]) { g.add(b.mesh(bx, wood, [cx + s * W / 4, 0.25, z + d / 2], [0, 0, 0], [W / 2 - 0.04, 0.44, 0.03])); g.add(b.mesh(bx, b.std('panelInset', { color: 0x5a3018, rough: 0.7 }), [cx + s * W / 4, 0.25, z + d / 2 + 0.015], [0, 0, 0], [W / 2 - 0.16, 0.32, 0.01])); g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.brass, [cx + s * 0.06, 0.28, z + d / 2 + 0.03], [0, 0, 0], 0.015)); }
  const front = z + d / 2 - 0.06, rnd = seeded(141);
  const books = (x: number, y: number, w: number, seed: number): void => {
    const mat = b.std(`books-${seed}`, { map: booksTex(b, seed), rough: 0.8 });
    const pages = b.std('pages', { color: 0xf0e2c0, rough: 0.9 });
    g.add(new THREE.Mesh(bx, [pages, pages, pages, pages, mat, pages]));
    const mesh = g.children[g.children.length - 1] as THREE.Mesh; mesh.position.set(x, y + 0.13, front - 0.06); mesh.scale.set(w, 0.26, 0.2); mesh.castShadow = mesh.receiveShadow = true;
  };
  const tree = (x: number, y: number, hh: number): void => {
    g.add(b.mesh(b.geo('miniTree', () => new THREE.ConeGeometry(1, 1, 8)), b.std('miniTree', { color: 0x2a7038, rough: 0.9, kind: 'foliage' }), [x, y + hh / 2 + 0.02, front], [0, 0, 0], [hh * 0.32, hh, hh * 0.32]));
    g.add(b.mesh(cyl(b), m.gold, [x, y + 0.01, front], [0, 0, 0], [hh * 0.12, 0.03, hh * 0.12]));
    for (let i = 0; i < 4; i++) b.bulb(new THREE.Vector3(x + (rnd() - 0.5) * hh * 0.3, y + 0.05 + rnd() * hh * 0.7, front + 0.04), 0.008);
  };
  const [s1, s2, s3, s4] = SHELF.shelves, top = s4;
  // top shelf: carousel and books
  g.add(carousel(b, x0 + 0.32, top + 0.02, front));
  books(x0 + 0.88, top + 0.02, 0.62, 1);
  // shelf 3: books, snow globe, little tree
  books(x0 + 0.34, s3 + 0.02, 0.5, 2);
  const globe = snowGlobe(b, 0.08); globe.position.set(x0 + 0.78, s3 + 0.02, front); g.add(globe);
  tree(x0 + 1.04, s3, 0.3);
  // shelf 2: trees, a nutcracker, the advent house
  tree(x0 + 0.14, s2, 0.32); tree(x0 + 0.3, s2, 0.22);
  const n = nutcracker(b, 0.34); n.position.set(x0 + 0.52, s2 + 0.02, front); g.add(n);
  const adv = b.std('advent', { map: adventTex(b), rough: 0.7 });
  g.add(b.mesh(bx, adv, [x0 + 0.9, s2 + 0.17, front], [0, 0, 0], [0.32, 0.3, 0.14]));
  g.add(b.mesh(b.geo('roofPrism2', () => { const s = new THREE.Shape(); s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0, 0.5); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); }), m.red, [x0 + 0.9, s2 + 0.32, front], [0, 0, 0], [0.32, 0.32, 0.16]));
  // shelf 1: village and two small nutcrackers
  ['#e8d8b8', '#b8342e', '#f0e4c8', '#8a4a2e', '#c84030'].forEach((w, i) => { const hs = littleHouse(b, 0.14, 0.12, 0.11 + (i % 2) * 0.04, w); hs.position.set(x0 + 0.16 + i * 0.2, s1 + 0.02, front - (i % 2) * 0.04); g.add(hs); });
  for (const x of [x0 + 0.08, x1 - 0.1]) { const nn = nutcracker(b, 0.22, 0x1f5a34); nn.position.set(x, s1 + 0.02, front + 0.04); g.add(nn); }
  // garland arch over the top and down the left side, bows at the corners
  const arch = new THREE.CatmullRomCurve3([[x0 - 0.06, 0.55, z + d / 2 + 0.06], [x0 - 0.08, 1.6, z + d / 2 + 0.06], [x0 + 0.05, h + 0.06, z + d / 2 + 0.08], [cx, h + 0.0, z + d / 2 + 0.1], [x1 - 0.02, h + 0.08, z + d / 2 + 0.08], [ROOM.halfW - 0.05, h + 0.1, z + d / 2 + 0.3]].map(([x, y, zz]) => new THREE.Vector3(x, y, zz)));
  garland(b, arch, { density: 40, len: 0.16, thick: 0.08, bulbs: 0.1, away: new THREE.Vector3(0, 0, 1), seed: 151 });
  const b1 = bow(b, 0.26); b1.position.set(x0 + 0.04, h + 0.06, z + d / 2 + 0.16); g.add(b1);
  const b2 = bow(b, 0.2); b2.position.set(x0 - 0.06, 1.2, z + d / 2 + 0.14); g.add(b2);
  // garland draped beside the chimney down to the armchair (reference: green swag on the right of the breast)
  garland(b, new THREE.CatmullRomCurve3([[CHIMNEY.halfW + 0.05, 2.9, ROOM.backZ + 0.55], [CHIMNEY.halfW + 0.12, 2.2, ROOM.backZ + 0.58], [CHIMNEY.halfW + 0.1, 1.5, ROOM.backZ + 0.6]].map(([x, y, zz]) => new THREE.Vector3(x, y, zz))), { density: 34, bulbs: 0.11, seed: 152 });
  return g;
}

/** Miniature carousel: red base, gold poles and cream horses under a striped canopy. */
function carousel(b: Build, x: number, y: number, z: number): THREE.Group {
  const g = group('carousel', [x, y, z]);
  const m = mats(b), cy = cyl(b);
  g.add(b.mesh(cy, m.red, [0, 0.03, 0], [0, 0, 0], [0.17, 0.06, 0.17]));
  g.add(b.mesh(cy, m.gold, [0, 0.065, 0], [0, 0, 0], [0.175, 0.01, 0.175]));
  g.add(b.mesh(cy, m.gold, [0, 0.17, 0], [0, 0, 0], [0.03, 0.22, 0.03]));
  const canopy = b.std('canopy', { map: b.tex('canopyStripe', canopyStripe), rough: 0.6 });
  g.add(b.mesh(b.geo('canopyCone', () => new THREE.ConeGeometry(1, 1, 12)), canopy, [0, 0.33, 0], [0, 0, 0], [0.2, 0.12, 0.2]));
  g.add(b.mesh(cy, m.gold, [0, 0.28, 0], [0, 0, 0], [0.2, 0.02, 0.2]));
  g.add(b.mesh(b.geo('ball', () => new THREE.SphereGeometry(1, 10, 7)), m.gold, [0, 0.4, 0], [0, 0, 0], 0.02));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, px = Math.cos(a) * 0.13, pz = Math.sin(a) * 0.13;
    g.add(b.mesh(cy, m.gold, [px, 0.17, pz], [0, 0, 0], [0.005, 0.2, 0.005]));
    g.add(b.mesh(box(b), b.std('horseCream', { color: 0xf2e0c0, rough: 0.6 }), [px, 0.14 + (i % 2) * 0.03, pz], [0, -a, 0], [0.025, 0.03, 0.06]));
    b.bulb(new THREE.Vector3(x + Math.cos(a) * 0.2, y + 0.28, z + Math.sin(a) * 0.2), 0.008);
  }
  return g;
}

/** Red and cream canopy stripes (radial segments of the cone). */
function canopyStripe(): THREE.Texture {
  return pixTexture(16, 4, (p) => { for (let x = 0; x < 16; x++) p.vline(x, 0, 3, Math.floor(x / 2) % 2 ? C.red : C.cream); p.hline(0, 15, 3, C.gold); }, { wrap: true, seed: 161 });
}
