// Merry Christmas template: one running scene (renderer, Crisp Pixel pipeline, palette registry, the set,
// lights and glow, snow). The journey (journey.ts) poses the camera, hands and objects on top of this.
// Crisp Pixel is the owner-approved treatment for this design (Q13).
import * as THREE from 'three';
import { paletteById } from '../../config/template';
import { Registry } from '../../render/registry';
import { Pipeline } from '../../render/pipeline';
import { Kit } from '../../scene/kit';
import { crispPixelTreatment } from '../../treatments/crisp';
import { CRISP_KIT_STYLE } from '../../christmas/style';
import { adaptTree, crispMaterialUniforms, type CrispMaterialUniforms } from '../../render/crisp';
import { dressScene } from '../../christmas/dress';
import type { Halos } from '../../christmas/glow';
import { buildMerrySet, type MerrySet } from './set';
import { TemplateLighting, Snowfall } from './lighting';

export const MERRY_PALETTE = 'christmas-luminous';

export class MerryScene {
  readonly pipeline: Pipeline;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(70, 1, 0.03, 60);
  readonly reg: Registry;
  readonly kit: Kit;
  readonly set: MerrySet;
  readonly lighting: TemplateLighting;
  readonly snow: Snowfall;
  readonly crispUniforms: CrispMaterialUniforms | null;
  halos: Halos | null = null;
  /** Shadow re-renders requested (moving hands/objects); diagnostics. */
  shadowUpdates = 0;
  private haloBright: Float32Array | null = null;
  private haloBase: Float32Array | null = null;

  constructor(readonly canvas: HTMLCanvasElement, paletteId = MERRY_PALETTE, targetWidth = 270) {
    const treatment = crispPixelTreatment({ targetWidth });
    this.pipeline = new Pipeline(canvas, treatment.renderer);
    this.reg = new Registry(paletteById(paletteId));
    this.kit = new Kit(treatment, this.reg, CRISP_KIT_STYLE);
    this.reg.onPalette((p) => { this.scene.background = new THREE.Color(p.sky); });
    this.set = buildMerrySet(this.kit);
    this.scene.add(this.set.root);
    this.lighting = new TemplateLighting(this.scene, this.reg, this.pipeline.renderer, this.set.porchLanterns);
    this.snow = new Snowfall(this.reg);
    this.scene.add(this.snow.points, this.camera);
    const d = dressScene(this.scene, this.reg, this.pipeline.renderer, this.lighting.kit, 'evening', 'halo', undefined, 'stepped');
    this.halos = d.halos;
    this.lighting.tune(this.pipeline.renderer, d.bulbMats);
    this.lighting.kit.key.shadow.radius = 0; // crisp shadow edges (see Experience)
    const crisp = this.pipeline.crisp;
    this.crispUniforms = crisp ? crispMaterialUniforms(crisp.settings) : null;
    this.adaptCrisp(this.scene);
    const bright = this.halos?.points.geometry.getAttribute('bright') as THREE.BufferAttribute | undefined;
    if (bright) { this.haloBright = bright.array as Float32Array; this.haloBase = Float32Array.from(this.haloBright); }
  }

  /** Crisp Pixel material adaptation (same rules as the approved Christmas journey). */
  adaptCrisp(root: THREE.Object3D): void {
    const u = this.crispUniforms, s = this.pipeline.crisp?.settings;
    if (!u || !s) return;
    adaptTree(root, u, (m) => {
      const slot = this.reg.slotOf(m), pattern = !!m.userData.pattern;
      if (slot === 'foliage') return { band: 1, hueKeep: s.foliageHueKeep, outline: 0, detail: s.detail * 0.7 };
      const large = slot === 'wall' || slot === 'panel' || slot === 'floor';
      return { band: large ? s.largeBand : 1, hueKeep: s.hueKeep, outline: 1, detail: pattern ? s.detail : 1 };
    });
  }

  /** Ambient life (Q42, Q104): fire, candles, balloons, snow, and a gentle twinkle of the light halos (each
   *  halo dims briefly at its own slow rhythm; the star and the fire stay steady). */
  tick(time: number): void {
    this.set.tick(time);
    this.snow.tick(time);
    this.lighting.update(this.set.fire.glow);
    if (this.haloBright && this.haloBase && this.halos) {
      const b = this.haloBright, base = this.haloBase;
      for (let i = 0; i < b.length; i++) {
        const ph = (i * 2.399) % (Math.PI * 2), rate = 0.35 + ((i * 7) % 11) * 0.03;
        const s = Math.sin(time * rate + ph);
        b[i] = base[i] * (s > 0.86 ? 0.45 : 1); // short dips, rarely at once
      }
      (this.halos.points.geometry.getAttribute('bright') as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    this.pipeline.resize(cssW, cssH, dpr);
    const aspect = cssW / cssH;
    this.camera.aspect = aspect;
    const minH = (44 * Math.PI) / 180; // at least ~44 degrees across on tall phones
    this.camera.fov = Math.min(80, Math.max(58, (2 * Math.atan(Math.tan(minH / 2) / aspect) * 180) / Math.PI));
    this.camera.updateProjectionMatrix();
  }

  /** Re-render the fire light's shadow this frame (call while hands or objects move). */
  invalidateShadow(): void { this.lighting.invalidate(); this.shadowUpdates++; }

  render(): void {
    this.halos?.update(this.camera, this.pipeline.view.renderH);
    this.pipeline.render(this.scene, this.camera);
  }

  dispose(): void {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) this.reg.geometry(m.geometry);
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => this.reg.material(x));
    });
    this.scene.environment = null;
    this.lighting.dispose();
    this.reg.dispose();
    this.scene.clear();
    this.pipeline.dispose();
  }
}
