// Christmas room experiment 01: one running scene. The shared Crisp Pixel pipeline (src/render/pipeline.ts,
// src/render/crisp.ts) at a configurable internal width, the room built by the experiment's builders, warm
// lighting (hanging lantern with the one shadow-casting spot, flickering fire, tree glow, fills, cool window
// light), the shared stepped light halos (src/christmas/glow.ts), and ambient motion (fire, candles, halo
// twinkle, swaying hangings, snow outside). No hands, interactions or invitation content.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { paletteById } from '../../config/template';
import { Registry } from '../../render/registry';
import { Pipeline } from '../../render/pipeline';
import { crispPixelTreatment } from '../../treatments/crisp';
import { adaptTree, crispMaterialUniforms } from '../../render/crisp';
import { Halos } from '../../christmas/glow';
import { Build, type Kind } from './core';
import { buildShell } from './shell';
import { buildFireplace } from './fireplace';
import { buildTreeCorner } from './tree';
import { buildSeating } from './seating';
import { buildCentre } from './table';
import { buildOverhead } from './overhead';
import { buildForeground } from './foreground';
import { CHIMNEY, HORSE, LANTERN, SOFA, TREE, WINDOW } from './layout';
import { CameraRig } from './camera';
import { mergeStatic, type MergeReport } from './merge';

/** Internal (art-pixel) widths offered on the review route: exact divisions of the 1080 px S24 Ultra buffer. */
export const ART_WIDTHS = [270, 360] as const;
export const DEFAULT_ART_WIDTH = 360;

export interface SceneStats { renderW: number; renderH: number; scale: number; calls: number; triangles: number; geometries: number; textures: number; programs: number; halos: number; instances: number }

export class RoomScene {
  readonly pipeline: Pipeline;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(80, 1, 0.05, 40);
  readonly reg = new Registry(paletteById('christmas-luminous'));
  readonly build: Build;
  readonly rig: CameraRig;
  readonly halos: Halos;
  readonly buildMs: number;
  private readonly flames: THREE.Mesh[] = [];
  private readonly fireFlames: THREE.Mesh[];
  private readonly swingers: THREE.Object3D[];
  private readonly snow: THREE.Points | null;
  private readonly fireLight: THREE.PointLight;
  private readonly haloBase: Float32Array;
  private instances = 0;
  /** Static batching result (merge.ts). */
  readonly merge: MergeReport;

  constructor(readonly canvas: HTMLCanvasElement, artWidth = DEFAULT_ART_WIDTH) {
    const t0 = performance.now();
    const treatment = crispPixelTreatment({ targetWidth: artWidth, saturation: 1.18, exposure: 1.0 });
    this.pipeline = new Pipeline(canvas, treatment.renderer);
    this.pipeline.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(0x140a08);
    this.build = new Build(this.reg);
    const b = this.build;

    const fire = buildFireplace(b);
    const over = buildOverhead(b);
    this.scene.add(buildShell(b), fire.root, buildTreeCorner(b), buildSeating(b), buildCentre(b), over.root, buildForeground(b));
    this.instances = b.flush(this.scene).instances;
    this.merge = mergeStatic(this.scene, this.reg);
    this.fireFlames = fire.flames;
    this.swingers = over.swingers;
    this.snow = this.scene.getObjectByName('snow') as THREE.Points | null;
    this.scene.traverse((o) => { if (o.name === 'flame' && (o as THREE.Mesh).isMesh && !this.fireFlames.includes(o as THREE.Mesh)) this.flames.push(o as THREE.Mesh); });
    for (const f of this.flames) f.userData.baseY = f.scale.y;
    for (const f of this.fireFlames) f.userData.baseY = f.scale.y;

    this.fireLight = this.light();
    this.camera.layers.enableAll();
    this.scene.add(this.camera);
    this.halos = new Halos(this.scene, this.reg, 'stepped');
    this.halos.intensity = 1.05;
    this.haloBase = Float32Array.from((this.halos.points.geometry.getAttribute('bright') as THREE.BufferAttribute).array as Float32Array);
    this.adaptCrisp();
    this.rig = new CameraRig(this.camera);
    this.buildMs = performance.now() - t0;
  }

  /** Warm evening light. One shadow map (the lantern's downward spot) keeps the cost down. */
  private light(): THREE.PointLight {
    const s = this.scene, pmrem = new THREE.PMREMGenerator(this.pipeline.renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.reg.texture(env); pmrem.dispose();
    s.environment = env; s.environmentIntensity = 0.22;
    s.add(new THREE.HemisphereLight(0xffd2a0, 0x3a1a0c, 0.38));
    const spot = new THREE.SpotLight(0xffc27a, 28, 0, 1.0, 0.7, 2);
    spot.position.set(LANTERN.x, LANTERN.y - 0.72, LANTERN.z); spot.target.position.set(LANTERN.x + 0.3, 0, LANTERN.z - 1.0);
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0008; spot.shadow.radius = 0; spot.shadow.camera.near = 0.2; spot.shadow.camera.far = 5;
    s.add(spot, spot.target);
    const point = (c: number, i: number, p: readonly number[], name: string): THREE.PointLight => { const l = new THREE.PointLight(c, i, 0, 2); l.position.set(p[0], p[1], p[2]); l.name = name; s.add(l); return l; };
    // no point light at the lantern itself: at a few centimetres it would burn its own glass and bowl white
    const fire = point(0xff7a2a, 9, [0, 0.55, CHIMNEY.front + 0.45], 'fireLight');
    point(0xffc070, 5, [TREE.x + 0.35, 1.3, TREE.z + 0.75], 'treeGlow');
    point(0xffc890, 4.5, [0.1, 2.4, 1.6], 'frontFill');
    point(0xffb070, 4, [SOFA.x - 0.6, 2.0, (SOFA.z0 + SOFA.z1) / 2], 'sofaFill');
    point(0xffb070, 3, [HORSE.x + 0.4, 2.1, HORSE.z + 0.3], 'leftFill');
    point(0x7088ff, 2.2, [-2.1, 1.7, (WINDOW.z0 + WINDOW.z1) / 2], 'windowCool');
    return fire;
  }

  /** Crisp Pixel material adaptation by material kind (pixel-art maps keep all their detail). */
  private adaptCrisp(): void {
    const crisp = this.pipeline.crisp;
    if (!crisp) return;
    const s = crisp.settings, u = crispMaterialUniforms(s);
    adaptTree(this.scene, u, (m) => {
      const kind = (m.userData.kind ?? 'solid') as Kind;
      if (kind === 'foliage') return { band: 1, hueKeep: s.foliageHueKeep, outline: 0, detail: 1 };
      if (kind === 'large') return { band: s.largeBand, hueKeep: s.hueKeep, outline: 1, detail: 1 };
      return { band: 1, hueKeep: s.hueKeep, outline: 1, detail: 1 };
    });
  }

  /** Ambient life at time t (seconds): fire and candle flicker, halo twinkle, swaying hangings, snow. */
  tick(t: number): void {
    for (const f of this.fireFlames) { const ph = f.userData.phase as number; f.scale.y = (f.userData.baseY as number) * (0.78 + 0.22 * Math.sin(t * 7.3 + ph) + 0.08 * Math.sin(t * 13.1 + ph * 2)); }
    for (let i = 0; i < this.flames.length; i++) { const f = this.flames[i]; f.scale.y = (f.userData.baseY as number) * (0.9 + 0.1 * Math.sin(t * 9 + i * 1.7)); }
    this.fireLight.intensity = 9 * (0.86 + 0.1 * Math.sin(t * 6.1) + 0.06 * Math.sin(t * 15.3));
    const bright = this.halos.points.geometry.getAttribute('bright') as THREE.BufferAttribute, arr = bright.array as Float32Array;
    for (let i = 0; i < arr.length; i++) { const s = Math.sin(t * (0.35 + ((i * 7) % 11) * 0.03) + ((i * 2.399) % 6.283)); arr[i] = this.haloBase[i] * (s > 0.88 ? 0.45 : 1); }
    bright.needsUpdate = true;
    for (const s of this.swingers) s.rotation.z = Math.sin(t * 0.7 + (s.userData.phase as number)) * 0.05;
    if (this.snow) {
      const p = this.snow.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { let y = p.getY(i) - 0.004 - (i % 5) * 0.0008; if (y < 0) y += 3.6; p.setY(i, y); }
      p.needsUpdate = true;
    }
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    this.pipeline.resize(cssW, cssH, dpr);
    this.rig.setAspect(cssW / cssH);
  }

  render(): void {
    this.halos.update(this.camera, this.pipeline.view.renderH);
    this.pipeline.render(this.scene, this.camera);
  }

  stats(): SceneStats {
    const v = this.pipeline.view, info = this.pipeline.renderer.info;
    return { renderW: v.renderW, renderH: v.renderH, scale: v.scale, calls: this.pipeline.last.calls, triangles: this.pipeline.last.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0, halos: this.halos.count, instances: this.instances };
  }

  dispose(): void {
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) this.reg.geometry(m.geometry); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => this.reg.material(x)); });
    this.reg.dispose();
    this.scene.clear();
    this.pipeline.dispose();
  }
}
