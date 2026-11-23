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
  'takeover', 'sit', 'raise', 'warm', 'notice', 'look', 'withdraw', 'lean', 'grip', 'draw', 'lift', 'settle',
  'toTail', 'pinch', 'tug', 'drop', 'toLid', 'lidGrip', 'lidLift', 'lidAway', 'regrip', 'shake',
  'flight', 'hover', 'flap', 'slip', 'unfold', 'up', 'sweep', 'arrive',
] as const;
export type StageName = typeof STAGES[number];

/** Body keyframe: [time, torso yaw (world, + left of the fireplace), lean forward (m), lean down (m)]. */
export type BodyKey = [number, number, number, number];
/** Head keyframe relative to the torso: [time, yaw, pitch]. */
export type HeadKey = [number, number, number];

export interface ActionConfig {
  /** Seat at point 2 (floor x, z), seated eye height, action field of view. The close fireside position is the
   *  owner's choice: composition is improved by props, head pitch and hands, never by moving the seat back. */
  seat: { x: number; z: number; eye: number; fov: number };
  /** Seated shoulders and elbow directions passed to the hand component for this scene. */
  body: BodyConfig;
  /** Gift waiting on the floor near the tree: direction from the seat (yaw, + left) and distance. */
  gift: { yaw: number; dist: number };
  /** Torso yaw of the working view between the tree and the fireplace (radians, + left). */
  viewYaw: number;
  /** Torso turn towards the gift (fraction of its direction) and lean forward / down (m) at the reach. */
  reach: { turn: number; lean: [number, number] };
  /** The gift held up for opening, in the body frame (base centre). */
  hold: [number, number, number];
  /** Where the opened box is put down beside the seat (on the bench left of the hip; body frame of the view). */
  boxRest: [number, number, number];
  /** Lid put down on the bench beside the right hip (body frame of the view) and its extra yaw. */
  lidRest: { at: [number, number, number]; yaw: number };
  /** Right hand on the lid's right edge, in the lid frame: wrist offsets outside the skirt (out), above its middle
   *  (up) and behind its near edge (back, + towards the guest), finger and back-of-hand directions. */
  lidGrip: { out: number; up: number; back: number; fingers: [number, number, number]; backDir: [number, number, number] };
  /** Left hand supporting the held box from below (box frame): wrist, finger and back-of-hand directions. */
  support: { wrist: [number, number, number]; fingers: [number, number, number]; backDir: [number, number, number] };
  /** Right hand pinching the ribbon (body frame): initial finger direction and back-of-hand direction. */
  pinch: { fingers: [number, number, number]; back: [number, number, number]; /** Box-frame offset of the pinch from the ribbon's authored end, so the curled fingers stay clear of the box face (the ribbon follows the fingertips). */ out: [number, number, number] };
  /** Clearance arcs (box frame direction and peak distance, m): moving hands bow out around the gift instead of
   *  cutting through it (support: floor grip -> under the box; toTail: side grip -> ribbon; toLid: ribbon -> lid
   *  edge; regrip: lid set down -> side grip). Authored corrections measured by e2e/christmas-action-clearance.mjs. */
  /** Lowest wrist height above the floor (m, world) while the hands come down to the gift. */
  floorClear: number;
  arcs: Record<'support' | 'hold' | 'toTail' | 'toLid' | 'regrip', { dir: [number, number, number]; peak: number }>;
  /** Side grips on the gift (reach on the floor, the right hand holding it up): palm height on the side face
   *  (0..1) and finger lean from vertical (degrees). */
  grip: { floor: { height: number; fingerTilt: number }; hold: { height: number; fingerTilt: number } };
  /** The magical shaking: start and peak frequency (Hz) and peak tilt (radians) and lift (m). */
  shake: { f0: number; f1: number; tilt: number; lift: number };
  /** The envelope paused in front of the view (camera frame, m) and its diagonal roll (radians). */
  hover: { at: [number, number, number]; roll: number };
  /** The letter unfolding in front of the view (camera frame, m). */
  unfoldAt: [number, number, number];
  /** Stage durations (seconds). */
  timing: Record<StageName, number>;
  /** After reading: the diagonal exit, settling deeper and turning to the fire, then the peaceful alternation
   *  between the fireplace and the tree (holds and slow turns, seconds; head yaw and pitch for each view). */
  close: { exit: number; settle: number; turn: number; holdFire: number; holdTree: number; look: number; dim: number; treeYaw: number; treePitch: number; firePitch: number };
}

/**
 * Seated shoulders 0.19 m out, 0.27 m below and 0.1 m behind the eyes. With the hands raised the elbows hang
 * down and back beside the body, so the forearms rise from the bottom edge of the portrait view; with the hands
 * low (reaching to the floor, holding the box) the elbows go out and down, which keeps the upper arms below and
 * outside the narrow portrait frame.
 */
export const SEATED_BODY: BodyConfig = { shoulder: [0.19, -0.27, 0.1], pole: [0.2, -0.95, 0.25], poleLow: [0.62, -0.72, 0.3], lowY: [-0.42, -0.28] };

export const CHRISTMAS_ACTION: ActionConfig = {
  seat: { x: 0, z: -4.0, eye: SEATED.eye, fov: 74 },
  body: SEATED_BODY,
  gift: { yaw: 1.0, dist: 0.74 },
  viewYaw: 0.7,
  reach: { turn: 0.86, lean: [0.38, 0.27] },
  hold: [0.0, -0.45, -0.45],
  boxRest: [-0.38, -0.54, 0.0],
  lidRest: { at: [0.38, -0.54, 0.04], yaw: -0.9 },
  // clearance: higher on the skirt with the fingers tilted up (was 23 mm into the box wall below the lid)
  lidGrip: { out: 0.022, up: 0.025, back: 0.0, fingers: [-0.12, 0.4, -0.98], backDir: [0.97, 0.2, 0.05] },
  // clearance pass (Step 6): palm up just under the box's left half (0.6 mm contact), not 32 mm inside it
  support: { wrist: [-0.13, -0.028, 0.055], fingers: [0.35, -0.05, -0.93], backDir: [-0.6, -0.8, 0] },
  pinch: { fingers: [-0.15, 0.75, -0.65], back: [0.9, -0.1, 0.45], out: [0, 0.03, 0.045] }, // clearance: the tail is lifted 4.5 cm off the face (was 22 mm into the box)
  floorClear: 0.14,
  arcs: {
    support: { dir: [-0.6, -0.8, 0], peak: 0.06 },
    hold: { dir: [1, 0.15, 0], peak: 0.035 },
    toTail: { dir: [0.5, 0.85, 0.2], peak: 0.07 },
    toLid: { dir: [0.7, 0.7, 0], peak: 0.04 },
    regrip: { dir: [1, 0.2, 0], peak: 0.05 },
  },
  grip: { floor: { height: 0.45, fingerTilt: 100 }, hold: { height: 0.35, fingerTilt: 100 } },
  shake: { f0: 1.6, f1: 7.5, tilt: 0.075, lift: 0.012 },
  hover: { at: [0.0, 0.0, -0.42], roll: 0.55 },
  unfoldAt: [0.0, 0.03, -0.62],
  timing: {
    takeover: 1.8, sit: 1.4, raise: 1.3, warm: 2.4, notice: 1.5, look: 0.9, withdraw: 0.8, lean: 1.3, grip: 0.6, draw: 0.7, lift: 0.9, settle: 1.4,
    toTail: 0.7, pinch: 0.35, tug: 1.5, drop: 0.6, toLid: 0.6, lidGrip: 0.35, lidLift: 0.5, lidAway: 1.0, regrip: 0.8, shake: 2.8,
    flight: 1.9, hover: 0.5, flap: 0.6, slip: 0.8, unfold: 1.1, up: 1.1, sweep: 0.15, arrive: 1.1,
  },
  close: { exit: 1.0, settle: 2.4, turn: 4.0, holdFire: 7.0, holdTree: 6.0, look: 4.0, dim: 1.2, treeYaw: 1.1, treePitch: 0.02, firePitch: -0.12 },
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
/** Supporting the box from below: palm up, fingers nearly flat and a little spread, thumb out along its side. */
export const SUPPORT = shape({ curl: [0.12, 0.14, 0.17, 0.22], claw: 0.05, spread: 0.18, thumbOpp: 0.05, thumbCurl: 0.15, thumbOpen: 0.6 });
/** Relaxed hand (resting, letting go). */
export const REST_POSE = lerpPose(SHAPES.relaxed, SHAPES.claw, 0.15);

// ------------------------------------------------------------------------------------------ body-frame targets

const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
/** A hand target in the body frame (right hand; mirror for the left). */
export const tgt = (w: [number, number, number], f: [number, number, number], b: [number, number, number], pose: HandPose): ArmTarget => ({ wrist: V(...w), fingers: V(...f).normalize(), back: V(...b).normalize(), pose });
export const mirror = (t: ArmTarget): ArmTarget => ({ wrist: V(-t.wrist.x, t.wrist.y, t.wrist.z), fingers: V(-t.fingers.x, t.fingers.y, t.fingers.z), back: V(-t.back.x, t.back.y, t.back.z), pose: t.pose, pole: t.pole ? V(-t.pole.x, t.pole.y, t.pole.z) : undefined });

/** Hands down at the sides, out of view (before they rise, while reading and in the ending). */
export const HIDE_R = tgt([0.24, -0.66, 0.02], [0.05, -0.3, -1], [0.3, 0.95, 0], SHAPES.relaxed);
/** Warming: forearms rising from below, hands extended a little forward towards the fire (well clear of the
 *  guard), palms to the warmth, fingers relaxed and slightly curved. */
/** (elbows down and back beside the body, so a glance to the left does not bring an upper arm into view) */
const WARM_POLE = V(0.1, -0.62, 0.78).normalize();
export const WARM_RT = (sway: (k: number) => number): ArmTarget => ({ ...tgt([0.085 + sway(0), -0.25 + sway(1), -0.37], [0.12, 0.86, -0.5], [0.7, 0.35, 0.62], WARM_R), pole: WARM_POLE });
export const WARM_LT = (sway: (k: number) => number): ArmTarget => ({ ...mirror({ ...tgt([0.092 + sway(2), -0.262 + sway(3), -0.36], [0.17, 0.85, -0.5], [0.72, 0.35, 0.6], WARM_L), pole: WARM_POLE }), pose: WARM_L });
