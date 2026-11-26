// The Runaway Invitation: one ~19-second story as pure functions of time, so the scene can pause, resume, scrub and
// render any moment as a still. Distances are in envelope widths (w). The stage is empty at the start and at the end
// of the loop: the envelope flies in from the lower right, the letter story plays, the envelope closes and sweeps out
// to the upper right, then a quiet interval. Start and end therefore match exactly.

export const LOOP = 19;

export interface SceneState {
  visible: boolean;                       // envelope on stage at all
  envX: number; envY: number;             // flight offset from the resting place (w)
  envRotZ: number; envRotX: number; envRotY: number; envScale: number; envSquash: number;
  floatY: number; floatRot: number;      // gentle float while resting (w, deg)
  flap: number;                          // 0 closed … 180 fully open (deg)
  sealScale: number;
  letterY: number; letterX: number;      // letter offset from its resting place inside (w; negative y = up)
  letterRot: number; letterScaleY: number;
  bendL: number; bendR: number;          // curl of the left / right half (radians at the edge)
  world: number;                         // Christmas Magic image on the paper, 0…1
  worldZoom: number;
  glitch: number;                        // 0 … 1 intensity of the object-local glitch
  glitchStep: number;                    // changes every 45 ms while glitching (drives the slice pattern)
  letterOpacity: number;
  shadow: number;                        // shadow strength 0…1 (fades when the envelope is in the air)
}

/** Named phases, for the review scrubber and the report. */
export const PHASES: Array<[number, string]> = [
  [0, 'Empty'], [0.6, 'Flies in'], [2.7, 'Flap opens'], [3.5, 'Letter rises two-thirds'], [4.9, 'Glitch'],
  [5.35, 'Christmas Magic on the paper'], [8.35, 'Back to the invitation'], [8.9, 'Rises out'], [9.8, 'Looks left, then right'],
  [11.2, 'Runs away left'], [12.0, 'Pause'], [12.6, 'Glitch: back inside'], [13.7, 'Flap closes'], [14.7, 'Seal settles'],
  [15.0, 'Dips'], [15.35, 'Sweeps out'], [16.7, 'Empty'],
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out = (x: number) => 1 - Math.pow(1 - x, 3);
const inn = (x: number) => x * x * x;
const softBack = (x: number, c = 0.6) => (x <= 0 ? 0 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2));
const bump = (t: number, a: number, b: number) => Math.sin(Math.PI * seg(t, a, b)); // 0 → 1 → 0
const bez = (p: number, a: number, b: number, c: number) => (1 - p) * (1 - p) * a + 2 * (1 - p) * p * b + p * p * c;

// Letter height is 0.5 w: 0.33 w out is two-thirds; 0.55 w clears the envelope's top edge.
const TWO_THIRDS = -0.33;
const FULL_OUT = -0.55;

export function stateAt(time: number): SceneState {
  const t = ((time % LOOP) + LOOP) % LOOP;
  const s: SceneState = {
    visible: t >= 0.6 && t < 16.7, envX: 0, envY: 0, envRotZ: 0, envRotX: 0, envRotY: 0, envScale: 1, envSquash: 1,
    floatY: 0, floatRot: 0, flap: 0, sealScale: 1, letterY: 0, letterX: 0, letterRot: 0, letterScaleY: 1, bendL: 0, bendR: 0,
    world: 0, worldZoom: 1.04, glitch: 0, glitchStep: 0, letterOpacity: 1, shadow: 0,
  };

  // Fly in (0.6–2.4): a curve from the lower right, banking towards the viewer, settling with a small overshoot.
  if (t < 2.4) {
    const u = seg(t, 0.6, 2.4), p = softBack(u, 0.9), e = out(u);
    s.envX = bez(p, 1.35, 0.7, 0); s.envY = bez(p, 0.5, -0.3, 0);
    s.envRotZ = 26 * (1 - e) - 2.5 * Math.sin(Math.PI * seg(t, 1.9, 2.4));
    s.envRotY = -42 * (1 - e);
    s.envRotX = 16 * Math.sin(Math.PI * u) + 4 * Math.sin(u * Math.PI * 3) * (1 - u); // bank, with a little flutter
    s.envScale = 0.7 + 0.3 * e;
  }
  // Fly out (15.0–16.7): an anticipation dip, then an accelerating sweep to the upper right with follow-through.
  const dip = bump(t, 15.0, 15.35);
  s.envY += 0.035 * dip; s.envSquash = 1 - 0.035 * dip;
  if (t >= 15.35) {
    const q = Math.pow(seg(t, 15.35, 16.7), 2.2), u = seg(t, 15.35, 16.7);
    s.envX = bez(q, 0, 0.22, 1.35); s.envY = bez(q, 0, -0.06, -0.95);
    s.envRotZ = -22 * q + 4 * Math.sin(Math.PI * seg(t, 15.35, 15.8)); // the body lags, then leads into the turn
    s.envRotY = -34 * q;
    s.envRotX = -12 * Math.sin(Math.PI * u) + 3 * Math.sin(u * Math.PI * 4) * u;
    s.envScale = 1 - 0.28 * q;
  }

  // Float only while resting on stage, fading in after arrival and out before leaving.
  const rest = seg(t, 2.2, 2.9) * (1 - seg(t, 14.8, 15.1));
  const ph = (2 * Math.PI * (t - 2.4)) / 5;
  s.floatY = Math.sin(ph) * 0.014 * rest; s.floatRot = Math.sin(ph + 0.8) * 0.7 * rest;
  const air = Math.min(1, Math.hypot(s.envX, s.envY * 1.4) * 1.6);
  s.shadow = s.visible ? (1 - air) * (1 - Math.sin(ph) * 0.04 * rest) : 0;

  // Flap: opens 2.7–3.7, closes 13.7–14.7; then the seal presses down and settles.
  s.flap = 180 * (inOut(seg(t, 2.7, 3.7)) - inOut(seg(t, 13.7, 14.7)));
  s.sealScale = 1 + 0.08 * bump(t, 14.7, 14.85) - 0.04 * bump(t, 14.85, 15.0);

  // Letter rises two-thirds (3.5–4.9), then out (8.9–9.8).
  s.letterY = TWO_THIRDS * out(seg(t, 3.5, 4.9)) + (FULL_OUT - TWO_THIRDS) * softBack(seg(t, 8.9, 9.8));

  // The world on the paper: glitch in (three steps, no flicker), hold three seconds, ease back.
  const g1 = seg(t, 4.9, 5.35);
  s.world = t < 4.9 ? 0 : t < 5.35 ? (g1 < 0.34 ? 0.18 : g1 < 0.67 ? 0.42 : 1) : 1 - inOut(seg(t, 8.35, 8.85));
  s.worldZoom = t < 8.85 ? 1.04 + 0.08 * seg(t, 5.35, 8.85) : 1.04;
  const flex = bump(t, 5.35, 8.35);
  s.bendL += 0.16 * flex; s.bendR += 0.16 * flex;
  s.letterRot += Math.sin(seg(t, 5.35, 8.35) * Math.PI * 2) * 1.2;

  // Looks left (9.8–10.5) and right (10.5–11.2).
  const lookL = bump(t, 9.8, 10.5), lookR = bump(t, 10.5, 11.2);
  s.bendL += 0.85 * lookL; s.bendR += 0.85 * lookR;
  s.letterRot += -7 * lookL + 7 * lookR;
  s.letterX += -0.03 * lookL + 0.03 * lookR;

  // Runs away: anticipation to the right, then a dash off to the left.
  const antic = bump(t, 11.2, 11.45);
  s.letterX += 0.035 * antic; s.letterScaleY -= 0.05 * antic; s.letterRot += 4 * antic;
  if (t >= 11.45 && t < 12.6) {
    const dash = inn(seg(t, 11.45, 12.0));
    s.letterX += -1.6 * dash; s.letterY += 0.05 * dash; s.letterRot += -22 * dash; s.bendR += 0.35 * dash;
  }
  if (t >= 12.0 && t < 12.6) s.letterOpacity = 0;
  // Restored directly inside by a second glitch (single blink), then settles down.
  if (t >= 12.6) {
    const g2 = seg(t, 12.6, 13.05);
    s.letterX = 0; s.letterRot = 0; s.bendL = 0; s.bendR = 0; s.world = 0; s.letterScaleY = 1;
    s.letterY = -0.17 * (1 - inOut(seg(t, 13.05, 13.7)));
    s.letterOpacity = t < 13.05 ? (g2 < 0.45 ? 0.35 : g2 < 0.7 ? 0.15 : 1) : 1;
  }

  // Off stage, hold the arrival pose so the empty start and empty end are the same state.
  if (!s.visible) { s.envX = 1.35; s.envY = 0.5; s.envRotZ = 26; s.envRotY = -42; s.envRotX = 0; s.envScale = 0.7; s.envSquash = 1; }

  s.glitch = Math.max(bump(t, 4.9, 5.35), bump(t, 12.6, 13.05));
  s.glitchStep = s.glitch > 0 ? Math.floor(t / 0.045) : 0;
  return s;
}

/** The meaningful still (reduced motion, and the markup's own default): envelope open, Christmas Magic visible. */
export const STILL_TIME = 7.0;

