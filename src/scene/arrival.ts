// Room-arrival camera (Stage 2 invitation reveal, shared mechanism). A directed arrival is a list of
// segments played back to back from the start tap until the camera settles at the interaction:
//
//   hold   the camera waits on one view (e.g. while a door opens)
//   walk   the camera travels through authored keys (position + look-at) at an even pace with gentle
//          acceleration and deceleration (src/scene/route.ts)
//   look   the camera stays at one place (optionally drifting a few centimetres) while its gaze sweeps
//          through look targets in one eased motion: the guest takes in the room
//
// Every segment starts and ends at rest (zero speed), so joins never jolt. Positions, targets, durations
// and easing are data: a design supplies its own ArrivalPreset (the Christmas proposal is in
// src/christmas/journey.ts). A room that needs no look-around omits the look segment, or shortens it.
// Reduced motion replaces the travel with held shots joined by short fades.
import * as THREE from 'three';
import { makeRoute, easeInOut, type RouteSampler } from './route';

type V3 = readonly [number, number, number];
export interface ShotKey { pos: V3; look: V3 }

/** Ease names (all start and end at rest). 'gentle' is smoothstep; 'soft' is smootherstep (slower
 *  start and finish, for the look sweep). */
export type ArrivalEase = 'gentle' | 'soft';
const EASES: Record<ArrivalEase, (t: number) => number> = {
  gentle: easeInOut,
  soft: (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * c * (c * (c * 6 - 15) + 10); },
};

export type ArrivalSegment =
  | { kind: 'hold'; label: string; phase: 'arrive' | 'approach'; dur: number; at: ShotKey }
  | { kind: 'walk'; label: string; phase: 'arrive' | 'approach'; dur: number; keys: readonly ShotKey[]; bob?: number }
  | { kind: 'look'; label: string; phase: 'arrive' | 'approach'; dur: number; pos: V3; looks: readonly V3[]; drift?: V3; ease?: ArrivalEase };

export interface ArrivalPreset {
  id: string;
  status: string;
  segments: readonly ArrivalSegment[];
  /** Reduced motion: held shots (in order) joined by fades of `fade` seconds; the shots share the arrival's
   *  whole duration evenly. */
  reduced: { shots: readonly ShotKey[]; fade: number };
}

export interface ArrivalPose { pos: THREE.Vector3; look: THREE.Vector3; fade: number; segment: string }

const v3 = (a: V3): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);

/** Total seconds of the segments that belong to a journey phase. */
export function arrivalPhaseDuration(p: ArrivalPreset, phase: 'arrive' | 'approach'): number {
  return p.segments.filter((s) => s.phase === phase).reduce((a, s) => a + s.dur, 0);
}
export function arrivalDuration(p: ArrivalPreset): number { return p.segments.reduce((a, s) => a + s.dur, 0); }

/** Start and end time of each segment (seconds since the start tap). */
export function arrivalTimeline(p: ArrivalPreset): { label: string; kind: string; t0: number; t1: number }[] {
  let t = 0;
  return p.segments.map((s) => { const r = { label: s.label, kind: s.kind, t0: t, t1: t + s.dur }; t += s.dur; return r; });
}

/** A sampler for one preset (walk routes and look curves are built once). */
export class ArrivalCamera {
  private readonly routes = new Map<ArrivalSegment, RouteSampler>();
  private readonly looks = new Map<ArrivalSegment, THREE.CatmullRomCurve3>();
  readonly total: number;
  constructor(readonly preset: ArrivalPreset) {
    for (const s of preset.segments) {
      if (s.kind === 'walk') this.routes.set(s, makeRoute(s.keys));
      if (s.kind === 'look' && s.looks.length > 1) this.looks.set(s, new THREE.CatmullRomCurve3(s.looks.map(v3), false, 'centripetal'));
    }
    this.total = arrivalDuration(preset);
  }

  /** Camera at `tau` seconds since the start tap (clamped to the arrival). */
  at(tau: number, reduced: boolean, out: ArrivalPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fade: 0, segment: '' }): ArrivalPose {
    const P = this.preset, T = this.total, tt = Math.min(T, Math.max(0, tau));
    out.fade = 0;
    if (reduced) {
      const shots = P.reduced.shots, n = shots.length, seg = Math.min(n - 1, Math.floor((tt / T) * n));
      out.pos.copy(v3(shots[seg].pos)); out.look.copy(v3(shots[seg].look));
      for (let i = 1; i < n; i++) out.fade = Math.max(out.fade, 1 - Math.abs(tt - (i * T) / n) / P.reduced.fade);
      out.fade = Math.min(1, Math.max(0, out.fade));
      out.segment = `shot ${seg}`;
      return out;
    }
    let t0 = 0;
    for (let i = 0; i < P.segments.length; i++) {
      const s = P.segments[i];
      const last = i === P.segments.length - 1;
      if (tt <= t0 + s.dur || last) {
        const u = s.dur > 0 ? Math.min(1, Math.max(0, (tt - t0) / s.dur)) : 1;
        out.segment = s.label;
        if (s.kind === 'hold') { out.pos.copy(v3(s.at.pos)); out.look.copy(v3(s.at.look)); }
        else if (s.kind === 'walk') {
          this.routes.get(s)!(u, out.pos, out.look);
          // a light walking bob, squared so its speed is zero where the walk starts and stops
          const bob = s.bob ?? 0;
          if (bob) out.pos.y += Math.sin((tt - t0) * 2 * Math.PI * 1.6) * bob * Math.sin(Math.PI * u) ** 2;
        } else {
          const e = EASES[s.ease ?? 'soft'](u);
          out.pos.copy(v3(s.pos));
          if (s.drift) out.pos.addScaledVector(v3(s.drift), e);
          const c = this.looks.get(s);
          if (c) c.getPointAt(Math.min(e, 1 - 1e-9), out.look); else out.look.copy(v3(s.looks[0]));
        }
        return out;
      }
      t0 += s.dur;
    }
    return out;
  }
}
