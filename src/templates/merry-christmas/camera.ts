// Merry Christmas template: the owner-directed camera (no free look; guests only tap). Positions and look
// targets are data (MERRY_CAMERA); motion between them is eased so every beat starts and ends at rest, and
// each beat starts exactly where the previous one ended (checked in tests/merry-christmas.test.ts).
//
// Q51/Q52/Q56 (clarifications): gentle walking without strong bounce, no sudden turns or spins; look right
// at the sofa, slowly left at the tree, pause at the window; follow the curve to the fireplace scanning the
// tree from star to base and gifts; sit with a small forward lean, an uneven dip and a settling adjustment
// (not a smooth vertical glide); rise before approaching the gift, bend to reach it, straighten while
// lifting; a brief startled upward movement when the envelope escapes; settle into the seated view again.
import * as THREE from 'three';
import type { Beat } from './timeline';
import type { V3 } from './plan';
import { DOOR, PORCH, EYE, CUSHION, GIFT_REST, POKER, TREE, WINDOW, ROOM, BREAST_FRONT, SOFA } from './plan';

export interface CamKey { pos: V3; look: V3 }
export interface CameraPose { pos: THREE.Vector3; look: THREE.Vector3; fade: number }

const DX = DOOR.x;
const FIRE_LOOK: V3 = [0.02, 0.44, BREAST_FRONT - 0.2];
const GIFT_C: V3 = [GIFT_REST[0], GIFT_REST[1] + 0.09, GIFT_REST[2]];
const SEAT: V3 = [CUSHION.x, EYE.seated, CUSHION.z + 0.03];
const STAND_FIRE: V3 = [CUSHION.x, EYE.stand, CUSHION.z + 0.28];

/** Named stops (all proposals for owner review). */
export const MERRY_CAMERA = {
  porch: { pos: [DX, EYE.stand, PORCH.z0 + 2.25], look: [DX, 1.28, PORCH.z0] } as CamKey,
  reach: { pos: [DX + 0.12, EYE.stand, PORCH.z0 + 0.36], look: [DX + 0.2, 1.24, PORCH.z0 - 0.6] } as CamKey,
  sofa: { pos: [DX + 0.05, EYE.stand, ROOM.z1 - 0.5], look: [SOFA.x - 0.2, 0.9, SOFA.z] } as CamKey,
  tree: { pos: [-1.45, EYE.stand, 0.95], look: [TREE.x, 1.3, TREE.z] } as CamKey,
  window: { pos: [-1.7, EYE.stand, 0.38], look: [ROOM.x0 - 1.2, 1.45, WINDOW.z - 0.15] } as CamKey,
  standFire: { pos: STAND_FIRE, look: FIRE_LOOK } as CamKey,
  seated: { pos: SEAT, look: FIRE_LOOK } as CamKey,
  pokerLook: { pos: [SEAT[0] + 0.1, SEAT[1] - 0.02, SEAT[2] - 0.03], look: [POKER.x, 0.62, POKER.z] } as CamKey,
  pokeLean: { pos: [SEAT[0] + 0.03, SEAT[1] - 0.05, SEAT[2] - 0.1], look: [0.0, 0.3, BREAST_FRONT - 0.15] } as CamKey,
  giftLook: { pos: SEAT, look: GIFT_C } as CamKey,
  standGift: { pos: [-0.12, EYE.stand, -0.62], look: GIFT_C } as CamKey,
  collect: { pos: [-0.55, EYE.stand, -0.72], look: GIFT_C } as CamKey,
  kneel: { pos: [-0.79, EYE.kneel, -0.96], look: [GIFT_C[0] + 0.03, GIFT_C[1] - 0.04, GIFT_C[2]] } as CamKey,
  hold: { pos: [-0.66, EYE.stand, -0.76], look: [-0.83, 1.25, -1.1] } as CamKey,
  reading: { pos: [-0.66, EYE.stand, -0.76], look: [-0.45, 1.56, -2.2] } as CamKey,
};

const v = (a: V3): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);
export const ease = (k: number): number => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const ease5 = (k: number): number => { const x = Math.min(1, Math.max(0, k)); return x * x * x * (x * (6 * x - 15) + 10); };
const win = (k: number, a: number, b: number): number => ease((k - a) / (b - a));

/** A walk through keys: positions on a centripetal Catmull-Rom curve and look targets on their own curve,
 *  both driven by one eased progress (rest at both ends, even speed between). `bob`: gentle step height. */
class Walk {
  private readonly p: THREE.CatmullRomCurve3;
  /** Gaze as directions on the unit sphere (interpolating look POINTS swings the gaze fast whenever a
   *  target passes close to the eye). */
  private readonly d: THREE.CatmullRomCurve3;
  private readonly dist: number[];
  constructor(keys: CamKey[], private readonly bob = 0.006, private readonly lookLag = 0, private readonly hold = 0) {
    this.p = new THREE.CatmullRomCurve3(keys.map((k) => v(k.pos)), false, 'centripetal');
    this.d = new THREE.CatmullRomCurve3(keys.map((k) => v(k.look).sub(v(k.pos)).normalize()), false, 'centripetal');
    this.d.arcLengthDivisions = 200;
    this.dist = keys.map((k) => v(k.look).distanceTo(v(k.pos)));
    this.p.arcLengthDivisions = 200;
  }
  at(k0: number, out: CameraPose): CameraPose {
    const k = Math.min(1, k0 / (1 - this.hold)); // the last `hold` of the beat is a pause
    const u = ease5(k);
    this.p.getPointAt(Math.min(1, u), out.pos);
    const g = Math.min(1, ease5(Math.max(0, k - this.lookLag) / (1 - this.lookLag)));
    const dir = this.d.getPointAt(g).normalize(); // even angular speed along the gaze path
    const f = g * (this.dist.length - 1), i = Math.min(this.dist.length - 2, Math.floor(f));
    const dd = this.dist[i] + (this.dist[i + 1] - this.dist[i]) * (f - i);
    out.look.copy(out.pos).addScaledVector(dir, dd);
    const steps = Math.sin(Math.PI * k) ** 2; // no bob at rest
    out.pos.y += Math.sin(u * Math.PI * 2 * 4) * this.bob * steps;
    return out;
  }
}

/** Sitting down / standing up on a floor cushion: the eye drops with a small forward lean, dips slightly
 *  below its seated height, rises back a little and makes a small sideways settling adjustment (Q52, Q56).
 *  `dir` = 1 sit, -1 rise (a simpler eased lift for rising). */
function sitMotion(from: CamKey, to: CamKey, k: number, out: CameraPose, dir: 1 | -1): CameraPose {
  const a = v(from.pos), b = v(to.pos);
  if (dir > 0) {
    const h = ease((k - 0.05) / 0.62);
    out.pos.lerpVectors(a, b, h);
    // uneven dip: overshoot ~5 cm below at ~60 %, recover 0.85 of it by 80 %, settle
    const dip = -0.055 * Math.sin(Math.PI * win(k, 0.42, 0.78)) + 0.012 * Math.sin(Math.PI * win(k, 0.74, 0.96));
    out.pos.y += dip;
    // forward lean while lowering (toward the look direction), then back upright
    const fwd = v(to.look).sub(b).setY(0).normalize();
    out.pos.addScaledVector(fwd, 0.07 * Math.sin(Math.PI * win(k, 0.1, 0.8)));
    // small sideways settling shift
    out.pos.x += 0.018 * Math.sin(Math.PI * win(k, 0.7, 1));
    out.look.lerpVectors(v(from.look), v(to.look), ease(k / 0.85));
    out.look.y -= 0.12 * Math.sin(Math.PI * win(k, 0.1, 0.75)); // head dips with the lean
  } else {
    const h = ease((k - 0.12) / 0.8);
    out.pos.lerpVectors(a, b, h);
    const fwd = v(from.look).sub(a).setY(0).normalize();
    out.pos.addScaledVector(fwd, 0.08 * Math.sin(Math.PI * win(k, 0, 0.7)));
    out.look.lerpVectors(v(from.look), v(to.look), ease(k));
  }
  return out;
}

const C = MERRY_CAMERA;
const W = {
  approachDoor: new Walk([C.porch, { pos: [DX + 0.01, EYE.stand, PORCH.z0 + 1.4], look: [DX + 0.04, 1.26, PORCH.z0 - 0.3] }, C.reach], 0.006),
  enter: new Walk([
    { pos: C.reach.pos, look: [DX + 0.06, 1.4, PORCH.z0 - 2.2] },
    { pos: [DX + 0.04, EYE.stand, ROOM.z1 + 0.05], look: [DX + 1.2, 1.3, -0.9] },
    C.sofa,
  ], 0.006, 0.08),
  lookTree: new Walk([C.sofa, { pos: [-1.25, EYE.stand, 1.4], look: [-0.2, 1.3, -1.2] }, C.tree], 0.006),
  window: new Walk([C.tree, { pos: [-1.62, EYE.stand, 0.6], look: [ROOM.x0 - 0.2, 1.5, -0.4] }, C.window], 0.004, 0, 0.25), // brief pause at the window
  toFire: new Walk([
    C.window,
    { pos: [-1.3, EYE.stand, -0.12], look: [TREE.x, TREE.h - 0.15, TREE.z] }, // the star
    { pos: [-0.72, EYE.stand, -0.42], look: [TREE.x + 0.4, 0.42, TREE.z + 0.45] }, // the base and gifts
    { pos: [-0.2, EYE.stand, -0.5], look: [0.0, 0.9, BREAST_FRONT] },
    C.standFire,
  ], 0.006, 0.05),
  toGift: new Walk([C.standGift, { pos: [-0.36, EYE.stand, -0.66], look: GIFT_C }, C.collect], 0.005),
  toSeat: new Walk([
    C.reading,
    { pos: [-0.5, EYE.stand, -0.66], look: [-0.1, 1.2, -1.8] },
    { pos: [-0.18, EYE.stand, -0.52], look: [0.0, 0.9, BREAST_FRONT] },
    C.standFire,
  ], 0.005),
};

const mix = (a: CamKey, b: CamKey, e: number, out: CameraPose): CameraPose => {
  out.pos.lerpVectors(v(a.pos), v(b.pos), e);
  out.look.lerpVectors(v(a.look), v(b.look), e);
  return out;
};

/** Idle breathing and small gaze shifts while the camera waits (tiny, Q118: occasional small gaze shifts). */
function idle(out: CameraPose, time: number, amount: number): void {
  if (amount <= 0) return;
  out.pos.y += Math.sin(time * 1.3) * 0.003 * amount;
  out.look.x += (Math.sin(time * 0.23) * 0.05 + Math.sin(time * 0.071 + 1) * 0.06) * amount;
  out.look.y += Math.sin(time * 0.17 + 2) * 0.025 * amount;
}

/** Camera for (beat, k). `time` drives idle motion; `hold` is a camera-relative look for the held box. */
export function cameraFor(beat: Beat, k: number, time: number, reduced: boolean, out: CameraPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fade: 0 }): CameraPose {
  out.fade = 0;
  if (reduced) return reducedCamera(beat, k, out);
  switch (beat) {
    case 'intro': mix(C.porch, C.porch, 0, out); idle(out, time, 0.25); break;
    case 'approachDoor': W.approachDoor.at(k, out); break;
    case 'push': {
      // the camera pauses during the push (a slight lean in), then the gaze lifts into the opening room
      mix(C.reach, C.reach, 0, out);
      out.pos.z -= 0.06 * Math.sin(Math.PI * win(k, 0.2, 0.7));
      out.look.lerp(v([DX + 0.06, 1.4, PORCH.z0 - 2.2]), win(k, 0.55, 1));
      break;
    }
    case 'enter': W.enter.at(k, out); break;
    case 'lookTree': W.lookTree.at(k, out); break;
    case 'window': W.window.at(k, out); break;
    case 'toFire': W.toFire.at(k, out); break;
    case 'sit': sitMotion(C.standFire, C.seated, k, out, 1); break;
    case 'watch': mix(C.seated, C.seated, 0, out); idle(out, time, Math.sin(Math.PI * k) * 0.4); break;
    case 'pokerReach': mix(C.seated, C.pokerLook, ease(k / 0.7), out); break;
    case 'poke': mix(C.pokerLook, C.pokeLean, ease(k / 0.55), out); break;
    case 'pokerLower': {
      // withdraw upright, attention shifts left to the presents
      const a = mix(C.pokeLean, C.giftLook, ease((k - 0.15) / 0.85), out);
      a.look.y += 0.05 * Math.sin(Math.PI * k);
      break;
    }
    case 'twinkle': mix(C.giftLook, C.giftLook, 0, out); break;
    case 'rise': sitMotion(C.giftLook, C.standGift, k, out, -1); break;
    case 'toGift': W.toGift.at(k, out); break;
    case 'awaitPickup': mix(C.collect, C.collect, 0, out); idle(out, time, 0.3); break;
    case 'kneel': {
      // bend: the eye lowers and comes forward with a slight forward pitch
      mix(C.collect, C.kneel, ease(k), out);
      out.pos.y += 0.02 * Math.sin(Math.PI * win(k, 0.6, 1));
      break;
    }
    case 'grip': mix(C.kneel, C.kneel, 0, out); break;
    case 'lift': {
      // straighten while lifting (the rise lags the lift slightly)
      mix(C.kneel, C.hold, ease((k - 0.15) / 0.85), out);
      break;
    }
    case 'untie': case 'openLid': case 'awaitEnvelope': mix(C.hold, C.hold, 0, out); if (beat === 'awaitEnvelope') idle(out, time, 0.2); break;
    case 'flight': {
      // startled: a quick upward jerk of the gaze and a small rise as the envelope escapes, then face forward
      const jerk = Math.sin(Math.PI * win(k, 0.03, 0.2));
      mix(C.hold, C.reading, ease((k - 0.05) / 0.5), out);
      out.look.y += 0.35 * jerk;
      out.pos.y += 0.025 * jerk;
      break;
    }
    case 'card': case 'reading': case 'lower': mix(C.reading, C.reading, 0, out); break;
    case 'toSeat': W.toSeat.at(k, out); break;
    case 'sitEnd': sitMotion(C.standFire, C.seated, k, out, 1); break;
    case 'ending': mix(C.seated, C.seated, 0, out); idle(out, time, 1); break;
  }
  return out;
}

/** Reduced motion: held shots joined by short fades instead of travelling (doors and objects still act). */
function reducedCamera(beat: Beat, k: number, out: CameraPose): CameraPose {
  const shot: Partial<Record<Beat, CamKey>> = {
    intro: C.porch, approachDoor: C.porch, push: C.reach, enter: C.sofa, lookTree: C.tree, window: C.window, toFire: C.standFire,
    sit: C.seated, watch: C.seated, pokerReach: C.pokerLook, poke: C.pokeLean, pokerLower: C.giftLook, twinkle: C.giftLook, rise: C.collect,
    toGift: C.collect, awaitPickup: C.collect, kneel: C.kneel, grip: C.kneel, lift: C.hold, untie: C.hold, openLid: C.hold, awaitEnvelope: C.hold,
    flight: C.reading, card: C.reading, reading: C.reading, lower: C.reading, toSeat: C.seated, sitEnd: C.seated, ending: C.seated,
  };
  mix(shot[beat]!, shot[beat]!, 0, out);
  const cut: Beat[] = ['approachDoor', 'enter', 'lookTree', 'window', 'toFire', 'sit', 'rise', 'toGift', 'kneel', 'lift', 'flight', 'toSeat'];
  if (cut.includes(beat)) out.fade = k < 0.12 ? 1 - k / 0.12 : 0; // each shot fades in at its beat's start
  return out;
}
