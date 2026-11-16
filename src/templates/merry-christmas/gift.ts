// Merry Christmas template: the selected gift (references "Six-Panel Closed Gift Box Hand Guide" and
// "Cranberry gift box with sealed letter"): a cranberry box with a gold star print, a gold satin ribbon
// crossing the lid with a large bow, a separate lid. Closed while it is approached and lifted (clarifications
// Q77/Q78); the envelope is hidden inside until the lid opens. States are set by the journey:
//   setTwinkle(0..1)  the brief twinkle after the fire is tended (sparkles round the box)
//   setRibbon(0..1)   the flexible ribbon comes off (ribbon.ts: loops collapse, bands slide off, it falls)
//   setLid(0..1)      closed -> lifted clear and away to the guest's right
// Origin: bottom centre; front +z. Called by set.ts and the journey.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import { kitMaterials } from '../../christmas/materials';
import { Ribbon } from './ribbon';
import { GIFT } from './plan';

const V = (x = 0, y = 0, z = 0): THREE.Vector3 => new THREE.Vector3(x, y, z);

export class SelectedGift {
  readonly root = new THREE.Group();
  readonly lid = new THREE.Group();
  /** The flexible satin ribbon (gift-local strips). */
  readonly ribbonStrips: Ribbon;
  /** Holds the envelope inside the box (the reveal adds it here). */
  readonly inside = new THREE.Group();
  private readonly sparkle: THREE.Points;
  private readonly sparkleMat: THREE.PointsMaterial;
  readonly w = GIFT.w; readonly h = GIFT.h; readonly d = GIFT.d; readonly lidH = GIFT.lidH;
  ribbon = 0; lidOpen = 0;

  constructor(kit: Kit) {
    const m = kitMaterials(kit);
    this.root.name = 'selectedGift';
    const paper = m.wrap('giftB', 'card', 'metal', 'stars', [1.5, 1.2], { foilRough: 0.3 });
    const bodyH = this.h - this.lidH * 0.6;
    // body: four walls and a base (open top, so the envelope inside is visible once the lid is off)
    const wt = 0.006;
    const wall = (w: number, h: number, d: number, x: number, z: number, name: string): THREE.Mesh => kit.mesh(kit.box(w, h, d, 0.002), paper, x, h / 2, z, this.root, name);
    wall(this.w, bodyH, wt, 0, this.d / 2 - wt / 2, 'giftWallFront');
    wall(this.w, bodyH, wt, 0, -this.d / 2 + wt / 2, 'giftWallBack');
    wall(wt, bodyH, this.d - 2 * wt, this.w / 2 - wt / 2, 0, 'giftWallR');
    wall(wt, bodyH, this.d - 2 * wt, -this.w / 2 + wt / 2, 0, 'giftWallL');
    kit.mesh(kit.box(this.w - 2 * wt, wt, this.d - 2 * wt, 0), kit.mat({ slot: 'card', pattern: 'paper', tint: 0.9, roughness: 0.8 }), 0, wt / 2, 0, this.root, 'giftFloor');
    // inner lining (cream card), slightly inside the walls
    const lining = kit.mat({ slot: 'card', pattern: 'paper', tint: 0.62, roughness: 0.8, side: THREE.BackSide });
    const liner = kit.mesh(kit.box(this.w - 2 * wt - 0.002, bodyH - 0.004, this.d - 2 * wt - 0.002, 0), lining, 0, bodyH / 2 + 0.002, 0, this.root, 'giftLining');
    liner.castShadow = false;
    // lid with a 4 mm overhang
    this.lid.name = 'giftLid';
    this.lid.position.set(0, bodyH - this.lidH * 0.4, 0);
    this.root.add(this.lid);
    kit.mesh(kit.box(this.w + 0.008, this.lidH, this.d + 0.008, 0.003), paper, 0, this.lidH / 2, 0, this.lid, 'lidBody');
    // the flexible gold satin ribbon round the closed box (double-sided strips, one draw call)
    const satin = kit.reg.material(new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide }));
    kit.reg.bind(satin, 'metal', 1);
    this.ribbonStrips = new Ribbon(kit, { w: this.w, d: this.d, top: this.h, lidH: this.lidH }, satin);
    this.root.add(this.ribbonStrips.mesh);
    this.inside.name = 'giftInside';
    this.inside.position.set(0, wt + 0.003, 0);
    this.root.add(this.inside);
    // twinkle: a few small gold sparkles round the box, shown only during the twinkle beat
    const N = 14, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; pos.set([Math.cos(a) * 0.17, 0.05 + ((i * 7) % 5) * 0.045, Math.sin(a) * 0.15], i * 3); }
    const g = kit.reg.geometry(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sparkleMat = kit.reg.material(new THREE.PointsMaterial({ color: 0xffe08a, size: 0.004, sizeAttenuation: true, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    this.sparkle = new THREE.Points(g, this.sparkleMat); this.sparkle.name = 'giftTwinkle'; this.sparkle.visible = false;
    this.root.add(this.sparkle);
  }

  /** Top of the lid (local y). */
  get top(): number { return this.lid.position.y + this.lidH; }

  setTwinkle(k: number, time: number): void {
    this.sparkle.visible = k > 0.001;
    this.sparkleMat.opacity = Math.min(1, k);
    this.sparkle.rotation.y = time * 0.8;
    this.sparkleMat.size = 0.0025 + 0.0025 * (0.5 + 0.5 * Math.sin(time * 9));
  }

  /** Ribbon removal progress u (0..1) with the pinching hand at `hand` (gift local); `fall` seconds since
   *  release once u passes the hang phase. */
  setRibbon(u: number, hand?: THREE.Vector3, fall = 0): void {
    this.ribbon = u;
    this.ribbonStrips.update(Math.min(1, Math.max(0, u)), hand ?? this.ribbonStrips.tailEnd, fall);
  }

  setLid(u: number): void {
    this.lidOpen = u;
    const k = Math.min(1, Math.max(0, u));
    const bodyH = this.h - this.lidH * 0.6;
    // lifted straight up, then tipped back and drawn aside to the right (stays in view); beyond 1 the hand
    // lowers it out of the frame to the right (u 1..2)
    const up = THREE.MathUtils.smoothstep(k, 0, 0.5), away = THREE.MathUtils.smoothstep(k, 0.3, 1);
    const out = Math.min(1, Math.max(0, u - 1));
    this.lid.position.set(away * 0.08 + out * 0.2, bodyH - this.lidH * 0.4 + up * 0.045 - out * 0.35, -away * 0.05 + out * 0.05);
    this.lid.rotation.set(-away * 0.6, 0, -away * 0.2);
    this.inside.visible = k > 0.02;
  }

  /** Grip anchors for the two-handed pickup (local): opposite sides near the base, then palms under it. */
  static readonly SIDE_GRIP = V(GIFT.w / 2 + 0.008, 0.05, 0);
  static readonly UNDER_GRIP = V(GIFT.w * 0.28, -0.012, 0);
}
