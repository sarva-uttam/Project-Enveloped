// Christmas room 08, Part 1: camera-planning data and the point-2 action trigger (no rendering).
//  - Settings and marker values are clamped to their ranges; invalid JSON is refused with a message.
//  - Captured poses keep their order through export and import; invalid poses are dropped and renumbered.
//  - The trigger fires once per run on entering its area (not when outside it), refuses a second caller
//    (exploration and a future journey cannot both start the action) and fires again only after reset.
//  - The trigger area sits in free floor space in front of the fireplace (reachable, not inside furniture).
import { describe, expect, it } from 'vitest';
import { DEFAULT_MARKER, DEFAULT_SETTINGS, RANGES, parsePlanning, serialisePlanning } from '../src/experiments/christmas-room-08/planning';
import { ActionTrigger } from '../src/components/action-trigger/trigger';
import { isFree, move } from '../src/experiments/christmas-room-08/nav';
import { CHIMNEY, START } from '../src/experiments/christmas-room-08/layout';

describe('camera planning data', () => {
  it('round-trips settings, marker and ordered poses', () => {
    const poses = [1, 2, 3].map((n) => ({ n, pos: [n, 1.6, -n] as [number, number, number], yaw: n / 10, pitch: -0.1, dir: [0, 0, -1] as [number, number, number], fov: 70 + n }));
    const f = parsePlanning(serialisePlanning({ settings: { ...DEFAULT_SETTINGS, speed: 0.9, bob: 0.01 }, marker: DEFAULT_MARKER, poses }));
    expect(f.settings.speed).toBe(0.9);
    expect(f.poses.map((p) => p.pos[0])).toEqual([1, 2, 3]);
    expect(f.poses.map((p) => p.fov)).toEqual([71, 72, 73]);
  });
  it('clamps out-of-range values, drops invalid poses and refuses non-planning JSON', () => {
    const f = parsePlanning(JSON.stringify({ kind: 'christmas-room-08/camera-planning', version: 1, settings: { eye: 9, fov: 10, speed: 'fast' }, marker: { radius: 5 }, poses: [{ pos: [0, 1, 0], yaw: 0, pitch: 0, fov: 80 }, { pos: 'x' }, { pos: [1, 1, 1], yaw: 1, pitch: 0, fov: 200 }] }));
    expect(f.settings.eye).toBe(RANGES.eye[1]);
    expect(f.settings.fov).toBe(RANGES.fov[0]);
    expect(f.settings.speed).toBe(DEFAULT_SETTINGS.speed);
    expect(f.marker.radius).toBe(0.8);
    expect(f.poses.map((p) => p.n)).toEqual([1, 2]);
    expect(f.poses[1].fov).toBe(RANGES.fov[1]);
    expect(() => parsePlanning('{')).toThrow('Not valid JSON');
    expect(() => parsePlanning('{"kind":"other"}')).toThrow('Not a camera-planning file');
  });
  it('defaults bob to zero for planning', () => { expect(DEFAULT_SETTINGS.bob).toBe(0); });
});

describe('point-2 action trigger', () => {
  it('fires once on entering, refuses a second caller, and re-arms on reset', () => {
    const t = new ActionTrigger({ x: DEFAULT_MARKER.x, z: DEFAULT_MARKER.z, radius: DEFAULT_MARKER.radius });
    const seen: string[] = [];
    t.onStart((e) => seen.push(e.source));
    expect(t.check(0, -2.5)).toBe(false);           // outside (looking at it from afar does nothing)
    expect(t.check(0.1, -3.8)).toBe(true);           // entered
    expect(t.check(0, -4.0)).toBe(false);            // still inside: no second activation
    expect(t.start('journey')).toBe(false);          // a journey cannot start it again
    expect(seen).toEqual(['exploration']);
    t.reset();
    expect(t.start('journey')).toBe(true);
    expect(seen).toEqual(['exploration', 'journey']);
    expect(t.events.map((e) => e.n)).toEqual([1, 2]);
  });
  it('is reachable on foot from the start and lies in free floor space in front of the hearth', () => {
    const m = DEFAULT_MARKER;
    expect(isFree([m.x, m.z])).toBe(true);
    expect(m.z).toBeGreaterThan(CHIMNEY.front + CHIMNEY.hearth.d + 0.3);
    // walk from the porch start, through the door, down the room to the marker (collision as in play)
    const t = new ActionTrigger({ x: m.x, z: m.z, radius: m.radius });
    let p: [number, number] = [START.pos[0], START.pos[2]];
    const leg = (to: [number, number]): void => {
      for (let i = 0; i < 900 && !t.contains(p[0], p[1]); i++) {
        const dx = to[0] - p[0], dz = to[1] - p[1], d = Math.hypot(dx, dz); if (d < 0.03) break;
        p = move(p, (dx / d) * 0.02, (dz / d) * 0.02);
        t.check(p[0], p[1]);
      }
    };
    leg([-1.0, -0.6]); leg([-0.45, -2.9]); leg([m.x, m.z]);
    expect(t.armed).toBe(false);
  });
});
