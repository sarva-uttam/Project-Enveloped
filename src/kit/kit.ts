// Christmas kit review route (kit.html, development only; built by `npm run build:review`).
//
//   kit.html                         assembled vignette (review proposal)
//   kit.html?view=component&c=tree   one component (c = id from the list; &v=variant)
//   kit.html?view=top                top-down plan with component names and placement markers
//   kit.html?view=door&state=0.5     door at closed (0) / half-open (0.5) / open (1)
//   kit.html?view=close&c=foliage    close views: foliage | gifts | wood | fabric | trim
//   kit.html?view=close&c=invitation close views: foliage | gifts | wood | fabric | trim | invitation
//   &light=evening|neutral|night     lighting preset      &palette=<id>  palette (recolours in place)
//   &glow=halo|bloom|none            light-source glow (halo sprites default; bloom for comparison)
//   &orbit=1                         orbit inspection      &frame=wide    fill the desktop window
//   &markers=0                       hide anchor markers   &panel=0       hide the review panel
// Desktop: the 384 x 832 portrait stage with the review panel beside it. Phone: the stage fills the
// screen and the panel collapses into a "Review" drawer.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { makeTreatment } from '../treatments';
import { Pipeline } from '../render/pipeline';
import { Registry } from '../render/registry';
import { Kit } from '../scene/kit';
import { clearPatternCache } from '../render/textures';
import { KIT_PALETTES, DEFAULT_CONFIG } from '../config/template';
import { applyFrame, detectFrameMode, type FrameMode } from '../app/frame';
import { webglAvailable } from '../app/assets';
import { COMPONENTS, componentById } from '../christmas';
import { KitLighting, LIGHT_PRESETS, type LightPreset } from '../christmas/lighting';
import { Halos, Bloom, GLOW_MODES, type GlowMode } from '../christmas/glow';
import type { KitOptions } from '../scene/kit';
import { buildVignette, VIGNETTE_CAMERAS, type Vignette } from '../christmas/vignette';
import { buildWall } from '../christmas/architecture';
import { floorSection } from '../christmas/architecture';
import type { Anchor, Built } from '../christmas/types';

export type KitView = 'vignette' | 'component' | 'top' | 'door' | 'close';
const CLOSE = ['foliage', 'gifts', 'wood', 'fabric', 'trim', 'invitation'] as const;
/** Styling controls this route opts into (see KitOptions): rendered colours match palette values, one
 *  image size and one normal image per pattern (sizes = the largest each pattern was requested at). */
export const KIT_STYLE: KitOptions = {
  normalizeMaps: true, sharedNormals: true,
  patternSize: { wood: 1024, planks: 1024, plaster: 256, brushed: 512, paper: 512, fabric: 512, needles: 512, paint: 256 },
};
/** Wall-mounted components are shown on a wall; the rest stand on a floor. */
const MOUNT: Record<string, { wall: boolean; y?: number; z?: number }> = {
  wreath: { wall: true, y: 1.3, z: 0.004 }, garland: { wall: true, y: 1.2, z: 0.07 }, lights: { wall: true, y: 1.2, z: 0.05 },
  baubles: { wall: true, y: 0.85, z: 0.15 }, mantel: { wall: true, y: 0 },
  garlandCorner: { wall: true, y: 1.3, z: 0.004 }, garlandEnd: { wall: true, y: 1.5, z: 0.004 },
};

interface State { view: KitView; c: string; v: string; door: number; light: LightPreset; palette: string; orbit: boolean; markers: boolean; glow: GlowMode }

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export class KitReview {
  readonly root = document.getElementById('app')!;
  readonly stage = el('div');
  readonly labels = el('div', 'kitLabels');
  readonly panel = el('div', 'kitPanel');
  readonly canvas = document.createElement('canvas');
  readonly pipeline: Pipeline;
  readonly treatment = makeTreatment('detailed');
  frameMode: FrameMode;
  frameScale = 1;
  state: State;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, 384 / 832, 0.02, 40);
  ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  reg!: Registry;
  kit!: Kit;
  lighting!: KitLighting;
  built: Built | null = null;
  vignette: Vignette | null = null;
  controls: OrbitControls | null = null;
  buildMs = 0;
  readonly frameTimes: number[] = [];
  private last = 0;
  private t0 = performance.now();
  private bulbMats: THREE.MeshStandardMaterial[] = [];
  halos: Halos | null = null;
  bloom: Bloom | null = null;
  compileMs = 0;
  /** three.js Box3, for the review checks (bounds of placed components). */
  readonly __Box3 = THREE.Box3;
  /** Shadow-pass cost measured the last time the static shadow was re-rendered. */
  shadowPass = { calls: 0, triangles: 0 };

  constructor() {
    const q = new URLSearchParams(location.search);
    const view = (q.get('view') as KitView) || 'vignette';
    this.state = {
      view: ['vignette', 'component', 'top', 'door', 'close'].includes(view) ? view : 'vignette',
      c: q.get('c') ?? (view === 'close' ? 'foliage' : 'tree'), v: q.get('v') ?? '',
      door: Math.min(1, Math.max(0, Number(q.get('state') ?? (view === 'door' ? 0.5 : 0)))),
      light: (LIGHT_PRESETS as readonly string[]).includes(q.get('light') ?? '') ? (q.get('light') as LightPreset) : 'evening',
      palette: KIT_PALETTES.some((p) => p.id === q.get('palette')) ? q.get('palette')! : KIT_PALETTES[0].id,
      orbit: q.get('orbit') === '1', markers: q.get('markers') !== '0',
      glow: (GLOW_MODES as readonly string[]).includes(q.get('glow') ?? '') ? (q.get('glow') as GlowMode) : 'halo',
    };
    this.frameMode = detectFrameMode(true);
    this.frameScale = applyFrame(this.root, this.frameMode);
    this.stage.id = 'stage';
    this.root.append(this.stage, this.labels);
    this.stage.append(this.canvas);
    if (!webglAvailable()) { this.fail('This browser could not create a 3D (WebGL) view.'); throw new Error('webgl'); }
    this.pipeline = new Pipeline(this.canvas, this.treatment.renderer);
    this.buildPanel(q.get('panel') !== '0');
    window.addEventListener('resize', () => { this.frameScale = applyFrame(this.root, this.frameMode); this.resize(); });
    new ResizeObserver(() => this.resize()).observe(this.stage);
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.fail('The 3D view was lost. Reload the page to continue.'); });
    this.overlay('Preparing the Christmas kit…');
    requestAnimationFrame(() => setTimeout(() => { this.rebuild(); this.overlay(null); requestAnimationFrame(this.loop); }, 0));
  }

  // ------------------------------------------------------------------ scene lifecycle
  /** Dispose the current scene's resources and build the scene for the current state. */
  rebuild(): void {
    const t0 = performance.now();
    this.disposeScene();
    const palette = KIT_PALETTES.find((p) => p.id === this.state.palette) ?? KIT_PALETTES[0];
    this.reg = new Registry(palette);
    this.kit = new Kit(this.treatment, this.reg, KIT_STYLE);
    this.scene = new THREE.Scene();
    this.reg.onPalette((p) => { this.scene.background = new THREE.Color(p.sky); });
    this.lighting = new KitLighting(this.scene, this.reg, this.pipeline.renderer);
    this.scene.add(this.camera);
    const s = this.state;
    if (s.view === 'component') this.buildComponent();
    else {
      this.vignette = buildVignette(this.kit, DEFAULT_CONFIG.text);
      this.built = this.vignette;
      this.scene.add(this.vignette.group);
      this.vignette.setState?.(s.view === 'door' ? s.door : 0);
    }
    this.bulbMats = [];
    const std = new Set<THREE.MeshStandardMaterial>(), treeLights: THREE.PointLight[] = [];
    this.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (m?.emissive && m.emissiveIntensity > 1 && !this.bulbMats.includes(m)) this.bulbMats.push(m);
      if (m?.isMeshStandardMaterial) std.add(m);
      if (o.name === 'treeGlow') treeLights.push(o as THREE.PointLight);
    });
    this.halos = new Halos(this.scene, this.reg);
    this.halos.points.visible = s.glow === 'halo';
    this.lighting.attach([...std], treeLights, (v) => { if (this.halos) this.halos.intensity = v; if (this.bloom) this.bloom.strength = v; });
    this.lighting.apply(s.light, this.pipeline.renderer, this.bulbMats);
    this.placeCamera();
    this.resize();
    this.syncBloom();
    // first frame: compile and upload behind the overlay; record the shadow pass cost
    const tc = performance.now();
    this.pipeline.renderer.compile(this.scene, this.activeCamera);
    this.compileMs = performance.now() - tc;
    this.renderNow(true);
    this.buildMs = performance.now() - t0;
    this.dirty = true;
    this.syncPanel();
    this.syncUrl();
  }

  disposeScene(): void {
    this.controls?.dispose(); this.controls = null;
    if (!this.reg) return;
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
      if ((o as THREE.Light).isLight && (o as THREE.SpotLight).shadow?.map) (o as THREE.SpotLight).shadow.dispose();
      if (m.geometry) this.reg.geometry(m.geometry);
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => this.reg.material(x));
    });
    this.scene.environment = null;
    this.bloom?.dispose(); this.bloom = null; this.halos = null;
    this.lighting?.dispose();
    this.reg.dispose();
    this.scene.clear();
    clearPatternCache();
    this.built = null; this.vignette = null;
    this.pipeline.renderer.renderLists.dispose();
  }

  private buildComponent(): void {
    const def = componentById(this.state.c) ?? COMPONENTS[0];
    this.state.c = def.id;
    const opts = this.state.v && def.variants?.[this.state.v] ? def.variants[this.state.v] : {};
    const b = def.build(this.kit, opts);
    this.built = b;
    const mount = MOUNT[def.id];
    // review stage: plank floor, and a plain wall behind wall-mounted pieces and furniture/decor
    const floor = floorSection.build(this.kit, { w: 3, d: 3 });
    this.scene.add(floor.group);
    if (def.category !== 'architecture') {
      const wall = buildWall(this.kit, 3, 2.6, 0.14, [], false);
      wall.position.z = mount?.wall ? -0.07 : -Math.max(0.5, b.size.z / 2 + 0.45) - 0.07;
      this.scene.add(wall);
    }
    if (mount?.wall) b.group.position.set(0, mount.y ?? 0, mount.z ?? 0);
    b.group.updateMatrixWorld(true);
    this.scene.add(b.group);
    b.setState?.(this.state.door);
  }

  get activeCamera(): THREE.Camera { return this.state.view === 'top' ? this.ortho : this.camera; }

  placeCamera(): void {
    const s = this.state;
    // assembled-room views use the room's motivated light positions (not lights that follow the camera)
    const look = (p: readonly number[], l: readonly number[]): void => { this.camera.position.set(p[0], p[1], p[2]); this.camera.lookAt(l[0], l[1], l[2]); this.lighting.stage('vignette'); };
    if (s.view === 'vignette') look(VIGNETTE_CAMERAS.vignette.pos, VIGNETTE_CAMERAS.vignette.look);
    else if (s.view === 'door') look(VIGNETTE_CAMERAS.door.pos, VIGNETTE_CAMERAS.door.look);
    else if (s.view === 'close') { const c = VIGNETTE_CAMERAS[s.c] ?? VIGNETTE_CAMERAS.foliage; look(c.pos, c.look); }
    else if (s.view === 'top') {
      this.ortho.position.set(0, 6, 0); this.ortho.up.set(0, 0, -1); this.ortho.lookAt(0, 0, 0);
      this.lighting.stage('vignette');
    } else if (this.built) {
      // frame the component's bounds from the front, slightly above, in the portrait frustum
      const box = new THREE.Box3().setFromObject(this.built.group);
      const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
      const vfov = THREE.MathUtils.degToRad(this.camera.fov), hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
      const dist = Math.max((size.y * 0.62) / Math.tan(vfov / 2), (size.x * 0.62) / Math.tan(hfov / 2), 0.5) + size.z / 2;
      const dir = new THREE.Vector3(0.28, 0.38, 1).normalize();
      this.camera.position.copy(c).addScaledVector(dir, dist);
      this.camera.lookAt(c);
      this.lighting.stage('component');
      this.lighting.aim(c, c.clone().add(new THREE.Vector3(1.0, 2.0, 2.6))); // from well in front: no hot spot on the backdrop
    }
    if (s.orbit && s.view !== 'top') {
      this.controls = new OrbitControls(this.camera, this.canvas);
      const dir = new THREE.Vector3(); this.camera.getWorldDirection(dir);
      this.controls.target.copy(this.camera.position).addScaledVector(dir, 1.5);
      this.controls.update();
    }
  }

  resize(): void {
    const w = Math.max(1, this.stage.clientWidth), h = Math.max(1, this.stage.clientHeight);
    this.pipeline.resize(w, h, (window.devicePixelRatio || 1) * this.frameScale);
    const aspect = w / h;
    this.camera.aspect = aspect;
    const minH = (40 * Math.PI) / 180;
    this.camera.fov = Math.min(80, Math.max(60, (2 * Math.atan(Math.tan(minH / 2) / aspect) * 180) / Math.PI));
    this.camera.updateProjectionMatrix();
    // top-down: fit the room (x -1.9..1.9, z -1.7..1.6) inside the portrait frame
    const halfW = 2.0, halfH = 1.75, a = aspect;
    const hw = Math.max(halfW, halfH * a), hh = hw / a;
    this.ortho.left = -hw; this.ortho.right = hw; this.ortho.top = hh; this.ortho.bottom = -hh;
    this.ortho.updateProjectionMatrix();
    const b = this.pipeline.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.bloom?.setSize(b.x, b.y);
    this.dirty = true;
  }

  /** Create or drop the bloom chain for the current glow mode (halos are always built; shown in 'halo'). */
  private syncBloom(): void {
    if (this.halos) this.halos.points.visible = this.state.glow === 'halo';
    if (this.state.glow === 'bloom' && !this.bloom) {
      this.bloom = new Bloom(this.pipeline.renderer, this.scene, this.activeCamera);
      const b = this.pipeline.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.bloom.setSize(b.x, b.y);
      this.lighting.apply(this.state.light, this.pipeline.renderer, this.bulbMats);
    } else if (this.state.glow !== 'bloom' && this.bloom) { this.bloom.dispose(); this.bloom = null; }
  }

  /** One frame of the current view (scene + glow), counting every pass's draw calls and triangles. */
  renderFrame(): void {
    const cam = this.activeCamera, r = this.pipeline.renderer;
    if (this.halos) this.halos.update(cam, r.getDrawingBufferSize(new THREE.Vector2()).y);
    if (this.bloom) {
      r.info.reset();
      this.bloom.setCamera(cam);
      this.bloom.composer.render();
      this.pipeline.last = { calls: r.info.render.calls, triangles: r.info.render.triangles };
    } else this.pipeline.render(this.scene, cam);
  }

  /** Off-screen render targets used by post-processing (memory estimate). */
  postTargets(): { name: string; w: number; h: number; bytes: number }[] { return this.bloom ? this.bloom.targets() : []; }

  private renderNow(forceShadow = false): void {
    if (forceShadow) this.lighting.invalidate();
    const shadowing = this.lighting.key.shadow.needsUpdate;
    if (this.state.view === 'top') this.scene.traverse((o) => { if (o.name === 'ceilingSlab' || o.name === 'beam') o.visible = false; });
    this.renderFrame();
    if (shadowing) {
      // the same frame again without the shadow update gives the main-pass cost; the difference is the shadow pass
      const withShadow = { ...this.pipeline.last };
      this.renderFrame();
      this.shadowPass = { calls: withShadow.calls - this.pipeline.last.calls, triangles: withShadow.triangles - this.pipeline.last.triangles };
    }
    this.updateLabels();
  }

  /** Render on demand: after a change, while orbiting, and ~8 times a second for the flame flicker (the
   *  kit scene is otherwise static). `continuous` (measurement) renders every frame. */
  dirty = true;
  continuous = new URLSearchParams(location.search).get('continuous') === '1';
  private lastFlicker = 0;
  private readonly loop = (now: number): void => {
    requestAnimationFrame(this.loop);
    const flicker = now - this.lastFlicker > 125;
    if (!(this.dirty || this.continuous || this.controls || flicker)) return;
    if (this.last) { this.frameTimes.push(now - this.last); if (this.frameTimes.length > 300) this.frameTimes.shift(); }
    this.last = now;
    if (flicker) { this.lastFlicker = now; const time = (now - this.t0) / 1000; this.vignette?.tick(time); this.built?.tick?.(time); }
    this.controls?.update();
    this.renderNow();
    this.dirty = false;
  };

  // ------------------------------------------------------------------ state changes
  set(p: Partial<State>): void {
    const prev = this.state;
    this.state = { ...prev, ...p };
    const needsRebuild = p.view !== undefined && p.view !== prev.view || p.c !== undefined && (p.c !== prev.c || this.state.view === 'component') || p.v !== undefined && p.v !== prev.v || p.orbit !== undefined && p.orbit !== prev.orbit;
    if (needsRebuild) { this.rebuild(); return; }
    if (p.palette && p.palette !== prev.palette) this.reg.apply(KIT_PALETTES.find((x) => x.id === p.palette)!);
    if (p.light && p.light !== prev.light) this.lighting.apply(p.light, this.pipeline.renderer, this.bulbMats);
    if (p.door !== undefined) { this.built?.setState?.(p.door); this.lighting.invalidate(); }
    if (p.glow && p.glow !== prev.glow) this.syncBloom();
    if (p.c !== undefined && this.state.view === 'close') this.placeCamera();
    this.dirty = true;
    this.syncPanel();
    this.syncUrl();
  }

  private syncUrl(): void {
    const s = this.state, q = new URLSearchParams(location.search);
    q.set('view', s.view);
    if (s.view === 'component' || s.view === 'close') q.set('c', s.c); else q.delete('c');
    if (s.view === 'component' && s.v) q.set('v', s.v); else q.delete('v');
    if (s.view === 'door') q.set('state', String(s.door)); else q.delete('state');
    q.set('light', s.light); q.set('palette', s.palette); q.set('glow', s.glow);
    history.replaceState(null, '', `${location.pathname}?${q.toString()}`);
  }

  // ------------------------------------------------------------------ labels and markers
  private updateLabels(): void {
    const s = this.state;
    const cam = this.activeCamera;
    const w = this.stage.clientWidth, h = this.stage.clientHeight;
    const items: { x: number; y: number; text?: string; kind?: Anchor['kind'] | 'label' }[] = [];
    const proj = (p: THREE.Vector3): { x: number; y: number } | null => { const v = p.clone().project(cam); if (v.z > 1 || v.z < -1) return null; return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h }; };
    if (s.view === 'top' && this.vignette) {
      // one label per component (gifts grouped), kept inside the stage
      const groups = new Map<string, THREE.Vector3[]>();
      for (const pl of this.vignette.placed) {
        if (['floor', 'ceiling', 'wall-left', 'wall-back', 'wall-right'].includes(pl.id)) continue;
        // one label per kind (gifts grouped; the mantel's small pieces read as one display)
        const label = /^(mantel|candle-mantel|bowl-mantel|gift-mantel|garland|wreath-wall)/.test(pl.id) ? 'Mantel: garland, wreath, display'
          : /^(console|candle$|bowl-console|gift-console)/.test(pl.id) ? 'Console: candle, bowl, shelf gifts'
          : pl.id === 'wreath' ? 'Door wreath' : pl.id === 'door-greenery' ? 'Door greenery'
          : pl.id.startsWith('gift-') ? 'Gifts' : pl.label.replace(/ \(.*\)$/, '');
        // bounds recorded before static batching (batched pieces no longer sit under their component)
        const c = (pl.bounds ?? new THREE.Box3().setFromObject(pl.object)).getCenter(new THREE.Vector3());
        (groups.get(label) ?? groups.set(label, []).get(label)!).push(c);
      }
      for (const [label, pts] of groups) {
        const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
        const at = proj(c); if (at) items.push({ x: Math.min(w - 50, Math.max(50, at.x)), y: at.y, text: label, kind: 'label' });
      }
      // keep labels from overlapping: push a label down until it clears those already placed
      const placedLabels: { x: number; y: number; hw: number }[] = [];
      for (const it of items.filter((i) => i.kind === 'label').sort((a, b) => a.y - b.y)) {
        const hw = (it.text?.length ?? 4) * 3.6 + 8;
        const y0 = it.y;
        for (let k = 1; placedLabels.some((q) => Math.abs(q.x - it.x) < q.hw + hw && Math.abs(q.y - it.y) < 17) && k < 12; k++) it.y = y0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 9;
        placedLabels.push({ x: it.x, y: it.y, hw });
      }
    }
    if (s.markers && (s.view === 'top' || s.view === 'component')) {
      const sources = s.view === 'top' && this.vignette ? this.vignette.placed.map((p) => ({ o: p.object, a: p.anchors })) : this.built ? [{ o: this.built.group, a: this.built.anchors }] : [];
      for (const src of sources) for (const a of src.a) { const at = proj(a.pos.clone().applyMatrix4(src.o.matrixWorld)); if (at) items.push({ ...at, kind: a.kind, text: s.view === 'component' ? a.name : undefined }); }
    }
    const key = JSON.stringify(items.map((i) => [Math.round(i.x), Math.round(i.y), i.text, i.kind]));
    if (key === this.labels.dataset.key) return;
    this.labels.dataset.key = key;
    this.labels.replaceChildren(...items.map((i) => {
      const d = el('div', i.kind === 'label' ? 'kitLabel' : `kitMarker kitMarker-${i.kind}`, i.text ?? '');
      d.style.left = `${i.x}px`; d.style.top = `${i.y}px`;
      return d;
    }));
  }

  // ------------------------------------------------------------------ panel
  private buildPanel(show: boolean): void {
    const inFrame = this.frameMode !== 'portrait';
    const host = inFrame ? this.root : document.body;
    const wrap = inFrame ? el('details', 'kitDrawer') : el('div');
    if (inFrame) { const sum = el('summary', '', 'Review'); wrap.append(sum); }
    wrap.append(this.panel);
    if (show) host.append(wrap);
  }

  syncPanel(): void {
    const s = this.state, p = this.panel;
    const btn = (label: string, on: boolean, fn: () => void, data?: string): HTMLButtonElement => { const b = el('button', on ? 'on' : '', label); b.setAttribute('aria-pressed', String(on)); if (data) b.dataset.k = data; b.addEventListener('click', fn); return b; };
    const row = (title: string, ...kids: HTMLElement[]): HTMLElement => { const r = el('div', 'kitRow'); r.append(el('div', 'kitTitle', title), ...kids); return r; };
    const st = this.stats();
    const views = row('Views',
      btn('Vignette', s.view === 'vignette', () => this.set({ view: 'vignette' }), 'view-vignette'),
      btn('Top-down', s.view === 'top', () => this.set({ view: 'top' }), 'view-top'),
      btn('Door', s.view === 'door', () => this.set({ view: 'door' }), 'view-door'),
      ...CLOSE.map((c) => btn(`Close: ${c}`, s.view === 'close' && s.c === c, () => this.set({ view: 'close', c }), `close-${c}`)));
    const comps = row('Components', ...COMPONENTS.map((c) => btn(c.label, s.view === 'component' && s.c === c.id, () => this.set({ view: 'component', c: c.id, v: '' }), `c-${c.id}`)));
    const def = s.view === 'component' ? componentById(s.c) : undefined;
    const variants = def?.variants ? row('Variants', btn('default', !s.v, () => this.set({ v: '' })), ...Object.keys(def.variants).map((k) => btn(k, s.v === k, () => this.set({ v: k }), `v-${k}`))) : null;
    const doorRow = (s.view === 'door' || s.c === 'doorway') ? row('Door', ...[0, 0.5, 1].map((d) => btn(d === 0 ? 'closed' : d === 1 ? 'open' : 'half', s.door === d, () => this.set({ door: d }), `door-${d}`))) : null;
    const light = row('Lighting', ...LIGHT_PRESETS.map((l) => btn(l, s.light === l, () => this.set({ light: l }), `light-${l}`)));
    const glow = row('Glow', ...GLOW_MODES.map((g) => btn(g, s.glow === g, () => this.set({ glow: g }), `glow-${g}`)));
    const pal = row('Palette', ...KIT_PALETTES.map((x) => btn(x.label, s.palette === x.id, () => this.set({ palette: x.id }), `pal-${x.id}`)));
    const misc = row('Inspect', btn('Orbit', s.orbit, () => this.set({ orbit: !s.orbit }), 'orbit'), btn('Markers', s.markers, () => { this.set({ markers: !s.markers }); this.labels.dataset.key = ''; }, 'markers'));
    const info = el('pre', 'kitStats');
    info.textContent = [
      def ? `${def.label}\n${def.describe}\nslots: ${def.slots.join(', ')}` : '',
      `render ${st.renderW}x${st.renderH}  build ${st.buildMs} ms`,
      `main pass: ${st.calls} calls, ${st.triangles} tris`,
      `static shadow pass (when re-rendered): ${st.shadowCalls} calls, ${st.shadowTris} tris`,
      `geometries ${st.geometries}  textures ${st.textures}  programs ${st.programs}`,
      `foliage: ${st.foliageInstances} fronds, ${st.foliageTris} tris; transparent meshes ${st.transparent}`,
      `glow: ${st.glow} (${st.haloCount} emitters)  shader compile ${st.compileMs} ms`,
    ].filter(Boolean).join('\n');
    const links = el('div', 'kitRow');
    links.innerHTML = '<div class="kitTitle">Regression journeys</div><a href="dev.html?t=detailed">Box journey</a> · <a href="dev.html?t=detailed&prop=lantern">Lantern journey</a>';
    p.replaceChildren(...[views, comps, variants, doorRow, light, glow, pal, misc, info, links].filter((x): x is HTMLElement => !!x));
  }

  stats() {
    const info = this.pipeline.renderer.info;
    let foliageInstances = 0, foliageTris = 0, transparent = 0;
    this.scene.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh && /Fronds$/.test(o.name)) { foliageInstances += im.count; foliageTris += im.count * ((im.geometry.index?.count ?? 0) / 3); }
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if ((o as THREE.Mesh).isMesh && m && !Array.isArray(m) && m.transparent) transparent++;
    });
    return {
      view: this.state.view, c: this.state.c, calls: this.pipeline.last.calls, triangles: this.pipeline.last.triangles,
      shadowCalls: this.shadowPass.calls, shadowTris: this.shadowPass.triangles,
      geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs?.length ?? 0,
      renderW: this.pipeline.view.renderW, renderH: this.pipeline.view.renderH, buildMs: Math.round(this.buildMs),
      foliageInstances, foliageTris, transparent, tracked: this.reg ? this.reg.stats() : null,
      glow: this.state.glow, haloCount: this.halos?.count ?? 0, compileMs: Math.round(this.compileMs),
    };
  }

  private overlay(text: string | null): void {
    let o = this.root.querySelector<HTMLElement>('.overlay');
    if (!o) { o = el('div', 'overlay'); o.setAttribute('role', 'status'); this.root.append(o); }
    o.hidden = !text;
    o.textContent = text ?? '';
  }

  private fail(msg: string): void {
    const o = el('div', 'overlay'); o.setAttribute('role', 'alert');
    o.append(el('h1', '', 'The Christmas kit view could not start'), el('p', 'msg', msg));
    this.root.append(o);
  }
}

const review = new KitReview();
(window as unknown as { __kit: KitReview }).__kit = review;
