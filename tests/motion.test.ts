// Motion rules behind the Stage 1 hitch repair (pure functions; the arm solve itself is checked in the
// browser by e2e/review.mjs and measured by e2e/motion.mjs).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { walkProgress, routeAt, TABLE_POSES } from '../src/scene/route';
import { Sway, cameraFor } from '../src/scene/director';
import { lidCardFor, presentPose, boxStaging } from '../src/props/box';
import { TIMING } from '../src/config/timing';

describe('walk timing', () => {
  it('starts and stops at zero speed and never moves backwards', () => {
    const h = 1e-5;
    expect(walkProgress(h) / h).toBeLessThan(1e-3);
    expect((1 - walkProgress(1 - h)) / h).toBeLessThan(1e-3);
    let prev = 0;
    for (let i = 1; i <= 1000; i++) { const p = walkProgress(i / 1000); expect(p).toBeGreaterThanOrEqual(prev); prev = p; }
  });

  it('has no speed steps along the route (camera speed changes smoothly)', () => {
    // Stage 1 timed each keyframe segment separately: speed jumped at every keyframe
    const n = 3000, dt = TIMING.approach / n;
    const pos = Array.from({ length: n + 1 }, (_, i) => routeAt(i / n).pos.clone());
    let maxDv = 0;
    for (let i = 1; i < n; i++) {
      const v0 = pos[i].distanceTo(pos[i - 1]) / dt, v1 = pos[i + 1].distanceTo(pos[i]) / dt;
      maxDv = Math.max(maxDv, Math.abs(v1 - v0));
    }
    expect(maxDv).toBeLessThan(0.01); // m/s per 3 ms step
  });

  it('the walk arrives at rest exactly at the table pose (no stop-dead at the hand beat)', () => {
    const end = cameraFor('approach', TIMING.approach, 1, false, 0, 0, boxStaging()).pos;
    const before = cameraFor('approach', TIMING.approach - 0.01, 1 - 0.01 / TIMING.approach, false, 0, 0, boxStaging()).pos;
    expect(end.distanceTo(new THREE.Vector3(...TABLE_POSES.lean.pos))).toBeLessThan(1e-6);
    expect(end.distanceTo(before) / 0.01).toBeLessThan(0.005); // m/s in the last 10 ms
  });
});

describe('idle sway spring', () => {
  it('reaches the same state whatever the frame rate (seek steps vs a 120 Hz display)', () => {
    const a = new Sway(), b = new Sway();
    for (let i = 0; i < 20; i++) a.step(1, 0.05);
    for (let i = 0; i < 120; i++) b.step(1, 1 / 120);
    expect(Math.abs(a.x - b.x)).toBeLessThan(1e-9);
    expect(Math.abs(a.v - b.v)).toBeLessThan(1e-9);
  });

  it('switching the target never steps the value or its speed', () => {
    const s = new Sway();
    for (let i = 0; i < 60; i++) s.step(1, 1 / 60);
    const x0 = s.x, v0 = s.v;
    s.step(0, 1e-6);
    expect(Math.abs(s.x - x0)).toBeLessThan(1e-6);
    expect(Math.abs(s.v - v0)).toBeLessThan(1e-3);
  });
});

describe('reveal', () => {
  it('lid and card move continuously into the held reveal', () => {
    const end = lidCardFor('reveal', 1), held = lidCardFor('awaitPlace', 0);
    expect(end.lid).toBeCloseTo(held.lid, 9);
    expect(end.card).toBeCloseTo(held.card, 9);
    let prev = lidCardFor('reveal', 0).lid;
    for (let i = 1; i <= 200; i++) { const l = lidCardFor('reveal', i / 200).lid; expect(l).toBeGreaterThanOrEqual(prev - 1e-12); expect(l).toBeLessThanOrEqual(1); prev = l; }
  });

  it('presents the open box facing the camera, on the view axis', () => {
    const eye = new THREE.Vector3(...TABLE_POSES.present.pos);
    const dir = new THREE.Vector3(...TABLE_POSES.present.look).sub(eye).normalize();
    const p = presentPose();
    const top = new THREE.Vector3(0, 1, 0).applyQuaternion(p.q);
    const facing = THREE.MathUtils.radToDeg(top.angleTo(dir.clone().negate()));
    expect(facing).toBeLessThan(10);
    const toBox = p.pos.clone().sub(eye).normalize();
    expect(THREE.MathUtils.radToDeg(toBox.angleTo(dir))).toBeLessThan(8);
  });
});
