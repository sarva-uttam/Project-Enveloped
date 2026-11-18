// Hands demo (development review route, hands.html): first-person and orbit inspection of the reusable hands
// component (src/components/hands) with the box interaction. Demo-only code: the stage, controls, overlays and
// this wiring. Query: ?view=first%20person|front|side|top|orbit  ?clip=<name>  ?panel=0|1  ?chrome=0  ?crisp=0  ?px=360
//
// Body frame = world frame: the eye at the origin looking down -Z (see stage.ts).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Pipeline } from '../../render/pipeline';
import { crispMaterialUniforms, adaptTree } from '../../render/crisp';
import { crispPixelTreatment } from '../../treatments/crisp';
import { detailedTreatment } from '../../treatments/detailed';
import {
  Hands, Measurer, buildClipSet, cloneConfig, playerFor, plainSleeve, INTERACTION_DEFAULT, SKIN_TONES, STYLE_DEFAULT,
  type ClipPlayer, type ClipSet, type FrameMeasure, type InteractionConfig, type SceneFrame,
} from '../../components/hands';
import { Stage } from './stage';
import { Overlays } from './overlays';
import { Panel } from './panel';
import { LocalReference, type RefPose } from './refposes';
import './page.css';

const q = new URLSearchParams(location.search);
const crispOn = q.get('crisp') !== '0';
const canvas = document.createElement('canvas');
canvas.className = 'hpCanvas';
canvas.setAttribute('aria-label', 'Hands demo: first-person view of articulated hands and a test box');
document.body.appendChild(canvas);
const treatment = crispPixelTreatment({ targetWidth: Number(q.get('px') ?? 360) });
const pipeline = new Pipeline(canvas, crispOn ? treatment.renderer : detailedTreatment().renderer);
const crisp = pipeline.crisp ? crispMaterialUniforms(pipeline.crisp.settings) : null;

let config: InteractionConfig = cloneConfig(INTERACTION_DEFAULT);
const stage = new Stage(config);
if (crisp) adaptTree(stage.scene, crisp, () => ({ band: 1, hueKeep: 0.35, outline: 1, detail: 1 }));
const t0 = performance.now();
const hands = new Hands({ crisp });
stage.scene.add(hands.group);
let set: ClipSet = buildClipSet(hands, config);
const buildMs = performance.now() - t0;
let player: ClipPlayer = playerFor(set, q.get('clip') ?? 'fullSequence');
let measurer = new Measurer(hands, config);
const overlays = new Overlays(hands);
stage.scene.add(overlays.group);

// cameras: first person (fixed at the eye) and an orbit inspector
const camera = new THREE.PerspectiveCamera(60, 1, 0.02, 20);
const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = false;
const FOCUS = new THREE.Vector3(0, -0.33, -0.42);
let view = q.get('view') ?? 'first person';
function setView(v: string): void {
  view = v;
  orbit.enabled = v !== 'first person';
  const presets: Record<string, [number, number, number]> = { front: [0.02, -0.16, -1.08], side: [0.78, -0.22, -0.4], top: [0.001, 0.36, -0.41], 'contact right': [0.42, -0.2, -0.22], 'contact left below': [-0.4, -0.4, -0.18] };
  const focus: Record<string, THREE.Vector3> = { 'contact right': new THREE.Vector3(0.11, -0.34, -0.44), 'contact left below': new THREE.Vector3(-0.11, -0.34, -0.44) };
  if (v === 'first person') { camera.position.set(0, 0, 0); camera.lookAt(0, -0.41, -0.43); }
  else if (presets[v]) { camera.position.set(...presets[v]); orbit.target.copy(focus[v] ?? FOCUS); camera.lookAt(orbit.target); }
  else orbit.target.copy(FOCUS);
  fitFov();
  if (orbit.enabled) orbit.update();
}
function fitFov(): void {
  const portrait = camera.aspect < 0.8;
  camera.fov = view === 'first person' ? (portrait ? 78 : 52) : (portrait ? 64 : 42);
  camera.updateProjectionMatrix();
}

// frame loop
let running = true, last = performance.now(), clock = 0, frameNo = 0;
let current: SceneFrame | null = null, lastMeasure: FrameMeasure | null = null;
const frameTimes: number[] = [];
function applyFrame(f: SceneFrame): void {
  current = f;
  hands.apply(f);
  stage.poseBox(f.box.pos, f.box.quat);
}
function measureNow(): FrameMeasure | null {
  if (current) lastMeasure = measurer.measure(current);
  return lastMeasure;
}
function renderOnce(): void {
  if (current) overlays.update(lastMeasure, set.grips, config, current.box);
  pipeline.render(stage.scene, camera);
}
function tick(now: number): void {
  if (!running) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  frameTimes.push(now - last);
  if (frameTimes.length > 600) frameTimes.shift();
  last = now;
  clock += dt;
  applyFrame(player.update(dt));
  // contact measurement is development overhead: only while its overlay or the panel readout is visible
  if (overlays.showContacts || (!panel.root.hidden && frameNo % 8 === 0)) measureNow();
  renderOnce();
  if (frameNo % 3 === 0) syncPanel();
  frameNo++;
  requestAnimationFrame(tick);
}

// panel
/** Event styling lives in the template, not the component: the gingham here is the Christmas template's
 *  sleeve, offered only as an example of passing event styling in. */
const CHRISTMAS_GINGHAM = { base: '#ecdcc0', a: '#a8485a', b: '#7e1f30' };
const look = (skin: keyof typeof SKIN_TONES, length: 'long' | 'rolled' | 'short', pattern: 'gingham' | 'plaid' | 'plain' | 'knit', colour = STYLE_DEFAULT.sleeve.base): void => {
  const plain = plainSleeve(colour, length);
  hands.setStyle({ skin: SKIN_TONES[skin], sleeve: pattern === 'gingham' ? { length, pattern, ...CHRISTMAS_GINGHAM } : { ...plain, pattern } });
  rebuild(config); // the sleeve counts for table and box clearance
};
const actions = {
  play: (n: string) => { player.play(n); },
  togglePause: () => { player.playing = !player.playing; },
  replay: () => { player.reset(player.requested); player.playing = true; },
  reset: () => { player.reset('rest'); player.playing = false; applyFrame(player.update(0)); measureNow(); renderOnce(); },
  seek: (t: number) => { player.playing = false; player.seek(t); applyFrame(player.update(0)); measureNow(); renderOnce(); },
  speed: (x: number) => { player.speed = x; },
  view: (v: string) => { setView(v); renderOnce(); },
  overlay: (k: 'skeleton' | 'contacts', on: boolean) => { if (k === 'skeleton') overlays.showSkeleton = on; else overlays.showContacts = on; measureNow(); renderOnce(); },
  config: (c: InteractionConfig) => scheduleRebuild(c),
  look,
  reference: (p: RefPose) => { player.reset(p.clip); player.playing = false; player.seek(p.at); applyFrame(player.update(0)); measureNow(); renderOnce(); localRef.show(p); },
  referenceFile: (ref: 'A' | 'B', f: File) => localRef.setFile(ref, f),
};
const localRef = new LocalReference();
const panel = new Panel(config, actions, q.has('panel') ? q.get('panel') === '1' : innerWidth > 700);
document.body.append(panel.toggle, panel.root);
if (q.get('chrome') === '0') panel.toggle.hidden = true; // clean captures and recordings
function syncPanel(): void {
  const m = lastMeasure, mm = (x: number): string => (x * 1000).toFixed(1).padStart(5);
  const r = hands.reports;
  panel.sync(player.current.name, player.requested, player.time, player.current.duration, player.playing, player.current.source);
  panel.readout.textContent = [
    m ? `box overlap   ${mm(m.box)} mm   table ${mm(m.table)} mm` : '',
    m ? `digit gaps L  ${m.digitGap.L.map(mm).join(' ')}  palm ${mm(m.palmGap.L)}` : '',
    m ? `digit gaps R  ${m.digitGap.R.map(mm).join(' ')}  palm ${mm(m.palmGap.R)}` : '',
    '              (index middle ring little thumb; mm; <= 2 touching)',
    r ? `IK clamp      twist ${Math.max(r.L.twistClamp, r.R.twistClamp).toFixed(1)} deg  wrist ${Math.max(r.L.wristClamp, r.R.wristClamp).toFixed(1)} deg` : '',
    `grip solve    ${set.grips.R.report.touching.map((x) => (x ? 'y' : 'n')).join('')} (R)  ${set.grips.L.report.touching.map((x) => (x ? 'y' : 'n')).join('')} (L)`,
    `render        ${pipeline.view.renderW}x${pipeline.view.renderH} x${pipeline.view.scale}  ${pipeline.last.calls} calls  ${(pipeline.last.triangles / 1000).toFixed(0)}k tris`,
    `mesh          ${(hands.triangles / 1000).toFixed(1)}k tris, built in ${hands.stats.buildMs.toFixed(0)} ms`,
  ].filter(Boolean).join('\n');
}

// box / grip changes rebuild the clips (grip solve ~0.3 s), keeping the requested clip
let rebuildTimer = 0;
function scheduleRebuild(c: InteractionConfig): void {
  clearTimeout(rebuildTimer);
  rebuildTimer = window.setTimeout(() => rebuild(c), 160);
}
function rebuild(c: InteractionConfig): void {
  config = cloneConfig(c);
  const requested = player.requested, speed = player.speed;
  set = buildClipSet(hands, config);
  stage.setBox(config);
  measurer = new Measurer(hands, config);
  player = playerFor(set, requested);
  player.speed = speed;
  applyFrame(player.update(0));
  measureNow();
  renderOnce();
}

function resize(): void {
  pipeline.resize(innerWidth, innerHeight, devicePixelRatio);
  camera.aspect = innerWidth / innerHeight;
  fitFov();
  if (!running) renderOnce();
}
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { running = false; return; }
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
});
orbit.addEventListener('change', () => { if (!player.playing) renderOnce(); });
resize();
setView(view);
applyFrame(player.update(0));
requestAnimationFrame(tick);

// development / review hooks (scripted checks and the recording)
(window as unknown as { __hands: unknown }).__hands = {
  ready: true, hands, stage, pipeline, camera, buildMs, frameTimes, panel, actions,
  get player() { return player; }, get set() { return set; }, get config() { return config; },
  configure: (c: InteractionConfig) => rebuild(c),
  /** Stop the frame loop and advance the real player by exact steps (recording, scripted checks). */
  freeze: () => { running = false; },
  step: (dt: number) => { applyFrame(player.update(dt)); measureNow(); renderOnce(); },
  measure: () => measureNow(),
  frame: () => current,
  render: () => renderOnce(),
  running: () => running,
  clock: () => clock,
};
