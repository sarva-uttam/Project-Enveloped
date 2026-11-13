// Kit lighting: one fixed set of lights whose intensities and colours change per preset (switching never
// adds or removes lights, so no shader recompilation).
//
// Refinement pass: the lights are motivated by sources in the room instead of following the camera.
//   key    warm ceiling spot over the console: the invitation area is the brightest lit surface; the only
//          shadow caster (static scene: rendered once, again only after something moves)
//   fill   warm point between the candles and the lantern: local glow on the mantel end, pedestal, door
//   tree   the tree's own glow light (built with the tree; bulb colour): warm pool on gifts, rug, wall
//   moon   cool, dim directional from the window side: cool tops and rims so ivory, green and red stay
//          apart instead of converging into an orange-brown wash
//   hemi   low warm sky / dark ground ambient
// The environment map is a small generated evening room (dark warm walls, a pale-gold lamp, a few warm
// points, a cool window) so metal and glossy surfaces reflect small bright highlights rather than a grey
// studio. Each material's reflection strength follows its family (materials.ts envWeight).
// Bulbs are emissive and share the fill/tree lights rather than having a light each.
import * as THREE from 'three';
import type { Registry } from '../render/registry';
import { envWeight } from './materials';

export type LightPreset = 'evening' | 'neutral' | 'night';
export const LIGHT_PRESETS: readonly LightPreset[] = ['evening', 'neutral', 'night'];

interface PresetValues {
  env: number; hemi: number; hemiSky: number; hemiGround: number; key: number; keyColor: number; moon: number; moonColor: number;
  fill: number; tree: number; exposure: number; bulbs: number; halo: number; hall: number;
}
const PRESET: Record<LightPreset, PresetValues> = {
  // luminous evening: pale-gold key on the invitation area, warm local pools, cool moonlight rims
  evening: { env: 0.55, hemi: 0.3, hemiSky: 0xfff6ec, hemiGround: 0x2a1c18, key: 30, keyColor: 0xfff4e6, moon: 0.38, moonColor: 0x9fb6e8, fill: 1.7, tree: 1.6, exposure: 1.05, bulbs: 1.35, halo: 1, hall: 2.4 },
  // neutral white light for judging materials and colour; warm sources dimmed
  neutral: { env: 0.8, hemi: 1.0, hemiSky: 0xffffff, hemiGround: 0x4a4440, key: 22, keyColor: 0xffffff, moon: 1.2, moonColor: 0xffffff, fill: 0.15, tree: 0.25, exposure: 1.0, bulbs: 1.2, halo: 0.35, hall: 1.2 },
  // late night: bulbs, candle and tree carry the scene
  night: { env: 0.22, hemi: 0.12, hemiSky: 0xc8d4ff, hemiGround: 0x140c0c, key: 7, keyColor: 0xffd8a8, moon: 0.3, moonColor: 0x7f98d0, fill: 1.8, tree: 2.4, exposure: 1.12, bulbs: 2.6, halo: 1.15, hall: 1.6 },
};

/** Small generated evening room for reflections (PMREM'd once per scene). */
function eveningRoom(): THREE.Scene {
  const s = new THREE.Scene();
  const box = new THREE.BoxGeometry(1, 1, 1);
  const add = (color: number, intensity: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, back = false): void => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: back ? THREE.BackSide : THREE.FrontSide });
    const o = new THREE.Mesh(box, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); s.add(o);
  };
  add(0x3a2a22, 0.5, 8, 4, 8, 0, 1.5, 0, true); // dark warm walls
  add(0x1a120e, 1, 8, 0.05, 8, 0, -0.45, 0); // darker floor
  add(0xfff0d0, 9, 1.6, 0.05, 0.8, 0, 3.4, 0); // pale-gold ceiling lamp
  add(0xffc878, 7, 0.25, 0.25, 0.25, -2.5, 1.2, -2.2); // warm points (bulbs, candle)
  add(0xffd28a, 6, 0.2, 0.2, 0.2, 2.2, 1.6, -2.6);
  add(0xffb860, 5, 0.18, 0.18, 0.18, 2.6, 0.6, 1.8);
  add(0xfff4e0, 3, 3, 1.2, 0.05, 0, 1.6, 3.9); // ivory wall catching light behind the viewer
  add(0x6f8fd0, 2, 1.4, 1.8, 0.05, 1.2, 1.6, -3.95); // cool window
  return s;
}

export class KitLighting {
  readonly hemi = new THREE.HemisphereLight(0xffffff, 0x2a2024, 0.4);
  readonly key = new THREE.SpotLight(0xffffff, 10, 7, 0.75, 0.75, 2); // soft-edged pool, no hot spot
  readonly moon = new THREE.DirectionalLight(0xffffff, 0.5);
  readonly fill = new THREE.PointLight(0xffffff, 0.6, 2.8, 2);
  /** Warm ceiling light in the entrance hall (opening shot); off in component views. */
  readonly hall = new THREE.PointLight(0xffffff, 0, 3.2, 2);
  private env: THREE.Texture;
  readonly envTarget: THREE.WebGLRenderTarget;
  private envMats: THREE.MeshStandardMaterial[] = [];
  private treeLights: THREE.PointLight[] = [];
  private haloSetter: ((v: number) => void) | null = null;
  preset: LightPreset = 'evening';
  private hallOn = false;

  constructor(readonly scene: THREE.Scene, reg: Registry, renderer: THREE.WebGLRenderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = eveningRoom();
    this.envTarget = pmrem.fromScene(room, 0.02);
    this.env = this.envTarget.texture;
    room.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) (m.material as THREE.Material).dispose(); });
    (room.children[0] as THREE.Mesh).geometry.dispose();
    pmrem.dispose();
    scene.environment = this.env;
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.01;
    this.key.shadow.radius = 3;
    this.key.shadow.autoUpdate = false; // static scene: update on demand (invalidate)
    this.key.shadow.needsUpdate = true;
    reg.bind(this.fill, 'lightWarm'); // pale warm light, not the saturated bulb amber (that tinted walls and ceiling ochre)
    reg.bind(this.hall, 'lightWarm');
    for (const l of [this.hemi, this.key, this.key.target, this.moon, this.moon.target, this.fill, this.hall]) { l.name ||= 'kitLight'; scene.add(l); }
    this.stage('vignette');
  }

  /** Motivated light positions. 'vignette': the assembled room (key over the console, fill by the mantel
   *  candle, moonlight from the window side). 'component': a neutral studio set-up (see aim). */
  stage(kind: 'vignette' | 'component'): void {
    if (kind === 'vignette') {
      // steep pool on the console top and the mantel display above it (cone edge meets the wall ~1.6 m)
      this.key.position.set(-0.15, 2.45, -0.45);
      this.key.target.position.set(-0.15, 0.8, -1.25);
      this.key.angle = 0.44;
      // candle-and-lantern glow: between the mantel's left end, the console candle and the lantern, reaching
      // the pedestal and the doorway
      this.fill.position.set(-0.85, 1.35, -0.9);
      this.hall.position.set(-2.75, 2.3, -0.25);
      this.hallOn = true;
    } else {
      this.fill.position.set(0.6, 1.4, 0.9);
      this.hallOn = false;
    }
    this.hall.intensity = this.hallOn ? PRESET[this.preset].hall : 0;
    this.moon.position.set(2.2, 3.4, -3.2);
    this.moon.target.position.set(0.2, 0.4, 0.4);
    this.key.target.updateMatrixWorld();
    this.moon.target.updateMatrixWorld();
    this.invalidate();
  }

  /** Register the scene's standard materials for per-family environment reflections, the tree glow
   *  lights (preset-controlled) and the halo intensity setter. */
  attach(materials: THREE.MeshStandardMaterial[], treeLights: THREE.PointLight[], halo: ((v: number) => void) | null): void {
    this.envMats = materials;
    for (const m of materials) { m.envMap = this.env; m.userData.envWeight = envWeight(m); }
    this.treeLights = treeLights;
    this.haloSetter = halo;
  }

  /** Apply a preset in place. `bulbMaterials`: emissive bulb materials whose intensity follows it. */
  apply(p: LightPreset, renderer: THREE.WebGLRenderer, bulbMaterials: THREE.MeshStandardMaterial[]): void {
    const v = PRESET[p];
    this.preset = p;
    this.scene.environmentIntensity = v.env;
    for (const m of this.envMats) m.envMapIntensity = v.env * (m.userData.envWeight ?? 1);
    this.hemi.intensity = v.hemi; this.hemi.color.set(v.hemiSky); this.hemi.groundColor.set(v.hemiGround);
    this.key.intensity = v.key; this.key.color.set(v.keyColor);
    this.moon.intensity = v.moon; this.moon.color.set(v.moonColor);
    this.fill.intensity = v.fill;
    this.hall.intensity = this.hallOn ? v.hall : 0;
    for (const l of this.treeLights) l.intensity = v.tree;
    renderer.toneMappingExposure = v.exposure;
    for (const m of bulbMaterials) m.emissiveIntensity = v.bulbs;
    this.haloSetter?.(v.halo);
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
    this.key.angle = 0.9;
    this.invalidate();
  }
}
