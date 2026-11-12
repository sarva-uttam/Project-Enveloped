// The test room, built from the shared plan with the active treatment's kit. Layout is identical for
// every treatment; only `extras` (detailed treatment) adds trim geometry that does not move anything.
import * as THREE from 'three';
import { ROOM, DOOR, WINDOW, PORCH, TABLE, RUNNER } from './plan';
import type { Kit } from './kit';
import { SHADOW_LAYERS } from '../treatments/types';

export function buildRoom(kit: Kit, scene: THREE.Scene): THREE.Group {
  const g = new THREE.Group();
  g.name = 'room';
  scene.add(g);
  const { halfW: W, halfD: D, height: H, wall: T } = ROOM;
  const extras = kit.t.geometry.extras;
  const wallM = kit.mat({ slot: 'wall', pattern: 'plaster', repeat: [3, 2], roughness: 0.92 });
  const outerM = kit.mat({ slot: 'wall', pattern: 'plaster', repeat: [3, 2], tint: 0.82, roughness: 0.95 });
  const trimM = kit.mat({ slot: 'wallTrim', pattern: 'paint', roughness: 0.55 });
  const floorM = kit.mat({ slot: 'floor', pattern: 'planks', repeat: [3, 4], roughness: 0.7 });
  const woodM = kit.mat({ slot: 'tableWood', pattern: 'wood', repeat: [1, 1], roughness: 0.5, bump: 0.8 });

  // floor, porch, ground, ceiling
  const floor = kit.mesh(kit.plane(W * 2, D * 2), floorM, 0, 0, 0, g, 'floor');
  floor.rotation.x = -Math.PI / 2;
  const porch = kit.mesh(kit.plane(PORCH.width, PORCH.depth), kit.mat({ slot: 'floor', pattern: 'planks', repeat: [2, 1.5], tint: 0.8, roughness: 0.8 }), 0, 0.001, D + T + PORCH.depth / 2, g, 'porch');
  porch.rotation.x = -Math.PI / 2;
  const ground = kit.mesh(kit.plane(16, 12), kit.mat({ slot: 'sky', tint: 1.5, roughness: 1 }), 0, -0.01, 3, g, 'ground');
  ground.rotation.x = -Math.PI / 2;
  const ceil = kit.mesh(kit.plane(W * 2, D * 2), kit.mat({ slot: 'wall', tint: 0.9, roughness: 1 }), 0, H, 0, g, 'ceiling');
  ceil.rotation.x = Math.PI / 2;

  const wallBox = (w: number, h: number, d: number, x: number, y: number, z: number, m = wallM): THREE.Mesh =>
    kit.mesh(kit.box(w, h, d, 0), m, x, y, z, g, 'wall');

  // back and left walls
  wallBox(W * 2 + T * 2, H, T, 0, H / 2, -D - T / 2);
  wallBox(T, H, D * 2, -W - T / 2, H / 2, 0);
  // front wall with the entrance (inner face plaster, outer face slightly darker: two thin layers)
  const sideW = W + T - DOOR.width / 2;
  for (const s of [-1, 1]) {
    wallBox(sideW, H, T * 0.5, s * (DOOR.width / 2 + sideW / 2), H / 2, D + T * 0.25);
    wallBox(sideW, H, T * 0.5, s * (DOOR.width / 2 + sideW / 2), H / 2, D + T * 0.75, outerM);
  }
  wallBox(DOOR.width, H - DOOR.height, T * 0.5, 0, (H + DOOR.height) / 2, D + T * 0.25);
  wallBox(DOOR.width, H - DOOR.height, T * 0.5, 0, (H + DOOR.height) / 2, D + T * 0.75, outerM);
  // right wall with the window
  const wz0 = WINDOW.z - WINDOW.width / 2, wz1 = WINDOW.z + WINDOW.width / 2;
  const rx = W + T / 2;
  wallBox(T, H, wz0 + D, rx, H / 2, (-D + wz0) / 2);
  wallBox(T, H, D - wz1, rx, H / 2, (wz1 + D) / 2);
  wallBox(T, WINDOW.sill, WINDOW.width, rx, WINDOW.sill / 2, WINDOW.z);
  wallBox(T, H - WINDOW.top, WINDOW.width, rx, (H + WINDOW.top) / 2, WINDOW.z);
  // window: evening sky beyond, frame and mullions
  const sky = kit.mesh(kit.plane(WINDOW.width * 1.6, (WINDOW.top - WINDOW.sill) * 1.6), kit.glow('sky', 1.9), W + 0.6, (WINDOW.sill + WINDOW.top) / 2, WINDOW.z, g, 'windowSky');
  sky.rotation.y = -Math.PI / 2;
  const fw = 0.06, wh = WINDOW.top - WINDOW.sill, wy = (WINDOW.sill + WINDOW.top) / 2;
  kit.mesh(kit.box(fw, fw, WINDOW.width + fw * 2), trimM, W - 0.01, WINDOW.top + fw / 2, WINDOW.z, g);
  kit.mesh(kit.box(fw * 1.6, fw, WINDOW.width + fw * 2), trimM, W - 0.03, WINDOW.sill - fw / 2, WINDOW.z, g);
  for (const s of [-1, 1]) kit.mesh(kit.box(fw, wh, fw), trimM, W - 0.01, wy, WINDOW.z + s * (WINDOW.width / 2 + fw / 2), g);
  kit.mesh(kit.box(0.025, wh, 0.025), trimM, W + 0.04, wy, WINDOW.z, g);
  kit.mesh(kit.box(0.025, 0.025, WINDOW.width), trimM, W + 0.04, wy, WINDOW.z, g);

  // door frame (both faces) and the open door leaf against the front wall
  for (const zf of [D - 0.01, D + T + 0.01]) {
    for (const s of [-1, 1]) kit.mesh(kit.box(0.08, DOOR.height + 0.08, 0.04), trimM, s * (DOOR.width / 2 + 0.04), (DOOR.height + 0.08) / 2, zf, g);
    kit.mesh(kit.box(DOOR.width + 0.16, 0.08, 0.04), trimM, 0, DOOR.height + 0.04, zf, g);
  }
  const leaf = new THREE.Group();
  leaf.position.set(-DOOR.width / 2, 0, D - 0.02);
  leaf.rotation.y = -1.75;
  g.add(leaf);
  kit.mesh(kit.box(DOOR.width - 0.04, DOOR.height - 0.02, 0.045), woodM, (DOOR.width - 0.04) / 2, DOOR.height / 2, 0, leaf, 'doorLeaf');
  if (extras) for (const y of [0.55, 1.5]) for (const s of [-1, 1]) {
    kit.mesh(kit.box(0.4, y < 1 ? 0.6 : 0.9, 0.015), woodM, DOOR.width / 2 - 0.02 + s * 0.24, y + (y < 1 ? 0 : 0.05), -0.03, leaf);
  }
  kit.mesh(kit.sphere(0.03, 0.5), kit.mat({ slot: 'accent', roughness: 0.3, metalness: 0.9 }), DOOR.width - 0.12, 1.0, -0.05, leaf);

  // baseboards (+ wainscot rail with extras)
  const base = (len: number, x: number, z: number, rotY: number, y = 0.06, hh = 0.12): void => {
    const m = kit.mesh(kit.box(len, hh, 0.025, 0), trimM, x, y, z, g, 'trim');
    m.rotation.y = rotY;
  };
  base(W * 2, 0, -D + 0.012, 0);
  base(D * 2, -W + 0.012, 0, Math.PI / 2);
  base(D + wz0, W - 0.012, (-D + wz0) / 2, Math.PI / 2);
  base(D - wz1, W - 0.012, (wz1 + D) / 2, Math.PI / 2);
  for (const s of [-1, 1]) base(sideW - T, s * (DOOR.width / 2 + (sideW - T) / 2), D - 0.012, 0);
  if (extras) {
    base(W * 2, 0, -D + 0.012, 0, 0.92, 0.04);
    base(D * 2, -W + 0.012, 0, Math.PI / 2, 0.92, 0.04);
    base(W * 2, 0, -D + 0.012, 0, H - 0.05, 0.1);
    base(D * 2, -W + 0.012, 0, Math.PI / 2, H - 0.05, 0.1);
  }

  // rug under the table
  const rug = kit.mesh(kit.plane(2.1, 1.5), kit.mat({ slot: 'rug', pattern: 'woven', roughness: 1 }), TABLE.x, 0.004, TABLE.z + 0.1, g, 'rug');
  rug.rotation.x = -Math.PI / 2;
  rug.receiveShadow = kit.t.renderer.shadows;
  rug.castShadow = false;

  buildTable(kit, g);

  // pendant lamp over the table
  kit.mesh(kit.cyl(0.006, 0.006, H - 2.18, 0.3), trimM, TABLE.x, (H + 2.18) / 2, TABLE.z, g);
  const shade = kit.mesh(kit.cyl(0.07, 0.21, 0.17), kit.mat({ slot: 'accent', pattern: 'fabric', roughness: 0.7, side: THREE.DoubleSide }), TABLE.x, 2.1, TABLE.z, g, 'lampShade');
  shade.castShadow = false;
  const bulb = kit.mesh(kit.sphere(0.045, 0.6), kit.glow('lightWarm', 1.2), TABLE.x, 2.03, TABLE.z, g, 'bulb');
  bulb.castShadow = false;

  // left-wall shelf with a vase and bowl; framed panel on the back wall
  kit.mesh(kit.box(0.3, 0.04, 0.9), woodM, -W + 0.16, 1.1, -0.5, g, 'shelf');
  for (const z of [-0.85, -0.15]) kit.mesh(kit.box(0.04, 0.16, 0.04), woodM, -W + 0.03, 1.02, z, g);
  kit.mesh(kit.cyl(0.05, 0.07, 0.24), kit.mat({ slot: 'accent', pattern: 'paint', roughness: 0.25 }), -W + 0.16, 1.24, -0.68, g, 'vase');
  kit.mesh(kit.sphere(0.06, 0.6), kit.mat({ slot: 'propRibbon', pattern: 'paint', roughness: 0.4 }), -W + 0.16, 1.17, -0.3, g, 'bowl');
  kit.mesh(kit.box(1.0, 0.68, 0.04), trimM, 0, 1.75, -D + 0.02, g, 'frame');
  // picture 2 mm proud of its frame's front face (Stage 1 placed it exactly on it: z-fighting)
  kit.mesh(kit.plane(0.86, 0.54), kit.mat({ slot: 'rug', pattern: 'woven', tint: 1.15, roughness: 0.9 }), 0, 1.75, -D + 0.044, g, 'framePanel');
  if (extras) kit.mesh(kit.box(0.92, 0.6, 0.012), kit.mat({ slot: 'accent', roughness: 0.3, metalness: 0.8 }), 0, 1.75, -D + 0.036, g);

  kit.decal(0.66, 0.45, g, TABLE.x, 0.004, TABLE.z);
  return g;
}

/** Close-up texture scales (m per texture tile). Repeats are derived from the surface's real size so the
 *  grain and weave have one consistent scale (Stage 1 used [2, 1] / [2, 2] repeats regardless of size,
 *  which stretched the runner weave 4:1 and blurred the tabletop grain). */
const WOOD_TILE = 0.5, CLOTH_TILE = 0.13;

function buildTable(kit: Kit, g: THREE.Group): void {
  const woodM = kit.mat({ slot: 'tableWood', pattern: 'wood', repeat: [1, 1], roughness: 0.6, bump: 0.6 });
  const topM = kit.mat({ slot: 'tableWood', pattern: 'wood', repeat: [TABLE.w / WOOD_TILE, TABLE.d / WOOD_TILE], roughness: 0.6, bump: 0.6, close: 4 });
  const clothM = kit.mat({ slot: 'tableCloth', pattern: 'fabric', repeat: [(TABLE.w + 0.01) / CLOTH_TILE, RUNNER.d / CLOTH_TILE], roughness: 0.95, bump: 1.0, close: 2 });
  const dropM = kit.mat({ slot: 'tableCloth', pattern: 'fabric', repeat: [RUNNER.d / CLOTH_TILE, 0.16 / CLOTH_TILE], roughness: 0.95, bump: 1.0, close: 2 });
  const table = new THREE.Group();
  table.name = 'table';
  table.position.set(TABLE.x, 0, TABLE.z);
  g.add(table);
  kit.mesh(kit.box(TABLE.w, TABLE.top, TABLE.d), topM, 0, TABLE.h - TABLE.top / 2, 0, table, 'tableTop');
  const lx = TABLE.w / 2 - 0.07, lz = TABLE.d / 2 - 0.07, lh = TABLE.h - TABLE.top;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    kit.mesh(kit.cyl(TABLE.leg, TABLE.leg * 0.75, lh, 0.6), woodM, sx * lx, lh / 2, sz * lz, table, 'tableLeg');
    if (kit.t.geometry.extras) {
      kit.mesh(kit.sphere(TABLE.leg * 1.35, 0.5), woodM, sx * lx, lh * 0.62, sz * lz, table);
      kit.mesh(kit.cyl(TABLE.leg * 1.2, TABLE.leg * 1.2, 0.03, 0.6), woodM, sx * lx, lh * 0.22, sz * lz, table);
    }
  }
  if (kit.t.geometry.extras) {
    kit.mesh(kit.box(TABLE.w - 0.14, 0.08, 0.025), woodM, 0, lh - 0.04, lz, table);
    kit.mesh(kit.box(TABLE.w - 0.14, 0.08, 0.025), woodM, 0, lh - 0.04, -lz, table);
    kit.mesh(kit.box(0.025, 0.08, TABLE.d - 0.14), woodM, lx, lh - 0.04, 0, table);
    kit.mesh(kit.box(0.025, 0.08, TABLE.d - 0.14), woodM, -lx, lh - 0.04, 0, table);
  }
  // cloth runner across the table, hanging over the front and back edges
  const rz = RUNNER.z - TABLE.z;
  kit.mesh(kit.box(TABLE.w + 0.01, RUNNER.t, RUNNER.d, 0), clothM, 0, TABLE.h + RUNNER.t / 2, rz, table, 'runner');
  for (const s of [-1, 1]) kit.mesh(kit.box(0.004, 0.16, RUNNER.d, 0), dropM, s * (TABLE.w / 2 + 0.006), TABLE.h - 0.08, rz, table, 'runnerDrop');
  // the table casts into the lamp's (per-frame) shadow as well as the static window shadow
  table.traverse((o) => o.layers.enable(SHADOW_LAYERS.table));
}
