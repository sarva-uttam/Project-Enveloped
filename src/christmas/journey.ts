// Christmas camera/reveal demonstration (Stage 2, REVIEW PROPOSAL awaiting owner direction): the reusable
// Christmas room, a directed camera and the approved box interaction working together.
//
//   opening   composed portrait of the decorated entrance (hall side of the door); tap to begin (audio
//             starts from that tap)
//   arrival   the door opens on its hinge; the camera walks through the doorway on a clear line
//   approach  the room opens up, the tree gets a short readable look, the camera settles at the console
//   ...       then the approved Stage 2 box beats, unchanged: hands rise, pickup prompt, two-handed grip,
//             lift, reveal (camera still while reading), place back, release, withdraw
//   closing   the camera eases back to a composed view of the console with Replay
//
// Everything the owner may want to direct is in CHRISTMAS_JOURNEY below: camera keys (position + look-at),
// stops, durations, door timing, walk start, reduced-motion shots. The shared mechanism (journey state
// machine, director, hands, ownership transfer) is not forked: this module only supplies the design's
// room, lights, camera route and the box's resting place.
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { Registry } from '../render/registry';
import type { InvitationText } from '../config/template';
import type { Durations, Phase } from '../scene/journey';
import { phaseDuration } from '../scene/journey';
import { makeRoute, easeInOut } from '../scene/route';
import { supportField, type CameraPose } from '../scene/director';
import type { ContactField } from '../hands/rig';
import { boxStaging } from '../props/box';
import type { PropStaging } from '../props/types';
import { buildVignette, CONSOLE, type Vignette } from './vignette';
import { RUNNER_T, RUNNER_W } from './furniture';
import { KitLighting, type LightPreset } from './lighting';
import { dressScene } from './dress';
import type { Halos, GlowMode, HaloStyle } from './glow';

type V3 = [number, number, number];
export interface ShotKey { pos: V3; look: V3 }

/** Console top and the box's rest on the runner (matches the room's interaction-zone anchor; checked). */
export const CONSOLE_TOP = { x: CONSOLE.x, z: CONSOLE.z, w: 1.1, d: 0.4, h: 0.8 } as const;
export const BOX_REST: V3 = [CONSOLE.x, CONSOLE_TOP.h + RUNNER_T, CONSOLE.z + 0.02];
/** Camera stops relative to the box, the same offsets as the approved Stage 2 table poses (so the measured
 *  hand framing and reveal readability carry over). */
const rel = (d: V3): V3 => [BOX_REST[0] + d[0], BOX_REST[1] + d[1], BOX_REST[2] + d[2]];

export const CHRISTMAS_JOURNEY = {
  id: 'christmas-camera-reveal-demo',
  status: 'proposal: awaiting owner review (layout, camera and timing)',
  /** Phase durations (s) that differ from the shared defaults (src/config/timing.ts). */
  durations: { arrive: 6.2, approach: 3.4, withdraw: 3.2 } as Durations,
  /** The hands finish withdrawing within this many seconds; the camera keeps settling for the rest of the
   *  (longer) withdraw phase into the closing view. */
  handWithdraw: 0.9,
  /** Door swing over this fraction of the arrival (eased, hinge 0 -> 90 degrees): 0.2 s .. 2.6 s. */
  door: { from: 0.03, to: 0.42 },
  /** The camera starts walking at this fraction of the arrival (1.4 s: the door is already half open) and
   *  walks one continuous path to the console: through the doorway by the end of the arrival, then the
   *  room, the tree and the console during the approach (speed continuous across the beat change). */
  walkStart: 0.226,
  /** Camera keys from the hall to the console lean (walked at an even speed between gentle start/stop). */
  route: [
    { pos: [-4.15, 1.45, -0.25], look: [-1.84, 1.18, -0.25] }, // opening: the decorated entrance
    { pos: [-2.75, 1.5, -0.25], look: [-1.2, 1.28, -0.3] }, // stepping up to the open door
    { pos: [-1.78, 1.52, -0.27], look: [0.1, 1.22, -0.55] }, // in the doorway (wall x -1.84 .. -1.70)
    { pos: [-1.1, 1.5, -0.33], look: [0.9, 1.08, -0.78] }, // inside: the tree's readable moment
    { pos: [-0.5, 1.4, -0.66], look: [-0.15, 0.92, -1.32] }, // turning to the console
    { pos: rel([0, 0.416, 0.3]), look: rel([0, -0.024, -0.04]) }, // the console lean (= stops.lean)
  ] as ShotKey[],
  stops: {
    lean: { pos: rel([0, 0.416, 0.3]), look: rel([0, -0.024, -0.04]) },
    present: { pos: rel([0, 0.476, 0.34]), look: rel([0, 0.206, 0.02]) },
    /** Closing: stepped back and up, the console with the box back in place, the focal panel and the tree's
     *  edge in one portrait. */
    final: { pos: [0.05, 1.52, 0.62], look: [-0.04, 1.08, -1.3] } as ShotKey, // its straight move from the lean stays >= 0.2 m off the tree (checked)
  },
  /** Reduced motion: held shots (route key indices) joined by short fades instead of travel. */
  reduced: { shots: [0, 3, 5], fade: 0.35 },
} as const;

const route = makeRoute(CHRISTMAS_JOURNEY.route);
const v3 = (a: readonly number[]): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);

/** Seconds of the arrival + approach timeline at (phase, t). */
function travelTime(phase: Phase, t: number, dur: Durations): number { return phase === 'arrive' ? t : phaseDuration('arrive', dur) + t; }

/** Camera for the design-specific beats (opening, arrival, approach). Returns null for the shared beats
 *  (the director eases between the stops given in the box staging). */
export function christmasCamera(phase: Phase, t: number, reduced: boolean, dur: Durations = CHRISTMAS_JOURNEY.durations): CameraPose | null {
  const C = CHRISTMAS_JOURNEY;
  const out: CameraPose = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fade: 0 };
  if (phase === 'intro') { out.pos.copy(v3(C.route[0].pos)); out.look.copy(v3(C.route[0].look)); return out; }
  if (phase !== 'arrive' && phase !== 'approach') return null;
  const A = phaseDuration('arrive', dur), P = phaseDuration('approach', dur), tau = travelTime(phase, t, dur);
  const t0 = C.walkStart * A, u = Math.min(1, Math.max(0, (tau - t0) / (A + P - t0)));
  if (reduced) {
    // held shots: the opening while the door opens, then cuts with short fades
    const shots = C.reduced.shots, n = shots.length, seg = Math.min(n - 1, Math.floor(u * n));
    const key = C.route[shots[seg]];
    out.pos.copy(v3(key.pos)); out.look.copy(v3(key.look));
    const f = C.reduced.fade / (A + P - t0);
    for (let i = 1; i < n; i++) out.fade = Math.max(out.fade, 1 - Math.abs(u - i / n) / f);
    out.fade = Math.min(1, Math.max(0, out.fade));
    return out;
  }
  route(u, out.pos, out.look);
  // gentle walking bob while moving (squared: zero speed where the walk starts and stops)
  const walk = Math.sin(Math.PI * u) ** 2;
  out.pos.y += Math.sin(tau * 2 * Math.PI * 1.6) * 0.008 * walk;
  return out;
}

/** Door swing (0 closed .. 1 open) at (phase, k). */
export function doorFor(phase: Phase, k: number): number {
  if (phase === 'intro') return 0;
  if (phase === 'arrive') { const d = CHRISTMAS_JOURNEY.door; return easeInOut((k - d.from) / (d.to - d.from)); }
  return 1;
}

/** Phases in which the box or the hands move (the key light's static shadow is re-rendered every frame). */
const MOVING: readonly Phase[] = ['handsIn', 'awaitPickup', 'reach', 'grip', 'lift', 'reveal', 'awaitPlace', 'carry', 'place', 'release', 'withdraw'];

/** The Christmas design as the shared Experience uses it: room, lights, glow, camera route, box staging,
 *  contact field and support. */
export class ChristmasSet {
  readonly vignette: Vignette;
  readonly lighting: KitLighting;
  halos: Halos | null = null;
  bulbMats: THREE.MeshStandardMaterial[] = [];
  readonly staging: PropStaging;
  readonly field: ContactField;
  readonly durations: Durations = CHRISTMAS_JOURNEY.durations;
  readonly handWithdraw = CHRISTMAS_JOURNEY.handWithdraw;
  /** Camera for the design's own beats (null: the shared director's stops). */
  readonly camera = christmasCamera;
  preset: LightPreset = 'evening';
  glow: GlowMode = 'halo';
  /** Shadow passes rendered since the last reset (diagnostics). */
  shadowUpdates = 0;

  constructor(kit: Kit, readonly scene: THREE.Scene, readonly reg: Registry, readonly renderer: THREE.WebGLRenderer, text: InvitationText) {
    this.lighting = new KitLighting(scene, reg, renderer);
    this.vignette = buildVignette(kit, text, { withoutBox: true });
    scene.add(this.vignette.group);
    this.lighting.stage('vignette');
    const rest = v3(BOX_REST);
    if (rest.distanceTo(this.vignette.boxRest) > 1e-6) console.warn('christmas: box rest differs from the room anchor', rest, this.vignette.boxRest);
    const C = CHRISTMAS_JOURNEY;
    this.staging = boxStaging({ rest: { pos: rest, q: new THREE.Quaternion() }, camera: { lean: C.stops.lean, present: C.stops.present, final: C.stops.final } });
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
