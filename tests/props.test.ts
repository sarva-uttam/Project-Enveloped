// Prop staging and the shared ownership path (pure functions; the hands are checked in the browser).
import { describe, it, expect } from 'vitest';
import { carrierFor } from '../src/scene/director';
import { boxStaging, BOX_GRIP } from '../src/props/box';
import { lanternStaging, LANTERN_GRIP, LANTERN_SPOTS } from '../src/props/lantern';
import { supportHeight, TABLE, RUNNER } from '../src/scene/plan';
import { Journey } from '../src/scene/journey';
import { TIMING } from '../src/config/timing';
import type { PropStaging } from '../src/props/types';

const stagings: [string, PropStaging][] = [['box', boxStaging()], ['lantern', lanternStaging()]];

describe('support', () => {
  it('is the runner top on the runner and bare wood elsewhere', () => {
    expect(supportHeight(0, RUNNER.z)).toBeCloseTo(TABLE.h + RUNNER.t, 9);
    expect(supportHeight(0, RUNNER.z + RUNNER.d / 2 + 0.01)).toBeCloseTo(TABLE.h, 9);
  });
  it('every rest and place pose stands on the surface under it', () => {
    for (const [, s] of stagings) for (const p of [s.rest, s.place]) expect(p.pos.y).toBeCloseTo(supportHeight(p.pos.x, p.pos.z), 9);
    expect(LANTERN_SPOTS.place.distanceTo(LANTERN_SPOTS.rest)).toBeGreaterThan(0.1); // a real carry
  });
});

describe('carrier path (both props)', () => {
  for (const [name, s] of stagings) {
    it(`${name}: starts on the support, and every phase ends where the next begins`, () => {
      const at = (ph: Parameters<typeof carrierFor>[0], k: number) => carrierFor(ph, k, 0, 0, s);
      expect(at('lift', 0).pos.distanceTo(s.rest.pos)).toBeLessThan(1e-9);
      for (const [a, b] of [[['lift', 1], ['reveal', 0]], [['awaitPlace', 0], ['carry', 0]], [['carry', 1], ['place', 0]], [['place', 1], ['release', 0]]] as const) {
        const p = at(a[0], a[1]), q = at(b[0], b[1]);
        expect(p.pos.distanceTo(q.pos)).toBeLessThan(1e-9);
        expect(p.q.angleTo(q.q)).toBeLessThan(1e-9);
      }
      expect(at('place', 1).pos.distanceTo(s.place.pos)).toBeLessThan(1e-9);
    });
  }
});

describe('per-prop timing', () => {
  it('a prop can lengthen a phase without changing the beats', () => {
    const j = new Journey(lanternStaging().durations);
    j.tap(); j.advance(TIMING.approach + TIMING.handsIn + 0.01); expect(j.phase).toBe('awaitPickup');
    j.tap(); j.advance(TIMING.reach + TIMING.grip + TIMING.lift + TIMING.reveal + 0.01); expect(j.phase).toBe('awaitPlace');
    j.tap(); j.advance(TIMING.carry + 0.01); expect(j.phase).toBe('carry'); // lantern carry is longer
    j.advance(1.3); expect(j.phase).toBe('place');
    expect(j.counts.pickups).toBe(1);
  });
});

describe('grips are object-specific', () => {
  it('box: palm centre on a flat wall, bisect settle; lantern: finger bases on the bar, close-until-contact', () => {
    expect(BOX_GRIP.settle).toBe('bisect');
    expect(LANTERN_GRIP.settle).toBe('close');
    expect(LANTERN_GRIP.handPoint[1]).toBeGreaterThan(BOX_GRIP.handPoint[1] + 0.03); // further along the fingers
    expect(LANTERN_GRIP.back.y).toBeGreaterThan(0.9); // back of the hand up (hook), box: back of hand outward
    expect(Math.abs(BOX_GRIP.back.x)).toBeCloseTo(1, 9);
  });
});
