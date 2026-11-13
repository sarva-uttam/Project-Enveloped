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
    expect((g.index!.count / 3)).toBe(40); // reference pass: 10 segments (was 12 = 48 triangles)
    const a = seeded(5), b = seeded(5);
    for (let i = 0; i < 10; i++) expect(a()).toBe(b());
  });
});

describe('wrapped gifts (merged into one mesh per material, so checked here as data)', () => {
  it('no two boxes of any gift share a visible face plane while overlapping (flicker risk)', async () => {
    const { giftParts, GIFT_VARIANTS } = await import('../src/christmas/decor');
    const E = 0.0005;
    for (const [name, o] of Object.entries(GIFT_VARIANTS)) {
      const B = giftParts(o).map((p) => ({ n: p.name, min: { x: p.x - p.w / 2, y: p.y - p.h / 2, z: p.z - p.d / 2 }, max: { x: p.x + p.w / 2, y: p.y + p.h / 2, z: p.z + p.d / 2 } }));
      const ax = ['x', 'y', 'z'] as const;
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) for (const a of ax) for (const side of ['min', 'max'] as const) {
        const A = B[i], C = B[j];
        if (Math.abs(A[side][a] - C[side][a]) > E) continue;
        if (a === 'y' && side === 'min' && Math.abs(A.min.y) < E) continue; // both on the ground: hidden faces
        const o2 = ax.filter((q) => q !== a).map((q) => Math.min(A.max[q], C.max[q]) - Math.max(A.min[q], C.min[q]));
        const inside = (P: typeof A, Q: typeof A): boolean => ax.every((q) => P.min[q] >= Q.min[q] - E && P.max[q] <= Q.max[q] + E);
        if (o2[0] > 0.002 && o2[1] > 0.002 && !inside(A, C) && !inside(C, A)) expect.fail(`${name}: ${A.n} and ${C.n} share ${side}.${a}`);
      }
    }
  });
  it('every gift sits on its base (lowest point y = 0) with its top anchor at the lid', async () => {
    const { giftParts, GIFT_VARIANTS } = await import('../src/christmas/decor');
    for (const o of Object.values(GIFT_VARIANTS)) {
      const parts = giftParts(o);
      expect(Math.min(...parts.map((p) => p.y - p.h / 2))).toBeCloseTo(0, 9);
      expect(Math.max(...parts.filter((p) => p.name === 'giftLid').map((p) => p.y + p.h / 2))).toBeCloseTo(o.h, 9);
    }
  });
});

describe('framed wall panels (merged into three meshes, so checked here as data)', () => {
  it('no two boxes of a panel share a visible face plane while overlapping (flicker risk), at several sizes', async () => {
    const { panelParts } = await import('../src/christmas/architecture');
    const E = 0.0005;
    for (const [w, h] of [[1.1, 1.3], [0.44, 0.68], [1.37, 1.3], [0.3, 0.68]]) {
      const B = panelParts(w, h).map((p) => ({ n: p.name, min: { x: p.x - p.w / 2, y: p.y - p.h / 2, z: p.z - p.d / 2 }, max: { x: p.x + p.w / 2, y: p.y + p.h / 2, z: p.z + p.d / 2 } }));
      const ax = ['x', 'y', 'z'] as const;
      for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) for (const a of ax) for (const side of ['min', 'max'] as const) {
        const A = B[i], C = B[j];
        if (Math.abs(A[side][a] - C[side][a]) > E) continue;
        if (a === 'z' && side === 'min' && Math.abs(A.min.z) < E) continue; // both against the wall: hidden faces
        const o2 = ax.filter((q) => q !== a).map((q) => Math.min(A.max[q], C.max[q]) - Math.max(A.min[q], C.min[q]));
        const inside = (P: typeof A, Q: typeof A): boolean => ax.every((q) => P.min[q] >= Q.min[q] - E && P.max[q] <= Q.max[q] + E);
        if (o2[0] > 0.002 && o2[1] > 0.002 && !inside(A, C) && !inside(C, A)) expect.fail(`${w}x${h}: ${A.n} and ${C.n} share ${side}.${a}`);
      }
      // the panel stays within its stated footprint and stands on its base
      expect(Math.min(...B.map((b) => b.min.y))).toBeGreaterThanOrEqual(-1e-9);
      expect(Math.max(...B.map((b) => b.max.x))).toBeLessThanOrEqual(w / 2 + 1e-9);
      expect(Math.max(...B.map((b) => b.max.y))).toBeLessThanOrEqual(h + 1e-9);
    }
  });
});
