// Christmas kit geometry rules that can be checked without rendering.
import { describe, it, expect } from 'vitest';
import { doorLayout, separation, wallPieces, ARCH } from '../src/christmas/architecture';
import { frondGeometry, seeded } from '../src/christmas/greenery';

describe('hinged door', () => {
  it('the leaf clears every frame part, stop and the wall throughout its swing (0..90 degrees)', () => {
    for (const w of [ARCH.door.w, 0.96]) {
      const L = doorLayout(w);
      for (let i = 0; i <= 100; i++) {
        const leaf = L.leaf(i / 100);
        for (const f of L.frame) expect(separation(leaf, f), `${f.name} at ${i}%`).toBeGreaterThan(0.0009);
      }
    }
  });
  it('closed, the leaf sits inside the opening with equal 3 mm gaps; open, it stands at 90 degrees on the hinge side', () => {
    const L = doorLayout();
    const closed = L.leaf(0), open = L.leaf(1);
    expect(closed.cx).toBeCloseTo(0, 9);
    expect(closed.hx * 2).toBeCloseTo(ARCH.door.w - 2 * ARCH.door.gap, 9);
    expect(open.rot).toBeCloseTo(Math.PI / 2, 9);
    expect(open.cx).toBeLessThan(-ARCH.door.w / 2 + 0.05); // hinge side
    expect(open.cz).toBeGreaterThan(ARCH.wallT / 2); // swung into the room
  });
});

describe('wall openings', () => {
  it('pieces cover the wall exactly except the openings, without overlapping', () => {
    const len = 3.4, h = 2.6, ops = [{ x: 1, w: 0.93, bottom: 0.95, top: 2.07 }, { x: -1.2, w: 0.9, bottom: 0, top: 2.07 }];
    const p = wallPieces(len, h, ops);
    const area = p.reduce((s, q) => s + q.w * q.h, 0);
    expect(area).toBeCloseTo(len * h - ops.reduce((s, o) => s + o.w * (o.top - o.bottom), 0), 9);
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const a = p[i], b = p[j];
      const ox = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
      const oy = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
      expect(ox > 1e-9 && oy > 1e-9).toBe(false);
    }
    // a door opening reaches the floor: nothing below it
    expect(p.some((q) => Math.abs(q.x + 1.2) < 1e-9 && q.y - q.h / 2 < 0.01)).toBe(false);
  });
});

describe('foliage', () => {
  it('frond geometry is small and seeded variation is repeatable', () => {
    const g = frondGeometry();
    expect((g.index!.count / 3)).toBe(48);
    const a = seeded(5), b = seeded(5);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });
});
