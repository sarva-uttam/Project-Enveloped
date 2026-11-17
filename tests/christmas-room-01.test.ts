// Christmas room experiment 01: the directed move, checked without rendering.
//  - ease() stays within [0, 1] right up to the ends. Floating-point rounding once pushed it to 1 + 7e-16, and
//    CatmullRomCurve3.getPointAt(>1) threw at the end of a move (seen in a scripted run).
//  - Every pose along the move is finite, and the move ends exactly on the composed end shot.
//  - The sampled camera path keeps the required clearance from every furniture footprint.
import { describe, expect, it } from 'vitest';
import { ease, pathClearance, poseAt, PATH_CLEARANCE } from '../src/experiments/christmas-room-01/camera';
import { SHOTS } from '../src/experiments/christmas-room-01/layout';

describe('christmas room 01 camera move', () => {
  it('keeps the eased progress within [0, 1] for inputs at and around both ends', () => {
    for (let i = 0; i < 200_000; i++) {
      const near1 = ease(1 - i * 1e-12), near0 = ease(i * 1e-12);
      expect(near1).toBeLessThanOrEqual(1);
      expect(near0).toBeGreaterThanOrEqual(0);
    }
    expect(ease(1.5)).toBe(1);
    expect(ease(-0.5)).toBe(0);
  });

  it('gives finite poses all along the move and ends on the end shot', () => {
    for (const k of [0, 0.25, 0.5, 0.75, 0.999999999998, 1 - 1e-15, 1]) {
      const p = poseAt(k);
      expect([...p.pos, ...p.look, p.hfov].every(Number.isFinite)).toBe(true);
    }
    const end = poseAt(1);
    end.pos.forEach((v, i) => expect(v).toBeCloseTo(SHOTS.end.pos[i], 6));
    expect(end.hfov).toBeCloseTo(SHOTS.end.hfov, 6);
  });

  it('keeps the camera path clear of the furniture', () => {
    const { min, nearest } = pathClearance(400);
    expect(min, `nearest: ${nearest}`).toBeGreaterThanOrEqual(PATH_CLEARANCE);
  });
});
