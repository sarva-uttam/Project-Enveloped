// What a hand-held prop must define for the shared hand/ownership/journey mechanism. The mechanism
// (src/scene/director.ts, src/app/experience.ts, src/hands/) is shared; everything in a PropDef is
// object-specific and stated explicitly: grip anchors, the hand point that meets each anchor, finger pose,
// approach clearance, contact geometry, and the design's staging (support poses, hold pose, camera keys).
// Deliberately small: two props, not a general animation framework.
import type * as THREE from 'three';
import type { Durations, Phase } from '../scene/journey';
import type { ContactField, HandPose } from '../hands/rig';
import type { PalmHold, CarrierFn } from './palm-hold';
import type { RevealPreset } from './reveal';

export type PropId = 'box' | 'lantern';
export const PROP_IDS: readonly PropId[] = ['box', 'lantern'];

export interface Pose { pos: THREE.Vector3; q: THREE.Quaternion }
export interface CamKey { pos: readonly [number, number, number]; look: readonly [number, number, number] }

/** One hand's grip on a prop. Vectors are in the prop's local frame (origin: bottom centre on its
 *  support, +y up, +z toward the guest) and given for the RIGHT hand; the left hand mirrors x. */
export interface GripSpec {
  /** Anchor on the prop where `handPoint` is placed. */
  point: THREE.Vector3;
  /** Direction the fingers point, and the back-of-hand normal, at the anchor. */
  fingers: THREE.Vector3;
  back: THREE.Vector3;
  /** Point on the hand (right-hand authoring frame: +y along the fingers, +z back of hand, origin at the
   *  wrist) that meets the anchor. Box: the palm centre. Lantern: the palm side of the finger bases. */
  handPoint: readonly [number, number, number];
  /** Finger pose the grip forms from (the settle solve adjusts curls to the contact geometry). */
  pose: HandPose;
  /** Open pose on the way in (before contact) and after letting go. */
  openPose: HandPose;
  releasePose: HandPose;
  /** Pre-grip clearance: offset along the back-of-hand normal, back against the finger direction, and
   *  straight up (world), so the open hand approaches without touching the prop or its support. */
  approach: { open: number; pull: number; lift: number };
  /** How the fingers find contact in the one-off settle solve. 'bisect': largest non-penetrating curl
   *  (fingers lie along a flat face: the box). 'close': close each digit until it first touches (fingers
   *  wrap a bar: the lantern handle; a bisection could pass through a thin bar). */
  settle: 'bisect' | 'close';
  /** Optional elbow pole while this grip is used (body frame, right side; default: the shared pole).
   *  Blended in during the reach and out during the withdrawal. */
  pole?: THREE.Vector3;
}

/** Design-specific choreography keys (world space). The shared director eases between them. */
export interface PropStaging {
  /** On its support at the start (and where the box returns). */
  rest: Pose;
  /** Held beat (reveal / show). */
  hold: Pose;
  /** End of the carry phase: the box stays at its hold pose; the lantern travels above its new spot. */
  carryEnd: Pose;
  /** Put down here, resting on the support (released only after it is here). */
  place: Pose;
  /** Height of the arc (m) added to the lift and the placement. */
  arc: number;
  camera: { lean: CamKey; present: CamKey; carry: CamKey; placeLean: CamKey; final: CamKey };
  durations?: Durations;
  /** Palm-supported carry (pickup + support grips, transfer windows, presentation): the Christmas
   *  invitation reveal. Without it the prop uses its single grip and the shared level carry. */
  palm?: PalmHold;
  /** Carry path replacing the shared one (palm-held props). */
  carrier?: CarrierFn;
  /** Card reveal preset (props with a card): lid, rise, flight to the reading view, hand-over. */
  reveal?: RevealPreset;
}

export interface HeldProp {
  readonly id: PropId;
  readonly label: string;
  readonly root: THREE.Group;
  /** Contact geometry: penetration (m, > 0 inside) of a sphere at a WORLD point. */
  readonly field: ContactField;
  /** Hands that hold the prop ('1' right, '-1' left). A side without a grip stays relaxed at rest. */
  readonly grips: Partial<Record<'1' | '-1', GripSpec>>;
  readonly staging: PropStaging;
  /** True when the printed card carries the invitation (the box's reveal). */
  readonly hasCard: boolean;
  /** Prop-specific animation for the current beat (lid and card, lantern flame). */
  animate(phase: Phase, k: number, idle: number): void;
}
