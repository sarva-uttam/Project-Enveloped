// Christmas room experiment 01: every position and dimension in one place (metres; x right, y up, z towards
// the viewer). The room is read from a single portrait reference (see docs/experiments/christmas-room-01):
// a timber doorway in the foreground, a long rug leading to a stone fireplace on the back wall, the tree and a
// snowy window on the left, red seating and shelving on the right, a coffee table on the rug.
// Depths and everything outside the reference's view are assumptions (recorded in the experiment README).

export type V3 = readonly [number, number, number];

/** Room shell. The doorway is the room's front opening at z = 0; the viewer starts in the hall behind it. */
export const ROOM = { halfW: 2.5, backZ: -5.75, frontZ: 0, wallH: 2.6, ridgeY: 3.8, hallZ: 3.8, hallHalfW: 1.7 } as const;

/** Timber doorway (inner opening half width, post section, height to the underside of the lintel). */
export const DOOR = { halfW: 1.18, postW: 0.2, postD: 0.3, h: 2.75, lintelH: 0.3 } as const;

/** Roof trusses: tie beams across the room at these depths. */
export const TRUSS_Z = [-1.2, -2.9, -4.55] as const;

/** Stone chimney breast on the back wall, firebox opening and mantel. */
export const CHIMNEY = {
  halfW: 1.2, front: -5.25,
  open: { halfW: 0.6, bottom: 0.16, top: 0.95, depth: 0.42 },
  mantelY: 1.34, mantelHalfW: 1.38, mantelD: 0.32,
  hearth: { halfW: 1.28, d: 0.45, h: 0.1 },
} as const;

/** Window on the left wall (z range, sill and head heights) and the night view behind it. */
export const WINDOW = { z0: -4.25, z1: -2.3, y0: 0.95, y1: 2.35, viewX: -4.4 } as const;

/** Christmas tree (centre on the floor, height including the topper, widest radius). */
export const TREE = { x: -1.5, z: -3.3, h: 2.5, r: 0.84 } as const;

/** Toy train track around the front of the tree. */
export const TRAIN = { x: -1.22, z: -2.58, r: 0.5 } as const;

/** Rocking horse (left, between tree and doorway), facing the room centre. */
export const HORSE = { x: -1.6, z: -1.45, rot: 0.55 } as const;

/** Sofa along the right wall (seat facing -x), the armchair near the back corner. */
export const SOFA = { x: 1.98, z0: -3.95, z1: -1.75, seatH: 0.46, d: 0.92 } as const;
export const ARMCHAIR = { x: 1.66, z: -4.62, rot: -0.95 } as const;

/** Decorated shelving on the back wall, right of the chimney. */
export const SHELF = { x0: 1.3, x1: 2.46, h: 2.5, d: 0.34, shelves: [0.5, 0.98, 1.46, 1.94] } as const;

/** Coffee table on the rug (long axis along z). */
export const TABLE = { x: 0.42, z: -2.85, w: 0.74, l: 1.35, h: 0.46 } as const;

/** Long rug from the hall to the hearth. */
export const RUG = { x: 0.05, w: 2.2, z0: 2.5, z1: -4.75 } as const;

/** Hanging lantern on the ridge, bunting in front of the chimney. */
export const LANTERN = { x: 0, y: 2.78, z: -2.35 } as const;
export const BUNTING = { z: -4.75, y: 3.05, halfW: 1.3, sag: 0.15 } as const;

/** Foreground pieces just behind and in front of the doorway (framing the portrait like the reference). */
export const FORE = {
  sideTable: { x: -0.9, z: 0.35 },
  santa: { x: -1.06, z: -0.32 },
  sleigh: { x: -1.06, z: 0.6 },
  potL: { x: -0.86, z: -0.15 },
  lanternsR: { x: 0.98, z: 0.95 },
  potR: { x: 1.02, z: 0.28 },
} as const;

/** Furniture footprints (centre, half sizes) used to check that the camera path stays clear. */
export interface Footprint { name: string; x: number; z: number; hx: number; hz: number }
export const FOOTPRINTS: readonly Footprint[] = [
  { name: 'table', x: TABLE.x, z: TABLE.z, hx: TABLE.w / 2, hz: TABLE.l / 2 },
  { name: 'tree', x: TREE.x, z: TREE.z, hx: TREE.r, hz: TREE.r },
  { name: 'train', x: TRAIN.x, z: TRAIN.z, hx: TRAIN.r + 0.05, hz: TRAIN.r + 0.05 },
  { name: 'horse', x: HORSE.x, z: HORSE.z, hx: 0.45, hz: 0.45 },
  { name: 'sofa', x: SOFA.x, z: (SOFA.z0 + SOFA.z1) / 2, hx: SOFA.d / 2, hz: (SOFA.z1 - SOFA.z0) / 2 },
  { name: 'armchair', x: ARMCHAIR.x, z: ARMCHAIR.z, hx: 0.5, hz: 0.5 },
  { name: 'sideTable', x: FORE.sideTable.x, z: FORE.sideTable.z, hx: 0.36, hz: 0.36 },
  { name: 'santa', x: FORE.santa.x, z: FORE.santa.z, hx: 0.25, hz: 0.25 },
  // the sleigh group runs from its origin to the reindeer ahead of it (+x): footprint centred between
  { name: 'sleigh', x: FORE.sleigh.x + 0.22, z: FORE.sleigh.z, hx: 0.5, hz: 0.28 },
  { name: 'potL', x: FORE.potL.x, z: FORE.potL.z, hx: 0.3, hz: 0.3 },
  { name: 'lanternsR', x: FORE.lanternsR.x, z: FORE.lanternsR.z, hx: 0.2, hz: 0.2 },
  { name: 'potR', x: FORE.potR.x, z: FORE.potR.z, hx: 0.3, hz: 0.3 },
  { name: 'doorPostL', x: -DOOR.halfW - DOOR.postW / 2, z: 0, hx: DOOR.postW / 2, hz: DOOR.postD / 2 },
  { name: 'doorPostR', x: DOOR.halfW + DOOR.postW / 2, z: 0, hx: DOOR.postW / 2, hz: DOOR.postD / 2 },
];

/** Camera shots: eye position, look target and the horizontal field of view kept on the portrait. */
export interface Shot { pos: V3; look: V3; hfov: number }
export const SHOTS = {
  /** Threshold view composed after the reference (doorway at the frame edges, fireplace above centre). */
  start: { pos: [0.15, 1.52, 2.4], look: [0.12, 0.62, -4.6], hfov: 54 },
  /** Inside the room, about 1.7 m short of the coffee table: fireplace centred, tree left, sofa right. */
  end: { pos: [-0.1, 1.42, -0.45], look: [0.02, 1.0, -5.4], hfov: 60 },
} as const satisfies Record<string, Shot>;

/** Path between the shots: straight through the doorway's centre, easing left of the table at the end. */
export const PATH_MID: V3 = [0.22, 1.48, 0.75];
export const ENTER_SECONDS = 4.2;
/** Minimum clearance (m) between the camera path and any furniture footprint. */
export const PATH_CLEARANCE = 0.45;
