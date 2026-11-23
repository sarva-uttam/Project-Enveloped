import { describe, it, expect } from 'vitest';
import { crispView, CRISP_RESOLUTIONS, CRISP_DEFAULTS } from '../src/render/crisp';

describe('Crisp Pixel internal resolution', () => {
  it('divides the S24 Ultra buffer (1080 x 2340) exactly for every compared width', () => {
    const got = CRISP_RESOLUTIONS.map((w) => crispView(1080, 2340, w));
    expect(got.map((v) => [v.w, v.h, v.scale])).toEqual([[216, 468, 5], [270, 585, 4], [360, 780, 3]]);
    for (const v of got) { expect(v.offsetX).toBe(0); expect(v.offsetY).toBe(0); }
  });

  it('always enlarges by a whole number, at least minScale, and covers the buffer', () => {
    for (const [dw, dh] of [[393, 852], [419, 908], [768, 1664], [1236, 2678], [1081, 2341]]) {
      for (const t of CRISP_RESOLUTIONS) {
        const v = crispView(dw, dh, t, CRISP_DEFAULTS.minScale);
        expect(Number.isInteger(v.scale)).toBe(true);
        expect(v.scale).toBeGreaterThanOrEqual(2);
        expect(v.w * v.scale).toBeGreaterThanOrEqual(dw);
        expect(v.h * v.scale).toBeGreaterThanOrEqual(dh);
        expect(v.w * v.scale - dw).toBeLessThan(v.scale);
        expect(v.offsetX).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('keeps the art-pixel density when the window is resized (portrait width within a scale step)', () => {
    const t = 270;
    for (const dw of [1000, 1080, 1150, 1236]) {
      const v = crispView(dw, Math.round(dw * 2.1667), t);
      expect(Math.abs(v.w - t) / t).toBeLessThan(0.15);
      expect(v.h / v.w).toBeCloseTo(2.1667, 1);
    }
  });

  it('desktop portrait frame at DPR 1 still shows pixels (x2), not a full-resolution image', () => {
    expect(crispView(393, 852, 270).scale).toBe(2);
    expect(crispView(393, 852, 360).scale).toBe(2);
  });
});
