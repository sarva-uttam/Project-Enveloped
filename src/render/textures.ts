// Procedural greyscale surface patterns drawn in code (no image files). A material's palette colour
// multiplies the pattern, so palette changes never redraw textures. Size sets the treatment's detail.
import * as THREE from 'three';

export type Pattern = 'plaster' | 'planks' | 'wood' | 'fabric' | 'woven' | 'paper' | 'paint' | 'needles' | 'brushed';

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
    case 'plaster': return (x, y) => 0.86 + 0.07 * nA(x, y) + 0.05 * nB(x, y); // Stage 1: 0.1/0.08 read as blotchy behind the reveal
    case 'paint': return (x, y) => 0.92 + 0.06 * nB(x, y);
    case 'needles': {
      // evergreen fronds (Christmas kit): dense short needles angled off a centre rib (u runs along the
      // frond), with darker gaps between them and a little tonal drift so instanced fronds do not repeat
      const drift = noise2(n, n, 3, r);
      const jitter = noise2(n, n, Math.max(8, Math.round(n / 4)), r);
      return (x, y) => {
        const u = x / n, v = y / n, side = v < 0.5 ? 1 : -1;
        const rib = Math.exp(-Math.pow((v - 0.5) * 18, 2));
        const k = (u * 34 + Math.abs(v - 0.5) * 22 * side + jitter(x, y) * 0.8) % 1;
        const needle = Math.pow(0.5 + 0.5 * Math.cos(k * Math.PI * 2), 3);
        return 0.58 + 0.3 * needle + 0.08 * rib + 0.08 * drift(x, y);
      };
    }
    case 'brushed': return (x, y) => 0.86 + 0.08 * nB((x * 0.05) % n, y) + 0.05 * nA(x, y); // fine streaks along x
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
      // grain runs along x. Ring lines are thin and uneven (warped by low-frequency noise and pinched by a
      // second warp), pores are short streaks stretched along the grain, and a broad tone drift breaks up
      // the tile so repeats are not obvious. Small tiles (pixel treatment) keep a few bold rings.
      const warp = noise2(n, n, 3, r), warp2 = noise2(n, n, 5, r);
      const pores = noise2(n, n, Math.max(8, Math.round(n / 3)), r);
      const drift = noise2(n, n, 2, r);
      const rings = n < 64 ? 3 : 16;
      return (x, y) => {
        const ph = (y / n) * rings + warp(x, y) * 2.2 + warp2(x, y) * 0.6;
        const ring = Math.pow(0.5 + 0.5 * Math.cos(ph * Math.PI * 2), n < 64 ? 2 : 6); // thin late-wood lines
        const pore = pores((x * 0.12) % n, y); // stretched 8x along the grain
        return 0.74 + 0.08 * drift(x, y) - 0.12 * ring - (n < 64 ? 0 : 0.07 * Math.max(0, pore - 0.55) * 2.2) + 0.04 * pore;
      };
    }
    case 'fabric': {
      if (n < 64) return (x, y) => { const w = ((x + y) % 2 === 0 ? 1 : 0.9); return 0.84 + 0.1 * nB(x, y) + 0.06 * w; };
      // plain weave: threads alternate over/under on a period of n/64 px (the 1-px checker of Stage 1
      // shimmered at a distance), with slubs (thread-thickness noise) and a faint colour drift
      const p = Math.max(4, Math.round(n / 64));
      const slub = noise2(n, n, Math.max(8, Math.round(n / 6)), r);
      return (x, y) => {
        const cx = x / p, cy = y / p, ix = Math.floor(cx), iy = Math.floor(cy);
        const warpOver = (ix + iy) % 2 === 0;
        const a = Math.sin(Math.PI * (cx - ix)), b = Math.sin(Math.PI * (cy - iy));
        const hgt = warpOver ? 0.6 + 0.4 * a * (0.6 + 0.4 * b) : 0.6 + 0.4 * b * (0.6 + 0.4 * a);
        return 0.66 + 0.24 * hgt + 0.06 * slub(x, y) + 0.04 * nA(x, y);
      };
    }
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

/** Generated images (CPU canvases) are kept across treatment switches: generating a 1024 px pattern takes
 *  ~0.2-0.4 s on a desktop CPU, so Stage 1's regenerate-per-variant approach (one image per repeat value)
 *  would cost seconds at the close-up resolution. GPU textures are per scene and disposed with it. */
const images = new Map<string, HTMLCanvasElement>();
const heights = new Map<string, Float32Array>();
/** Per-scene textures: one per image (shared GPU upload), plus clones carrying each surface's repeat. */
const bases = new Map<string, THREE.CanvasTexture>();
const sets = new Map<string, PatternSet>();

function image(key: string, n: number, fill: (i: number, x: number, y: number, d: Uint8ClampedArray) => void): HTMLCanvasElement {
  const hit = images.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) fill((y * n + x) * 4, x, y, img.data);
  g.putImageData(img, 0, 0);
  images.set(key, c);
  return c;
}

function texture(key: string, c: HTMLCanvasElement, o: PatternOpts, srgb: boolean): THREE.CanvasTexture {
  let base = bases.get(key);
  if (!base) {
    base = new THREE.CanvasTexture(c);
    base.wrapS = base.wrapT = THREE.RepeatWrapping;
    if (o.nearest) { base.magFilter = THREE.NearestFilter; base.minFilter = THREE.NearestFilter; base.generateMipmaps = false; } else { base.anisotropy = 4; }
    base.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    bases.set(key, base);
  }
  const t = base.clone(); // shares the image source: one upload however many repeats use it
  t.repeat.set(o.repeat[0], o.repeat[1]);
  return t;
}

export function patternTextures(p: Pattern, o: PatternOpts): PatternSet {
  const s = o.normalStrength ?? 2.5;
  const key = `${p}:${o.size}:${o.nearest}:${o.normals}:${o.repeat.join('x')}:${o.seed ?? 1}:${s}`;
  const hit = sets.get(key);
  if (hit) return hit;
  const n = o.size;
  const base = `${p}:${n}:${o.seed ?? 7}`;
  let h = heights.get(base);
  if (!h) {
    const f = field(p, n, o.seed ?? 7);
    h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = Math.min(1, Math.max(0, f(x, y)));
    heights.set(base, h);
  }
  const hh = h;
  const mapC = image(`${base}:map`, n, (i, x, y, d) => { const v = Math.round(hh[y * n + x] * 255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; });
  const set: PatternSet = { map: texture(`${base}:map:${o.nearest}`, mapC, o, true) };
  if (o.normals) {
    const H = (x: number, y: number): number => hh[((y + n) % n) * n + ((x + n) % n)];
    const nC = image(`${base}:normal:${s}`, n, (i, x, y, d) => {
      const dx = (H(x + 1, y) - H(x - 1, y)) * s, dy = (H(x, y + 1) - H(x, y - 1)) * s;
      const l = Math.hypot(dx, dy, 1);
      d[i] = Math.round((-dx / l * 0.5 + 0.5) * 255); d[i + 1] = Math.round((dy / l * 0.5 + 0.5) * 255); d[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); d[i + 3] = 255;
    });
    // roughness map multiplies the material's roughness, so keep it near 1: the material value is the real
    // surface roughness and the map only adds variation (Stage 1's 0.55..0.95 range made every surface
    // ~30 % glossier than specified, e.g. wood at 0.45 rendered at 0.25-0.43: the plastic look)
    const rC = image(`${base}:rough`, n, (i, x, y, d) => { const v = Math.round((0.84 + 0.16 * (1 - hh[y * n + x])) * 255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; });
    set.normal = texture(`${base}:normal:${s}`, nC, o, false);
    set.rough = texture(`${base}:rough`, rC, o, false);
  }
  sets.set(key, set);
  return set;
}

/** Forget this scene's textures (GPU disposal is done by the scene's resource tracker). Generated images
 *  are kept for the next scene. */
export function clearPatternCache(): void {
  for (const t of bases.values()) t.dispose();
  bases.clear();
  sets.clear();
}
