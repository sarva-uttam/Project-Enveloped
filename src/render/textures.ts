// Procedural greyscale surface patterns drawn in code (no image files). A material's palette colour
// multiplies the pattern, so palette changes never redraw textures. Size sets the treatment's detail.
import * as THREE from 'three';

export type Pattern = 'plaster' | 'planks' | 'wood' | 'fabric' | 'woven' | 'paper' | 'paint';

function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

/** Value-noise helper on a w x h grid (wraps), returns 0..1. */
function noise2(w: number, h: number, cells: number, r: () => number): (x: number, y: number) => number {
  const g: number[] = [];
  for (let i = 0; i < cells * cells; i++) g.push(r());
  const at = (i: number, j: number): number => g[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
  return (x, y) => {
    const fx = (x / w) * cells, fy = (y / h) * cells;
    const i = Math.floor(fx), j = Math.floor(fy);
    const tx = fx - i, ty = fy - j;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * sx;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * sx;
    return a + (b - a) * sy;
  };
}

/** Height/brightness field 0..1 for a pattern at pixel (x, y) of an n x n tile. */
function field(p: Pattern, n: number, seed: number): (x: number, y: number) => number {
  const r = rng(seed);
  const nA = noise2(n, n, Math.max(2, Math.round(n / 8)), r);
  const nB = noise2(n, n, Math.max(4, Math.round(n / 3)), r);
  switch (p) {
    case 'plaster': return (x, y) => 0.82 + 0.1 * nA(x, y) + 0.08 * nB(x, y);
    case 'paint': return (x, y) => 0.92 + 0.06 * nB(x, y);
    case 'paper': return (x, y) => 0.9 + 0.06 * nB(x, y) + 0.04 * nA(x, y);
    case 'planks': {
      const rows = 4;
      const offs = Array.from({ length: rows }, () => r());
      const tone = Array.from({ length: rows * 3 }, () => 0.8 + 0.2 * r());
      return (x, y) => {
        const row = Math.floor((y / n) * rows);
        const fy = ((y / n) * rows) % 1;
        const u = ((x / n) + offs[row]) % 1;
        const seg = Math.floor(u * 3);
        const seamX = (u * 3) % 1;
        const grain = 0.5 + 0.5 * Math.sin((y * 0.9 + nA(x, y) * 14) * (6.28 / Math.max(2, n / 16)));
        let v = tone[row * 3 + seg] * (0.86 + 0.1 * grain);
        if (fy < 1.5 / (n / rows) || seamX < 1 / (n / 3)) v *= n < 64 ? 0.78 : 0.6;
        return v;
      };
    }
    case 'wood': {
      // grain lines run along x: a few rings per tile, gently warped by low-frequency noise, plus fine streaks
      const warp = noise2(n, n, 3, r);
      const streak = noise2(n, n, Math.max(4, Math.round(n / 4)), r);
      const rings = n < 64 ? 3 : 7;
      return (x, y) => {
        const g = 0.5 + 0.5 * Math.sin(((y / n) * rings + warp(x, y) * 1.2) * Math.PI * 2);
        const fine = streak((x * 0.25) % n, y);
        return 0.7 + 0.16 * g * g + 0.1 * fine;
      };
    }
    case 'fabric': return (x, y) => {
      const w = ((x + y) % 2 === 0 ? 1 : 0.9);
      return (0.84 + 0.1 * nB(x, y)) * (n >= 64 ? w : 1) + (n < 64 ? 0.06 * w : 0);
    };
    case 'woven': return (x, y) => {
      // rug: border bands + a diamond field
      const u = x / n, v = y / n;
      const edge = Math.min(u, v, 1 - u, 1 - v);
      if (edge < 0.06) return 0.55;
      if (edge < 0.1) return 1.0;
      if (edge < 0.13) return 0.7;
      const d = Math.abs(((u * 4) % 1) - 0.5) + Math.abs(((v * 4) % 1) - 0.5);
      return (d < 0.22 ? 1.0 : d < 0.3 ? 0.62 : 0.8) * (0.92 + 0.08 * nB(x, y));
    };
  }
}

export interface PatternSet { map: THREE.CanvasTexture; normal?: THREE.CanvasTexture; rough?: THREE.CanvasTexture }

export interface PatternOpts { size: number; nearest: boolean; normals: boolean; repeat: [number, number]; seed?: number; normalStrength?: number }

const cache = new Map<string, PatternSet>();

export function patternTextures(p: Pattern, o: PatternOpts): PatternSet {
  const key = `${p}:${o.size}:${o.nearest}:${o.normals}:${o.repeat.join('x')}:${o.seed ?? 1}:${o.normalStrength ?? ''}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const n = o.size;
  const f = field(p, n, o.seed ?? 7);
  const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = Math.min(1, Math.max(0, f(x, y)));
  const mk = (fill: (i: number, x: number, y: number, d: Uint8ClampedArray) => void, srgb: boolean): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d')!;
    const img = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) fill((y * n + x) * 4, x, y, img.data);
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(o.repeat[0], o.repeat[1]);
    if (o.nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } else { t.anisotropy = 4; }
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  const set: PatternSet = {
    map: mk((i, x, y, d) => { const v = Math.round(h[y * n + x] * 255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }, true),
  };
  if (o.normals) {
    const s = o.normalStrength ?? 2.5;
    const H = (x: number, y: number): number => h[((y + n) % n) * n + ((x + n) % n)];
    set.normal = mk((i, x, y, d) => {
      const dx = (H(x + 1, y) - H(x - 1, y)) * s, dy = (H(x, y + 1) - H(x, y - 1)) * s;
      const l = Math.hypot(dx, dy, 1);
      d[i] = Math.round((-dx / l * 0.5 + 0.5) * 255); d[i + 1] = Math.round((dy / l * 0.5 + 0.5) * 255); d[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); d[i + 3] = 255;
    }, false);
    set.rough = mk((i, x, y, d) => { const v = Math.round((0.55 + 0.4 * (1 - h[y * n + x])) * 255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }, false);
  }
  cache.set(key, set);
  return set;
}

/** Forget cached textures (disposal is done by the scene's resource tracker). */
export function clearPatternCache(): void { cache.clear(); }
