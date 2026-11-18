// Hands component: clips, interpolation and playback (no rendering).
//
// A clip maps time to a SceneFrame (both arm targets in the body frame, plus the test box's pose). Keyframed
// clips interpolate every channel with a monotone cubic (Fritsch-Carlson): C1-smooth through the keys and
// never overshooting a key value, so a hand approaching a surface cannot swing past its key into it.
// The player crossfades between clips (no snapping), scales the crossfade with the distance the hands must
// travel, and plays bridging segments when a switch would otherwise drop a held box (see ClipPlayer.play).
import * as THREE from 'three';
import { POSE_SIZE, lerpPose, poseFromArray, poseToArray, type HandPose } from './pose';
import type { ArmTarget } from './skeleton';
import type { V3 } from './anatomy';

export interface BoxPose { pos: THREE.Vector3; quat: THREE.Quaternion }
export interface SceneFrame { L: ArmTarget; R: ArmTarget; box: BoxPose }

/** One hand's key, body frame (right-hand values; the left hand mirrors x unless given). */
export interface HandKey { wrist: V3; fingers: V3; back: V3; pose: HandPose; /** Elbow direction (optional). */ pole?: V3 }
export interface Key { t: number; R: HandKey; L?: HandKey }

export interface Clip {
  readonly name: string;
  readonly duration: number;
  /** Where the movement comes from (reference timestamps, or "inferred"). */
  readonly source: string;
  sample(t: number): SceneFrame;
  /** For segments of the box timeline: the timeline window [start, end] (seconds). */
  readonly window?: [number, number];
}

// ------------------------------------------------------------------------------------------ interpolation

/** Monotone cubic interpolation of many channels over shared key times (Fritsch-Carlson). */
export class MonotoneTrack {
  private readonly m: Float64Array[];
  constructor(readonly times: number[], readonly values: number[][]) {
    const n = times.length, c = values[0].length;
    this.m = Array.from({ length: n }, () => new Float64Array(c));
    for (let ch = 0; ch < c; ch++) {
      const d: number[] = [];
      for (let i = 0; i < n - 1; i++) d.push((values[i + 1][ch] - values[i][ch]) / Math.max(1e-9, times[i + 1] - times[i]));
      for (let i = 0; i < n; i++) {
        if (i === 0 || i === n - 1) { this.m[i][ch] = 0; continue; }
        const a = d[i - 1], b = d[i];
        this.m[i][ch] = a * b <= 0 ? 0 : (3 * (a + b)) / ((2 * b + a) / a + (a + 2 * b) / b);
      }
    }
  }
  at(t: number, out = new Float64Array(this.values[0].length)): Float64Array {
    const T = this.times, n = T.length;
    if (t <= T[0]) { out.set(this.values[0]); return out; }
    if (t >= T[n - 1]) { out.set(this.values[n - 1]); return out; }
    let i = 0;
    while (i < n - 2 && t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], s = (t - T[i]) / h;
    const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
    const a = this.values[i], b = this.values[i + 1], ma = this.m[i], mb = this.m[i + 1];
    for (let c = 0; c < out.length; c++) out[c] = h00 * a[c] + h10 * h * ma[c] + h01 * b[c] + h11 * h * mb[c];
    return out;
  }
}

export const mirrorKey = (k: HandKey): HandKey => ({
  wrist: [-k.wrist[0], k.wrist[1], k.wrist[2]], fingers: [-k.fingers[0], k.fingers[1], k.fingers[2]], back: [-k.back[0], k.back[1], k.back[2]], pose: k.pose,
  ...(k.pole ? { pole: [-k.pole[0], k.pole[1], k.pole[2]] as V3 } : {}),
});

const HAND_SIZE = 12 + POSE_SIZE;
/** Channels: wrist, fingers, back, elbow direction (zeros = body default), then the 21 joint angles. */
export const keyToArray = (k: HandKey): number[] => [...k.wrist, ...k.fingers, ...k.back, ...(k.pole ?? [0, 0, 0]), ...poseToArray(k.pose)];
export function targetFromArray(a: ArrayLike<number>, o = 0): ArmTarget {
  const pole = new THREE.Vector3(a[o + 9], a[o + 10], a[o + 11]);
  return {
    wrist: new THREE.Vector3(a[o], a[o + 1], a[o + 2]),
    fingers: new THREE.Vector3(a[o + 3], a[o + 4], a[o + 5]).normalize(),
    back: new THREE.Vector3(a[o + 6], a[o + 7], a[o + 8]).normalize(),
    pose: poseFromArray(a, o + 12),
    ...(pole.lengthSq() > 0.01 ? { pole: pole.normalize() } : {}),
  };
}
export const targetToKey = (t: ArmTarget): HandKey => ({ wrist: t.wrist.toArray() as V3, fingers: t.fingers.toArray() as V3, back: t.back.toArray() as V3, pose: t.pose, ...(t.pole ? { pole: t.pole.toArray() as V3 } : {}) });

/** A clip from hand keyframes (the box stays at `box`). Key times are scaled to `duration`. */
export function keyedClip(name: string, keys: Key[], box: BoxPose, source: string, duration?: number): Clip {
  const span = keys[keys.length - 1].t;
  const d = duration ?? span;
  const times = keys.map((k) => (k.t / span) * d);
  const track = new MonotoneTrack(times, keys.map((k) => [...keyToArray(k.R), ...keyToArray(k.L ?? mirrorKey(k.R))]));
  const buf = new Float64Array(HAND_SIZE * 2);
  return {
    name, duration: d, source,
    sample(t: number): SceneFrame {
      track.at(t, buf);
      return { R: targetFromArray(buf, 0), L: targetFromArray(buf, HAND_SIZE), box: { pos: box.pos.clone(), quat: box.quat.clone() } };
    },
  };
}

// ------------------------------------------------------------------------------------------ blending

const smooth = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

function lerpTarget(a: ArmTarget, b: ArmTarget, k: number): ArmTarget {
  const fingers = a.fingers.clone().lerp(b.fingers, k).normalize();
  const pole = a.pole && b.pole ? a.pole.clone().lerp(b.pole, k).normalize() : (a.pole ?? b.pole)?.clone();
  return { wrist: a.wrist.clone().lerp(b.wrist, k), fingers, back: a.back.clone().lerp(b.back, k).projectOnPlane(fingers).normalize(), pose: lerpPose(a.pose, b.pose, k), ...(pole ? { pole } : {}) };
}

export function lerpFrame(a: SceneFrame, b: SceneFrame, k: number): SceneFrame {
  return { L: lerpTarget(a.L, b.L, k), R: lerpTarget(a.R, b.R, k), box: { pos: a.box.pos.clone().lerp(b.box.pos, k), quat: a.box.quat.clone().slerp(b.box.quat, k) } };
}

/** Largest wrist distance between two frames (m). */
export const frameDistance = (a: SceneFrame, b: SceneFrame): number => Math.max(a.L.wrist.distanceTo(b.L.wrist), a.R.wrist.distanceTo(b.R.wrist));

// ------------------------------------------------------------------------------------------ playback

export interface PlayerTiming {
  /** Crossfade between clips (s), lengthened for long moves at `blendSpeed` (m/s). */
  blend: number;
  blendSpeed: number;
}
export const PLAYER_TIMING: PlayerTiming = { blend: 0.5, blendSpeed: 0.45 };

/** The box timeline's contact window, for safe switching (set by the box clip set). */
/** The box timeline's phases used for safe switching: the reach starts at `rest`; the hands are near or on the
 *  box from `near` until the return to rest ends at `end`. */
export interface ContactWindow { master: Clip; rest: number; near: number; released: number; end: number }

/** A raised transit pose: a crossfade to or from a pose that `isLow` flags (on the table, beside the box, or
 *  with the fingers pointing across at the other hand) passes through it, so a straight blend cannot sweep
 *  fingers through the box or into the other hand. */
export interface Transit { hub: SceneFrame; isLow: (f: SceneFrame) => boolean }

/**
 * Plays clips with crossfades. `play(name)` never drops a held box and never sweeps a hand through it:
 *  - hands at or on the box (from the pre-contact pose to the end of the return): the timeline continues into
 *    a requested segment ahead, or through the release and back to rest first;
 *  - a clip that starts at or on the box is preceded by the timeline's own reach from rest;
 *  - a crossfade to or from a low pose passes through the raised transit pose (and the clip starts on arrival).
 * Scrubbing (`seek`) shows the current clip at that time without blending (inspection).
 */
export class ClipPlayer {
  readonly clips = new Map<string, Clip>();
  current: Clip;
  time = 0;
  speed = 1;
  playing = true;
  timing: PlayerTiming = { ...PLAYER_TIMING };
  private queue: { clip: Clip; blend: boolean }[] = [];
  private blendFrom: SceneFrame | null = null;
  private blendVia: SceneFrame | null = null;
  private blendT = 0;
  private blendDur = 0;
  private last: SceneFrame | null = null;
  contact: ContactWindow | null = null;
  transit: Transit | null = null;
  /** Name of the clip the user asked for (the current one may be a bridge towards it). */
  requested: string;
  onClip: ((name: string) => void) | null = null;

  constructor(clips: Clip[], first: string) {
    for (const c of clips) this.clips.set(c.name, c);
    this.current = this.get(first);
    this.requested = first;
  }

  get(name: string): Clip {
    const c = this.clips.get(name);
    if (!c) throw new Error(`unknown clip: ${name}`);
    return c;
  }

  /** Timeline time of the current clip if it is a box-timeline segment. */
  private masterTime(): number | null { return this.current.window ? this.current.window[0] + this.time : null; }

  private segment(from: number, to: number): Clip {
    const m = this.contact!.master;
    return { name: `bridge ${from.toFixed(2)}-${to.toFixed(2)} s`, duration: Math.max(0, to - from), source: m.source, window: [from, to], sample: (t) => m.sample(from + t) };
  }

  play(name: string): void {
    const target = this.get(name);
    this.requested = name;
    this.queue = [];
    const cw = this.contact;
    const tm = this.masterTime();
    if (cw && tm !== null && tm > cw.near + 1e-6 && tm < cw.end - 1e-6) {
      // the hands are at or on the box: carry on along the timeline, either straight into a requested
      // segment that lies ahead, or through the release and back to rest first
      if (target.window && target.window[0] >= tm - 1e-6 && target.window[0] <= cw.released + 1e-6) {
        if (target.window[0] - tm > 1e-3) this.queue.push({ clip: this.segment(tm, target.window[0]), blend: false });
        this.queue.push({ clip: target, blend: false });
      } else {
        this.queue.push({ clip: this.segment(tm, cw.end), blend: false });
        this.pushFromFree(target, true);
      }
    } else this.pushFromFree(target, false);
    this.next();
  }

  private pushFromFree(target: Clip, atRest: boolean): void {
    const cw = this.contact;
    if (cw && target.window && target.window[0] > cw.rest + 1e-6 && target.window[0] < cw.end - 1e-6) {
      // the requested segment starts at or on the box: reach (and grip) along the timeline first
      this.queue.push({ clip: this.segment(cw.rest, target.window[0]), blend: !atRest });
      this.queue.push({ clip: target, blend: false });
    } else this.queue.push({ clip: target, blend: !(atRest && target.name === 'returnRest') });
  }

  private next(): void {
    const n = this.queue.shift();
    if (!n) return;
    const from = this.last;
    this.current = n.clip;
    this.time = 0;
    this.blendVia = null;
    if (n.blend && from) {
      const to = n.clip.sample(0);
      this.blendFrom = from;
      this.blendT = 0;
      const tr = this.transit;
      if (tr && (tr.isLow(from) || tr.isLow(to)) && frameDistance(from, to) > 0.01) {
        this.blendVia = tr.hub;
        this.blendDur = Math.max(this.timing.blend * 2, (frameDistance(from, tr.hub) + frameDistance(tr.hub, to)) / this.timing.blendSpeed);
      } else this.blendDur = Math.max(this.timing.blend, frameDistance(from, to) / this.timing.blendSpeed);
    } else this.blendFrom = null;
    this.playing = true;
    this.onClip?.(this.current.name);
  }

  /** Restart the requested clip from its start pose with no blending (Replay after Reset). */
  reset(name = this.requested): void {
    this.queue = [];
    this.blendFrom = null;
    this.blendVia = null;
    this.current = this.get(name);
    this.requested = name;
    this.time = 0;
    this.last = null;
  }

  seek(t: number): void {
    this.time = Math.min(this.current.duration, Math.max(0, t));
    this.blendFrom = null;
    this.blendVia = null;
    this.queue = [];
  }

  /** Advance by dt seconds (scaled by speed while playing) and return the frame. */
  update(dt: number): SceneFrame {
    if (this.playing) {
      const step = dt * this.speed;
      if (this.blendFrom) this.blendT += step;
      // a blend through the transit pose arrives at the clip's start before the clip runs
      if (!this.blendVia) this.time += step;
      if (this.time >= this.current.duration) {
        if (this.queue.length) {
          const over = this.time - this.current.duration;
          this.last = this.current.sample(this.current.duration);
          this.next();
          this.time = Math.min(over, this.current.duration);
        } else { this.time = this.current.duration; this.playing = false; }
      }
    }
    let f = this.current.sample(this.time);
    if (this.blendFrom) {
      const u = this.blendT / this.blendDur;
      if (this.blendVia) f = u < 0.5 ? lerpFrame(this.blendFrom, this.blendVia, smooth(u * 2)) : lerpFrame(this.blendVia, f, smooth(u * 2 - 1));
      else f = lerpFrame(this.blendFrom, f, smooth(u));
      if (u >= 1) { this.blendFrom = null; this.blendVia = null; }
    }
    this.last = f;
    return f;
  }

  get blending(): boolean { return this.blendFrom !== null; }
}
