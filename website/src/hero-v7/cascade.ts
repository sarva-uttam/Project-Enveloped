// The impact cascade (prototype v7). The final layout is applied once, at the moment of impact; each block below the
// headline is then drawn back at its old place with a transform and falls into its real (final) place. Nothing is
// translated down and then given the same space again: the space exists in the layout from the impact frame on, and
// the transforms only animate from the old visual position to zero.
//
// The fall is a small deterministic simulation (fixed 1/240 s steps): gravity, a floor at each block's final place,
// a low bounce that dies out, and contact between neighbours — a block released a moment
// later is pushed by the one above it if that one catches up, so blocks never overlap (a brick-like chain). Each block
// tilts slightly while falling (struck button about its left end), levels out just before landing, and makes a small
// counter-swing after touching down.
const STEP = 1 / 240;
/** Seconds the struck button takes to fall when nothing slows it (sets gravity from the distance). */
export const FALL_TIME = 0.56;
const RESTITUTION = 0.16;
const SETTLE_V = 18; // px/s: below this after a landing the block is at rest
const LEVEL_DIST = 140; // px above its resting place where a falling block starts levelling out

export interface CascadeBlock {
  el: HTMLElement;
  /** Seconds after impact before this block is released (a slight stagger). */
  delay: number;
  /** Peak tilt in degrees (sign = direction). */
  tilt: number;
  /** Pivot as CSS transform-origin, e.g. '4% 50%'. */
  origin: string;
}

interface Body { y: number; v: number; landedAt: number; rest: boolean }
interface Geo { left: number; right: number; height: number; ox: number; oy: number; gapBelow: number }

export interface Cascade {
  before(): number[]; after(before: number[]): void; render(dt: number, skip?: HTMLElement | null): void; clear(skip?: HTMLElement | null): void;
  deltas(): number[]; duration(): number; done(dt: number): boolean;
}

export function createCascade(blocks: CascadeBlock[]): Cascade {
  let deltas: number[] = blocks.map(() => 0);
  let geo: Geo[] = [];
  let bodies: Body[] = [], simT = 0, g = 2000;
  const landedEvent = new Set<number>();

  const tiltAt = (i: number, dt: number) => {
    const b = bodies[i], d = dt - blocks[i].delay;
    if (d <= 0) return 0;
    if (b.landedAt < 0) {
      const onset = 1 - Math.pow(1 - Math.min(1, d / 0.12), 3);
      const level = Math.min(1, -b.y / LEVEL_DIST);   // levels out over the last stretch, so it lands flat
      return blocks[i].tilt * onset * level;
    }
    const s2 = dt - b.landedAt;                       // a small counter-swing after touching down, then level
    return s2 > 0.36 ? 0 : -blocks[i].tilt * 0.28 * Math.sin((Math.PI * s2) / 0.36) * (1 - s2 / 0.36);
  };
  // How far a tilted block's lower edge dips below its level position (whole width: conservative, so even its
  // outline never reaches the block underneath).
  const dip = (i: number, rot: number) => {
    const a = (rot * Math.PI) / 180, me = geo[i];
    return Math.max(0, (me.left - me.ox) * Math.sin(a), (me.right - me.ox) * Math.sin(a)) + (me.height - me.oy) * (Math.cos(a) - 1);
  };
  function reset() { bodies = deltas.map((d) => ({ y: d, v: 0, landedAt: -1, rest: d === 0 })); simT = 0; }
  function step() {
    simT += STEP;
    bodies.forEach((b, i) => {
      if (b.rest || simT < blocks[i].delay) return;
      b.v += g * STEP; b.y += b.v * STEP;
      if (b.y >= 0) {                                  // the block's own resting surface (its final place)
        b.y = 0;
        if (b.landedAt < 0) b.landedAt = simT;
        b.v = -b.v * RESTITUTION;
        if (Math.abs(b.v) < SETTLE_V) { b.v = 0; b.rest = true; }
      }
    });
    // Contact: a block never rises into, or is overtaken by, the one above it (it is pushed instead).
    for (let i = 1; i < bodies.length; i++) {
      const up = bodies[i - 1], me = bodies[i];
      const limit = up.y + dip(i - 1, tiltAt(i - 1, simT)) - Math.max(0, geo[i - 1].gapBelow - 2);
      if (me.y < limit) { me.y = Math.min(0, limit); if (me.v < up.v) me.v = up.v; me.rest = false; }
    }
  }
  const simTo = (dt: number) => { if (dt < simT - 1e-9) reset(); while (simT + STEP <= dt) step(); };

  return {
    deltas: () => [...deltas],
    duration: () => Math.max(...blocks.map((b) => b.delay)) + FALL_TIME * 1.2 + 0.5,
    done: (dt: number) => { simTo(dt); return bodies.every((b) => b.rest && b.y === 0) && dt > Math.max(...bodies.map((b) => b.landedAt)) + 0.36; },
    before: () => blocks.map((b) => b.el.getBoundingClientRect().top),
    after(before) {
      deltas = blocks.map((b, i) => before[i] - b.el.getBoundingClientRect().top);
      geo = blocks.map((b, i) => {
        const r = b.el.getBoundingClientRect();
        const [ox, oy] = b.origin.split(' ').map((v, k) => (v.endsWith('%') ? (parseFloat(v) / 100) * (k ? r.height : r.width) : parseFloat(v)));
        const next = blocks[i + 1]?.el.getBoundingClientRect();
        return { left: r.left, right: r.right, height: r.height, ox: r.left + ox, oy, gapBelow: next ? next.top - r.bottom : 0 };
      });
      g = (2 * Math.abs(deltas[0] || 1)) / (FALL_TIME * FALL_TIME);
      reset();
    },
    render(dt, skip) {
      simTo(dt);
      blocks.forEach((b, i) => {
        if (b.el === skip) return;
        const y = bodies[i].y, rot = tiltAt(i, dt);
        b.el.style.transformOrigin = b.origin;
        b.el.style.transform = Math.abs(y) < 0.05 && Math.abs(rot) < 0.0005 ? '' : `translateY(${y.toFixed(1)}px)${Math.abs(rot) >= 0.0005 ? ` rotate(${rot.toFixed(3)}deg)` : ''}`;
        if (bodies[i].landedAt >= 0 && !landedEvent.has(i)) { landedEvent.add(i); b.el.dispatchEvent(new CustomEvent('hx7:landed')); }
      });
    },
    clear(skip) { for (const b of blocks) if (b.el !== skip) { b.el.style.transform = ''; b.el.style.transformOrigin = ''; } },
  };
}

