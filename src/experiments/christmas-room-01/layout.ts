// Christmas room experiment 01: every position and dimension in one place (metres; x right, y up, z towards
// the entrance). Pass 3 re-lays the room from the owner's annotated floor plan (authoritative for placement and
// the camera route); the original picture still guides appearance.
//
// The plan is not to scale. It is mapped with plan(): the room's inner rectangle (plan px 150..830 across,
// 180..1055 deep) becomes a 5.0 m x 6.2 m room. The entrance wall is at z = 0, the porch outside it
// (z > 0), and the fireplace wall at z = -6.2. Where a literal mapping gives an unworkable size (the plan's
// chimney and shelving are drawn far deeper than any real fixture), sensible dimensions are used and the
// deviation is noted next to the value and in the pass-3 record.

export type V3 = readonly [number, number, number];

/** Plan pixel -> room metres (x, z). */
export const plan = (px: number, py: number): [number, number] => [(px - 490) * (5.0 / 680), (py - 1055) * (6.2 / 875)];

/** Room shell: interior 5.0 x 6.2 m, 2.6 m walls, a gabled ceiling to 3.8 m. */
export const ROOM = { halfW: 2.5, backZ: -6.2, frontZ: 0, wallH: 2.6, ridgeY: 3.8 } as const;

/** Entrance door (plan px 390 on the entrance wall), open inward against the hinge side for this test. */
export const DOOR = { x: plan(390, 0)[0], halfW: 0.45, h: 2.15, leaf: 0.05, openDeg: 105 } as const;
/** Hinge (left jamb, as the plan's door-swing symbol) and the open leaf's direction into the room (x, z). */
export const DOOR_HINGE_X = DOOR.x - DOOR.halfW;
export const DOOR_LEAF_DIR: readonly [number, number] = [Math.cos((DOOR.openDeg * Math.PI) / 180), -Math.sin((DOOR.openDeg * Math.PI) / 180)];

/** Porch outside the entrance (plan px 270..570); deepened to 1.8 m so the porch start has room to frame the door. */
export const PORCH = { x0: -1.75, x1: 0.32, z1: 1.8, roofY: 2.55 } as const;

/** Roof trusses: tie beams across the room at these depths. */
export const TRUSS_Z = [-1.4, -3.2, -5.0] as const;

/** Stone chimney breast on the back wall. Kept centred (the plan draws it about 0.3 m right of centre) so the
 *  breast, tree and shelving stay symmetric about the final view. 0.4 m deep (the plan's 1.4 m is not to scale). */
export const CHIMNEY = {
  halfW: 1.0, front: -5.8,
  open: { halfW: 0.55, bottom: 0.16, top: 0.92, depth: 0.34 },
  mantelY: 1.32, mantelHalfW: 1.16, mantelD: 0.32,
  hearth: { halfW: 1.08, d: 0.45, h: 0.1 },
} as const;

/** Windows (y0 = sill, y1 = head). The left-wall window is the plan's labelled window; the back-wall window
 *  (behind the tree) and the two small entrance-wall windows follow the plan's wall markings (inferred). */
export const WINDOW = { z0: -5.3, z1: -3.0, y0: 0.95, y1: 2.35, viewX: -4.4 } as const;
export const BACK_WINDOW = { x: -1.3, w: 1.1, y0: 1.05, y1: 2.2 } as const;
export const FRONT_WINDOWS = [{ x: -2.0, w: 0.5 }, { x: 1.35, w: 0.6 }] as const;
export const FRONT_WINDOW_Y = { y0: 1.0, y1: 1.85 } as const;

/** Display area: tree and gifts beside the left window (plan region px 200..410 x 220..600). */
export const TREE = { x: -1.55, z: -4.7, h: 2.5, r: 0.84 } as const;
export const TRAIN = { x: -1.55, z: -4.05, r: 0.45 } as const;
/** Rocking horse at the front of the display area, by the window wall (long axis along z). */
export const HORSE = { x: -2.05, z: -3.3, rot: Math.PI / 2 + 0.35 } as const;

/** Shelving on the back wall right of the chimney; the armchair angled out of the far-right corner. */
export const SHELF = { x0: 1.22, x1: 2.46, h: 2.5, d: 0.34, shelves: [0.5, 0.98, 1.46, 1.94] } as const;
export const ARMCHAIR = { x: 1.55, z: -4.25, rot: -0.85 } as const;

/** Sofa along the right wall (plan px 570..860 deep), seat facing the room. */
export const SOFA = { x: 1.98, z0: plan(0, 570)[1], z1: plan(0, 860)[1], seatH: 0.46, d: 0.92 } as const;

/** Rug and coffee table at the centre (plan px 365..650 x 578..955; table centred at px 505, 760). */
// (both 0.15 m nearer the entrance than a literal mapping, so the route can pass the table's far end and still
// finish with the plan's straight approach to the fireplace)
export const RUG = { x: 0.13, w: 2.1, z0: -0.6, z1: -3.3 } as const;
export const TABLE = { x: 0.12, z: -1.95, w: 0.78, l: 1.3, h: 0.46 } as const;

/** Hanging lantern above the coffee table; bunting in front of the chimney. */
export const LANTERN = { x: TABLE.x, y: 2.78, z: TABLE.z } as const;
export const BUNTING = { z: -5.5, y: 3.05, halfW: 1.25, sag: 0.15 } as const;

/** Round display table near the entrance on the left (plan px 248, 905), and the pieces around the door. */
export const FORE = {
  sideTable: { x: -1.95, z: -0.9, r: 0.42 },
  santa: { x: -2.15, z: -1.62 },
  potL: { x: -2.15, z: -2.35 },
  potR: { x: 0.12, z: -0.38 },
  lanternsR: { x: 0.0, z: 0.45 },   // porch, right of the door
  lanternsL: { x: -1.48, z: 0.45 }, // porch, left of the door
  sleigh: { x: 0.95, z: -0.42 },    // under the right entrance window
} as const;

/** Furniture footprints (centre, half sizes) used to check that the camera path stays clear. */
/** clear: this footprint's own minimum clearance (door parts allow a normal 0.3 m shoulder clearance). */
export interface Footprint { name: string; x: number; z: number; hx: number; hz: number; clear?: number }
export const FOOTPRINTS: readonly Footprint[] = [
  { name: 'table', x: TABLE.x, z: TABLE.z, hx: TABLE.w / 2, hz: TABLE.l / 2 },
  { name: 'tree', x: TREE.x, z: TREE.z, hx: TREE.r, hz: TREE.r },
  { name: 'train', x: TRAIN.x, z: TRAIN.z, hx: TRAIN.r + 0.05, hz: TRAIN.r + 0.05 },
  { name: 'horse', x: HORSE.x, z: HORSE.z, hx: 0.3, hz: 0.45 },
  { name: 'sofa', x: SOFA.x, z: (SOFA.z0 + SOFA.z1) / 2, hx: SOFA.d / 2, hz: (SOFA.z1 - SOFA.z0) / 2 },
  { name: 'armchair', x: ARMCHAIR.x, z: ARMCHAIR.z, hx: 0.5, hz: 0.5 },
  { name: 'displayTable', x: FORE.sideTable.x, z: FORE.sideTable.z, hx: FORE.sideTable.r, hz: FORE.sideTable.r },
  { name: 'santa', x: FORE.santa.x, z: FORE.santa.z, hx: 0.25, hz: 0.25 },
  { name: 'potL', x: FORE.potL.x, z: FORE.potL.z, hx: 0.3, hz: 0.3 },
  { name: 'potR', x: FORE.potR.x, z: FORE.potR.z, hx: 0.28, hz: 0.28 },
  { name: 'porchLanternR', x: FORE.lanternsR.x, z: FORE.lanternsR.z, hx: 0.18, hz: 0.18 },
  { name: 'porchLanternL', x: FORE.lanternsL.x, z: FORE.lanternsL.z, hx: 0.18, hz: 0.18 },
  { name: 'doorJambL', x: DOOR.x - DOOR.halfW - 0.05, z: 0, hx: 0.05, hz: 0.1, clear: 0.3 },
  { name: 'doorJambR', x: DOOR.x + DOOR.halfW + 0.05, z: 0, hx: 0.05, hz: 0.1, clear: 0.3 },
  // the open leaf as a box around its mid-point (it leans 15 degrees back towards the wall)
  { name: 'doorLeaf', x: DOOR_HINGE_X + DOOR_LEAF_DIR[0] * DOOR.halfW, z: DOOR_LEAF_DIR[1] * DOOR.halfW, hx: 0.12, hz: DOOR.halfW, clear: 0.3 },
  { name: 'hearth', x: 0, z: CHIMNEY.front + CHIMNEY.hearth.d / 2, hx: CHIMNEY.hearth.halfW, hz: CHIMNEY.hearth.d / 2 },
];

/** Eye height for the walk (no head bob). */
export const EYE = 1.52;

/** The red route, traced from the plan (plan px in the comments), as walking-curve control points (x, z). The
 *  porch start sits 0.75 m out from the door (the door's jambs then fall at the portrait's edges). A point inside the threshold keeps the path straight through the door. The plan's drawn end (px 530)
 *  is moved to the chimney's centre line (the chimney is kept centred) and stops 2.2 m short of the chimney
 *  breast: close enough to be "in front of the fireplace" and far enough for a portrait to hold the mantel,
 *  wreath, fire and a glimpse of the tree and shelving. */
export const ROUTE_XZ: readonly (readonly [number, number])[] = [
  [DOOR.x, 0.75],            // 1: porch (px 395, 1125)
  [DOOR.x, 0.25],
  [DOOR.x, -0.45],           // through the door, straight
  [-0.86, -1.1],             // px 365, 905
  [-1.14, -1.62],            // px 345, 830
  [-1.36, -2.08],            // px 300, 765 (leftmost)
  [-1.3, -2.52],             // px 310, 700
  [-1.0, -2.85],             // px 350, 650
  [-0.5, -3.12],             // px 430, 600 (beyond the table's far end)
  [-0.12, -3.33],            // px 510, 545
  [0, -3.6],                 // 2: in front of the fireplace (px 530, 455), 2.2 m from the chimney breast
];

/** Composition at the two ends (horizontal field of view kept on the portrait; pitch in degrees). */
/** On the 384 x 832 portrait the 100-degree vertical cap (camera.ts) allows at most ~57.6 degrees across. */
export const VIEW = { startHfov: 57, endHfov: 57, startPitch: -3, midPitch: -8, endPitch: -3, endLook: [0, 1.4, CHIMNEY.front] as V3 };

/** Journey timing: total seconds, gentle acceleration and deceleration (cosine ramps), no pause in between. */
export const JOURNEY = { seconds: 10.5, accel: 2.2, decel: 2.8 } as const;
/** Minimum clearance (m) between the camera path and any furniture footprint. */
export const PATH_CLEARANCE = 0.45;
