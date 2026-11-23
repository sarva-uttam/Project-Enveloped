// Floor plan of the test room (metres, y up). Proposal for comparison only; see
// docs/reviews/GRAPHICS-COMPARISON.md for the top-down sketch. Every treatment builds exactly this layout.
//
//            back wall (z = -2.5)
//     +-----------------------------+
//     |  [frame]                    |
//     |          [ table ]          |  window on right wall
//     | shelf    ( rug )            |
//     |                             |
//     +-----------[door]------------+  front wall (z = +2.5), entrance at x = 0
//                 porch
export const ROOM = { halfW: 2.0, halfD: 2.5, height: 2.9, wall: 0.14 } as const;
export const DOOR = { width: 1.2, height: 2.2 } as const;
export const WINDOW = { z: -0.4, width: 1.1, sill: 1.0, top: 2.05 } as const;
export const PORCH = { depth: 1.8, width: 3.0 } as const;

export const TABLE = { x: 0, z: -0.9, w: 1.0, d: 0.62, h: 0.76, top: 0.045, leg: 0.035 } as const;

/** The test prop: a lidded invitation box. Origin = bottom centre; +z faces the guest. */
export const PROP = {
  w: 0.15, h: 0.05, d: 0.105, wall: 0.005,
  lid: { w: 0.156, h: 0.02, d: 0.111 },
  card: { w: 0.125, h: 0.08 },
  /** Reveal: lid opening angle (rad) and how far the card lifts (m) and tilts (rad) toward the guest. The
   *  box is presented with its open top facing the camera, so a lid opened ~77 degrees lies almost along the camera's line of sight (edge-on) and
   *  leaves the frame above the box clear (Stage 1 opened it to 155 degrees, face-on, filling the top). */
  reveal: { lid: 1.35, cardLift: 0.034, cardTilt: 0.2 },
  /** Resting position on the table (world). */
  rest: { x: 0, y: TABLE.h + 0.004, z: -0.86, yaw: 0 },
} as const;

/** Grip anchors on the box (box-local): palm centre on each side wall, a little toward the guest. */
export const GRIP = { y: 0.026, towardGuest: 0.01 } as const;

export const EYE = { stand: 1.6, lean: 1.18 } as const;

/** Cloth runner across the table (centred on the box's rest spot, 26 cm deep, 4 mm thick). */
export const RUNNER = { z: PROP.rest.z, d: 0.26, t: 0.004 } as const;

/** Height of the table's top surface at (x, z): the runner where it lies, bare wood elsewhere. */
export function supportHeight(_x: number, z: number): number {
  return Math.abs(z - RUNNER.z) <= RUNNER.d / 2 ? TABLE.h + RUNNER.t : TABLE.h;
}
