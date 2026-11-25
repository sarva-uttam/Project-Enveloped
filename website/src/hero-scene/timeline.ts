// The Runaway Invitation: one 20-second story as pure functions of time, so the scene can pause, resume, scrub and
// render any moment as a still. Distances are in envelope widths (w). The loop starts and ends on the same closed,
// resting pose; the gentle float has a 5 s period, so 20 s holds exactly four floats and the join is seamless.

export const LOOP = 20;
const FLOAT = 5;

export interface SceneState {
  floatY: number; floatRot: number;      // envelope float (w, deg)
  flap: number;                          // 0 closed … 180 fully open (deg)
  letterY: number; letterX: number;      // letter offset from its resting place inside (w; negative y = up)
  letterRot: number; letterScaleY: number;
  bendL: number; bendR: number;          // curl of the left / right half (radians at the edge)
  world: number;                         // Christmas Magic image on the paper, 0…1
  worldZoom: number;
  glitch: number;                        // 0 … 1 intensity of the object-local glitch
  glitchStep: number;                    // changes every 45 ms while glitching (drives the slice pattern)
  letterOpacity: number;
  shadow: number;                        // envelope shadow scale
}

/** Named phases, for the review scrubber and the report. */
export const PHASES: Array<[number, string]> = [
  [0, 'Closed, floating'], [1.6, 'Flap opens'], [2.6, 'Letter rises two-thirds'], [4.2, 'Glitch'], [4.65, 'Christmas Magic on the paper'],
  [7.65, 'Back to the invitation'], [8.2, 'Rises fully out'], [9.3, 'Looks left, then right'], [10.9, 'Runs away left'],
  [11.75, 'Pause'], [12.9, 'Glitch: back inside'], [14.1, 'Flap closes'], [15.3, 'Rest'],
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out = (x: number) => 1 - Math.pow(1 - x, 3);
const inn = (x: number) => x * x * x;
const softBack = (x: number) => { const c = 0.6; if (x <= 0) return 0; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b)); // 0 → 1 → 0

const TWO_THIRDS = -0.4;   // letter height is 0.6 w, so 0.4 w out is two-thirds
const FULL_OUT = -0.66;

export function stateAt(time: number): SceneState {
  const t = ((time % LOOP) + LOOP) % LOOP;
  const ph = (2 * Math.PI * t) / FLOAT;
  const s: SceneState = {
    floatY: Math.sin(ph) * 0.014, floatRot: Math.sin(ph + 0.8) * 0.7,
    flap: 0, letterY: 0, letterX: 0, letterRot: 0, letterScaleY: 1, bendL: 0, bendR: 0,
    world: 0, worldZoom: 1.04, glitch: 0, glitchStep: 0, letterOpacity: 1, shadow: 1 - Math.sin(ph) * 0.04,
  };

  // Flap: opens 1.6–2.8, closes 14.1–15.3.
  s.flap = 180 * (inOut(seg(t, 1.6, 2.8)) - inOut(seg(t, 14.1, 15.3)));

  // Letter rises two-thirds (2.6–4.2), then fully (8.2–9.3).
  s.letterY = TWO_THIRDS * out(seg(t, 2.6, 4.2)) + (FULL_OUT - TWO_THIRDS) * softBack(seg(t, 8.2, 9.3));

  // The world on the paper: glitch in at 4.2–4.65, hold three seconds, ease back to the invitation 7.65–8.15.
  const g1 = seg(t, 4.2, 4.65);
  // The picture arrives in three steps (no flicker): one bright-to-dark change per glitch.
  s.world = t < 4.2 ? 0 : t < 4.65 ? (g1 < 0.34 ? 0.18 : g1 < 0.67 ? 0.42 : 1) : 1 - inOut(seg(t, 7.65, 8.15));
  s.worldZoom = t < 8.15 ? 1.04 + 0.08 * seg(t, 4.65, 8.15) : 1.04; // resets while hidden, so the loop join is exact
  // While the world shows, the paper flexes a little so the picture visibly follows it.
  const flex = bump(t, 4.65, 7.65);
  s.bendL += 0.16 * flex; s.bendR += 0.16 * flex;
  s.letterRot += Math.sin(seg(t, 4.65, 7.65) * Math.PI * 2) * 1.2;

  // Looks left (9.3–10.1) and right (10.1–10.9): one half curls, the letter tilts that way.
  const lookL = bump(t, 9.3, 10.1), lookR = bump(t, 10.1, 10.9);
  s.bendL += 0.85 * lookL; s.bendR += 0.85 * lookR;
  s.letterRot += -7 * lookL + 7 * lookR;
  s.letterX += -0.03 * lookL + 0.03 * lookR;

  // Runs away: a quick anticipation to the right and a squash, then a dash off to the left.
  const antic = bump(t, 10.9, 11.15);
  s.letterX += 0.035 * antic; s.letterScaleY -= 0.05 * antic; s.letterRot += 4 * antic;
  const dash = inn(seg(t, 11.15, 11.75));
  if (t >= 11.15 && t < 12.9) {
    s.letterX += -1.6 * dash; s.letterY += 0.05 * dash; s.letterRot += -22 * dash;
    s.bendR += 0.35 * dash;
  }
  // Gone during the pause; restored directly inside by a second glitch (12.9–13.35), then settles down (13.35–14.1).
  if (t >= 11.75 && t < 12.9) s.letterOpacity = 0;
  if (t >= 12.9) {
    const g2 = seg(t, 12.9, 13.35);
    s.letterX = 0; s.letterRot = 0; s.bendL = 0; s.bendR = 0; s.world = 0; s.letterScaleY = 1;
    s.letterY = -0.2 * (1 - inOut(seg(t, 13.35, 14.1)));
    s.letterOpacity = t < 13.35 ? (g2 < 0.45 ? 0.35 : g2 < 0.7 ? 0.15 : 1) : 1; // a single blink, then solid
  }

  // Glitch intensity: two short, object-local bursts.
  s.glitch = Math.max(bump(t, 4.2, 4.65), bump(t, 12.9, 13.35));
  s.glitchStep = s.glitch > 0 ? Math.floor(t / 0.045) : 0;
  return s;
}

/** A meaningful single frame for reduced motion: the letter two-thirds out with Christmas Magic on its surface. */
export const STILL_TIME = 6.2;
