// Christmas room experiment 01: the room shell, completed on all sides in pass 3. It has:
// - a plank floor and boarded timber walls, with a gabled boarded ceiling on three trusses and a ridge beam;
// - an entrance wall with the plank door (pass 4: closed at the start, decorated, opened by one tap) and two
//   small windows, finished on both faces;
// - a covered porch outside the door;
// - the curtained left-wall window (the plan's labelled window), a window in the back wall behind the tree, and
//   night views outside every walled side (lit village backdrops well beyond the glass, so they shift with the
//   camera), with snow falling outside the left window;
// - skirting, wall plates and corner posts all round.
// The entrance wall, porch, back window and front windows are inferred areas (no image shows them).
import * as THREE from 'three';
import { Build, group, seeded } from './core';
import { BACK_WINDOW, DOOR, DOOR_HINGE, DOOR_HINGE_CONFIG, DOOR_WREATH, FRONT_WINDOWS, FRONT_WINDOW_Y, PORCH, ROOM, TRUSS_Z, WINDOW } from './layout';
import { beamTex, ceilingTex, floorTex, nightTex, velvetTex, wallTex } from './textures';
import { bow, mats } from './decor';
import { buildWreath } from './fireplace';
import { mergeStatic } from './merge';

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
  const wall2M = b.std('wallDouble', { map: wallTex(b), rough: 0.85, kind: 'large', side: THREE.DoubleSide });
  const ceilM = b.std('ceiling', { map: ceilingTex(b), rough: 0.9, kind: 'large' });
  const beamM = b.std('beam', { map: beamTex(b), rough: 0.8 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, name: string, cast = false): THREE.Mesh => {
    const mesh = new THREE.Mesh(b.reg.geometry(g), m); mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = cast; root.add(mesh); return mesh;
  };
  const rect = (x0: number, x1: number, y0: number, y1: number): [number, number][] => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];

  // floor (boards along z), porch boards, snow outside
  add(quad([[-W, 0, 0], [W, 0, 0], [W, 0, B], [-W, 0, B]], 2 * W / TILE, -B / TILE), floorM, 'floor');
  add(quad([[PORCH.x0, 0, PORCH.z1], [PORCH.x1, 0, PORCH.z1], [PORCH.x1, 0, 0], [PORCH.x0, 0, 0]], (PORCH.x1 - PORCH.x0) / TILE, PORCH.z1 / TILE), b.std('porchFloor', { map: floorTex(b), color: 0xb0a090, rough: 0.8, kind: 'large' }), 'porchFloor');
  add(quad([[-12, -0.04, 10], [12, -0.04, 10], [12, -0.04, -12], [-12, -0.04, -12]], 1, 1), b.std('snowGround', { color: 0xc8d4ec, rough: 1, kind: 'large' }), 'snowGround');

  // back wall (gable, window behind the tree); left wall (curtained window); right wall
  const bw = BACK_WINDOW;
  add(shapeWall([[-W, 0], [W, 0], [W, H], [0, R], [-W, H]], [rect(bw.x - bw.w / 2, bw.x + bw.w / 2, bw.y0, bw.y1)], new THREE.Matrix4().makeTranslation(0, 0, B)), wallM, 'backWall');
  const L = -B;
  add(shapeWall([[0, 0], [L, 0], [L, H], [0, H]], [rect(-WINDOW.z1, -WINDOW.z0, WINDOW.y0, WINDOW.y1)],
    new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(-W, 0, 0))), wallM, 'leftWall');
  add(shapeWall([[0, 0], [L, 0], [L, H], [0, H]], [], new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(W, 0, B))), wallM, 'rightWall');
  // entrance wall: door notch, two small windows, gable; both faces (interior and porch)
  const dl = DOOR.x - DOOR.halfW, dr = DOOR.x + DOOR.halfW, fy = FRONT_WINDOW_Y;
  add(shapeWall([[-W, 0], [dl, 0], [dl, DOOR.h], [dr, DOOR.h], [dr, 0], [W, 0], [W, H], [0, R], [-W, H]],
    FRONT_WINDOWS.map((w) => rect(w.x - w.w / 2, w.x + w.w / 2, fy.y0, fy.y1)), new THREE.Matrix4()), wall2M, 'entranceWall');

  // gabled ceiling (boards wall to ridge)
  const slope = Math.hypot(W, R - H);
  add(quad([[-W, H, 0], [-W, H, B], [0, R, B], [0, R, 0]], -B / TILE, slope / TILE), ceilM, 'ceilingL');
  add(quad([[0, R, 0], [0, R, B], [W, H, B], [W, H, 0]], -B / TILE, slope / TILE), ceilM, 'ceilingR');

  // timber frame: wall plates, ridge, trusses with wall posts and braces, corner posts, skirting
  const pitch = Math.atan2(R - H, W);
  const beam = (g: THREE.BufferGeometry, p: P, r: P = [0, 0, 0]): void => { root.add(b.mesh(g, beamM, p, r)); };
  for (const x of [-W + 0.09, W - 0.09]) beam(timber(b, -B, 0.18, 0.2), [x, H - 0.1, B / 2], [0, Math.PI / 2, 0]);
  for (const z of [-0.09, B + 0.09]) beam(timber(b, 2 * W, 0.18, 0.2), [0, H - 0.1, z]);
  beam(timber(b, -B, 0.2, 0.22), [0, R - 0.12, B / 2], [0, Math.PI / 2, 0]);
  for (const z of TRUSS_Z) {
    beam(timber(b, 2 * W, 0.2, 0.22), [0, H + 0.02, z]);
    for (const s of [-1, 1]) {
      beam(timber(b, slope, 0.18, 0.2), [s * W / 2, (H + R) / 2 - 0.05, z], [0, 0, -s * pitch]);
      beam(timber(b, H, 0.2, 0.2), [s * (W - 0.11), H / 2, z], [0, 0, Math.PI / 2]);
      beam(timber(b, 0.9, 0.12, 0.14), [s * (W - 0.45), H - 0.3, z], [0, 0, -s * Math.PI / 4]);
    }
    beam(timber(b, R - H, 0.16, 0.16), [0, (H + R) / 2, z], [0, 0, Math.PI / 2]);
  }
  for (const x of [-W + 0.1, W - 0.1]) for (const z of [-0.1, B + 0.1]) beam(timber(b, H, 0.2, 0.2), [x, H / 2, z], [0, 0, Math.PI / 2]);
  for (const s of [-1, 1]) beam(timber(b, -B, 0.04, 0.12), [s * (W - 0.02), 0.06, B / 2], [0, Math.PI / 2, 0]);
  beam(timber(b, 2 * W, 0.04, 0.12), [0, 0.06, B + 0.02]);
  beam(timber(b, dl + W, 0.04, 0.12), [(-W + dl) / 2, 0.06, -0.02]);
  beam(timber(b, W - dr, 0.04, 0.12), [(W + dr) / 2, 0.06, -0.02]);

  root.add(buildDoor(b), buildPorch(b));
  // windows: left (curtained, the plan's window), back (behind the tree), entrance wall (two small)
  root.add(wallWindow(b, 'leftWindow', [-W, (WINDOW.z0 + WINDOW.z1) / 2], Math.PI / 2, WINDOW.z1 - WINDOW.z0, WINDOW.y0, WINDOW.y1, 4, 5, true));
  root.add(wallWindow(b, 'backWindow', [bw.x, B], 0, bw.w, bw.y0, bw.y1, 2, 3, false));
  FRONT_WINDOWS.forEach((w, i) => root.add(wallWindow(b, `frontWindow${i}`, [w.x, 0], Math.PI, w.w, fy.y0, fy.y1, 2, 2, false)));
  root.add(nightViews(b));
  return root;
}

/** The entrance door (pass 4): timber jambs and head, threshold, and the plank leaf, built closed on a pivot
 *  at the hinge axis (the left jamb's inner edge, at the jamb's interior face). Everything mounted on the door
 *  (iron straps, ring handles, the wreath and its red ribbon) is parented to the pivot and turns with it; the
 *  scene opens it through the reusable HingedDoor (src/components/hinged-door). */
function buildDoor(b: Build): THREE.Group {
  const g = group('door');
  const beamM = b.std('beam', { map: beamTex(b), rough: 0.8 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const dl = DOOR.x - DOOR.halfW, dr = DOOR.x + DOOR.halfW, jd = DOOR.jambDepth;
  for (const x of [dl - 0.06, dr + 0.06]) g.add(b.mesh(timber(b, DOOR.h + 0.12, jd, 0.12), beamM, [x, (DOOR.h + 0.12) / 2, 0], [0, 0, Math.PI / 2]));
  g.add(b.mesh(timber(b, 2 * DOOR.halfW + 0.36, jd, 0.16), beamM, [DOOR.x, DOOR.h + 0.08, 0]));
  g.add(b.mesh(box, b.std('threshold', { color: 0x5a3a20, rough: 0.6 }), [DOOR.x, 0.012, 0], [0, 0, 0], [2 * DOOR.halfW, 0.025, jd]));
  // pivot on the hinge axis; the leaf's interior face lies on the axis plane, its outer face towards the porch
  // (built at the origin and merged per material in its own frame, then named and placed: the room's static
  // batching leaves it alone, so the door costs a handful of draw calls, not one per part)
  const pivot = group('doorParts');
  const w = DOOR_HINGE_CONFIG.width, t = DOOR.leaf, zc = t / 2, outer = t;
  const plank = b.std('doorPlank', { map: wallTex(b), color: 0x9a6a44, rough: 0.7 });
  pivot.add(b.mesh(box, plank, [0.01 + w / 2, DOOR.h / 2, zc], [0, 0, 0], [w, DOOR.h - 0.02, t]));
  const iron = b.std('iron', { color: 0x1e1a18, rough: 0.5, metal: 0.6 });
  for (const y of [0.35, DOOR.h - 0.4]) for (const z of [-0.006, outer + 0.006]) pivot.add(b.mesh(box, iron, [0.01 + w * 0.36, y, z], [0, 0, 0], [w * 0.7, 0.05, 0.01]));
  for (const y of [0.3, DOOR.h - 0.35]) pivot.add(b.mesh(b.geo('hingeBarrel', () => new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8)), iron, [0, y, 0]));
  for (const z of [-0.04, outer + 0.04]) pivot.add(b.mesh(b.geo('ring', () => new THREE.TorusGeometry(1, 0.22, 5, 12)), mats(b).brass, [w - 0.1, 1.0, z], [0, 0, 0], 0.045));
  // the door's outer face: a red ribbon from the top rail down to a wreath with warm lights and a bow
  const cx = 0.01 + w / 2, wr = DOOR_WREATH;
  pivot.add(b.mesh(box, mats(b).velvet, [cx, (wr.y + wr.r + DOOR.h) / 2, outer + 0.008], [0, 0, 0], [0.07, DOOR.h - wr.y - wr.r, 0.012]));
  b.inScope('door', () => buildWreath(b, pivot, [cx, wr.y, outer], wr.r, 131));
  b.flush(pivot, 'door');
  mergeStatic(pivot, b.reg);
  // only the plank leaf casts a shadow (the fire's spot reaches the door; straps, wreath and ribbon add calls for
  // no visible shadow)
  pivot.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = (o as THREE.Mesh).material === plank; });
  pivot.name = 'doorPivot'; pivot.position.set(DOOR_HINGE[0], 0, DOOR_HINGE[1]);
  g.add(pivot);
  return g;
}

/** Covered porch outside the door: two posts, a beam, a sloping boarded roof, and a step down to the snow. */
function buildPorch(b: Build): THREE.Group {
  const g = group('porch');
  const beamM = b.std('beam', { map: beamTex(b), rough: 0.8 });
  const { x0, x1, z1, roofY } = PORCH;
  for (const x of [x0 + 0.09, x1 - 0.09]) g.add(b.mesh(timber(b, roofY, 0.16, 0.16), beamM, [x, roofY / 2, z1 - 0.09], [0, 0, Math.PI / 2]));
  g.add(b.mesh(timber(b, x1 - x0 + 0.3, 0.18, 0.2), beamM, [(x0 + x1) / 2, roofY, z1 - 0.09]));
  const top = 2.95;
  const roof = new THREE.Mesh(b.reg.geometry(quad([[x0 - 0.25, top, 0], [x1 + 0.25, top, 0], [x1 + 0.25, roofY + 0.08, z1 + 0.3], [x0 - 0.25, roofY + 0.08, z1 + 0.3]], (x1 - x0 + 0.5) / TILE, (z1 + 0.3) / TILE)), b.std('ceilingDouble', { map: ceilingTex(b), rough: 0.9, kind: 'large', side: THREE.DoubleSide }));
  roof.name = 'porchRoof'; roof.receiveShadow = true; g.add(roof);
  g.add(b.mesh(b.geo('box', () => new THREE.BoxGeometry(1, 1, 1)), b.std('porchFloor', { map: floorTex(b), color: 0xb0a090, rough: 0.8, kind: 'large' }), [(x0 + x1) / 2, -0.03, z1 + 0.18], [0, 0, 0], [x1 - x0, 0.06, 0.36]));
  return g;
}

/** A window in a wall. Local frame: u along +x, interior towards +z, glass at z = 0; placed at `at` (x, z) and
 *  turned by rotY. Frame, glazing bars, sill, faint glass; optionally velvet curtains with a swag and a bow. */
function wallWindow(b: Build, name: string, at: readonly [number, number], rotY: number, w: number, y0: number, y1: number, cols: number, rows: number, curtains: boolean): THREE.Group {
  const g = group(name, [at[0], 0, at[1]], rotY);
  const frameM = b.std('windowFrame', { color: 0x5a3418, rough: 0.7 });
  const box = b.geo('box', () => new THREE.BoxGeometry(1, 1, 1));
  const wy = y1 - y0, cy = (y0 + y1) / 2;
  g.add(b.mesh(box, frameM, [0, y1 + 0.05, 0.02], [0, 0, 0], [w + 0.2, 0.1, 0.22]));
  g.add(b.mesh(box, frameM, [0, y0 - 0.04, 0.08], [0, 0, 0], [w + 0.3, 0.08, 0.34]));
  for (const x of [-w / 2 - 0.05, w / 2 + 0.05]) g.add(b.mesh(box, frameM, [x, cy, 0.02], [0, 0, 0], [0.1, wy + 0.1, 0.22]));
  for (let i = 1; i < cols; i++) g.add(b.mesh(box, frameM, [-w / 2 + (w * i) / cols, cy, 0], [0, 0, 0], [0.035, wy, 0.06]));
  for (let j = 1; j < rows; j++) g.add(b.mesh(box, frameM, [0, y0 + (wy * j) / rows, 0], [0, 0, 0], [w, 0.035, 0.06]));
  const glass = new THREE.Mesh(b.geo('plane', () => new THREE.PlaneGeometry(1, 1)), b.std('windowGlass', { color: 0xbcd4ff, transparent: true, opacity: 0.12, rough: 0.1, side: THREE.DoubleSide }));
  glass.position.set(0, cy, -0.01); glass.scale.set(w, wy, 1); glass.renderOrder = 3;
  g.add(glass);
  if (!curtains) return g;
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
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.32);
    g.add(b.mesh(panel, curtainM, [x, 1.33, 0.12]));
    g.add(b.mesh(b.geo('tieback', () => new THREE.TorusGeometry(0.08, 0.018, 5, 10)), mats(b).gold, [x - s * 0.02, 1.15, 0.16]));
    g.add(b.mesh(b.geo('tassel', () => new THREE.ConeGeometry(0.03, 0.12, 6)), mats(b).gold, [x, 1.02, 0.2]));
  }
  const swag = new THREE.CatmullRomCurve3([[-w / 2 - 0.6, 2.62], [-w / 2 + 0.4, 2.36], [0, 2.28], [w / 2 - 0.4, 2.36], [w / 2 + 0.6, 2.62]].map(([x, y]) => new THREE.Vector3(x, y, 0.18)));
  g.add(b.mesh(b.reg.geometry(new THREE.TubeGeometry(swag, 24, 0.1, 6)), curtainM, [0, 0, 0]));
  g.add(b.mesh(b.geo('rod', () => new THREE.CylinderGeometry(0.025, 0.025, 1, 8)), mats(b).brass, [0, 2.6, 0.2], [0, 0, Math.PI / 2], [1, w + 1.4, 1]));
  const top = bow(b, 0.32); top.position.set(0, 2.5, 0.3); g.add(top);
  return g;
}

/** Night views: unlit village backdrops well outside the left, back and entrance walls, and snow falling
 *  outside the left window (scene.ts drifts it). */
function nightViews(b: Build): THREE.Group {
  const g = group('nightViews');
  const viewM = b.reg.material(new THREE.MeshBasicMaterial({ map: nightTex(b) }));
  const plane = b.geo('plane', () => new THREE.PlaneGeometry(1, 1));
  const view = (p: P, ry: number, sx: number, sy: number, name: string): void => { const m = new THREE.Mesh(plane, viewM); m.position.set(...p); m.rotation.y = ry; m.scale.set(sx, sy, 1); m.name = name; g.add(m); };
  view([WINDOW.viewX, 1.75, (WINDOW.z0 + WINDOW.z1) / 2], Math.PI / 2, 7.5, 5.4, 'nightViewLeft');
  view([BACK_WINDOW.x, 1.8, ROOM.backZ - 1.9], 0, 6, 4.6, 'nightViewBack');
  view([0, 1.9, 4.6], Math.PI, 13, 6, 'nightViewFront');
  const rnd = seeded(91), pts: number[] = [], wz = WINDOW.z1 - WINDOW.z0;
  for (let i = 0; i < 260; i++) pts.push(-2.7 - rnd() * 1.6, rnd() * 3.6, WINDOW.z0 - 1.2 + rnd() * (wz + 2.4));
  const sg = b.reg.geometry(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const snow = new THREE.Points(sg, b.reg.material(new THREE.PointsMaterial({ color: 0xf4f8ff, size: 2, sizeAttenuation: false })));
  snow.name = 'snow'; snow.frustumCulled = false;
  g.add(snow);
  return g;
}
