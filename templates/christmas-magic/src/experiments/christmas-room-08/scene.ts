// Christmas room 08: one running scene (adapted from experiment 01's scene.ts). The shared Crisp Pixel pipeline
// and material adaptation, the shared stepped halos, experiment 01's build context and static batching (all
// imported unchanged), this demo's room, porch and exterior, warm local lighting with a gentle fill, and
// ambient motion (fire, candles, halo twinkle, swaying hangings, falling snow). The camera belongs to the
// walking controller (controls.ts); the door is held open by the hinged-door component.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { paletteById } from '../../config/template';
import { Registry } from '../../render/registry';
import { Pipeline } from '../../render/pipeline';
import { crispPixelTreatment } from '../../treatments/crisp';
import { adaptTree, crispMaterialUniforms } from '../../render/crisp';
import { Halos } from '../../christmas/glow';
import { HingedDoor } from '../../components/hinged-door/three';
import { Build, type Kind } from '../christmas-room-01/core';
import { mergeStatic, type MergeReport } from '../christmas-room-01/merge';
import { buildShell } from './shell';
import { buildFireplace } from './fireplace';
import { buildTreeCorner } from './tree';
import { buildSeating } from './seating';
import { buildCentre } from './table';
import { buildOverhead, LANTERN_H } from './overhead';
import { buildForeground } from './foreground';
import { buildPorch } from './porch';
import { buildExterior } from './exterior';
import { addContactShadows } from './contact';
import { CHIMNEY, DOOR, DOOR_HINGE_CONFIG, LANTERN, PORCH, TABLE, TREE, WALK, WINDOW } from './layout';

export const ART_WIDTHS = [270, 360] as const;
export const DEFAULT_ART_WIDTH = 360;

export interface SceneStats { renderW: number; renderH: number; scale: number; calls: number; triangles: number; geometries: number; textures: number; programs: number; halos: number; instances: number }

export class RoomScene8 {
  readonly pipeline: Pipeline;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(WALK.vfov, 1, 0.05, 200);
  readonly reg = new Registry(paletteById('christmas-luminous'));
  readonly build: Build;
  readonly halos: Halos;
  readonly door: HingedDoor;
  readonly merge: MergeReport;
  readonly buildMs: number;
  private readonly flames: THREE.Mesh[] = [];
  private readonly fireFlames: THREE.Mesh[];
  private readonly swingers: THREE.Object3D[];
  private readonly snow: THREE.Points;
  private readonly snowBase: Float32Array;
  private readonly fireLight: THREE.PointLight;
  private readonly haloBase: Float32Array;
  private fireSpot: THREE.SpotLight | null = null;
  private env: THREE.Texture | null = null;

  constructor(readonly canvas: HTMLCanvasElement, artWidth = DEFAULT_ART_WIDTH) {
    const t0 = performance.now();
    const treatment = crispPixelTreatment({ targetWidth: artWidth, saturation: 1.2, exposure: 1.08 });
    this.pipeline = new Pipeline(canvas, treatment.renderer);
    this.pipeline.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color(0x0a1236);
    this.build = new Build(this.reg);
    const b = this.build;
    const fire = buildFireplace(b), over = buildOverhead(b), ext = buildExterior(b);
    this.scene.add(buildShell(b), fire.root, buildTreeCorner(b), buildSeating(b), buildCentre(b), over.root, buildForeground(b), buildPorch(b), ext.root);
    addContactShadows(b);
    b.flush(this.scene);
    this.merge = mergeStatic(this.scene, this.reg);
    const pivot = this.scene.getObjectByName('doorPivot');
    if (!pivot) throw new Error('door pivot missing');
    this.door = new HingedDoor(pivot, DOOR_HINGE_CONFIG);
    this.door.setOpen(1); // held open: the entrance is traversable; no door action in this trial
    this.fireFlames = fire.flames;
    this.swingers = over.swingers;
    this.snow = ext.snow;
    this.snowBase = Float32Array.from(this.snow.geometry.getAttribute('position').array as Float32Array);
    this.scene.traverse((o) => { if (o.name === 'flame' && (o as THREE.Mesh).isMesh && !this.fireFlames.includes(o as THREE.Mesh)) this.flames.push(o as THREE.Mesh); });
    for (const f of [...this.flames, ...this.fireFlames]) f.userData.baseY = f.scale.y;
    this.fireLight = this.light();
    this.scene.add(this.camera);
    this.halos = new Halos(this.scene, this.reg, 'stepped');
    this.halos.intensity = 0.95;
    this.haloBase = Float32Array.from((this.halos.points.geometry.getAttribute('bright') as THREE.BufferAttribute).array as Float32Array);
    this.adaptCrisp();
    this.metals();
    this.buildMs = performance.now() - t0;
  }

  /** Warm local light with a gentle fill (experiment 01's pass-3 balance, re-placed for this room): a neutral
   *  sky term, two cream fills under the vault, the fire (point plus the one shadow-casting spot), the lantern's
   *  downward spot, table candles, the tree's glow, cool window light, and one warm light for the porch's four
   *  lanterns. The snow outside carries a faint blue self-light instead of a moon light (no extra light cost). */
  private light(): THREE.PointLight {
    const s = this.scene, pmrem = new THREE.PMREMGenerator(this.pipeline.renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.reg.texture(env); pmrem.dispose(); this.env = env;
    s.environment = env; s.environmentIntensity = 0.1;
    s.add(new THREE.HemisphereLight(0xc4bcd6, 0x40281a, 0.36));
    const point = (c: number, i: number, p: readonly number[], name: string): THREE.PointLight => { const l = new THREE.PointLight(c, i, 0, 2); l.position.set(p[0], p[1], p[2]); l.name = name; s.add(l); return l; };
    const spot = (c: number, i: number, angle: number, p: readonly number[], t: readonly number[], name: string, shadow: boolean): THREE.SpotLight => {
      const l = new THREE.SpotLight(c, i, 0, angle, 0.8, 2); l.position.set(p[0], p[1], p[2]); l.target.position.set(t[0], t[1], t[2]); l.name = name;
      if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0008; l.shadow.radius = 0; l.shadow.camera.near = 0.15; l.shadow.camera.far = 9; }
      s.add(l, l.target); return l;
    };
    const F = CHIMNEY.front;
    const fire = point(0xff8a3a, 7, [0, 0.5, F + 0.45], 'fireLight');
    this.fireSpot = spot(0xffa458, 13, 0.8, [0, 0.42, F + 0.32], [0, 0, -1.0], 'fireSpot', true);
    spot(0xffc27a, 11, 0.95, [LANTERN.x, LANTERN.y - LANTERN_H - 0.08, LANTERN.z], [LANTERN.x + 0.1, 0, LANTERN.z + 0.3], 'lanternSpot', false);
    point(0xffa850, 1.5, [TABLE.x, TABLE.h + 0.42, TABLE.z], 'tableCandles');
    point(0xfff0e2, 3.3, [0.1, 2.5, -1.5], 'roomFillFront');
    point(0xfff0e2, 3.1, [0.1, 2.5, -4.2], 'roomFillBack');
    point(0xffc070, 2.6, [TREE.x + 0.4, 1.2, TREE.z + 0.8], 'treeGlow');
    point(0x6a80ff, 3.0, [-2.1, 1.7, (WINDOW.z0 + WINDOW.z1) / 2], 'windowCool');
    point(0xffb868, 3.4, [DOOR.x, 2.1, PORCH.z1 * 0.55], 'porchLanterns');
    return fire;
  }

  private adaptCrisp(): void {
    const crisp = this.pipeline.crisp;
    if (!crisp) return;
    const st = crisp.settings, u = crispMaterialUniforms(st);
    adaptTree(this.scene, u, (m) => {
      const kind = (m.userData.kind ?? 'solid') as Kind;
      if (kind === 'foliage') return { band: 1, hueKeep: st.foliageHueKeep, outline: 0, detail: 1 };
      if (kind === 'large') return { band: st.largeBand, hueKeep: st.hueKeep, outline: 1, detail: 1 };
      return { band: 1, hueKeep: st.hueKeep, outline: 1, detail: 1 };
    });
  }

  private metals(): void {
    const seen = new Set<THREE.Material>();
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!m || Array.isArray(m) || seen.has(m) || !m.isMeshStandardMaterial || m.metalness < 0.3) return;
      seen.add(m); m.envMap = this.env; m.envMapIntensity = 0.32; m.needsUpdate = true;
    });
  }

  /** Ambient life at time t (s): fire and candle flicker, halo twinkle, swaying hangings, falling snow. */
  tick(t: number): void {
    for (const f of this.fireFlames) { const ph = f.userData.phase as number; f.scale.y = (f.userData.baseY as number) * (0.78 + 0.22 * Math.sin(t * 7.3 + ph) + 0.08 * Math.sin(t * 13.1 + ph * 2)); }
    for (let i = 0; i < this.flames.length; i++) { const f = this.flames[i]; f.scale.y = (f.userData.baseY as number) * (0.9 + 0.1 * Math.sin(t * 9 + i * 1.7)); }
    this.fireLight.intensity = 7 * (0.86 + 0.1 * Math.sin(t * 6.1) + 0.06 * Math.sin(t * 15.3));
    if (this.fireSpot) this.fireSpot.intensity = 13 * (0.92 + 0.08 * Math.sin(t * 6.1 + 0.7));
    const bright = this.halos.points.geometry.getAttribute('bright') as THREE.BufferAttribute, arr = bright.array as Float32Array;
    for (let i = 0; i < arr.length; i++) { const s = Math.sin(t * (0.35 + ((i * 7) % 11) * 0.03) + ((i * 2.399) % 6.283)); arr[i] = this.haloBase[i] * (s > 0.88 ? 0.45 : 1); }
    bright.needsUpdate = true;
    for (const s of this.swingers) s.rotation.z = Math.sin(t * 0.7 + (s.userData.phase as number)) * 0.05;
    // falling snow: a deterministic function of time (stills and recordings are repeatable)
    const p = this.snow.geometry.getAttribute('position') as THREE.BufferAttribute, base = this.snowBase;
    for (let i = 0; i < p.count; i++) {
      const fall = t * (0.45 + (i % 7) * 0.06), y0 = base[i * 3 + 1] + 0.45;
      p.setXYZ(i, base[i * 3] + Math.sin(t * 0.6 + i) * 0.15, ((((y0 - fall) % 9) + 9) % 9) - 0.45, base[i * 3 + 2] + Math.cos(t * 0.5 + i * 0.7) * 0.15);
    }
    p.needsUpdate = true;
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    this.pipeline.resize(cssW, cssH, dpr);
    this.camera.aspect = cssW / cssH; this.camera.updateProjectionMatrix();
  }

  render(): void {
    this.halos.update(this.camera, this.pipeline.view.renderH);
    this.pipeline.render(this.scene, this.camera);
  }

  stats(): SceneStats {
    const v = this.pipeline.view, info = this.pipeline.renderer.info;
    return { renderW: v.renderW, renderH: v.renderH, scale: v.scale, calls: this.pipeline.last.calls, triangles: this.pipeline.last.triangles, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0, halos: this.halos.count, instances: this.build.instanceCount };
  }
}
