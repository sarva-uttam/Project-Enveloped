// One running comparison scene for a given configuration: renderer, world, prop, hands and journey.
// Switching treatment disposes this object and builds a new one; switching palette recolours in place.
import * as THREE from 'three';
import { type InvitationConfig, paletteById } from '../config/template';
import { makeTreatment } from '../treatments';
import type { Treatment } from '../treatments/types';
import { Registry } from '../render/registry';
import { Pipeline } from '../render/pipeline';
import { Kit } from '../scene/kit';
import { buildRoom } from '../scene/room';
import { makeProp, type HeldProp, type PropId } from '../props';
import { TABLE, supportHeight } from '../scene/plan';
import { ReferenceArms } from '../hands/arms';
import { Journey, type JourneyEvent, type Phase } from '../scene/journey';
import { cameraFor, carrierFor, detailsOpacity, handsFor, shoulderWorld, bodyFrame, tableField, swayTargets, Sway, gripSettleTarget, type CameraPose, type SettledGrips } from '../scene/director';
import type { ContactField, Side } from '../hands/rig';
import { FramingProbe, type ArmFraming } from '../hands/framing';
import type { ChristmasSet } from '../christmas/journey';
import { KIT_STYLE, CRISP_KIT_STYLE, type ChristmasStyle } from '../christmas/style';
import { crispPixelTreatment } from '../treatments/crisp';
import { adaptTree, crispMaterialUniforms, inkLayer, type CrispMaterialUniforms, type CrispSettings } from '../render/crisp';
import { CardFace } from '../render/card';
import type { LightPreset } from '../christmas/lighting';
import type { GlowMode } from '../christmas/glow';
import { InvitationBox } from '../props/box';
import { PROP } from '../scene/plan';
import { revealState, cardFlightPose, readingPose, type RevealState } from '../props/reveal';
import type { Pose } from '../props/types';

/** Which set the shared journey runs in: the Stage 1 test room (comparison fixture) or the Christmas
 *  camera/reveal demonstration (review proposal). */
export type DesignId = 'test-room' | 'christmas';
export interface DesignOptions { light?: LightPreset; glow?: GlowMode; style?: ChristmasStyle; crisp?: Partial<CrispSettings> }
/** Everything that places the journey at one moment (switching treatment rebuilds the scene and restores
 *  this exactly, so the camera and hands are where they were). */
export interface Moment { phase: Phase; t: number; idle: number; sway: [number, number, number, number] }
/** Builds the Christmas set (loaded on demand by the Christmas route only, so the comparison page does not
 *  carry the Christmas kit in its bundle). */
export type SetFactory = (kit: Kit, scene: THREE.Scene, reg: Registry, renderer: THREE.WebGLRenderer, text: InvitationConfig['text']) => ChristmasSet;

/** Reading panel state for this frame (designs with a card reveal): opacity of the HTML panel over the
 *  settled 3D card, how far it has unfolded from the card's size to the full reading size, and whether it
 *  is the settled reading view (scrollable, Close enabled). */
export interface ReaderFrame { panel: number; unfold: number; reading: boolean }
export interface FrameInfo { phase: Phase; t: number; details: number; fade: number; tapBeat: boolean; reader: ReaderFrame | null }
/** Where the reading panel's card-sized state sits on screen (normalised device coordinates). */
export interface ReadingRect { cx: number; cy: number; w: number; h: number }

export class Experience {
  readonly treatment: Treatment;
  readonly pipeline: Pipeline;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(60, 1, 0.02, 40);
  readonly reg: Registry;
  readonly kit: Kit;
  /** The one prop instance of this scene (box or lantern), kept through every ownership change. */
  readonly prop: HeldProp;
  readonly journey: Journey;
  /** Carries the prop while the hands own it. */
  readonly carrier = new THREE.Group();
  /** Owns the prop while it is on the table. */
  readonly tableAnchor = new THREE.Group();
  arms: ReferenceArms | null = null;
  reduced = false;
  /** Inspection mode (dev route only): the journey pose is not applied to the camera. */
  inspect = false;
  private elapsedIdle = 0;
  /** Idle-sway weights (camera at await beats, box during the held reveal). */
  readonly sway = { camera: new Sway(), hold: new Sway() };
  lastCam: CameraPose | null = null;
  readonly listeners: ((e: JourneyEvent) => void)[] = [];
  private readonly field: ContactField;

  /** The Christmas demonstration's set (room, lights, camera route), or null in the Stage 1 test room. */
  readonly set: ChristmasSet | null = null;

  readonly design: DesignId;
  /** Christmas styling treatment (null in the Stage 1 test room). */
  readonly style: ChristmasStyle | null;
  /** Crisp Pixel material controls shared by every adapted material (null otherwise). */
  readonly crispUniforms: CrispMaterialUniforms | null = null;
  /** Crisp Pixel: the invitation's lettering drawn at full resolution (null otherwise). */
  ink: THREE.Mesh | null = null;

  constructor(readonly canvas: HTMLCanvasElement, public config: InvitationConfig, readonly propId: PropId = 'box', makeSet?: SetFactory, designOpts: DesignOptions = {}) {
    this.design = makeSet ? 'christmas' : 'test-room';
    this.style = makeSet ? designOpts.style ?? 'detailed' : null;
    const crisp = this.style === 'crisp';
    this.treatment = crisp ? crispPixelTreatment(designOpts.crisp) : makeTreatment(makeSet ? 'detailed' : config.treatment);
    this.pipeline = new Pipeline(canvas, this.treatment.renderer);
    this.reg = new Registry(paletteById(config.paletteId));
    this.kit = new Kit(this.treatment, this.reg, makeSet ? (crisp ? CRISP_KIT_STYLE : KIT_STYLE) : {});
    this.reg.onPalette((p) => { this.scene.background = new THREE.Color(p.sky); });
    if (makeSet) this.set = makeSet(this.kit, this.scene, this.reg, this.pipeline.renderer, config.text);
    else {
      this.treatment.lights(this.scene, this.reg, this.pipeline.renderer);
      buildRoom(this.kit, this.scene);
    }
    this.carrier.name = 'carrier';
    this.tableAnchor.name = 'tableAnchor';
    this.scene.add(this.carrier, this.tableAnchor);
    this.prop = makeProp(this.set ? 'box' : propId, this.kit, config.text, this.set?.staging);
    this.journey = this.set ? new Journey({ ...this.prop.staging.durations, ...this.set.durations }, { arrival: true }) : new Journey(this.prop.staging.durations);
    this.tableAnchor.add(this.prop.root);
    this.placeOnTable();
    this.scene.add(this.camera);
    const support = this.set?.field ?? tableField;
    this.field = (p, r) => Math.max(this.prop.field(p, r), support(p, r));
    this.set?.dress(designOpts.light ?? 'evening', designOpts.glow ?? 'halo', crisp ? 'stepped' : 'soft');
    if (crisp && this.pipeline.crisp) {
      this.crispUniforms = crispMaterialUniforms(this.pipeline.crisp.settings);
      this.adaptCrisp(this.scene);
      // simplification: the rug's ivory fringe tassels are a row of sub-pixel sticks at this resolution
      this.scene.traverse((o) => { if (o.name === 'rugFringe') o.visible = false; });
      // three's PCF rotates its samples with per-pixel noise: at this resolution the noise reads as speckle
      // along every shadow edge. Radius 0 keeps the hardware 2x2 comparison only (a clean edge the bands step).
      if (this.set) this.set.lighting.key.shadow.radius = 0;
      const card = this.prop.root.getObjectByName('card') as THREE.Mesh | undefined;
      if (card) {
        const face = new CardFace(1024, 655, false, config.text, 'ink', this.prop.staging.reveal ? 'christmas' : 'classic');
        face.texture.colorSpace = THREE.NoColorSpace; // drawn and output as sRGB values, like the upscaled image
        this.reg.texture(face.texture);
        this.ink = inkLayer(card, face.texture, this.pipeline.crisp);
        this.reg.material(this.ink.material as THREE.Material);
        this.reg.onPalette((p) => face.draw(p));
      }
    }
  }

  /** Crisp Pixel: stepped lighting, hue keeping, flattened grain and outline flags for every lit material. */
  private adaptCrisp(root: THREE.Object3D): void {
    const u = this.crispUniforms, s = this.pipeline.crisp?.settings;
    if (!u || !s) return;
    adaptTree(root, u, (m) => {
      const slot = this.reg.slotOf(m), pattern = !!m.userData.pattern;
      if (slot === 'foliage') return { band: 1, hueKeep: s.foliageHueKeep, outline: 0, detail: s.detail * 0.7 };
      // large planes lit by point lights (walls, panels, ceiling, floor): softer steps, no bullseye rings
      const large = slot === 'wall' || slot === 'panel' || slot === 'floor';
      return { band: large ? s.largeBand : 1, hueKeep: s.hueKeep, outline: 1, detail: pattern ? s.detail : 1 };
    });
  }

  /** The journey moment, exactly (see Moment). */
  moment(): Moment {
    const j = this.journey, c = this.sway.camera, h = this.sway.hold;
    return { phase: j.phase, t: j.t, idle: this.elapsedIdle, sway: [c.x, c.v, h.x, h.v] };
  }
  /** After seeking to the moment's phase and time: restore the idle clock and sway (camera breathing,
   *  held-box sway) so the camera and hands match the moment exactly. */
  restoreMoment(m: Moment): void {
    if (this.journey.phase !== m.phase || Math.abs(this.journey.t - m.t) > 1e-6) return;
    this.elapsedIdle = m.idle;
    [this.sway.camera.x, this.sway.camera.v, this.sway.hold.x, this.sway.hold.v] = m.sway;
  }

  async attachHands(buf: ArrayBuffer): Promise<void> {
    this.arms = await ReferenceArms.fromBuffer(buf, this.kit);
    this.scene.add(this.arms.group);
    this.adaptCrisp(this.arms.group);
    this.arms.group.visible = false;
    this.settleGrips();
    this.framing = new FramingProbe(this.arms.group);
  }

  private framing: FramingProbe | null = null;
  /** Which parts of the arms the camera sees right now (call after pose()). */
  armFraming(margin = 0): Record<'R' | 'L', ArmFraming> | null {
    if (!this.arms?.group.visible || !this.framing) return null;
    return this.framing.measure(this.camera, margin);
  }

  /**
   * First-use preparation, run behind the loading screen: render one frame with every object visible
   * (the hands are hidden until the hand beat) so all shader programs, including the shadow-pass and
   * skinned variants, are compiled and every texture is uploaded now rather than on the frame where an
   * object first appears (a stall at the start of the hand beat otherwise).
   */
  warmUp(): number {
    const t0 = performance.now();
    const arms = this.arms?.group;
    const was = arms?.visible ?? false;
    if (arms) arms.visible = true;
    // Crisp Pixel renders the scene into its internal target (no tone mapping, linear output): compile the
    // programs for that target, not the canvas, or every material is compiled twice
    const r = this.pipeline.renderer, crisp = this.pipeline.crisp;
    if (crisp) r.setRenderTarget(crisp.scene);
    r.compile(this.scene, this.camera);
    if (crisp) r.setRenderTarget(null);
    this.pose();
    if (arms) arms.visible = true;
    this.render();
    if (arms) arms.visible = was;
    return performance.now() - t0;
  }

  /** Settled grip per holding hand: solved once against the prop on its support, held relative to it. */
  grips: SettledGrips | null = null;
  /** Palm-supported carry: the support grip (palms under the base), solved against the prop alone at its
   *  presentation pose. */
  supportGrips: SettledGrips | null = null;
  readonly gripPenetration = { R: -1, L: -1, supportR: -1, supportL: -1 };
  settleGrips(): void {
    if (!this.arms) return;
    this.prop.root.updateMatrixWorld(true);
    const body = bodyFrame(cameraFor('grip', 0, 1, false, 0, 0, this.prop.staging));
    const grips = {} as SettledGrips;
    for (const side of [1, -1] as Side[]) {
      const spec = this.prop.grips[String(side) as '1' | '-1'];
      if (!spec) continue;
      const r = this.arms.arm(side).settleGrip(shoulderWorld(body, side), gripSettleTarget(this.prop, spec, side, body), this.field, this.prop.root.matrixWorld, spec.settle);
      grips[String(side) as '1' | '-1'] = { wristLocal: r.wristLocal, pose: r.pose };
      this.gripPenetration[side > 0 ? 'R' : 'L'] = r.penetration;
    }
    this.grips = grips;
    const palm = this.prop.staging.palm;
    if (palm) {
      // solve the support grip with the prop at its presentation pose (where it is carried), against the
      // prop alone (the console is far below by then); the result is kept relative to the prop
      const root = this.prop.root, parent = root.parent!, pos = root.position.clone(), q = root.quaternion.clone();
      this.scene.attach(root);
      root.position.copy(this.prop.staging.hold.pos); root.quaternion.copy(this.prop.staging.hold.q); root.updateMatrixWorld(true);
      const pbody = bodyFrame(cameraFor('reveal', 0, 0, false, 0, 0, this.prop.staging));
      const support = {} as SettledGrips;
      for (const side of [1, -1] as Side[]) {
        const r = this.arms.arm(side).settleGrip(shoulderWorld(pbody, side), gripSettleTarget(this.prop, palm.support, side, pbody), this.prop.field, root.matrixWorld, palm.support.settle);
        support[String(side) as '1' | '-1'] = { wristLocal: r.wristLocal, pose: r.pose };
        this.gripPenetration[side > 0 ? 'supportR' : 'supportL'] = r.penetration;
      }
      this.supportGrips = support;
      parent.attach(root); root.position.copy(pos); root.quaternion.copy(q); root.updateMatrixWorld(true);
    }
  }

  /** Card reveal (designs whose staging has a reveal preset): the reading panel's card-sized rectangle on
   *  screen, set by the page from the reader's layout. */
  readingRect: ReadingRect = { cx: 0, cy: 0.02, w: 1.8, h: 0.5 };
  lastReveal: RevealState | null = null;
  private readonly cardFrom: Pose = { pos: new THREE.Vector3(), q: new THREE.Quaternion() };
  private readonly cardTo: Pose = { pos: new THREE.Vector3(), q: new THREE.Quaternion() };
  private readonly cardAt: Pose = { pos: new THREE.Vector3(), q: new THREE.Quaternion() };
  private static readonly CARD_AXIS = new THREE.Vector3(0, 0, 1);

  /** Pose the lid and the card for the reveal preset; returns the reading panel state. */
  private applyReveal(): ReaderFrame | null {
    const preset = this.prop.staging.reveal, box = this.prop;
    if (!preset || !(box instanceof InvitationBox)) return null;
    const j = this.journey, st = revealState(preset, j.phase, j.k, this.reduced);
    this.lastReveal = st;
    box.setLid(st.lid);
    box.poseCard(st.lift, st.tilt);
    box.root.updateMatrixWorld(true);
    if (st.flight > 0) {
      // from where the card stands risen in the box to the reading view, then back into the box's frame
      box.card.matrixWorld.decompose(this.cardFrom.pos, this.cardFrom.q, new THREE.Vector3());
      readingPose(this.camera, this.readingRect, PROP.card, this.cardTo);
      cardFlightPose(preset, st, this.cardFrom, this.cardTo, Experience.CARD_AXIS, this.cardAt);
      const inv = box.root.matrixWorld.clone().invert();
      const m = new THREE.Matrix4().compose(this.cardAt.pos, this.cardAt.q, new THREE.Vector3(1, 1, 1)).premultiply(inv);
      m.decompose(box.card.position, box.card.quaternion, new THREE.Vector3());
      box.card.updateMatrixWorld(true);
    }
    box.card.visible = st.card3d;
    // approaching the reading view the card is evenly lit (its own printed colours, no scene shading), so
    // it matches the HTML panel it hands over to; in the box it is lit like everything else
    const face = box.cardMesh.material as THREE.MeshStandardMaterial;
    if (face.emissive) {
      if (face.emissiveMap !== face.map) { face.emissiveMap = face.map; face.needsUpdate = true; }
      const w = THREE.MathUtils.smoothstep(st.flight, 0.5, 1);
      face.color.setScalar(1 - w); face.emissive.setScalar(w);
    }
    if (this.ink) {
      // the full-resolution lettering draws without depth test: only while the face is toward the camera
      const n = new THREE.Vector3(0, 1, 0).transformDirection(box.card.matrixWorld);
      const toCam = this.camera.position.clone().sub(box.card.getWorldPosition(new THREE.Vector3()));
      this.ink.visible = st.card3d && n.dot(toCam) > 0;
    }
    return { panel: st.panel, unfold: st.unfold, reading: j.phase === 'awaitPlace' };
  }

  /** Put the prop back on the table at its authored rest pose (replay). */
  private placeOnTable(): void {
    const tp = this.prop.staging.rest;
    this.tableAnchor.attach(this.prop.root);
    this.prop.root.position.copy(tp.pos);
    this.prop.root.quaternion.copy(tp.q);
    this.prop.root.updateMatrixWorld(true);
  }

  setPalette(id: string): void {
    this.config = { ...this.config, paletteId: id };
    this.reg.apply(paletteById(id));
  }

  tap(): JourneyEvent[] { const ev = this.journey.tap(); this.handle(ev); return ev; }

  replay(): void {
    this.handle(this.journey.reset());
    this.placeOnTable();
    this.prop.animate('intro', 0, 0);
    this.elapsedIdle = 0;
    this.lastPlacement = null;
    this.sway.camera.reset();
    this.sway.hold.reset();
  }

  /** Advance unpaused time. */
  advance(dt: number): void {
    this.elapsedIdle += dt;
    this.handle(this.journey.advance(dt));
    const st = swayTargets(this.journey.phase, this.reduced);
    this.sway.camera.step(st.camera, dt);
    this.sway.hold.step(st.hold, dt);
  }

  private handle(ev: JourneyEvent[]): void {
    for (const e of ev) {
      if (e.type === 'attach') {
        // carrier starts exactly at the prop's world transform, so ownership changes nothing visible
        this.prop.root.updateMatrixWorld(true);
        this.prop.root.getWorldPosition(this.carrier.position);
        this.prop.root.getWorldQuaternion(this.carrier.quaternion);
        this.carrier.updateMatrixWorld(true);
        this.carrier.attach(this.prop.root);
      } else if (e.type === 'detach') {
        // the placement ends exactly on the support before the table takes the prop: the carrier is only
        // posed per rendered frame, so the last posed frame can fall just short of the phase end (prop a
        // few mm above the table), and a replayed seek never posed it at all (the lantern was left at its
        // start spot). Set the carrier to the placement's end pose first.
        const end = carrierFor('place', 1, this.elapsedIdle, 0, this.prop.staging);
        this.carrier.position.copy(end.pos);
        this.carrier.quaternion.copy(end.q);
        this.carrier.updateMatrixWorld(true);
        this.prop.root.updateMatrixWorld(true);
        this.lastPlacement = this.measureSupport();
        this.tableAnchor.attach(this.prop.root);
      }
      for (const fn of this.listeners) fn(e);
    }
  }

  /** Support check at the moment the hands hand the prop to the table (before the fingers open): gap
   *  between the prop's base and the surface under it (runner or bare wood) (m, 0 = resting on it, < 0 = sunk into it), and whether its
   *  base is over the table. */
  lastPlacement: { gap: number; onTable: boolean; tilt: number } | null = null;
  measureSupport(): { gap: number; onTable: boolean; tilt: number } {
    const p = this.prop.root.getWorldPosition(new THREE.Vector3());
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.prop.root.getWorldQuaternion(new THREE.Quaternion()));
    const set = this.set;
    const onTable = set ? set.onSupport(p.x, p.z) : Math.abs(p.x - TABLE.x) < TABLE.w / 2 - 0.05 && Math.abs(p.z - TABLE.z) < TABLE.d / 2 - 0.05;
    return { gap: p.y - (set ? set.supportHeight(p.x, p.z) : supportHeight(p.x, p.z)), onTable, tilt: THREE.MathUtils.radToDeg(up.angleTo(new THREE.Vector3(0, 1, 0))) };
  }

  /** Pose everything for the current journey state. */
  pose(): FrameInfo {
    const j = this.journey;
    const st = this.prop.staging;
    const cam = (this.set && this.set.camera(j.phase, j.t, this.reduced, j.durations)) || cameraFor(j.phase, j.t, j.k, this.reduced, this.elapsedIdle, this.sway.camera.x, st);
    this.set?.update(j.phase, j.k, this.elapsedIdle);
    this.lastCam = cam;
    if (!this.inspect) {
      this.camera.position.copy(cam.pos);
      this.camera.lookAt(cam.look);
    }
    if (j.owner === 'hands') {
      const c = carrierFor(j.phase, j.k, this.elapsedIdle, this.sway.hold.x, st);
      this.carrier.position.copy(c.pos);
      this.carrier.quaternion.copy(c.q);
    }
    this.carrier.updateMatrixWorld(true);
    this.tableAnchor.updateMatrixWorld(true);
    this.camera.updateMatrixWorld();
    const reader = this.prop.staging.reveal ? this.applyReveal() : (this.prop.animate(j.phase, j.k, this.elapsedIdle), null);
    this.prop.root.updateMatrixWorld(true);
    if (this.arms) {
      // Christmas: the hands finish withdrawing early in the (longer) withdraw beat while the camera keeps
      // settling into the closing view
      const hk = this.set && j.phase === 'withdraw' ? Math.min(1, j.t / this.set.handWithdraw) : j.k;
      const h = handsFor(j.phase, hk, cam, this.prop, this.elapsedIdle, this.reduced, this.grips, this.supportGrips);
      this.arms.group.visible = h.visible;
      if (h.visible && h.targets) {
        const body = bodyFrame(cam);
        for (const side of [1, -1] as Side[]) {
          const t = h.targets[String(side) as '1' | '-1'];
          this.arms.solve(side, shoulderWorld(body, side), t, this.field, j.owner === 'hands' ? this.prop.root.matrixWorld : undefined);
          // measured, not corrected: contact quality for diagnostics and the review checks
          const a = this.arms.arm(side);
          a.lastPenetration = a.penetration(this.field);
        }
      }
    }
    return { phase: j.phase, t: j.t, details: reader ? 0 : detailsOpacity(j.phase, j.t, j.k), fade: cam.fade, tapBeat: j.phase === 'intro' || j.phase === 'awaitPickup' || j.phase === 'awaitPlace', reader };
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    this.pipeline.resize(cssW, cssH, dpr);
    const aspect = cssW / cssH;
    this.camera.aspect = aspect;
    // keep at least ~40 degrees horizontally on tall phone screens (same rule for every treatment)
    const minH = (40 * Math.PI) / 180;
    const vfov = Math.min(80, Math.max(60, (2 * Math.atan(Math.tan(minH / 2) / aspect) * 180) / Math.PI));
    this.camera.fov = vfov;
    this.camera.updateProjectionMatrix();
  }

  render(): void {
    this.set?.beforeRender(this.camera, this.journey.phase, this.pipeline.view.renderH);
    this.pipeline.render(this.scene, this.camera);
  }

  /** Diagnostics for the dev route and review capture. */
  stats(): Record<string, number | string> {
    const r = this.reg.stats();
    const info = this.pipeline.renderer.info;
    return {
      treatment: this.treatment.id, style: this.style ?? '', calls: this.pipeline.last.calls, triangles: this.pipeline.last.triangles,
      geometries: info.memory.geometries, textures: info.memory.textures, trackedMaterials: r.materials,
      programs: info.programs?.length ?? 0, handTriangles: this.arms?.triangles ?? 0,
      renderW: this.pipeline.view.renderW, renderH: this.pipeline.view.renderH, scale: this.pipeline.view.scale,
      penR: this.arms ? +(this.arms.right.lastPenetration * 1000).toFixed(2) : -1,
      penL: this.arms ? +(this.arms.left.lastPenetration * 1000).toFixed(2) : -1,
      reachR: this.arms ? +this.arms.right.lastReach.toFixed(3) : -1,
      reachL: this.arms ? +this.arms.left.lastReach.toFixed(3) : -1,
    };
  }

  dispose(): void {
    this.listeners.length = 0;
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) this.reg.geometry(m.geometry);
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => this.reg.material(x));
    });
    this.scene.environment = null;
    this.set?.dispose();
    this.reg.dispose();
    this.scene.clear();
    this.pipeline.dispose();
  }
}
