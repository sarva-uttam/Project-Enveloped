// Christmas room 08: demo-only exploration controls (the repository has no free-navigation mechanics to reuse;
// guest experiences are directed, so this lives only on the demo's review route).
//   Desktop: WASD or arrow keys walk and strafe (Q / E turn); drag with the mouse to look.
//   Touch:   the joystick (bottom left, shown with the top-left toggle) walks; drag anywhere else to look.
// Each pointer gets one role when it goes down (joystick or look), so two fingers never fight. Held keys and
// the joystick are released when the window loses focus or the tab is hidden. Movement goes through nav.ts
// (collision, sliding, sub-steps); the eye stays at standing height; the camera never rolls.
import * as THREE from 'three';
import { move, type XZ } from './nav';
import { WALK, type Pose } from './layout';
import { DEFAULT_SETTINGS, type PlanningSettings } from './planning';

export interface MoveInput { forward: number; strafe: number; turn: number }

export class WalkController {
  pos: XZ;
  yaw = 0;
  pitch = 0;
  /** Development views may lift the camera (ceiling, overhead); cleared as soon as the walker moves. */
  heightOverride: number | null = null;
  private readonly keys = new Set<string>();
  private joy: MoveInput = { forward: 0, strafe: 0, turn: 0 };
  private joyPointer: number | null = null;
  private lookPointers = new Map<number, { x: number; y: number }>();
  /** Live camera-planning settings (speed, look sensitivity, eye height, bob); the panel edits this object. */
  settings: PlanningSettings = { ...DEFAULT_SETTINGS };
  /** When false (an action has taken the camera) every input is ignored and nothing stays held. */
  private on = true;
  /** Distance walked (m) and current walking speed fraction, for the optional footstep bob. */
  private walked = 0;
  private speedFrac = 0;
  private release: () => void = () => {};

  constructor(readonly camera: THREE.PerspectiveCamera, start: Pose) {
    this.pos = [start.pos[0], start.pos[2]];
    this.lookAt(start);
  }

  /** Face a pose's target from its position (development views and the start). */
  lookAt(p: Pose, lift = false): void {
    this.pos = [p.pos[0], p.pos[2]];
    const dx = p.look[0] - p.pos[0], dy = p.look[1] - p.pos[1], dz = p.look[2] - p.pos[2];
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    this.heightOverride = lift || Math.abs(p.pos[1] - WALK.eye) > 0.01 ? p.pos[1] : null;
    this.apply();
  }

  /** Advance by dt seconds with an explicit input (scripted checks and the recording use this directly). */
  step(input: MoveInput, dt: number): void {
    this.yaw -= input.turn * WALK.turn * dt;
    const f = Math.max(-1, Math.min(1, input.forward)), s = Math.max(-1, Math.min(1, input.strafe));
    const mag = Math.min(1, Math.hypot(f, s));
    if (mag > 0.001) {
      const k = (this.settings.speed * dt * mag) / Math.hypot(f, s);
      // forward is -z at yaw 0; strafe right is +x
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      const before = this.pos;
      this.pos = move(this.pos, (fx * f + rx * s) * k, (fz * f + rz * s) * k);
      const moved = Math.hypot(this.pos[0] - before[0], this.pos[1] - before[1]);
      this.walked += moved;
      this.speedFrac = Math.min(1, moved / Math.max(1e-6, this.settings.speed * dt));
      this.heightOverride = null;
    } else this.speedFrac = 0;
    this.apply();
  }

  /** Look by an angle (radians), pitch clamped. */
  look(dYaw: number, dPitch: number): void {
    if (!this.on) return;
    this.yaw -= dYaw;
    this.pitch = Math.max(-WALK.pitchMax, Math.min(WALK.pitchMax, this.pitch - dPitch));
    this.apply();
  }

  /** Per-frame update from the live inputs. */
  update(dt: number): void {
    if (!this.on) { this.apply(); return; }
    const k = (code: string): number => (this.keys.has(code) ? 1 : 0);
    const kb: MoveInput = {
      forward: k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown'),
      strafe: k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'),
      turn: k('KeyE') - k('KeyQ'),
    };
    this.step({ forward: kb.forward + this.joy.forward, strafe: kb.strafe + this.joy.strafe, turn: kb.turn }, dt);
  }

  apply(): void {
    // the optional footstep bob (0 by default for planning): two steps per 1.4 m, scaled by walking speed
    const bob = this.settings.bob * this.speedFrac * Math.abs(Math.sin((this.walked / 0.7) * Math.PI));
    this.camera.position.set(this.pos[0], (this.heightOverride ?? this.settings.eye) + bob, this.pos[1]);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  get moving(): boolean { return this.keys.size > 0 || this.joyPointer !== null; }

  /** Enable or disable all input (disabling releases every held key, the joystick and look drags). */
  get enabled(): boolean { return this.on; }
  set enabled(v: boolean) { if (!v) this.release(); this.on = v; }

  // ---------------------------------------------------------------- DOM wiring
  attach(canvas: HTMLElement, joystick: HTMLElement, knob: HTMLElement, joystickVisible: () => boolean): () => void {
    const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const onKey = (e: KeyboardEvent, down: boolean): void => {
      if (!MOVE_KEYS.includes(e.code)) return;
      // typing or adjusting a control in the development panel must not move the camera
      const tgt = e.target as HTMLElement | null;
      if (down && tgt && tgt.closest && tgt.closest('input, select, textarea, [contenteditable], .c8Panel')) return;
      if (down && !this.on) return;
      e.preventDefault(); // arrows must not scroll the page
      if (down) this.keys.add(e.code); else this.keys.delete(e.code);
    };
    const kd = (e: KeyboardEvent): void => onKey(e, true), ku = (e: KeyboardEvent): void => onKey(e, false);
    const release = (): void => { this.keys.clear(); this.joyPointer = null; this.joy = { forward: 0, strafe: 0, turn: 0 }; this.lookPointers.clear(); knob.style.transform = ''; };
    this.release = release;
    const joyRect = (): DOMRect => joystick.getBoundingClientRect();
    const setJoy = (x: number, y: number): void => {
      const r = joyRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
      let dx = (x - cx) / R, dy = (y - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      const dead = 0.12, mm = Math.min(1, Math.hypot(dx, dy)), scale = mm < dead ? 0 : (mm - dead) / (1 - dead) / (mm || 1);
      this.joy = { forward: -dy * scale, strafe: dx * scale, turn: 0 };
      knob.style.transform = `translate(${dx * R * 0.55}px, ${dy * R * 0.55}px)`;
    };
    const down = (e: PointerEvent): void => {
      if (!this.on) return;
      const r = joyRect(), inJoy = joystickVisible() && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (inJoy && this.joyPointer === null) { this.joyPointer = e.pointerId; setJoy(e.clientX, e.clientY); }
      else this.lookPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { (e.target as HTMLElement).setPointerCapture(e.pointerId); } catch { /* capture is a convenience: a pointer the browser no longer tracks cannot be captured */ }
      e.preventDefault();
    };
    const moveP = (e: PointerEvent): void => {
      if (e.pointerId === this.joyPointer) { setJoy(e.clientX, e.clientY); return; }
      const last = this.lookPointers.get(e.pointerId); if (!last) return;
      const k = e.pointerType === 'mouse' ? 0.0045 : 0.0065;
      this.look((e.clientX - last.x) * k * this.settings.lookH, (e.clientY - last.y) * k * this.settings.lookV);
      this.lookPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    };
    const up = (e: PointerEvent): void => {
      if (e.pointerId === this.joyPointer) { this.joyPointer = null; this.joy = { forward: 0, strafe: 0, turn: 0 }; knob.style.transform = ''; }
      this.lookPointers.delete(e.pointerId);
    };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
    for (const el of [canvas, joystick]) { el.addEventListener('pointerdown', down); el.addEventListener('pointermove', moveP); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up); }
    return release;
  }
}
