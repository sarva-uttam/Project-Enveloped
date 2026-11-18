// Christmas room 08: the development panel for owner exploration and camera planning (?panel=1, or P).
// Labelled controls for walking speed, look sensitivity (horizontal and vertical), eye height, field of view and
// footstep bob; reset to the start; numbered pose capture; JSON export and import; restore defaults; the action
// marker's settings and the trigger's status. DOM only: main.ts supplies the callbacks.
import { MARKER_RANGES, RANGES, type CapturedPose, type MarkerSettings, type PlanningSettings } from './planning';

export interface PanelHooks {
  settings(): PlanningSettings;
  setSettings(s: PlanningSettings): void;
  marker(): MarkerSettings;
  setMarker(m: MarkerSettings): void;
  poses(): CapturedPose[];
  capture(): void;
  deletePose(n: number): void;
  goToPose(n: number): void;
  clearPoses(): void;
  resetPosition(): void;
  restoreDefaults(): void;
  exportJson(): string;
  importJson(text: string): string | null; // null = ok, else an error message
  showBounds(on: boolean): void;
  rearm(): void;
  status(): string;
}

const LABELS: Record<keyof PlanningSettings, [string, string]> = {
  speed: ['Walking speed', 'm/s'], lookH: ['Look sensitivity, horizontal', 'x'], lookV: ['Look sensitivity, vertical', 'x'],
  eye: ['Standing eye height', 'm'], fov: ['Field of view (vertical)', 'deg'], bob: ['Footstep bob (0 = off)', 'm'],
};
const MLABELS: Record<keyof MarkerSettings, [string, string]> = {
  x: ['Marker across (x)', 'm'], z: ['Marker depth (z)', 'm'], radius: ['Marker / trigger radius', 'm'], brightness: ['Marker brightness', ''], intensity: ['Sparkle intensity', ''],
};

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text) e.textContent = text;
  return e;
};

export class PlanningPanel {
  readonly root = el('aside', { class: 'c8Panel', 'aria-label': 'Exploration and camera-planning controls (development)' });
  private readonly sliders = new Map<string, [HTMLInputElement, HTMLOutputElement, (v: number) => string]>();
  private readonly poseList = el('ol', { class: 'c8Poses' });
  private readonly msg = el('p', { class: 'c8Msg', role: 'status' });
  private readonly statusOut = el('pre');
  private readonly io = el('textarea', { rows: '5', 'aria-label': 'Camera-planning JSON (export / paste to import)', spellcheck: 'false' });

  constructor(private readonly h: PanelHooks) {
    // pointer and wheel events never reach the canvas (separate element); keys are filtered by the controller
    const head = el('div', { class: 'c8Head' });
    const collapse = el('button', { type: 'button', 'aria-expanded': 'true' }, 'Collapse');
    collapse.addEventListener('click', () => { const c = this.root.classList.toggle('c8Collapsed'); collapse.textContent = c ? 'Expand' : 'Collapse'; collapse.setAttribute('aria-expanded', String(!c)); });
    head.append(el('h2', {}, 'Camera planning (development)'), collapse);
    this.root.append(head);
    const s = h.settings();
    for (const k of Object.keys(RANGES) as (keyof PlanningSettings)[]) this.root.append(this.slider(`s.${k}`, LABELS[k][0], LABELS[k][1], RANGES[k], s[k], (v) => h.setSettings({ ...h.settings(), [k]: v })));
    this.root.append(this.button('Reset to starting position', () => { h.resetPosition(); this.say('Back at the start.'); }));
    this.root.append(this.button('Restore default settings', () => { h.restoreDefaults(); this.refresh(); this.say('Defaults restored.'); }));
    this.root.append(el('h2', {}, 'Captured camera poses'));
    this.root.append(this.button('Capture pose', () => { h.capture(); this.refresh(); this.say(`Pose ${h.poses().length} captured.`); }));
    this.root.append(this.poseList);
    this.root.append(this.button('Clear all poses', () => { h.clearPoses(); this.refresh(); this.say('Poses cleared.'); }));
    this.root.append(el('h2', {}, 'Export / import (JSON)'));
    this.root.append(this.button('Export to box and download', () => {
      const t = h.exportJson();
      this.io.value = t;
      try {
        const a = el('a', { href: URL.createObjectURL(new Blob([t], { type: 'application/json' })), download: 'christmas-room-08-camera-planning.json' });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } catch { /* the text box still holds the export */ }
      this.say('Exported (also in the box below).');
    }));
    this.root.append(this.io);
    this.root.append(this.button('Import from box', () => this.doImport(this.io.value)));
    const file = el('input', { type: 'file', accept: 'application/json,.json', 'aria-label': 'Import camera-planning JSON file' });
    file.addEventListener('change', async () => { const f = file.files?.[0]; if (f) this.doImport(await f.text()); file.value = ''; });
    const fl = el('label', { class: 'c8File' }, 'Import file: '); fl.append(file); this.root.append(fl);
    this.root.append(el('h2', {}, 'Action marker and trigger (point 2)'));
    const m = h.marker();
    for (const k of Object.keys(MARKER_RANGES) as (keyof MarkerSettings)[]) this.root.append(this.slider(`m.${k}`, MLABELS[k][0], MLABELS[k][1], MARKER_RANGES[k], m[k], (v) => h.setMarker({ ...h.marker(), [k]: v })));
    const bl = el('label', { class: 'c8Check' }); const bc = el('input', { type: 'checkbox' }); bc.addEventListener('change', () => h.showBounds(bc.checked)); bl.append(bc, ' Show trigger boundary'); this.root.append(bl);
    this.root.append(this.button('Re-arm trigger and marker', () => { h.rearm(); this.say('Trigger re-armed.'); }));
    this.root.append(this.statusOut, this.msg);
    this.refresh();
  }

  private say(t: string): void { this.msg.textContent = t; }

  private doImport(text: string): void {
    const err = this.h.importJson(text);
    this.refresh();
    this.say(err ? `Import failed: ${err}` : `Imported ${this.h.poses().length} poses and settings.`);
  }

  private button(label: string, fn: () => void): HTMLButtonElement {
    const b = el('button', { type: 'button' }, label);
    b.addEventListener('click', fn);
    return b;
  }

  private slider(key: string, label: string, unit: string, [lo, hi, step]: [number, number, number], value: number, set: (v: number) => void): HTMLElement {
    const id = `c8-${key.replace('.', '-')}`;
    const wrap = el('div', { class: 'c8Slider' });
    const lab = el('label', { for: id }, label);
    const inp = el('input', { id, type: 'range', min: String(lo), max: String(hi), step: String(step), value: String(value) });
    const out = el('output', { for: id });
    const fmt = (v: number): string => `${v.toFixed(step < 0.01 ? 3 : step < 1 ? 2 : 0)}${unit ? ` ${unit}` : ''}`;
    out.textContent = fmt(value);
    inp.addEventListener('input', () => { const v = Number(inp.value); out.textContent = fmt(v); set(v); });
    wrap.append(lab, inp, out);
    this.sliders.set(key, [inp, out, fmt]);
    return wrap;
  }

  /** Re-read every value (after import, defaults or capture). */
  refresh(): void {
    const s = this.h.settings(), m = this.h.marker();
    for (const [key, [inp, out, fmt]] of this.sliders) {
      const [g, k] = key.split('.');
      const v = g === 's' ? s[k as keyof PlanningSettings] : m[k as keyof MarkerSettings];
      inp.value = String(v);
      out.textContent = fmt(v);
    }
    this.poseList.replaceChildren(...this.h.poses().map((p) => {
      const li = el('li');
      li.append(`${p.n}: (${p.pos.map((v) => v.toFixed(2)).join(', ')}) yaw ${((p.yaw * 180) / Math.PI).toFixed(0)} pitch ${((p.pitch * 180) / Math.PI).toFixed(0)} fov ${p.fov.toFixed(0)} `);
      const go = this.button('Go', () => this.h.goToPose(p.n)); go.setAttribute('aria-label', `Go to pose ${p.n}`);
      const del = this.button('Delete', () => { this.h.deletePose(p.n); this.refresh(); }); del.setAttribute('aria-label', `Delete pose ${p.n}`);
      li.append(go, del);
      return li;
    }));
    this.statusOut.textContent = this.h.status();
  }

  /** Update the live status line only. */
  tick(): void { this.statusOut.textContent = this.h.status(); }
}
