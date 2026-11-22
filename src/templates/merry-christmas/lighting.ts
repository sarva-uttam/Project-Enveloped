// Merry Christmas template lighting (Q20 replacement answer, Q101-Q103): warm, cosy, gently luminous
// Christmas night. The fireplace supplies the main amber light (a shadow-casting spot from the firebox into
// the room plus an unshadowed point that flickers with the fire), supported by the tree lights, lanterns,
// candles and the floor lamp; cool blue moonlight enters through the window; corners stay darker but
// readable; no harsh glare or bloom. The porch has its own lantern light. Reuses the kit's lighting rig
// (environment reflections, hemisphere, shadow-casting spot, moon) and repositions it for this plan; adds
// the template's own lights. Intensities are tuned on the Crisp Pixel treatment.
import * as THREE from 'three';
import type { Registry } from '../../render/registry';
import { KitLighting } from '../../christmas/lighting';
import { FIREPLACE, ROOM, WINDOW, FLOOR_LAMP, PORCH, BREAST_FRONT, CHANDELIER } from './plan';

export class TemplateLighting {
  readonly kit: KitLighting;
  /** Unshadowed fire light at the firebox mouth (flickers with Fire.glow). */
  readonly fire = new THREE.PointLight(0xff9a48, 3.2, 6.5, 1.6);
  readonly lamp = new THREE.PointLight(0xffc888, 0.7, 3.0, 2);
  readonly window = new THREE.PointLight(0x8aa8ff, 1.2, 4.2, 2);
  readonly porch: THREE.PointLight[] = [];
  readonly mantel = new THREE.PointLight(0xffc070, 0.6, 2.2, 2);
  /** The brass chandelier's warm light (visual refinement): lifts the ceiling boards, the upper walls and the
   *  hanging decoration from a plausible source instead of a global exposure change. Unshadowed. */
  readonly chandelier = new THREE.PointLight(0xffc27a, 1.5, 5.2, 1.8);
  private treeLights: THREE.PointLight[] = [];
  /** Base intensity of the shadow-casting fire spot (scaled by the flicker). */
  private spotBase = 9;

  constructor(readonly scene: THREE.Scene, reg: Registry, renderer: THREE.WebGLRenderer, porchLanterns: THREE.Vector3[]) {
    this.kit = new KitLighting(scene, reg, renderer);
    const k = this.kit;
    k.stage('vignette');
    // the kit's key spot becomes the fire's shadow-casting light: from inside the firebox out into the room
    k.key.position.set(FIREPLACE.x, 0.55, BREAST_FRONT - 0.15);
    k.key.target.position.set(0.2, 0.5, 1.2);
    k.key.angle = 1.25; k.key.penumbra = 0.9; k.key.distance = 9; k.key.decay = 1.4;
    k.key.color.set(0xff9d55);
    k.key.shadow.camera.near = 0.1;
    k.key.target.updateMatrixWorld();
    // moonlight from the window side (left wall); the hall light lights the porch instead
    k.moon.position.set(ROOM.x0 - 3, 3.4, WINDOW.z + 0.8);
    k.moon.target.position.set(0.3, 0.3, WINDOW.z);
    k.moon.target.updateMatrixWorld();
    k.fill.position.set(-1.2, 1.5, -1.1); // tree side fill
    k.hall.position.set(-1.18, 2.3, PORCH.z0 + 1.1);
    this.fire.position.set(FIREPLACE.x, 0.45, BREAST_FRONT + 0.1);
    this.lamp.position.set(FLOOR_LAMP.x, 1.42, FLOOR_LAMP.z);
    this.window.position.set(ROOM.x0 + 0.35, 1.45, WINDOW.z);
    this.mantel.position.set(0, FIREPLACE.mantel.y + 0.25, BREAST_FRONT + 0.25);
    this.chandelier.position.set(CHANDELIER.x, ROOM.h - CHANDELIER.drop + 0.05, CHANDELIER.z);
    for (const p of porchLanterns) { const l = new THREE.PointLight(0xffb868, 1.4, 2.6, 2); l.position.copy(p); l.position.z += 0.15; this.porch.push(l); }
    for (const l of [this.fire, this.lamp, this.window, this.mantel, this.chandelier, ...this.porch]) { l.name = 'templateLight'; scene.add(l); }
  }

  /** After dressScene (environment reflections, tree glow lights, halo): set this template's levels. */
  tune(renderer: THREE.WebGLRenderer, bulbMats: THREE.MeshStandardMaterial[]): void {
    const k = this.kit;
    this.treeLights = [];
    this.scene.traverse((o) => { if (o.name === 'treeGlow' && o.visible) this.treeLights.push(o as THREE.PointLight); });
    this.scene.environmentIntensity = 0.45;
    k.hemi.intensity = 0.32; k.hemi.color.set(0xffe8d0); k.hemi.groundColor.set(0x241618);
    k.key.intensity = this.spotBase;
    k.moon.intensity = 0.45; k.moon.color.set(0x8fa8e6);
    k.fill.intensity = 1.1;
    k.hall.intensity = 2.2;
    for (const l of this.treeLights) l.intensity = 1.9;
    renderer.toneMappingExposure = 1.05;
    for (const m of bulbMats) m.emissiveIntensity = 1.5;
    k.invalidate();
  }

  /** Per frame: the fire's flicker drives the fire lights (the static shadow map is not re-rendered for
   *  the flicker; only the intensity changes). */
  update(fireGlow: number): void {
    this.fire.intensity = 3.2 * fireGlow;
    this.kit.key.intensity = this.spotBase * (0.94 + 0.06 * fireGlow);
  }

  invalidate(): void { this.kit.invalidate(); }
  dispose(): void { this.kit.dispose(); }
}

/** Gentle snowfall (Q25, Q45): small flakes drifting down in the porch view and outside the window, with a
 *  light wind. One points draw call; positions recycled. */
export class Snowfall {
  readonly points: THREE.Points;
  private readonly seed: Float32Array;
  private readonly boxes: { x0: number; x1: number; z0: number; z1: number }[];
  constructor(reg: Registry, count = 420) {
    this.boxes = [
      { x0: PORCH.x0 - 2.5, x1: PORCH.x1 + 2.5, z0: PORCH.z1 - 0.2, z1: PORCH.z1 + 5 }, // in front of the porch
      { x0: PORCH.x0 - 2.8, x1: PORCH.x0 - 0.05, z0: PORCH.z0, z1: PORCH.z1 }, // porch sides
      { x0: PORCH.x1 + 0.05, x1: PORCH.x1 + 2.8, z0: PORCH.z0, z1: PORCH.z1 },
      { x0: ROOM.x0 - 3.6, x1: ROOM.x0 - 0.9, z0: WINDOW.z - 1.6, z1: WINDOW.z + 1.6 }, // outside the window
    ];
    const pos = new Float32Array(count * 3);
    this.seed = new Float32Array(count * 4);
    let s = 1234567;
    const r = (): number => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
    for (let i = 0; i < count; i++) { this.seed[i * 4] = r(); this.seed[i * 4 + 1] = r(); this.seed[i * 4 + 2] = r(); this.seed[i * 4 + 3] = Math.floor(r() * this.boxes.length); }
    const g = reg.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.points = new THREE.Points(g, reg.material(new THREE.PointsMaterial({ color: 0xeef3ff, size: 0.016, sizeAttenuation: true })));
    this.points.name = 'snowfall'; this.points.frustumCulled = false;
    this.tick(0);
  }
  tick(t: number): void {
    const p = this.points.geometry.attributes.position as THREE.BufferAttribute;
    const n = p.count, H = 3.2;
    for (let i = 0; i < n; i++) {
      const a = this.seed[i * 4], b = this.seed[i * 4 + 1], c = this.seed[i * 4 + 2], box = this.boxes[this.seed[i * 4 + 3]];
      const fall = 0.28 + c * 0.22;
      const y = H - (((t * fall + a * H) % H) + H) % H;
      const wind = Math.sin(t * 0.4 + a * 6) * 0.18 + t * 0.03;
      const x = box.x0 + (((b * (box.x1 - box.x0) + wind) % (box.x1 - box.x0)) + (box.x1 - box.x0)) % (box.x1 - box.x0);
      p.setXYZ(i, x, y, box.z0 + c * (box.z1 - box.z0) + Math.sin(t * 0.7 + b * 9) * 0.05);
    }
    p.needsUpdate = true;
  }
}
