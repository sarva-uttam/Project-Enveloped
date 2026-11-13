// Kit lighting: one fixed set of lights whose intensities and colours change per preset (switching never
// adds or removes lights, so no shader recompilation). One warm ceiling spot casts the only shadow; the
// scene is static, so its shadow map is rendered once and again only when something moves (door state,
// view rebuild). Small bulbs are emissive and share one warm fill light rather than a light each.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Registry } from '../render/registry';

export type LightPreset = 'evening' | 'neutral' | 'night';
export const LIGHT_PRESETS: readonly LightPreset[] = ['evening', 'neutral', 'night'];

interface PresetValues { env: number; hemi: number; hemiSky: number; key: number; keyColor: number; window: number; windowColor: number; fill: number; exposure: number; bulbs: number }
const PRESET: Record<LightPreset, PresetValues> = {
  // warm interior evening: amber key and fill, dim cool window light
  evening: { env: 0.34, hemi: 0.34, hemiSky: 0xffeedb, key: 9, keyColor: 0xffdfbf, window: 0.35, windowColor: 0xa9bde0, fill: 0.7, exposure: 1.0, bulbs: 2.4 },
  // neutral daylight for judging materials and colour: white key, bright window, warm accents minimal
  neutral: { env: 0.6, hemi: 0.55, hemiSky: 0xffffff, key: 8, keyColor: 0xffffff, window: 1.6, windowColor: 0xffffff, fill: 0.08, exposure: 1.0, bulbs: 1.2 },
  // late night: the bulbs and candle carry the scene
  night: { env: 0.1, hemi: 0.1, hemiSky: 0xc8d4ff, key: 3, keyColor: 0xffc98a, window: 0.12, windowColor: 0x8098c8, fill: 1.1, exposure: 1.15, bulbs: 3.0 },
};

export class KitLighting {
  readonly hemi = new THREE.HemisphereLight(0xffffff, 0x2a2024, 0.4);
  readonly key = new THREE.SpotLight(0xffffff, 10, 9, 0.9, 0.85, 2); // wide, soft-edged: no hot spot on the wall
  readonly windowLight = new THREE.DirectionalLight(0xffffff, 0.5);
  readonly fill = new THREE.PointLight(0xffffff, 0.6, 4, 2);
  private env: THREE.Texture;
  private envTarget: THREE.WebGLRenderTarget;
  preset: LightPreset = 'evening';

  constructor(readonly scene: THREE.Scene, reg: Registry, renderer: THREE.WebGLRenderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    this.envTarget = pmrem.fromScene(room, 0.04);
    this.env = this.envTarget.texture;
    room.dispose(); // its own geometry and materials (they leaked one of each per rebuild)
    pmrem.dispose();
    scene.environment = this.env;
    this.key.position.set(0.6, 2.5, 0.6);
    this.key.target.position.set(0.1, 0.6, -0.9);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.01;
    this.key.shadow.autoUpdate = false; // static scene: update on demand (invalidate)
    this.key.shadow.needsUpdate = true;
    this.windowLight.position.set(2.5, 2.2, -4);
    this.windowLight.target.position.set(0.5, 0.5, -0.5);
    reg.bind(this.fill, 'bulb');
    this.fill.position.set(0.1, 1.5, -0.35); // well off the wall: warm fill, not a glow patch behind the shelf
    for (const l of [this.hemi, this.key, this.key.target, this.windowLight, this.windowLight.target, this.fill]) { l.name ||= 'kitLight'; scene.add(l); }
  }

  /** Apply a preset in place. `bulbMaterials`: emissive bulb materials whose intensity follows it. */
  apply(p: LightPreset, renderer: THREE.WebGLRenderer, bulbMaterials: THREE.MeshStandardMaterial[]): void {
    const v = PRESET[p];
    this.preset = p;
    this.scene.environmentIntensity = v.env;
    this.hemi.intensity = v.hemi; this.hemi.color.set(v.hemiSky);
    this.key.intensity = v.key; this.key.color.set(v.keyColor);
    this.windowLight.intensity = v.window; this.windowLight.color.set(v.windowColor);
    this.fill.intensity = v.fill;
    renderer.toneMappingExposure = v.exposure;
    for (const m of bulbMaterials) m.emissiveIntensity = v.bulbs;
    this.invalidate();
  }

  /** Release the environment map's render target and the shadow map (scene teardown). */
  dispose(): void { this.envTarget.dispose(); this.key.shadow.dispose(); }

  /** Re-render the static shadow on the next frame (after something moved). */
  invalidate(): void { this.key.shadow.needsUpdate = true; }

  /** Aim the key spot at a target (component inspection centres it on the component). */
  aim(target: THREE.Vector3, from: THREE.Vector3): void {
    this.key.position.copy(from);
    this.key.target.position.copy(target);
    this.key.target.updateMatrixWorld();
    this.invalidate();
  }
}
