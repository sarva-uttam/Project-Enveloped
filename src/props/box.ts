// Test prop 1 (PLACEHOLDER): a lidded invitation box with a printed card inside, held between both palms.
// One object for the whole journey; ownership moves between the table and the hands' carrier with its
// world transform preserved (Object3D.attach). Grip, contact geometry and staging are box-specific.
import * as THREE from 'three';
import { PROP, GRIP } from '../scene/plan';
import type { Kit } from '../scene/kit';
import { CardFace } from '../render/card';
import type { InvitationText } from '../config/template';
import { ARM, POSES, type ContactField } from '../hands/rig';
import { SHADOW_LAYERS } from '../treatments/types';
import { TABLE_POSES, easeInOut } from '../scene/route';
import type { Phase } from '../scene/journey';
import type { CamKey, GripSpec, HeldProp, Pose, PropStaging } from './types';
import type { HandPose } from '../hands/rig';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Reveal presentation, relative to the fixed present camera: the box sits on the view axis at DIST, a
 *  little below centre, with its open top turned to face the camera (TILT about x; the camera looks down
 *  ~50 degrees). Facing the camera keeps the card readable face-on and lets the lid stand nearly edge-on.
 *  Stage 1 held the box closer (0.34 m) and tilted only 0.5 rad. */
export const PRESENT = { dist: 0.35, below: 0.012, tilt: 0.8 } as const;
export function presentPose(present: { pos: readonly number[]; look: readonly number[] } = TABLE_POSES.present): Pose {
  const eye = V(present.pos[0], present.pos[1], present.pos[2]);
  const dir = V(present.look[0], present.look[1], present.look[2]).sub(eye).normalize();
  const up = V(0, 1, 0).sub(dir.clone().multiplyScalar(dir.y)).normalize(); // camera up
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(PRESENT.tilt, 0, 0));
  // the box origin is its bottom centre: shift so the middle of the box (not its base) is on the axis
  const mid = V(0, PROP.h / 2, 0).applyQuaternion(q);
  return { pos: eye.addScaledVector(dir, PRESENT.dist).addScaledVector(up, -PRESENT.below).sub(mid), q };
}

export function tablePose(): Pose {
  return { pos: V(PROP.rest.x, PROP.rest.y, PROP.rest.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, PROP.rest.yaw, 0)) };
}

/** Lid and card progress. Both use the same smooth ease (zero speed at both ends). */
export function lidCardFor(phase: Phase, k: number): { lid: number; card: number } {
  switch (phase) {
    case 'reveal': return { lid: easeInOut(k / 0.6), card: easeInOut((k - 0.4) / 0.6) };
    case 'awaitPlace': return { lid: 1, card: 1 };
    case 'carry': return { lid: 1 - easeInOut((k - 0.35) / 0.65), card: 1 - easeInOut(k / 0.55) };
    default: return { lid: 0, card: 0 };
  }
}

const cam = (k: { pos: readonly number[]; look: readonly number[] }) => ({ pos: k.pos as unknown as readonly [number, number, number], look: k.look as unknown as readonly [number, number, number] });

/** Both palms flat on the side walls, a little toward the guest, fingers along the walls toward the back.
 *  The palm centre meets the anchor; fingers settle against the flat wall (largest clear curl). */
export const BOX_GRIP: GripSpec = {
  point: V(PROP.w / 2, GRIP.y, GRIP.towardGuest),
  fingers: V(0, -0.15, -1).normalize(),
  back: V(1, 0, 0),
  handPoint: ARM.palmContact as unknown as readonly [number, number, number],
  pose: POSES.hold,
  openPose: POSES.receive,
  releasePose: POSES.release,
  approach: { open: 0.05, pull: 0.025, lift: 0.011 },
  settle: 'bisect',
};

/** Palm-supported carry (Christmas invitation reveal, REVIEW PROPOSAL; see src/props/palm-hold.ts). Box-local
 *  anchors for the RIGHT hand (the left mirrors x).
 *  Pickup: the palm against the lower side wall, tilted 20 degrees upward (palm facing in and slightly up),
 *  fingers along the wall toward the back: the settle solve pushes the hand out until the lower palm rests
 *  on the wall's bottom edge, the cupped start of sliding under it. */
const PICKUP_POSE: HandPose = { curl: [0.14, 0.16, 0.19, 0.23], spread: -0.06, thumbOpp: 0.2, thumbCurl: 0.15, thumbOpen: 0.35, cup: 0.55 };
/** Support: palm up under the base near the side edge, fingers forward and a little inward so the finger
 *  roots sit at the back edge and the fingers curl gently up around it; the thumb lies along the side wall.
 *  The settle solve finds the largest clear curl (fingers resting against the back face). */
const SUPPORT_POSE: HandPose = { curl: [0.42, 0.46, 0.5, 0.55], spread: -0.04, thumbOpp: 0.05, thumbCurl: 0.3, thumbOpen: 0.25, cup: 0.5 };
export const BOX_PALM_PICKUP: GripSpec = {
  point: V(PROP.w / 2, 0.037, 0.012),
  fingers: V(0, -0.12, -1).normalize(),
  back: V(1, -0.22, 0).normalize(),
  handPoint: ARM.palmContact as unknown as readonly [number, number, number],
  pose: PICKUP_POSE,
  openPose: POSES.receive,
  releasePose: POSES.release,
  approach: { open: 0.045, pull: 0.02, lift: 0.014 },
  settle: 'bisect',
};
export const BOX_PALM_SUPPORT: GripSpec = {
  point: V(0.047, 0, -0.02),
  fingers: V(-0.28, 0, -1).normalize(),
  back: V(0, -1, 0),
  handPoint: ARM.palmContact as unknown as readonly [number, number, number],
  pose: SUPPORT_POSE,
  openPose: POSES.receive,
  releasePose: POSES.release,
  approach: { open: 0.03, pull: 0.02, lift: 0 },
  settle: 'bisect',
  // elbows out and down below the box (body frame, right side): wide enough that the upper arms stay out of
  // the portrait at the held beat (measured: 0% of the upper-arm mesh in frame; (1, -1.6, 0.25) showed 1.5%)
  pole: V(1.4, -1.4, 0.3),
};

/** The box's staging. Default: the Stage 1 test room. A design may supply its own rest pose and camera
 *  stops (the Christmas console): the hold pose is derived from its present camera exactly as before, so
 *  the approved grip, lift and reveal presentation carry over unchanged. */
export function boxStaging(at?: { rest: Pose; camera: { lean: CamKey; present: CamKey; final: CamKey } }): PropStaging {
  if (!at) {
    const rest = tablePose(), hold = presentPose();
    return {
      rest, hold, carryEnd: hold, place: rest, arc: 0.035,
      camera: { lean: cam(TABLE_POSES.lean), present: cam(TABLE_POSES.present), carry: cam(TABLE_POSES.present), placeLean: cam(TABLE_POSES.lean), final: cam(TABLE_POSES.final) },
    };
  }
  const hold = presentPose(at.camera.present);
  const c = at.camera;
  return { rest: at.rest, hold, carryEnd: hold, place: at.rest, arc: 0.035, camera: { lean: c.lean, present: c.present, carry: c.present, placeLean: c.lean, final: c.final } };
}

export class InvitationBox implements HeldProp {
  readonly id = 'box' as const;
  readonly label = 'Invitation box';
  readonly grips: Partial<Record<'1' | '-1', GripSpec>>;
  readonly staging: PropStaging;
  /** Back of the card, seen during the reveal's turn (only when the staging has a reveal preset). */
  readonly cardBack: THREE.Mesh | null = null;
  private readonly back: CardBack | null = null;
  readonly hasCard = true;
  readonly root = new THREE.Group();
  readonly lid = new THREE.Group();
  readonly card = new THREE.Group();
  readonly face: CardFace;
  /** The printed card's plane (the Crisp Pixel ink pass draws the lettering on the same geometry). */
  readonly cardMesh: THREE.Mesh;
  private readonly inv = new THREE.Matrix4();
  private readonly tmp = new THREE.Vector3();

  constructor(kit: Kit, text: InvitationText, staging?: PropStaging) {
    this.staging = staging ?? boxStaging();
    const g = this.staging.palm?.pickup ?? BOX_GRIP;
    this.grips = { '1': g, '-1': g };
    const { w, h, d, wall } = PROP;
    this.root.name = 'invitationBox';
    // card-stock box (matte, faint paper tooth) and a satin ribbon (soft sheen, fine weave, not glossy)
    const baseM = kit.mat({ slot: 'propBase', pattern: 'paper', roughness: 0.82, bump: 0.8, close: 2 });
    const innerM = kit.mat({ slot: 'propBase', pattern: 'paper', tint: 0.62, roughness: 0.92, bump: 0.8, close: 2 });
    const lidM = kit.mat({ slot: 'propLid', pattern: 'paper', roughness: 0.8, bump: 0.8, close: 2 });
    const ribbonM = kit.mat({ slot: 'propRibbon', pattern: 'fabric', repeat: [0.5, 4], roughness: 0.5, bump: 0.5, close: 2 });
    const bowM = kit.mat({ slot: 'propRibbon', pattern: 'fabric', repeat: [1, 1], roughness: 0.68, bump: 0.5, close: 2 });
    const r = Math.min(kit.t.geometry.round, 0.004);
    // bottom inset 1 mm inside the walls' outer faces (Stage 2 pass 2: its sides were coplanar with the walls')
    kit.mesh(kit.box(w - 0.002, wall, d - 0.002, r), innerM, 0, wall / 2, 0, this.root, 'boxBottom');
    // walls start 1 mm above the base so their undersides never share the base's plane
    for (const s of [-1, 1]) {
      kit.mesh(kit.box(w, h - 0.001, wall, r), baseM, 0, h / 2 + 0.0005, s * (d / 2 - wall / 2), this.root, 'boxWall');
      kit.mesh(kit.box(wall, h - 0.001, d - wall * 2, r), baseM, s * (w / 2 - wall / 2), h / 2 + 0.0005, 0, this.root, 'boxWall');
    }
    // lid hinged along the back top edge
    const L = PROP.lid;
    this.lid.position.set(0, h - 0.004, -d / 2 - (L.d - d) / 2);
    this.root.add(this.lid);
    kit.mesh(kit.box(L.w, L.h, L.d, Math.min(kit.t.geometry.round, 0.006)), lidM, 0, L.h / 2, L.d / 2, this.lid, 'lid');
    kit.mesh(kit.box(0.022, L.h + 0.002, L.d + 0.002, 0), ribbonM, 0, L.h / 2, L.d / 2, this.lid, 'ribbon');
    kit.mesh(kit.box(L.w + 0.002, L.h + 0.004, 0.022, 0), ribbonM, 0, L.h / 2, L.d / 2, this.lid, 'ribbon'); // 1 mm proud of the crossing band (no shared top face)
    for (const s of [-1, 1]) {
      const bow = kit.mesh(kit.sphere(0.022, 0.5), bowM, s * 0.02, L.h + 0.006, L.d / 2, this.lid, 'bow');
      bow.scale.set(1, 0.45, 0.7);
      bow.rotation.y = s * 0.5;
    }
    // card: pivot at the front of the interior, card extends toward the back; stands up toward the guest
    this.card.position.set(0, wall + 0.003, d / 2 - wall - 0.004);
    this.root.add(this.card);
    this.face = new CardFace(kit.t.card.w, kit.t.card.h, kit.t.card.pixel, text, kit.t.card.layer ?? 'all', this.staging.reveal ? 'christmas' : 'classic');
    kit.reg.texture(this.face.texture);
    const cardM = kit.reg.material(kit.t.cardMaterial(this.face.texture));
    this.cardMesh = kit.mesh(kit.plane(PROP.card.w, PROP.card.h), cardM, 0, 0, -PROP.card.h / 2, this.card, 'card');
    this.cardMesh.rotation.x = -Math.PI / 2;
    // the back of the card: its own plane just behind the face (seen while the card turns in a reveal)
    if (this.staging.reveal) {
      const back = new CardBack();
      kit.reg.texture(back.texture);
      const backM = kit.reg.material(kit.t.cardMaterial(back.texture));
      (backM as THREE.MeshStandardMaterial).side = THREE.FrontSide;
      const mesh = kit.mesh(kit.plane(PROP.card.w, PROP.card.h), backM, 0, -0.0004, -PROP.card.h / 2, this.card, 'cardBack');
      mesh.rotation.x = Math.PI / 2;
      this.back = back; this.cardBack = mesh;
    }
    kit.reg.onPalette((p) => { this.face.draw(p); this.back?.draw(p); });
    // the box moves: it casts into the lamp's per-frame shadow, not the static window shadow
    this.root.traverse((o) => { o.layers.disable(SHADOW_LAYERS.static); o.layers.enable(SHADOW_LAYERS.table); });
    this.setOpen(0, 0);
  }

  animate(phase: Phase, k: number): void { const lc = lidCardFor(phase, k); this.setOpen(lc.lid, lc.card); }

  /** lid: 0 closed .. 1 open; card: 0 inside .. 1 raised. */
  setOpen(lid: number, card: number): void {
    this.lid.rotation.x = -PROP.reveal.lid * lid;
    this.card.position.y = PROP.wall + 0.003 + PROP.reveal.cardLift * card;
    this.card.rotation.x = PROP.reveal.cardTilt * card;
  }

  /** Card lifted `lift` m above its place in the box and tilted `tilt` rad toward the guest (reveal
   *  presets drive this directly instead of the shared lid/card progress). */
  poseCard(lift: number, tilt: number): void {
    this.card.position.set(0, PROP.wall + 0.003 + lift, PROP.d / 2 - PROP.wall - 0.004);
    this.card.rotation.set(tilt, 0, 0);
  }
  setLid(lid: number): void { this.lid.rotation.x = -PROP.reveal.lid * lid; }

  /** Penetration of a sphere into the closed box volume (> 0 inside), world space. */
  readonly field: ContactField = (p, r) => {
    this.inv.copy(this.root.matrixWorld).invert();
    const l = this.tmp.copy(p).applyMatrix4(this.inv);
    const hy = (PROP.h + PROP.lid.h - 0.004) / 2;
    const qx = Math.abs(l.x) - PROP.w / 2, qy = Math.abs(l.y - hy) - hy, qz = Math.abs(l.z) - PROP.d / 2;
    const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
    const inside = Math.min(Math.max(qx, qy, qz), 0);
    return r - (outside + inside);
  };
}

/** The card's back: warm paper with a cranberry field, a gold rule and a small diamond lattice. */
class CardBack {
  readonly canvas = document.createElement('canvas');
  readonly texture: THREE.CanvasTexture;
  constructor() {
    this.canvas.width = 256; this.canvas.height = 164;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
  }
  draw(p: { card: number; propBase: number; propRibbon: number; accent: number }): void {
    const g = this.canvas.getContext('2d')!, w = this.canvas.width, h = this.canvas.height;
    const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;
    g.fillStyle = hex(p.card); g.fillRect(0, 0, w, h);
    g.fillStyle = hex(p.propBase); g.fillRect(10, 10, w - 20, h - 20);
    g.strokeStyle = hex(p.propRibbon); g.lineWidth = 3; g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = hex(p.accent);
    for (let y = 30; y < h - 24; y += 18) for (let x = 30 + ((y / 18) % 2) * 9; x < w - 24; x += 18) { g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x + 3, y); g.lineTo(x, y + 3); g.lineTo(x - 3, y); g.fill(); }
    this.texture.needsUpdate = true;
  }
}
