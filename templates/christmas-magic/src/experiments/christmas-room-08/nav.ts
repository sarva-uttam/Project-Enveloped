// Christmas room 08: demo-only walking in plan view (no three.js). The walker is a circle of radius WALK.radius
// on one floor level: no flying, no jumping, no stepping down from the porch. Colliders are walls (segments),
// furniture (boxes, optionally turned, and circles) and the porch edges, all derived from layout.ts.
//
// Movement integrates in sub-steps no longer than a fraction of the radius, and after each sub-step the walker
// is pushed out of every collider it overlaps (sliding along walls rather than stopping dead), so a long frame
// cannot carry it through anything.
import {
  ARMCHAIR, CHIMNEY, DOOR, DOOR_HINGE, DOOR_HINGE_CONFIG, FORE, HORSE, PORCH, ROOM, SHELF, SOFA, TABLE, TRAIN, TREE, WALK,
} from './layout';

export type XZ = [number, number];
export type Collider =
  | { kind: 'seg'; name: string; a: XZ; b: XZ }
  | { kind: 'box'; name: string; c: XZ; h: XZ; rot?: number }
  | { kind: 'circle'; name: string; c: XZ; r: number };

/** Closest point on a collider to p. */
export function closest(p: XZ, col: Collider): XZ {
  if (col.kind === 'circle') {
    const dx = p[0] - col.c[0], dz = p[1] - col.c[1], d = Math.hypot(dx, dz);
    return d <= col.r ? [p[0], p[1]] : [col.c[0] + (dx / d) * col.r, col.c[1] + (dz / d) * col.r];
  }
  if (col.kind === 'seg') {
    const [ax, az] = col.a, [bx, bz] = col.b, abx = bx - ax, abz = bz - az, l2 = abx * abx + abz * abz;
    const u = l2 > 0 ? Math.min(1, Math.max(0, ((p[0] - ax) * abx + (p[1] - az) * abz) / l2)) : 0;
    return [ax + u * abx, az + u * abz];
  }
  const r = col.rot ?? 0, cs = Math.cos(r), sn = Math.sin(r);
  // into the box frame (rotation about +y, three.js convention: x' = x cos + z sin ... inverse below)
  const dx = p[0] - col.c[0], dz = p[1] - col.c[1];
  const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
  const qx = Math.min(col.h[0], Math.max(-col.h[0], lx)), qz = Math.min(col.h[1], Math.max(-col.h[1], lz));
  return [col.c[0] + qx * cs + qz * sn, col.c[1] - qx * sn + qz * cs];
}

/** Distance from p to a collider (0 inside a box or circle). */
export const distanceTo = (p: XZ, col: Collider): number => { const q = closest(p, col); return Math.hypot(p[0] - q[0], p[1] - q[1]); };

/** True when a walker of radius r at p overlaps nothing. */
export function isFree(p: XZ, r: number = WALK.radius, cols: readonly Collider[] = COLLIDERS): boolean {
  return cols.every((c) => distanceTo(p, c) >= r - 1e-9);
}

function pushOut(p: XZ, r: number, cols: readonly Collider[], from: XZ): XZ {
  let x = p[0], z = p[1];
  for (let iter = 0; iter < 4; iter++) {
    let moved = false;
    for (const col of cols) {
      const q = closest([x, z], col);
      let dx = x - q[0], dz = z - q[1], d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d < 1e-9) { // centre on the collider: push back towards where the step came from
        dx = from[0] - q[0]; dz = from[1] - q[1]; d = Math.hypot(dx, dz);
        if (d < 1e-9) { dx = 1; dz = 0; d = 1; }
      }
      x = q[0] + (dx / d) * (r + 1e-6); z = q[1] + (dz / d) * (r + 1e-6);
      moved = true;
    }
    if (!moved) break;
  }
  return [x, z];
}

/** Move a walker from p by (dx, dz), in sub-steps, sliding along whatever it meets. */
export function move(p: XZ, dx: number, dz: number, r: number = WALK.radius, cols: readonly Collider[] = COLLIDERS): XZ {
  const len = Math.hypot(dx, dz), steps = Math.max(1, Math.ceil(len / (r * 0.25)));
  let cur: XZ = [p[0], p[1]];
  for (let i = 0; i < steps; i++) {
    const prev = cur;
    cur = pushOut([cur[0] + dx / steps, cur[1] + dz / steps], r, cols, prev);
    if (!isFree(cur, r, cols)) cur = prev; // a corner it cannot resolve: stay put this sub-step
  }
  return cur;
}

/** Props at eye height on or beside walls (camera clipping guards): the porch wall lanterns, the east-wall
 *  sconce, and the door-frame garland's side runs on both faces (fronds stand out from the wall). */
export const EYE_PROPS: readonly Collider[] = (() => {
  const xl = DOOR.x - DOOR.halfW - 0.1, xr = DOOR.x + DOOR.halfW + 0.1, xlIn = DOOR.x - DOOR.halfW - 0.26;
  const sconceZ = (ARMCHAIR.z + SOFA.z0) / 2;
  return [
    { kind: 'circle', name: 'porchLanternW', c: [DOOR.x - 0.95, 0.3], r: 0.14 },
    { kind: 'circle', name: 'porchLanternE', c: [DOOR.x + 0.95, 0.3], r: 0.14 },
    { kind: 'circle', name: 'sconce', c: [ROOM.halfW - 0.14, sconceZ], r: 0.14 },
    { kind: 'box', name: 'garlandOutW', c: [xl, 0.3], h: [0.12, 0.16] }, { kind: 'box', name: 'garlandOutE', c: [xr, 0.3], h: [0.12, 0.16] },
    { kind: 'box', name: 'garlandInW', c: [xlIn, -0.22], h: [0.12, 0.16] }, { kind: 'box', name: 'garlandInE', c: [xr, -0.22], h: [0.12, 0.16] },
  ];
})();

/** Every collider in the demo (walls with the doorway gap, door parts, porch edges and pillars, furniture). */
export const COLLIDERS: readonly Collider[] = (() => {
  const W = ROOM.halfW, B = ROOM.backZ, dl = DOOR.x - DOOR.halfW, dr = DOOR.x + DOOR.halfW, jd = DOOR.jambDepth / 2;
  const seg = (name: string, a: XZ, b: XZ): Collider => ({ kind: 'seg', name, a, b });
  const box = (name: string, cx: number, cz: number, hx: number, hz: number, rot?: number): Collider => ({ kind: 'box', name, c: [cx, cz], h: [hx, hz], rot });
  const circle = (name: string, cx: number, cz: number, r: number): Collider => ({ kind: 'circle', name, c: [cx, cz], r });
  const leafA = DOOR.openDeg * Math.PI / 180;
  const P = PORCH, pr = P.pillar / 2;
  return [
    // room walls (inside faces) and the entrance wall either side of the doorway
    seg('westWall', [-W, 0], [-W, B]), seg('eastWall', [W, 0], [W, B]), seg('northWall', [-W, B], [W, B]),
    seg('southWallW', [-W, 0], [dl, 0]), seg('southWallE', [dr, 0], [W, 0]),
    // the entrance wall seen from the porch (the house front either side of the porch)
    seg('frontW', [P.x0, 0], [dl, 0]), seg('frontE', [dr, 0], [P.x1, 0]),
    box('jambW', dl - 0.06, 0, 0.06, jd), box('jambE', dr + 0.06, 0, 0.06, jd),
    // the open door leaf (held open), with the wreath standing about 0.2 m off its outer face towards the doorway
    box('doorLeaf', DOOR_HINGE[0] + (DOOR_HINGE_CONFIG.width / 2) * Math.cos(leafA) + 0.09 * Math.sin(leafA), DOOR_HINGE[1] - (DOOR_HINGE_CONFIG.width / 2) * Math.sin(leafA) + 0.09 * Math.cos(leafA), DOOR_HINGE_CONFIG.width / 2, 0.13, leafA),
    ...EYE_PROPS,
    // porch: open sides and the front edge (the top step) are edges, not drops; pillars at the front corners
    seg('porchWest', [P.x0, 0], [P.x0, P.z1]), seg('porchEast', [P.x1, 0], [P.x1, P.z1]), seg('porchFront', [P.x0, P.z1], [P.x1, P.z1]),
    box('pillarW', P.x0 + pr, P.z1 - pr, pr, pr), box('pillarE', P.x1 - pr, P.z1 - pr, pr, pr),
    // fireplace and hearth
    box('chimney', 0, (B + CHIMNEY.front) / 2, CHIMNEY.halfW, (CHIMNEY.front - B) / 2),
    box('hearth', 0, CHIMNEY.front + CHIMNEY.hearth.d / 2, CHIMNEY.hearth.halfW, CHIMNEY.hearth.d / 2),
    // tree corner: tree with its presents, the train, the rocking horse
    circle('tree', TREE.x, TREE.z, TREE.r + 0.08), circle('train', TRAIN.x, TRAIN.z, TRAIN.r + 0.06),
    box('rockingHorse', HORSE.x, HORSE.z, 0.45, 0.2, HORSE.rot),
    // seating side
    box('shelf', (SHELF.x0 + SHELF.x1) / 2, B + SHELF.d / 2, (SHELF.x1 - SHELF.x0) / 2, SHELF.d / 2),
    circle('armchair', ARMCHAIR.x, ARMCHAIR.z, 0.5),
    box('sofa', SOFA.x, (SOFA.z0 + SOFA.z1) / 2, SOFA.d / 2, (SOFA.z1 - SOFA.z0) / 2 + 0.05),
    box('coffeeTable', TABLE.x, TABLE.z, TABLE.w / 2 + 0.03, TABLE.l / 2 + 0.03),
    circle('sideTable', FORE.sideTable.x, FORE.sideTable.z, FORE.sideTable.r + 0.03), circle('poinsettia', FORE.potL.x, FORE.potL.z, 0.3),
  ];
})();
