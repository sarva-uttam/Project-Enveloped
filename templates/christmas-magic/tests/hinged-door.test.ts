// Hinged door component (src/components/hinged-door): motion and entry sequencing, checked without rendering.
import { describe, expect, it } from 'vitest';
import { distanceToSegment, leafInPlan, leafRotation, openFraction, openingSign, planEntry, timeToReach, type HingeConfig } from '../src/components/hinged-door/motion';

const door = (hingeSide: HingeConfig['hingeSide'], swing: HingeConfig['swing']): HingeConfig => ({ width: 0.9, openDeg: 90, hingeSide, swing });

describe('hinged door motion', () => {
  it('opens in the configured direction for every hinge side and swing', () => {
    expect(openingSign(door('left', 'inward'))).toBe(1);
    expect(openingSign(door('right', 'inward'))).toBe(-1);
    expect(openingSign(door('left', 'outward'))).toBe(-1);
    expect(openingSign(door('right', 'outward'))).toBe(1);
    // the free edge: closed across the doorway on the far side from the hinge; open on the swing side
    for (const side of ['left', 'right'] as const) for (const swing of ['inward', 'outward'] as const) {
      const cfg = door(side, swing), closed = leafInPlan(0, cfg).edge, open = leafInPlan(1, cfg).edge;
      expect(closed[0]).toBeCloseTo(side === 'left' ? 0.9 : -0.9, 9); expect(closed[1]).toBeCloseTo(0, 9);
      expect(open[0]).toBeCloseTo(0, 9);
      expect(Math.sign(open[1])).toBe(swing === 'inward' ? -1 : 1); // inward = the frame's -z side
    }
  });

  it('eases from closed to open after the delay and stays within range', () => {
    const timing = { delay: 0.25, duration: 2 };
    expect(openFraction(0, timing)).toBe(0);
    expect(openFraction(0.25, timing)).toBe(0);
    expect(openFraction(1.25, timing)).toBeCloseTo(0.5, 9);
    expect(openFraction(2.25, timing)).toBe(1);
    expect(openFraction(99, timing)).toBe(1);
    let prev = 0;
    for (let t = 0; t <= 3; t += 0.01) { const f = openFraction(t, timing); expect(f).toBeGreaterThanOrEqual(prev); expect(f).toBeLessThanOrEqual(1); prev = f; }
    expect(leafRotation(1, door('left', 'inward'))).toBeCloseTo(Math.PI / 2, 9);
  });

  it('starts the walk only after both the minimum hold and the required opening', () => {
    const timing = { delay: 0.25, duration: 2 };
    const slowDoor = planEntry(timing, { minHold: 0.5, entryFraction: 0.7 });
    expect(slowDoor.walkStart).toBeCloseTo(timeToReach(0.7, timing), 6);
    expect(openFraction(slowDoor.walkStart, timing)).toBeGreaterThanOrEqual(0.7 - 1e-9);
    const longHold = planEntry(timing, { minHold: 3, entryFraction: 0.7 });
    expect(longHold.walkStart).toBe(3);
    expect(slowDoor.doorStart).toBe(0.25); expect(slowDoor.doorOpen).toBe(2.25);
    expect(timeToReach(1.5, timing)).toBe(Infinity); // never reached
  });

  it('measures plan distances to the leaf', () => {
    expect(distanceToSegment([0, 1], [0, 0], [1, 0])).toBeCloseTo(1, 9);
    expect(distanceToSegment([2, 0], [0, 0], [1, 0])).toBeCloseTo(1, 9);
    expect(distanceToSegment([0.5, 0], [0, 0], [1, 0])).toBe(0);
  });
});
