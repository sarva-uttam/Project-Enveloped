// Card reveal (Stage 2 invitation reveal, shared mechanism; REVIEW PROPOSAL). Separates the MECHANISM
// (what a reveal controls each frame: the lid, the card's rise in the box, its flight from the box to the
// reading view, the hand-over to the HTML reading panel, and the reverse on close) from the MOTION PRESET
// (timing windows, heights, the flourish). A template picks a preset; the mechanism stays the same.
//
// Variants: 'rising-turn' (Christmas: the card rises, makes one graceful turn about its vertical axis on
// its way to the viewer, decelerates and settles) is the only one implemented. 'unfold' and
// 'sideways-flourish' are reserved names for future presets; they currently fall back to the rising turn
// (see revealFlourish) so a configuration naming them still reaches the readable invitation.
//
// Every value is a pure function of (phase, k): pausing, seeking and switching treatment resume exactly.
import * as THREE from 'three';
import { easeInOut } from '../scene/route';
import type { Phase } from '../scene/journey';
import type { Pose } from './types';

export type RevealVariant = 'rising-turn' | 'unfold' | 'sideways-flourish';
type W = readonly [number, number];

export interface RevealPreset {
  id: string;
  variant: RevealVariant;
  status: string;
  /** Windows as fractions of the reveal phase. lid: the lid opens; rise: the card lifts out of the box;
   *  flight: from above the box to the reading view; handoff: the HTML panel fades in over the settled
   *  card; unfold: the panel opens from the card's size to the full reading size. */
  open: { lid: W; rise: W; flight: W; handoff: W; unfold: W };
  /** Windows as fractions of the close phase (reverse order). */
  close: { fold: W; handoff: W; flight: W; sink: W; lid: W };
  /** Card height (m) above its resting place in the box at the end of the rise (clear of the rim). */
  rise: number;
  /** Card tilt toward the viewer (rad) at the end of the rise. */
  riseTilt: number;
  /** Extra height (m) of the flight's arc above the straight line. */
  arc: number;
  /** Full turns about the card's vertical axis during the flight (the flourish); 0 for none. */
  turns: number;
  /** Reduced motion: the lid opens and the card rises less; then the reading panel fades in at full size
   *  over the card (no flight, no turn). Windows as fractions of the reveal and close phases. */
  reduced: { open: { lid: W; rise: W; fade: W }; close: { fade: W; sink: W; lid: W }; rise: number };
}

export interface RevealState {
  /** Lid opening 0..1. */
  lid: number;
  /** Card lift in the box (m) and tilt (rad), before any flight. */
  lift: number;
  tilt: number;
  /** Flight progress 0 (above the box) .. 1 (reading view), already eased. */
  flight: number;
  /** Flourish angle (rad) about the card's vertical axis. */
  turn: number;
  /** HTML panel opacity 0..1 and unfold 0 (card-sized) .. 1 (full reading size). */
  panel: number;
  unfold: number;
  /** The 3D card is drawn (hidden once the panel fully covers it). */
  card3d: boolean;
}

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const win = (k: number, w: W): number => easeInOut((k - w[0]) / (w[1] - w[0]));
const lin = (k: number, w: W): number => clamp01((k - w[0]) / (w[1] - w[0]));
/** Smooth start, long deceleration (zero speed at both ends): the card glides in and settles. */
export const flightEase = (t: number): number => { const c = clamp01(t); return easeInOut(1 - (1 - c) * (1 - c)); };
const smoother = (t: number): number => { const c = clamp01(t); return c * c * c * (c * (c * 6 - 15) + 10); };

/** The flourish for a variant (only the rising turn exists; reserved variants use it). */
export function revealFlourish(p: RevealPreset, s: number): number {
  // the turn happens in the middle of the flight and is finished before the last stretch, so the card
  // arrives face-on and only decelerates
  return 2 * Math.PI * p.turns * smoother((s - 0.04) / 0.72);
}

const CLOSED: RevealState = { lid: 0, lift: 0, tilt: 0, flight: 0, turn: 0, panel: 0, unfold: 0, card3d: true };

export function revealState(p: RevealPreset, phase: Phase, k: number, reduced: boolean): RevealState {
  const o = p.open, c = p.close, r = p.reduced;
  const rise = reduced ? r.rise : p.rise;
  switch (phase) {
    case 'reveal': {
      if (reduced) {
        const panel = lin(k, r.open.fade);
        return { lid: win(k, r.open.lid), lift: rise * win(k, r.open.rise), tilt: p.riseTilt * win(k, r.open.rise), flight: 0, turn: 0, panel, unfold: 1, card3d: panel < 1 };
      }
      const f = flightEase(lin(k, o.flight)), panel = lin(k, o.handoff);
      return { lid: win(k, o.lid), lift: rise * win(k, o.rise), tilt: p.riseTilt * win(k, o.rise), flight: f, turn: revealFlourish(p, f), panel, unfold: win(k, o.unfold), card3d: panel < 1 };
    }
    case 'awaitPlace':
      return reduced ? { lid: 1, lift: rise, tilt: p.riseTilt, flight: 0, turn: 0, panel: 1, unfold: 1, card3d: false }
        : { lid: 1, lift: rise, tilt: p.riseTilt, flight: 1, turn: 0, panel: 1, unfold: 1, card3d: false };
    case 'carry': {
      if (reduced) {
        const panel = 1 - lin(k, r.close.fade), s = 1 - win(k, r.close.sink);
        return { lid: 1 - win(k, r.close.lid), lift: rise * s, tilt: p.riseTilt * s, flight: 0, turn: 0, panel, unfold: 1, card3d: panel < 1 };
      }
      // back along the same path, without the flourish (a calm return)
      const panel = 1 - lin(k, c.handoff), s = 1 - win(k, c.sink);
      return { lid: 1 - win(k, c.lid), lift: rise * s, tilt: p.riseTilt * s, flight: 1 - easeInOut(lin(k, c.flight)), turn: 0, panel, unfold: 1 - win(k, c.fold), card3d: panel < 1 };
    }
    default: return CLOSED;
  }
}

/** Card pose during the flight: a quadratic arc from `from` (risen in the box) to `to` (reading view),
 *  rotation eased between them, the flourish about the card's own vertical axis (`axis`, card-local). */
export function cardFlightPose(p: RevealPreset, st: RevealState, from: Pose, to: Pose, axis: THREE.Vector3, out: Pose): Pose {
  const s = st.flight;
  const ctrl = from.pos.clone().lerp(to.pos, 0.35);
  ctrl.y = Math.max(from.pos.y, to.pos.y) + p.arc;
  const u = 1 - s;
  out.pos.copy(from.pos).multiplyScalar(u * u).addScaledVector(ctrl, 2 * u * s).addScaledVector(to.pos, s * s);
  out.q.copy(from.q).slerp(to.q, easeInOut(s));
  if (st.turn) out.q.multiply(new THREE.Quaternion().setFromAxisAngle(axis, st.turn));
  return out;
}

/** Card-group world pose whose card face exactly covers a rectangle of the screen. The card group's
 *  frame (src/props/box.ts): face normal +y, text up -z, text right +x, origin at the card's bottom edge
 *  centre. `rect`: centre and size in normalised device coordinates (-1..1); the card's aspect must match
 *  the rectangle's aspect in pixels (the reader computes it that way). */
export function readingPose(camera: THREE.PerspectiveCamera, rect: { cx: number; cy: number; w: number; h: number }, card: { w: number; h: number }, out: Pose): Pose {
  camera.updateMatrixWorld();
  const e = camera.matrixWorld.elements;
  const X = new THREE.Vector3(e[0], e[1], e[2]).normalize(), Y = new THREE.Vector3(e[4], e[5], e[6]).normalize(), Z = new THREE.Vector3(e[8], e[9], e[10]).normalize();
  const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), tx = ty * camera.aspect;
  // distance at which the card's width spans the rectangle's width
  const d = card.w / (rect.w * tx);
  const centre = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld).addScaledVector(Z, -d).addScaledVector(X, rect.cx * d * tx).addScaledVector(Y, rect.cy * d * ty);
  out.pos.copy(centre).addScaledVector(Y, -card.h / 2);
  out.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Z, Y.clone().negate()));
  return out;
}
