// Christmas room experiment 01: the room shell. Plank floor, boarded timber walls (window opening on the
// left), a gabled boarded ceiling on three roof trusses with a ridge beam, the timber doorway the viewer
// starts behind (with its hall), the snowy window with red velvet curtains and a swag, and the night view
// (a lit village backdrop well outside the window, with falling snow between, so it shifts with the camera).
import * as THREE from 'three';
import { Build, group, seeded } from './core';
import { DOOR, ROOM, TRUSS_Z, WINDOW } from './layout';
import { beamTex, ceilingTex, floorTex, nightTex, velvetTex, wallTex } from './textures';
import { bow, mats } from './decor';

type P = readonly [number, number, number];
const TILE = 0.8; // metres per board texture tile

/** Quad from four corners (bottom-left, bottom-right, top-right, top-left as seen from its front). UVs are
 *  world-scaled (uScale x vScale tiles). */
export function quad(c: readonly [P, P, P, P], uScale: number, vScale: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, uScale, 0, uScale, vScale, 0, vScale], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

/** Flat wall from a 2D outline (with optional holes) in wall coordinates (u along the wall, v up), placed by
 *  a matrix; UVs in board tiles. */
function shapeWall(outline: [number, number][], holes: [number, number][][], place: THREE.Matrix4): THREE.BufferGeometry {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ShapeGeometry(s);
  const uv = g.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
  g.applyMatrix4(place);
  return g;
}

/** Timber box with grain running along its length (x) and texture tiles scaled to it. */
export function timber(b: Build, len: number, w: number, h: number): THREE.BufferGeometry {
  return b.geo(`timber-${len.toFixed(2)}-${w.toFixed(2)}-${h.toFixed(2)}`, () => {
    const g = new THREE.BoxGeometry(len, h, w);
    const uv = g.getAttribute('uv');
    for (let i = 8; i < 24; i++) uv.setX(i, uv.getX(i) * len / 0.6); // top, bottom, front, back faces
    return g;
  });
}

export function buildShell(b: Build): THREE.Group {
  const root = group('shell');
  const { halfW: W, backZ: B, wallH: H, ridgeY: R } = ROOM;
  const floorM = b.std('floor', { map: floorTex(b), rough: 0.7, kind: 'large' });
  const wallM = b.std('wall', { map: wallTex(b), rough: 0.85, kind: 'large' });
  const ceilM = b.std('ceiling', { map: ceilingTex(b), rough: 0.9, kind: 'large' });
  const beamM = b.std('beam', { map: beamTex(b), rough: 0.8 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, name: string, cast = false): THREE.Mesh => {
    const mesh = new THREE.Mesh(b.reg.geometry(g), m); mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = cast; root.add(mesh); return mesh;
  };

  // floor (room and hall), boards along z
  const fz1 = ROOM.hallZ;
  add(quad([[-W, 0, fz1], [W, 0, fz1], [W, 0, B], [-W, 0, B]], 2 * W / TILE, (fz1 - B) / TILE), floorM, 'floor');

  // back wall with its gable
  add(shapeWall([[-W, 0], [W, 0], [W, H], [0, R], [-W, H]], [], new THREE.Matrix4().makeTranslation(0, 0, B)), wallM, 'backWall');
  // left wall (window opening), right wall
  const L = -B;
  add(shapeWall([[0, 0], [L, 0], [L, H], [0, H]], [[[-WINDOW.z1, WINDOW.y0], [-WINDOW.z0, WINDOW.y0], [-WINDOW.z0, WINDOW.y1], [-WINDOW.z1, WINDOW.y1]]],
    new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(-W, 0, 0))), wallM, 'leftWall');
  add(shapeWall([[0, 0], [L, 0], [L, H], [0, H]], [], new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(W, 0, B))), wallM, 'rightWall');
  // front wall around the doorway (seen from the hall), up to the hall ceiling
  const D = DOOR.halfW + DOOR.postW, HC = 3.4;
  const front = add(shapeWall([[-W, 0], [-D, 0], [-D, DOOR.h + DOOR.lintelH], [D, DOOR.h + DOOR.lintelH], [D, 0], [W, 0], [W, HC], [-W, HC]], [], new THREE.Matrix4()), wallM, 'frontWall');
  front.material = b.std('wallDouble', { map: wallTex(b), rough: 0.85, kind: 'large', side: THREE.DoubleSide });
  // hall: side walls and a flat ceiling
  const hw = ROOM.hallHalfW;
  add(quad([[-hw, 0, fz1], [-hw, 0, 0], [-hw, HC, 0], [-hw, HC, fz1]], fz1 / TILE, HC / TILE), wallM, 'hallL');
  add(quad([[hw, 0, 0], [hw, 0, fz1], [hw, HC, fz1], [hw, HC, 0]], fz1 / TILE, HC / TILE), wallM, 'hallR');
  add(quad([[-hw, HC, 0], [hw, HC, 0], [hw, HC, fz1], [-hw, HC, fz1]], 2 * hw / TILE, fz1 / TILE), ceilM, 'hallCeiling');

  // gabled ceiling (boards along z)
  const slope = Math.hypot(W, R - H);
  add(quad([[-W, H, 0], [-W, H, B], [0, R, B], [0, R, 0]], -B / TILE, slope / TILE), ceilM, 'ceilingL');
  add(quad([[0, R, 0], [0, R, B], [W, H, B], [W, H, 0]], -B / TILE, slope / TILE), ceilM, 'ceilingR');

  // timber frame: wall plates, ridge, trusses, posts
  const pitch = Math.atan2(R - H, W);
  const beam = (g: THREE.BufferGeometry, p: P, r: P = [0, 0, 0]): void => { root.add(b.mesh(g, beamM, p, r)); };
  for (const x of [-W + 0.09, W - 0.09]) beam(timber(b, -B, 0.18, 0.2), [x, H - 0.1, B / 2], [0, Math.PI / 2, 0]);
  beam(timber(b, -B, 0.2, 0.22), [0, R - 0.12, B / 2], [0, Math.PI / 2, 0]);
  for (const z of TRUSS_Z) {
    beam(timber(b, 2 * W, 0.2, 0.22), [0, H + 0.02, z]);
    for (const s of [-1, 1]) {
      beam(timber(b, slope, 0.18, 0.2), [s * W / 2, (H + R) / 2 - 0.05, z], [0, 0, -s * pitch]);
      beam(timber(b, H, 0.2, 0.2), [s * (W - 0.11), H / 2, z], [0, 0, Math.PI / 2]); // wall post
      beam(timber(b, 0.9, 0.12, 0.14), [s * (W - 0.45), H - 0.3, z], [0, 0, -s * Math.PI / 4]); // knee brace
    }
    beam(timber(b, R - H, 0.16, 0.16), [0, (H + R) / 2, z], [0, 0, Math.PI / 2]); // king post
  }
  // doorway: posts and lintel, the room's front corner posts
  for (const s of [-1, 1]) beam(timber(b, DOOR.h + DOOR.lintelH, DOOR.postD, DOOR.postW), [s * (DOOR.halfW + DOOR.postW / 2), (DOOR.h + DOOR.lintelH) / 2, 0.02], [0, 0, Math.PI / 2]);
  beam(timber(b, 2 * (DOOR.halfW + DOOR.postW) + 0.24, DOOR.postD + 0.04, DOOR.lintelH), [0, DOOR.h + DOOR.lintelH / 2, 0.03]);
  for (const s of [-1, 1]) beam(timber(b, 0.34, 0.14, 0.14), [s * (DOOR.halfW - 0.1), DOOR.h - 0.1, 0.06], [0, 0, -s * Math.PI / 4]); // corner brackets
  // skirting
  for (const s of [-1, 1]) beam(timber(b, -B, 0.04, 0.12), [s * (W - 0.02), 0.06, B / 2], [0, Math.PI / 2, 0]);
  beam(timber(b, 2 * W, 0.04, 0.12), [0, 0.06, B + 0.02]);

  root.add(buildWindow(b));
  return root;
}

/** Window in the left wall: frame and glazing bars, sill, the night view and snow outside, curtains. */
function buildWindow(b: Build): THREE.Group {
  const g = group('window');
  const { z0, z1, y0, y1 } = WINDOW, x = -ROOM.halfW, wz = z1 - z0, wy = y1 - y0, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2;
  const frameM = b.std('windowFrame', { color: 0x5a3418, rough: 0.7 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  // jambs, head, sill, glazing bars (4 columns x 5 rows of panes)
  g.add(b.mesh(box, frameM, [x + 0.02, y1 + 0.05, cz], [0, 0, 0], [0.22, 0.1, wz + 0.2]));
  g.add(b.mesh(box, frameM, [x + 0.08, y0 - 0.04, cz], [0, 0, 0], [0.34, 0.08, wz + 0.3]));
  for (const z of [z0 - 0.05, z1 + 0.05]) g.add(b.mesh(box, frameM, [x + 0.02, cy, z], [0, 0, 0], [0.22, wy + 0.1, 0.1]));
  for (let i = 1; i < 4; i++) g.add(b.mesh(box, frameM, [x, cy, z0 + (wz * i) / 4], [0, 0, 0], [0.06, wy, 0.035]));
  for (let j = 1; j < 5; j++) g.add(b.mesh(box, frameM, [x, y0 + (wy * j) / 5, cz], [0, 0, 0], [0.06, 0.035, wz]));
  // frosted glass corners: a faint pane (cool, slightly reflective)
  const glass = new THREE.Mesh(b.geo('plane', () => new THREE.PlaneGeometry(1, 1)), b.std('windowGlass', { color: 0xbcd4ff, transparent: true, opacity: 0.12, rough: 0.1 }));
  glass.position.set(x - 0.01, cy, cz); glass.rotation.y = Math.PI / 2; glass.scale.set(wz, wy, 1); glass.renderOrder = 3;
  g.add(glass);
  // the night view: a large backdrop well outside the window (unlit; it glows in the dark room)
  const viewM = b.reg.material(new THREE.MeshBasicMaterial({ map: nightTex(b) }));
  const view = new THREE.Mesh(b.geo('plane', () => new THREE.PlaneGeometry(1, 1)), viewM);
  view.position.set(WINDOW.viewX, 1.75, cz); view.rotation.y = Math.PI / 2; view.scale.set(7.2, 5.4, 1); view.name = 'nightView';
  g.add(view);
  // snow outside (static flakes between window and backdrop; scene.ts drifts them)
  const rnd = seeded(91), pts: number[] = [];
  for (let i = 0; i < 260; i++) pts.push(-2.7 - rnd() * 1.6, rnd() * 3.6, z0 - 1.2 + rnd() * (wz + 2.4));
  const sg = b.reg.geometry(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const snow = new THREE.Points(sg, b.reg.material(new THREE.PointsMaterial({ color: 0xf4f8ff, size: 2, sizeAttenuation: false })));
  snow.name = 'snow'; snow.frustumCulled = false;
  g.add(snow);
  // curtains: two gathered velvet panels, a swag across the top, gold tiebacks
  const curtainM = b.std('curtain', { map: velvetTex(b), rough: 0.65, kind: 'cloth', side: THREE.DoubleSide });
  const panel = b.geo('curtainPanel', () => {
    const geo = new THREE.PlaneGeometry(0.6, 2.6, 16, 8);
    const p = geo.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), pinch = 1 - 0.55 * Math.exp(-((v + 0.2) ** 2) * 6); // gathered at the tieback
      p.setX(i, u * pinch); p.setZ(i, Math.sin(u * 32) * 0.035 + Math.sin(u * 11) * 0.02);
    }
    geo.computeVertexNormals();
    return geo;
  });
  for (const [z, s] of [[z0 - 0.32, 1], [z1 + 0.32, -1]] as const) {
    g.add(b.mesh(panel, curtainM, [x + 0.12, 1.33, z], [0, Math.PI / 2, 0], [1, 1, 1]));
    g.add(b.mesh(b.geo('tieback', () => new THREE.TorusGeometry(0.08, 0.018, 5, 10)), mats(b).gold, [x + 0.16, 1.15, z + s * 0.02], [0, Math.PI / 2, 0]));
    g.add(b.mesh(b.geo('tassel', () => new THREE.ConeGeometry(0.03, 0.12, 6)), mats(b).gold, [x + 0.2, 1.02, z], [0, 0, 0]));
  }
  // valance swag: a sagging roll across the top with gathered tails at both ends
  const swag = new THREE.CatmullRomCurve3([[z0 - 0.6, 2.62], [z0 + 0.4, 2.36], [cz, 2.28], [z1 - 0.4, 2.36], [z1 + 0.6, 2.62]].map(([z, y]) => new THREE.Vector3(x + 0.18, y, z)));
  g.add(b.mesh(b.reg.geometry(new THREE.TubeGeometry(swag, 24, 0.1, 6)), curtainM, [0, 0, 0]));
  g.add(b.mesh(b.geo('rod', () => new THREE.CylinderGeometry(0.025, 0.025, 1, 8)), mats(b).brass, [x + 0.2, 2.6, cz], [Math.PI / 2, 0, 0], [1, wz + 1.4, 1]));
  const top = bow(b, 0.32); top.position.set(x + 0.3, 2.5, cz); top.rotation.y = Math.PI / 2; g.add(top);
  return g;
}
