// Christmas room 08 (eight-reference environment demo): every position and dimension in one place (metres;
// x east, y up, z south towards the entrance; the references' "north view" looks along -z).
//
// Spatial authority: reference 6 (the overhead view), the only plan-like image supplied (no annotated floor
// plan came with this brief). It is not to scale; its interior (px 140..1060 across, 70..1100 deep) is read as
// a 5.2 m x 5.8 m room, and where it draws a fixture far too deep (the chimney) a realistic size is used.
// The other seven images guide appearance; their conflicts and the choices made are in the demo's record.
//
// Navigation colliders (nav.ts) are derived from these values, so moving furniture moves its collider too.

export type V3 = readonly [number, number, number];

/** Overhead reference pixel -> room metres (x, z). */
export const plan = (px: number, py: number): [number, number] => [(px - 600) * 0.00565, (py - 1100) * 0.00565];

/** Room shell: interior 5.2 x 5.8 m, 2.35 m walls under a segmental barrel vault rising to 3.6 m (references 1,
 *  3, 4 and 5 show a curved vault with curved ribs and a beam along its crown). */
export const ROOM = { halfW: 2.6, backZ: -5.8, frontZ: 0, wallH: 2.35, ridgeY: 3.6, wallT: 0.14 } as const;
/** The vault: a circular arc across the room through both wall tops and the crown. */
export const VAULT = (() => {
  const c = 2 * ROOM.halfW, h = ROOM.ridgeY - ROOM.wallH, r = (c * c / 4 + h * h) / (2 * h);
  return { r, cy: ROOM.ridgeY - r, half: Math.asin(ROOM.halfW / r) } as const;
})();
/** Vault height at x (inside face). */
export const vaultY = (x: number): number => VAULT.cy + Math.sqrt(Math.max(0, VAULT.r * VAULT.r - x * x));
/** Curved ribs across the vault (z), five bays as reference 5. */
export const RIBS_Z = [-0.55, -1.72, -2.9, -4.08, -5.25] as const;

/** Entrance door in the south wall, left of centre (reference 6), hinged on the west jamb, opening inward.
 *  Held open in this demo (see shell.ts). Opening 0.95 m: wide enough for the walker with a clear margin. */
export const DOOR = { x: -1.0, halfW: 0.475, h: 2.1, leaf: 0.05, openDeg: 100, jambDepth: 0.3 } as const;
export const DOOR_HINGE: readonly [number, number] = [DOOR.x - DOOR.halfW, -DOOR.jambDepth / 2];
export const DOOR_HINGE_CONFIG = { width: 2 * DOOR.halfW - 0.02, openDeg: DOOR.openDeg, hingeSide: 'left', swing: 'inward' } as const;

/** West-wall window with velvet curtains and a swag (references 1, 2, 4; reference 6 places it in the wall's
 *  north half, reference 2 centres it: centred on the tree-to-door span). */
export const WINDOW = { z0: -4.35, z1: -2.45, y0: 0.9, y1: 2.12 } as const;

/** Stone fireplace on the north wall, centred, with a breast that tapers above the mantel (references 1, 6). */
export const CHIMNEY = {
  halfW: 0.95, front: -5.38, taperFrom: 1.95, topHalfW: 0.58,
  open: { halfW: 0.52, bottom: 0.16, top: 0.9, depth: 0.32 },
  mantelY: 1.32, mantelHalfW: 1.1, mantelD: 0.3,
  hearth: { halfW: 1.05, d: 0.45, h: 0.1 },
} as const;

/** Tree corner (north-west), with presents, the toy train and the rocking horse (references 1, 2, 6). */
export const TREE = { x: -1.72, z: -4.55, h: 2.5, r: 0.82 } as const;
export const TRAIN = { x: -1.55, z: -3.72, r: 0.42 } as const;
export const HORSE = { x: -2.17, z: -3.0, rot: Math.PI / 2 + 0.3 } as const;

/** Shelving in the north-east corner, the armchair angled out of it, the sofa along the east wall (references 1, 3, 6). */
export const SHELF = { x0: 1.35, x1: 2.55, h: 2.2, d: 0.34, shelves: [0.5, 0.95, 1.4, 1.85] } as const;
export const ARMCHAIR = { x: 1.62, z: -3.95, rot: -0.8 } as const;
export const SOFA = { x: 2.08, z0: -3.3, z1: -0.75, seatH: 0.46, d: 0.92 } as const;

/** Snowflake rug and the long coffee table on it, long axis north-south (reference 6). */
export const RUG = { x: 0.42, w: 2.1, z0: -0.4, z1: -3.25 } as const;
export const TABLE = { x: 0.45, z: -1.85, w: 0.72, l: 1.6, h: 0.46 } as const;

/** Lantern hanging from the crown beam over the room's centre (references 1, 3, 4, 5). */
export const LANTERN = { x: 0, y: 2.82, z: -2.75 } as const;
export const BUNTING = { z: -5.1, y: 3.05, halfW: 0.9, sag: 0.12 } as const;

/** Round side table with gingerbread house and snow globe by the door, a poinsettia below the window
 *  (references 2, 4, 6). The previous experiment's Santa, sleigh and floor lanterns appear in none of the eight
 *  references and are left out. */
export const FORE = {
  sideTable: { x: -2.15, z: -1.08, r: 0.42 },
  potL: { x: -2.28, z: -1.85 },
} as const;

/** Covered porch outside the door (references 6, 7, 8): raised plank deck, two stone pillars carrying timber
 *  posts, a gabled roof on braces, lanterns hanging from the braces, three steps down to the snowy path.
 *  2.7 m deep: references 7 and 8 show a deeper porch than reference 6 draws, and the depth lets the portrait
 *  frame the whole decorated doorway as reference 7 does. */
export const PORCH = { x0: -2.45, x1: 0.45, z1: 2.7, eaveY: 2.5, ridgeY: 3.25, pillar: 0.5, pillarH: 0.85 } as const;
export const GROUND_Y = -0.45;
export const STEPS = { halfW: 0.8, n: 3, rise: 0.15, run: 0.32 } as const;

/** Exterior: the winding path to the village and where the village sits (south and south-west). */
export const PATH_PTS: readonly (readonly [number, number])[] = [[DOOR.x, PORCH.z1 + 1.0], [-0.6, 6], [-2.2, 10], [-1.0, 15], [1.6, 20], [0.4, 26], [-1.5, 32]];

/** Walking: standing eye height, walker radius, speed (m/s), turn speed for keys (rad/s), vertical field. */
export const WALK = { eye: 1.6, radius: 0.24, speed: 1.3, turn: 1.9, vfov: 84, pitchMax: 1.2 } as const;

/** Eight reference-matched review poses (position, look target). */
export interface Pose { pos: V3; look: V3; label: string; ref: string }
export const REFERENCE_VIEWS: readonly Pose[] = [
  { label: 'fireplace wall', ref: '1 north view', pos: [0.3, 1.6, -0.4], look: [0.15, 1.3, -5.8] },
  { label: 'window and tree wall', ref: '2 west view', pos: [1.25, 1.6, -2.6], look: [-2.6, 1.25, -3.3] },
  { label: 'seating and shelving wall', ref: '3 east view', pos: [-1.6, 1.6, -2.2], look: [2.6, 1.0, -2.6] },
  { label: 'entrance wall from inside', ref: '4 south view', pos: [-0.25, 1.6, -4.6], look: [-0.7, 1.15, 0] },
  { label: 'ceiling', ref: '5 vaulted ceiling', pos: [-0.5, 1.5, -1.0], look: [-0.2, 3.4, -3.6] },
  { label: 'floor and layout from above', ref: '6 overhead', pos: [-0.2, 3.3, -0.55], look: [-0.05, 0.0, -3.45] },
  { label: 'porch facing the door', ref: '7 porch, closed door', pos: [DOOR.x, 1.6, 2.42], look: [DOOR.x, 1.25, -0.2] },
  { label: 'porch looking outward', ref: '8 porch outward', pos: [DOOR.x, 1.6, 0.35], look: [DOOR.x, 1.0, 10] },
];
/** Where exploration starts: on the porch, facing the door (reference 7). */
export const START = REFERENCE_VIEWS[6];
