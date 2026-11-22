// Merry Christmas template: the one continuous space (clarifications report: covered porch, inward-opening
// front door, living room; no cuts, no separate destinations). Assembled from the shared Christmas kit
// (walls, panels, cornice, ceiling, floor, tree, skirt, gifts, wreath, garlands, corner bows, lanterns) and
// this template's pieces (parts-room.ts, parts-porch.ts, gift.ts) at the positions in plan.ts.
//
// Static decoration is batched after assembly (fewer draw calls); the door, poker, selected gift, fire,
// candles, balloons and snow stay separate because the journey moves or animates them. Every placed
// component's bounds are recorded before batching for the clearance checks.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import { kitMaterials } from '../../christmas/materials';
import { ARCH, buildWall, buildPanel, buildCornice, ceiling, floorSection } from '../../christmas/architecture';
import { christmasTree } from '../../christmas/tree';
import { wreath, buildGarlandPath } from '../../christmas/greenery';
import { buildGift, GIFT_VARIANTS, garlandCorner, lanternDecor, treeSkirt, type GiftOpts } from '../../christmas/decor';
import { batchStatic, type BatchReport } from '../../christmas/batch';
import { fixedMat } from './paint';
import { wallBoards, ceilingBoards, floorBoards, festiveRugTexture } from './parts-surfaces';
import {
  ROOM, WALL_T, DOOR, WINDOW, FIREPLACE, BREAST_FRONT, HEARTH_FRONT, POKER, CUSHION, TREE, GIFT, SOFA, ARMCHAIR, TABLE, RUG,
  FLOOR_LAMP, BASKET, ENTRY_RUG, WINDOW_SEAT, POINSETTIA, BALLOONS, STOOL, CHANDELIER, GIFT_REST, BOOKSHELF, ROCKING_HORSE,
} from './plan';
import { garlandAccents, windowSeat, nutcracker, rockingHorse, bunting, hangingOrnament, bookshelf, tableDressing, treeDressing, hollyPillow } from './parts-festive';
import { footstool, chandelier, santaFigure, bellCluster, giftStack } from './parts-decor';
import {
  fireplace, poker as makePoker, pokerStand, sofa as makeSofa, cushion, blanket, floorCushion, coffeeTable, pillarCandle,
  firewoodBasket, upholstery, stocking, mantelVillage, floorLamp, curtain, bigWindow, poinsettia, teddyBear, santaBalloon, wallPainting, type Fire, type Piece,
} from './parts-room';
import { frontDoor, porch, exterior, windowView, bigBow, gardenOutside } from './parts-porch';
import { SelectedGift } from './gift';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

export interface Placed { id: string; label: string; object: THREE.Object3D; bounds?: THREE.Box3; area: 'room' | 'porch' | 'outside' }

export interface MerrySet {
  root: THREE.Group;
  placed: Placed[];
  door: ReturnType<typeof frontDoor>;
  fire: Fire;
  /** The poker (moved by the journey) and where it rests on its stand (world). */
  poker: THREE.Group;
  pokerRest: { pos: THREE.Vector3; q: THREE.Quaternion };
  gift: SelectedGift;
  /** The fireside floor cushion (the journey hides it while the guest sits on it). */
  seatCushion: THREE.Object3D;
  /** Where the selected gift rests (world, on its base present). */
  giftRest: { pos: THREE.Vector3; q: THREE.Quaternion };
  porchLanterns: THREE.Vector3[];
  /** Tree bulbs (for the twinkle). */
  treeBulbs: THREE.InstancedMesh[];
  batch: BatchReport;
  /** Show or skip the room interior (skipped on the porch while the door is fully closed). */
  setInteriorVisible(v: boolean): void;
  tick(time: number): void;
}

type Wall = 'back' | 'front' | 'left' | 'right';
/** Put an object on a wall's room face: `along` runs along the wall (world x for back/front, world z for
 *  left/right), `out` is the distance from the face into the room; the object's +z faces the room. */
function onWall(o: THREE.Object3D, wall: Wall, along: number, y: number, out = 0): THREE.Object3D {
  switch (wall) {
    case 'back': o.position.set(along, y, ROOM.z0 + out); o.rotation.y = 0; break;
    case 'front': o.position.set(along, y, ROOM.z1 - out); o.rotation.y = Math.PI; break;
    case 'left': o.position.set(ROOM.x0 + out, y, along); o.rotation.y = Math.PI / 2; break;
    case 'right': o.position.set(ROOM.x1 - out, y, along); o.rotation.y = -Math.PI / 2; break;
  }
  return o;
}

export function buildMerrySet(kit: Kit): MerrySet {
  const root = new THREE.Group(); root.name = 'merryChristmasSet';
  const placed: Placed[] = [];
  const ticking: Piece[] = [];
  const keep = new Set<THREE.Object3D>(); // not batched
  const add = (id: string, label: string, o: THREE.Object3D, area: Placed['area'] = 'room'): THREE.Object3D => { root.add(o); placed.push({ id, label, object: o, area }); return o; };
  const m = kitMaterials(kit);
  const t = WALL_T, H = ROOM.h, W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;

  // ---------------------------------------------------------------- shell
  const floor = floorSection.build(kit, { w: W + 2 * t, d: D + 2 * t });
  { const fb = floorBoards(kit, W + 2 * t, D + 2 * t); floor.group.traverse((o) => { if (o.name === 'floorSlab') (o as THREE.Mesh).material = fb; }); }
  add('floor', 'Floor', floor.group);
  const back = buildWall(kit, W, H, t, [], true); back.position.set(0, 0, ROOM.z0 - t / 2); add('wall-back', 'Back wall', back);
  const front = buildWall(kit, W, H, t, [{ x: -DOOR.x, w: DOOR.w + 0.05, bottom: 0, top: DOOR.h + 0.025 }], true);
  front.position.set(0, 0, ROOM.z1 + t / 2); front.rotation.y = Math.PI; add('wall-front', 'Front wall + doorway', front);
  const left = buildWall(kit, D + 2 * t, H, t, [{ x: -WINDOW.z, w: WINDOW.w + 0.04, bottom: WINDOW.sill, top: WINDOW.sill + WINDOW.h + 0.02 }], true, { start: t, end: t, buttStart: true });
  left.position.set(ROOM.x0 - t / 2, 0, 0); left.rotation.y = Math.PI / 2; add('wall-left', 'Left wall + window', left);
  const right = buildWall(kit, D + 2 * t, H, t, [], true, { start: t, end: t, buttStart: true });
  right.position.set(ROOM.x1 + t / 2, 0, 0); right.rotation.y = -Math.PI / 2; add('wall-right', 'Right wall', right);
  // warm plank boarding above the wainscot (the reference room's wood walls), replacing the plain plaster
  for (const [wall, len] of [[back, W], [front, W], [left, D + 2 * t], [right, D + 2 * t]] as const) {
    const planks = wallBoards(kit, len, H);
    wall.traverse((o) => { const me = o as THREE.Mesh; if (me.isMesh && !Array.isArray(me.material) && me.material.userData.pattern === 'plaster') me.material = planks; });
  }
  {
    // warm board ceiling between the beams (visual refinement: the plaster read as a flat lavender-grey band)
    const cg = ceiling.build(kit, { w: W + 2 * t, d: D + 2 * t, h: H, beams: 4, beamLen: W + t }).group;
    const boards = ceilingBoards(kit, W + 2 * t, D + 2 * t);
    cg.traverse((o) => { if (o.name === 'ceilingSlab') (o as THREE.Mesh).material = boards; });
    add('ceiling', 'Ceiling boards + beams', cg);
  }
  // wainscot: cranberry panels in walnut frames below the dado rail (the approved environment's panels)
  const panels = new THREE.Group(); panels.name = 'panels';
  const LOW = { y0: 0.16, y1: 0.86 };
  const ex = ROOM.x1 - 0.08, ez = ROOM.z1 - 0.08, fpx = FIREPLACE.breastW / 2 + 0.08;
  const spans: [Wall, number, number][] = [
    ['back', -ex, -fpx], ['back', fpx, ex],
    ['front', -ex, DOOR.x - DOOR.w / 2 - 0.16], ['front', DOOR.x + DOOR.w / 2 + 0.16, ex],
    ['right', -ez, ez],
    ['left', -ez, WINDOW.z - WINDOW.w / 2 - 0.14], ['left', WINDOW.z + WINDOW.w / 2 + 0.14, ez],
  ];
  for (const [wall, a, b] of spans) {
    // left/front walls run the other way along their local x: mirror the span centre for placement
    const p = buildPanel(kit, b - a, LOW.y1 - LOW.y0);
    onWall(p, wall, (a + b) / 2, LOW.y0, 0.001);
    panels.add(p);
  }
  add('panels', 'Wainscot panels', panels);
  const cornices = new THREE.Group(); cornices.name = 'cornices';
  for (const [wall, len] of [['back', W], ['front', W], ['left', D - 0.004], ['right', D - 0.004]] as const) { const c = buildCornice(kit, len, H); onWall(c, wall, 0, 0); cornices.add(c); }
  add('cornices', 'Ivory cornice', cornices);

  // ---------------------------------------------------------------- front door, porch, outside
  const door = frontDoor(kit);
  door.group.position.set(DOOR.x, 0, ROOM.z1 + t / 2);
  add('door', 'Front door', door.group); keep.add(door.group);
  const pr = porch(kit); add('porch', 'Covered porch', pr.group, 'porch'); ticking.push(pr);
  const porchLanterns = pr.group.userData.lanterns as THREE.Vector3[];
  add('exterior', 'Snowy night outside', exterior(kit), 'outside');
  const view = windowView(kit, 12, 7.5); view.position.set(ROOM.x0 - 4.5, 1.2, WINDOW.z); add('window-view', 'View through the window', view, 'outside');
  add('garden', 'Fence and bushes outside the window', gardenOutside(kit, ROOM.x0 - WALL_T, WINDOW.z), 'outside'); // low enough that the sill's sight line meets the bushes
  // the exterior shell of the house walls (seen from the porch sides) uses the walls themselves

  // ---------------------------------------------------------------- window, curtains, greenery
  const win = bigWindow(kit, WINDOW.w, WINDOW.h, t);
  win.position.set(ROOM.x0 - t / 2, WINDOW.sill, WINDOW.z); win.rotation.y = Math.PI / 2;
  add('window', 'Large window', win);
  for (const s of [-1, 1] as const) {
    const c = curtain(kit, 0.55, WINDOW.h + 0.45, s > 0 ? 1 : -1);
    onWall(c, 'left', WINDOW.z + s * (WINDOW.w / 2 + 0.2), WINDOW.sill + WINDOW.h + 0.2, 0.0);
    add(`curtain-${s}`, 'Velvet curtain', c);
  }
  {
    const wf = new THREE.Group(); wf.name = 'windowGreenery';
    const hx = WINDOW.w / 2 + 0.25, y = WINDOW.sill + WINDOW.h + 0.3, z = 0.1;
    const wpts = [V(-hx, y, z), V(0, y - 0.07, z), V(hx, y, z)];
    wf.add(buildGarlandPath(kit, wpts, { lightSpacing: 0.085 }).group);
    wf.add(garlandAccents(kit, wpts, V(0, 0, 1), 0.3));
    for (const sx of [-1, 1]) { const c = garlandCorner.build(kit); c.group.position.set(sx * hx, y, z - 0.03); wf.add(c.group); }
    const b = bigBow(kit, 1.1); b.position.set(0, y - 0.04, z + 0.06); wf.add(b);
    onWall(wf, 'left', WINDOW.z, 0, 0);
    add('window-greenery', 'Window greenery', wf);
  }

  // ---------------------------------------------------------------- fireplace and mantel
  const fp = fireplace(kit, H);
  fp.group.position.set(FIREPLACE.x, 0, ROOM.z0);
  add('fireplace', 'Stone fireplace', fp.group); ticking.push(fp);
  keep.add(fp.fire.group);
  const mantelZ = BREAST_FRONT + FIREPLACE.mantel.d - 0.03, mantelTop = FIREPLACE.mantel.y;
  {
    const wr = wreath.build(kit, { d: 0.62 });
    wr.group.position.set(0, 1.92, BREAST_FRONT + 0.004);
    add('wreath-fire', 'Wreath over the fireplace', wr.group);
    const mg = new THREE.Group(); mg.name = 'mantelGarland';
    const gx = FIREPLACE.mantel.w / 2 + 0.04, gz = mantelZ + 0.04;
    const mpts = [V(-gx, mantelTop + 0.02, gz - 0.06), V(-gx * 0.5, mantelTop - 0.07, gz), V(0, mantelTop - 0.03, gz), V(gx * 0.5, mantelTop - 0.07, gz), V(gx, mantelTop + 0.02, gz - 0.06)];
    mg.add(buildGarlandPath(kit, mpts, { lightSpacing: 0.08 }).group);
    mg.add(garlandAccents(kit, mpts, V(0, 0, 1), 0.24));
    for (const sx of [-1, 1]) {
      mg.add(buildGarlandPath(kit, [V(sx * gx, mantelTop + 0.02, gz - 0.06), V(sx * (gx + 0.02), mantelTop - 0.3, gz - 0.06), V(sx * gx, mantelTop - 0.6, gz - 0.06)], { lightSpacing: 0.08, taperEnd: 0.5 }).group);
      const b = bigBow(kit, 0.9); b.position.set(sx * gx, mantelTop + 0.02, gz + 0.04); mg.add(b);
    }
    add('mantel-garland', 'Mantel garland with lights', mg);
    // stockings hang from the mantel's front edge
    // five stockings along the mantel's front edge (the centre stays clear above the firebox opening)
    [-0.8, -0.6, -0.4, 0.5, 0.74].forEach((x, i) => { const s = stocking(kit, i % 2); s.position.set(x, mantelTop - FIREPLACE.mantel.t, mantelZ - 0.01); add(`stocking-${i}`, 'Knitted stocking', s); });
    // brass bell clusters at the garland's swag points, miniature Santas on the shelf ends
    for (const x of [-0.47, 0.47]) { const b = bellCluster(kit, 1.1); b.position.set(x, mantelTop - 0.08, mantelZ + 0.06); add(`bells-${x}`, 'Brass bells', b); }
    for (const [x, r, c] of [[-0.8, 0.25, 'berry'], [0.82, -0.25, 'giftA']] as const) { const f = nutcracker(kit, 1.1, c); f.position.set(x, mantelTop, BREAST_FRONT + 0.1); f.rotation.y = r; add(`nutcracker-${x}`, 'Nutcracker', f); }
    // bunting across the chimney breast above the wreath
    add('bunting', 'Bunting', bunting(kit, V(-0.74, 2.42, BREAST_FRONT + 0.02), V(0.74, 2.42, BREAST_FRONT + 0.02), 11, 0.1));
    // miniature village in the middle of the shelf, candles and lanterns at the ends
    const v = mantelVillage(kit); v.position.set(0, mantelTop, BREAST_FRONT + 0.1); add('village', 'Miniature village', v);
    for (const [x, h] of [[-0.64, 0.14], [-0.52, 0.1], [0.54, 0.1], [0.66, 0.14]] as const) { const c = pillarCandle(kit, h, 0.03, x * 7); c.group.position.set(x, mantelTop, BREAST_FRONT + 0.1); add(`mantel-candle-${x}`, 'Pillar candle', c.group); ticking.push(c); }
    const lan = lanternDecor.build(kit); lan.group.scale.setScalar(1.7); lan.group.position.set(-0.6, FIREPLACE.hearth.h, HEARTH_FRONT - 0.12); add('hearth-lantern', 'Lantern on the hearth', lan.group); ticking.push({ group: lan.group, tick: lan.tick });
    { const l2 = lanternDecor.build(kit); l2.group.scale.setScalar(1.7); l2.group.position.set(0.62, FIREPLACE.hearth.h, HEARTH_FRONT - 0.12); add('hearth-lantern-2', 'Lantern on the hearth', l2.group); ticking.push({ group: l2.group, tick: l2.tick }); }
  }
  // poker leaning in its low stand just right of the fireside seat (within the seated reach)
  const stand = pokerStand(kit);
  stand.group.position.set(POKER.x, 0, POKER.z);
  add('poker-stand', 'Poker stand', stand.group);
  const poker = makePoker(kit);
  const pokerRest = { pos: stand.cradle.clone().add(stand.group.position), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, POKER.lean)) }; // leaning away from the seat (+x)
  poker.position.copy(pokerRest.pos); poker.quaternion.copy(pokerRest.q);
  add('poker', 'Fire poker', poker); keep.add(poker);
  const basket = firewoodBasket(kit); basket.position.set(BASKET.x, 0, BASKET.z); add('basket', 'Firewood basket', basket);
  const fc = floorCushion(kit, CUSHION.r, CUSHION.h); fc.position.set(CUSHION.x, 0, CUSHION.z); add('floor-cushion', 'Fireside floor cushion', fc); keep.add(fc); // hidden once the guest sits on it (stands in for the body that would cover it)

  // ---------------------------------------------------------------- tree, gifts, the selected gift
  add('skirt', 'Velvet tree skirt', (() => { const s = treeSkirt.build(kit, { r: TREE.r + 0.2 }); s.group.position.set(TREE.x, 0, TREE.z); return s.group; })());
  const tree = christmasTree.build(kit, { h: TREE.h, r: TREE.r });
  tree.group.position.set(TREE.x, 0, TREE.z); tree.group.rotation.y = 0.6;
  add('tree', 'Christmas tree', tree.group);
  // tree shimmer (art pass, measured: e2e note in docs/reviews/MERRY-CHRISTMAS.md): the shared tree's champagne
  // bead garland is sub-pixel at 270 art pixels and flickers as the camera moves; the swagged satin ribbon of
  // the dressing takes its place in this template (5 % less sub-pixel change over the tree; the shared tree and
  // earlier templates are unchanged)
  { const beads: THREE.Object3D[] = []; tree.group.traverse((o) => { if (o.name === 'beadGarland') beads.push(o); }); for (const b of beads) b.removeFromParent(); }
  { const dr = treeDressing(kit, TREE.h, TREE.r); dr.position.set(TREE.x, 0, TREE.z); dr.rotation.y = 0.6; add('tree-dressing', 'Tree ribbon, bows, large baubles, candy canes, topper', dr); }
  // about ten distinct wrapped gifts in three deliberate stacks and a few singles round the skirt (varied
  // heights and papers; the selected gift sits apart on its footstool, so it stays distinguishable)
  // papers rebalanced toward cranberry, evergreen and gold (visual refinement: the two front stacks were mostly
  // ivory and read pale beside the tree); ivory stays on a few boxes as the accent
  const V2: typeof GIFT_VARIANTS = {
    ...GIFT_VARIANTS,
    big: { ...GIFT_VARIANTS.big, wrap: { mask: 'diamonds', base: 'giftB', second: 'card', third: 'metal', tile: 0.15 } },
    cube: { ...GIFT_VARIANTS.cube, wrap: { mask: 'stars', base: 'giftA', second: 'metal', third: 'metal', tile: 0.09 } },
  };
  const stacks: [string, { o: GiftOpts; dx?: number; dz?: number; rot?: number }[], number, number, number][] = [
    ['stack-front', [{ o: V2.big }, { o: V2.cube, dx: 0.02, rot: 0.35 }, { o: V2.tiny, dx: -0.03, rot: -0.3 }], TREE.x + 0.62, TREE.z + 0.55, 0.3],
    ['stack-wall', [{ o: V2.long }, { o: V2.flat, rot: 0.2 }, { o: V2.small, dx: 0.05, rot: 0.6 }], TREE.x - 0.45, TREE.z + 0.62, 1.2],
    ['stack-back', [{ o: { ...V2.cube, w: 0.26, h: 0.24, d: 0.26 } }, { o: V2.slim, rot: 0.4 }], TREE.x + 0.75, TREE.z - 0.25, -0.4],
  ];
  for (const [id, items, x, z, r] of stacks) { const st = giftStack(kit, items); st.position.set(x, 0, z); st.rotation.y = r; add(`gifts-${id}`, 'Gift stack', st); }
  const singles: [string, GiftOpts, number, number, number][] = [
    ['g1', V2.tall, TREE.x + 0.15, TREE.z + 0.78, -0.2], ['g2', { ...V2.cube, w: 0.18, h: 0.16, d: 0.18, wrap: { mask: 'stars', base: 'card', second: 'giftB', third: 'metal', tile: 0.1 } }, TREE.x + 0.95, TREE.z + 0.2, 0.5],
    ['g3', V2.flat, TREE.x - 0.1, TREE.z + 0.45, 0.9],
  ];
  for (const [id, o, x, z, r] of singles) { const b = buildGift(kit, o); b.group.position.set(x, 0, z); b.group.rotation.y = r; add(`gift-${id}`, 'Gift', b.group); }
  // the selected gift on its footstool, within the seated reach at the cushion's left
  const stool = footstool(kit, STOOL.r, STOOL.h); stool.position.set(STOOL.x, 0, STOOL.z); add('gift-stool', 'Walnut footstool (selected gift)', stool);
  const gift = new SelectedGift(kit);
  const giftRest = { pos: V(GIFT_REST[0], GIFT_REST[1] + 0.0005, GIFT_REST[2]), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), GIFT.rot) };
  gift.root.position.copy(giftRest.pos); gift.root.quaternion.copy(giftRest.q);
  add('gift-selected', 'The selected gift (closed)', gift.root); keep.add(gift.root);
  const bear1 = teddyBear(kit, 1.2); bear1.position.set(TREE.x + 0.95, 0, TREE.z + 0.72); bear1.rotation.y = 0.5; add('bear-tree', 'Teddy bear', bear1);
  const santaTree = santaFigure(kit, 1.4); santaTree.position.set(TREE.x + 0.38, 0, TREE.z + 0.86); santaTree.rotation.y = 0.3; add('santa-tree', 'Miniature Santa', santaTree);

  // ---------------------------------------------------------------- seating, table, rug
  const rug = new THREE.Mesh(kit.box(RUG.w, 0.008, RUG.d, 0), fixedMat(kit, festiveRugTexture(kit, RUG.d / RUG.w), { rough: 0.98 }));
  rug.position.set(RUG.x, 0.004, RUG.z); rug.name = 'rug'; rug.receiveShadow = true; add('rug', 'Snowflake rug', rug);
  // a second festive rug on the open floor between the doorway, the tree and the fire (visual refinement:
  // the entrance view was dominated by bare floor); flat, outside the door's swing
  const rug2 = new THREE.Mesh(kit.box(ENTRY_RUG.w, 0.01, ENTRY_RUG.d, 0), fixedMat(kit, festiveRugTexture(kit, ENTRY_RUG.d / ENTRY_RUG.w), { rough: 0.98 }));
  rug2.position.set(ENTRY_RUG.x, 0.005, ENTRY_RUG.z); rug2.name = 'rug'; rug2.receiveShadow = true; add('rug-entry', 'Festive rug by the tree', rug2);
  const sf = makeSofa(kit, SOFA.len, SOFA.d, 3);
  sf.position.set(SOFA.x, 0, SOFA.z); sf.rotation.y = SOFA.rot;
  const tartan = m.wrap('giftB', 'giftA', 'metal', 'plaid', [2, 2], { relief: 'fabric', rough: 0.9 });
  const snowCush = m.wrap('card', 'giftB', 'metal', 'stars', [1, 1], { relief: 'fabric', rough: 0.9 });
  const green = kit.mat({ slot: 'giftA', pattern: 'fabric', repeat: [2, 2], roughness: 0.92, bump: 1 });
  for (const [x, mat, r] of [[-0.62, snowCush, 0.12], [-0.3, green, -0.05], [0.35, tartan, 0.1], [0.65, tartan, -0.15]] as const) {
    const c = cushion(kit, 0.4, mat); c.position.set(x, 0.66, -SOFA.d / 2 + 0.32); c.rotation.set(-0.25, 0, r); sf.add(c);
  }
  { const hp = hollyPillow(kit, 0.38); hp.position.set(0.0, 0.68, -SOFA.d / 2 + 0.3); hp.rotation.set(-0.25, 0, 0.06); sf.add(hp); }
  const bl = blanket(kit, SOFA.d * 0.8); bl.position.set(SOFA.len / 2 - 0.08, 0.66, 0.02); sf.add(bl);
  const bear3 = teddyBear(kit, 1.0); bear3.position.set(0.05, 0.48, 0.05); sf.add(bear3);
  add('sofa', 'Cranberry sofa', sf);
  const ac = makeSofa(kit, ARMCHAIR.w, ARMCHAIR.d, 1);
  ac.position.set(ARMCHAIR.x, 0, ARMCHAIR.z); ac.rotation.y = ARMCHAIR.rot;
  { const c = cushion(kit, 0.36, snowCush); c.position.set(0.05, 0.64, -ARMCHAIR.d / 2 + 0.3); c.rotation.set(-0.25, 0, 0.12); ac.add(c); }
  { const t2 = blanket(kit, ARMCHAIR.d * 0.7); t2.position.set(ARMCHAIR.w / 2 - 0.06, 0.62, 0.0); ac.add(t2); }
  { const b = teddyBear(kit, 0.9, 'metal'); b.position.set(-0.12, 0.47, 0.06); b.rotation.y = 0.3; ac.add(b); }
  add('armchair', 'Matching armchair', ac);
  // window seat under the large window, its pillows coordinated with the sofa's (visual refinement); 1 m clear
  // of the walking route, clear of the rocking horse and below the sill
  { const ws = windowSeat(kit, WINDOW_SEAT.len, [tartan, green, tartan], upholstery(kit, 'berry', 0.8)); onWall(ws, 'left', WINDOW_SEAT.z, 0, 0); add('window-seat', 'Cushioned window seat', ws); }
  const table = coffeeTable(kit, TABLE.w, TABLE.d, TABLE.h);
  table.position.set(TABLE.x, 0, TABLE.z); add('table', 'Coffee table', table);
  {
    // centrepiece: pillar candle in a ring of greenery and berries, a lantern, the music box
    const c = pillarCandle(kit, 0.13, 0.04, 2); c.group.position.set(TABLE.x, TABLE.h, TABLE.z - 0.1); add('table-candle', 'Candle and greenery', c.group); ticking.push(c);
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push(V(TABLE.x + Math.cos(a) * 0.11, TABLE.h + 0.02, TABLE.z - 0.1 + Math.sin(a) * 0.11)); }
    const gr = buildGarlandPath(kit, ring, { lightSpacing: 0, thick: 0.8 }); add('table-greenery', 'Greenery ring', gr.group);
    const lan = lanternDecor.build(kit); lan.group.scale.setScalar(1.5); lan.group.position.set(TABLE.x + 0.17, TABLE.h, TABLE.z + 0.18); add('table-lantern', 'Lantern', lan.group); ticking.push({ group: lan.group, tick: lan.tick });
    // runner, cocoa mugs, a plate of cookies and a bowl of baubles (the reference room's welcoming table)
    const td = tableDressing(kit, TABLE.d - 0.1); td.position.set(TABLE.x, TABLE.h + 0.001, TABLE.z); add('table-dressing', 'Table runner, mugs, cookies, bauble bowl', td);
  }
  const lamp = floorLamp(kit); lamp.group.position.set(FLOOR_LAMP.x, 0, FLOOR_LAMP.z); add('floor-lamp', 'Floor lamp', lamp.group);
  const ps = poinsettia(kit); ps.position.set(POINSETTIA.x, 0, POINSETTIA.z); add('poinsettia', 'Poinsettia by the entrance', ps);
  for (const [x, z, sc] of [[-2.42, -0.98, 1.1], [2.42, 2.22, 1.0], [-0.95, -2.25, 0.9]] as const) { const p2 = poinsettia(kit); p2.position.set(x, 0, z); p2.scale.setScalar(sc); add(`poinsettia-${x}`, 'Poinsettia', p2); }
  { const bs = bookshelf(kit, BOOKSHELF.w, BOOKSHELF.h, BOOKSHELF.d); bs.position.set(BOOKSHELF.x, 0, ROOM.z0); add('bookshelf', 'Bookshelf of Christmas objects', bs); }
  { const rh = rockingHorse(kit); rh.position.set(ROCKING_HORSE.x, 0, ROCKING_HORSE.z); rh.rotation.y = ROCKING_HORSE.rot; add('rocking-horse', 'Rocking horse', rh); }
  // overhead: gold stars and snowflakes on threads (lowest point 2.0 m, clear of the eye line)
  ([[-0.6, -0.9, 'star', 0.42], [0.62, -0.62, 'snow', 0.5], [1.4, 0.3, 'star', 0.36], [0.4, 0.95, 'snow', 0.44], [-0.45, 0.35, 'star', 0.5], [1.8, -1.4, 'snow', 0.38], [-1.15, -1.35, 'star', 0.4], [0.95, 1.85, 'star', 0.46], [-1.55, 0.95, 'snow', 0.42], [-2.05, -0.2, 'star', 0.4], [-1.0, -0.15, 'snow', 0.4]] as const)
    .forEach(([x, z, kind, drop], i) => { const o = hangingOrnament(kit, kind, drop, kind === 'star' ? 0.9 : 0.85); o.position.set(x, ROOM.h, z); o.rotation.y = i * 0.7; add(`hanging-${i}`, kind === 'star' ? 'Hanging gold star' : 'Hanging snowflake', o); });
  // layered greenery: a garland with warm lights along the top of the walls, swagged between bows
  {
    const gy = ROOM.h - 0.24, o = 0.08;
    // each swag carries readable clusters (pinecones, berries, gold baubles, small bows) on its room side
    const mk = (pts: THREE.Vector3[], out = V(0, 0, 1)): THREE.Group => { const gg = buildGarlandPath(kit, pts, { lightSpacing: 0.1 }).group; gg.add(garlandAccents(kit, pts, out, 0.36)); return gg; };
    const swag = (a: THREE.Vector3, b: THREE.Vector3, n: number): THREE.Vector3[] => Array.from({ length: n * 2 + 1 }, (_, i) => { const tt = i / (n * 2); return a.clone().lerp(b, tt).add(V(0, i % 2 ? -0.12 : 0, 0)); });
    const wg = new THREE.Group(); wg.name = 'wallGarlands';
    const fx = FIREPLACE.breastW / 2 + 0.06;
    wg.add(mk(swag(V(ROOM.x0 + 0.1, gy, ROOM.z0 + o), V(-fx, gy, ROOM.z0 + o), 2)));
    wg.add(mk(swag(V(fx, gy, ROOM.z0 + o), V(ROOM.x1 - 0.1, gy, ROOM.z0 + o), 2)));
    wg.add(mk(swag(V(ROOM.x1 - o, gy, ROOM.z0 + 0.1), V(ROOM.x1 - o, gy, ROOM.z1 - 0.1), 4), V(-1, 0, 0)));
    wg.add(mk(swag(V(ROOM.x0 + o, gy, ROOM.z0 + 0.1), V(ROOM.x0 + o, gy, WINDOW.z - WINDOW.w / 2 - 0.3), 1), V(1, 0, 0)));
    wg.add(mk(swag(V(ROOM.x0 + o, gy, WINDOW.z + WINDOW.w / 2 + 0.3), V(ROOM.x0 + o, gy, ROOM.z1 - 0.1), 1), V(1, 0, 0)));
    for (const [x, z, ry] of [[ROOM.x0 + 0.12, ROOM.z0 + 0.1, Math.PI / 4], [ROOM.x1 - 0.12, ROOM.z0 + 0.1, -Math.PI / 4], [ROOM.x1 - 0.1, ROOM.z1 - 0.12, -3 * Math.PI / 4]] as const) { const b = bigBow(kit, 1.2); b.position.set(x, gy + 0.02, z); b.rotation.y = ry; wg.add(b); }
    add('wall-garlands', 'Garlands along the walls', wg);
  }
  const art = wallPainting(kit, 0.9, 0.66); onWall(art, 'right', SOFA.z, 1.72, 0.0); add('painting', 'Framed winter painting', art);
  // Santa Claus balloons tied to a weighted present in the back-right corner
  for (const [lift, dx, dz, s] of [[1.55, 0, 0, 1], [1.82, 0.22, 0.12, 2.3]] as const) {
    const b = santaBalloon(kit, lift, 0.19, s); b.group.position.set(BALLOONS.x + dx, 0, BALLOONS.z + dz); b.group.rotation.y = -0.5;
    add(`balloon-${s}`, 'Santa Claus balloon', b.group); ticking.push(b); keep.add(b.group);
  }

  // chandelier over the room's centre (halo emitters only; no real light per candle)
  const ch = chandelier(kit, CHANDELIER.r, CHANDELIER.drop); ch.group.position.set(CHANDELIER.x, ROOM.h, CHANDELIER.z); add('chandelier', 'Brass chandelier', ch.group);
  // window sill: two candles and a miniature Santa on the inner sill
  for (const [z, h] of [[WINDOW.z - 0.6, 0.12], [WINDOW.z + 0.62, 0.09]] as const) { const c = pillarCandle(kit, h, 0.03, z * 5); c.group.position.set(ROOM.x0 + 0.05, WINDOW.sill, z); add(`sill-candle-${z}`, 'Sill candle', c.group); ticking.push(c); }
  { const f = santaFigure(kit, 1.0); f.position.set(ROOM.x0 + 0.05, WINDOW.sill, WINDOW.z + 0.42); f.rotation.y = Math.PI / 2; add('santa-sill', 'Miniature Santa', f); }

  // ---------------------------------------------------------------- bounds, then batch static decoration
  root.updateMatrixWorld(true);
  for (const p of placed) p.bounds = new THREE.Box3().setFromObject(p.object);
  const treeBulbs: THREE.InstancedMesh[] = [];
  tree.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && o.name === 'bulbs') treeBulbs.push(o as THREE.InstancedMesh); });
  const members = placed.map((p) => p.object).filter((o) => !keep.has(o) && !o.name.startsWith('floor') && o.name !== 'exterior' && o.name !== 'windowView');
  // the fireplace group holds the fire (kept); batch only its static children
  const fpStatic = fp.group.children.filter((c) => c !== fp.fire.group);
  // interior and outside are batched apart, so the interior can be skipped while the door is fully closed
  // (art pass, 17 November 2026: the closed-door opening drew most of the room behind the door). The front wall
  // and the door frame count as outside: they are what the porch sees.
  const isRoom = (o: THREE.Object3D): boolean => placed.some((p) => p.object === o && p.area === 'room') && o !== front && o.name !== 'frontDoor';
  const roomMembers = [...members.filter((o) => o !== fp.group && isRoom(o)), ...fpStatic];
  const outMembers = members.filter((o) => o !== fp.group && !isRoom(o));
  const before = new Set(root.children);
  const batch = batchStatic(kit, root, roomMembers);
  const interior: THREE.Object3D[] = root.children.filter((c) => !before.has(c));
  const b2 = batchStatic(kit, root, outMembers);
  batch.instancedBefore += b2.instancedBefore; batch.instancedAfter += b2.instancedAfter; batch.meshesBefore += b2.meshesBefore; batch.meshesAfter += b2.meshesAfter;
  // unbatched interior pieces (single meshes stay in their groups) and the kept interior objects
  for (const p of placed) if (p.area === 'room' && p.object !== front && p.object !== door.group && p.object.parent === root) interior.push(p.object);
  const setInteriorVisible = (v: boolean): void => { for (const o of interior) o.visible = v; };
  const tick = (time: number): void => { for (const p of ticking) p.tick?.(time); };
  return { root, placed, door, fire: fp.fire, poker, pokerRest, gift, seatCushion: fc, giftRest, porchLanterns, treeBulbs, batch, setInteriorVisible, tick };
}

export { ARCH };
