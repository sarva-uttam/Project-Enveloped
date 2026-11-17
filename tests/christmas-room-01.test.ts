// Christmas room experiment 01 (pass 4): the one-tap sequence, checked without rendering.
//  - ease() stays within [0, 1] at both ends (floating-point overshoot once made CatmullRomCurve3.getPointAt
//    throw at the end of a move).
//  - The camera holds still on the porch while the door opens, and walks only once the door gives clearance;
//    the moving leaf (and its wreath) never comes within the door allowance of the camera.
//  - The walk starts on the porch, ends in front of the fireplace facing it, and every pose is finite.
//  - Through the approach and threshold the view stays aimed through the doorway; the later turns are gentle,
//    the rightward look is limited, and the final view adjustment is still converging until the walk stops.
//  - It never stops on the way, never rolls, and the footstep motion is vertical, fades with walking speed, is
//    zero at rest and zero when its amount is 0.
//  - The walking curve keeps its clearance from every furniture footprint.
import { describe, expect, it } from 'vitest';
import { doorAt, doorClearance, ease, pathClearance, poseAt, poseAtTime, SEQUENCE, speedFraction, walked, walkK, PATH_LENGTH } from '../src/experiments/christmas-room-01/camera';
import { CHIMNEY, DOOR, ENTRY, EYE, FOOTSTEP, JOURNEY, ROUTE_XZ } from '../src/experiments/christmas-room-01/layout';

const D = 180 / Math.PI;

describe('christmas room 01 sequence', () => {
  it('keeps the eased progress within [0, 1] for inputs at and around both ends', () => {
    for (let i = 0; i < 200_000; i++) {
      expect(ease(1 - i * 1e-12)).toBeLessThanOrEqual(1);
      expect(ease(i * 1e-12)).toBeGreaterThanOrEqual(0);
    }
  });

  it('holds the camera still while the door opens, then walks once the door gives clearance', () => {
    const start = poseAtTime(0);
    for (let t = 0; t < SEQUENCE.walkStart; t += 0.05) {
      const p = poseAtTime(t);
      expect(p.posV.distanceTo(start.posV)).toBe(0);
      expect(p.heading).toBe(start.heading);
    }
    expect(SEQUENCE.walkStart).toBeGreaterThanOrEqual(ENTRY.minHold);
    expect(doorAt(SEQUENCE.walkStart)).toBeGreaterThanOrEqual(ENTRY.entryFraction - 1e-9);
    expect(doorAt(0)).toBe(0);
    expect(doorAt(SEQUENCE.total)).toBe(1);
    const c = doorClearance(2400);
    expect(c.margin, `${c.part} at ${c.at.toFixed(2)} s: ${c.min.toFixed(3)} m`).toBeGreaterThanOrEqual(0);
  });

  it('starts on the porch, ends in front of the fireplace facing it, with finite poses', () => {
    const start = poseAt(0), end = poseAt(1);
    expect(start.posV.z).toBeGreaterThan(1.0);
    expect(start.posV.x).toBeCloseTo(DOOR.x, 3);
    const [ex, ez] = ROUTE_XZ[ROUTE_XZ.length - 1];
    expect(end.posV.x).toBeCloseTo(ex, 3); expect(end.posV.z).toBeCloseTo(ez, 3);
    expect(end.posV.z).toBeGreaterThan(CHIMNEY.front + 2.5); // well back from the fireplace (framing)
    expect(Math.abs(end.heading)).toBeLessThan(0.002);
    for (let i = 0; i <= 200; i++) { const p = poseAt(i / 200); expect([...p.posV.toArray(), ...p.lookV.toArray(), p.hfov].every(Number.isFinite)).toBe(true); }
  });

  it('looks straight through the doorway until well inside, then turns gently', () => {
    const dt = 1 / 60;
    let prev = poseAtTime(0), maxRate = 0, maxRight = -Infinity, maxLeft = Infinity;
    for (let t = dt; t <= SEQUENCE.total + 1e-9; t += dt) {
      const p = poseAtTime(t);
      if (p.posV.z > -0.4) expect(Math.abs(p.heading * D), `z ${p.posV.z.toFixed(2)}`).toBeLessThan(1);
      maxRate = Math.max(maxRate, Math.abs(p.heading - prev.heading) / dt);
      maxRight = Math.max(maxRight, p.heading); maxLeft = Math.min(maxLeft, p.heading);
      prev = p;
    }
    expect(maxRate * D).toBeLessThan(35); // degrees per second
    expect(maxLeft * D).toBeLessThan(-12); // a real look towards the window and tree
    expect(maxRight * D).toBeLessThan(30); // the softened rightward look (pass 3 reached +50)
    // the view is still settling during the last second of the deceleration (they finish together)
    const late = poseAtTime(SEQUENCE.total - 1).heading, last = poseAtTime(SEQUENCE.total).heading;
    expect(Math.abs(late - last) * D).toBeGreaterThan(0.05);
  });

  it('walks continuously without rolling, with footsteps that fade with speed and vanish at rest', () => {
    const dt = 1 / 60, T = JOURNEY.seconds;
    for (let i = 1; i <= T * 60; i++) {
      const k = (i * dt) / T, p = poseAt(k), t = i * dt;
      expect(Math.abs(p.bob)).toBeLessThanOrEqual(FOOTSTEP.amount * speedFraction(k) + 1e-12);
      expect(p.posV.y).toBeCloseTo(EYE + p.bob, 9);
      expect(poseAt(k, 0).posV.y).toBe(EYE); // amount 0: constant eye height
      // never stops on the way: moving everywhere inside the walk, and clearly walking outside the outer quarter
      // of the start and stop ramps
      const v = (walked(k) - walked((i - 1) * dt / T)) * PATH_LENGTH / dt;
      if (t < T) expect(v).toBeGreaterThan(0);
      if (t > JOURNEY.accel / 4 && t < T - JOURNEY.decel / 4) expect(v).toBeGreaterThan(0.05);
    }
    expect(Math.abs(poseAt(0).bob)).toBe(0); expect(Math.abs(poseAt(1).bob)).toBe(0);
    // walking at full speed, the footstep motion reaches close to its configured amount
    let peak = 0; for (let k = 0.4; k < 0.6; k += 0.0005) peak = Math.max(peak, Math.abs(poseAt(k).bob));
    expect(peak).toBeGreaterThan(FOOTSTEP.amount * 0.95);
    expect(walkK(0)).toBe(0); expect(walkK(SEQUENCE.total)).toBe(1);
  });

  it('keeps the walking curve clear of the furniture', () => {
    const c = pathClearance(800);
    expect(c.margin, `nearest: ${c.nearest} at ${c.min.toFixed(2)} m`).toBeGreaterThanOrEqual(0);
  });
});
