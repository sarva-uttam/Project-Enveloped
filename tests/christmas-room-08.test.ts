// Christmas room 08 (eight-reference demo): walking and collision, checked without rendering.
//  - Walls, furniture and the porch edges stop the walker; it slides rather than sticking.
//  - The doorway lets it through in both directions; a huge step cannot tunnel through a wall.
//  - Every reference view stands in free space and is reachable from the porch start: the room connects.
import { describe, expect, it } from 'vitest';
import { COLLIDERS, EYE_PROPS, distanceTo, isFree, move, type XZ } from '../src/experiments/christmas-room-08/nav';
import { DOOR, PORCH, REFERENCE_VIEWS, ROOM, START, TABLE, WALK } from '../src/experiments/christmas-room-08/layout';

const xz = (p: readonly number[]): XZ => [p[0], p[2]];
const walk = (from: XZ, to: XZ, seconds = 12, dt = 1 / 30): XZ => {
  let p = from;
  for (let t = 0; t < seconds; t += dt) {
    const dx = to[0] - p[0], dz = to[1] - p[1], d = Math.hypot(dx, dz);
    if (d < 0.02) break;
    const s = Math.min(d, WALK.speed * dt);
    p = move(p, (dx / d) * s, (dz / d) * s);
  }
  return p;
};

describe('christmas room 08 walking', () => {
  it('starts and stands every reference view in free space', () => {
    expect(isFree(xz(START.pos))).toBe(true);
    for (const v of REFERENCE_VIEWS) expect(isFree(xz(v.pos)), v.label).toBe(true);
  });

  it('is stopped by walls, furniture and the porch edges, and slides along them', () => {
    // straight into the east wall from the room's middle
    const p = walk([0.9, -4.6], [5, -4.6], 4);
    expect(p[0]).toBeLessThanOrEqual(ROOM.halfW - WALK.radius + 1e-3);
    // into the coffee table along its long side
    const q = walk([TABLE.x - 1.2, TABLE.z], [TABLE.x, TABLE.z], 4);
    expect(q[0]).toBeLessThanOrEqual(TABLE.x - TABLE.w / 2 - WALK.radius + 1e-3);
    // off the porch front: held at the top step (no stepping down)
    const r = walk([DOOR.x, 1.2], [DOOR.x, 6], 6);
    expect(r[1]).toBeLessThanOrEqual(PORCH.z1 - WALK.radius + 1e-3);
    // diagonally into the west wall: slides along it instead of stopping
    const s = walk([-1.6, -1.5], [-6, -3.5], 4);
    expect(s[0]).toBeGreaterThanOrEqual(-ROOM.halfW + WALK.radius - 1e-3);
    expect(s[1]).toBeLessThan(-1.7);
  });

  it('passes through the doorway both ways, and never tunnels through a wall', () => {
    const inside = walk(xz(START.pos), [DOOR.x, -1.0]);
    expect(Math.hypot(inside[0] - DOOR.x, inside[1] + 1.0)).toBeLessThan(0.05);
    const out = walk([DOOR.x, -1.0], [DOOR.x, 1.4]);
    expect(Math.hypot(out[0] - DOOR.x, out[1] - 1.4)).toBeLessThan(0.05);
    // one enormous step at the wall beside the door: stays inside
    const big = move([1.5, -0.5], 0, 5);
    expect(big[1]).toBeLessThan(0);
    for (const c of COLLIDERS) expect(c.name.length).toBeGreaterThan(0);
  });

  it('reaches every reference view from the porch (the room connects)', () => {
    // breadth-first search on a 0.1 m grid, each edge a real collision move
    const step = 0.1, key = (p: XZ): string => `${Math.round(p[0] / step)},${Math.round(p[1] / step)}`;
    const start = xz(START.pos), seen = new Set([key(start)]), queue: XZ[] = [start];
    while (queue.length) {
      const p = queue.shift()!;
      for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const n = move(p, dx, dz);
        if (Math.hypot(n[0] - p[0] - dx, n[1] - p[1] - dz) > 1e-3) continue; // blocked
        const k = key(n); if (seen.has(k)) continue;
        seen.add(k); queue.push(n);
      }
    }
    // nowhere reachable puts the camera inside (or within 0.2 m of) an eye-height prop: no clipping
    let nearest = Infinity, which = '';
    for (const k of seen) { const [i, j] = k.split(',').map(Number); for (const p of EYE_PROPS) { const d = distanceTo([i * step, j * step], p); if (d < nearest) { nearest = d; which = p.name; } } }
    expect(nearest, `closest eye-height prop: ${which}`).toBeGreaterThanOrEqual(0.2);
    for (const v of REFERENCE_VIEWS) {
      const [x, z] = xz(v.pos);
      const near = [...seen].some((k) => { const [i, j] = k.split(',').map(Number); return Math.hypot(i * step - x, j * step - z) < 0.12; });
      expect(near, v.label).toBe(true);
    }
  });
});
