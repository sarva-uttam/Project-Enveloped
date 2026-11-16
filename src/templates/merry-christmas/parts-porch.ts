// Merry Christmas template: the covered porch and the front door (Q43, reference "WhatsApp Image" porch and
// "Cozy Pixel Art Christmas Front Door"): four-panel walnut door, knob on the LEFT and hinges on the RIGHT as
// seen from the porch, opening inward; round brass knob on a rose, keyhole plate, wreath with pine cones and a cranberry bow; garland with golden lights and
// a large red bow round the frame (both faces); wood siding, stone half walls, timber posts and beams, brass
// wall lanterns and a hanging lantern, potted snowy tree, stacked presents, woven doormat, a line of warm
// light under the door, snow on railings and deck edges, snowy pines and a starry sky beyond. Called by set.ts.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import { kitMaterials } from '../../christmas/materials';
import { buildGarlandPath, wreath } from '../../christmas/greenery';
import { buildGift, GIFT_VARIANTS } from '../../christmas/decor';
import { christmasTree } from '../../christmas/tree';
import { canvasTexture, doorWoodTexture, fixedMat, stoneTexture, nightTexture } from './paint';
import { DOOR, PORCH, ROOM, WALL_T } from './plan';
import { pillarCandle, type Piece } from './parts-room';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);
const group = (name: string): THREE.Group => { const g = new THREE.Group(); g.name = name; return g; };

/** Large satin bow: two loops, a knot and two tails (cranberry by default). Origin at the knot, facing +z. */
export function bigBow(kit: Kit, s = 1, slot: 'berry' | 'metal' = 'berry'): THREE.Group {
  const g = group('bigBow');
  const rb = kitMaterials(kit).ribbon(slot);
  for (const sx of [-1, 1]) {
    const loop = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.065 * s, 0.014 * s, 4, 16)), rb, sx * 0.072 * s, 0.012 * s, 0, g, 'bowLoop');
    loop.scale.set(1.2, 0.75, 0.35); loop.rotation.z = sx * 0.28;
    const tail = kit.mesh(kit.box(0.045 * s, 0.17 * s, 0.01 * s, 0.003), rb, sx * 0.045 * s, -0.1 * s, 0.006, g, 'bowTail');
    tail.rotation.z = sx * 0.35;
  }
  kit.mesh(kit.box(0.05 * s, 0.045 * s, 0.035 * s, 0.01), rb, 0, 0, 0.012, g, 'bowKnot');
  return g;
}

/** The front door in the front wall. Built in the wall's frame: x along the wall (guest's left = -x as
 *  seen from the porch, which is world -x), z = 0 the wall centre plane, the ROOM on -z and the porch on +z.
 *  The leaf is hinged at the right jamb (seen from the porch) on the room-side face and opens into the room
 *  (setState 0..1); the knob turns with setTurn 0..1. */
export function frontDoor(kit: Kit): { group: THREE.Group; leaf: THREE.Group; hinge: THREE.Group; setState(s: number): void; setTurn(u: number): void; knobPoint: THREE.Object3D } {
  const g = group('frontDoor');
  const m = kitMaterials(kit);
  const t = WALL_T, w = DOOR.w, h = DOOR.h, lt = DOOR.leafT;
  const woodTex = doorWoodTexture(kit);
  const wood = fixedMat(kit, woodTex, { rough: 0.5 });
  const frameWood = m.walnut(0.2, h);
  // linings and head through the wall, stop beads
  for (const s of [-1, 1]) kit.mesh(kit.box(0.025, h + 0.025, t + 0.004, 0.002), frameWood, s * (w / 2 + 0.0125), (h + 0.025) / 2, 0, g, 'doorLining');
  kit.mesh(kit.box(w + 0.05, 0.025, t + 0.004, 0.002), frameWood, 0, h + 0.0125, 0, g, 'doorLiningHead');
  // architraves both faces (moulded walnut, plinth blocks)
  for (const face of [1, -1]) {
    const z = face * (t / 2 + 0.012);
    for (const s of [-1, 1]) {
      kit.mesh(kit.box(0.09, h + 0.09, 0.024, 0.005), frameWood, s * (w / 2 + 0.07), (h + 0.09) / 2, z, g, 'architrave');
      kit.mesh(kit.box(0.11, 0.18, 0.034, 0.005), frameWood, s * (w / 2 + 0.07), 0.09, z, g, 'plinthBlock');
    }
    kit.mesh(kit.box(w + 0.3, 0.11, 0.03, 0.006), frameWood, 0, h + 0.1, z, g, 'architraveHead');
    kit.mesh(kit.box(w + 0.36, 0.03, 0.05, 0.004), frameWood, 0, h + 0.17, z, g, 'cornice');
  }
  // leaf: hinged group at the room-side face of the RIGHT jamb (seen from the porch); the leaf runs toward
  // -x from the hinge, so every leaf x below is mirrored by X(). Opening rotates the hinge by a NEGATIVE
  // angle about y, which carries the free (knob) edge toward -z: into the room.
  const hinge = group('doorHinge');
  // the leaf hangs flush with the porch face of the wall; the pivot is on its room-side face, so the leaf
  // swings inward clear of the jamb
  hinge.position.set(w / 2 - DOOR.gap, 0, t / 2 - lt);
  g.add(hinge);
  const leaf = group('doorLeaf');
  hinge.add(leaf);
  const lw = w - 2 * DOOR.gap, lh = h - DOOR.gap;
  const X = (x: number): number => -x; // distance from the hinge edge -> leaf-local x
  const at = (x: number, y: number, z = -lt / 2): [number, number, number] => [X(x), y, z];
  const st = 0.12;
  kit.mesh(kit.box(st, lh, lt, 0.003), wood, ...at(st / 2, lh / 2), leaf, 'stile');
  kit.mesh(kit.box(st, lh, lt, 0.003), wood, ...at(lw - st / 2, lh / 2), leaf, 'stile');
  kit.mesh(kit.box(0.1, lh, lt, 0.003), wood, ...at(lw / 2, lh / 2), leaf, 'muntin');
  for (const [y, rh] of [[0.12, 0.24], [lh * 0.47, 0.18], [lh - 0.08, 0.16]] as const) kit.mesh(kit.box(lw - 2 * st, rh, lt, 0.003), wood, ...at(lw / 2, y), leaf, 'rail');
  // four raised panels (both faces), set back from the frame faces (no coplanar faces)
  const pw = (lw - 2 * st - 0.1) / 2;
  for (const [y0, y1] of [[0.24, lh * 0.47 - 0.09], [lh * 0.47 + 0.09, lh - 0.16]] as const) for (const sx of [-1, 1]) {
    const cx = lw / 2 + sx * (0.05 + pw / 2), cy = (y0 + y1) / 2, ph = y1 - y0;
    kit.mesh(kit.box(pw + 0.004, ph + 0.004, lt - 0.018, 0.004), wood, ...at(cx, cy), leaf, 'doorPanel');
    for (const face of [1, -1]) kit.mesh(kit.box(pw - 0.07, ph - 0.07, 0.012, 0.006), wood, X(cx), cy, -lt / 2 + face * (lt / 2 - 0.006), leaf, 'raisedField');
  }
  // brass butt hinges on the hinge edge (room face: the leaf swings into the room)
  for (const y of [0.26, lh / 2, lh - 0.26]) kit.mesh(kit.box(0.02, 0.1, 0.012, 0.002), m.brass(0.3), X(0.004), y, -lt - 0.004, leaf, 'hinge');
  // round brass knob on a rose, both faces, on the latch (left) edge; keyhole below. Each knob turns in its
  // own group about the door normal (the wrist turn).
  const brass = m.brass(0.24);
  const dark = fixedMat(kit, null, { color: 0x140c08, rough: 0.6 });
  const kx = X(lw - DOOR.knobInset), ky = DOOR.knobY; // the latch edge, far from the hinge
  const knobs: THREE.Group[] = [];
  for (const face of [1, -1]) {
    const z = face > 0 ? 0 : -lt; // porch face is leaf z 0, the room face -lt
    const rose = kit.mesh(kit.cyl(0.03, 0.032, 0.008, 0.6), brass, kx, ky, z + face * 0.004, leaf, 'knobRose');
    rose.rotation.x = Math.PI / 2;
    const kg = group(face > 0 ? 'knobPorch' : 'knobRoom'); kg.position.set(kx, ky, z); leaf.add(kg);
    const neck = kit.mesh(kit.cyl(0.009, 0.012, 0.034, 0.5), brass, 0, 0, face * 0.025, kg, 'knobNeck'); neck.rotation.x = Math.PI / 2;
    const ball = kit.mesh(kit.sphere(0.027, 0.7), brass, 0, 0, face * 0.052, kg, 'knob'); ball.scale.set(1, 1, 0.8);
    kit.mesh(kit.box(0.006, 0.01, 0.004, 0), brass, 0, 0.02, face * 0.072, kg, 'knobMark'); // shows the turn
    kit.mesh(kit.box(0.008, 0.02, 0.004, 0), dark, kx, ky - 0.075, z + face * 0.003, leaf, 'keyhole');
    kit.mesh(kit.box(0.03, 0.05, 0.004, 0.002), brass, kx, ky - 0.075, z + face * 0.0015, leaf, 'keyPlate');
    knobs.push(kg);
  }
  // wreath on the porch face (moves with the leaf)
  const wr = wreath.build(kit, { d: 0.5 });
  wr.group.position.set(X(lw / 2), 1.42 - wr.anchors[0].pos.y, 0.006);
  leaf.add(wr.group);
  // the point the right hand closes on: the porch knob's ball centre
  const knobPoint = new THREE.Object3D(); knobPoint.name = 'knobPoint'; knobPoint.position.set(0, 0, 0.052); knobs[0].add(knobPoint);
  leaf.position.z = lt; // leaf geometry spans z -lt..0: shifted to 0..lt, the porch side of the pivot
  const setState = (s: number): void => { hinge.rotation.y = -Math.min(1, Math.max(0, s)) * DOOR.maxAngle; };
  /** Knob turn 0..1 (about 50 degrees, clockwise as the guest sees it). */
  const setTurn = (u: number): void => { const a = -Math.min(1, Math.max(0, u)) * 0.87; knobs[0].rotation.z = a; knobs[1].rotation.z = -a; };
  setState(0);
  // warm line of light under the door, visible from the porch while closed (Q43)
  const glow = new THREE.Mesh(kit.plane(w - 0.04, 0.012), kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })));
  glow.position.set(0, 0.008, t / 2 + 0.001); glow.name = 'thresholdGlow'; g.add(glow);
  kit.mesh(kit.box(w + 0.08, 0.025, t + 0.08, 0.004), fixedMat(kit, null, { color: 0x6a5a48, rough: 0.8 }), 0, 0.0125, 0, g, 'threshold');
  // garland with lights round the frame on both faces, a big bow over each
  for (const face of [1, -1]) {
    const fz = face * (t / 2 + 0.09), xo = w / 2 + 0.17, yh = h + 0.24;
    const fr = group(face > 0 ? 'doorGarlandPorch' : 'doorGarlandRoom');
    fr.add(buildGarlandPath(kit, [V(-xo, yh, fz), V(0, yh + 0.03, fz), V(xo, yh, fz)], { lightSpacing: 0.08 }).group);
    for (const sx of [-1, 1]) fr.add(buildGarlandPath(kit, [V(sx * xo, yh - 0.02, fz), V(sx * (xo + 0.01), yh - 1.1, fz), V(sx * xo, face > 0 ? 0.15 : yh - 1.6, fz)], { lightSpacing: 0.08, taperEnd: 0.5 }).group);
    const bow = bigBow(kit, 1.5); bow.position.set(0, yh + 0.05, fz + face * 0.06); if (face < 0) bow.rotation.y = Math.PI; fr.add(bow);
    g.add(fr);
  }
  return { group: g, leaf, hinge, setState, setTurn, knobPoint };
}

/** The porch (outside the front wall, world coordinates; the house's front wall face is z = PORCH.z0). */
export function porch(kit: Kit): Piece & { snowFloor: number } {
  const g = group('porch');
  const m = kitMaterials(kit);
  const P = PORCH, cx = (P.x0 + P.x1) / 2, w = P.x1 - P.x0, d = P.z1 - P.z0;
  const snow = fixedMat(kit, null, { color: 0xe6edf8, rough: 0.92 });
  const deckWood = kit.mat({ slot: 'floor', pattern: 'planks', repeat: [w / 0.9, d / 0.9], tint: 0.85, roughness: 0.6, bump: 0.7, close: 4 });
  // deck (raised 0.0: the threshold is level with the room floor) on a stone plinth
  kit.mesh(kit.box(w, 0.06, d, 0.004), deckWood, cx, -0.03, (P.z0 + P.z1) / 2, g, 'porchDeck');
  // siding on the house front (horizontal boards), with the door opening
  const siding = kit.mat({ slot: 'tableWood', pattern: 'planks', repeat: [1.2, 6], tint: 1.25, roughness: 0.7, bump: 0.8, close: 2 });
  const sz = P.z0 + 0.001, sideH = 3.1;
  const half = (x0: number, x1: number): void => { kit.mesh(kit.box(x1 - x0, sideH, 0.03), siding, (x0 + x1) / 2, sideH / 2, sz + 0.015, g, 'siding'); };
  const dl = DOOR.x - DOOR.w / 2 - 0.12, dr = DOOR.x + DOOR.w / 2 + 0.12;
  half(ROOM.x0 - WALL_T, dl); half(dr, ROOM.x1 + WALL_T);
  kit.mesh(kit.box(dr - dl, sideH - DOOR.h - 0.27, 0.03), siding, DOOR.x, DOOR.h + 0.27 + (sideH - DOOR.h - 0.27) / 2, sz + 0.015, g, 'siding');
  // stone half walls either side of the door (front of the house) and along the porch sides
  const stone = stoneTexture(kit, 'cool');
  const stoneM = (sw: number, sh: number): THREE.MeshStandardMaterial => { const tx = stone.clone(); tx.needsUpdate = true; kit.reg.texture(tx); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(sw / 0.7, sh / 0.7); return fixedMat(kit, tx, { rough: 0.95 }); };
  for (const [x0, x1] of [[P.x0, dl - 0.05], [dr + 0.05, P.x1]] as const) kit.mesh(kit.box(x1 - x0, 0.9, 0.12, 0.008), stoneM(x1 - x0, 0.9), (x0 + x1) / 2, 0.45, sz + 0.09, g, 'frontStone');
  for (const sx of [P.x0 + 0.1, P.x1 - 0.1]) {
    kit.mesh(kit.box(0.2, 0.9, 1.2, 0.01), stoneM(1.2, 0.9), sx, 0.45, P.z0 + 0.6, g, 'sideStone');
    kit.mesh(kit.box(0.24, 0.05, 1.24, 0.004), snow, sx, 0.925, P.z0 + 0.6, g, 'snowCap');
  }
  // timber posts with arched braces, a front beam, rafters and a boarded porch ceiling
  const timber = m.walnut(0.2, P.h);
  for (const sx of [P.x0 + 0.1, P.x1 - 0.1]) {
    kit.mesh(kit.box(0.18, P.h, 0.18, 0.01), timber, sx, P.h / 2, P.z1 - 0.12, g, 'post');
    kit.mesh(kit.box(0.24, 0.12, 0.24, 0.01), timber, sx, 0.95, P.z1 - 0.12, g, 'postCollar');
    const brace = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(0.42, 0.04, 4, 10, Math.PI / 2)), timber, sx + (sx < cx ? 0.42 : -0.42), P.h - 0.62, P.z1 - 0.12, g, 'brace');
    brace.rotation.z = sx < cx ? Math.PI / 2 : 0;
    for (const [bx] of [[sx]]) kit.mesh(kit.box(0.04, 0.04, 0.03, 0.004), m.brass(0.3), bx, P.h - 0.25, P.z1 - 0.02, g, 'postBolt');
  }
  kit.mesh(kit.box(w, 0.24, 0.2, 0.01), timber, cx, P.h - 0.12, P.z1 - 0.12, g, 'frontBeam');
  for (let i = 0; i <= 4; i++) kit.mesh(kit.box(0.12, 0.16, d, 0.008), timber, P.x0 + 0.2 + (i * (w - 0.4)) / 4, P.h - 0.08, (P.z0 + P.z1) / 2, g, 'rafter');
  kit.mesh(kit.box(w, 0.04, d, 0.002), kit.mat({ slot: 'tableWood', pattern: 'planks', repeat: [w / 0.9, 3], tint: 1.1, roughness: 0.7 }), cx, P.h + 0.02, (P.z0 + P.z1) / 2, g, 'porchCeiling');
  // railings toward the front (wooden balusters with snow on the top rail)
  for (const sx of [P.x0 + 0.1, P.x1 - 0.1]) {
    const z0 = P.z0 + 1.25, z1 = P.z1 - 0.25;
    kit.mesh(kit.box(0.08, 0.06, z1 - z0, 0.006), timber, sx, 0.92, (z0 + z1) / 2, g, 'topRail');
    kit.mesh(kit.box(0.12, 0.05, z1 - z0, 0.004), snow, sx, 0.97, (z0 + z1) / 2, g, 'snowRail');
    for (let z = z0 + 0.1; z < z1; z += 0.16) kit.mesh(kit.box(0.04, 0.85, 0.04, 0.004), timber, sx, 0.47, z, g, 'baluster');
  }
  // snow drifts along the deck edges (central approach clear, Q43)
  for (const sx of [P.x0 + 0.32, P.x1 - 0.32]) kit.mesh(kit.box(0.26, 0.05, d - 1.4, 0.02), snow, sx, 0.02, P.z0 + 1.3 + (d - 1.4) / 2, g, 'snowDrift');
  kit.mesh(kit.box(w + 0.2, 0.04, 0.3, 0.02), snow, cx, 0.0, P.z1 + 0.05, g, 'snowEdge');
  // woven doormat with a red border, directly before the threshold
  const mat = fixedMat(kit, canvasTexture(kit, 128, 64, (c, W, H) => {
    c.fillStyle = '#b07c3c'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) for (let x = (y / 2) % 2 ? 0 : 2; x < W; x += 4) { c.fillStyle = 'rgba(80,46,18,0.35)'; c.fillRect(x, y, 2, 1); }
    c.strokeStyle = '#8c1c22'; c.lineWidth = 4; c.strokeRect(8, 8, W - 16, H - 16); c.lineWidth = 2; c.strokeRect(16, 16, W - 32, H - 32);
  }), { rough: 1 });
  kit.mesh(kit.box(0.9, 0.018, 0.55, 0.004), mat, DOOR.x, 0.009, P.z0 + 0.42, g, 'doormat');
  // lanterns: two brass wall lanterns flanking the door, one hanging from the ceiling
  const lanterns: THREE.Vector3[] = [];
  const glass = kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xe8a050, toneMapped: false }));
  const lantern = (x: number, y: number, z: number, hang: boolean): void => {
    const lg = group('porchLantern');
    lg.position.set(x, y, z);
    kit.mesh(kit.box(0.16, 0.26, 0.16, 0.006), m.brass(0.3), 0, 0, 0, lg, 'lanternFrame').scale.set(1, 1, 1);
    const pane = new THREE.Mesh(kit.box(0.13, 0.2, 0.13, 0), glass); pane.name = 'lanternGlass'; lg.add(pane);
    kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(0.13, 0.1, 4)), m.brass(0.3), 0, 0.18, 0, lg, 'lanternRoof').rotation.y = Math.PI / 4;
    kit.mesh(kit.cyl(0.07, 0.07, 0.03, 0.5), m.brass(0.3), 0, -0.15, 0, lg, 'lanternBase');
    const flame = new THREE.Mesh(kit.sphere(0.012, 0.5), glass); flame.name = 'flame'; lg.add(flame);
    if (hang) kit.mesh(kit.cyl(0.006, 0.006, 0.42, 0.3), m.brass(0.3), 0, 0.44, 0, lg, 'lanternChain');
    else kit.mesh(kit.box(0.04, 0.32, 0.08, 0.004), m.brass(0.3), 0, 0.05, -0.12, lg, 'lanternBracket');
    // the frame shades the glass except for the four faces: draw the frame as edges, so cut it open
    (lg.children[0] as THREE.Mesh).visible = false;
    for (const sx of [-1, 1]) for (const szz of [-1, 1]) kit.mesh(kit.box(0.015, 0.26, 0.015, 0), m.brass(0.3), sx * 0.075, 0, szz * 0.075, lg, 'lanternEdge');
    g.add(lg);
    lanterns.push(new THREE.Vector3(x, y, z));
  };
  lantern(DOOR.x - DOOR.w / 2 - 0.42, 1.55, P.z0 + 0.16, false);
  lantern(DOOR.x + DOOR.w / 2 + 0.42, 1.55, P.z0 + 0.16, false);
  lantern(DOOR.x, P.h - 0.36, P.z0 + 1.0, true);
  // small snow-dusted tree in a patterned red pot on the left; three stacked presents on the right
  const potTex = canvasTexture(kit, 64, 32, (c, W, H) => { c.fillStyle = '#b01e2a'; c.fillRect(0, 0, W, H); c.strokeStyle = '#f0e2c8'; c.lineWidth = 2; for (let x = 8; x < W; x += 16) { c.beginPath(); c.moveTo(x - 5, H / 2); c.lineTo(x + 5, H / 2); c.moveTo(x, H / 2 - 5); c.lineTo(x, H / 2 + 5); c.stroke(); } c.fillStyle = '#f0e2c8'; c.fillRect(0, 2, W, 2); c.fillRect(0, H - 4, W, 2); });
  kit.mesh(kit.cyl(0.17, 0.13, 0.3, 0.8), fixedMat(kit, potTex, { rough: 0.6 }), DOOR.x - DOOR.w / 2 - 0.5, 0.15, P.z0 + 0.4, g, 'treePot');
  const small = christmasTree.build(kit, { h: 0.9, r: 0.28, lights: 0 });
  small.group.position.set(DOOR.x - DOOR.w / 2 - 0.5, 0.28, P.z0 + 0.4);
  small.group.traverse((o) => { if (o.name === 'treeGlow') o.visible = false; });
  g.add(small.group);
  for (const [sx, sz, rot] of [[0.2, -0.05, 0.2], [-0.15, 0.1, -0.3]] as const) kit.mesh(kit.box(0.14, 0.04, 0.12, 0.02), snow, DOOR.x - DOOR.w / 2 - 0.5 + sx * 0.6, 0.63 + Math.abs(sz), P.z0 + 0.4 + sz, g, 'potSnow').rotation.y = rot;
  let y = 0;
  const px = DOOR.x + DOOR.w / 2 + 0.48;
  for (const [o, rot] of [[{ ...GIFT_VARIANTS.big, w: 0.34, h: 0.24, d: 0.3, wrap: { mask: 'stars' as const, base: 'card' as const, second: 'giftB' as const, third: 'metal' as const, tile: 0.12 } }, 0.05], [{ ...GIFT_VARIANTS.cube, w: 0.28, h: 0.2, d: 0.26 }, -0.12], [{ ...GIFT_VARIANTS.small, w: 0.2, h: 0.17, d: 0.2, ribbon: 1, bow: 1, wrap: { mask: 'stars' as const, base: 'card' as const, second: 'giftA' as const, third: 'metal' as const, tile: 0.1 } }, 0.2]] as const) {
    const gift = buildGift(kit, o as Parameters<typeof buildGift>[1]);
    gift.group.position.set(px, y, P.z0 + 0.38); gift.group.rotation.y = rot; g.add(gift.group);
    y += o.h;
  }
  // a candle lantern on the deck by the posts, for warmth at the foreground edge
  const cand = pillarCandle(kit, 0.14, 0.04, 3); cand.group.position.set(P.x1 - 0.45, 0, P.z1 - 0.5); g.add(cand.group);
  g.userData.lanterns = lanterns;
  return { group: g, snowFloor: 0, tick: (t) => cand.tick?.(t) };
}

/** The snowy night around the house: snow ground, snow-covered pines, a painted sky and distant village
 *  (no neighbour's house here; that is outside the window). Visible past the porch sides. */
export function exterior(kit: Kit): THREE.Group {
  const g = group('exterior');
  const snow = fixedMat(kit, null, { color: 0xd8e2f2, rough: 0.95 });
  const ground = new THREE.Mesh(kit.plane(40, 40), snow); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.08, 8); ground.name = 'snowGround'; g.add(ground);
  const pineMat = fixedMat(kit, null, { color: 0x173528, rough: 0.9 });
  const pine = (x: number, z: number, h: number): void => {
    for (let k = 0; k < 4; k++) {
      const r = h * 0.3 * (1 - k * 0.2), y = h * 0.2 + k * h * 0.2;
      const tier = kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(1, 1, 7)), pineMat, x, y, z, g, 'pineTier');
      tier.scale.set(r, h * 0.32, r);
      const cap = kit.mesh(kit.reg.geometry(new THREE.ConeGeometry(1, 1, 7)), snow, x, y + h * 0.06, z, g, 'pineSnow');
      cap.scale.set(r * 0.82, h * 0.2, r * 0.82);
    }
  };
  for (const [x, z, h] of [[-4.2, 3.6, 3.2], [-5.0, 6.5, 4], [-3.4, 8.2, 3.6], [1.6, 4.4, 2.6], [2.8, 6.8, 3.8], [3.9, 3.2, 3.4], [-1.2, 9.5, 4.2], [5.5, 9, 4.5], [-6.5, 1, 4]] as const) pine(x, z, h);
  // painted sky dome segment (behind everything seen from the porch and through the window)
  const skyTex = nightTexture(kit, false);
  const sky = new THREE.Mesh(kit.reg.geometry(new THREE.CylinderGeometry(22, 22, 16, 32, 1, true)), kit.reg.material(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })));
  sky.position.set(0, 4.5, 0); sky.name = 'skyDome';
  skyTex.wrapS = THREE.RepeatWrapping; skyTex.repeat.set(3, 1);
  g.add(sky);
  return g;
}

/** The view through the large window: a painted panel with the neighbour's warmly lit house, pines and the
 *  starry sky (Q33), a short way outside the left wall. Origin at the panel centre; faces +x. */
export function windowView(kit: Kit, w: number, h: number): THREE.Mesh {
  const tex = nightTexture(kit, true);
  const m = new THREE.Mesh(kit.plane(w, h), kit.reg.material(new THREE.MeshBasicMaterial({ map: tex, color: 0xd0d8ec, fog: false })));
  m.rotation.y = Math.PI / 2; m.name = 'windowView';
  return m;
}

/** The garden outside the living-room window (refinement direction: a boundary fence with bushes screening
 *  roughly the lower half of the window's view, snow on everything). Real geometry close to the window, in
 *  front of the painted night view: a low picket fence about 1 m out and a row of rounded, snow-capped
 *  bushes just behind it, tall enough (~1.15 m) to screen the lower half of the window from the walking
 *  route. World coordinates; `x0` is the window wall's outer face, `zc` the window's centre. */
export function gardenOutside(kit: Kit, x0: number, zc: number): THREE.Group {
  const g = group('gardenOutside');
  const wood = fixedMat(kit, null, { color: 0x5a463c, rough: 0.9 });
  const snow = fixedMat(kit, null, { color: 0xe4ebf6, rough: 0.95 });
  const leaf = fixedMat(kit, null, { color: 0x1b3a2a, rough: 0.95 });
  const leaf2 = fixedMat(kit, null, { color: 0x22472f, rough: 0.95 });
  const fx = x0 - 1.0, len = 5.2;
  for (let z = zc - len / 2; z <= zc + len / 2 + 1e-6; z += 0.26) {
    kit.mesh(kit.box(0.05, 0.85, 0.07, 0.006), wood, fx, 0.4, z, g, 'picket');
    kit.mesh(kit.box(0.07, 0.035, 0.09, 0.006), snow, fx, 0.84, z, g, 'picketSnow');
  }
  for (const y of [0.3, 0.66]) kit.mesh(kit.box(0.035, 0.07, len, 0.006), wood, fx + 0.04, y, zc, g, 'fenceRail');
  kit.mesh(kit.box(0.06, 0.03, len, 0.006), snow, fx + 0.04, 0.715, zc, g, 'railSnow');
  const r = seededLocal(41);
  for (let z = zc - len / 2 + 0.2, i = 0; z <= zc + len / 2; z += 0.55 + r() * 0.2, i++) {
    const bx = fx - 0.45 - r() * 0.2, h = 0.95 + r() * 0.35, w = 0.45 + r() * 0.15;
    for (let k = 0; k < 3; k++) {
      const s = kit.mesh(kit.sphere(1, 0.6), k % 2 ? leaf2 : leaf, bx + (k - 1) * 0.12, h * (0.35 + k * 0.12), z + (k - 1) * w * 0.35, g, 'bush');
      s.scale.set(w * 0.75, h * 0.45, w * 0.7);
    }
    const cap = kit.mesh(kit.sphere(1, 0.6), snow, bx, h * 0.72, z, g, 'bushSnow');
    cap.scale.set(w * 0.62, h * 0.16, w * 0.58);
  }
  return g;
}

function seededLocal(seed: number): () => number { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
