// Christmas room experiment 01 (pass 3): the directed journey, checked without rendering.
//  - ease() stays within [0, 1] at both ends (floating-point overshoot once made CatmullRomCurve3.getPointAt
//    throw at the end of a move).
//  - The journey starts on the porch, ends in front of the fireplace, and every pose is finite.
//  - It never stops on the way (speed stays above zero away from the two ends), turns gently, keeps a
//    constant eye height (no head bob) and needs no roll (the heading is a pure yaw).
//  - The walking curve keeps its clearance from every furniture footprint (door parts: their own allowance).
import { describe, expect, it } from 'vitest';
import { ease, pathClearance, poseAt, PATH_LENGTH, walked } from '../src/experiments/christmas-room-01/camera';
import { CHIMNEY, DOOR, EYE, JOURNEY, ROUTE_XZ } from '../src/experiments/christmas-room-01/layout';

describe('christmas room 01 journey', () => {
  it('keeps the eased progress within [0, 1] for inputs at and around both ends', () => {
    for (let i = 0; i < 200_000; i++) {
      expect(ease(1 - i * 1e-12)).toBeLessThanOrEqual(1);
      expect(ease(i * 1e-12)).toBeGreaterThanOrEqual(0);
    }
  });

  it('starts on the porch, ends in front of the fireplace, with finite poses', () => {
    const start = poseAt(0), end = poseAt(1);
    expect(start.posV.z).toBeGreaterThan(0.5);
    expect(start.posV.x).toBeCloseTo(DOOR.x, 3);
    const [ex, ez] = ROUTE_XZ[ROUTE_XZ.length - 1];
    expect(end.posV.x).toBeCloseTo(ex, 3); expect(end.posV.z).toBeCloseTo(ez, 3);
    expect(end.posV.z).toBeGreaterThan(CHIMNEY.front); // in front of, not inside, the fireplace
    expect(Math.abs(end.heading)).toBeLessThan(0.05); // facing the fireplace
    for (let i = 0; i <= 200; i++) { const p = poseAt(i / 200); expect([...p.posV.toArray(), ...p.lookV.toArray(), p.hfov].every(Number.isFinite)).toBe(true); }
  });

  it('walks continuously and turns gently at a constant eye height', () => {
    const dt = 1 / 60, T = JOURNEY.seconds;
    let prev = poseAt(0), maxRate = 0;
    for (let i = 1; i <= T * 60; i++) {
      const k = (i * dt) / T, p = poseAt(k);
      maxRate = Math.max(maxRate, Math.abs(p.heading - prev.heading) / dt);
      expect(p.posV.y).toBeCloseTo(EYE, 6);
      const t = i * dt;
      if (t > 0.5 && t < T - 0.5) expect((walked(k) - walked((i - 1) * dt / T)) * PATH_LENGTH / dt).toBeGreaterThan(0.05);
      prev = p;
    }
    expect(maxRate * 180 / Math.PI).toBeLessThan(60); // degrees per second
  });

  it('keeps the walking curve clear of the furniture', () => {
    const c = pathClearance(800);
    expect(c.margin, `nearest: ${c.nearest} at ${c.min.toFixed(2)} m`).toBeGreaterThanOrEqual(0);
  });
});
