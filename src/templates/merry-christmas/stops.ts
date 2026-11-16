// Merry Christmas template: named camera stops for review (numbers follow the owner's camera journey
// drawing). Data only; the journey (journey.ts) uses the same positions. Positions: eye (m), look target.
import type { V3 } from './plan';
import { DOOR, PORCH, EYE, CUSHION, GIFT, POKER, TREE, WINDOW, ROOM, BREAST_FRONT } from './plan';

export interface Stop { pos: V3; look: V3; door?: number }

export const REVIEW_STOPS: Record<string, Stop> = {
  /** 1 START: on the porch at eye level, gaze on the closed door (Q43/Q44). */
  porch: { pos: [DOOR.x, EYE.stand, PORCH.z0 + 2.25], look: [DOOR.x, 1.28, PORCH.z0], door: 0 },
  /** within natural reach of the door (the right palm pushes it inward). */
  reach: { pos: [DOOR.x + 0.04, EYE.stand, PORCH.z0 + 0.62], look: [DOOR.x + 0.12, 1.2, PORCH.z0 - 0.5], door: 0.15 },
  /** 2 ENTER: just inside, looking right at the large sofa. */
  sofa: { pos: [DOOR.x + 0.05, EYE.stand, ROOM.z1 - 0.45], look: [1.7, 0.85, 0.6], door: 1 },
  /** 3 LOOK LEFT at the tree. */
  tree: { pos: [-1.5, EYE.stand, 0.95], look: [TREE.x, 1.25, TREE.z], door: 1 },
  /** 4 WINDOW: short pause looking out. */
  window: { pos: [-1.72, EYE.stand, 0.35], look: [ROOM.x0 - 1, 1.45, WINDOW.z - 0.1], door: 1 },
  /** 5 APPROACH: scanning the tree from star to base and gifts. */
  approach: { pos: [-0.85, EYE.stand, -0.25], look: [TREE.x, 2.0, TREE.z], door: 1 },
  /** 6 SIT: seated on the fireside cushion, looking down at the fire. */
  seated: { pos: [CUSHION.x - 0.02, EYE.seated, CUSHION.z + 0.04], look: [0.05, 0.42, BREAST_FRONT - 0.2], door: 1 },
  /** 7 FIRE POKER: looking right to the poker on its stand. */
  poker: { pos: [CUSHION.x + 0.08, EYE.seated - 0.02, CUSHION.z - 0.04], look: [POKER.x, 0.55, POKER.z], door: 1 },
  /** 8 GIFT REVEAL: looking left at the gifts; the selected one farther back. */
  gifts: { pos: [CUSHION.x - 0.1, EYE.seated, CUSHION.z], look: [GIFT.x, 0.25, GIFT.z], door: 1 },
  /** 9 COLLECT: standing before the presents, the selected gift within a kneeling reach. */
  collect: { pos: [-0.62, EYE.stand, -0.66], look: [GIFT.x, 0.3, GIFT.z], door: 1 },
  /** 10 kneel at the gift (hands reach). */
  kneel: { pos: [-0.86, EYE.kneel, -1.02], look: [GIFT.x, 0.26, GIFT.z], door: 1 },
  /** Overview from the front-right corner (inspection only). */
  overview: { pos: [2.0, 2.3, 2.0], look: [-0.4, 0.6, -0.9], door: 1 },
  /** Top-down plan (inspection only). */
  top: { pos: [0.001, 9.5, 0.6], look: [0, 0, 0.6], door: 1 },
};
