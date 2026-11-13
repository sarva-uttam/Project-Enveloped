// Assembled Christmas vignette: a REVIEW PROPOSAL showing how the kit pieces fit together (a room corner
// with a door, a window, a console under a mantel shelf, a tree by the window, gifts, a pedestal with the
// lantern). Its floor plan and cameras are not the final customer template, which awaits owner approval.
//
// Plan (metres, y up, room interior x -1.70..1.70, z -1.50..1.50):
//
//            back wall (room face z = -1.50)                 window x 0.55..1.45
//   +------------------------------------------------------------------------+
//   |              [ mantel shelf y 1.25 ]                    | window |       |
//   |               [  console 1.10 m  ]                   (  tree  )        |
// d |  (pedestal                                              gifts           |
// o |   + lantern)                                                            |
// o |                                                                         |
// r |                                       camera (portrait) from the front  |
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { InvitationText } from '../config/template';
import type { Anchor, Built } from './types';
import { ARCH, buildWall, buildDoorway, buildWindow, ceiling, floorSection } from './architecture';
import { consoleTable, mantelShelf, pedestal } from './furniture';
import { christmasTree } from './tree';
import { wreath, buildGarlandPath } from './greenery';
import { buildGift, GIFT_VARIANTS, candlestick, lanternDecor, garlandCorner, garlandEnd, rug, baubleBowl, type GiftOpts } from './decor';
import { InvitationBox } from '../props/box';
import { batchStatic, type BatchReport } from './batch';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

export const ROOM = { x0: -1.7, x1: 1.7, z0: -1.5, z1: 1.5 } as const;
export const DOOR_Z = -0.25; // doorway centre along the left wall
export const WINDOW_X = 1.0;
/** Rug centre (foreground): x -0.65..1.25, z 0..1.25, clear of the door swing (x < -0.84) and the gifts. */
export const RUG = { x: 0.3, z: 0.625 } as const;

/** A placed component (for the top-down labels and the placement checks). */
export interface Placed {
  id: string; label: string; object: THREE.Object3D; anchors: Anchor[]; support?: { anchor: string; on: string };
  /** Bounds recorded after assembly and before static batching (batched pieces leave the object). */
  bounds?: THREE.Box3;
  /** Per-part bounds (door greenery: head run, drops, corners), for the door-swing clearance check. */
  parts?: THREE.Box3[];
}

export interface Vignette extends Built { placed: Placed[]; door: Built; tick(time: number): void; batch: BatchReport }

/** Placed components left out of static batching: architecture and furniture (their separate box meshes
 *  are what the flicker check inspects), anything animated or interactive, and gifts (each keeps its own
 *  2 meshes, which the overlap check measures). */
const NO_BATCH = new Set(['floor', 'ceiling', 'wall-left', 'wall-back', 'wall-right', 'doorway', 'window', 'console', 'mantel', 'pedestal', 'rug', 'invitation', 'lantern', 'candle', 'candle-mantelL', 'candle-mantelR', 'wreath']);

export function buildVignette(kit: Kit, text: InvitationText): Vignette {
  const g = new THREE.Group(); g.name = 'vignette';
  const placed: Placed[] = [];
  const put = (id: string, label: string, b: Built, pos: THREE.Vector3, rotY = 0, support?: Placed['support']): Built => {
    b.group.position.copy(pos); b.group.rotation.y = rotY; g.add(b.group);
    placed.push({ id, label, object: b.group, anchors: b.anchors, support });
    return b;
  };
  const t = ARCH.wallT, H = ARCH.wallH;
  // floor (extends under the walls: no crack where walls stand on it)
  put('floor', 'Floor', floorSection.build(kit, { w: ROOM.x1 - ROOM.x0 + 2 * t, d: ROOM.z1 - ROOM.z0 + 2 * t }), V(0, 0, 0));
  // left wall (with the doorway): runs from the front (z = 1.5) to the back corner, covering it; its trim
  // stops at the back wall's room face
  const leftLen = ROOM.z1 - ROOM.z0 + t;
  const leftWall = buildWall(kit, leftLen, H, t, [{ x: -(DOOR_Z - (ROOM.z0 - t + ROOM.z1) / 2), w: ARCH.door.w + 2 * ARCH.door.lining, bottom: 0, top: ARCH.door.h + ARCH.door.lining }], true, { start: 0, end: t, buttStart: false });
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(ROOM.x0 - t / 2, 0, (ROOM.z0 - t + ROOM.z1) / 2);
  g.add(leftWall);
  placed.push({ id: 'wall-left', label: 'Wall + doorway', object: leftWall, anchors: [] });
  const door = buildDoorway(kit);
  door.group.rotation.y = Math.PI / 2;
  door.group.position.set(ROOM.x0 - t / 2, 0, DOOR_Z);
  g.add(door.group);
  placed.push({ id: 'doorway', label: 'Door', object: door.group, anchors: door.anchors });
  // back wall (with the window): butts against the left wall's room face; trim starts against its trim
  const backWall = buildWall(kit, ROOM.x1 - ROOM.x0, H, t, [{ x: WINDOW_X, w: ARCH.window.w * 0.9 + 0.036, bottom: ARCH.window.sill, top: ARCH.window.sill + ARCH.window.h + 0.018 }], true, { start: 0, end: 0, buttStart: true });
  backWall.position.set(0, 0, ROOM.z0 - t / 2);
  g.add(backWall);
  placed.push({ id: 'wall-back', label: 'Wall + window', object: backWall, anchors: [] });
  const win = buildWindow(kit, ARCH.window.w * 0.9, ARCH.window.h);
  win.group.position.set(WINDOW_X, ARCH.window.sill, ROOM.z0 - t / 2);
  g.add(win.group);
  placed.push({ id: 'window', label: 'Window', object: win.group, anchors: win.anchors });
  put('ceiling', 'Ceiling + beams', ceiling.build(kit, { w: ROOM.x1 - ROOM.x0 + 2 * t, d: ROOM.z1 - ROOM.z0 + 2 * t, beams: 3, beamLen: ROOM.x1 - ROOM.x0 + t }), V(0, 0, 0));

  // right wall (closes the corner beside the tree): covers the back corner, trim starts against the back
  // wall's trim
  const rightWall = buildWall(kit, ROOM.z1 - ROOM.z0 + t, H, t, [], true, { start: t, end: 0, buttStart: true });
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(ROOM.x1 + t / 2, 0, (ROOM.z0 - t + ROOM.z1) / 2);
  g.add(rightWall);
  placed.push({ id: 'wall-right', label: 'Wall', object: rightWall, anchors: [] });

  // patterned rug in the foreground (clear of the door swing and the gifts round the tree)
  const rg = put('rug', 'Rug', rug.build(kit), V(RUG.x, 0, RUG.z), 0, { anchor: 'floor', on: 'floor' });

  // console against the back wall, mantel shelf above it
  const cons = put('console', 'Console table', consoleTable.build(kit), V(-0.15, 0, ROOM.z0 + 0.2 + 0.004));
  // shelf at 1.42 m: the lit garland's lowest fronds stay above the console's interaction clearance (0.8 + 0.4 m)
  const mantel = put('mantel', 'Mantel shelf', mantelShelf.build(kit, { w: 1.2, y: 1.42 }), V(-0.15, 0, ROOM.z0));
  const anchorW = (b: Built, host: THREE.Object3D, name: string): THREE.Vector3 => b.anchors.find((x) => x.name === name)!.pos.clone().applyMatrix4(host.matrixWorld);
  g.updateMatrixWorld(true);
  // garland along the shelf front with warm lights threaded through it, tapered end drops at both ends
  const gl = anchorW(mantel, mantel.group, 'garlandL'), gr = anchorW(mantel, mantel.group, 'garlandR');
  const mg = buildGarlandPath(kit, [gl.clone().add(V(0, 0.01, 0.02)), gr.clone().add(V(0, 0.01, 0.02))], { lightSpacing: 0.085, out: V(0, 0.4, 1) });
  g.add(mg.group);
  placed.push({ id: 'garland', label: 'Garland + threaded lights', object: mg.group, anchors: [] });
  for (const [k, at] of [['L', gl], ['R', gr]] as const) {
    const e = garlandEnd.build(kit, { len: 0.38 });
    e.group.position.set(at.x, at.y + 0.01, ROOM.z0 + 0.0 + (at.z - ROOM.z0) - 0.04);
    g.add(e.group);
    placed.push({ id: `garlandEnd${k}`, label: 'Garland end', object: e.group, anchors: e.anchors });
  }
  // wreath on the wall above the mantel
  const ww = wreath.build(kit, { d: 0.42 });
  put('wreath-wall', 'Wreath', ww, V(-0.15, 2.0 - ww.anchors[0].pos.y + 0.18, ROOM.z0 + 0.002));
  // mantel top: candlesticks at the ends, a bowl of baubles and small gifts between
  const mtop = anchorW(mantel, mantel.group, 'top');
  const mc1 = put('candle-mantelL', 'Candlestick', candlestick.build(kit, { h: 0.1 }), V(mtop.x - 0.45, mtop.y, mtop.z), 0, { anchor: 'top', on: 'mantel' });
  const mc2 = put('candle-mantelR', 'Candlestick', candlestick.build(kit, { h: 0.1 }), V(mtop.x + 0.45, mtop.y, mtop.z), 0, { anchor: 'top', on: 'mantel' });
  put('bowl-mantel', 'Bowl of baubles', baubleBowl.build(kit, { d: 0.16 }), V(mtop.x + 0.12, mtop.y, mtop.z), 0, { anchor: 'top', on: 'mantel' });
  put('gift-mantel', 'Gift (tiny)', buildGift(kit, GIFT_VARIANTS.tiny), V(mtop.x - 0.16, mtop.y, mtop.z + 0.01), 0.35, { anchor: 'top', on: 'mantel' });
  put('gift-mantel2', 'Gift (small)', buildGift(kit, { w: 0.1, h: 0.13, d: 0.1, paper: 1, ribbon: 0, bow: 1 }), V(mtop.x - 0.27, mtop.y, mtop.z - 0.005), -0.2, { anchor: 'top', on: 'mantel' });

  // tree by the window, gifts around its stand
  const tree = put('tree', 'Christmas tree', christmasTree.build(kit, { r: 0.56 }), V(0.95, 0, -0.78));
  const giftSpots: [string, GiftOpts, THREE.Vector3, number][] = [
    ['flat', GIFT_VARIANTS.flat, V(0.66, 0, -0.2), 0.25], ['cube', GIFT_VARIANTS.cube, V(1.02, 0, -0.12), 0.35], ['tall', GIFT_VARIANTS.tall, V(1.34, 0, -0.22), -0.3],
    ['small', GIFT_VARIANTS.small, V(0.5, 0, -0.52), 0.2], ['long', GIFT_VARIANTS.long, V(1.45, 0, -0.62), 1.45], ['slim', GIFT_VARIANTS.slim, V(0.42, 0, -0.78), -0.4],
  ];
  for (const [k, o, p, r] of giftSpots) put(`gift-${k}`, `Gift (${k})`, buildGift(kit, o), p, r, { anchor: 'floor', on: 'floor' });
  // foreground: a stacked pair and a slim gift on the rug
  const rtop = rg.anchors[0].pos.y;
  const big = put('gift-big', 'Gift (big)', buildGift(kit, GIFT_VARIANTS.big), V(1.0, rtop, 0.3), 0.4, { anchor: 'top', on: 'rug' });
  put('gift-stack', 'Gift (tiny, stacked)', buildGift(kit, { ...GIFT_VARIANTS.tiny, ribbon: 3 }), V(1.0, rtop + big.anchors[0].pos.y, 0.3), -0.25, { anchor: 'top', on: 'gift-big' });
  put('gift-rug2', 'Gift (slim)', buildGift(kit, { ...GIFT_VARIANTS.slim, h: 0.28, wrap: { mask: 'stripes', base: 'giftA', second: 'card', third: 'metal', tile: 0.1 } }), V(0.68, rtop, 0.16), -0.2, { anchor: 'top', on: 'rug' });
  // background: a tall gift between the pedestal and the console
  put('gift-back', 'Gift (tall)', buildGift(kit, { ...GIFT_VARIANTS.tall, h: 0.3, w: 0.15, d: 0.15, wrap: { mask: 'dots', base: 'giftA', second: 'card', third: 'metal', tile: 0.1 } }), V(-0.87, 0, -1.3), 0.3, { anchor: 'floor', on: 'floor' });

  // on the console: the approved interactive invitation box in the clear interaction zone, a candlestick on
  // the left, a bowl of baubles on the right; two gifts on the lower shelf
  const top = cons.anchors.find((a) => a.name === 'top')!;
  const zone = cons.anchors.find((a) => a.name === 'interactionZone')!;
  const box = new InvitationBox(kit, text);
  box.root.position.copy(zone.pos).add(cons.group.position);
  g.add(box.root);
  placed.push({ id: 'invitation', label: 'Invitation box (approved prop)', object: box.root, anchors: [], support: { anchor: 'interactionZone', on: 'console' } });
  const tl = cons.anchors.find((a) => a.name === 'topLeft')!, tr = cons.anchors.find((a) => a.name === 'topRight')!;
  const candle = put('candle', 'Candlestick', candlestick.build(kit), tl.pos.clone().add(cons.group.position).add(V(-0.06, 0, 0)), 0, { anchor: 'topLeft', on: 'console' });
  put('bowl-console', 'Bowl of baubles', baubleBowl.build(kit, { d: 0.18 }), tr.pos.clone().add(cons.group.position).add(V(0.03, 0, 0)), -0.4, { anchor: 'topRight', on: 'console' });
  const shelf = cons.anchors.find((a) => a.name === 'lowerShelf')!.pos.clone().add(cons.group.position);
  put('gift-console', 'Gift (flat)', buildGift(kit, { w: 0.28, h: 0.1, d: 0.2, paper: 1, ribbon: 0, bow: 1, wrap: { mask: 'plaid', base: 'giftB', second: 'giftA', third: 'metal', tile: 0.12 } }), shelf.clone().add(V(-0.25, 0, 0)), 0.08, { anchor: 'lowerShelf', on: 'console' });
  put('gift-console2', 'Gift (cube)', buildGift(kit, { w: 0.16, h: 0.15, d: 0.16, paper: 2, ribbon: 1, bow: 1 }), shelf.clone().add(V(0.22, 0, 0)), -0.15, { anchor: 'lowerShelf', on: 'console' });

  // pedestal by the door with the lantern
  const ped = put('pedestal', 'Pedestal', pedestal.build(kit), V(-1.2, 0, -1.05));
  const lan = put('lantern', 'Lantern', lanternDecor.build(kit), ped.anchors[0].pos.clone().add(ped.group.position), 0.4, { anchor: 'top', on: 'pedestal' });

  // doorway framed with greenery on the wall face round the architrave: a lit run over the head, corner
  // clusters, tapered lit drops down both sides (outside the leaf's swing; checked)
  // rope 60 mm proud of the architrave so no frond reaches back into the plaster; head run 120 mm above
  // the architrave so the opening leaf passes under its lowest fronds with room to spare (checked)
  const D = ARCH.door, faceZ = t / 2 + D.casingT + 0.06;
  const xo = D.w / 2 + 0.005 + D.casing + 0.07, yh = D.h + 0.005 + D.casing + 0.12;
  const frame = new THREE.Group(); frame.name = 'doorGreenery';
  const head = buildGarlandPath(kit, [V(-xo, yh, faceZ), V(0, yh - 0.03, faceZ), V(xo, yh, faceZ)], { lightSpacing: 0.085 });
  frame.add(head.group);
  for (const sx of [-1, 1]) {
    const drop = buildGarlandPath(kit, [V(sx * xo, yh - 0.02, faceZ), V(sx * (xo + 0.01), yh - 0.5, faceZ), V(sx * xo, yh - 0.95, faceZ)], { lightSpacing: 0.085, taperEnd: 0.45 });
    frame.add(drop.group);
    const c = garlandCorner.build(kit); c.group.position.set(sx * xo, yh, faceZ - 0.01); frame.add(c.group);
  }
  frame.rotation.y = Math.PI / 2;
  frame.position.set(ROOM.x0 - t / 2, 0, DOOR_Z);
  g.add(frame);
  placed.push({ id: 'door-greenery', label: 'Door greenery', object: frame, anchors: [] });
  // window: lit swag along the head, small corner clusters, short drops
  const wf = new THREE.Group(); wf.name = 'windowGreenery';
  const wx = ARCH.window.w * 0.45 + 0.1, wy = ARCH.window.sill + ARCH.window.h + 0.018 + 0.1, wz = 0.1;
  wf.add(buildGarlandPath(kit, [V(-wx, wy, wz), V(0, wy - 0.06, wz), V(wx, wy, wz)], { lightSpacing: 0.085 }).group);
  for (const sx of [-1, 1]) {
    wf.add(buildGarlandPath(kit, [V(sx * wx, wy - 0.02, wz), V(sx * (wx + 0.008), wy - 0.22, wz), V(sx * wx, wy - 0.42, wz)], { lightSpacing: 0.085, taperEnd: 0.6, thick: 0.85 }).group);
    const c = garlandCorner.build(kit, { s: 0.75 }); c.group.position.set(sx * wx, wy, wz - 0.05); wf.add(c.group);
  }
  wf.position.set(WINDOW_X, 0, ROOM.z0);
  g.add(wf);
  placed.push({ id: 'window-greenery', label: 'Window greenery', object: wf, anchors: [] });

  // wreath on the door leaf (moves with the door)
  const hook = door.group.getObjectByName('wreathHook')!;
  const wr = wreath.build(kit);
  wr.group.position.set(0, -wr.anchors[0].pos.y, 0.002);
  hook.add(wr.group);
  placed.push({ id: 'wreath', label: 'Wreath (on the door)', object: wr.group, anchors: wr.anchors });
  void top; void tree;
  // record every component's bounds, then batch the static decoration
  g.updateMatrixWorld(true);
  for (const p of placed) p.bounds = new THREE.Box3().setFromObject(p.object);
  placed.find((p) => p.id === 'door-greenery')!.parts = frame.children.map((c) => new THREE.Box3().setFromObject(c));
  const batch = batchStatic(kit, g, placed.filter((p) => !NO_BATCH.has(p.id) && !p.id.startsWith('gift-')).map((p) => p.object));
  const ticking = [candle, mc1, mc2, lan];
  const tick = (time: number): void => { for (const b of ticking) b.tick?.(time); };
  return { group: g, placed, anchors: [], size: V(ROOM.x1 - ROOM.x0, H, ROOM.z1 - ROOM.z0), door, setState: door.setState, tick, batch };
}

/** Review cameras for the vignette (portrait). Proposals for review only. */
export const VIGNETTE_CAMERAS: Record<string, { pos: [number, number, number]; look: [number, number, number] }> = {
  vignette: { pos: [0.55, 1.55, 2.55], look: [0.3, 0.88, -0.9] },
  door: { pos: [0.55, 1.45, 0.75], look: [-1.7, 1.05, -0.25] },
  foliage: { pos: [0.72, 1.25, -0.05], look: [1.0, 1.05, -0.75] },
  gifts: { pos: [0.75, 0.65, 0.6], look: [1.0, 0.12, -0.3] },
  wood: { pos: [-0.05, 1.2, -0.6], look: [-0.15, 0.72, -1.3] },
  fabric: { pos: [-0.9, 1.25, -0.45], look: [-1.2, 0.95, -1.05] },
  trim: { pos: [-1.0, 0.75, 0.2], look: [-1.7, 0.35, -1.45] },
  invitation: { pos: [-0.15, 1.28, -0.5], look: [-0.15, 0.84, -1.3] },
};
