// Christmas room 08: camera-planning settings and captured poses (step 2 of the environment workflow, used to
// plan step 3's directed journey). Pure data: validation, local persistence (failures are tolerated: private
// windows, blocked storage, quota) and JSON export/import. Captured poses are references for planning, not
// stops in any journey.

export interface PlanningSettings {
  /** Walking speed (m/s). */
  speed: number;
  /** Look sensitivity multipliers (1 = default) for horizontal and vertical dragging. */
  lookH: number;
  lookV: number;
  /** Standing eye height (m). */
  eye: number;
  /** Vertical field of view (degrees). */
  fov: number;
  /** Footstep bob amplitude (m); 0 = off (the planning default). */
  bob: number;
}

export interface MarkerSettings {
  /** Floor position of the action marker (x, z, m), its radius (m), brightness and effect intensity (0..1). */
  x: number; z: number; radius: number; brightness: number; intensity: number;
}

export interface CapturedPose {
  /** 1-based capture number (order is preserved). */
  n: number;
  /** Camera position (x, y, z) in room metres. */
  pos: [number, number, number];
  /** Viewing orientation: yaw and pitch (radians; yaw 0 looks along -z) and the unit view direction. */
  yaw: number;
  pitch: number;
  dir: [number, number, number];
  /** Vertical field of view (degrees). */
  fov: number;
  note?: string;
}

export interface PlanningFile {
  kind: 'christmas-room-08/camera-planning';
  version: 1;
  settings: PlanningSettings;
  marker: MarkerSettings;
  poses: CapturedPose[];
}

/** Ranges for every adjustable value [min, max, step] (the panel's sliders use them; imports are clamped). */
export const RANGES: Record<keyof PlanningSettings, [number, number, number]> = {
  speed: [0.4, 2.5, 0.05],
  lookH: [0.3, 2.5, 0.05],
  lookV: [0.3, 2.5, 0.05],
  // between a short adult's and a tall adult's eye; the door head (2.1 m) and porch eaves stay well clear
  eye: [1.1, 1.85, 0.01],
  fov: [50, 95, 1],
  bob: [0, 0.04, 0.002],
};
export const MARKER_RANGES: Record<keyof MarkerSettings, [number, number, number]> = {
  x: [-1.2, 1.2, 0.01], z: [-4.6, -3.0, 0.01], radius: [0.25, 0.8, 0.01], brightness: [0, 1, 0.01], intensity: [0, 1, 0.01],
};

export const DEFAULT_SETTINGS: PlanningSettings = { speed: 1.3, lookH: 1, lookV: 1, eye: 1.6, fov: 84, bob: 0 };
/** Point 2 of the owner's annotated floor plan: in front of the fireplace, on its centre line (see layout.ts). */
export const DEFAULT_MARKER: MarkerSettings = { x: 0, z: -4.0, radius: 0.46, brightness: 0.55, intensity: 0.5 };

const KEY = 'c8.cameraPlanning.v1';
const clamp = (v: number, [lo, hi]: [number, number, number]): number => Math.min(hi, Math.max(lo, v));
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function cleanSettings(s: Partial<Record<keyof PlanningSettings, unknown>>): PlanningSettings {
  const out = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(RANGES) as (keyof PlanningSettings)[]) if (num(s[k])) out[k] = clamp(s[k] as number, RANGES[k]);
  return out;
}
export function cleanMarker(s: Partial<Record<keyof MarkerSettings, unknown>>): MarkerSettings {
  const out = { ...DEFAULT_MARKER };
  for (const k of Object.keys(MARKER_RANGES) as (keyof MarkerSettings)[]) if (num(s[k])) out[k] = clamp(s[k] as number, MARKER_RANGES[k]);
  return out;
}
function cleanPose(p: unknown, n: number): CapturedPose | null {
  if (!p || typeof p !== 'object') return null;
  const o = p as Record<string, unknown>;
  const v3 = (a: unknown): a is [number, number, number] => Array.isArray(a) && a.length === 3 && a.every(num);
  if (!v3(o.pos) || !num(o.yaw) || !num(o.pitch) || !num(o.fov)) return null;
  const dir = v3(o.dir) ? o.dir : dirOf(o.yaw, o.pitch);
  return { n, pos: o.pos, yaw: o.yaw, pitch: o.pitch, dir, fov: clamp(o.fov, RANGES.fov), ...(typeof o.note === 'string' ? { note: o.note.slice(0, 200) } : {}) };
}

/** Unit view direction for a yaw/pitch (yaw 0 looks along -z, positive yaw turns left). */
export function dirOf(yaw: number, pitch: number): [number, number, number] {
  return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
}

/** Parse a planning file; throws with a readable message when it is not one. Invalid poses are dropped and
 *  the rest renumbered in their original order; values are clamped to the ranges. */
export function parsePlanning(text: string): PlanningFile {
  let o: unknown;
  try { o = JSON.parse(text); } catch { throw new Error('Not valid JSON.'); }
  if (!o || typeof o !== 'object') throw new Error('Expected a JSON object.');
  const r = o as Record<string, unknown>;
  if (r.kind !== 'christmas-room-08/camera-planning') throw new Error('Not a camera-planning file for this demo.');
  const raw = Array.isArray(r.poses) ? r.poses : [];
  const poses: CapturedPose[] = [];
  for (const p of raw) { const c = cleanPose(p, poses.length + 1); if (c) poses.push(c); }
  return { kind: 'christmas-room-08/camera-planning', version: 1, settings: cleanSettings((r.settings ?? {}) as Record<string, unknown>), marker: cleanMarker((r.marker ?? {}) as Record<string, unknown>), poses };
}

export function serialisePlanning(f: Omit<PlanningFile, 'kind' | 'version'>): string {
  return JSON.stringify({ kind: 'christmas-room-08/camera-planning', version: 1, ...f }, null, 2);
}

/** Local persistence that never throws (false or null when storage is unavailable). */
export const store = {
  load(): PlanningFile | null {
    try { const t = window.localStorage.getItem(KEY); return t ? parsePlanning(t) : null; } catch { return null; }
  },
  save(f: Omit<PlanningFile, 'kind' | 'version'>): boolean {
    try { window.localStorage.setItem(KEY, serialisePlanning(f)); return true; } catch { return false; }
  },
  clear(): boolean {
    try { window.localStorage.removeItem(KEY); return true; } catch { return false; }
  },
};
