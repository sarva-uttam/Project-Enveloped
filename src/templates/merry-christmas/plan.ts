// "Merry Christmas" template (owner design, questionnaire ADQ - Christmas Magic V1 + clarifications report of
// 16 November 2026): the plan in metres. Data only, no rendering.
//
// Source: the owner's top-down floor plan ("Top-Down Christmas Living Room Floor Plan") and camera journey
// drawing. The drawings have no scale; the room is sized "cosy, not spacious" (Q29) at 4.6 x 4.4 m with a
// 2.7 m ceiling, and every object keeps its position on the plan. Local adjustments (reversible, reported in
// the review): the poker stands on a brass stand at the hearth's right front corner, within a seated reach
// of the fireside cushion (the plan's poker sits against the back wall, out of a seated person's reach); the
// fireside floor cushion is the owner's choice of seat at stop 6 (16 November 2026).
//
// Frame: y up. The guest walks toward -z. Looking into the room from the door, +x is right, -x is left.
//
//                         back wall z = -2.20
//          +----------------------------------------------+
//          | (tree)  [gift]  [== fireplace ==]  poker      |
//          |  gifts            hearth   cushion            |
//  window  |                              (armchair)       |
//  (left   |      route ~                                  |
//   wall)  |     ~           [table]          [  sofa   ]  |
//          |      ~                           [ (right  ]  |
//          |        ~                         [  wall)  ]  |
//          +------D---------------------------------------+   front wall z = +2.20
//            door (x -1.18), opens inward, hinged on the left
//          [  covered porch, z 2.34 .. 5.10  ]

export type V3 = [number, number, number];

export const ROOM = { x0: -2.3, x1: 2.3, z0: -2.2, z1: 2.2, h: 2.7 } as const;
export const WALL_T = 0.14;

/** Front door (in the front wall; opens inward into the room, hinged on the guest's left). */
export const DOOR = { x: -1.18, w: 0.92, h: 2.1, leafT: 0.045, gap: 0.004, maxAngle: (95 * Math.PI) / 180 } as const;

/** Large left-hand window (left wall), seen first from the doorway and admired at stop 4. */
export const WINDOW = { z: 0.3, w: 1.9, sill: 0.55, h: 1.55 } as const;

/** Fireplace on the centre of the back wall: chimney breast to the ceiling, stone surround, firebox, raised
 *  hearth slab, walnut mantel shelf. */
export const FIREPLACE = {
  x: 0, breastW: 1.6, breastD: 0.45, // breast front at z0 + breastD
  hearth: { w: 1.76, d: 0.36, h: 0.09 },
  firebox: { w: 0.86, h: 0.7, d: 0.36 },
  mantel: { y: 1.34, w: 1.86, d: 0.24, t: 0.07 },
} as const;
export const BREAST_FRONT = ROOM.z0 + FIREPLACE.breastD; // -1.75
export const HEARTH_FRONT = BREAST_FRONT + FIREPLACE.hearth.d; // -1.39

/** Fire poker stand at the hearth's right front corner (see header). */
export const POKER = { x: 0.66, z: -1.22, len: 0.9 } as const;

/** Fireside floor cushion (owner choice for the seated stops). */
export const CUSHION = { x: 0.1, z: -0.76, r: 0.27, h: 0.13 } as const;

/** Christmas tree in the back-left corner with its gifts. */
export const TREE = { x: -1.74, z: -1.6, h: 2.2, r: 0.58 } as const;

/** The selected gift: farther back among the presents, between the tree and the fireplace, resting on a
 *  wider flat present so it sits within a kneeling reach. Closed until it is in both hands. */
export const GIFT = { x: -0.96, z: -1.2, w: 0.24, h: 0.17, d: 0.2, lidH: 0.05, base: { w: 0.42, h: 0.2, d: 0.34 }, rot: 0.18 } as const;
export const GIFT_REST: V3 = [GIFT.x, GIFT.base.h, GIFT.z];

/** Seating and table (right side of the plan). Rotations: radians about y, 0 = facing +z. */
export const SOFA = { x: 1.82, z: 0.7, len: 2.2, d: 0.9, rot: -Math.PI / 2 } as const; // against the right wall, facing -x
export const ARMCHAIR = { x: 1.02, z: -0.3, w: 0.86, d: 0.82, rot: -Math.PI / 2 - 0.55 } as const; // near the fireplace, angled toward it
export const TABLE = { x: 0.62, z: 0.9, w: 0.62, d: 1.4, h: 0.44 } as const; // long axis along z, between armchair and sofa
export const RUG = { x: 0.95, z: 0.62, w: 2.3, d: 3.0 } as const; // under the seating area
export const FLOOR_LAMP = { x: 2.02, z: -0.72 } as const; // beside the sofa
export const BASKET = { x: 1.3, z: -1.88 } as const; // firewood basket right of the fireplace
export const POINSETTIA = { x: -1.95, z: 1.85 } as const; // beside the entrance, inside
export const BALLOONS = { x: 1.9, z: -1.85 } as const; // Santa Claus balloons tied to a weighted gift, back-right corner

/** Covered porch outside the front door (the opening approach; not a separate destination). */
export const PORCH = { x0: DOOR.x - 1.5, x1: DOOR.x + 1.5, z0: ROOM.z1 + WALL_T, z1: 5.1, h: 2.75 } as const;

/** Eye heights (m). */
export const EYE = { stand: 1.6, seated: 0.92, kneel: 0.86 } as const;
