// "Merry Christmas" template (owner design, questionnaire ADQ - Christmas Magic V1, clarifications report of
// 16 November 2026, refinement direction of 16 November 2026): the plan in metres. Data only, no rendering.
//
// World units: 1 unit = 1 metre. y up, the guest walks toward -z; looking into the room from the door, +x is
// right and -x is left. Static construction follows a 5 cm module where it matters (wall panels, mantel,
// hearth, furniture blocks); moving things (hands, door, poker, gift, ribbon, letter) move freely. The
// construction module is independent of the screen: the Crisp Pixel pipeline renders 270 art pixels across.
//
// Sources: the owner's top-down floor plan (furniture relationships and orientation) and camera-journey
// drawing (route and subject order). The drawings have no scale. Refinement (owner direction): the room is
// enlarged from 4.6 x 4.4 m to 5.4 x 5.0 m (comfortable space before the fire and a continuous route, without
// becoming sparse); the single-seat chair follows the plan and faces the table; the guest stays seated on the
// fireside cushion from sitting down to the ending (poker, gift, reading, fireside), so the poker stand and the
// selected gift are placed within that seated reach. Deviations from the drawing (reversible, documented in
// docs/reviews/MERRY-CHRISTMAS.md): the poker leans in a low stand just right of the seat, not against the
// back wall right of the fireplace (out of a seated reach there); the selected gift rests on a low walnut footstool at the cushion's left
// (between the tree and the fireplace, apart from the decorative presents) instead of on the floor by the tree.
//
//                              back wall z = -2.50
//      +------------------------------------------------------------+
//      |  (TREE)  gifts      [===== fireplace =====]   poker  basket |
//      |  gifts  gifts  bear      hearth   |    (stand)        balloons
//      |                   [stool] (cushion)  [armchair]            |
//      |  window                              (faces table)   lamp   |
//      |  (left    route ~~                    [ table ]   [ sofa   ]|
//      |   wall)     ~~                        [       ]   [ faces  ]|
//      |               ~~                      [       ]   [  -x    ]|
//      +------------D-----------------------------------------------+   front wall z = +2.50
//       door (x -1.35): knob on the LEFT, hinges on the RIGHT (seen from the porch), opens INWARD to 135 deg,
//       folding back toward the front wall's room face so it does not block the view into the room
//      [  covered porch, z 2.64 .. 5.40  ]
//
// OBJECT MANIFEST (dimensions w x h x d; position = base centre; orientation = the way its front faces)
// object            | dimensions               | position / orientation            | support          | purpose
// room shell        | 5.40 x 2.75 x 5.00       | centred on the origin             | floor            | the living room
// front door        | 0.92 x 2.10, leaf 45 mm  | x -1.35 in the front wall          | right-jamb hinges| knob opening, inward swing
// window            | 1.90 x 1.55, sill 0.55   | left wall, z +0.25                 | wall opening     | night view while walking
// fireplace breast  | 1.60 x 2.75 x 0.45       | back wall centre, faces +z         | floor            | fire, mantel decoration
// hearth slab       | 1.76 x 0.09 x 0.36       | in front of the breast             | floor            | grounding, poker contact
// mantel shelf      | 1.86 x 0.07 x 0.24, y1.34| on corbels                        | breast           | stockings, bells, figures
// fireside cushion  | r 0.26 x 0.13            | x +0.10, z -1.15 (seated eye z -1.03) | floor         | the seat (stop 6 to the end)
// poker stand       | r 0.09 x 0.60, poker 45d | x +0.36, z -1.33 (eye +0.26, -0.30) | floor           | seated poker reach
// gift stool        | r 0.17 x 0.42            | x -0.24, z -1.19 (eye -0.34, -0.16) | floor           | seated gift reach
// selected gift     | 0.215 x 0.15 x 0.18      | on the footstool, square to the seat | stool top      | the invitation box (sized so the box and both side-gripping hands fit the portrait frame)
// tree              | r 0.76 x 2.45            | x -1.90, z -1.78, back-left corner | floor + skirt    | focal decoration
// tree gifts        | ~10 boxes, 3 stacks      | round the skirt                    | floor / stacked  | abundance (static)
// armchair          | 0.90 x 0.86              | x +0.85, z -0.40, faces +z (table) | floor            | plan seating
// coffee table      | 0.70 x 0.44 x 1.50       | x +0.85, z +1.10, long axis z      | floor            | centrepiece
// sofa              | 2.40 x 0.95              | x +2.15, z +0.75, faces -x         | floor (right wall) | plan seating
// rug               | 2.60 x 3.20              | x +1.20, z +0.60                   | floor            | seating group
// window seat       | 1.30 x 0.47 x 0.46       | left wall under the window, z +0.25 | floor + wall    | textiles in the entrance view
// rug (entry side)  | 1.60 x 2.25              | x -0.92, z +0.375                  | floor            | fills the open floor seen on entering
// chandelier        | r 0.42, drop 0.80        | x 0.00, z -0.20, from the ceiling  | ceiling chain    | overhead light
// floor lamp        | r 0.16 x 1.62            | x +2.35, z -0.75                   | floor            | warm corner light
// bookshelf         | 0.90 x 1.90 x 0.32       | x +1.62, back wall, faces +z       | floor + wall     | books, snow globe, nutcracker, houses, carousel
// rocking horse     | 0.72 x 0.62 x 0.22       | x -1.98, z -0.62, turned to the room | floor          | toy by the tree
// bunting, garlands | chimney breast; wall tops at 2.5 m | -                         | breast / walls   | layered greenery and lights
// hanging ornaments | 8 gold stars and snowflakes | over the room, lowest 2.0 m   | ceiling threads  | overhead festivity (clear of the eye)
// porch             | 3.00 x 2.76              | in front of the door               | deck             | opening view

export type V3 = [number, number, number];

export const ROOM = { x0: -2.7, x1: 2.7, z0: -2.5, z1: 2.5, h: 2.75 } as const;
export const WALL_T = 0.14;

/** Front door in the front wall. Seen from the porch the knob is on the LEFT and the hinges on the RIGHT;
 *  the leaf opens INWARD into the room (it swings toward +x along the front wall's room face). */
export const DOOR = { x: -1.35, w: 0.92, h: 2.1, leafT: 0.045, gap: 0.004, maxAngle: (135 * Math.PI) / 180, knobY: 1.05, knobInset: 0.075 } as const;

/** The door's swing over time (seconds from the start of the openDoor beat; it carries on into the walk).
 *  One smooth curve: the guest's hand guides it from closed to about 20 degrees (as far as the placeholder arm reaches without the body pressing
 *  against the leaf), lets go at `release`, and the
 *  leaf swings on to fully open and comes to rest. Shared by the camera (the entrance follows the knob while
 *  the hand holds it), the door and the hands. */
export const DOOR_SWING = { start: 0.05, span: 3.0, release: 0.8, spring: 0.25, withdraw: [0.9, 1.5] as const, turnAngle: 0.87 } as const;
/** Door state 0 (closed) .. 1 (fully open) at `T` seconds after the openDoor beat began (negative: closed). */
export function doorState(T: number): number { const x = Math.min(1, Math.max(0, (T - DOOR_SWING.start) / DOOR_SWING.span)); return x * x * (3 - 2 * x); }
/** World position of the porch-side knob's centre at door state `s` (matches parts-porch.ts frontDoor). */
export function knobWorld(s: number): V3 {
  const phi = -Math.min(1, Math.max(0, s)) * DOOR.maxAngle;
  const x = -(DOOR.w - 2 * DOOR.gap - DOOR.knobInset), z = DOOR.leafT + 0.052; // hinge-local
  const hx = DOOR.x + DOOR.w / 2 - DOOR.gap, hz = ROOM.z1 + WALL_T - DOOR.leafT;
  return [hx + x * Math.cos(phi) + z * Math.sin(phi), DOOR.knobY, hz - x * Math.sin(phi) + z * Math.cos(phi)];
}

/** Large left-hand window (left wall), admired from a distance while walking. */
export const WINDOW = { z: 0.25, w: 1.9, sill: 0.55, h: 1.55 } as const;

/** Fireplace on the centre of the back wall. */
export const FIREPLACE = {
  x: 0, breastW: 1.6, breastD: 0.45, // breast front at z0 + breastD
  hearth: { w: 1.76, d: 0.36, h: 0.09 },
  firebox: { w: 0.86, h: 0.7, d: 0.36 },
  mantel: { y: 1.34, w: 1.86, d: 0.24, t: 0.07 },
} as const;
export const BREAST_FRONT = ROOM.z0 + FIREPLACE.breastD; // -2.05
export const HEARTH_FRONT = BREAST_FRONT + FIREPLACE.hearth.d; // -1.69

/** Fireside floor cushion (owner choice of seat). */
export const CUSHION = { x: 0.1, z: HEARTH_FRONT + 0.54, r: 0.24, h: 0.12 } as const;
/** The seated eye sits over the cushion's back half (the guest sits on it, legs forward), so looking down at
 *  the gift or the hearth shows little of the cushion itself. The seated cluster is placed from this point. */
export const SEAT_EYE = { x: CUSHION.x, z: CUSHION.z + 0.12 } as const;

/** Fire poker on a low brass stand just right of the seat, leaning 45 degrees away from it (handle about
 *  0.6 m high: within the seated reach of the placeholder arms; see header). */
export const POKER = { x: SEAT_EYE.x + 0.26, z: SEAT_EYE.z - 0.3, len: 0.9, standH: 0.6, lean: Math.PI / 4 } as const;

/** The selected gift's walnut stool, front-left of the seat (seated reach; high enough that the box is
 *  taken without bending double). */
export const STOOL = { x: SEAT_EYE.x - 0.34, z: SEAT_EYE.z - 0.16, r: 0.17, h: 0.42 } as const;

/** The selected gift on the footstool, turned toward the seat. Closed until it is in both hands. */
export const GIFT = { x: STOOL.x, z: STOOL.z, w: 0.215, h: 0.15, d: 0.18, lidH: 0.045, rot: 1.12 } as const; // square to the seated guest (its side faces left and right of the reach)
export const GIFT_REST: V3 = [GIFT.x, STOOL.h, GIFT.z];

/** Christmas tree in the back-left corner with its gifts (fuller and taller than the first pass). */
export const TREE = { x: -1.9, z: -1.78, h: 2.45, r: 0.76 } as const;

/** Seating and table (right side of the plan). Rotations: radians about y, 0 = facing +z. */
export const SOFA = { x: 2.15, z: 0.75, len: 2.4, d: 0.95, rot: -Math.PI / 2 } as const; // against the right wall, facing -x
export const ARMCHAIR = { x: 0.85, z: -0.4, w: 0.9, d: 0.86, rot: 0 } as const; // faces the table (+z), back to the fire
export const TABLE = { x: 0.85, z: 1.1, w: 0.7, d: 1.5, h: 0.44 } as const; // long axis along z, in front of the armchair
export const RUG = { x: 1.2, z: 0.6, w: 2.6, d: 3.2 } as const; // under the seating group
/** Second festive rug on the open floor left of the seating group (visual refinement): x -1.72..-0.12, z -0.75..1.5,
 *  clear of the main rug, the tree skirt and the door's swing (which reaches z 1.58). */
export const ENTRY_RUG = { x: -0.92, z: 0.375, w: 1.6, d: 2.25 } as const;
/** Cushioned window seat under the window (visual refinement): 1.3 m along the left wall, 0.46 m deep, seat
 *  0.47 m (below the 0.55 m sill); z -0.4..0.9, x -2.70..-2.24 (the rocking horse starts at z -0.37 further in). */
export const WINDOW_SEAT = { z: 0.25, len: 1.3, d: 0.46 } as const;
export const FLOOR_LAMP = { x: 2.35, z: -0.75 } as const; // beside the sofa's back end
export const BASKET = { x: 1.0, z: -2.2 } as const; // firewood basket right of the fireplace
/** Walnut bookshelf of Christmas objects against the back wall, right of the fireplace (art pass, 17 November). */
export const BOOKSHELF = { x: 1.62, w: 0.9, h: 1.9, d: 0.32 } as const;
/** Rocking horse between the tree and the window (clear of the walking route by 0.4 m). */
export const ROCKING_HORSE = { x: -1.98, z: -0.62, rot: -0.75 } as const;
export const POINSETTIA = { x: -2.35, z: 2.15 } as const; // beside the entrance, inside
export const BALLOONS = { x: 2.3, z: -2.15 } as const; // Santa Claus balloons, back-right corner
export const CHANDELIER = { x: 0, z: -0.2, drop: 0.8, r: 0.42 } as const;

/** Covered porch outside the front door (the opening approach; not a separate destination). */
export const PORCH = { x0: DOOR.x - 1.5, x1: DOOR.x + 1.5, z0: ROOM.z1 + WALL_T, z1: ROOM.z1 + WALL_T + 2.76, h: 2.75 } as const;

/** Eye heights (m). */
export const EYE = { stand: 1.6, seated: 0.92 } as const;
