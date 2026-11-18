// Christmas room 08: the eight-reference environment demo's review route (christmas-room-08.html; built only by
// `npm run build:review`). Free exploration for owner review and camera planning, not a guest experience:
//   WASD / arrow keys walk, Q / E turn, mouse drag looks; touch: joystick (top-left toggle) and drag to look.
//   Keys 1-8 jump to the eight reference-matched views (development aid); P toggles the planning panel.
//   ?panel=1   open the development panel (camera planning, pose capture, marker and trigger)
//   ?w=270|360 internal art width (default 360)    ?frame=fill fill the window (phones default)
// The faint magical circle at point 2 (in front of the fireplace) marks where the main action will begin; its
// trigger fires once per run. The main action does not exist yet: this route records a placeholder action-start
// event, shows it in the panel and fades the marker, and exploration continues.
import * as THREE from 'three';
import { applyFrame, detectFrameMode } from '../../app/frame';
import { ART_WIDTHS, DEFAULT_ART_WIDTH, RoomScene8 } from './scene';
import { WalkController } from './controls';
import { REFERENCE_VIEWS, START } from './layout';
import { COLLIDERS } from './nav';
import { ActionMarker } from './marker';
import { ActionTrigger, type ActionStartEvent } from '../../components/action-trigger/trigger';
import { DEFAULT_MARKER, DEFAULT_SETTINGS, dirOf, parsePlanning, serialisePlanning, store, type CapturedPose, type MarkerSettings, type PlanningSettings } from './planning';
import { PlanningPanel } from './panel';
import './page.css';

const q = new URLSearchParams(location.search);
const app = document.getElementById('app')!;
const frameMode = detectFrameMode(true);
const artWidth = ART_WIDTHS.includes(Number(q.get('w')) as 270 | 360) ? Number(q.get('w')) : DEFAULT_ART_WIDTH;

const canvas = document.createElement('canvas');
canvas.className = 'c8Canvas';
// the temporary joystick toggle: icon only, with an accessible name (no visible wording), inside the safe area
const toggle = document.createElement('button');
toggle.type = 'button'; toggle.className = 'c8Toggle';
toggle.innerHTML = '<svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" shape-rendering="crispEdges"><rect x="3" y="11" width="10" height="3" fill="currentColor"/><rect x="7" y="5" width="2" height="6" fill="currentColor"/><rect x="5" y="1" width="6" height="5" fill="currentColor"/><rect x="6" y="2" width="2" height="2" fill="#fff6dc"/></svg>';
const joystick = document.createElement('div'); joystick.className = 'c8Joy';
const knob = document.createElement('div'); knob.className = 'c8Knob'; joystick.append(knob);
const err = document.createElement('div'); err.className = 'c8Error'; err.hidden = true;
app.append(canvas, joystick, toggle, err);

let joyOn = matchMedia('(hover: none), (pointer: coarse)').matches;
const syncToggle = (): void => {
  joystick.hidden = !joyOn;
  toggle.setAttribute('aria-pressed', String(joyOn));
  toggle.setAttribute('aria-label', joyOn ? 'Hide walking joystick' : 'Show walking joystick');
};
toggle.addEventListener('click', () => { joyOn = !joyOn; syncToggle(); });
syncToggle();

let room: RoomScene8;
try { room = new RoomScene8(canvas, artWidth); }
catch (e) { err.hidden = false; err.textContent = 'This room could not start (WebGL unavailable).'; throw e; }
const walker = new WalkController(room.camera, START);
walker.attach(canvas, joystick, knob, () => joyOn);

// ------------------------------------------------------------------ camera-planning settings and poses
const saved = store.load();
let settings: PlanningSettings = saved?.settings ?? { ...DEFAULT_SETTINGS };
let markerCfg: MarkerSettings = saved?.marker ?? { ...DEFAULT_MARKER };
let poses: CapturedPose[] = saved?.poses ?? [];
let storageOk = true;
const persist = (): void => { storageOk = store.save({ settings, marker: markerCfg, poses }); };
const applySettings = (s: PlanningSettings): void => {
  settings = s;
  walker.settings = s;
  room.camera.fov = s.fov; room.camera.updateProjectionMatrix();
  walker.apply();
  persist();
};

// ------------------------------------------------------------------ point 2: the action marker and trigger
const marker = new ActionMarker(markerCfg);
room.scene.add(marker.group);
const trigger = new ActionTrigger({ x: markerCfg.x, z: markerCfg.z, radius: markerCfg.radius });
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const syncReduced = (): void => { marker.reducedMotion = reduced.matches; };
reduced.addEventListener?.('change', syncReduced);
syncReduced();
const applyMarker = (m: MarkerSettings): void => {
  markerCfg = m;
  marker.configure(m);
  trigger.area = { x: m.x, z: m.z, radius: m.radius };
  persist();
};
/** Placeholder response (Part 1): record the event and fade the marker; exploration continues unchanged. */
const actionLog: (ActionStartEvent & { placeholder: true })[] = [];
let time = 0;
trigger.onStart((e) => {
  actionLog.push({ ...e, placeholder: true });
  marker.fadeOut(time);
  window.dispatchEvent(new CustomEvent('c8:action-start', { detail: e }));
});
const rearm = (): void => { trigger.reset(); marker.reset(); };

const resize = (): void => {
  const scale = applyFrame(app, frameMode);
  room.resize(app.clientWidth, app.clientHeight, (window.devicePixelRatio || 1) * scale);
  frame();
};

// ------------------------------------------------------------------ loop (pauses while the tab is hidden)
let last = 0, raf = 0, frozen = false;
const frameTimes: number[] = [];
function frame(): void { room.render(); }
function loop(now: number): void {
  raf = requestAnimationFrame(loop);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  if (last) { frameTimes.push(now - last); if (frameTimes.length > 240) frameTimes.shift(); }
  last = now;
  if (frozen) return;
  time += dt;
  walker.update(dt);
  trigger.check(walker.pos[0], walker.pos[1]);
  marker.update(time);
  room.tick(time);
  frame();
}
function start(): void { if (!raf) { last = 0; raf = requestAnimationFrame(loop); } }
function stop(): void { cancelAnimationFrame(raf); raf = 0; }
document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
window.addEventListener('resize', resize);
window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select, .c8Panel')) return;
  const n = Number(e.key);
  if (n >= 1 && n <= 8) view(n - 1);
  if (e.key === 'p' || e.key === 'P') togglePanel();
});
applySettings(settings);
resize();
start();

function view(i: number): void { walker.lookAt(REFERENCE_VIEWS[i]); room.tick(time); frame(); }

function capturePose(): CapturedPose {
  const c = room.camera;
  const p: CapturedPose = { n: poses.length + 1, pos: [c.position.x, c.position.y, c.position.z], yaw: walker.yaw, pitch: walker.pitch, dir: dirOf(walker.yaw, walker.pitch), fov: c.fov };
  poses = [...poses, p];
  persist();
  return p;
}
const renumber = (list: CapturedPose[]): CapturedPose[] => list.map((p, i) => ({ ...p, n: i + 1 }));
const importJson = (text: string): void => { const f = parsePlanning(text); poses = f.poses; applyMarker(f.marker); applySettings(f.settings); };

// ------------------------------------------------------------------ development panel (?panel=1, or P)
let panel: PlanningPanel | null = null;
function togglePanel(open = !panel || panel.root.hidden): void {
  if (!panel) {
    panel = new PlanningPanel({
      settings: () => settings,
      setSettings: applySettings,
      marker: () => markerCfg,
      setMarker: applyMarker,
      poses: () => poses,
      capture: () => { capturePose(); },
      deletePose: (n) => { poses = renumber(poses.filter((p) => p.n !== n)); persist(); },
      goToPose: (n) => {
        const p = poses.find((x) => x.n === n); if (!p) return;
        applySettings({ ...settings, fov: p.fov });
        walker.lookAt({ pos: p.pos, look: [p.pos[0] + p.dir[0], p.pos[1] + p.dir[1], p.pos[2] + p.dir[2]], label: '', ref: '' });
        frame();
      },
      clearPoses: () => { poses = []; persist(); },
      resetPosition: () => { walker.lookAt(START); frame(); },
      restoreDefaults: () => { applySettings({ ...DEFAULT_SETTINGS }); applyMarker({ ...DEFAULT_MARKER }); },
      exportJson: () => serialisePlanning({ settings, marker: markerCfg, poses }),
      importJson: (text) => { try { importJson(text); return null; } catch (e) { return (e as Error).message; } },
      showBounds: (on) => { marker.bounds.visible = on; frame(); },
      rearm,
      status: () => {
        const s = room.stats(), f = [...frameTimes].sort((a, b) => a - b), pct = (x: number): number => f[Math.min(f.length - 1, Math.floor(f.length * x))] ?? 0;
        const lastE = actionLog[actionLog.length - 1];
        return [
          `trigger: ${trigger.armed ? 'armed' : 'activated'}${lastE ? ` (placeholder action-start #${lastE.n}, ${lastE.source})` : ''}`,
          `marker: ${marker.active ? 'shown' : 'faded'}${marker.reducedMotion ? ', reduced motion (static)' : ''}`,
          `pos ${walker.pos.map((v) => v.toFixed(2)).join(', ')} eye ${room.camera.position.y.toFixed(2)} yaw ${((walker.yaw * 180) / Math.PI).toFixed(0)}`,
          `storage: ${storageOk ? 'saved locally' : 'unavailable (settings last this visit only)'}`,
          `render ${s.renderW}x${s.renderH} x${s.scale}  calls ${s.calls}  frame p50 ${pct(0.5).toFixed(0)} ms`,
        ].join('\n');
      },
    });
    (frameMode === 'portrait' ? document.body : app).append(panel.root);
    setInterval(() => panel?.tick(), 500);
  }
  panel.root.hidden = !open;
}
if (q.get('panel') === '1') togglePanel(true);

// ------------------------------------------------------------------ hooks for scripted checks and captures
const exp = {
  room, walker, frameTimes, artWidth, views: REFERENCE_VIEWS.map((v) => `${v.ref}: ${v.label}`), colliders: COLLIDERS.length,
  marker, trigger, actionLog,
  view,
  clock: (): number => time,
  running: (): boolean => raf !== 0,
  freeze(t: number): void { frozen = true; time = t; marker.update(t); room.tick(t); frame(); },
  unfreeze(): void { frozen = false; },
  /** Advance the walker with an explicit input for `seconds` in 1/60 s steps (collision and trigger as in play). */
  step(input: { forward?: number; strafe?: number; turn?: number }, seconds: number): void {
    const n = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < n; i++) {
      walker.step({ forward: input.forward ?? 0, strafe: input.strafe ?? 0, turn: input.turn ?? 0 }, 1 / 60);
      time += 1 / 60;
      trigger.check(walker.pos[0], walker.pos[1]);
      marker.update(time);
    }
    frame();
  },
  look(dYaw: number, dPitch: number): void { walker.look(dYaw, dPitch); frame(); },
  pose: (): { pos: number[]; yaw: number; pitch: number; eye: number; fov: number } => ({ pos: [...walker.pos], yaw: walker.yaw, pitch: walker.pitch, eye: room.camera.position.y, fov: room.camera.fov }),
  joystickVisible: (): boolean => joyOn,
  settings: (): PlanningSettings => settings,
  setSettings: applySettings,
  setMarker: applyMarker,
  poses: (): CapturedPose[] => poses,
  capturePose,
  exportJson: (): string => serialisePlanning({ settings, marker: markerCfg, poses }),
  importJson,
  rearm,
  togglePanel,
  panel: (): PlanningPanel | null => panel,
  ready: true,
};
(window as unknown as { __demo: typeof exp; __THREE: typeof THREE }).__demo = exp;
