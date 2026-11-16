// Merry Christmas template: named camera views for the set viewer (merry-christmas.html?stops=1). Built from
// the journey's own camera keys (camera.ts), so the set viewer and the journey can never disagree; plus two
// inspection-only views (an overview and the top-down plan with the camera route).
import type { V3 } from './plan';
import { ROOM } from './plan';
import { MERRY_CAMERA as C, MERRY_WALK } from './camera';

export interface Stop { pos: V3; look: V3; door?: number }

const walkPoint = (i: number): V3 => MERRY_WALK.points[i];
export const REVIEW_STOPS: Record<string, Stop> = {
  porch: { ...C.porch, door: 0 },
  knob: { ...C.knob, door: 0 },
  doorway: { pos: walkPoint(2), look: MERRY_WALK.gaze[1].look, door: 1 },
  tree: { pos: walkPoint(3), look: MERRY_WALK.gaze[2].look, door: 1 },
  window: { pos: walkPoint(4), look: MERRY_WALK.gaze[3].look, door: 1 },
  approach: { pos: walkPoint(5), look: MERRY_WALK.gaze[4].look, door: 1 },
  seated: { ...C.seated, door: 1 },
  poker: { ...C.pokerLook, door: 1 },
  gift: { ...C.giftLook, door: 1 },
  ending: { ...C.ending, door: 1 },
  /** Overview from the front-right corner (inspection only). */
  overview: { pos: [ROOM.x1 - 0.3, 2.4, ROOM.z1 - 0.3], look: [-0.5, 0.6, -1.0], door: 1 },
  /** Top-down plan (inspection only). */
  top: { pos: [0.001, 10.5, 0.6], look: [0, 0, 0.6], door: 1 },
};
