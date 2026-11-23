// Guided walk (Step 6): the route fits room 08's own geometry, ends inside the point-2 trigger, and the hand-back
// from exploring rejoins it ahead (never replaying the entrance) along a clear straight approach.
import { describe, expect, test } from 'vitest';
import { GuidedJourney, ROUTE_XZ, segmentFree } from '../src/experiments/christmas-action/journey';
import { COLLIDERS, distanceTo } from '../src/experiments/christmas-room-08/nav';
import { DEFAULT_MARKER } from '../src/experiments/christmas-room-08/planning';
import { WALK } from '../src/experiments/christmas-room-08/layout';
import { CHRISTMAS_ACTION } from '../src/experiments/christmas-action/staging';

describe('guided walk', () => {
  const j = new GuidedJourney();

  test('the route keeps clear of every room 08 collider (walker radius + 8 cm after leaving the porch start)', () => {
    let min = Infinity;
    for (let s = 0.3; s <= j.length; s += 0.02) { const p = j.pointAt(s); for (const c of COLLIDERS) min = Math.min(min, distanceTo(p, c) - WALK.radius); }
    expect(min).toBeGreaterThan(0.08);
    expect(j.clearance()).toBeGreaterThan(0); // including the porch start itself
  });

  test('it starts at the exploration start and ends inside the point-2 trigger', () => {
    expect(ROUTE_XZ[0]).toEqual([-1, 2.42]);
    const end = j.pointAt(j.length), seat = CHRISTMAS_ACTION.seat;
    expect(Math.hypot(end[0] - seat.x, end[1] - seat.z)).toBeLessThan(DEFAULT_MARKER.radius);
  });

  test('walking advances smoothly to the end; dt = 0 (paused) changes nothing', () => {
    j.reset();
    let prev = j.update(0), maxStep = 0;
    const frozen = j.update(0);
    expect(frozen).toEqual(prev);
    for (let i = 0; i < 60 * 20 && !j.done; i++) { const p = j.update(1 / 60); maxStep = Math.max(maxStep, Math.hypot(p.x - prev.x, p.z - prev.z)); prev = p; }
    expect(j.done).toBe(true);
    expect(maxStep).toBeLessThan(0.02);
  });

  test('rejoining from a free pose goes forward along a clear line and blends without a jump', () => {
    j.reset();
    for (let i = 0; i < 60 * 4; i++) j.update(1 / 60);
    const sBefore = j.s, from = { x: -0.3, z: -0.9, yaw: 1.2, pitch: -0.1 };
    j.beginRejoin(from);
    const first = j.update(0);
    expect(Math.hypot(first.x - from.x, first.z - from.z)).toBeLessThan(1e-9);
    for (let i = 0; i < 60 * 3 && j.rejoining; i++) j.update(1 / 60);
    expect(j.rejoining).toBe(false);
    expect(j.s).toBeGreaterThanOrEqual(sBefore);
    expect(segmentFree([from.x, from.z], j.pointAt(j.s))).toBe(true);
  });
});
