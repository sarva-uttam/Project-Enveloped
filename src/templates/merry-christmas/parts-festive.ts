// Merry Christmas template: the reference-led art pass (refinement direction, 17 November 2026; the owner's
// "Christmas magic" reference ZIP: the full living-room image for abundance, warmth and materials, the prop
// sheets for individual pieces). Pieces built from substantial, readable shapes with stepped detail (no fine
// noise that would shimmer at 270 art pixels): a walnut bookshelf of Christmas objects, nutcrackers, a rocking
// horse, bunting, hanging gold stars and snowflakes, a dressed coffee table, and the tree's dressing (red satin
// ribbon spiral, large velvet bows, large red, gold and ivory baubles, candy canes, a bold gold topper).
// Materials come from the shared kit (palette-bound, batched after assembly); a few fixed design textures are
// drawn here on small canvases. Origins at the base centre on their support, front +z. Called by set.ts.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import { kitMaterials } from '../../christmas/materials';
import { addBaubles } from '../../christmas/tree';
import { buildGarlandPath } from '../../christmas/greenery';
import { canvasTexture, fixedMat, seeded } from './paint';
import { bigBow } from './parts-porch';
import { DESIGN } from './envelope';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };
const nearest = <T extends THREE.Texture>(t: T): T => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };

/** A fixed-colour lit material (small accents). */
const solid = (kit: Kit, color: number, rough = 0.6, metal = 0, emissive?: number): THREE.MeshStandardMaterial => fixedMat(kit, null, { color, rough, metal, emissive });

// ------------------------------------------------------------------ nutcracker
/** Nutcracker soldier (~0.3 m x s): gold base, black boots, white trousers, coat (cranberry or evergreen) with
 *  gold buttons and belt, face, white beard, tall black hat with a gold band and a red plume. */
export function nutcracker(kit: Kit, s = 1, coat: 'berry' | 'giftA' = 'berry'): THREE.Group {
  const g = group('nutcracker');
  const m = kitMaterials(kit), gold = m.brass(0.3), black = solid(kit, 0x16100c, 0.4), white = solid(kit, 0xf2ead8, 0.7, 0, 0x2a2620);
  const coatM = kit.mat({ slot: coat, pattern: 'paint', roughness: 0.45 }), skin = solid(kit, 0xe8b894, 0.7);
  const b = (w: number, h: number, d: number, mat: THREE.Material, y: number, x = 0, z = 0, name = 'nut'): THREE.Mesh => kit.mesh(kit.box(w * s, h * s, d * s, 0.004 * s), mat, x * s, y * s, z * s, g, name);
  kit.mesh(kit.cyl(0.05 * s, 0.055 * s, 0.02 * s, 0.6), gold, 0, 0.01 * s, 0, g, 'nutBase');
  for (const x of [-0.018, 0.018]) { b(0.026, 0.045, 0.034, black, 0.042, x); b(0.024, 0.06, 0.028, white, 0.095, x); }
  b(0.07, 0.085, 0.045, coatM, 0.165);
  b(0.074, 0.012, 0.048, black, 0.13); b(0.016, 0.014, 0.01, gold, 0.13, 0, 0.025);
  for (const y of [0.15, 0.175, 0.2]) b(0.008, 0.008, 0.006, gold, y, 0, 0.024);
  for (const x of [-0.046, 0.046]) b(0.02, 0.07, 0.024, coatM, 0.17, x);
  b(0.05, 0.05, 0.045, skin, 0.235);
  b(0.054, 0.028, 0.02, white, 0.218, 0, 0.018, 'beard');
  b(0.012, 0.012, 0.012, solid(kit, 0xc04030, 0.5), 0.238, 0, 0.026, 'nose');
  kit.mesh(kit.cyl(0.03 * s, 0.03 * s, 0.07 * s, 0.6), black, 0, 0.295 * s, 0, g, 'hat');
  kit.mesh(kit.cyl(0.031 * s, 0.031 * s, 0.012 * s, 0.6), gold, 0, 0.27 * s, 0, g, 'hatBand');
  b(0.014, 0.04, 0.014, kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.4 }), 0.345, 0.012, 0, 'plume');
  return g;
}

// ------------------------------------------------------------------ rocking horse
/** Cream rocking horse with a cranberry saddle, gold mane and tail, on cranberry rockers with gold trim
 *  (about 0.72 m long, 0.62 m high). Front +x (side view along z). */
export function rockingHorse(kit: Kit): THREE.Group {
  const g = group('rockingHorse');
  const m = kitMaterials(kit);
  const cream = solid(kit, 0xf1e6d0, 0.55, 0, 0x2c2620), cran = kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.4 }), gold = m.brass(0.28), dark = solid(kit, 0x2a1810, 0.5);
  for (const z of [-0.09, 0.09]) {
    const rocker = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.62, 0.022, 5, 22, 1.05)), cran, 0, 0.68, z, g, 'rocker');
    rocker.rotation.z = -Math.PI / 2 - 0.525; rocker.scale.set(1, 1, 1.4);
    const trim = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.62, 0.008, 4, 22, 1.05)), gold, 0, 0.68, z + (z > 0 ? 0.03 : -0.03), g, 'rockerTrim');
    trim.rotation.z = rocker.rotation.z;
  }
  for (const x of [-0.18, 0.18]) kit.mesh(kit.box(0.04, 0.04, 0.22, 0.006), cran, x, 0.09, 0, g, 'rockerBar');
  const body = kit.mesh(kit.sphere(0.13, 0.8), cream, 0, 0.36, 0, g, 'horseBody'); body.scale.set(1.55, 0.78, 0.72);
  for (const [x, z] of [[-0.13, -0.06], [-0.13, 0.06], [0.13, -0.06], [0.13, 0.06]] as const) {
    const leg = kit.mesh(kit.cyl(0.018, 0.016, 0.24, 0.5), cream, x + Math.sign(x) * 0.04, 0.2, z, g, 'horseLeg'); leg.rotation.z = -Math.sign(x) * 0.32;
  }
  const neck = kit.mesh(kit.box(0.08, 0.2, 0.07, 0.02), cream, 0.17, 0.48, 0, g, 'horseNeck'); neck.rotation.z = -0.5;
  const head = kit.mesh(kit.box(0.15, 0.07, 0.065, 0.02), cream, 0.25, 0.56, 0, g, 'horseHead'); head.rotation.z = -0.4;
  kit.mesh(kit.box(0.02, 0.014, 0.07, 0.003), dark, 0.29, 0.56, 0, g, 'horseEye');
  for (let i = 0; i < 4; i++) { const mn = kit.mesh(kit.box(0.035, 0.05, 0.08, 0.008), gold, 0.11 + i * 0.03, 0.49 + i * 0.03, 0, g, 'mane'); mn.rotation.z = -0.5; }
  const tail = kit.mesh(kit.box(0.05, 0.14, 0.05, 0.01), gold, -0.22, 0.34, 0, g, 'horseTail'); tail.rotation.z = -0.5;
  kit.mesh(kit.box(0.14, 0.03, 0.2, 0.01), cran, -0.01, 0.46, 0, g, 'saddle');
  kit.mesh(kit.box(0.15, 0.008, 0.205, 0.003), gold, -0.01, 0.445, 0, g, 'saddleTrim');
  const bridle = kit.mesh(kit.box(0.012, 0.08, 0.07, 0.003), cran, 0.23, 0.55, 0, g, 'bridle'); bridle.rotation.z = -0.4;
  return g;
}

// ------------------------------------------------------------------ bunting
/** A swag of pennants across the chimney breast: alternating cranberry (gold snowflake) and cream (green tree)
 *  flags on a gold cord, `n` flags between a and b with `sag`. */
export function bunting(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, n: number, sag: number): THREE.Group {
  const g = group('bunting');
  const P = 4, D = DESIGN;
  const flagTex = (red: boolean): THREE.Texture => nearest(canvasTexture(kit, 12 * P, 14 * P, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = red ? D.cran : D.cream; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w / 2, h); c.closePath(); c.fill();
    c.fillStyle = D.gold; c.fillRect(0, 0, w, P);
    if (red) { c.fillStyle = D.goldLight; for (let i = -2; i <= 2; i++) { c.fillRect((6 + i) * P, 5 * P, P, P); c.fillRect(6 * P, (5 + i) * P, P, P); } }
    else { c.fillStyle = D.holly; for (let r = 0; r < 4; r++) c.fillRect((6 - r) * P, (3 + r) * P, (2 * r + 1) * P, P); c.fillStyle = '#6a3c1c'; c.fillRect(6 * P, 7 * P, P, P); }
  }));
  const mats = [true, false].map((red) => { const mm = fixedMat(kit, flagTex(red), { rough: 0.85, side: THREE.DoubleSide, emissive: 0x241810, emissiveMap: undefined }); mm.alphaTest = 0.5; mm.transparent = false; return mm; });
  const tri = new THREE.Shape(); tri.moveTo(-0.045, 0); tri.lineTo(0.045, 0); tri.lineTo(0, -0.1); tri.closePath();
  const geo = kit.reg.geometry(new THREE.ShapeGeometry(tri));
  { const p = geo.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 0.09 + 0.5; uv[i * 2 + 1] = 1 + p.getY(i) / 0.1; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  const at = (t: number): THREE.Vector3 => a.clone().lerp(b, t).add(V(0, -sag * 4 * t * (1 - t), 0));
  const cord = kitMaterials(kit).brass(0.4);
  for (let i = 0; i < 24; i++) { const p0 = at(i / 24), p1 = at((i + 1) / 24), len = p0.distanceTo(p1); const seg = kit.mesh(kit.cyl(0.0025, 0.0025, len, 0.3), cord, 0, 0, 0, g, 'buntingCord'); seg.position.copy(p0).lerp(p1, 0.5); seg.quaternion.setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize()); }
  for (let i = 0; i < n; i++) { const f = kit.mesh(geo, mats[i % 2], 0, 0, 0, g, 'pennant'); f.position.copy(at((i + 0.5) / n)); f.castShadow = false; }
  return g;
}

// ------------------------------------------------------------------ hanging ornaments
/** Gold eight-pointed star or white snowflake on a thread, hanging `drop` below its ceiling point (origin). */
export function hangingOrnament(kit: Kit, kind: 'star' | 'snow', drop: number, s = 1): THREE.Group {
  const g = group(kind === 'star' ? 'hangingStar' : 'hangingSnowflake');
  const m = kitMaterials(kit);
  kit.mesh(kit.cyl(0.0015, 0.0015, drop, 0.3), m.brass(0.5), 0, -drop / 2, 0, g, 'ornamentThread').castShadow = false;
  if (kind === 'star') {
    const sh = new THREE.Shape();
    for (let i = 0; i < 16; i++) { const a = Math.PI / 2 + (i * Math.PI) / 8, r = (i % 2 ? 0.045 : 0.11) * s; if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const geo = kit.reg.geometry(new THREE.ExtrudeGeometry(sh, { depth: 0.018 * s, bevelEnabled: false }));
    kit.mesh(geo, m.brass(0.22), 0, -drop - 0.11 * s, -0.009 * s, g, 'starShape').castShadow = false;
  } else {
    const ice = fixedMat(kit, null, { color: 0xf6f2ea, rough: 0.4, emissive: 0x3a3830 });
    for (let k = 0; k < 3; k++) {
      const arm = kit.mesh(kit.box(0.014 * s, 0.2 * s, 0.01 * s, 0.002), ice, 0, -drop - 0.1 * s, 0, g, 'snowArm'); arm.rotation.z = (k * Math.PI) / 3; arm.castShadow = false;
      for (const e of [-1, 1]) for (const sd of [-1, 1]) { const tip = kit.mesh(kit.box(0.01 * s, 0.045 * s, 0.01 * s, 0.002), ice, 0, 0, 0, g, 'snowTip'); const a = (k * Math.PI) / 3; tip.position.set(-Math.sin(a) * e * 0.07 * s, -drop - 0.1 * s + Math.cos(a) * e * 0.07 * s, 0); tip.rotation.z = a + sd * 0.7; tip.castShadow = false; }
    }
  }
  return g;
}

// ------------------------------------------------------------------ bookshelf
/** Walnut open bookshelf (w x h x d) of Christmas objects: book rows with cranberry, evergreen and gold
 *  spines, a snow globe, two miniature houses, a nutcracker, a carousel, a little potted tree; greenery with a
 *  bow along the crown. Back against the wall (origin at the floor, back face centre), front +z. */
export function bookshelf(kit: Kit, w = 0.9, h = 1.9, d = 0.32): THREE.Group {
  const g = group('bookshelf');
  const m = kitMaterials(kit), wood = m.walnut(0.4, 0.4), t = 0.03;
  kit.mesh(kit.box(w, h, 0.015, 0.002), m.walnut(1, 2), 0, h / 2, 0.008, g, 'shelfBack');
  for (const x of [-w / 2 + t / 2, w / 2 - t / 2]) kit.mesh(kit.box(t, h, d, 0.004), wood, x, h / 2, d / 2, g, 'shelfSide');
  const ys = [0.06, 0.52, 0.96, 1.4, h - 0.02];
  for (const y of ys) kit.mesh(kit.box(w, 0.03, d, 0.004), wood, 0, y, d / 2, g, 'shelfBoard');
  kit.mesh(kit.box(w + 0.06, 0.05, d + 0.04, 0.008), wood, 0, h + 0.02, d / 2 + 0.01, g, 'shelfCrown');
  kit.mesh(kit.box(w, 0.06, 0.02, 0.004), wood, 0, 0.03, d - 0.01, g, 'shelfPlinth');
  const rnd = seeded(31);
  const spine = [kit.mat({ slot: 'berry', pattern: 'paper', roughness: 0.6 }), kit.mat({ slot: 'giftA', pattern: 'paper', roughness: 0.6 }), kit.mat({ slot: 'velvet', pattern: 'paper', roughness: 0.6 }), m.champagne(0.4)];
  const books = (y: number, x0: number, x1: number): void => {
    let x = x0;
    while (x < x1 - 0.02) {
      const bw = 0.028 + rnd() * 0.022, bh = 0.2 + rnd() * 0.1, bd = d * (0.7 + rnd() * 0.2);
      kit.mesh(kit.box(bw, bh, bd, 0.003), spine[Math.floor(rnd() * 4)], x + bw / 2, y + 0.015 + bh / 2, bd / 2 + 0.03, g, 'book');
      kit.mesh(kit.box(bw + 0.001, 0.008, 0.004, 0.001), m.brass(0.3), x + bw / 2, y + 0.015 + bh * 0.8, bd + 0.031, g, 'bookBand');
      x += bw + 0.003;
    }
  };
  books(ys[0], -w / 2 + t, 0.05);
  for (let i = 0; i < 3; i++) kit.mesh(kit.box(0.22, 0.035, 0.16, 0.003), spine[i], 0.24, ys[0] + 0.033 + i * 0.036, d / 2 + 0.02, g, 'bookFlat');
  // snow globe: glass dome on a cranberry and gold base, a tiny house and tree inside
  const globe = group('snowGlobe'); globe.position.set(-0.24, ys[1] + 0.015, d / 2 + 0.02); g.add(globe);
  kit.mesh(kit.cyl(0.065, 0.075, 0.06, 0.7), kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.4 }), 0, 0.03, 0, globe, 'globeBase');
  kit.mesh(kit.cyl(0.067, 0.067, 0.012, 0.7), m.brass(0.25), 0, 0.062, 0, globe, 'globeRim');
  kit.mesh(kit.box(0.04, 0.03, 0.03, 0.003), solid(kit, 0xb07040, 0.6), 0, 0.085, 0, globe, 'globeHouse');
  kit.mesh(kit.cyl(0, 0.02, 0.05, 0.4), m.foliage(), 0.03, 0.095, -0.01, globe, 'globeTree');
  const glass = kit.reg.material(new THREE.MeshStandardMaterial({ color: 0xe8f0f8, roughness: 0.05, transparent: true, opacity: 0.22, depthWrite: false }));
  const dome = kit.mesh(kit.sphere(0.07, 0.8), glass, 0, 0.125, 0, globe, 'globeGlass'); dome.castShadow = false;
  // two miniature houses (snowy roofs, warm windows)
  for (const [x, c] of [[0.12, 0xb2402e], [0.28, 0x3a6a46]] as const) {
    kit.mesh(kit.box(0.1, 0.08, 0.09, 0.004), solid(kit, c, 0.6), x, ys[1] + 0.055, d / 2, g, 'miniHouse');
    const roof = kit.mesh(kit.box(0.08, 0.08, 0.1, 0.004), solid(kit, 0xf2f2f6, 0.7, 0, 0x30303a), x, ys[1] + 0.105, d / 2, g, 'miniRoof'); roof.rotation.z = Math.PI / 4; roof.scale.set(0.9, 0.9, 1);
    kit.mesh(kit.box(0.022, 0.026, 0.004, 0.001), fixedMat(kit, null, { color: 0xffd27a, emissive: 0xffb040 }), x, ys[1] + 0.055, d / 2 + 0.046, g, 'miniWindow');
  }
  // nutcracker and carousel
  const nc = nutcracker(kit, 1.15); nc.position.set(-0.22, ys[2] + 0.015, d / 2 + 0.02); g.add(nc);
  const car = group('carousel'); car.position.set(0.18, ys[2] + 0.015, d / 2 + 0.01); g.add(car);
  kit.mesh(kit.cyl(0.11, 0.115, 0.035, 0.8), kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.4 }), 0, 0.018, 0, car, 'carouselBase');
  kit.mesh(kit.cyl(0.006, 0.006, 0.2, 0.3), m.brass(0.25), 0, 0.13, 0, car, 'carouselPole');
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; kit.mesh(kit.box(0.04, 0.03, 0.014, 0.004), solid(kit, 0xf1e6d0, 0.55), Math.cos(a) * 0.075, 0.09, Math.sin(a) * 0.075, car, 'carouselHorse'); kit.mesh(kit.cyl(0.003, 0.003, 0.17, 0.3), m.brass(0.3), Math.cos(a) * 0.075, 0.13, Math.sin(a) * 0.075, car, 'carouselRod'); }
  const canopy = kit.mesh(kit.cyl(0.004, 0.12, 0.08, 0.8), kit.mat({ slot: 'card', pattern: 'paint', roughness: 0.5 }), 0, 0.25, 0, car, 'carouselCanopy'); canopy.castShadow = false;
  kit.mesh(kit.cyl(0.122, 0.122, 0.02, 0.8), kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.4 }), 0, 0.205, 0, car, 'carouselValance');
  books(ys[3], -w / 2 + t, 0.12);
  const pot = kit.mesh(kit.cyl(0.04, 0.032, 0.05, 0.5), m.brass(0.3), 0.27, ys[3] + 0.04, d / 2, g, 'potTreePot'); void pot;
  kit.mesh(kit.cyl(0, 0.07, 0.22, 0.5), m.foliage(), 0.27, ys[3] + 0.175, d / 2, g, 'potTree');
  // crown greenery with a bow
  const gx = w / 2 + 0.03;
  g.add(buildGarlandPath(kit, [V(-gx, h + 0.06, d + 0.02), V(-gx * 0.5, h - 0.02, d + 0.04), V(0, h + 0.02, d + 0.045), V(gx * 0.5, h - 0.02, d + 0.04), V(gx, h + 0.06, d + 0.02)], { lightSpacing: 0.085 }).group);
  const bow = bigBow(kit, 0.8); bow.position.set(0, h + 0.03, d + 0.07); g.add(bow);
  return g;
}

// ------------------------------------------------------------------ dressed coffee table
/** Table dressing (on the table top, origin there; the table's long axis along z): a cream runner with gold
 *  borders and tassels, two cranberry cocoa mugs, a plate of cookies and a brass bowl of baubles. */
export function tableDressing(kit: Kit, len: number): THREE.Group {
  const g = group('tableDressing');
  const m = kitMaterials(kit), D = DESIGN, P = 4;
  const runnerTex = nearest(canvasTexture(kit, 24 * P, 96 * P, (c, w, h) => {
    c.fillStyle = D.cream; c.fillRect(0, 0, w, h);
    c.fillStyle = D.gold; c.fillRect(P, 0, 2 * P, h); c.fillRect(w - 3 * P, 0, 2 * P, h);
    c.fillStyle = D.goldLight; c.fillRect(4 * P, 0, P, h); c.fillRect(w - 5 * P, 0, P, h);
    for (let y = 10; y < 96; y += 18) { c.fillStyle = D.holly; c.fillRect(9 * P, y * P, 6 * P, 2 * P); c.fillRect(11 * P, (y - 2) * P, 2 * P, 6 * P); c.fillStyle = D.berry; c.fillRect(11 * P, y * P, 2 * P, 2 * P); }
  }));
  const runner = kit.mesh(kit.box(0.3, 0.004, len, 0), fixedMat(kit, runnerTex, { rough: 0.85, emissive: 0x2a2418, emissiveMap: runnerTex }), 0, 0.002, 0, g, 'runner');
  runner.castShadow = false;
  for (const z of [-len / 2, len / 2]) for (const x of [-0.11, 0, 0.11]) kit.mesh(kit.cyl(0.006, 0.012, 0.035, 0.4), m.brass(0.3), x, -0.016, z + Math.sign(z) * 0.012, g, 'tassel');
  const cranM = kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.35 }), whiteM = solid(kit, 0xf4ecdc, 0.5, 0, 0x2a2620);
  for (const [x, z] of [[-0.18, 0.12], [-0.08, 0.2]] as const) {
    kit.mesh(kit.cyl(0.032, 0.03, 0.08, 0.6), cranM, x, 0.04, z, g, 'mug');
    kit.mesh(kit.cyl(0.033, 0.033, 0.012, 0.6), whiteM, x, 0.05, z, g, 'mugBand');
    kit.mesh(kit.cyl(0.027, 0.027, 0.01, 0.6), solid(kit, 0xf6f0e6, 0.8, 0, 0x2a2620), x, 0.078, z, g, 'cream');
    const h = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.02, 0.006, 4, 10)), cranM, x + 0.035, 0.045, z, g, 'mugHandle'); h.rotation.y = Math.PI / 2;
  }
  kit.mesh(kit.cyl(0.11, 0.1, 0.012, 0.8), whiteM, 0.1, 0.006, 0.42, g, 'plate');
  kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.1, 0.006, 4, 20)), cranM, 0.1, 0.012, 0.42, g, 'plateRim').rotation.x = Math.PI / 2;
  const cookie = solid(kit, 0xb87a3e, 0.8), icing = solid(kit, 0xf6f2ea, 0.6, 0, 0x2a2620);
  for (let i = 0; i < 5; i++) { const a = i * 1.26; kit.mesh(kit.cyl(0.03, 0.03, 0.01, 0.5), cookie, 0.1 + Math.cos(a) * 0.05, 0.018, 0.42 + Math.sin(a) * 0.05, g, 'cookie'); kit.mesh(kit.box(0.02, 0.003, 0.02, 0.001), icing, 0.1 + Math.cos(a) * 0.05, 0.024, 0.42 + Math.sin(a) * 0.05, g, 'icing'); }
  // brass bowl of baubles
  const bowl = kit.mesh(kit.reg.geometry(new THREE.SphereGeometry(0.1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), m.brass(0.24), 0.06, 0.1, -0.42, g, 'bowl');
  bowl.scale.set(1, 0.8, 1);
  kit.mesh(kit.cyl(0.04, 0.05, 0.02, 0.5), m.brass(0.24), 0.06, 0.01, -0.42, g, 'bowlFoot');
  addBaubles(kit, g, [[0, 0, 1], [0.045, 0.01, 0], [-0.045, 0.005, 3], [0.01, 0.035, 2], [0.0, 0.015, 1]].map(([dx, dy, f], i) => ({ at: V(0.06 + dx, 0.15 + dy + 0.022 + 0.035, -0.42 + (i % 2 ? 0.035 : -0.03)), r: 0.035, finish: f })), false);
  return g;
}

// ------------------------------------------------------------------ tree dressing
/** The tree's dressing over the shared fir (tree h and base radius r; origin at the tree's floor centre): a
 *  red satin ribbon wound round it, large velvet bows, large baubles in red, gold and ivory in deliberate
 *  clusters, candy canes and a bold double gold star. Sizes chosen to read at 270 art pixels (no fine sparkle). */
export function treeDressing(kit: Kit, h: number, r: number): THREE.Group {
  const g = group('treeDressing');
  const m = kitMaterials(kit);
  const y0 = 0.3, top = h - 0.14;
  const env = (y: number): number => { const t = (y - y0) / (top - y0); return r * Math.pow(Math.max(0, 1 - t), 0.92) + 0.03; };
  const surf = (y: number, a: number, out = 0.95): THREE.Vector3 => { const rr = env(y) * out; return V(Math.cos(a) * rr, y, Math.sin(a) * rr); };
  // ribbon spiral: a satin band swagged round the tree, 2.6 turns from low to near the top
  {
    const N = 140, turns = 2.6, pos: number[] = [], idx: number[] = [], uv: number[] = [];
    for (let i = 0; i <= N; i++) {
      // swagged: it dips between attachment points (five per turn) and is tucked a little into the branches,
      // so the fronds overlap it instead of a flat band riding on top
      const u = i / N, a = u * turns * Math.PI * 2 + 0.4, sw = Math.abs(Math.sin(u * turns * 5 * Math.PI));
      const y = y0 + 0.2 + (top - 0.42 - y0) * u - 0.055 * sw;
      const c = surf(y, a, 0.9 + 0.05 * (1 - sw)), up = V(0, 0.026, 0);
      pos.push(c.x - up.x, c.y - up.y, c.z - up.z, c.x + up.x, c.y + up.y, c.z + up.z);
      uv.push(u * 12, 0, u * 12, 1);
      if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const rib = kit.mesh(kit.reg.geometry(geo), m.ribbon('berry'), 0, 0, 0, g, 'treeRibbon');
    (rib.material as THREE.Material).side = THREE.DoubleSide; rib.castShadow = false;
  }
  // large velvet bows (front-facing half of the tree)
  const bowAt: [number, number, number][] = [[0.55, 0.6, 1.05], [0.95, -0.4, 0.95], [1.15, 1.3, 0.85], [1.45, 0.2, 0.8], [1.75, -0.9, 0.7], [0.75, 2.1, 1.0], [1.9, 0.9, 0.62]];
  for (const [y, a, s] of bowAt) { const b = bigBow(kit, s); const p = surf(y, a, 1.0); b.position.copy(p); b.lookAt(p.clone().multiplyScalar(2).setY(y)); g.add(b); }
  // large baubles in clusters: gold (0), cranberry (1), ivory (separate material, below)
  const pts: { at: THREE.Vector3; r: number; finish: number }[] = [];
  const ivory: THREE.Vector3[] = [];
  const rnd = seeded(77);
  for (let i = 0; i < 26; i++) {
    const y = y0 + 0.15 + (top - 0.5 - y0) * (i / 26), a = i * 2.4 + rnd() * 0.5, rr = 0.038 + rnd() * 0.016;
    const p = surf(y, a, 1.0);
    if (i % 3 === 2) ivory.push(p); else pts.push({ at: p.add(V(0, 0.02 + rr, 0)), r: rr, finish: i % 3 === 0 ? 0 : 1 });
  }
  addBaubles(kit, g, pts);
  const ivoryM = fixedMat(kit, null, { color: 0xf4e9cf, rough: 0.28, metal: 0.1, emissive: 0x3a3226 });
  for (const p of ivory) { kit.mesh(kit.sphere(0.042, 0.8), ivoryM, p.x, p.y - 0.02, p.z, g, 'ivoryBauble').castShadow = false; kit.mesh(kit.cyl(0.012, 0.012, 0.012, 0.4), m.brass(0.3), p.x, p.y + 0.024, p.z, g, 'baubleCap'); }
  // candy canes: a striped crook (red and white) hung on branch tips
  const caneTex = nearest(canvasTexture(kit, 8, 32, (c, w, hh) => { for (let y = 0; y < hh; y += 8) { c.fillStyle = '#f6f0e6'; c.fillRect(0, y, w, 4); c.fillStyle = '#c41e2c'; c.fillRect(0, y + 4, w, 4); } }, { repeat: [1, 3] }));
  const caneM = fixedMat(kit, caneTex, { rough: 0.3, emissive: 0x241010, emissiveMap: caneTex });
  for (const [y, a] of [[0.7, 1.7], [1.05, -1.1], [1.3, 0.6], [1.6, 2.4], [0.9, 0.0], [1.85, -0.3]] as const) {
    const p = surf(y, a, 1.02), cg = group('candyCane'); cg.position.copy(p); cg.lookAt(p.clone().multiplyScalar(2).setY(y)); g.add(cg);
    kit.mesh(kit.cyl(0.008, 0.008, 0.12, 0.4), caneM, 0, -0.04, 0, cg, 'caneStick').castShadow = false;
    const hook = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.022, 0.008, 5, 10, Math.PI)), caneM, -0.022, 0.02, 0, cg, 'caneHook'); hook.castShadow = false;
  }
  // bold topper: a large double gold star with a smaller one crossing it
  const star = (R: number): THREE.BufferGeometry => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? R * 0.45 : R; if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } const e = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 1 }); e.translate(0, 0, -0.01); return e; };
  const st = kit.mesh(kit.reg.geometry(star(0.13)), m.brass(0.2), 0, top + 0.12, 0, g, 'topperStar'); st.castShadow = false;
  const st2 = kit.mesh(kit.reg.geometry(star(0.09)), m.brass(0.2), 0, top + 0.12, 0, g, 'topperStar2'); st2.rotation.y = Math.PI / 2; st2.castShadow = false;
  return g;
}

/** Embroidered holly pillow (cream with a green holly sprig and berries, cranberry piping), size s. */
export function hollyPillow(kit: Kit, s = 0.36): THREE.Mesh {
  const P = 4, D = DESIGN;
  const tex = nearest(canvasTexture(kit, 16 * P, 16 * P, (c, w) => {
    c.fillStyle = D.cream; c.fillRect(0, 0, w, w);
    c.fillStyle = D.berry; c.fillRect(0, 0, w, P); c.fillRect(0, w - P, w, P); c.fillRect(0, 0, P, w); c.fillRect(w - P, 0, P, w);
    c.fillStyle = D.holly; for (let i = 0; i < 6; i++) { c.fillRect((3 + i) * P, (4 + i) * P, 3 * P, P); c.fillRect((13 - i - 3) * P, (4 + i) * P, 3 * P, P); }
    c.fillStyle = D.berry; c.fillRect(7 * P, 9 * P, 2 * P, 2 * P); c.fillRect(6 * P, 11 * P, 2 * P, 2 * P); c.fillRect(8 * P, 11 * P, 2 * P, 2 * P);
  }));
  const mat = fixedMat(kit, tex, { rough: 0.9, emissive: 0x241e16, emissiveMap: tex });
  const geo = kit.box(s, s, 0.12, 0.05);
  const mesh = new THREE.Mesh(geo, mat); mesh.name = 'hollyPillow';
  mesh.castShadow = mesh.receiveShadow = kit.t.renderer.shadows;
  return mesh;
}

// ------------------------------------------------------------------ garland accents
/** Readable clusters along a garland (visual refinement: the garlands read as smooth green ropes): every
 *  `every` metres a group sits on the rope's room side, in a repeating order of a pinecone with three
 *  berries, a gold bauble with berries, and a small cranberry bow. Built from a few shared geometries and
 *  materials (merged by the static batch). `pts` must be the points the garland was built from (the same
 *  centripetal curve), `out` the direction into the room. */
export function garlandAccents(kit: Kit, pts: THREE.Vector3[], out: THREE.Vector3, every = 0.34, s = 1): THREE.Group {
  const g = group('garlandAccents');
  const m = kitMaterials(kit);
  const curve = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const len = curve.getLength(), n = Math.max(1, Math.floor(len / every));
  const berry = kit.mat({ slot: 'berry', pattern: 'paint', roughness: 0.32 }), gold = m.brass(0.3);
  const cone = solid(kit, 0x6b4126, 0.9), coneDark = solid(kit, 0x4a2a18, 0.9);
  const berryG = kit.sphere(0.013 * s, 0.35), baubleG = kit.sphere(0.026 * s, 0.45);
  const tierG = [kit.cyl(0.024 * s, 0.018 * s, 0.024 * s, 0.4), kit.cyl(0.02 * s, 0.015 * s, 0.022 * s, 0.4), kit.cyl(0.013 * s, 0.004 * s, 0.022 * s, 0.4)]; // widest at the stem, tip down
  const o = out.clone().normalize();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, at = curve.getPointAt(u), t = curve.getTangentAt(u).normalize();
    const side = new THREE.Vector3().crossVectors(o, t).normalize(); // across the rope
    if (side.y < 0) side.negate(); // always the upward side
    const base = at.clone().addScaledVector(o, 0.03 * s);
    const at2 = (dx: number, dy: number): THREE.Vector3 => base.clone().addScaledVector(t, dx * s).addScaledVector(side, dy * s);
    const place = (geo: THREE.BufferGeometry, mat: THREE.Material, p: THREE.Vector3, name: string): THREE.Mesh => { const me = kit.mesh(geo, mat, p.x, p.y, p.z, g, name); me.castShadow = false; return me; };
    const kind = i % 3;
    if (kind === 0) {
      // pinecone: three stepped tiers hanging below the rope (the darker middle tier suggests the scales)
      [[0, cone], [-0.022, coneDark], [-0.043, cone]].forEach(([dy, mat], k) => place(tierG[k], mat as THREE.Material, at2(0.01, (dy as number) - 0.012), 'pinecone'));
      for (const [dx, dy] of [[-0.03, 0.006], [-0.042, -0.012], [-0.022, -0.016]]) place(berryG, berry, at2(dx, dy), 'berry');
    } else if (kind === 1) {
      place(baubleG, gold, at2(0, -0.03), 'goldBauble');
      for (const [dx, dy] of [[0.032, 0.004], [0.04, -0.014], [0.026, -0.02]]) place(berryG, berry, at2(dx, dy), 'berry');
    } else {
      const b = bigBow(kit, 0.42 * s); b.position.copy(base); b.lookAt(base.clone().add(o)); g.add(b);
    }
  }
  return g;
}

// ------------------------------------------------------------------ window seat
/** Cushioned window seat under the large window (visual refinement: the entrance view's window wall was a
 *  dark, empty surface): a panelled walnut base with a lip, a deep cranberry cushion with a piped edge,
 *  three coordinated pillows leaning on the wall (given materials), and a cream knitted throw folded over
 *  the front edge with a fringe. `len` along local x, depth 0.46 m, seat 0.47 m high. Origin at the floor,
 *  centre of the back (against the wall), front +z. */
export function windowSeat(kit: Kit, len: number, pillows: THREE.Material[], cushionMat: THREE.Material): THREE.Group {
  const g = group('windowSeat');
  const m = kitMaterials(kit), d = 0.46, h = 0.38;
  const wood = m.walnut(len, h), dark = m.walnut(0.4, 0.3, 1);
  kit.mesh(kit.box(len, h, d, 0.01), wood, 0, h / 2, d / 2, g, 'seatBase');
  kit.mesh(kit.box(len + 0.04, 0.03, d + 0.03, 0.008), wood, 0, h + 0.015, d / 2 + 0.01, g, 'seatLip');
  kit.mesh(kit.box(len + 0.02, 0.05, 0.02, 0.006), dark, 0, 0.025, d + 0.005, g, 'seatPlinth');
  const nP = Math.max(2, Math.round(len / 0.42)), pw = (len - 0.08) / nP;
  for (let i = 0; i < nP; i++) { // recessed panels on the front: a darker field inside a raised frame
    const x = -len / 2 + 0.04 + pw * (i + 0.5);
    kit.mesh(kit.box(pw - 0.06, h - 0.13, 0.012, 0.004), dark, x, h / 2 + 0.01, d + 0.002, g, 'seatPanel');
    kit.mesh(kit.box(pw - 0.1, h - 0.17, 0.012, 0.004), wood, x, h / 2 + 0.01, d + 0.008, g, 'seatPanelField');
  }
  // the cushion and its piping
  kit.mesh(kit.box(len - 0.02, 0.09, d - 0.02, 0.035), cushionMat, 0, h + 0.075, d / 2 + 0.01, g, 'seatCushion');
  kit.mesh(kit.box(len - 0.03, 0.012, 0.012, 0.004), m.ribbon('metal'), 0, h + 0.075, d + 0.0, g, 'seatPiping');
  // pillows leaning back against the wall, slightly turned (the outer two larger)
  const sizes = [0.34, 0.3, 0.34], xs = [-len * 0.3, 0.02, len * 0.3];
  pillows.slice(0, 3).forEach((mat, i) => {
    const s = sizes[i], p = new THREE.Mesh(kit.box(s, s, 0.12, 0.05), mat);
    p.position.set(xs[i], h + 0.12 + s / 2, 0.24); // in front of the sill and its candles and Santa p.rotation.set(-0.28, (i - 1) * 0.12, (i - 1) * -0.1);
    p.name = 'seatPillow'; p.castShadow = p.receiveShadow = kit.t.renderer.shadows; g.add(p);
  });
  // cream knitted throw folded over the front edge near one end, with a fringe
  const knit = kit.mat({ slot: 'card', pattern: 'fabric', repeat: [2, 2], tint: 0.95, roughness: 0.97, bump: 1.2, close: 2 });
  const tx = len * 0.32;
  kit.mesh(kit.box(0.36, 0.028, d * 0.7, 0.012), knit, tx, h + 0.13, d * 0.55, g, 'throwTop');
  const fall = kit.mesh(kit.box(0.34, 0.3, 0.028, 0.012), knit, tx + 0.01, h + 0.0, d + 0.035, g, 'throwFall'); fall.rotation.x = 0.06;
  for (let i = 0; i < 12; i++) kit.mesh(kit.box(0.008, 0.05, 0.008, 0), knit, tx - 0.15 + i * 0.028, h - 0.17, d + 0.045, g, 'throwFringe');
  return g;
}
