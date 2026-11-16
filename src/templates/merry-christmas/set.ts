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
import { fixedMat, rugTexture } from './paint';
import {
  ROOM, WALL_T, DOOR, WINDOW, FIREPLACE, BREAST_FRONT, HEARTH_FRONT, POKER, CUSHION, TREE, GIFT, SOFA, ARMCHAIR, TABLE, RUG,
  FLOOR_LAMP, BASKET, POINSETTIA, BALLOONS,
} from './plan';
import {
  fireplace, poker as makePoker, pokerStand, sofa as makeSofa, cushion, blanket, floorCushion, coffeeTable, pillarCandle, musicBox,
  firewoodBasket, stocking, mantelVillage, floorLamp, curtain, bigWindow, poinsettia, teddyBear, santaBalloon, wallPainting, type Fire, type Piece,
} from './parts-room';
import { frontDoor, porch, exterior, windowView, bigBow } from './parts-porch';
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
  /** Where the selected gift rests (world, on its base present). */
  giftRest: { pos: THREE.Vector3; q: THREE.Quaternion };
  porchLanterns: THREE.Vector3[];
  /** Tree bulbs (for the twinkle). */
  treeBulbs: THREE.InstancedMesh[];
  batch: BatchReport;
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
  add('floor', 'Floor', floor.group);
  const back = buildWall(kit, W, H, t, [], true); back.position.set(0, 0, ROOM.z0 - t / 2); add('wall-back', 'Back wall', back);
  const front = buildWall(kit, W, H, t, [{ x: -DOOR.x, w: DOOR.w + 0.05, bottom: 0, top: DOOR.h + 0.025 }], true);
  front.position.set(0, 0, ROOM.z1 + t / 2); front.rotation.y = Math.PI; add('wall-front', 'Front wall + doorway', front);
  const left = buildWall(kit, D + 2 * t, H, t, [{ x: -WINDOW.z, w: WINDOW.w + 0.04, bottom: WINDOW.sill, top: WINDOW.sill + WINDOW.h + 0.02 }], true, { start: t, end: t, buttStart: true });
  left.position.set(ROOM.x0 - t / 2, 0, 0); left.rotation.y = Math.PI / 2; add('wall-left', 'Left wall + window', left);
  const right = buildWall(kit, D + 2 * t, H, t, [], true, { start: t, end: t, buttStart: true });
  right.position.set(ROOM.x1 + t / 2, 0, 0); right.rotation.y = -Math.PI / 2; add('wall-right', 'Right wall', right);
  add('ceiling', 'Ceiling + beams', ceiling.build(kit, { w: W + 2 * t, d: D + 2 * t, h: H, beams: 4, beamLen: W + t }).group);
  // wainscot: cranberry panels in walnut frames below the dado rail (the approved environment's panels)
  const panels = new THREE.Group(); panels.name = 'panels';
  const LOW = { y0: 0.16, y1: 0.86 };
  const spans: [Wall, number, number][] = [
    ['back', -2.22, -0.88], ['back', 0.88, 2.22],
    ['front', -2.22, DOOR.x - DOOR.w / 2 - 0.16], ['front', DOOR.x + DOOR.w / 2 + 0.16, 2.22],
    ['right', -2.12, 2.12],
    ['left', -2.12, WINDOW.z - WINDOW.w / 2 - 0.14], ['left', WINDOW.z + WINDOW.w / 2 + 0.14, 2.12],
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
  const view = windowView(kit, 12, 7.5); view.position.set(ROOM.x0 - 4.5, 1.9, WINDOW.z); add('window-view', 'View through the window', view, 'outside');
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
    wf.add(buildGarlandPath(kit, [V(-hx, y, z), V(0, y - 0.07, z), V(hx, y, z)], { lightSpacing: 0.085 }).group);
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
    mg.add(buildGarlandPath(kit, [V(-gx, mantelTop + 0.02, gz - 0.06), V(-gx * 0.5, mantelTop - 0.07, gz), V(0, mantelTop - 0.03, gz), V(gx * 0.5, mantelTop - 0.07, gz), V(gx, mantelTop + 0.02, gz - 0.06)], { lightSpacing: 0.08 }).group);
    for (const sx of [-1, 1]) {
      mg.add(buildGarlandPath(kit, [V(sx * gx, mantelTop + 0.02, gz - 0.06), V(sx * (gx + 0.02), mantelTop - 0.3, gz - 0.06), V(sx * gx, mantelTop - 0.6, gz - 0.06)], { lightSpacing: 0.08, taperEnd: 0.5 }).group);
      const b = bigBow(kit, 0.9); b.position.set(sx * gx, mantelTop + 0.02, gz + 0.04); mg.add(b);
    }
    add('mantel-garland', 'Mantel garland with lights', mg);
    // stockings hang from the mantel's front edge
    [-0.78, -0.56, 0.72].forEach((x, i) => { const s = stocking(kit, i % 2); s.position.set(x, mantelTop - FIREPLACE.mantel.t, mantelZ - 0.01); add(`stocking-${i}`, 'Knitted stocking', s); });
    // miniature village in the middle of the shelf, candles and lanterns at the ends
    const v = mantelVillage(kit); v.position.set(0, mantelTop, BREAST_FRONT + 0.1); add('village', 'Miniature village', v);
    for (const [x, h] of [[-0.62, 0.14], [-0.5, 0.1], [0.5, 0.1], [0.62, 0.14]] as const) { const c = pillarCandle(kit, h, 0.03, x * 7); c.group.position.set(x, mantelTop, BREAST_FRONT + 0.1); add(`mantel-candle-${x}`, 'Pillar candle', c.group); ticking.push(c); }
    const lan = lanternDecor.build(kit); lan.group.scale.setScalar(1.7); lan.group.position.set(-0.6, FIREPLACE.hearth.h, HEARTH_FRONT - 0.12); add('hearth-lantern', 'Lantern on the hearth', lan.group); ticking.push({ group: lan.group, tick: lan.tick });
  }
  // poker on its stand at the hearth's right front corner
  const stand = pokerStand(kit);
  stand.group.position.set(POKER.x, 0, POKER.z);
  add('poker-stand', 'Poker stand', stand.group);
  const poker = makePoker(kit);
  const pokerRest = { pos: stand.cradle.clone().add(stand.group.position), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, 0, 0.05)) };
  poker.position.copy(pokerRest.pos); poker.quaternion.copy(pokerRest.q);
  add('poker', 'Fire poker', poker); keep.add(poker);
  const basket = firewoodBasket(kit); basket.position.set(BASKET.x, 0, BASKET.z); add('basket', 'Firewood basket', basket);
  const fc = floorCushion(kit, CUSHION.r, CUSHION.h); fc.position.set(CUSHION.x, 0, CUSHION.z); add('floor-cushion', 'Fireside floor cushion', fc);

  // ---------------------------------------------------------------- tree, gifts, the selected gift
  add('skirt', 'Velvet tree skirt', (() => { const s = treeSkirt.build(kit, { r: 0.74 }); s.group.position.set(TREE.x, 0, TREE.z); return s.group; })());
  const tree = christmasTree.build(kit, { h: TREE.h, r: TREE.r });
  tree.group.position.set(TREE.x, 0, TREE.z); tree.group.rotation.y = 0.6;
  add('tree', 'Christmas tree', tree.group);
  const gifts: [string, GiftOpts, number, number, number][] = [
    ['g1', GIFT_VARIANTS.big, -1.95, -0.95, 0.3], ['g2', GIFT_VARIANTS.tall, -1.58, -0.86, -0.2], ['g3', GIFT_VARIANTS.cube, -1.4, -1.12, 0.5],
    ['g4', GIFT_VARIANTS.flat, -1.22, -0.86, -0.25], ['g5', GIFT_VARIANTS.small, -0.5, -1.18, 0.4], ['g6', GIFT_VARIANTS.slim, -2.12, -1.42, 0.1],
    ['g7', GIFT_VARIANTS.long, -1.85, -2.02, 1.4], ['g8', GIFT_VARIANTS.tiny, -1.12, -0.82, 0.8], ['g9', { ...GIFT_VARIANTS.cube, w: 0.18, h: 0.16, d: 0.18, wrap: { mask: 'stars', base: 'card', second: 'giftB', third: 'metal', tile: 0.1 } }, -1.32, -1.92, -0.3],
  ];
  for (const [id, o, x, z, r] of gifts) { const b = buildGift(kit, o); b.group.position.set(x, 0, z); b.group.rotation.y = r; add(`gift-${id}`, 'Gift', b.group); }
  const giftBase = buildGift(kit, { w: GIFT.base.w, h: GIFT.base.h, d: GIFT.base.d, paper: 0, ribbon: 1, bow: 0, wrap: { mask: 'plaid', base: 'giftA', second: 'giftB', third: 'metal', tile: 0.12 } });
  giftBase.group.position.set(GIFT.x, 0, GIFT.z); giftBase.group.rotation.y = GIFT.rot;
  add('gift-base', 'Present under the selected gift', giftBase.group);
  const gift = new SelectedGift(kit);
  const giftRest = { pos: V(GIFT.x, GIFT.base.h + 0.0005, GIFT.z), q: new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), GIFT.rot + 0.15) };
  gift.root.position.copy(giftRest.pos); gift.root.quaternion.copy(giftRest.q);
  add('gift-selected', 'The selected gift (closed)', gift.root); keep.add(gift.root);
  const bear1 = teddyBear(kit, 1.15); bear1.position.set(-1.38, 0, -0.68); bear1.rotation.y = 0.7; add('bear-tree', 'Teddy bear', bear1);
  const bear2 = teddyBear(kit, 0.85, 'metal'); bear2.position.set(-2.0, 0.24, -0.95); bear2.rotation.y = 0.5; add('bear-gift', 'Teddy bear on a present', bear2);

  // ---------------------------------------------------------------- seating, table, rug
  const rug = new THREE.Mesh(kit.box(RUG.w, 0.008, RUG.d, 0), fixedMat(kit, rugTexture(kit, RUG.d / RUG.w), { rough: 0.98 }));
  rug.position.set(RUG.x, 0.004, RUG.z); rug.name = 'rug'; rug.receiveShadow = true; add('rug', 'Snowflake rug', rug);
  const sf = makeSofa(kit, SOFA.len, SOFA.d, 3);
  sf.position.set(SOFA.x, 0, SOFA.z); sf.rotation.y = SOFA.rot;
  const tartan = m.wrap('giftB', 'giftA', 'metal', 'plaid', [2, 2], { relief: 'fabric', rough: 0.9 });
  const snowCush = m.wrap('card', 'giftB', 'metal', 'stars', [1, 1], { relief: 'fabric', rough: 0.9 });
  const green = kit.mat({ slot: 'giftA', pattern: 'fabric', repeat: [2, 2], roughness: 0.92, bump: 1 });
  for (const [x, mat, r] of [[-0.62, snowCush, 0.12], [-0.3, green, -0.05], [0.35, tartan, 0.1], [0.65, tartan, -0.15]] as const) {
    const c = cushion(kit, 0.4, mat); c.position.set(x, 0.66, -SOFA.d / 2 + 0.32); c.rotation.set(-0.25, 0, r); sf.add(c);
  }
  const bl = blanket(kit, SOFA.d * 0.8); bl.position.set(SOFA.len / 2 - 0.08, 0.66, 0.02); sf.add(bl);
  const bear3 = teddyBear(kit, 1.0); bear3.position.set(0.05, 0.48, 0.05); sf.add(bear3);
  add('sofa', 'Cranberry sofa', sf);
  const ac = makeSofa(kit, ARMCHAIR.w, ARMCHAIR.d, 1);
  ac.position.set(ARMCHAIR.x, 0, ARMCHAIR.z); ac.rotation.y = ARMCHAIR.rot;
  { const c = cushion(kit, 0.36, tartan); c.position.set(0, 0.64, -ARMCHAIR.d / 2 + 0.3); c.rotation.x = -0.25; ac.add(c); }
  add('armchair', 'Matching armchair', ac);
  const table = coffeeTable(kit, TABLE.w, TABLE.d, TABLE.h);
  table.position.set(TABLE.x, 0, TABLE.z); add('table', 'Coffee table', table);
  {
    // centrepiece: pillar candle in a ring of greenery and berries, a lantern, the music box
    const c = pillarCandle(kit, 0.13, 0.04, 2); c.group.position.set(TABLE.x, TABLE.h, TABLE.z - 0.1); add('table-candle', 'Candle and greenery', c.group); ticking.push(c);
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; ring.push(V(TABLE.x + Math.cos(a) * 0.11, TABLE.h + 0.02, TABLE.z - 0.1 + Math.sin(a) * 0.11)); }
    const gr = buildGarlandPath(kit, ring, { lightSpacing: 0, thick: 0.8 }); add('table-greenery', 'Greenery ring', gr.group);
    const lan = lanternDecor.build(kit); lan.group.scale.setScalar(1.5); lan.group.position.set(TABLE.x + 0.1, TABLE.h, TABLE.z + 0.32); add('table-lantern', 'Lantern', lan.group); ticking.push({ group: lan.group, tick: lan.tick });
    const mb = musicBox(kit); mb.position.set(TABLE.x - 0.08, TABLE.h, TABLE.z + 0.45); mb.rotation.y = -Math.PI / 2 + 0.3; add('music-box', 'Music box', mb);
  }
  const lamp = floorLamp(kit); lamp.group.position.set(FLOOR_LAMP.x, 0, FLOOR_LAMP.z); add('floor-lamp', 'Floor lamp', lamp.group);
  const ps = poinsettia(kit); ps.position.set(POINSETTIA.x, 0, POINSETTIA.z); add('poinsettia', 'Poinsettia by the entrance', ps);
  const art = wallPainting(kit, 0.9, 0.66); onWall(art, 'right', SOFA.z, 1.72, 0.0); add('painting', 'Framed winter painting', art);
  // Santa Claus balloons tied to a weighted present in the back-right corner
  for (const [lift, dx, dz, s] of [[1.55, 0, 0, 1], [1.82, 0.22, 0.12, 2.3]] as const) {
    const b = santaBalloon(kit, lift, 0.19, s); b.group.position.set(BALLOONS.x + dx, 0, BALLOONS.z + dz); b.group.rotation.y = -0.5;
    add(`balloon-${s}`, 'Santa Claus balloon', b.group); ticking.push(b); keep.add(b.group);
  }

  // ---------------------------------------------------------------- bounds, then batch static decoration
  root.updateMatrixWorld(true);
  for (const p of placed) p.bounds = new THREE.Box3().setFromObject(p.object);
  const treeBulbs: THREE.InstancedMesh[] = [];
  tree.group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh && o.name === 'bulbs') treeBulbs.push(o as THREE.InstancedMesh); });
  const members = placed.map((p) => p.object).filter((o) => !keep.has(o) && !o.name.startsWith('floor') && o.name !== 'exterior' && o.name !== 'windowView');
  // the fireplace group holds the fire (kept); batch only its static children
  const fpStatic = fp.group.children.filter((c) => c !== fp.fire.group);
  const batch = batchStatic(kit, root, [...members.filter((o) => o !== fp.group), ...fpStatic]);
  const tick = (time: number): void => { for (const p of ticking) p.tick?.(time); };
  return { root, placed, door, fire: fp.fire, poker, pokerRest, gift, giftRest, porchLanterns, treeBulbs, batch, tick };
}

export { ARCH };
