// Christmas room 08: the house shell, written for this demo (experiment 01 has a gabled roof; the eight
// references show a barrel vault). Inside: plank floor, honey vertical-board walls, a segmental barrel vault of
// planks on five curved ribs with a crown beam and wall plates, the curtained west window, the entrance door
// (held open, see below). Outside: the walls' weathered siding, corner posts, a snow-covered vault roof with
// eaves, so the house reads as a finished building from the porch.
//
// The door uses the hinged-door development component (src/components/hinged-door, not approved) only to hold
// the leaf open at its full angle: no door action is developed for this trial.
import * as THREE from 'three';
import { Build, group } from '../christmas-room-01/core';
import { bow, mats } from '../christmas-room-01/decor';
import { beamTex, floorTex, velvetTex } from '../christmas-room-01/textures';
import { buildWreath } from './fireplace';
import { mergeStatic } from '../christmas-room-01/merge';
import { DOOR, DOOR_HINGE, DOOR_HINGE_CONFIG, ROOM, RIBS_Z, VAULT, WINDOW } from './layout';
import { sidingTex, snowTex, vaultTex, wall8Tex } from './textures8';

type P = readonly [number, number, number];
const TILE = 0.8; // metres per board texture tile

/** Quad from four corners (UVs world-scaled). */
export function quad(c: readonly [P, P, P, P], uScale: number, vScale: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, uScale, 0, uScale, vScale, 0, vScale], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

/** Flat wall from an outline with holes (wall coordinates u, v), placed by a matrix; UVs in board tiles. */
function shapeWall(outline: [number, number][], holes: [number, number][][], place: THREE.Matrix4): THREE.BufferGeometry {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ShapeGeometry(s);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
  g.applyMatrix4(place);
  return g;
}

/** Points along the vault's arc from x = +a to x = -a at an offset outward (for wall tops and roof). */
function arc(offset: number, n: number, reach: number = ROOM.halfW): [number, number][] {
  const r = VAULT.r + offset, half = Math.asin(Math.min(1, reach / r)), out: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const a = half - (2 * half * i) / n; out.push([r * Math.sin(a), VAULT.cy + r * Math.cos(a)]); }
  return out;
}

/** A barrel surface along z (from z0 to z1) on the vault circle at an offset; faces inward or outward. */
function barrel(offset: number, z0: number, z1: number, reach: number, inward: boolean, n = 28): THREE.BufferGeometry {
  const r = VAULT.r + offset, half = Math.asin(Math.min(1, reach / r)), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = -half + (2 * half * i) / n, x = r * Math.sin(a), y = VAULT.cy + r * Math.cos(a), u = (r * (a + half)) / TILE;
    pos.push(x, y, z0, x, y, z1); uv.push(u, 0, u, (z0 - z1) / TILE);
    if (i < n) { const k = i * 2; if (inward) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); else idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Timber box with grain along its length (x). */
export function timber(b: Build, len: number, w: number, h: number): THREE.BufferGeometry {
  return b.geo(`timber-${len.toFixed(2)}-${w.toFixed(2)}-${h.toFixed(2)}`, () => {
    const g = new THREE.BoxGeometry(len, h, w), uv = g.getAttribute('uv');
    for (let i = 8; i < 24; i++) uv.setX(i, uv.getX(i) * len / 0.6);
    return g;
  });
}

export function buildShell(b: Build): THREE.Group {
  const root = group('shell');
  const { halfW: W, backZ: B, wallH: H, wallT: T } = ROOM;
  const floorM = b.std('floor', { map: floorTex(b), rough: 0.7, kind: 'large' });
  const wallM = b.std('wall8', { map: wall8Tex(b), rough: 0.85, kind: 'large' });
  const vaultM = b.std('vault8', { map: vaultTex(b), rough: 0.9, kind: 'large' });
  const sideM = b.std('siding8', { map: sidingTex(b), rough: 0.9, kind: 'large' });
  const beamM = b.std('beam', { map: beamTex(b), rough: 0.8 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.Mesh => {
    const mesh = new THREE.Mesh(b.reg.geometry(g), m); mesh.name = name; mesh.receiveShadow = true; root.add(mesh); return mesh;
  };
  const rect = (x0: number, x1: number, y0: number, y1: number): [number, number][] => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
  const dl = DOOR.x - DOOR.halfW, dr = DOOR.x + DOOR.halfW;
  const top = arc(0, 20).map(([x, y]) => [x, y] as [number, number]); // +W .. -W

  // floor
  add(quad([[-W, 0, 0], [W, 0, 0], [W, 0, B], [-W, 0, B]], 2 * W / TILE, -B / TILE), floorM, 'floor');
  // walls: inside faces. North and south end walls carry the vault's arch; the south wall has the doorway
  // (the south wall's face is turned half round to face the room, which mirrors x: its doorway is at -dr..-dl)
  const endOutline = (notch: [number, number] | null): [number, number][] => [[-W, 0], ...(notch ? [[notch[0], 0], [notch[0], DOOR.h], [notch[1], DOOR.h], [notch[1], 0]] as [number, number][] : []), [W, 0], ...top];
  add(shapeWall(endOutline(null), [], new THREE.Matrix4().makeTranslation(0, 0, B)), wallM, 'northWall');
  add(shapeWall(endOutline([-dr, -dl]), [], new THREE.Matrix4().makeRotationY(Math.PI)), wallM, 'southWall');
  const L = -B;
  add(shapeWall([[0, 0], [L, 0], [L, H], [0, H]], [rect(-WINDOW.z1, -WINDOW.z0, WINDOW.y0, WINDOW.y1)], new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(-W, 0, 0))), wallM, 'westWall');
  add(shapeWall([[0, 0], [L, 0], [L, H], [0, H]], [], new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(W, 0, B))), wallM, 'eastWall');
  // the vault (planks along the room) and its timber: five curved ribs, crown beam, wall plates
  add(barrel(0, 0, B, W, true), vaultM, 'vault');
  const ribShape = new THREE.Shape(), ro = VAULT.r + 0.01, ri = VAULT.r - 0.17, hf = VAULT.half;
  ribShape.absarc(0, 0, ro, Math.PI / 2 - hf, Math.PI / 2 + hf, false);
  ribShape.absarc(0, 0, ri, Math.PI / 2 + hf, Math.PI / 2 - hf, true);
  const ribGeo = b.geo('rib8', () => new THREE.ExtrudeGeometry(ribShape, { depth: 0.18, bevelEnabled: false, curveSegments: 24 }).translate(0, VAULT.cy, -0.09));
  for (const z of RIBS_Z) root.add(b.mesh(ribGeo, beamM, [0, 0, z]));
  root.add(b.mesh(timber(b, -B, 0.2, 0.18), beamM, [0, ROOM.ridgeY - 0.15, B / 2], [0, Math.PI / 2, 0]));
  for (const s of [-1, 1]) root.add(b.mesh(timber(b, -B, 0.16, 0.2), beamM, [s * (W - 0.08), H - 0.08, B / 2], [0, Math.PI / 2, 0]));
  for (const s of [-1, 1]) for (const z of [-0.08, B + 0.08]) root.add(b.mesh(timber(b, H, 0.16, 0.16), beamM, [s * (W - 0.08), H / 2, z], [0, 0, Math.PI / 2]));
  // skirting
  for (const s of [-1, 1]) root.add(b.mesh(timber(b, -B, 0.04, 0.12), beamM, [s * (W - 0.02), 0.06, B / 2], [0, Math.PI / 2, 0]));
  root.add(b.mesh(timber(b, 2 * W, 0.04, 0.12), beamM, [0, 0.06, B + 0.02]));
  root.add(b.mesh(timber(b, dl + W, 0.04, 0.12), beamM, [(-W + dl) / 2, 0.06, -0.02]));
  root.add(b.mesh(timber(b, W - dr, 0.04, 0.12), beamM, [(W + dr) / 2, 0.06, -0.02]));

  // outside: siding on every wall (the wall's outer face, T out), corner posts, the snowy vault roof with eaves
  // the facade's arch and the side walls reach the roof's underside (no gap under the eaves)
  const EAVE = 0.26, outTop = arc(EAVE, 20, W + T), sideTop = VAULT.cy + Math.sqrt((VAULT.r + EAVE) ** 2 - (W + T) ** 2);
  add(shapeWall([[-W - T, -0.45], [dl, -0.45], [dl, DOOR.h], [dr, DOOR.h], [dr, -0.45], [W + T, -0.45], ...outTop], [], new THREE.Matrix4().makeTranslation(0, 0, T)), sideM, 'southFront');
  add(shapeWall([[-W - T, -0.45], [W + T, -0.45], ...outTop], [], new THREE.Matrix4().makeRotationY(Math.PI).premultiply(new THREE.Matrix4().makeTranslation(0, 0, B - T))), sideM, 'northBack');
  for (const s of [-1, 1]) {
    const m = s < 0
      ? new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(-W - T, 0, B - T))
      : new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(W + T, 0, T));
    const len = -B + 2 * T;
    // (the west face's window hole is mirrored by the turn: re-express it in that face's coordinates)
    const holes = s < 0 ? [rect(len - (-WINDOW.z0 + T), len - (-WINDOW.z1 + T), WINDOW.y0, WINDOW.y1)] : [];
    add(shapeWall([[0, -0.45], [len, -0.45], [len, sideTop], [0, sideTop]], holes, m), sideM, s < 0 ? 'westOutside' : 'eastOutside');
  }
  for (const s of [-1, 1]) for (const z of [T, B - T]) root.add(b.mesh(timber(b, H + 0.5, 0.2, 0.2), beamM, [s * (W + T), (H - 0.45) / 2, z], [0, 0, Math.PI / 2]));
  const roofM = b.std('roofSnow', { map: snowTex(b), rough: 1, kind: 'large', emissive: 0x5c6c9c, emissiveIntensity: 0.62 });
  add(barrel(0.32, 0.55, B - 0.55, W + 0.5, false), roofM, 'roof');
  add(barrel(0.26, 0.55, B - 0.55, W + 0.5, true), b.std('eaveUnder', { map: vaultTex(b), color: 0x8a6a5a, rough: 0.9, kind: 'large' }), 'roofUnder');
  for (const z of [0.55, B - 0.55]) root.add(b.mesh(b.geo('fascia8', () => new THREE.ExtrudeGeometry((() => { const sh = new THREE.Shape(), r1 = VAULT.r + 0.34, r0 = VAULT.r + 0.18, h2 = Math.asin((W + 0.5) / r1); sh.absarc(0, 0, r1, Math.PI / 2 - h2, Math.PI / 2 + h2, false); sh.absarc(0, 0, r0, Math.PI / 2 + h2, Math.PI / 2 - h2, true); return sh; })(), { depth: 0.08, bevelEnabled: false, curveSegments: 24 }).translate(0, VAULT.cy, -0.04)), beamM, [0, 0, z]));

  root.add(buildDoor(b));
  root.add(westWindow(b));
  return root;
}

/** The entrance door: jambs, head and threshold, and the plank leaf on its hinge pivot, held fully open (the
 *  demo keeps the entrance traversable without a door action). A wreath with a red bow on each face (the
 *  references show it outside in reference 7 and inside in references 2-4), iron straps and a brass lever. */
function buildDoor(b: Build): THREE.Group {
  const g = group('door');
  const beamM = b.std('beam', { map: beamTex(b), rough: 0.8 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const dl = DOOR.x - DOOR.halfW, dr = DOOR.x + DOOR.halfW, jd = DOOR.jambDepth;
  for (const x of [dl - 0.06, dr + 0.06]) g.add(b.mesh(timber(b, DOOR.h + 0.12, jd, 0.12), beamM, [x, (DOOR.h + 0.12) / 2, 0], [0, 0, Math.PI / 2]));
  g.add(b.mesh(timber(b, 2 * DOOR.halfW + 0.36, jd, 0.16), beamM, [DOOR.x, DOOR.h + 0.08, 0]));
  g.add(b.mesh(box, b.std('threshold', { color: 0x5a3a20, rough: 0.6 }), [DOOR.x, 0.012, 0], [0, 0, 0], [2 * DOOR.halfW, 0.025, jd]));
  const pivot = group('doorParts');
  const w = DOOR_HINGE_CONFIG.width, t = DOOR.leaf;
  const plank = b.std('doorPlank8', { map: wall8Tex(b), color: 0xc08a60, rough: 0.7 });
  pivot.add(b.mesh(box, plank, [0.01 + w / 2, DOOR.h / 2, t / 2], [0, 0, 0], [w, DOOR.h - 0.02, t]));
  // raised rails and stiles (reference 7's panelled plank door)
  const rail = b.std('doorRail8', { map: wall8Tex(b), color: 0xa87048, rough: 0.7 });
  for (const z of [-0.008, t + 0.008]) {
    for (const y of [0.1, 1.0, DOOR.h - 0.12]) pivot.add(b.mesh(box, rail, [0.01 + w / 2, y, z], [0, 0, 0], [w - 0.04, 0.12, 0.016]));
    for (const x of [0.07, w - 0.05]) pivot.add(b.mesh(box, rail, [x, DOOR.h / 2, z], [0, 0, 0], [0.1, DOOR.h - 0.1, 0.016]));
  }
  for (const y of [0.3, 1.05, DOOR.h - 0.32]) pivot.add(b.mesh(b.geo('hingeBarrel', () => new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8)), mats(b).brass, [0, y, t]));
  // brass lever handle and plate on both faces
  for (const s of [-1, 1]) {
    const z = s > 0 ? t + 0.02 : -0.02;
    pivot.add(b.mesh(box, mats(b).brass, [w - 0.09, 1.0, z], [0, 0, 0], [0.05, 0.16, 0.012]));
    pivot.add(b.mesh(box, mats(b).brass, [w - 0.15, 1.03, z + s * 0.03], [0, 0, 0], [0.13, 0.025, 0.025]));
  }
  b.inScope('door', () => buildWreath(b, pivot, [0.01 + w / 2, 1.45, t + 0.01], 0.24, 131));
  b.flush(pivot, 'door');
  // the inner wreath: built facing +z in a group turned half round (instanced parts in their own scope)
  const inner = group('innerWreath', [0.01 + w / 2, 0, -0.01], Math.PI);
  pivot.add(inner);
  b.inScope('doorIn', () => buildWreath(b, inner, [0, 1.45, 0], 0.24, 137));
  b.flush(inner, 'doorIn');
  mergeStatic(pivot, b.reg);
  pivot.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = (o as THREE.Mesh).material === plank; });
  pivot.name = 'doorPivot'; pivot.position.set(DOOR_HINGE[0], 0, DOOR_HINGE[1]);
  g.add(pivot);
  return g;
}

/** The west window (adapted from experiment 01's wall window): frame, glazing bars, sill, faint glass, velvet
 *  curtains with gold tiebacks and tassels, a fringed swag, a rod and bows (references 1, 2). */
function westWindow(b: Build): THREE.Group {
  const w = WINDOW.z1 - WINDOW.z0, y0 = WINDOW.y0, y1 = WINDOW.y1, cols = 4, rows = 3;
  const g = group('westWindow', [-ROOM.halfW, 0, (WINDOW.z0 + WINDOW.z1) / 2], Math.PI / 2);
  const frameM = b.std('windowFrame', { color: 0x5a3418, rough: 0.7 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const wy = y1 - y0, cy = (y0 + y1) / 2, T = ROOM.wallT;
  g.add(b.mesh(box, frameM, [0, y1 + 0.05, -T / 2 + 0.02], [0, 0, 0], [w + 0.2, 0.1, T + 0.2]));
  g.add(b.mesh(box, frameM, [0, y0 - 0.04, -T / 2 + 0.08], [0, 0, 0], [w + 0.3, 0.08, T + 0.34]));
  for (const x of [-w / 2 - 0.05, w / 2 + 0.05]) g.add(b.mesh(box, frameM, [x, cy, -T / 2 + 0.02], [0, 0, 0], [0.1, wy + 0.1, T + 0.2]));
  for (let i = 1; i < cols; i++) g.add(b.mesh(box, frameM, [-w / 2 + (w * i) / cols, cy, -T / 2], [0, 0, 0], [0.035, wy, 0.06]));
  for (let j = 1; j < rows; j++) g.add(b.mesh(box, frameM, [0, y0 + (wy * j) / rows, -T / 2], [0, 0, 0], [w, 0.035, 0.06]));
  const glass = new THREE.Mesh(b.geo('plane', () => new THREE.PlaneGeometry(1, 1)), b.std('windowGlass', { color: 0xbcd4ff, transparent: true, opacity: 0.1, rough: 0.1, side: THREE.DoubleSide }));
  glass.position.set(0, cy, -T / 2); glass.scale.set(w, wy, 1); glass.renderOrder = 3;
  g.add(glass);
  const curtainM = b.std('curtain', { map: velvetTex(b), rough: 0.65, kind: 'cloth', side: THREE.DoubleSide });
  const panel = b.geo('curtainPanel8', () => {
    const geo = new THREE.PlaneGeometry(0.62, 2.3, 16, 8), p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), pinch = 1 - 0.55 * Math.exp(-((v + 0.15) ** 2) * 6); p.setX(i, u * pinch); p.setZ(i, Math.sin(u * 32) * 0.035 + Math.sin(u * 11) * 0.02); }
    geo.computeVertexNormals(); return geo;
  });
  const fringe = b.std('fringeGold', { color: 0xe0a640, rough: 0.5, metal: 0.4 });
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.32);
    g.add(b.mesh(panel, curtainM, [x, 1.17, 0.12]));
    g.add(b.mesh(b.geo('tieback', () => new THREE.TorusGeometry(0.08, 0.018, 5, 10)), mats(b).gold, [x - s * 0.02, 1.05, 0.16]));
    g.add(b.mesh(b.geo('tassel', () => new THREE.ConeGeometry(0.03, 0.12, 6)), mats(b).gold, [x, 0.92, 0.2]));
  }
  const swag = new THREE.CatmullRomCurve3([[-w / 2 - 0.6, 2.36], [-w / 2 + 0.4, 2.12], [0, 2.04], [w / 2 - 0.4, 2.12], [w / 2 + 0.6, 2.36]].map(([x, y]) => new THREE.Vector3(x, y, 0.18)));
  g.add(b.mesh(b.reg.geometry(new THREE.TubeGeometry(swag, 24, 0.1, 6)), curtainM, [0, 0, 0]));
  for (let i = 0; i <= 18; i++) { const p = swag.getPointAt(i / 18); g.add(b.mesh(b.geo('fringeBead', () => new THREE.ConeGeometry(0.018, 0.08, 4)), fringe, [p.x, p.y - 0.12, p.z + 0.02], [Math.PI, 0, 0])); }
  g.add(b.mesh(b.geo('rod', () => new THREE.CylinderGeometry(0.025, 0.025, 1, 8)), mats(b).brass, [0, 2.3, 0.2], [0, 0, Math.PI / 2], [1, w + 1.4, 1]));
  for (const s of [-1, 1]) { const bw = bow(b, 0.32); bw.position.set(s * (w / 2 + 0.55), 2.28, 0.3); g.add(bw); }
  return g;
}
