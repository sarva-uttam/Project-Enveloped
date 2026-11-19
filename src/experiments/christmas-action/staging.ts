// Christmas main action: the scene's staging configuration. Where the guest sits, where the gift waits and
// rests, the seated body's shoulders and elbows, every stage's duration, and the hand shapes and body-frame
// targets. The hand component's neutral defaults (BODY_DEFAULT, STYLE_DEFAULT, SHAPES) stay untouched; this file
// only passes scene-specific values to it.
//
// Body frame: the hands' group. The seated eye is at its origin, -Z faces forward, +Y is up and +X is the
// guest's right. Seat frame: on the floor under the seated eye, facing the fireplace (see seated.ts).
import * as THREE from 'three';
import { SHAPES, lerpPose, shape, type ArmTarget, type BodyConfig, type HandPose } from '../../components/hands';
import { SEATED } from './seated';

export const STAGES = [
  'takeover', 'sit', 'rise', 'warm', 'notice', 'look', 'withdraw', 'turn', 'reach', 'grip', 'lift', 'place',
  'toTail', 'pinch', 'pull', 'clear', 'back', 'toLid', 'lidGrip', 'lidLift', 'lidPlace', 'lidBack',
  'peer', 'tremble', 'flight', 'flap', 'slip', 'unfold', 'toScreen', 'handoff',
] as const;
export type StageName = typeof STAGES[number];

export interface ActionConfig {
  /** Seat at point 2 (floor x, z), seated eye height, action field of view. The close fireside position is the
   *  owner's choice: composition is improved by props, head pitch and hands, never by moving the seat back. */
  seat: { x: number; z: number; eye: number; fov: number };
  /** Seated shoulders and elbow directions passed to the hand component for this scene. */
  body: BodyConfig;
  /** Gift waiting on the floor: direction from the seat (yaw, + left) and distance. */
  gift: { yaw: number; dist: number };
  /** Gift resting on the lap: seat-frame offset of the base centre and its yaw. Height comes from the thighs. */
  lap: { x: number; z: number; yaw: number };
  /** Lid set aside on the footstool beside the right hip (seat frame) and its yaw. */
  lidRest: { x: number; z: number; yaw: number };
  /** Right hand on the lid's right edge, in the lid frame: wrist offsets outside the skirt (out), above its middle
   *  (up) and behind its near edge (back, + towards the guest), finger and back-of-hand directions. */
  lidGrip: { out: number; up: number; back: number; fingers: [number, number, number]; backDir: [number, number, number] };
  /** Left hand on the letter, in the letter's frame relative to the grip point on its left edge: wrist offset,
   *  finger and back-of-hand directions; the grip's height on screen (fraction of the viewport, before the
   *  letter's drag) and when the hand lets go while putting the letter away (fraction of the lowering). */
  letterGrip: { wrist: [number, number, number]; fingers: [number, number, number]; backDir: [number, number, number]; screenY: number; release: number };
  /** Side grips on the gift (floor reach, and steadying it on the lap): palm height on the side face (0..1) and
   *  finger lean from vertical (degrees). The lap grip sits lower so the fingers stay clear of the lid's skirt. */
  grip: { floor: { height: number; fingerTilt: number }; lap: { height: number; fingerTilt: number } };
  /** How far the box tilts back towards the body while carried to the lap (radians, at the middle of the carry). */
  carryTilt: number;
  /** Torso turn towards the gift (fraction of its direction) and lean forward / down (m) for the reach. */
  reach: { turn: number; lean: [number, number] };
  /** Stage durations (seconds). */
  timing: Record<StageName, number>;
  close: { fade: number; lower: number; rest: number; turn: number; settle: number; dim: number };
}

/**
 * Seated shoulders 0.19 m out, 0.27 m below and 0.1 m behind the eyes. With the hands raised the elbows hang
 * down and back beside the body, so the forearms rise from the bottom edge of the portrait view; with the hands
 * low (reaching to the floor, holding the box on the lap) the elbows go out and down, which keeps the upper
 * arms below and outside the narrow portrait frame.
 */
export const SEATED_BODY: BodyConfig = { shoulder: [0.19, -0.27, 0.1], pole: [0.2, -0.95, 0.25], poleLow: [0.62, -0.72, 0.3], lowY: [-0.42, -0.28] };

export const CHRISTMAS_ACTION: ActionConfig = {
  seat: { x: 0, z: -4.0, eye: SEATED.eye, fov: 74 },
  body: SEATED_BODY,
  gift: { yaw: 0.62, dist: 0.6 },
  lap: { x: 0.0, z: -0.4, yaw: 0.0 },
  lidRest: { x: 0.33, z: -0.04, yaw: -0.3 },
  letterGrip: { wrist: [-0.012, -0.08, -0.034], fingers: [0.3, 0.95, -0.06], backDir: [0.05, 0.06, -1], screenY: 0.8, release: 0.55 },
  lidGrip: { out: 0.022, up: -0.006, back: 0.0, fingers: [-0.12, 0.16, -0.98], backDir: [0.97, 0.2, 0.05] },
  grip: { floor: { height: 0.5, fingerTilt: 100 }, lap: { height: 0.32, fingerTilt: 100 } },
  carryTilt: 0.45,
  reach: { turn: 0.92, lean: [0.22, 0.17] },
  timing: {
    takeover: 1.8, sit: 1.4, rise: 1.3, warm: 2.6, notice: 1.4, look: 1.0, withdraw: 0.9, turn: 1.0, reach: 1.0, grip: 0.6, lift: 1.0, place: 1.4,
    toTail: 0.8, pinch: 0.4, pull: 2.4, clear: 1.1, back: 0.8, toLid: 0.7, lidGrip: 0.4, lidLift: 0.6, lidPlace: 1.1, lidBack: 0.6,
    peer: 0.6, tremble: 1.1, flight: 2.4, flap: 0.7, slip: 0.7, unfold: 1.2, toScreen: 0.9, handoff: 0.5,
  },
  close: { fade: 0.45, lower: 1.3, rest: 0.8, turn: 1.6, settle: 0.5, dim: 1.2 },
};

// ------------------------------------------------------------------------------------------ hand shapes

/** Relaxed warming hands: gently curved fingers, modest spacing, the left a little different from the right. */
export const WARM_R = shape({ curl: [0.28, 0.33, 0.39, 0.46], claw: 0.1, spread: 0.16, thumbOpp: 0.2, thumbCurl: 0.25, thumbOpen: 0.32 });
export const WARM_L = shape({ curl: [0.33, 0.37, 0.43, 0.5], claw: 0.12, spread: 0.22, thumbOpp: 0.14, thumbCurl: 0.3, thumbOpen: 0.36 });
/** Thumb and index pinch (the other fingers loosely curled) and its open approach. */
export const PINCH = shape({ curl: [0.42, 0.62, 0.7, 0.76], claw: 0.2, spread: -0.2, thumbOpp: 0.75, thumbCurl: 0.35, thumbOpen: 0.45 });
export const PINCH_OPEN = shape({ curl: [0.22, 0.45, 0.55, 0.62], spread: -0.1, thumbOpp: 0.5, thumbCurl: 0.15, thumbOpen: 0.7 });
/** C-grip on the lid's edge: fingers curled against the outer skirt, thumb pressing on the top. */
export const LID_HOLD = shape({ curl: [0.4, 0.46, 0.8, 0.86], claw: 0.25, spread: 0.0, thumbOpp: 0.15, thumbCurl: 0.5, thumbOpen: 0.15 });
export const LID_OPEN = shape({ curl: [0.2, 0.24, 0.6, 0.66], claw: 0.1, spread: 0.06, thumbOpp: 0.1, thumbCurl: 0.15, thumbOpen: 0.55 });
/** Holding the letter's edge: palm and fingers behind the paper, the thumb brought forward over its front margin. */
/** (the thumb's joints are set directly, found by search in the reading pose so its tip lies on the paper's front
 *  margin, within the component's joint limits) */
export const LETTER_THUMB = { cmcFlex: 36, cmcAbd: -2, cmcRoll: 38, mcp: 15, ip: 40 };
export const LETTER_HOLD = { ...shape({ curl: [0.04, 0.07, 0.1, 0.14], claw: 0.0, spread: 0.1 }), thumb: LETTER_THUMB };
/** Hand resting on the thigh. */
export const REST_POSE = lerpPose(SHAPES.relaxed, SHAPES.claw, 0.15);

// ------------------------------------------------------------------------------------------ body-frame targets

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** A hand target in the body frame (right hand; mirror for the left). */
export const tgt = (w: [number, number, number], f: [number, number, number], b: [number, number, number], pose: HandPose): ArmTarget => ({ wrist: V(...w), fingers: V(...f).normalize(), back: V(...b).normalize(), pose });
export const mirror = (t: ArmTarget): ArmTarget => ({ wrist: V(-t.wrist.x, t.wrist.y, t.wrist.z), fingers: V(-t.fingers.x, t.fingers.y, t.fingers.z), back: V(-t.back.x, t.back.y, t.back.z), pose: t.pose, pole: t.pole ? V(-t.pole.x, t.pole.y, t.pole.z) : undefined });

/** Seated-frame height (body y) of a seat-frame height. */
const by = (seatY: number): number => seatY - SEATED.eye;

/** Hands down at the sides, out of view (before they rise and after the action, when hidden). */
export const HIDE_R = tgt([0.24, -0.66, 0.02], [0.05, -0.3, -1], [0.3, 0.95, 0], SHAPES.relaxed);
/** Warming: raised, close in front of the face, palms towards the fire at a safe distance from the guard. */
export const WARM_RT = (sway: (k: number) => number): ArmTarget => tgt([0.08 + sway(0), -0.262 + sway(1), -0.3], [0.14, 0.9, -0.41], [0.06, 0.42, 0.9], WARM_R);
export const WARM_LT = (sway: (k: number) => number): ArmTarget => ({ ...mirror(tgt([0.086 + sway(2), -0.272 + sway(3), -0.294], [0.19, 0.89, -0.42], [0.08, 0.44, 0.89], WARM_L)), pose: WARM_L });
/** Resting on the thighs (before the gift is on the lap). */
export const REST_R = { ...tgt([0.11, by(0.54), -0.1], [-0.45, -0.06, -0.89], [0.2, 0.97, -0.05], REST_POSE), pole: V(0.32, -0.8, 0.5).normalize() };
/** Resting on the outside of the right thigh, beside the box on the lap. */
export const REST_SIDE_R = { ...tgt([0.17, by(0.535), -0.12], [-0.5, -0.08, -0.86], [0.4, 0.91, -0.1], REST_POSE), pole: V(0.4, -0.75, 0.52).normalize() };
