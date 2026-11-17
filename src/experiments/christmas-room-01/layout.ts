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

/** Entrance door (plan px 390 on the entrance wall). Pass 4: closed at the start; one tap opens it inward on
 *  hinges at the left jamb (the plan's door-swing symbol), at the jamb's interior face. */
export const DOOR = { x: plan(390, 0)[0], halfW: 0.45, h: 2.15, leaf: 0.05, openDeg: 108, jambDepth: 0.3 } as const;
/** Hinge axis: the left jamb's inner edge, at the jamb's interior face (so the leaf clears the jamb timber). */
export const DOOR_HINGE: readonly [number, number] = [DOOR.x - DOOR.halfW, -DOOR.jambDepth / 2];
export const DOOR_HINGE_X = DOOR_HINGE[0];
/** This door for the reusable hinge component (src/components/hinged-door). */
export const DOOR_HINGE_CONFIG = { width: 2 * DOOR.halfW - 0.02, openDeg: DOOR.openDeg, hingeSide: 'left', swing: 'inward' } as const;
/** Door-mounted wreath (leaf-local: centre height, radius) and how far it stands off the leaf's outer face
 *  (counted in the door clearance). */
export const DOOR_WREATH = { y: 1.42, r: 0.23 } as const;
export const DOOR_DECOR_DEPTH = 0.18;

/** Porch outside the entrance (plan px 270..570); deepened to 1.8 m so the porch start has room to frame the door. */
export const PORCH = { x0: -1.75, x1: 0.32, z1: 2.1, roofY: 2.55 } as const;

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
// pass 4: both moved a further 0.35 m towards the entrance so the stop can stand far enough back from the
// fireplace to keep part of the tree and the shelving in the portrait (a final-framing change)
export const RUG = { x: 0.13, w: 2.1, z0: -0.25, z1: -2.95 } as const;
export const TABLE = { x: 0.12, z: -1.6, w: 0.78, l: 1.3, h: 0.46 } as const;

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
  // (the moving leaf is checked against the camera over the whole sequence: camera.ts doorClearance)
  { name: 'hearth', x: 0, z: CHIMNEY.front + CHIMNEY.hearth.d / 2, hx: CHIMNEY.hearth.halfW, hz: CHIMNEY.hearth.d / 2 },
];

/** Standing eye height (m). */
export const EYE = 1.58;
/** Shoulder allowance (m) between the camera and the moving door leaf (and its wreath). */
export const DOOR_CLEARANCE = 0.3;

/** The red route as walking-curve control points (x, z), traced from the plan (plan px in the comments).
 *  1: the porch start, under the porch roof near its front edge, 1.85 m out from the door so the whole closed
 *  door, its frame garland and bells fit the portrait with some wall either side. The route runs straight through the doorway, round the left of the coffee table,
 *  and ends at 2: on the chimney's centre line, 3.0 m from the chimney breast (the plan draws 2 almost on the
 *  hearth; a portrait there shows only stonework). */
export const ROUTE_XZ: readonly (readonly [number, number])[] = [
  [DOOR.x, 1.85],            // 1: porch (px 395, 1125)
  [DOOR.x, 1.0],
  [DOOR.x, 0.0],             // threshold
  [DOOR.x, -0.65],           // straight on into the room, clear of the open leaf and its wreath
  [-0.9, -1.12],             // px 365, 905
  [-1.1, -1.5],              // px 345, 830 (0.45 m clear of the display table)
  [-1.24, -1.95],            // px 300, 765 (leftmost)
  [-1.12, -2.38],            // px 310, 700
  [-0.72, -2.66],            // px 350, 650 (beyond the table's far end)
  [-0.3, -2.78],             // px 430, 600
  [0, -2.8],                 // 2: in front of the fireplace (px 530, 455)
];

/** Viewing intentions (the plan's green arrows), as look targets keyed by the fraction of the path walked.
 *  Position and view are independent: the camera looks at the interpolated target from wherever it is.
 *   - door: straight through the doorway into the room until well past the threshold (no early sideways look);
 *   - tree: drifting left towards the curtained window and the Christmas tree while walking;
 *   - hearth: gently back to the right, towards the fireplace, armchair and shelving (not the bare right wall);
 *   - end: square on the fireplace, reached exactly as the walk comes to rest. */
export interface ViewKey { s: number; target: V3; label: string }
export const VIEW_KEYS: readonly ViewKey[] = [
  { s: 0.0, target: [DOOR.x, 1.3, ROOM.backZ], label: 'through the doorway' },
  { s: 0.4, target: [DOOR.x, 1.3, ROOM.backZ], label: 'through the doorway' },
  { s: 0.56, target: [-2.2, 1.25, -4.4], label: 'window and tree' },
  { s: 0.65, target: [-2.0, 1.25, -4.8], label: 'window and tree' },
  { s: 0.88, target: [0.6, 1.25, -5.7], label: 'fireplace, armchair and shelving' },
  { s: 1.0, target: [0, 1.3, CHIMNEY.front], label: 'fireplace' },
];
/** Horizontal field of view (degrees) at the start and the end; eased between them along the path. On the
 *  384 x 832 portrait the 100-degree vertical cap (camera.ts) allows at most ~57.6 degrees across. */
export const VIEW = { startHfov: 54, endHfov: 54 } as const;

/** Door timing (s after the tap) and the rule for when the walk may begin (src/components/hinged-door). */
export const DOOR_TIMING = { delay: 0.25, duration: 2.2 } as const;
export const ENTRY = { minHold: 1.2, entryFraction: 0.7 } as const;
/** Walk: duration (s) with gentle acceleration and deceleration (cosine ramps), no pause in between. */
export const JOURNEY = { seconds: 12, accel: 2.4, decel: 3.2 } as const;
/** Vertical footstep motion while walking (m, peak); 0 disables it. Fades with walking speed; one cycle per
 *  step of `stepLength` metres. Always 0 for reduced-motion users. */
export const FOOTSTEP = { amount: 0.009, stepLength: 0.72 } as const;
/** Minimum clearance (m) between the camera path and any furniture footprint. */
export const PATH_CLEARANCE = 0.45;
