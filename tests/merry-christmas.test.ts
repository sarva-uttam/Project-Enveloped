// Merry Christmas template: the journey's state machine and camera continuity, checked without rendering.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Timeline, BEAT_ORDER, MERRY_BEATS, TAP_BEATS, type Beat } from '../src/templates/merry-christmas/timeline';
import { cameraFor } from '../src/templates/merry-christmas/camera';
import { ROOM, DOOR, CUSHION, POKER, HEARTH_FRONT, GIFT, TREE, SOFA } from '../src/templates/merry-christmas/plan';

const run = (tl: Timeline, seconds: number): void => { for (let t = 0; t < seconds; t += 0.05) tl.advance(0.05); };

describe('Merry Christmas timeline', () => {
  it('follows the clarified tap sequence: start, gift pickup, envelope; scenic pauses need no taps', () => {
    expect(Object.keys(TAP_BEATS)).toEqual(['intro', 'awaitPickup', 'awaitEnvelope']);
    const tl = new Timeline();
    run(tl, 5); expect(tl.beat).toBe('intro');
    expect(tl.tap().some((e) => e.type === 'start')).toBe(true);
    run(tl, 120); expect(tl.beat).toBe('awaitPickup'); // the first tap stop within the journey
    tl.tap(); run(tl, 60); expect(tl.beat).toBe('awaitEnvelope');
    tl.tap(); run(tl, 60); expect(tl.beat).toBe('reading'); // waits for Close
    tl.close(); run(tl, 60); expect(tl.beat).toBe('ending'); // stays at the fireplace
    expect(tl.counts).toMatchObject({ starts: 1, pickups: 1, reveals: 1, closes: 1 });
  });

  it('repeated taps never duplicate an action, and taps between beats are ignored', () => {
    const tl = new Timeline();
    for (let i = 0; i < 6; i++) tl.tap();
    expect(tl.counts.starts).toBe(1);
    expect(tl.counts.ignoredTaps).toBe(5);
    tl.seek('awaitPickup');
    for (let i = 0; i < 8; i++) tl.tap();
    run(tl, MERRY_BEATS.kneel + 0.1);
    expect(tl.counts.pickups).toBe(1);
    expect(tl.close()).toEqual([]); // Close only while reading
  });

  it('replay returns to the porch', () => {
    const tl = new Timeline();
    tl.tap(); run(tl, 30); tl.reset();
    expect(tl.beat).toBe('intro'); expect(tl.t).toBe(0);
  });
});

describe('Merry Christmas camera', () => {
  const at = (b: Beat, k: number) => cameraFor(b, k, 0, false, { pos: new THREE.Vector3(), look: new THREE.Vector3(), fade: 0 });
  const dir = (c: { pos: THREE.Vector3; look: THREE.Vector3 }): THREE.Vector3 => c.look.clone().sub(c.pos).normalize();
  const idle: Beat[] = ['intro', 'awaitPickup', 'awaitEnvelope', 'watch', 'ending'];

  it('every beat starts where the previous one ended (no cuts, no teleports)', () => {
    for (let i = 0; i + 1 < BEAT_ORDER.length; i++) {
      const a = BEAT_ORDER[i], b = BEAT_ORDER[i + 1];
      const end = at(a, 1), start = at(b, 0);
      expect(end.pos.distanceTo(start.pos), `${a} -> ${b} position`).toBeLessThan(0.006);
      if (!idle.includes(a) && !idle.includes(b)) expect((dir(end).angleTo(dir(start)) * 180) / Math.PI, `${a} -> ${b} gaze`).toBeLessThan(1);
    }
  });

  it('moves gently: no faster than a walk, gaze turning under ~60 deg/s (except the startle)', () => {
    for (const b of BEAT_ORDER) {
      const d = MERRY_BEATS[b];
      if (d === 0 || b === 'flight') continue;
      let prev = at(b, 0);
      const n = 200;
      for (let i = 1; i <= n; i++) {
        const c = at(b, i / n), dt = d / n;
        expect(c.pos.distanceTo(prev.pos) / dt, `${b} speed`).toBeLessThan(1.4);
        expect((dir(c).angleTo(dir(prev)) * 180) / Math.PI / dt, `${b} turn`).toBeLessThan(62);
        prev = c;
      }
    }
  });

  it('stays clear of the side walls and passes through the doorway', () => {
    for (const b of BEAT_ORDER) for (let i = 0; i <= 40; i++) {
      const p = at(b, i / 40).pos;
      expect(p.x).toBeGreaterThan(ROOM.x0 + 0.25); expect(p.x).toBeLessThan(ROOM.x1 - 0.25);
      if (p.z > ROOM.z1 - 0.15 && p.z < ROOM.z1 + 0.25) expect(Math.abs(p.x - DOOR.x), `${b} doorway`).toBeLessThan(DOOR.w / 2 - 0.2);
    }
  });

  it('the plan keeps the poker within a seated reach and the gift between the tree and the fireplace', () => {
    expect(Math.hypot(POKER.x - CUSHION.x, POKER.z - CUSHION.z)).toBeLessThan(0.8);
    expect(POKER.z).toBeGreaterThan(HEARTH_FRONT + 0.05);
    expect(GIFT.x).toBeGreaterThan(TREE.x); expect(GIFT.x).toBeLessThan(0);
    expect(SOFA.x + SOFA.d / 2).toBeLessThanOrEqual(ROOM.x1 + 1e-9);
  });
});
