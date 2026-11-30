// Where the studio's data comes from. Production: nowhere yet (no sign-in or backend is configured), so the studio
// shows only real device-saved designs and honest empty states. Development: main.ts registers the sample data from
// ./demo-data.ts, and visiting /account?demo=1 turns on a clearly labelled review demonstration for this tab.
// The production build never imports demo-data.ts (checked by e2e/account-review.mjs against dist/).
import type { StudioProfile, StudioProject, StudioSettings } from './model';

export interface StudioDemo {
  profile: StudioProfile;
  projects: StudioProject[];
  settings: StudioSettings;
}

const FLAG = 'enveloped.dev.accountDemo';
let demo: StudioDemo | null = null;

/** Development only: called from main.ts inside `import.meta.env.DEV`. */
export function registerDemo(d: StudioDemo): void { demo = d; }

export function demoAvailable(): boolean { return demo !== null; }

/** Reads ?demo=1 / ?demo=0 on account pages and remembers the choice for this browser tab. */
export function syncDemoFlag(query: URLSearchParams): void {
  if (!demo) return;
  const q = query.get('demo');
  try {
    if (q === '1') sessionStorage.setItem(FLAG, '1');
    if (q === '0') sessionStorage.removeItem(FLAG);
  } catch { /* storage blocked: the demo simply stays off */ }
}

/** The active sample data, or null when the demo is off or unavailable (always null in production). */
export function activeDemo(): StudioDemo | null {
  if (!demo) return null;
  try { return sessionStorage.getItem(FLAG) === '1' ? demo : null; } catch { return null; }
}

/** Demo profile edits live in memory only and are lost on reload. */
export function updateDemoProfile(next: StudioProfile): void {
  if (demo) demo = { ...demo, profile: next };
}
