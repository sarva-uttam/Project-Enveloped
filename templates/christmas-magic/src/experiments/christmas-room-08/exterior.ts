// Christmas room 08: the snowy exterior seen from the porch and through the west window, written for this demo
// from references 2, 7 and 8. All of it is geometry in the scene (no panorama, no image backdrop):
//   - a snow field with soft mounds, rising to a hill to the south where the village sits;
//   - snow-laden pines (instanced: green tiers, white caps, trunks) round the clearing, densest at the edges;
//   - red-berry bushes under snow beside the porch and along the path;
//   - the winding cobbled path from the steps towards the village, with snow banks;
//   - the village: timber houses with lit windows and snowy roofs, a church with a steeple; a second cluster to
//     the west for the window view;
//   - a sky dome (vertex-coloured gradient, night blue to deep navy) with star points; falling snow.
import * as THREE from 'three';
import { Build, group, seeded, trs } from '../christmas-room-01/core';
import { mats } from '../christmas-room-01/decor';
import { DOOR, GROUND_Y, PATH_PTS, PORCH, ROOM, STEPS } from './layout';
import { cobbleTex, snowTex, villageGlowTex, villageTex } from './textures8';

const HOUSE = { x0: -ROOM.halfW - 1.2, x1: ROOM.halfW + 1.2, z0: ROOM.backZ - 1.2, z1: PORCH.z1 + 1.4 };
const PATH = new THREE.CatmullRomCurve3(PATH_PTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
const pathPts = PATH.getSpacedPoints(160);
/** Distance in plan to the path's centre line. */
function pathDist(x: number, z: number): number { let d = Infinity; for (const p of pathPts) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d; }

/** Snow-field height at (x, z): flat round the house, soft mounds beyond, a hill to the south for the village,
 *  a smaller rise to the west. */
export function groundY(x: number, z: number): number {
  const near = Math.max(0, Math.min(1, (Math.max(x - HOUSE.x1, HOUSE.x0 - x, z - HOUSE.z1, HOUSE.z0 - z, 0)) / 4));
  const mounds = (Math.sin(x * 0.45 + 1.3) * Math.cos(z * 0.38) * 0.35 + Math.sin(x * 0.17 - z * 0.21) * 0.45) * near;
  const hill = 5.5 * Math.exp(-(((x + 1) / 16) ** 2 + ((z - 44) / 13) ** 2)) + 3.2 * Math.exp(-(((x + 34) / 11) ** 2 + ((z + 2) / 14) ** 2));
  const flatPath = pathDist(x, z) < 1.2 ? 0.4 : 1;
  return GROUND_Y + mounds * flatPath + hill;
}

export interface Exterior { root: THREE.Group; snow: THREE.Points }

export function buildExterior(b: Build): Exterior {
  const root = group('exterior');
  const snowM = b.std('snowField8', { map: snowTex(b), rough: 1, kind: 'large', emissive: 0x5c6c9c, emissiveIntensity: 0.62 });
  // snow field (displaced grid)
  const ground = new THREE.PlaneGeometry(160, 160, 96, 96).rotateX(-Math.PI / 2);
  const gp = ground.getAttribute('position'), guv = ground.getAttribute('uv');
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, groundY(x, z) - 0.02); guv.setXY(i, x / 3, z / 3); }
  ground.computeVertexNormals();
  const gm = new THREE.Mesh(b.reg.geometry(ground), snowM); gm.name = 'snowField'; gm.receiveShadow = true; root.add(gm);
  root.add(buildPath(b), buildVillage(b));
  plantTrees(b);
  plantBushes(b);
  root.add(buildSky(b));
  return { root, snow: fallingSnow(b, root) };
}

/** The winding path: a cobbled ribbon following the ground, narrowing into the distance, with snow banks. */
function buildPath(b: Build): THREE.Group {
  const g = group('path'), pos: number[] = [], uv: number[] = [], idx: number[] = [], n = pathPts.length - 1;
  let along = 0;
  for (let i = 0; i <= n; i++) {
    const p = pathPts[i], t = PATH.getTangentAt(i / n), w = 0.62 * (1 - 0.45 * (i / n)), nx = -t.z, nz = t.x;
    if (i > 0) along += p.distanceTo(pathPts[i - 1]);
    for (const s of [-1, 1]) { const x = p.x + nx * w * s, z = p.z + nz * w * s; pos.push(x, groundY(x, z) + 0.03, z); uv.push(s < 0 ? 0 : (2 * w) / 0.8, along / 0.8); }
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const me = new THREE.Mesh(b.reg.geometry(geo), b.std('cobble8', { map: cobbleTex(b), rough: 0.9, kind: 'large', emissive: 0x141a30, emissiveIntensity: 0.4 }));
  me.name = 'pathCobbles'; me.receiveShadow = true; g.add(me);
  // banks: squashed snow mounds along both edges
  const bank = b.geo('bank8', () => new THREE.SphereGeometry(1, 8, 5)), bm = b.std('bank8', { map: snowTex(b), rough: 1, emissive: 0x5c6c9c, emissiveIntensity: 0.62 });
  const rnd = seeded(401);
  for (let i = 2; i < n; i += 3) {
    const p = pathPts[i], t = PATH.getTangentAt(i / n), w = 0.62 * (1 - 0.45 * (i / n));
    for (const s of [-1, 1]) { const x = p.x - t.z * (w + 0.18) * s, z = p.z + t.x * (w + 0.18) * s; b.instance('banks8', bank, bm, trs([x, groundY(x, z), z], [0, rnd() * 3, 0], [0.32 + rnd() * 0.2, 0.12 + rnd() * 0.06, 0.4 + rnd() * 0.2])); }
  }
  return g;
}

/** Instanced snow-laden pines: three green tiers with white caps on a trunk. */
function plantTrees(b: Build): void {
  const tier = (r: number, h: number, y: number): THREE.BufferGeometry => new THREE.ConeGeometry(r, h, 8, 1).translate(0, y + h / 2, 0);
  const merge = (gs: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const pos: number[] = [], nor: number[] = [], uv: number[] = [];
    for (const g0 of gs) { const g = g0.toNonIndexed(); pos.push(...(g.getAttribute('position').array as Float32Array)); nor.push(...(g.getAttribute('normal').array as Float32Array)); uv.push(...(g.getAttribute('uv').array as Float32Array)); }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return m;
  };
  const greenGeo = b.geo('pineGreen8', () => merge([tier(1.0, 1.5, 0.4), tier(0.78, 1.3, 1.25), tier(0.55, 1.15, 2.0), tier(0.32, 0.9, 2.7)]));
  const capGeo = b.geo('pineCap8', () => merge([tier(0.82, 0.55, 1.42), tier(0.62, 0.5, 2.15), tier(0.42, 0.45, 2.78), tier(0.22, 0.45, 3.2)]));
  const trunkGeo = b.geo('pineTrunk8', () => new THREE.CylinderGeometry(0.12, 0.16, 0.6, 6).translate(0, 0.3, 0));
  const greenM = b.std('pine8', { color: 0x2a6a44, rough: 0.95, kind: 'foliage', flat: true, emissive: 0x08180e, emissiveIntensity: 0.6 });
  const capM = b.std('pineSnow8', { map: snowTex(b), rough: 1, flat: true, emissive: 0x5c6c9c, emissiveIntensity: 0.62 });
  const trunkM = b.std('pineTrunk8', { color: 0x4a2c18, rough: 0.9 });
  const rnd = seeded(411), spots: [number, number, number][] = [];
  const ok = (x: number, z: number, r: number): boolean => pathDist(x, z) > 1.6 + r && !(x > HOUSE.x0 - 0.5 && x < HOUSE.x1 + 0.5 && z > HOUSE.z0 - 0.5 && z < HOUSE.z1 + 0.6) && spots.every(([sx, sz, sr]) => Math.hypot(sx - x, sz - z) > (sr + r) * 0.9);
  // close framing pines either side of the porch (references 7, 8), then rings outward
  for (const [x, z, s] of [[-5.2, 3.2, 1.25], [3.4, 3.6, 1.2], [-4.4, 7.5, 1.4], [3.9, 9.5, 1.5], [-6.5, -1.5, 1.3], [5.2, -2.5, 1.35]] as const) { spots.push([x, z, s]); }
  for (let tries = 0; spots.length < 150 && tries < 4000; tries++) {
    const a = rnd() * Math.PI * 2, rad = 6 + rnd() ** 0.7 * 58, x = Math.cos(a) * rad, z = Math.sin(a) * rad - 1, s = 0.8 + rnd() * 0.9;
    if (Math.hypot(x + 1, z - 44) < 11 || Math.hypot(x + 34, z + 2) < 8) continue; // village clearings
    if (ok(x, z, s)) spots.push([x, z, s]);
  }
  for (const [x, z, s] of spots) {
    const y = groundY(x, z), ry = rnd() * 6, sc = [s, s * (1.05 + rnd() * 0.3), s] as const;
    b.instance('pineGreen8', greenGeo, greenM, trs([x, y + 0.45 * s, z], [0, ry, 0], sc), new THREE.Color().setHSL(0.38 + rnd() * 0.04, 0.45, 0.32 + rnd() * 0.08), 'pineGreen8', false);
    b.instance('pineCap8', capGeo, capM, trs([x, y + 0.45 * s, z], [0, ry, 0], sc), 0xffffff, 'pineCap8');
    b.instance('pineTrunk8', trunkGeo, trunkM, trs([x, y, z], [0, ry, 0], [s, s, s]));
  }
}

/** Snow-covered bushes with red berries beside the porch and along the first stretch of the path. */
function plantBushes(b: Build): void {
  const lump = b.geo('bushLump8', () => new THREE.IcosahedronGeometry(1, 1)), ico = b.geo('ico', () => new THREE.IcosahedronGeometry(1, 0));
  const leafM = b.std('bushLeaf8', { color: 0x1e5232, rough: 0.9, flat: true, kind: 'foliage', emissive: 0x06140a, emissiveIntensity: 0.6 });
  const capM = b.std('bushSnow8', { map: snowTex(b), rough: 1, flat: true, emissive: 0x5c6c9c, emissiveIntensity: 0.62 });
  const rnd = seeded(421);
  const spots: [number, number, number][] = [[PORCH.x0 - 0.55, 1.2, 0.55], [PORCH.x0 - 0.5, 2.3, 0.5], [PORCH.x1 + 0.55, 1.3, 0.55], [PORCH.x1 + 0.5, 2.4, 0.5],
    [DOOR.x - STEPS.halfW - 0.75, PORCH.z1 + 1.3, 0.45], [DOOR.x + STEPS.halfW + 0.75, PORCH.z1 + 1.2, 0.45], [-2.6, 6.2, 0.5], [1.4, 7.5, 0.5], [-3.4, 9.6, 0.45], [0.3, 12.5, 0.5]];
  for (const [x, z, s] of spots) {
    const y = groundY(x, z);
    for (let k = 0; k < 4; k++) {
      const dx = (rnd() - 0.5) * s, dz = (rnd() - 0.5) * s, r = s * (0.45 + rnd() * 0.25);
      b.instance('bushLeaf8', lump, leafM, trs([x + dx, y + r * 0.7, z + dz], [rnd(), rnd(), 0], [r, r * 0.85, r]));
      b.instance('bushSnow8', lump, capM, trs([x + dx, y + r * 1.15, z + dz], [rnd(), rnd(), 0], [r * 0.85, r * 0.45, r * 0.85]));
      for (let j = 0; j < 7; j++) { const a = rnd() * 6.28, rr = r * 0.95; b.instance('berries', ico, mats(b).berry, trs([x + dx + Math.cos(a) * rr, y + r * (0.5 + rnd() * 0.5), z + dz + Math.sin(a) * rr], [0, 0, 0], 0.04)); }
    }
  }
}

/** Village houses, a church, and a smaller west cluster; lit windows (glow map), snowy roofs, chimneys. */
function buildVillage(b: Build): THREE.Group {
  const g = group('village'), box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const roofGeo = b.geo('gableRoof8', () => { const s = new THREE.Shape(); s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0, 0.55); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); });
  const roofM = b.std('villageRoof8', { map: snowTex(b), rough: 1, emissive: 0x5c6c9c, emissiveIntensity: 0.62 });
  const walls = ['#8a4a26', '#a0582c', '#7a3e22', '#94603a'];
  const house = (x: number, z: number, w: number, d: number, h: number, ry: number, k: number, church = false): void => {
    const y = groundY(x, z) - 0.2, wall = walls[k % walls.length];
    const mat = b.std(`villageWall8-${wall}`, { map: villageTex(b, wall), emissiveMap: villageGlowTex(b), emissive: 0xffffff, emissiveIntensity: 1.6, rough: 0.9 });
    const hg = group('house', [x, y, z], ry);
    const body = new THREE.Mesh(box, mat); body.position.y = h / 2; body.scale.set(w, h, d); hg.add(body);
    // texture repeat follows the wall size: rebuild uv scale per house via a scaled clone
    const uvScaled = box.clone(), uvA = uvScaled.getAttribute('uv');
    for (let i = 0; i < uvA.count; i++) { const f = Math.floor(i / 4), along = f < 2 ? d : w; uvA.setXY(i, uvA.getX(i) * Math.max(1, Math.round(along / 1.6)), uvA.getY(i) * Math.max(1, Math.round(h / 1.6))); }
    body.geometry = b.reg.geometry(uvScaled);
    hg.add(b.mesh(roofGeo, roofM, [0, h, 0], [0, 0, 0], [w * 1.12, Math.max(w, 2) * 0.9, d * 1.1]));
    hg.add(b.mesh(box, b.std('villageChimney8', { color: 0x6a5a5a, rough: 0.9 }), [w * 0.25, h + 0.55, d * 0.2], [0, 0, 0], [0.3, 0.8, 0.3]));
    if (church) {
      hg.add(b.mesh(box, mat, [0, h + 1.2, -d / 2 - 0.6], [0, 0, 0], [1.4, h + 2.4, 1.4]));
      hg.add(b.mesh(b.geo('spire8', () => new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4)), roofM, [0, 2 * h + 2.6, -d / 2 - 0.6], [0, 0, 0], [1.05, 2.6, 1.05]));
      hg.add(b.mesh(box, mats(b).gold, [0, 2 * h + 4.1, -d / 2 - 0.6], [0, 0, 0], [0.08, 0.5, 0.08]));
      hg.add(b.mesh(box, mats(b).gold, [0, 2 * h + 4.15, -d / 2 - 0.6], [0, 0, 0], [0.3, 0.08, 0.08]));
    }
    g.add(hg);
  };
  // south village on the hill (reference 8), its houses turned towards the path
  const south: [number, number, number, number, number, number][] = [[-1, 47, 3.4, 5, 2.8, Math.PI], [-6.5, 43, 3, 3.6, 2.4, Math.PI + 0.3], [4.5, 43.5, 3.2, 3.6, 2.5, Math.PI - 0.3], [-10.5, 46, 2.8, 3.2, 2.2, Math.PI + 0.5], [8.8, 47, 3, 3.4, 2.3, Math.PI - 0.5], [-3.5, 51.5, 3, 3.4, 2.6, Math.PI], [2.5, 52, 2.6, 3, 2.2, Math.PI], [12, 41, 2.6, 3, 2.1, Math.PI - 0.7]];
  south.forEach(([x, z, w, d, h, ry], k) => house(x, z, w, d, h, ry, k, k === 0));
  // west cluster (reference 2's window view)
  const west: [number, number, number, number, number, number][] = [[-32, -2, 3, 3.6, 2.6, Math.PI / 2], [-35, 4, 2.8, 3.2, 2.3, Math.PI / 2 + 0.3], [-34, -8, 2.8, 3.2, 2.2, Math.PI / 2 - 0.3], [-39, 1, 3.2, 4, 2.6, Math.PI / 2]];
  west.forEach(([x, z, w, d, h, ry], k) => house(x, z, w, d, h, ry, k + 1, k === 3));
  return g;
}

/** Sky dome: vertex-coloured gradient (night blue at the horizon to deep navy overhead) and star points. */
function buildSky(b: Build): THREE.Group {
  const g = group('sky');
  const dome = new THREE.SphereGeometry(95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2 + 0.15);
  const col: number[] = [], low = new THREE.Color(0x3a4f9a), mid = new THREE.Color(0x1a2a6a), top = new THREE.Color(0x0a1236), c = new THREE.Color();
  const p = dome.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const t = Math.max(0, p.getY(i) / 95); c.copy(low).lerp(mid, Math.min(1, t * 3)).lerp(top, Math.max(0, t - 0.33) * 1.5); col.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const sky = new THREE.Mesh(b.reg.geometry(dome), b.reg.material(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false })));
  sky.name = 'skyDome'; sky.renderOrder = -1; sky.frustumCulled = false; g.add(sky);
  const rnd = seeded(431), pts: number[] = [], big: number[] = [];
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2, el = 0.08 + rnd() ** 0.8 * 1.4, r = 90, x = Math.cos(a) * Math.cos(el) * r, y = Math.sin(el) * r, z = Math.sin(a) * Math.cos(el) * r;
    (i % 9 === 0 ? big : pts).push(x, y, z);
  }
  for (const [arr, size, name] of [[pts, 2, 'stars'], [big, 3, 'starsBright']] as const) {
    const sg = b.reg.geometry(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const st = new THREE.Points(sg, b.reg.material(new THREE.PointsMaterial({ color: 0xf4f6ff, size, sizeAttenuation: false })));
    st.name = name; st.frustumCulled = false; g.add(st);
  }
  return g;
}

/** Falling snow round the house (never inside the house or under the porch roof). */
function fallingSnow(b: Build, root: THREE.Group): THREE.Points {
  const rnd = seeded(441), pts: number[] = [];
  while (pts.length < 1400 * 3) {
    const x = -16 + rnd() * 32, z = -14 + rnd() * 30, y = GROUND_Y + rnd() * 9;
    if (x > HOUSE.x0 + 0.6 && x < HOUSE.x1 - 0.6 && z > HOUSE.z0 + 0.6 && z < PORCH.z1 + 0.4) continue;
    pts.push(x, y, z);
  }
  const sg = b.reg.geometry(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const snow = new THREE.Points(sg, b.reg.material(new THREE.PointsMaterial({ color: 0xf4f8ff, size: 2, sizeAttenuation: false })));
  snow.name = 'snowfall'; snow.frustumCulled = false; root.add(snow);
  return snow;
}
