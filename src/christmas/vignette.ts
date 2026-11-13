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
import { wreath, garland } from './greenery';
import { stringLights, buildGift, GIFT_VARIANTS, candlestick, lanternDecor } from './decor';
import { InvitationBox } from '../props/box';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

export const ROOM = { x0: -1.7, x1: 1.7, z0: -1.5, z1: 1.5 } as const;
export const DOOR_Z = -0.25; // doorway centre along the left wall
export const WINDOW_X = 1.0;

/** A placed component (for the top-down labels and the placement checks). */
export interface Placed { id: string; label: string; object: THREE.Object3D; anchors: Anchor[]; support?: { anchor: string; on: string } }

export interface Vignette extends Built { placed: Placed[]; door: Built; tick(time: number): void }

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

  // console against the back wall, mantel shelf above it
  const cons = put('console', 'Console table', consoleTable.build(kit), V(-0.15, 0, ROOM.z0 + 0.2 + 0.004));
  const mantel = put('mantel', 'Mantel shelf', mantelShelf.build(kit, { w: 1.2, y: 1.3 }), V(-0.15, 0, ROOM.z0));
  // garland along the shelf front, hung from its hooks; string lights draped just below it
  const gl = mantel.anchors.find((a) => a.name === 'garlandL')!.pos, gr = mantel.anchors.find((a) => a.name === 'garlandR')!.pos;
  const glen = gr.x - gl.x;
  put('garland', 'Garland', garland.build(kit, { len: glen, sag: 0.05 }), V(-0.15, gl.y + 0.01, ROOM.z0 + gl.z + 0.02));
  put('lights', 'String lights', stringLights.build(kit, { len: glen, sag: 0.075, spacing: 0.09 }), V(-0.15, gl.y - 0.01, ROOM.z0 + gl.z + 0.05));
  // tree by the window, gifts around its stand
  const tree = put('tree', 'Christmas tree', christmasTree.build(kit, { r: 0.56 }), V(0.95, 0, -0.78));
  const giftSpots: [keyof typeof GIFT_VARIANTS, THREE.Vector3, number][] = [
    ['flat', V(0.66, 0, -0.2), 0.25], ['cube', V(1.02, 0, -0.12), 0.35], ['tall', V(1.34, 0, -0.22), -0.3], ['small', V(0.5, 0, -0.52), 0.2], ['long', V(1.45, 0, -0.62), 1.45],
  ];
  for (const [k, p, r] of giftSpots) put(`gift-${k}`, `Gift (${k})`, buildGift(kit, GIFT_VARIANTS[k]), p, r, { anchor: 'floor', on: 'floor' });
  // on the console: the approved interactive invitation box in the clear interaction zone, a candlestick
  // and a small gift on the side areas
  const top = cons.anchors.find((a) => a.name === 'top')!;
  const zone = cons.anchors.find((a) => a.name === 'interactionZone')!;
  const box = new InvitationBox(kit, text);
  box.root.position.copy(zone.pos).add(cons.group.position);
  g.add(box.root);
  placed.push({ id: 'invitation', label: 'Invitation box (approved prop)', object: box.root, anchors: [], support: { anchor: 'interactionZone', on: 'console' } });
  const tl = cons.anchors.find((a) => a.name === 'topLeft')!, tr = cons.anchors.find((a) => a.name === 'topRight')!;
  const candle = put('candle', 'Candlestick', candlestick.build(kit), tl.pos.clone().add(cons.group.position).add(V(-0.06, 0, 0)), 0, { anchor: 'topLeft', on: 'console' });
  put('gift-console', 'Gift (small)', buildGift(kit, { ...GIFT_VARIANTS.small, paper: 1, ribbon: 0, bow: 1 }), tr.pos.clone().add(cons.group.position).add(V(0.05, 0, 0)), -0.3, { anchor: 'topRight', on: 'console' });
  // pedestal by the door with the lantern
  const ped = put('pedestal', 'Pedestal', pedestal.build(kit), V(-1.2, 0, -1.05));
  const lan = put('lantern', 'Lantern', lanternDecor.build(kit), ped.anchors[0].pos.clone().add(ped.group.position), 0.4, { anchor: 'top', on: 'pedestal' });
  // wreath on the door leaf (moves with the door)
  const hook = door.group.getObjectByName('wreathHook')!;
  const wr = wreath.build(kit);
  wr.group.position.set(0, -wr.anchors[0].pos.y, 0.002);
  hook.add(wr.group);
  placed.push({ id: 'wreath', label: 'Wreath (on the door)', object: wr.group, anchors: wr.anchors });
  void top; void tree;
  const tick = (time: number): void => { candle.tick?.(time); lan.tick?.(time); };
  return { group: g, placed, anchors: [], size: V(ROOM.x1 - ROOM.x0, H, ROOM.z1 - ROOM.z0), door, setState: door.setState, tick };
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
};
