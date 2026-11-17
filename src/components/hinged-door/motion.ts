// Hinged door: reusable motion and entry sequencing (component under development; not approved).
//
// Pure functions, no three.js and no scene knowledge. A scene supplies its own door (dimensions, hinge side,
// swing direction, opening angle, decoration) and timing; this module answers:
//   - how far open the leaf is at time t after the trigger (eased, with a start delay);
//   - which signed rotation that is about the hinge's vertical axis, for a given hinge side and swing;
//   - where the leaf lies in plan (hinge -> free edge), so a camera path can be checked against it;
//   - when a following walk may begin: after a minimum stationary hold, and only once the leaf is open far
//     enough to give the walk its clearance.
//
// Door frame convention (plan view, metres): the door sits in a wall along the frame's x axis; "inward" is the
// frame's -z side. The hinge is at the left or right jamb as seen from outside (+z) looking in.

export type HingeSide = 'left' | 'right';
export type Swing = 'inward' | 'outward';

export interface HingeConfig {
  /** Leaf width from the hinge axis to the free edge (m). */
  width: number;
  /** Fully open angle (degrees, > 0). */
  openDeg: number;
  hingeSide: HingeSide;
  swing: Swing;
}

export interface DoorTiming {
  /** Seconds from the trigger to the leaf starting to move. */
  delay: number;
  /** Seconds from closed to fully open. */
  duration: number;
  /** Easing of the opening (0..1 -> 0..1, non-decreasing). Default: ease-in-out sine (gentle start, soft stop). */
  easing?: (t: number) => number;
}

export interface EntryRule {
  /** The camera stays still for at least this long after the trigger (s), so the opening registers. */
  minHold: number;
  /** ...and until the leaf is at least this fraction open (0..1), which gives the walk its clearance. */
  entryFraction: number;
}

export interface EntryPlan {
  /** Leaf starts moving / is fully open (s after the trigger). */
  doorStart: number;
  doorOpen: number;
  /** The walk begins (s after the trigger). */
  walkStart: number;
}

const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));
export const easeInOutSine = (t: number): number => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));

/** Opening fraction (0 closed .. 1 fully open) at time t (s) after the trigger. */
export function openFraction(t: number, timing: DoorTiming): number {
  if (timing.duration <= 0) return t >= timing.delay ? 1 : 0;
  return clamp01((timing.easing ?? easeInOutSine)((t - timing.delay) / timing.duration));
}

/** Sign of the rotation about +y (three.js convention) that opens this door: a left-hinged inward door turns
 *  positively (its free edge moves from +x towards -z). */
export function openingSign(cfg: Pick<HingeConfig, 'hingeSide' | 'swing'>): 1 | -1 {
  return ((cfg.hingeSide === 'left' ? 1 : -1) * (cfg.swing === 'inward' ? 1 : -1)) as 1 | -1;
}

/** Signed leaf rotation (radians about +y) at an opening fraction. */
export function leafRotation(fraction: number, cfg: HingeConfig): number {
  return openingSign(cfg) * clamp01(fraction) * cfg.openDeg * (Math.PI / 180);
}

/** The leaf in plan at an opening fraction: hinge and free-edge points (x, z) in the door frame, hinge at the
 *  origin. Closed, the free edge is at x = +width (left hinge) or -width (right hinge). */
export function leafInPlan(fraction: number, cfg: HingeConfig): { hinge: [number, number]; edge: [number, number] } {
  const a = leafRotation(fraction, cfg), dir = cfg.hingeSide === 'left' ? 1 : -1;
  // rotate the closed direction (dir, 0) by a about +y: (x, z) -> (x cos a + z sin a, -x sin a + z cos a)
  return { hinge: [0, 0], edge: [dir * cfg.width * Math.cos(a), -dir * cfg.width * Math.sin(a)] };
}

/** Distance (m) from a plan point to a segment. */
export function distanceToSegment(p: readonly [number, number], a: readonly [number, number], b: readonly [number, number]): number {
  const abx = b[0] - a[0], abz = b[1] - a[1], len2 = abx * abx + abz * abz;
  const u = len2 > 0 ? clamp01(((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / len2) : 0;
  return Math.hypot(p[0] - (a[0] + u * abx), p[1] - (a[1] + u * abz));
}

/** First time (s) the opening reaches a fraction (bisection; the easing must be non-decreasing). */
export function timeToReach(fraction: number, timing: DoorTiming): number {
  if (fraction <= 0) return timing.delay;
  let lo = timing.delay, hi = timing.delay + Math.max(0, timing.duration);
  if (openFraction(hi, timing) < fraction) return Infinity;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (openFraction(mid, timing) >= fraction) hi = mid; else lo = mid; }
  return hi;
}

/** When the door moves and when the walk may begin. */
export function planEntry(timing: DoorTiming, rule: EntryRule): EntryPlan {
  const doorStart = timing.delay, doorOpen = timing.delay + Math.max(0, timing.duration);
  return { doorStart, doorOpen, walkStart: Math.max(rule.minHold, timeToReach(rule.entryFraction, timing)) };
}
