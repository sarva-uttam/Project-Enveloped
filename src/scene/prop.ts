// The neutral test prop (PLACEHOLDER): a lidded invitation box with a printed card inside. One object
// for the whole journey; ownership moves between the table and the hands' carrier with its world
// transform preserved (Object3D.attach).
import * as THREE from 'three';
import { PROP, GRIP } from './plan';
import type { Kit } from './kit';
import { CardFace } from '../render/card';
import type { InvitationText } from '../config/template';
import type { ContactField } from '../hands/rig';
import { SHADOW_LAYERS } from '../treatments/types';

export class InvitationBox {
  readonly root = new THREE.Group();
  readonly lid = new THREE.Group();
  readonly card = new THREE.Group();
  readonly face: CardFace;
  private readonly inv = new THREE.Matrix4();
  private readonly tmp = new THREE.Vector3();

  constructor(kit: Kit, text: InvitationText) {
    const { w, h, d, wall } = PROP;
    this.root.name = 'invitationBox';
    // card-stock box (matte, faint paper tooth) and a satin ribbon (soft sheen, fine weave, not glossy)
    const baseM = kit.mat({ slot: 'propBase', pattern: 'paper', roughness: 0.82, bump: 0.8, close: 2 });
    const innerM = kit.mat({ slot: 'propBase', pattern: 'paper', tint: 0.62, roughness: 0.92, bump: 0.8, close: 2 });
    const lidM = kit.mat({ slot: 'propLid', pattern: 'paper', roughness: 0.8, bump: 0.8, close: 2 });
    const ribbonM = kit.mat({ slot: 'propRibbon', pattern: 'fabric', repeat: [0.5, 4], roughness: 0.5, bump: 0.5, close: 2 });
    const bowM = kit.mat({ slot: 'propRibbon', pattern: 'fabric', repeat: [1, 1], roughness: 0.68, bump: 0.5, close: 2 });
    const r = Math.min(kit.t.geometry.round, 0.004);
    kit.mesh(kit.box(w, wall, d, r), innerM, 0, wall / 2, 0, this.root, 'boxBottom');
    for (const s of [-1, 1]) {
      kit.mesh(kit.box(w, h, wall, r), baseM, 0, h / 2, s * (d / 2 - wall / 2), this.root, 'boxWall');
      kit.mesh(kit.box(wall, h, d - wall * 2, r), baseM, s * (w / 2 - wall / 2), h / 2, 0, this.root, 'boxWall');
    }
    // lid hinged along the back top edge
    const L = PROP.lid;
    this.lid.position.set(0, h - 0.004, -d / 2 - (L.d - d) / 2);
    this.root.add(this.lid);
    kit.mesh(kit.box(L.w, L.h, L.d, Math.min(kit.t.geometry.round, 0.006)), lidM, 0, L.h / 2, L.d / 2, this.lid, 'lid');
    kit.mesh(kit.box(0.022, L.h + 0.002, L.d + 0.002, 0), ribbonM, 0, L.h / 2, L.d / 2, this.lid, 'ribbon');
    kit.mesh(kit.box(L.w + 0.002, L.h + 0.002, 0.022, 0), ribbonM, 0, L.h / 2, L.d / 2, this.lid, 'ribbon');
    for (const s of [-1, 1]) {
      const bow = kit.mesh(kit.sphere(0.022, 0.5), bowM, s * 0.02, L.h + 0.006, L.d / 2, this.lid, 'bow');
      bow.scale.set(1, 0.45, 0.7);
      bow.rotation.y = s * 0.5;
    }
    // card: pivot at the front of the interior, card extends toward the back; stands up toward the guest
    this.card.position.set(0, wall + 0.003, d / 2 - wall - 0.004);
    this.root.add(this.card);
    this.face = new CardFace(kit.t.card.w, kit.t.card.h, kit.t.card.pixel, text);
    kit.reg.texture(this.face.texture);
    const cardM = kit.reg.material(kit.t.cardMaterial(this.face.texture));
    const plane = kit.mesh(kit.plane(PROP.card.w, PROP.card.h), cardM, 0, 0, -PROP.card.h / 2, this.card, 'card');
    plane.rotation.x = -Math.PI / 2;
    kit.reg.onPalette((p) => this.face.draw(p));
    // the box moves: it casts into the lamp's per-frame shadow, not the static window shadow
    this.root.traverse((o) => { o.layers.disable(SHADOW_LAYERS.static); o.layers.enable(SHADOW_LAYERS.table); });
    this.setOpen(0, 0);
  }

  /** lid: 0 closed .. 1 open; card: 0 inside .. 1 raised. */
  setOpen(lid: number, card: number): void {
    this.lid.rotation.x = -PROP.reveal.lid * lid;
    this.card.position.y = PROP.wall + 0.003 + PROP.reveal.cardLift * card;
    this.card.rotation.x = PROP.reveal.cardTilt * card;
  }

  /** Box-local -> world for a grip anchor on one side (+1 right, -1 left). */
  anchor(side: 1 | -1): { point: THREE.Vector3; back: THREE.Vector3; fingers: THREE.Vector3 } {
    this.root.updateWorldMatrix(true, false);
    const q = this.root.getWorldQuaternion(new THREE.Quaternion());
    const point = new THREE.Vector3(side * PROP.w / 2, GRIP.y, GRIP.towardGuest).applyMatrix4(this.root.matrixWorld);
    const back = new THREE.Vector3(side, 0, 0).applyQuaternion(q);
    const fingers = new THREE.Vector3(0, -0.15, -1).normalize().applyQuaternion(q);
    return { point, back, fingers };
  }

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
