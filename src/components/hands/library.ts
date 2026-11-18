// Hands component: the named clip library and its assembly.
//
// Free clips are keyframed by hand from timestamped frames of reference A (gemini_generated_video_a05a9db7.mp4,
// first-person forearms against a green screen); box clips are windows of the box timeline whose phases follow
// reference B (gemini_generated_video_62d5a376.mp4). No tracking was used: the references are generated video
// without known 3D coordinates, so poses were authored by eye from the frames and then corrected for anatomy
// (reference A shows fingers merging at 7.25-7.5 s and 8.75 s, which are not reproduced).
// Positions are in the body frame (eye at the origin, -Z forward, metres). Right-hand keys; the left hand is
// mirrored.
import { BoxTimeline, INTERACTION_DEFAULT, boxContactField, boxRestPose, bodyPositions, chainVertices, deepest, sleevePositions, solveGrip, type InteractionConfig, type GripSolution } from './contact';
import * as THREE from 'three';
import { ClipPlayer, keyedClip, mirrorKey, targetFromArray, targetToKey, keyToArray, type Clip, type HandKey, type Key, type SceneFrame } from './clips';
import type { ArmTarget } from './skeleton';
import { SHAPES, clampPose, lerpPose, type HandPose } from './pose';
import type { V3 } from './anatomy';
import type { Hands } from './hands';

/** Clip durations (seconds); edit to retime. Box phases are in InteractionConfig.timing. */
export const CLIP_TIMING = { rest: 1.2, openSpread: 1.6, curlReopen: 1.25, wristRotation: 2.6, returnRest: 1.2 };

const k = (wrist: V3, fingers: V3, back: V3, pose: HandPose): HandKey => ({ wrist, fingers, back, pose });

// presentation orientations (right hand)
const BACK_TO_CAMERA = { fingers: [-0.3, 0.8, -0.52] as V3, back: [0.12, 0.52, 0.85] as V3 };
const RAISED: V3 = [0.152, -0.235, -0.3];

/** Reference A, 0.04-1.60 s: the loose claw opens (0.75 s) and spreads wide (1.00 s), held. */
function openSpreadKeys(): Key[] {
  const B = BACK_TO_CAMERA;
  return [
    { t: 0, R: k(RAISED, B.fingers, B.back, SHAPES.claw) },
    { t: 0.4, R: k(RAISED, B.fingers, B.back, SHAPES.claw) },
    { t: 0.75, R: k([0.155, -0.232, -0.3], [-0.14, 0.86, -0.5], B.back, SHAPES.open) },
    { t: 1.05, R: k([0.16, -0.23, -0.3], [-0.1, 0.88, -0.46], B.back, SHAPES.spread) },
    { t: 1.6, R: k([0.16, -0.23, -0.3], [-0.1, 0.88, -0.46], B.back, SHAPES.spread) },
  ];
}

/** Reference A, 1.60-2.75 s: spread -> fist (2.00 s) -> spread again (2.50 s). */
function curlReopenKeys(): Key[] {
  const sp: V3 = [-0.1, 0.88, -0.46], b = BACK_TO_CAMERA.back, w: V3 = [0.16, -0.23, -0.3];
  return [
    { t: 0, R: k(w, sp, b, SHAPES.spread) },
    { t: 0.18, R: k(w, sp, b, lerpPose(SHAPES.spread, SHAPES.fist, 0.35)) },
    { t: 0.42, R: k([0.155, -0.238, -0.298], [-0.15, 0.84, -0.52], b, SHAPES.fist) },
    { t: 0.58, R: k([0.155, -0.238, -0.298], [-0.15, 0.84, -0.52], b, SHAPES.fist) },
    { t: 0.9, R: k(w, sp, b, lerpPose(SHAPES.fist, SHAPES.spread, 0.8)) },
    { t: 1.25, R: k(w, sp, b, SHAPES.spread) },
  ];
}

/** Reference A, 3.75-5.25 s: backs to the camera -> wrists flex forward (4.00-4.25 s) -> palms down, fingers
 *  pointing inward (4.50 s) -> turning (4.75 s) -> palms to the camera (5.00-5.25 s); the return to backs
 *  facing the camera is inferred (the reference cuts to a thumbs-up instead). */
function wristRotationKeys(): Key[] {
  return [
    { t: 0, R: k([0.16, -0.23, -0.3], [-0.1, 0.88, -0.46], BACK_TO_CAMERA.back, SHAPES.open) },
    { t: 0.3, R: k([0.14, -0.225, -0.31], [-0.2, 0.42, -0.88], [0.05, 0.9, 0.42], SHAPES.open) },
    { t: 0.65, R: k([0.205, -0.2, -0.33], [-0.8, 0.06, -0.6], [0.02, 1, 0.04], SHAPES.open) },
    { t: 0.9, R: k([0.19, -0.205, -0.33], [-0.7, 0.42, -0.58], [0.6, 0.55, -0.58], SHAPES.open) },
    { t: 1.2, R: k([0.14, -0.215, -0.32], [0.08, 0.86, -0.5], [0.05, -0.48, -0.88], SHAPES.open) },
    { t: 1.5, R: k([0.14, -0.215, -0.32], [0.08, 0.86, -0.5], [0.05, -0.48, -0.88], SHAPES.open) },
    { t: 1.72, R: k([0.145, -0.22, -0.315], [0.0, 0.9, -0.44], [0.72, -0.28, -0.62], SHAPES.open) },
    { t: 1.95, R: k([0.15, -0.225, -0.31], [-0.1, 0.92, -0.38], [0.95, 0.12, -0.28], SHAPES.open) },
    { t: 2.3, R: k([0.16, -0.23, -0.3], [-0.1, 0.88, -0.46], BACK_TO_CAMERA.back, SHAPES.relaxed) },
  ];
}

/** Resting on the table in front of the box, fingertips touching (reference B 0.04 s). */
function restKey(): HandKey {
  return k([0.2, -0.395, -0.215], [-0.12, -0.42, -0.9], [0.32, 0.86, -0.38], lerpPose(SHAPES.relaxed, SHAPES.claw, 0.35));
}

/** Replace each hand's orientation with the one the rig actually reaches (identical unless a wrist or
 *  forearm limit clamps it), so a clip plays exactly what the arm can do. */
export function reachable(h: Hands, f: SceneFrame): SceneFrame {
  h.apply(f);
  const inv = new THREE.Matrix4().copy(h.group.matrixWorld).invert();
  const fix = (side: 1 | -1, t: ArmTarget): ArmTarget => {
    const q = new THREE.Quaternion().setFromRotationMatrix(inv.clone().multiply(h.arm(side).skeleton.bones.hand.matrixWorld));
    return { ...t, wrist: t.wrist.clone(), fingers: new THREE.Vector3(0, 1, 0).applyQuaternion(q), back: new THREE.Vector3(0, 0, 1).applyQuaternion(q), pole: (t.pole ?? h.pole(side, t.wrist)).clone() };
  };
  return { L: fix(-1, f.L), R: fix(1, f.R), box: f.box };
}

/** The raised gestures sit a little lower and nearer the centre than authored (the camera looks down at the
 *  table), keeping the hands inside the 384 x 832 view. */
const FREE_OFFSET: V3 = [-0.026, -0.036, -0.004];
const lowered = (keys: Key[]): Key[] => keys.map((key) => ({ ...key, R: { ...key.R, wrist: [key.R.wrist[0] + FREE_OFFSET[0], key.R.wrist[1] + FREE_OFFSET[1], key.R.wrist[2] + FREE_OFFSET[2]] } }));

/** Restrained left/right differences: the left hand (the mirror of the authored right hand) sits a few
 *  millimetres lower and nearer, turns 4 degrees outward, spreads its fingers a little more and curls them a
 *  touch more, so the two hands never move as exact mirror images. */
export function varyLeft(r: HandKey): HandKey {
  const m = mirrorKey(r);
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (4 * Math.PI) / 180);
  const fingers = new THREE.Vector3(...m.fingers).applyQuaternion(q), back = new THREE.Vector3(...m.back).applyQuaternion(q);
  const p = m.pose, d = [1.5, 0.5, -1, -2];
  const f = (x: HandPose['index'], i: number): HandPose['index'] => ({ mcp: x.mcp * 1.04, pip: x.pip * 1.04, dip: x.dip * 1.04, abd: x.abd + d[i] });
  return {
    wrist: [m.wrist[0] - 0.004, m.wrist[1] - 0.005, m.wrist[2] + 0.006],
    fingers: fingers.toArray() as V3, back: back.toArray() as V3,
    pose: clampPose({ index: f(p.index, 0), middle: f(p.middle, 1), ring: f(p.ring, 2), little: f(p.little, 3), thumb: { ...p.thumb, cmcFlex: p.thumb.cmcFlex + 2 } }),
  };
}

/** A keyed clip whose path is resampled at `hz` and resolved to reachable orientations at every sample, so
 *  it never asks the wrist or forearm for more than they can do, even between the authored keys. */
function reachableClip(h: Hands, name: string, keys: Key[], box: SceneFrame['box'], source: string, duration: number, hz = 20): Clip {
  const raw = keyedClip(name, keys.map((k) => ({ ...k, L: k.L ?? varyLeft(k.R) })), box, source, duration);
  const n = Math.max(2, Math.round(duration * hz) + 1);
  const dense: Key[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * duration;
    const f = reachable(h, raw.sample(t));
    dense.push({ t, R: targetToKey(f.R), L: targetToKey(f.L) });
  }
  return keyedClip(name, dense, box, source, duration);
}

/** Lower a frame's hands until their lowest skin point sits `gap` above the table (only over the table). */
export function settleOnTable(h: Hands, f: SceneFrame, c: InteractionConfig, gap = 0.0015): SceneFrame {
  const all = Array.from({ length: h.right.skin.geometry.getAttribute('position').count }, (_, i) => i);
  for (let it = 0; it < 3; it++) {
    h.apply(f);
    for (const side of [-1, 1] as const) {
      const p = [...bodyPositions(h, side, all), ...sleevePositions(h, side)];
      let low = Infinity;
      for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) <= c.table.halfWidth && p[i + 2] <= c.table.front && p[i + 2] >= c.table.back) low = Math.min(low, p[i + 1] - c.table.y);
      if (low < Infinity) (side > 0 ? f.R : f.L).wrist.y += gap - low;
    }
  }
  return f;
}

/** Move each hand outward (away from the box's centre line) until its skin clears the box by `gap`. */
export function clearOfBox(h: Hands, f: SceneFrame, c: InteractionConfig, gap = 0.008): SceneFrame {
  const all = Array.from({ length: h.right.skin.geometry.getAttribute('position').count }, (_, i) => i);
  const field = boxContactField(c.box.size, f.box);
  for (let it = 0; it < 4; it++) {
    h.apply(f);
    for (const side of [-1, 1] as const) {
      const pen = Math.max(deepest(bodyPositions(h, side, all), field), deepest(sleevePositions(h, side), field));
      if (pen > -gap) (side > 0 ? f.R : f.L).wrist.x += side * (pen + gap);
    }
  }
  return f;
}

export interface ClipSet {
  clips: Clip[];
  /** Transit pose (hands raised in front of the box): crossfades to or from a low pose pass through it. */
  hub: SceneFrame;
  timeline: BoxTimeline;
  rest: SceneFrame;
  grips: { L: GripSolution; R: GripSolution };
  config: InteractionConfig;
}

/** Build every named clip for a configuration (solves the grips on the given hands; ~0.1-0.3 s). */
export function buildClipSet(h: Hands, config: InteractionConfig = INTERACTION_DEFAULT): ClipSet {
  const box = boxRestPose(config);
  const rk = restKey();
  let rest: SceneFrame = { R: targetFromArray(keyToArray(rk)), L: targetFromArray(keyToArray(mirrorKey(rk))), box };
  for (let i = 0; i < 3; i++) rest = clearOfBox(h, settleOnTable(h, reachable(h, rest), config), config);
  rest = settleOnTable(h, rest, config);
  // at rest the elbows already take the working-at-the-table direction the box timeline uses
  rest = { ...rest, L: { ...rest.L, pole: h.poleLow(-1) }, R: { ...rest.R, pole: h.poleLow(1) } };
  const chains = chainVertices(h);
  const grips = { L: solveGrip(h, config, -1, chains), R: solveGrip(h, config, 1, chains) };
  const timeline = new BoxTimeline(config, rest, grips, (f) => reachable(h, f), { L: h.poleLow(-1), R: h.poleLow(1), liftL: h.poleLift(-1), liftR: h.poleLift(1) });
  const restHold: Key[] = [{ t: 0, R: { wrist: rest.R.wrist.toArray() as V3, fingers: rest.R.fingers.toArray() as V3, back: rest.R.back.toArray() as V3, pose: rest.R.pose } }, { t: 1, R: { wrist: rest.R.wrist.toArray() as V3, fingers: rest.R.fingers.toArray() as V3, back: rest.R.back.toArray() as V3, pose: rest.R.pose } }];
  const clips: Clip[] = [
    keyedClip('rest', restHold, box, 'reference B 0.00-0.90 s (hands resting beside the box)', CLIP_TIMING.rest),
    reachableClip(h, 'openSpread', lowered(openSpreadKeys()), box, 'reference A 0.04-1.60 s', CLIP_TIMING.openSpread),
    reachableClip(h, 'curlReopen', lowered(curlReopenKeys()), box, 'reference A 1.60-2.75 s', CLIP_TIMING.curlReopen),
    reachableClip(h, 'wristRotation', lowered(wristRotationKeys()), box, 'reference A 3.75-5.25 s; return to backs-to-camera inferred', CLIP_TIMING.wristRotation),
    ...timeline.clips().filter((c) => c.name !== 'returnRest'),
    keyedClip('returnRest', restHold, box, 'inferred (reference B rests the hands on the box top instead, 8.25-9.75 s)', CLIP_TIMING.returnRest),
  ];
  const hk = k([0.25, -0.27, -0.16], [-0.05, 0.92, -0.38], [0.25, 0.36, 0.9], SHAPES.relaxed);
  const hub = reachable(h, { R: targetFromArray(keyToArray(hk)), L: targetFromArray(keyToArray(mirrorKey(hk))), box });
  return { clips, hub, timeline, rest, grips, config };
}

/** Clip order for menus (the brief's inventory, then the full sequence). */
export const CLIP_ORDER = ['rest', 'openSpread', 'curlReopen', 'wristRotation', 'reach', 'grip', 'liftHold', 'lowerRelease', 'returnRest', 'fullSequence'] as const;

/** A player for a clip set (contact window and transit pose wired for safe switching). */
export function playerFor(set: ClipSet, first = 'rest'): ClipPlayer {
  const p = new ClipPlayer(set.clips, first);
  const ph = set.timeline.ph;
  p.contact = { master: set.timeline, rest: ph.rest, near: ph.near, released: ph.released, end: ph.end };
  const top = set.config.table.y + set.config.box.size[1] + 0.03;
  // low (on the table or beside the box), or fingers pointing across towards the other hand
  p.transit = { hub: set.hub, isLow: (f) => f.L.wrist.y < top || f.R.wrist.y < top || f.R.fingers.x < -0.6 || f.L.fingers.x > 0.6 };
  return p;
}

