// Assembled Christmas room: a REVIEW PROPOSAL showing how the kit pieces fit together, and the set for the
// Christmas camera/reveal demonstration (src/christmas/journey.ts). Reference pass: cranberry panels framed
// in walnut with a gold bead, ivory cornice, a framed focal panel over the console (wreath, lit garland,
// velvet bows) instead of the floating mantel shelf, a velvet runner under the invitation box, a velvet
// skirt and bows on the tree, a quiet rug, a night view through the window, and a small decorated hall
// outside the door for the opening shot. Its plan and cameras are not the final customer template, which
// awaits owner approval. Plan with camera stops: docs/reviews/christmas-kit/journey/plan.md.
//
// Plan (metres, y up). Room interior x -1.70..1.70, z -1.50..1.50; hall x -4.50..-1.84, z -1.30..0.80.
//
//                     back wall (room face z = -1.50)            window x 0.47..1.53
//          +---------------------------------------------------------------+
//          | [panel]   [ focal panel: wreath, garland ]        | window |   |
//          | (pedestal   [ console + runner + box ]          (  tree  )   |
//   hall   |  lantern)                                     skirt, gifts   |
//  +-------D  door (z -0.25), opens into the room                         |
//  | lanterns, runner rug                ( rug, gifts )                   |
//  +-------+                                                              |
//          +--------------------- open front (review cameras) ------------+
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { InvitationText } from '../config/template';
import type { Anchor, Built } from './types';
import { ARCH, PANEL, buildWall, buildDoorway, buildWindow, buildPanel, buildCornice, buildNightView, ceiling, floorSection } from './architecture';
import { consoleTable, pedestal } from './furniture';
import { christmasTree } from './tree';
import { wreath, buildGarlandPath } from './greenery';
import { buildGift, GIFT_VARIANTS, candlestick, lanternDecor, garlandCorner, rug, treeSkirt, baubleBowl, type GiftOpts } from './decor';
import { InvitationBox } from '../props/box';
import { batchStatic, type BatchReport } from './batch';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

export const ROOM = { x0: -1.7, x1: 1.7, z0: -1.5, z1: 1.5 } as const;
/** Entrance hall outside the door (opening shot and the start of the camera route). */
export const HALL = { x0: -4.5, x1: ROOM.x0 - ARCH.wallT, z0: -1.3, z1: 0.8 } as const;
export const DOOR_Z = -0.25; // doorway centre along the left wall
export const WINDOW_X = 1.0;
/** Rug centre (foreground): x -0.65..1.25, z 0..1.25, clear of the door swing (x < -0.84) and the gifts. */
export const RUG = { x: 0.3, z: 0.625 } as const;
/** Console position (back edge 4 mm off the wall) and the focal panel above it. */
export const CONSOLE = { x: -0.15, z: ROOM.z0 + 0.2 + 0.004 } as const;
export const TREE = { x: 0.95, z: -0.78 } as const;
/** Upper panels from just above the dado rail to below the cornice; lower (wainscot) panels below it. */
const UPPER = { y0: 0.94, y1: 2.3 }, LOWER = { y0: 0.16, y1: 0.86 }; // 17 mm clear of the dado rail either side

/** A placed component (for the top-down labels and the placement checks). */
export interface Placed {
  id: string; label: string; object: THREE.Object3D; anchors: Anchor[]; support?: { anchor: string; on: string };
  /** Which floor area it must stay inside (default: the room). */
  area?: 'room' | 'hall';
  /** Bounds recorded after assembly and before static batching (batched pieces leave the object). */
  bounds?: THREE.Box3;
  /** Per-part bounds (door greenery: head run, drops, corners), for the door-swing clearance check. */
  parts?: THREE.Box3[];
}

export interface Vignette extends Built {
  placed: Placed[]; door: Built; tick(time: number): void; batch: BatchReport;
  /** The vignette's own invitation box (null when the caller supplies the interactive prop). */
  box: InvitationBox | null;
  /** World position where the invitation box rests (on the runner, in the console's clear zone). */
  boxRest: THREE.Vector3;
}

/** Placed components left out of static batching: architecture and furniture (their separate box meshes
 *  are what the flicker check inspects), anything animated or interactive, and gifts (each keeps its own
 *  2 meshes, which the overlap check measures). Panels, cornices and greenery are batched. */
const NO_BATCH = new Set(['floor', 'hall-floor', 'ceiling', 'hall-ceiling', 'wall-left', 'wall-back', 'wall-right', 'hall-wall-a', 'hall-wall-b', 'doorway', 'window', 'night-view', 'console', 'pedestal', 'rug', 'hall-rug', 'skirt', 'invitation', 'lantern', 'hall-lanternL', 'hall-lanternR', 'candle-L', 'candle-R', 'wreath']);

/** `withoutBox`: the Christmas demonstration places the journey's own interactive box at `boxRest`. */
export function buildVignette(kit: Kit, text: InvitationText, opts: { withoutBox?: boolean } = {}): Vignette {
  const g = new THREE.Group(); g.name = 'vignette';
  const placed: Placed[] = [];
  const put = (id: string, label: string, b: Built, pos: THREE.Vector3, rotY = 0, support?: Placed['support'], area?: Placed['area']): Built => {
    b.group.position.copy(pos); b.group.rotation.y = rotY; g.add(b.group);
    placed.push({ id, label, object: b.group, anchors: b.anchors, support, area });
    return b;
  };
  const putObj = (id: string, label: string, o: THREE.Object3D, area?: Placed['area']): void => { g.add(o); placed.push({ id, label, object: o, anchors: [], area }); };
  const t = ARCH.wallT, H = ARCH.wallH;

  // ---------------------------------------------------------------- shell
  put('floor', 'Floor', floorSection.build(kit, { w: ROOM.x1 - ROOM.x0 + 2 * t, d: ROOM.z1 - ROOM.z0 + 2 * t }), V(0, 0, 0));
  const leftLen = ROOM.z1 - ROOM.z0 + t;
  const leftWall = buildWall(kit, leftLen, H, t, [{ x: -(DOOR_Z - (ROOM.z0 - t + ROOM.z1) / 2), w: ARCH.door.w + 2 * ARCH.door.lining, bottom: 0, top: ARCH.door.h + ARCH.door.lining }], true, { start: 0, end: t, buttStart: false });
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(ROOM.x0 - t / 2, 0, (ROOM.z0 - t + ROOM.z1) / 2);
  putObj('wall-left', 'Wall + doorway', leftWall);
  // the door first: its wreath is the first object named 'wreath' in the scene (review probes)
  const door = buildDoorway(kit);
  door.group.rotation.y = Math.PI / 2;
  door.group.position.set(ROOM.x0 - t / 2, 0, DOOR_Z);
  g.add(door.group);
  placed.push({ id: 'doorway', label: 'Door', object: door.group, anchors: door.anchors });
  const backWall = buildWall(kit, ROOM.x1 - ROOM.x0, H, t, [{ x: WINDOW_X, w: ARCH.window.w * 0.9 + 0.036, bottom: ARCH.window.sill, top: ARCH.window.sill + ARCH.window.h + 0.018 }], true, { start: 0, end: 0, buttStart: true });
  backWall.position.set(0, 0, ROOM.z0 - t / 2);
  putObj('wall-back', 'Wall + window', backWall);
  const win = buildWindow(kit, ARCH.window.w * 0.9, ARCH.window.h);
  win.group.position.set(WINDOW_X, ARCH.window.sill, ROOM.z0 - t / 2);
  g.add(win.group);
  placed.push({ id: 'window', label: 'Window', object: win.group, anchors: win.anchors });
  const night = buildNightView(kit);
  night.position.set(WINDOW_X, ARCH.window.sill + ARCH.window.h / 2, ROOM.z0 - t);
  putObj('night-view', 'Night view', night);
  put('ceiling', 'Ceiling + beams', ceiling.build(kit, { w: ROOM.x1 - ROOM.x0 + 2 * t, d: ROOM.z1 - ROOM.z0 + 2 * t, beams: 3, beamLen: ROOM.x1 - ROOM.x0 + t }), V(0, 0, 0));
  const rightWall = buildWall(kit, ROOM.z1 - ROOM.z0 + t, H, t, [], true, { start: t, end: 0, buttStart: true });
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(ROOM.x1 + t / 2, 0, (ROOM.z0 - t + ROOM.z1) / 2);
  putObj('wall-right', 'Wall', rightWall);

  // ---------------------------------------------------------------- panels and cornice
  // panels on a wall: [x0, x1] along the wall's own x (centre 0), upper and lower rows
  const panels = new THREE.Group(); panels.name = 'panels';
  const addPanels = (host: { pos: THREE.Vector3; rotY: number }, spans: [number, number, boolean?][]): void => {
    for (const [a, b, upperOnly] of spans) for (const row of upperOnly ? [UPPER] : [UPPER, LOWER]) {
      const p = buildPanel(kit, b - a, row.y1 - row.y0);
      const local = V((a + b) / 2, row.y0, 0.001);
      p.position.copy(local.applyAxisAngle(V(0, 1, 0), host.rotY).add(host.pos));
      p.rotation.y = host.rotY;
      panels.add(p);
    }
  };
  // back wall (x along the wall = world x): beside the pedestal, the focal panel behind the console, under the window
  addPanels({ pos: V(0, 0, ROOM.z0), rotY: 0 }, [[-1.62, -0.8], [CONSOLE.x - 0.55, CONSOLE.x + 0.55]]);
  {
    const p = buildPanel(kit, 0.9, LOWER.y1 - LOWER.y0); p.position.set(WINDOW_X, LOWER.y0, ROOM.z0 + 0.001); panels.add(p);
  }
  // left wall: room face at x = -1.7 facing +x; wall-local x runs toward -z
  addPanels({ pos: V(ROOM.x0, 0, 0), rotY: Math.PI / 2 }, [[0.98, 1.42], [-1.42, -0.5]]);
  // right wall: room face at x = 1.7 facing -x; wall-local x runs toward +z
  addPanels({ pos: V(ROOM.x1, 0, 0), rotY: -Math.PI / 2 }, [[-1.42, -0.05], [0.05, 1.42]]);
  putObj('panels', 'Cranberry wall panels', panels);
  const cornices = new THREE.Group(); cornices.name = 'cornices';
  const addCornice = (len: number, pos: THREE.Vector3, rotY: number): void => { const c = buildCornice(kit, len); c.position.copy(pos); c.rotation.y = rotY; cornices.add(c); };
  addCornice(ROOM.x1 - ROOM.x0, V(0, 0, ROOM.z0), 0);
  addCornice(ROOM.z1 - ROOM.z0 - 0.004, V(ROOM.x0, 0, 0), Math.PI / 2);
  addCornice(ROOM.z1 - ROOM.z0 - 0.004, V(ROOM.x1, 0, 0), -Math.PI / 2);
  putObj('cornices', 'Ivory cornice', cornices);

  // ---------------------------------------------------------------- foreground rug
  const rg = put('rug', 'Rug', rug.build(kit), V(RUG.x, 0, RUG.z), 0, { anchor: 'floor', on: 'floor' });

  // ---------------------------------------------------------------- console focal composition
  const cons = put('console', 'Console table + velvet runner', consoleTable.build(kit, { runner: 1 }), V(CONSOLE.x, 0, CONSOLE.z));
  g.updateMatrixWorld(true);
  // wreath centred on the focal panel above the console
  const ww = wreath.build(kit, { d: 0.5 });
  ww.group.name = 'wreathWall';
  put('wreath-wall', 'Wreath', ww, V(CONSOLE.x, 1.7, ROOM.z0 + PANEL.fieldD + 0.002));
  // lit garland swag along the top of the focal panel, tapered lit drops down its stiles, velvet-bowed
  // corner clusters: the frame that holds the invitation area
  {
    const fg = new THREE.Group(); fg.name = 'focalGarland';
    const x0 = CONSOLE.x - 0.55 + 0.035, x1 = CONSOLE.x + 0.55 - 0.035, y = 2.33, z = ROOM.z0 + 0.075;
    fg.add(buildGarlandPath(kit, [V(x0, y, z), V(CONSOLE.x, y - 0.07, z), V(x1, y, z)], { lightSpacing: 0.085 }).group);
    for (const x of [x0, x1]) {
      fg.add(buildGarlandPath(kit, [V(x, y - 0.02, z), V(x + 0.006, y - 0.38, z), V(x, y - 0.74, z)], { lightSpacing: 0.085, taperEnd: 0.55, thick: 0.9 }).group);
      const c = garlandCorner.build(kit); c.group.position.set(x, y, z - 0.02); fg.add(c.group);
    }
    putObj('focal-garland', 'Focal garland + velvet bows', fg);
  }
  // on the console: the approved interactive invitation box on the runner in the clear interaction zone,
  // tall candlesticks either side, a small gift at the left end, a bowl of baubles at the right; two gifts
  // on the lower shelf
  const zone = cons.anchors.find((a) => a.name === 'interactionZone')!;
  const boxRest = zone.pos.clone().add(cons.group.position);
  let box: InvitationBox | null = null;
  if (!opts.withoutBox) {
    box = new InvitationBox(kit, text);
    box.root.position.copy(boxRest);
    g.add(box.root);
    placed.push({ id: 'invitation', label: 'Invitation box (approved prop)', object: box.root, anchors: [], support: { anchor: 'interactionZone', on: 'console' } });
  }
  const tl = cons.anchors.find((a) => a.name === 'topLeft')!, tr = cons.anchors.find((a) => a.name === 'topRight')!;
  const topAt = (a: Anchor, dx: number): THREE.Vector3 => a.pos.clone().add(cons.group.position).add(V(dx, 0, 0));
  const cL = put('candle-L', 'Candlestick', candlestick.build(kit, { h: 0.24 }), topAt(tl, 0.084), 0, { anchor: 'topLeft', on: 'console' });
  const cR = put('candle-R', 'Candlestick', candlestick.build(kit, { h: 0.24 }), topAt(tr, -0.084), 0, { anchor: 'topRight', on: 'console' });
  put('gift-console-top', 'Gift (tiny)', buildGift(kit, { ...GIFT_VARIANTS.tiny, w: 0.1, d: 0.1, h: 0.085, ribbon: 0 }), topAt(tl, -0.075), 0.3, { anchor: 'topLeft', on: 'console' });
  put('bowl-console', 'Bowl of baubles', baubleBowl.build(kit, { d: 0.16 }), topAt(tr, 0.06), 0, { anchor: 'topRight', on: 'console' });
  const shelf = cons.anchors.find((a) => a.name === 'lowerShelf')!.pos.clone().add(cons.group.position);
  put('gift-console', 'Gift (flat)', buildGift(kit, { w: 0.28, h: 0.1, d: 0.2, paper: 1, ribbon: 0, bow: 1, wrap: { mask: 'plaid', base: 'giftB', second: 'giftA', third: 'metal', tile: 0.12 } }), shelf.clone().add(V(-0.25, 0, 0)), 0.08, { anchor: 'lowerShelf', on: 'console' });
  put('gift-console2', 'Gift (cube)', buildGift(kit, { w: 0.16, h: 0.15, d: 0.16, paper: 2, ribbon: 1, bow: 1 }), shelf.clone().add(V(0.22, 0, 0)), -0.15, { anchor: 'lowerShelf', on: 'console' });

  // ---------------------------------------------------------------- tree, skirt, gifts
  put('skirt', 'Velvet tree skirt', treeSkirt.build(kit, { r: 0.7 }), V(TREE.x, 0, TREE.z), 0, { anchor: 'floor', on: 'floor' });
  put('tree', 'Christmas tree', christmasTree.build(kit, { r: 0.56 }), V(TREE.x, 0, TREE.z));
  // gifts in coordinated papers (cranberry, ivory, evergreen with gold and cranberry ribbons)
  const giftSpots: [string, GiftOpts, THREE.Vector3, number][] = [
    ['flat', GIFT_VARIANTS.flat, V(0.66, 0, -0.2), 0.25], ['cube', GIFT_VARIANTS.cube, V(1.02, 0, -0.12), 0.35], ['tall', GIFT_VARIANTS.tall, V(1.34, 0, -0.22), -0.3],
    ['small', GIFT_VARIANTS.small, V(0.5, 0, -0.52), 0.2], ['long', GIFT_VARIANTS.long, V(1.45, 0, -0.62), 1.45], ['slim', GIFT_VARIANTS.slim, V(0.42, 0, -0.78), -0.4],
  ];
  for (const [k, o, p, r] of giftSpots) put(`gift-${k}`, `Gift (${k})`, buildGift(kit, o), p, r, { anchor: 'floor', on: 'floor' });
  const rtop = rg.anchors[0].pos.y;
  const big = put('gift-big', 'Gift (big)', buildGift(kit, GIFT_VARIANTS.big), V(1.0, rtop, 0.3), 0.4, { anchor: 'top', on: 'rug' });
  put('gift-stack', 'Gift (tiny, stacked)', buildGift(kit, { ...GIFT_VARIANTS.tiny, ribbon: 3 }), V(1.0, rtop + big.anchors[0].pos.y, 0.3), -0.25, { anchor: 'top', on: 'gift-big' });
  put('gift-rug2', 'Gift (slim)', buildGift(kit, { ...GIFT_VARIANTS.slim, h: 0.28, wrap: { mask: 'stripes', base: 'giftB', second: 'card', third: 'metal', tile: 0.1 } }), V(0.68, rtop, 0.16), -0.2, { anchor: 'top', on: 'rug' });
  put('gift-back', 'Gift (tall)', buildGift(kit, { ...GIFT_VARIANTS.tall, h: 0.3, w: 0.15, d: 0.15, wrap: { mask: 'dots', base: 'giftB', second: 'card', third: 'metal', tile: 0.1 } }), V(-0.87, 0, -1.3), 0.3, { anchor: 'floor', on: 'floor' });

  // ---------------------------------------------------------------- pedestal with the lantern by the door
  const ped = put('pedestal', 'Pedestal', pedestal.build(kit), V(-1.2, 0, -1.05));
  const lan = put('lantern', 'Lantern', lanternDecor.build(kit), ped.anchors[0].pos.clone().add(ped.group.position), 0.4, { anchor: 'top', on: 'pedestal' });

  // ---------------------------------------------------------------- doorway greenery, both faces
  // room face: lit head run, corner clusters, tapered lit drops (outside the leaf's swing; checked). Rope
  // 60 mm proud of the architrave; head run 120 mm above it so the opening leaf passes under its fronds.
  const D = ARCH.door, faceZ = t / 2 + D.casingT + 0.06;
  const xo = D.w / 2 + 0.005 + D.casing + 0.07, yh = D.h + 0.005 + D.casing + 0.12;
  const doorFrame = (name: string, rotY: number): THREE.Group => {
    const frame = new THREE.Group(); frame.name = name;
    frame.add(buildGarlandPath(kit, [V(-xo, yh, faceZ), V(0, yh - 0.03, faceZ), V(xo, yh, faceZ)], { lightSpacing: 0.085 }).group);
    for (const sx of [-1, 1]) {
      frame.add(buildGarlandPath(kit, [V(sx * xo, yh - 0.02, faceZ), V(sx * (xo + 0.01), yh - 0.5, faceZ), V(sx * xo, yh - 0.95, faceZ)], { lightSpacing: 0.085, taperEnd: 0.45 }).group);
      const c = garlandCorner.build(kit); c.group.position.set(sx * xo, yh, faceZ - 0.01); frame.add(c.group);
    }
    frame.rotation.y = rotY;
    frame.position.set(ROOM.x0 - t / 2, 0, DOOR_Z);
    return frame;
  };
  const roomFrame = doorFrame('doorGreenery', Math.PI / 2);
  g.add(roomFrame);
  placed.push({ id: 'door-greenery', label: 'Door greenery', object: roomFrame, anchors: [] });
  // hall face: the same frame on the outside of the doorway (the decorated entrance of the opening shot)
  const hallFrame = doorFrame('doorGreeneryHall', -Math.PI / 2);
  g.add(hallFrame);
  placed.push({ id: 'door-greenery-hall', label: 'Entrance greenery', object: hallFrame, anchors: [], area: 'hall' });
  // window: lit swag along the head, small corner clusters, short drops
  const wf = new THREE.Group(); wf.name = 'windowGreenery';
  const wx = ARCH.window.w * 0.45 + 0.1, wy = ARCH.window.sill + ARCH.window.h + 0.018 + 0.1, wz = 0.1;
  wf.add(buildGarlandPath(kit, [V(-wx, wy, wz), V(0, wy - 0.06, wz), V(wx, wy, wz)], { lightSpacing: 0.085 }).group);
  for (const sx of [-1, 1]) {
    wf.add(buildGarlandPath(kit, [V(sx * wx, wy - 0.02, wz), V(sx * (wx + 0.008), wy - 0.22, wz), V(sx * wx, wy - 0.42, wz)], { lightSpacing: 0.085, taperEnd: 0.6, thick: 0.85 }).group);
    const c = garlandCorner.build(kit, { s: 0.75 }); c.group.position.set(sx * wx, wy, wz - 0.05); wf.add(c.group);
  }
  wf.position.set(WINDOW_X, 0, ROOM.z0);
  putObj('window-greenery', 'Window greenery', wf);

  // wreath on the OUTSIDE face of the door leaf (the entrance), moving with the leaf
  const leaf = door.group.getObjectByName('doorLeaf')!;
  const hook = door.group.getObjectByName('wreathHook')!;
  const wr = wreath.build(kit, { d: 0.52 });
  wr.group.rotation.y = Math.PI;
  wr.group.position.set(hook.position.x, hook.position.y - wr.anchors[0].pos.y, -ARCH.door.leafT - 0.002);
  leaf.add(wr.group);
  placed.push({ id: 'wreath', label: 'Wreath (on the door, entrance side)', object: wr.group, anchors: wr.anchors, area: 'hall' });

  // ---------------------------------------------------------------- entrance hall
  const hx = (HALL.x0 + HALL.x1) / 2, hd = HALL.z1 - HALL.z0, hw = HALL.x1 - HALL.x0;
  put('hall-floor', 'Hall floor', floorSection.build(kit, { w: hw, d: hd + 2 * t }), V(hx, 0, (HALL.z0 + HALL.z1) / 2), 0, undefined, 'hall');
  for (const [id, z, rot] of [['hall-wall-a', HALL.z0 - t / 2, 0], ['hall-wall-b', HALL.z1 + t / 2, Math.PI]] as const) {
    const w = buildWall(kit, hw, H, t, [], true);
    w.position.set(hx, 0, z); w.rotation.y = rot;
    const p = buildPanel(kit, hw - 0.5, UPPER.y1 - UPPER.y0); p.position.set(0, UPPER.y0, t / 2 + 0.001); w.add(p);
    putObj(id, 'Hall wall', w, 'hall');
  }
  put('hall-ceiling', 'Hall ceiling', ceiling.build(kit, { w: hw, d: hd + 2 * t, beams: 0 }), V(hx, 0, (HALL.z0 + HALL.z1) / 2), 0, undefined, 'hall');
  put('hall-rug', 'Hall runner', rug.build(kit, { w: 1.5, d: 0.62 }), V(HALL.x1 - 0.95, 0, DOOR_Z), 0, { anchor: 'floor', on: 'floor' }, 'hall');
  // narrow cranberry panels on the hall face of the door wall, either side of the entrance greenery
  {
    const hp = new THREE.Group(); hp.name = 'hallPanels';
    for (const [z0, z1] of [[HALL.z0 + 0.03, -0.97], [0.47, HALL.z1 - 0.03]] as const) for (const row of [UPPER, LOWER]) {
      const p = buildPanel(kit, z1 - z0, row.y1 - row.y0);
      p.rotation.y = -Math.PI / 2; // facing -x (into the hall)
      p.position.set(HALL.x1 - 0.001, row.y0, (z0 + z1) / 2);
      hp.add(p);
    }
    putObj('hall-panels', 'Hall panels', hp, 'hall');
  }
  // a pair of large lanterns flanking the door on the hall floor
  const hallLanterns = (['L', 'R'] as const).map((k, i) => {
    const b = lanternDecor.build(kit);
    b.group.scale.setScalar(1.9);
    return put(`hall-lantern${k}`, 'Floor lantern', b, V(HALL.x1 - 0.2, 0, DOOR_Z + (i ? 1 : -1) * 0.5), 0.4, { anchor: 'floor', on: 'floor' }, 'hall');
  });

  // record every component's bounds, then batch the static decoration
  g.updateMatrixWorld(true);
  for (const p of placed) p.bounds = new THREE.Box3().setFromObject(p.object);
  // per-part bounds for groups that frame or line the room (door greenery runs; each panel and cornice)
  for (const id of ['door-greenery', 'door-greenery-hall', 'panels', 'hall-panels', 'cornices', 'window-greenery', 'focal-garland']) { const p = placed.find((x) => x.id === id)!; p.parts = (p.object as THREE.Group).children.map((c) => new THREE.Box3().setFromObject(c)); }
  const batch = batchStatic(kit, g, placed.filter((p) => !NO_BATCH.has(p.id) && !p.id.startsWith('gift-')).map((p) => p.object));
  const ticking = [cL, cR, lan, ...hallLanterns];
  const tick = (time: number): void => { for (const b of ticking) b.tick?.(time); };
  return { group: g, placed, anchors: [], size: V(ROOM.x1 - ROOM.x0, H, ROOM.z1 - ROOM.z0), door, setState: door.setState, tick, batch, box, boxRest };
}

/** Review cameras for the room (portrait). Proposals for review only. */
export const VIGNETTE_CAMERAS: Record<string, { pos: [number, number, number]; look: [number, number, number] }> = {
  vignette: { pos: [0.55, 1.55, 2.55], look: [0.3, 0.88, -0.9] },
  door: { pos: [0.55, 1.45, 0.75], look: [-1.7, 1.05, -0.25] },
  entrance: { pos: [-4.15, 1.45, -0.25], look: [-1.84, 1.18, -0.25] },
  foliage: { pos: [0.72, 1.25, -0.05], look: [1.0, 1.05, -0.75] },
  gifts: { pos: [0.75, 0.65, 0.6], look: [1.0, 0.12, -0.3] },
  wood: { pos: [-0.05, 1.2, -0.6], look: [-0.15, 0.72, -1.3] },
  fabric: { pos: [-0.15, 1.2, -0.55], look: [-0.15, 0.7, -1.25] },
  trim: { pos: [-1.0, 0.75, 0.2], look: [-1.7, 0.35, -1.45] },
  invitation: { pos: [-0.15, 1.28, -0.5], look: [-0.15, 0.84, -1.3] },
  focal: { pos: [-0.15, 1.45, 0.35], look: [-0.15, 1.35, -1.5] },
};
