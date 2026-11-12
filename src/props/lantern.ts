// Test prop 2 (PLACEHOLDER): a small table lantern with a fixed arched handle, carried in one hand.
// It proves that the shared hand mechanism supports a different grip: the right hand takes a hook grip
// on the top of the handle (the bar lies across the finger bases, fingers wrap its far side, thumb closes
// over the near side) and the lantern's weight hangs below the hand. The left hand does not take part
// (a lantern of this size is carried one-handed): it lowers out of view as the right hand reaches. The candle flame brightens at the
// held beat. The lantern is carried a short distance and put down on a new spot on the table.
import * as THREE from 'three';
import { supportHeight } from '../scene/plan';
import type { Kit } from '../scene/kit';
import { POSES, type ContactField, type HandPose } from '../hands/rig';
import { SHADOW_LAYERS } from '../treatments/types';
import { easeInOut } from '../scene/route';
import type { Phase } from '../scene/journey';
import type { GripSpec, HeldProp, Pose, PropStaging } from './types';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Lantern dimensions (m). Origin: bottom centre. */
export const LANTERN = {
  w: 0.1, base: 0.011, post: 0.007, postH: 0.12, cap: 0.011, roof: 0.03,
  /** Fixed arched handle: semicircle of radius R in the x-y plane, centred `cy` above the base; lugs join
   *  it to the cap. Its top sits ~2.8 cm above the roof apex so fingers can wrap the bar. */
  handle: { R: 0.05, tube: 0.0045, cy: 0.154 },
} as const;
const BODY_TOP = LANTERN.base + LANTERN.postH + LANTERN.cap; // 0.142
const BAR_TOP = LANTERN.handle.cy + LANTERN.handle.R + LANTERN.handle.tube;

/** Where it stands at the start, and where it is put down after the short carry (world): on the bare
 *  wood in front of the runner, at the table's surface height there. */
const spot = (x: number, z: number): THREE.Vector3 => V(x, supportHeight(x, z), z);
export const LANTERN_SPOTS = { rest: spot(0.03, -0.68), place: spot(0.17, -0.69) } as const;

/** Hook grip, right hand. Anchor: top of the bar (plus 1 mm). The hand point that meets it is the palm
 *  side of the finger bases (hand-local y 0.075 = proximal phalanges; the palm centre is at 0.034), so the
 *  palm rests above and behind the bar rather than on it. Back of the hand up and a little toward the
 *  guest; fingers cross the bar pointing away from the guest; the settle closes each digit around the
 *  bar until it touches. */
const HOOK: HandPose = { curl: [0.22, 0.22, 0.24, 0.27], spread: -0.06, thumbOpp: 0.3, thumbCurl: 0.3, thumbOpen: 0.2, cup: 0.25 };
/** Hook-ready open hand: fingers softly curved and close together. The flat reach pose spread the little
 *  finger into the curved side of the handle as the hand came down (6.7 mm). */
const HOOK_OPEN: HandPose = { curl: [0.1, 0.1, 0.12, 0.14], spread: 0.05, thumbOpp: 0.1, thumbCurl: 0.15, thumbOpen: 0.45, cup: 0.15 };
export const LANTERN_GRIP: GripSpec = {
  point: V(0, BAR_TOP + 0.001, 0),
  fingers: V(-0.12, -0.25, -1).normalize(),
  back: V(0.1, 1, 0.3).normalize(),
  handPoint: [-0.007, 0.075, -0.009],
  pose: HOOK,
  openPose: HOOK_OPEN,
  releasePose: POSES.release,
  approach: { open: 0.028, pull: 0, lift: 0.004 },
  settle: 'close',
  // elbow well out to the side while the hand is up at the handle (with the shared pole the elbow and
  // the lower upper arm entered the frame at contact, hold and release)
  pole: V(3, -1, 0.6),
};

const upright = (yaw = 0): THREE.Quaternion => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw);

export function lanternStaging(): PropStaging {
  const rest: Pose = { pos: LANTERN_SPOTS.rest.clone(), q: upright(0.15) };
  const place: Pose = { pos: LANTERN_SPOTS.place.clone(), q: upright(-0.12) };
  // the guest straightens up to carry it (the camera rises with the lift): held clear of the table in
  // front of them, a little right of centre since it hangs from the right hand. Leaning over the table,
  // the shoulder is only ~20 cm above the top, too low to lift a 21 cm-tall handle clear of it.
  const hold: Pose = { pos: V(0.06, 0.97, -0.7), q: upright(0.05) };
  const carryEnd: Pose = { pos: place.pos.clone().add(V(0, 0.06, 0)), q: place.q.clone() };
  return {
    rest, hold, carryEnd, place, arc: 0.03,
    camera: {
      // a little higher than the box's lean (the lantern is taller); proposals for the owner's route
      lean: { pos: [0.0, 1.3, -0.46], look: [0.02, 0.84, -0.8] },
      present: { pos: [0.03, 1.48, -0.4], look: [0.06, 1.15, -0.72] },
      carry: { pos: [0.08, 1.46, -0.42], look: [0.16, 0.92, -0.74] },
      placeLean: { pos: [0.09, 1.3, -0.46], look: [0.16, 0.84, -0.8] },
      final: { pos: [0.03, 1.4, -0.18], look: [0.08, 0.84, -0.8] },
    },
    durations: { carry: 1.3, place: 1.2 },
  };
}

export class Lantern implements HeldProp {
  readonly id = 'lantern' as const;
  readonly label = 'Lantern';
  readonly grips = { '1': LANTERN_GRIP };
  readonly staging = lanternStaging();
  readonly hasCard = false;
  readonly root = new THREE.Group();
  private readonly flame: THREE.Mesh;
  private readonly inv = new THREE.Matrix4();
  private readonly tmp = new THREE.Vector3();

  constructor(kit: Kit) {
    const L = LANTERN, h = L.handle;
    this.root.name = 'lantern';
    const metal = kit.mat({ slot: 'accent', pattern: 'paint', tint: 0.72, roughness: 0.42, metalness: 0.75, close: 2 });
    const wax = kit.mat({ slot: 'card', pattern: 'paper', roughness: 0.6, close: 2 });
    const glass = kit.reg.material(new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false }));
    kit.mesh(kit.box(L.w, L.base, L.w, 0.003), metal, 0, L.base / 2, 0, this.root, 'lanternBase');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.mesh(kit.box(L.post, L.postH, L.post, 0.002), metal, sx * (L.w / 2 - L.post / 2), L.base + L.postH / 2, sz * (L.w / 2 - L.post / 2), this.root, 'lanternPost');
    kit.mesh(kit.box(L.w + 0.006, L.cap, L.w + 0.006, 0.003), metal, 0, L.base + L.postH + L.cap / 2, 0, this.root, 'lanternCap');
    const roof = kit.mesh(kit.cyl(0.004, (L.w / 2) * 1.2, L.roof, 0.15), metal, 0, BODY_TOP + L.roof / 2, 0, this.root, 'lanternRoof');
    roof.rotation.y = Math.PI / 4;
    for (const sx of [-1, 1]) kit.mesh(kit.box(0.006, h.cy - BODY_TOP + 0.004, 0.008, 0.001), metal, sx * h.R, (BODY_TOP + h.cy) / 2, 0, this.root, 'lanternLug');
    const handle = kit.mesh(kit.reg.geometry(new THREE.TorusGeometry(h.R, h.tube, 8, 28, Math.PI)), metal, 0, h.cy, 0, this.root, 'lanternHandle');
    handle.name = 'lanternHandle';
    // glass panes (no shadows: they would block the candle's look without adding grounding)
    const paneH = L.postH - 0.004, paneW = L.w - L.post * 2;
    for (const [x, z, ry] of [[0, L.w / 2 - L.post / 2, 0], [0, -(L.w / 2 - L.post / 2), 0], [L.w / 2 - L.post / 2, 0, Math.PI / 2], [-(L.w / 2 - L.post / 2), 0, Math.PI / 2]] as const) {
      const pane = new THREE.Mesh(kit.plane(paneW, paneH), glass);
      pane.position.set(x, L.base + L.postH / 2, z);
      pane.rotation.y = ry;
      pane.renderOrder = 2;
      pane.name = 'lanternGlass';
      this.root.add(pane);
    }
    // short candle so the flame sits in the part of the glass the raised camera sees (a 5 cm candle put it behind the cap)
    kit.mesh(kit.cyl(0.014, 0.014, 0.03, 0.6), wax, 0, L.base + 0.015, 0, this.root, 'candle');
    // flame colour is fixed (not a palette slot): a warm unlit glow in every treatment and palette
    const flameM = kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xffb04a, toneMapped: false }));
    this.flame = new THREE.Mesh(kit.sphere(0.009, 0.5), flameM);
    this.flame.position.set(0, L.base + 0.03 + 0.013, 0);
    this.flame.name = 'flame';
    this.flame.castShadow = false;
    this.root.add(this.flame);
    this.root.traverse((o) => { o.layers.disable(SHADOW_LAYERS.static); o.layers.enable(SHADOW_LAYERS.table); });
    this.animate('intro', 0, 0);
  }

  /** Flame: a small ember until the held beat, then it grows and flickers gently (smooth, no steps). */
  animate(phase: Phase, k: number, idle: number): void {
    let lit = 0;
    if (phase === 'reveal') lit = easeInOut(k / 0.7);
    else if (phase === 'awaitPlace' || phase === 'carry' || phase === 'place' || phase === 'release' || phase === 'withdraw' || phase === 'done') lit = 1;
    const flicker = 1 + 0.06 * Math.sin(idle * 9.1) * Math.sin(idle * 3.7 + 1) * lit;
    const s = (0.45 + 0.55 * lit) * flicker;
    this.flame.scale.set(0.75 * s, 1.7 * s, 0.75 * s);
  }

  /** Contact geometry (world): body block, roof block and the handle arc (a half-torus). */
  readonly field: ContactField = (p, r) => {
    this.inv.copy(this.root.matrixWorld).invert();
    const l = this.tmp.copy(p).applyMatrix4(this.inv);
    const L = LANTERN, h = L.handle;
    const box = (hx: number, y0: number, y1: number, hz: number): number => {
      const cy = (y0 + y1) / 2, hy = (y1 - y0) / 2;
      const qx = Math.abs(l.x) - hx, qy = Math.abs(l.y - cy) - hy, qz = Math.abs(l.z) - hz;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0);
    };
    const body = box(L.w / 2 + 0.003, 0, BODY_TOP, L.w / 2 + 0.003);
    const roof = box(0.04, BODY_TOP, BODY_TOP + L.roof, 0.04);
    let arc: number;
    const dx = l.x, dy = l.y - h.cy;
    if (dy >= 0) arc = Math.hypot(Math.hypot(dx, dy) - h.R, l.z) - h.tube;
    else arc = Math.min(Math.hypot(dx - h.R, dy, l.z), Math.hypot(dx + h.R, dy, l.z)) - h.tube;
    return r - Math.min(body, roof, arc);
  };
}
