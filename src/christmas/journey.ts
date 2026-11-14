// Christmas journey (Stage 2, REVIEW PROPOSAL awaiting owner direction): the approved Christmas room and
// Crisp Pixel / Detailed 3D treatments with the invitation reveal components.
//
//   opening   composed portrait of the decorated entrance (hall side of the door); tap to begin (audio
//             starts from that tap)
//   arrival   the door opens on its hinge; the camera walks through the doorway and eases into an
//             observation position just inside the room
//   approach  a measured look across the room (gifts, tree, window, focal panel), then the camera turns
//             to the console, approaches and settles before the pickup prompt
//   pickup    the hands reach in, palms meet the lower sides of the box, lift it clear and roll under it:
//             carried in both palms, drawn toward the viewer with a gentle rise and tilt
//   reveal    the lid opens, the card rises, makes one turn on its way to the viewer, settles, and opens
//             into the HTML reading view (the hands lower the box out of the reading area)
//   reading   the invitation is read and scrolled; Close returns the card to the box
//   placement the lid closes, the box is set back on the console, the hands withdraw
//   closing   the camera eases back to a composed view of the console with Replay
//
// Everything the owner may want to direct is data in this file: CHRISTMAS_ARRIVAL (camera positions, look
// targets, durations, easing), CHRISTMAS_HOLD (palm anchors, presentation, tilt), CHRISTMAS_REVEAL (card
// motion windows and flourish), stops and phase durations. The mechanisms are shared and not forked:
// src/scene/arrival.ts, src/props/palm-hold.ts, src/props/reveal.ts, src/app/reader.ts.
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { Registry } from '../render/registry';
import type { InvitationText } from '../config/template';
import type { Durations, Phase } from '../scene/journey';
import { easeInOut } from '../scene/route';
import { ArrivalCamera, arrivalPhaseDuration, type ArrivalPreset, type ShotKey } from '../scene/arrival';
import { supportField, type CameraPose } from '../scene/director';
import type { ContactField } from '../hands/rig';
import { boxStaging, BOX_PALM_PICKUP, BOX_PALM_SUPPORT } from '../props/box';
import { PROP } from '../scene/plan';
import { palmHoldPose, palmLowerPose, palmCarrier, type PalmHold } from '../props/palm-hold';
import type { RevealPreset } from '../props/reveal';
import type { PropStaging } from '../props/types';
import { buildVignette, CONSOLE, type Vignette } from './vignette';
import { RUNNER_T, RUNNER_W } from './furniture';
import { KitLighting, type LightPreset } from './lighting';
import { dressScene } from './dress';
import type { Halos, GlowMode, HaloStyle } from './glow';

type V3 = [number, number, number];
export type { ShotKey };

/** Console top and the box's rest on the runner (matches the room's interaction-zone anchor; checked). */
export const CONSOLE_TOP = { x: CONSOLE.x, z: CONSOLE.z, w: 1.1, d: 0.4, h: 0.8 } as const;
export const BOX_REST: V3 = [CONSOLE.x, CONSOLE_TOP.h + RUNNER_T, CONSOLE.z + 0.02];
/** Camera stops relative to the box, the same offsets as the approved Stage 2 table poses (so the measured
 *  hand framing carries over). */
const rel = (d: V3): V3 => [BOX_REST[0] + d[0], BOX_REST[1] + d[1], BOX_REST[2] + d[2]];

const OPENING: ShotKey = { pos: [-4.15, 1.45, -0.25], look: [-1.84, 1.18, -0.25] };
const LEAN: ShotKey = { pos: rel([0, 0.416, 0.3]), look: rel([0, -0.024, -0.04]) };
/** Observation position just inside the door (0.7 m in from the wall, clear of the open door leaf). */
const OBSERVE: V3 = [-1.0, 1.55, -0.28];
/** Look-around targets, right to left: gifts and rug, the tree, the window, the focal panel (wreath and
 *  garland over the console). One continuous sweep that ends facing the console: no full spin, no
 *  reversal, never past the side walls. */
const LOOKS: V3[] = [[1.0, 0.95, -0.3], [0.95, 1.35, -0.85], [0.75, 1.55, -1.5], [-0.15, 1.55, -1.5]];
const DRIFT: V3 = [0.07, 0, -0.04];
const OBSERVE_END: V3 = [OBSERVE[0] + DRIFT[0], OBSERVE[1] + DRIFT[1], OBSERVE[2] + DRIFT[2]];

/** Room-arrival look-around (proposed starting preset; the owner directs the final camera). */
export const CHRISTMAS_ARRIVAL: ArrivalPreset = {
  id: 'christmas-arrival-look-around',
  status: 'proposal: awaiting owner review (camera positions, targets and timing)',
  segments: [
    { kind: 'hold', label: 'door opens', phase: 'arrive', dur: 1.3, at: OPENING },
    { kind: 'walk', label: 'through the doorway', phase: 'arrive', dur: 4.1, bob: 0.007, keys: [
      OPENING,
      { pos: [-2.75, 1.5, -0.25], look: [-1.2, 1.28, -0.3] }, // stepping up to the open door
      { pos: [-1.78, 1.52, -0.27], look: [0.1, 1.2, -0.45] }, // in the doorway (wall x -1.84 .. -1.70)
      { pos: OBSERVE, look: LOOKS[0] }, // eased to a stop just inside
    ] },
    { kind: 'look', label: 'look around', phase: 'approach', dur: 3.4, pos: OBSERVE, looks: LOOKS, drift: DRIFT, ease: 'soft' },
    { kind: 'walk', label: 'to the console', phase: 'approach', dur: 2.9, bob: 0.005, keys: [
      { pos: OBSERVE_END, look: LOOKS[3] },
      { pos: [-0.5, 1.4, -0.66], look: [-0.15, 0.92, -1.32] }, // turning down to the console
      LEAN,
    ] },
  ],
  // reduced motion: the entrance, the room from just inside (the tree), the console; two fades
  reduced: { shots: [OPENING, { pos: OBSERVE, look: LOOKS[1] }, LEAN], fade: 0.35 },
};

/** Palm-supported carry for this template (one composed hold; the anchors are the box's). */
export const CHRISTMAS_HOLD: PalmHold = {
  pickup: BOX_PALM_PICKUP,
  support: BOX_PALM_SUPPORT,
  transfer: { lift: [0.28, 0.7], place: [0.1, 0.48], arc: 0.03, open: 0.7 },
  present: { dist: 0.37, below: 0.04, tilt: 0.3, roll: 0.035, yaw: 0 },
  clear: 0.04,
  settle: { dip: 0.006, tilt: 0.04 },
  lower: { down: 0.1, back: 0.06, tilt: 0.15, reveal: [0.42, 0.86], close: [0.04, 0.42] },
};

/** Christmas card reveal: rising turn (the only implemented variant). */
export const CHRISTMAS_REVEAL: RevealPreset = {
  id: 'christmas-rising-turn',
  variant: 'rising-turn',
  status: 'proposal: awaiting owner review (motion and timing)',
  open: { lid: [0, 0.2], rise: [0.1, 0.32], flight: [0.3, 0.8], handoff: [0.78, 0.86], unfold: [0.84, 1] },
  close: { fold: [0, 0.22], handoff: [0.2, 0.3], flight: [0.28, 0.72], sink: [0.68, 0.86], lid: [0.8, 1] },
  rise: 0.07, riseTilt: 0.25, arc: 0.04, turns: 1,
  reduced: { open: { lid: [0, 0.3], rise: [0.2, 0.55], fade: [0.55, 0.85] }, close: { fade: [0, 0.25], sink: [0.3, 0.65], lid: [0.6, 0.95] }, rise: 0.035 },
};

export const CHRISTMAS_JOURNEY = {
  id: 'christmas-invitation-reveal',
  status: 'proposal: awaiting owner review (palm hold, reveal, reading view, look-around)',
  /** Phase durations (s) that differ from the shared defaults (src/config/timing.ts); arrive and approach
   *  come from the arrival preset. */
  durations: {
    arrive: arrivalPhaseDuration(CHRISTMAS_ARRIVAL, 'arrive'), approach: arrivalPhaseDuration(CHRISTMAS_ARRIVAL, 'approach'),
    reach: 1.2, grip: 0.7, lift: 1.9, reveal: 3.4, carry: 1.9, place: 1.6, withdraw: 3.2,
  } as Durations,
  /** The hands finish withdrawing within this many seconds; the camera keeps settling for the rest of the
   *  (longer) withdraw phase into the closing view. */
  handWithdraw: 0.9,
  /** Door swing over this fraction of the arrival (eased, hinge 0 -> 90 degrees). */
  door: { from: 0.04, to: 0.44 },
  stops: {
    lean: LEAN,
    /** Held beat: 12 cm further back than the Stage 2 table pose, so the box is carried in front of the
     *  console's edge (not above it) and can be lowered for reading without meeting the console. */
    present: { pos: rel([0, 0.43, 0.46]), look: rel([0, 0.12, 0.1]) } as ShotKey,
    /** Closing: stepped back and up, the console with the box back in place, the focal panel and the tree's
     *  edge in one portrait. */
    final: { pos: [0.05, 1.52, 0.62], look: [-0.04, 1.08, -1.3] } as ShotKey, // its straight move from the lean stays >= 0.2 m off the tree (checked)
  },
} as const;

/** Look-around variants for review (?look=short|0): a shorter sweep, or none (walk straight on). */
export function arrivalVariant(v: string | null): ArrivalPreset {
  if (v === 'short') return { ...CHRISTMAS_ARRIVAL, id: `${CHRISTMAS_ARRIVAL.id}-short`, segments: CHRISTMAS_ARRIVAL.segments.map((s) => (s.kind === 'look' ? { ...s, dur: 1.8, looks: [LOOKS[1], LOOKS[3]] } : s.kind === 'walk' && s.label === 'through the doorway' ? { ...s, keys: [...s.keys.slice(0, -1), { pos: OBSERVE, look: LOOKS[1] }] } : s)) };
  if (v === '0') return { ...CHRISTMAS_ARRIVAL, id: `${CHRISTMAS_ARRIVAL.id}-none`, segments: CHRISTMAS_ARRIVAL.segments.filter((s) => s.kind !== 'look').map((s) => (s.kind === 'walk' && s.label === 'to the console' ? { ...s, keys: [{ pos: OBSERVE, look: LOOKS[3] }, ...s.keys.slice(1)] } : s.kind === 'walk' ? { ...s, keys: [...s.keys.slice(0, -1), { pos: OBSERVE, look: LOOKS[3] }] } : s)) };
  return CHRISTMAS_ARRIVAL;
}

const arrivalCams = new Map<ArrivalPreset, ArrivalCamera>();
function arrivalCam(p: ArrivalPreset): ArrivalCamera { let c = arrivalCams.get(p); if (!c) { c = new ArrivalCamera(p); arrivalCams.set(p, c); } return c; }

/** Camera for the design-specific beats (opening, arrival, approach). Returns null for the shared beats
 *  (the director eases between the stops given in the box staging). */
export function christmasCamera(phase: Phase, t: number, reduced: boolean, dur: Durations = CHRISTMAS_JOURNEY.durations, preset: ArrivalPreset = CHRISTMAS_ARRIVAL): CameraPose | null {
  const cam = arrivalCam(preset);
  if (phase === 'intro') { const o = cam.at(0, false); return { pos: o.pos, look: o.look, fade: 0 }; }
  if (phase !== 'arrive' && phase !== 'approach') return null;
  const tau = phase === 'arrive' ? t : (dur.arrive ?? arrivalPhaseDuration(preset, 'arrive')) + t;
  const o = cam.at(tau, reduced);
  return { pos: o.pos, look: o.look, fade: o.fade };
}

/** Door swing (0 closed .. 1 open) at (phase, k). */
export function doorFor(phase: Phase, k: number): number {
  if (phase === 'intro') return 0;
  if (phase === 'arrive') { const d = CHRISTMAS_JOURNEY.door; return easeInOut((k - d.from) / (d.to - d.from)); }
  return 1;
}

/** Phases in which the box or the hands move (the key light's static shadow is re-rendered every frame). */
const MOVING: readonly Phase[] = ['handsIn', 'awaitPickup', 'reach', 'grip', 'lift', 'reveal', 'awaitPlace', 'carry', 'place', 'release', 'withdraw'];
const BOX_MID = new THREE.Vector3(0, (PROP.h + PROP.lid.h) / 2, 0);

/** The Christmas design as the shared Experience uses it: room, lights, glow, camera route, box staging,
 *  contact field and support. */
export class ChristmasSet {
  readonly vignette: Vignette;
  readonly lighting: KitLighting;
  halos: Halos | null = null;
  bulbMats: THREE.MeshStandardMaterial[] = [];
  readonly staging: PropStaging;
  readonly field: ContactField;
  readonly durations: Durations;
  readonly handWithdraw = CHRISTMAS_JOURNEY.handWithdraw;
  readonly arrival: ArrivalPreset;
  /** Camera for the design's own beats (null: the shared director's stops). */
  readonly camera = (phase: Phase, t: number, reduced: boolean, dur: Durations): CameraPose | null => christmasCamera(phase, t, reduced, dur, this.arrival);
  preset: LightPreset = 'evening';
  glow: GlowMode = 'halo';
  /** Shadow passes rendered since the last reset (diagnostics). */
  shadowUpdates = 0;

  constructor(kit: Kit, readonly scene: THREE.Scene, readonly reg: Registry, readonly renderer: THREE.WebGLRenderer, text: InvitationText, arrival: ArrivalPreset = CHRISTMAS_ARRIVAL) {
    this.arrival = arrival;
    this.durations = { ...CHRISTMAS_JOURNEY.durations, arrive: arrivalPhaseDuration(arrival, 'arrive'), approach: arrivalPhaseDuration(arrival, 'approach') };
    this.lighting = new KitLighting(scene, reg, renderer);
    this.vignette = buildVignette(kit, text, { withoutBox: true });
    scene.add(this.vignette.group);
    this.lighting.stage('vignette');
    const rest = new THREE.Vector3(...BOX_REST);
    if (rest.distanceTo(this.vignette.boxRest) > 1e-6) console.warn('christmas: box rest differs from the room anchor', rest, this.vignette.boxRest);
    this.staging = christmasStaging(rest);
    this.field = supportField({ x: CONSOLE_TOP.x, z: CONSOLE_TOP.z, w: CONSOLE_TOP.w, d: CONSOLE_TOP.d, top: CONSOLE_TOP.h + RUNNER_T });
  }

  /** Lights and glow, once the prop is in the scene. */
  dress(preset: LightPreset, glow: GlowMode, haloStyle: HaloStyle = 'soft'): void {
    this.preset = preset; this.glow = glow;
    const d = dressScene(this.scene, this.reg, this.renderer, this.lighting, preset, glow, undefined, haloStyle);
    this.halos = d.halos; this.bulbMats = d.bulbMats;
  }

  setPreset(p: LightPreset): void { this.preset = p; this.lighting.apply(p, this.renderer, this.bulbMats); }
  setGlow(g: GlowMode): void { this.glow = g; if (this.halos) this.halos.points.visible = g === 'halo'; }

  /** Height of the support surface at (x, z): the runner where it lies, bare walnut elsewhere. */
  supportHeight(x: number, z: number): number {
    return Math.abs(x - CONSOLE_TOP.x) <= RUNNER_W / 2 && z >= CONSOLE_TOP.z - CONSOLE_TOP.d / 2 ? CONSOLE_TOP.h + RUNNER_T : CONSOLE_TOP.h;
  }
  onSupport(x: number, z: number): boolean { return Math.abs(x - CONSOLE_TOP.x) < CONSOLE_TOP.w / 2 - 0.05 && Math.abs(z - CONSOLE_TOP.z) < CONSOLE_TOP.d / 2 - 0.05; }

  /** Per-frame state: door swing, candle flicker. */
  update(phase: Phase, k: number, time: number): void {
    this.vignette.setState?.(doorFor(phase, k));
    this.vignette.tick(time);
  }

  /** Before each render: halo sizing for this camera; re-render the key light's shadow while the box or
   *  the hands move (static otherwise). bufferHeight: the height actually rendered (the internal resolution
   *  in Crisp Pixel). */
  beforeRender(camera: THREE.Camera, phase: Phase, bufferHeight = this.renderer.getDrawingBufferSize(new THREE.Vector2()).y): void {
    this.halos?.update(camera, bufferHeight);
    if (MOVING.includes(phase)) { this.lighting.invalidate(); this.shadowUpdates++; }
  }

  dispose(): void { this.lighting.dispose(); }
}

/** The box's staging on the console with the palm-supported carry and the card reveal. */
export function christmasStaging(rest = new THREE.Vector3(...BOX_REST)): PropStaging {
  const C = CHRISTMAS_JOURNEY, H = CHRISTMAS_HOLD;
  const base = boxStaging({ rest: { pos: rest, q: new THREE.Quaternion() }, camera: { lean: C.stops.lean, present: C.stops.present, final: C.stops.final } });
  const hold = palmHoldPose(C.stops.present, H, BOX_MID), lower = palmLowerPose(C.stops.present, H, hold);
  return { ...base, hold, carryEnd: hold, palm: H, reveal: CHRISTMAS_REVEAL, carrier: palmCarrier(H, base.rest, base.place, hold, lower, C.stops.present) };
}
