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
import { CHIMNEY, DOOR, DOOR_HINGE_CONFIG, FORE, LANTERN, TABLE, TREE, WINDOW } from './layout';
import { HingedDoor } from '../../components/hinged-door/three';
import { LANTERN_H } from './overhead';
import { addContactShadows } from './contact';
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
  /** The entrance door (reusable hinge component); its opening follows the rig's sequence clock. */
  readonly door: HingedDoor;
  readonly buildMs: number;
  private readonly flames: THREE.Mesh[] = [];
  private readonly fireFlames: THREE.Mesh[];
  private readonly swingers: THREE.Object3D[];
  private readonly snow: THREE.Points | null;
  private readonly fireLight: THREE.PointLight;
  private readonly haloBase: Float32Array;
  private instances = 0;
  private env: THREE.Texture | null = null;
  private fireSpot: THREE.SpotLight | null = null;
  /** Static batching result (merge.ts). */
  readonly merge: MergeReport;

  constructor(readonly canvas: HTMLCanvasElement, artWidth = DEFAULT_ART_WIDTH) {
    const t0 = performance.now();
    const treatment = crispPixelTreatment({ targetWidth: artWidth, saturation: 1.18, exposure: 1.06 });
    this.pipeline = new Pipeline(canvas, treatment.renderer);
    this.pipeline.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(0x0c1226); // night sky (seen only above the porch roof)
    this.build = new Build(this.reg);
    const b = this.build;

    const fire = buildFireplace(b);
    const over = buildOverhead(b);
    this.scene.add(buildShell(b), fire.root, buildTreeCorner(b), buildSeating(b), buildCentre(b), over.root, buildForeground(b));
    addContactShadows(b);
    b.flush(this.scene);
    this.instances = b.instanceCount;
    this.merge = mergeStatic(this.scene, this.reg);
    const pivot = this.scene.getObjectByName('doorPivot');
    if (!pivot) throw new Error('door pivot missing');
    this.door = new HingedDoor(pivot, DOOR_HINGE_CONFIG);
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
    this.halos.intensity = 0.9;
    this.haloBase = Float32Array.from((this.halos.points.geometry.getAttribute('bright') as THREE.BufferAttribute).array as Float32Array);
    this.adaptCrisp();
    this.metals();
    this.rig = new CameraRig(this.camera);
    this.buildMs = performance.now() - t0;
  }

  /** Refinement pass 2 lighting: local sources instead of broad fills. A cool, dim sky term keeps the
   *  recesses dark (and not uniformly orange); the fire, the hanging lantern, the mantel and table candles, the
   *  floor lanterns, the sconce and the tree each light their own neighbourhood. One shadow map: the fire's
   *  spot (furniture shadows stretching towards the viewer). Contact decals
   *  (contact.ts) ground what neither reaches. */
  private light(): THREE.PointLight {
    const s = this.scene, pmrem = new THREE.PMREMGenerator(this.pipeline.renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.reg.texture(env); pmrem.dispose();
    this.env = env;
    s.environment = env; s.environmentIntensity = 0.1;
    // pass 3: gentle fill so architecture and decoration stay readable (pass 2 was too dark): a soft neutral sky
    // term and two broad, slightly desaturated cream fills high in the room; local sources keep the warmth
    s.add(new THREE.HemisphereLight(0xc4bcd6, 0x40281a, 0.34));
    const shadowSpot = (c: number, i: number, angle: number, p: readonly number[], t: readonly number[], name: string): THREE.SpotLight => {
      const l = new THREE.SpotLight(c, i, 0, angle, 0.8, 2);
      l.position.set(p[0], p[1], p[2]); l.target.position.set(t[0], t[1], t[2]); l.name = name;
      l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0008; l.shadow.radius = 0; l.shadow.camera.near = 0.15; l.shadow.camera.far = 9;
      s.add(l, l.target);
      return l;
    };
    const point = (c: number, i: number, p: readonly number[], name: string): THREE.PointLight => { const l = new THREE.PointLight(c, i, 0, 2); l.position.set(p[0], p[1], p[2]); l.name = name; s.add(l); return l; };
    const F = CHIMNEY.front;
    // fire: a warm point at the hearth and a shadow-casting spot facing out into the room
    const fire = point(0xff8a3a, 8, [0, 0.5, F + 0.45], 'fireLight');
    // cone kept low (46 degrees) so it lights the floor and furniture, not the ceiling and the lantern's underside
    this.fireSpot = shadowSpot(0xffa458, 15, 0.8, [0, 0.42, F + 0.32], [0, 0.0, -0.5], 'fireSpot');
    // hanging lantern: its light leaves through the open base as a downward shadow spot. No point light inside
    // the fixture: at a few centimetres it burns the frame, base plate and candles white; the candles themselves
    // (emissive, with halos, seen through clear glass) are the visible source.
    // (measured: a second shadow map cost ~37 % frame time in the software renderer; the table is grounded by
    // contact decals instead, so this spot casts no shadow)
    const lanternSpot = shadowSpot(0xffc27a, 12, 0.95, [LANTERN.x, LANTERN.y - LANTERN_H - 0.08, LANTERN.z], [LANTERN.x + 0.05, 0, LANTERN.z - 0.15], 'lanternSpot');
    lanternSpot.castShadow = false;
    // small local sources (the mantel is lit by the fire and the sconce by its own flame and halo: two further
    // point lights cost frame time for little visible change)
    point(0xffa850, 1.5, [TABLE.x, TABLE.h + 0.42, TABLE.z - 0.3], 'tableCandles');
    point(0xffb060, 1.6, [DOOR.x, 0.95, FORE.lanternsR.z + 0.35], 'porchLanterns'); // between the porch lantern pairs, clear of their glass
    point(0xfff0e2, 3.2, [0.1, 2.35, -1.7], 'roomFillFront');
    point(0xfff0e2, 3.0, [0.1, 2.35, -4.4], 'roomFillBack');
    point(0xffc070, 2.6, [TREE.x + 0.4, 1.2, TREE.z + 0.8], 'treeGlow');
    point(0x6a80ff, 3.2, [-2.1, 1.7, (WINDOW.z0 + WINDOW.z1) / 2], 'windowCool');
    // pass 4: the front fill moved onto the porch in front of the door, so it also warms the closed door for the
    // establishing view (a separate door light measured ~10 % frame time in the software renderer)
    point(0xffc890, 1.9, [DOOR.x + 0.2, 2.15, 0.75], 'frontFill');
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

  /** Brass and gold get the reflection map at their own strength (the scene-wide reflection term is kept low so
   *  cloth, wood and stone stay matte): metal reads as metal. */
  private metals(): void {
    const seen = new Set<THREE.Material>();
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m || Array.isArray(m) || seen.has(m) || !m.isMeshStandardMaterial || m.metalness < 0.3) return;
      seen.add(m); m.envMap = this.env; m.envMapIntensity = 0.32; m.needsUpdate = true;
    });
  }

  /** Ambient life at time t (seconds): fire and candle flicker, halo twinkle, swaying hangings, snow. */
  tick(t: number): void {
    for (const f of this.fireFlames) { const ph = f.userData.phase as number; f.scale.y = (f.userData.baseY as number) * (0.78 + 0.22 * Math.sin(t * 7.3 + ph) + 0.08 * Math.sin(t * 13.1 + ph * 2)); }
    for (let i = 0; i < this.flames.length; i++) { const f = this.flames[i]; f.scale.y = (f.userData.baseY as number) * (0.9 + 0.1 * Math.sin(t * 9 + i * 1.7)); }
    const flicker = 0.86 + 0.1 * Math.sin(t * 6.1) + 0.06 * Math.sin(t * 15.3);
    this.fireLight.intensity = 8 * flicker;
    if (this.fireSpot) this.fireSpot.intensity = 15 * (0.92 + 0.08 * Math.sin(t * 6.1 + 0.7));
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
    this.door.setOpen(this.rig.doorFraction);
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
