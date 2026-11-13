// Christmas camera/reveal demonstration: the arrival beat, camera continuity and the door timing, checked
// without rendering.
import { describe, it, expect } from 'vitest';
import { Journey, phaseDuration } from '../src/scene/journey';
import { CHRISTMAS_JOURNEY, christmasCamera, doorFor, BOX_REST } from '../src/christmas/journey';
import { cameraFor } from '../src/scene/director';
import { boxStaging } from '../src/props/box';
import * as THREE from 'three';

const D = CHRISTMAS_JOURNEY.durations;
const staging = boxStaging({ rest: { pos: new THREE.Vector3(...BOX_REST), q: new THREE.Quaternion() }, camera: { lean: CHRISTMAS_JOURNEY.stops.lean, present: CHRISTMAS_JOURNEY.stops.present, final: CHRISTMAS_JOURNEY.stops.final } });
const cam = (phase: Parameters<typeof christmasCamera>[0], t: number, reduced = false) => christmasCamera(phase, t, reduced, D) ?? cameraFor(phase, t, Math.min(1, t / (phaseDuration(phase, D) || 1)), reduced, 0, 0, staging);

describe('arrival beat', () => {
  it('the start tap enters the arrival, taps during it are ignored, then the approach and the shared beats follow', () => {
    const j = new Journey(D, { arrival: true });
    expect(j.tap().map((e) => e.type)).toContain('start');
    expect(j.phase).toBe('arrive');
    for (let i = 0; i < 5; i++) expect(j.tap()).toEqual([]);
    j.advance(phaseDuration('arrive', D) + 0.01);
    expect(j.phase).toBe('approach');
    j.advance(phaseDuration('approach', D));
    expect(j.phase).toBe('handsIn');
    expect(j.counts.starts).toBe(1);
    expect(j.counts.ignoredTaps).toBe(5);
  });
  it('without the arrival option the journey is unchanged (start tap -> approach)', () => {
    const j = new Journey();
    j.tap();
    expect(j.phase).toBe('approach');
  });
});

describe('Christmas camera', () => {
  it('opens on the first route key and arrives exactly at the console lean (the shared hand beats start there)', () => {
    const o = cam('intro', 0)!;
    expect(o.pos.toArray()).toEqual(CHRISTMAS_JOURNEY.route[0].pos);
    const end = cam('approach', phaseDuration('approach', D) - 1e-6)!, lean = cam('handsIn', 0)!;
    expect(end.pos.distanceTo(lean.pos)).toBeLessThan(1e-4);
    expect(end.look.distanceTo(lean.look)).toBeLessThan(1e-4);
  });
  it('moves continuously through the whole travel, including the arrival -> approach change (no jumps, bounded speed)', () => {
    const A = phaseDuration('arrive', D), P = phaseDuration('approach', D), dt = 1 / 120;
    let prev = cam('intro', 0)!.pos.clone(), maxStep = 0;
    for (let t = 0; t < A + P; t += dt) {
      const p = t < A ? cam('arrive', t)! : cam('approach', t - A)!;
      maxStep = Math.max(maxStep, p.pos.distanceTo(prev));
      prev = p.pos.clone();
    }
    expect(maxStep / dt).toBeLessThan(1.2); // m/s: a walk, never a cut
  });
  it('the closing move ends on the closing view and stays still afterwards', () => {
    const f = cam('done', 3)!;
    expect(f.pos.toArray().map((x) => +x.toFixed(6))).toEqual(CHRISTMAS_JOURNEY.stops.final.pos);
  });
  it('reduced motion holds shots (no travel between cuts)', () => {
    const a = cam('arrive', 0.5, true)!, b = cam('arrive', 1.5, true)!;
    expect(a.pos.equals(b.pos)).toBe(true);
  });
});

describe('door timing', () => {
  it('closed at the opening, opens smoothly, fully open well before the camera reaches the doorway', () => {
    expect(doorFor('intro', 0)).toBe(0);
    let prev = 0;
    for (let k = 0; k <= 1.0001; k += 0.01) { const d = doorFor('arrive', k); expect(d).toBeGreaterThanOrEqual(prev - 1e-12); prev = d; }
    expect(doorFor('arrive', CHRISTMAS_JOURNEY.door.to)).toBe(1);
    // the camera reaches the wall's hall face (x = -1.84) only after the door is fully open
    const A = phaseDuration('arrive', D);
    for (let t = 0; t < A; t += 0.01) { const p = cam('arrive', t)!; if (p.pos.x > -1.84 - 0.3) { expect(doorFor('arrive', t / A)).toBe(1); break; } }
  });
});
