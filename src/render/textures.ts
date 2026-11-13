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

export interface PatternSet {
  map: THREE.CanvasTexture; normal?: THREE.CanvasTexture; rough?: THREE.CanvasTexture;
  /** Mean of the colour map in linear light (the sRGB-encoded grey decoded). A palette colour multiplied
   *  by this map renders this much darker on average; dividing the colour by it restores the palette value
   *  (Kit option `normalizeMaps`). */
  meanLinear: number;
}

export interface PatternOpts { size: number; nearest: boolean; normals: boolean; repeat: [number, number]; seed?: number; normalStrength?: number }

/** Generated images (CPU canvases) are kept across treatment switches: generating a 1024 px pattern takes
 *  ~0.2-0.4 s on a desktop CPU, so Stage 1's regenerate-per-variant approach (one image per repeat value)
 *  would cost seconds at the close-up resolution. GPU textures are per scene and disposed with it. */
const images = new Map<string, HTMLCanvasElement>();
const heights = new Map<string, Float32Array>();
const means = new Map<string, number>();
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
  let mean = means.get(base);
  if (mean === undefined) {
    let acc = 0;
    for (let i = 0; i < hh.length; i++) { const v = Math.round(hh[i] * 255) / 255; acc += v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    mean = acc / hh.length;
    means.set(base, mean);
  }
  const set: PatternSet = { map: texture(`${base}:map:${o.nearest}`, mapC, o, true), meanLinear: mean };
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
  for (const t of maskBases.values()) t.dispose();
  bases.clear();
  maskBases.clear();
  sets.clear();
}

// ------------------------------------------------------------------ multi-colour pattern masks
/** Masks for surfaces that show more than one palette colour (wrapping paper, the rug). Channels: R = weight
 *  of the second colour, G = weight of the third (usually metallic gold), B = surface detail brightness
 *  (1 = none). Stored as data (no colour-space decode). Drawn in code like the grey patterns. */
export type Mask = 'stripes' | 'dots' | 'plaid' | 'stars' | 'rug' | 'diamonds';

function maskField(k: Mask, n: number, seed: number): (x: number, y: number) => [number, number, number] {
  const r = rng(seed);
  const grain = noise2(n, n, Math.max(4, Math.round(n / 3)), r), drift = noise2(n, n, 3, r);
  const detail = (x: number, y: number): number => 0.93 + 0.05 * grain(x, y) + 0.02 * drift(x, y);
  const aa = (d: number, w: number): number => Math.min(1, Math.max(0, 0.5 - d / w)); // ~1 px soft edge
  const px = 1 / n;
  switch (k) {
    case 'stripes': return (x, y) => {
      // diagonal candy stripe (2nd colour) with a fine gold pinstripe either side
      const u = ((x + y) / n) * 4 % 1;
      const band = aa(Math.abs(u - 0.5) - 0.17, 2 * px * 4);
      const pin = aa(Math.abs(Math.abs(u - 0.5) - 0.24) - 0.012, 2 * px * 4);
      return [band, pin, detail(x, y)];
    };
    case 'dots': return (x, y) => {
      // offset polka dots (2nd colour), tiny gold dots between them
      const cell = n / 6, cx = x / cell, cy = y / cell, row = Math.floor(cy);
      const fx = (cx + (row % 2) * 0.5) % 1 - 0.5, fy = cy % 1 - 0.5;
      const big = aa(Math.hypot(fx, fy) - 0.2, 2 / cell);
      const gx = (cx + (row % 2) * 0.5 + 0.5) % 1 - 0.5, gy = (cy + 0.5) % 1 - 0.5;
      const small = aa(Math.hypot(gx, gy) - 0.06, 2 / cell);
      return [big, small, detail(x, y)];
    };
    case 'plaid': return (x, y) => {
      // tartan: broad bands of the 2nd colour both ways (crossings stronger), thin gold lines
      const u = (x / n) * 3 % 1, v = (y / n) * 3 % 1;
      const bu = aa(Math.abs(u - 0.5) - 0.16, 4 * px * 3), bv = aa(Math.abs(v - 0.5) - 0.16, 4 * px * 3);
      const lu = aa(Math.abs(u - 0.06) - 0.012, 3 * px * 3), lv = aa(Math.abs(v - 0.06) - 0.012, 3 * px * 3);
      const twill = 0.96 + 0.04 * (((x + y) >> 1) % 2);
      return [Math.min(1, 0.45 * bu + 0.45 * bv + 0.25 * bu * bv), Math.max(lu, lv), detail(x, y) * twill];
    };
    case 'stars': return (x, y) => {
      // scattered small five-point gold stars on the plain paper
      const cell = n / 5, i = Math.floor(x / cell), j = Math.floor(y / cell);
      const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, jx = (h - Math.floor(h)) * 0.4 - 0.2, jy = ((h * 7.13) % 1 + 1) % 1 * 0.4 - 0.2;
      const fx = (x / cell) % 1 - 0.5 - jx, fy = (y / cell) % 1 - 0.5 - jy;
      const a = Math.atan2(fy, fx), rr = Math.hypot(fx, fy);
      const edge = 0.13 * (0.55 + 0.45 * Math.pow(Math.abs(Math.cos(((a + Math.PI / 2) * 5) / 2)), 2.2));
      return [0, aa(rr - edge, 2 / cell), detail(x, y)];
    };
    case 'diamonds': return (x, y) => {
      // harlequin lattice (2nd colour) with gold seams
      const u = (x / n) * 4 % 1 - 0.5, v = (y / n) * 4 % 1 - 0.5;
      const d = Math.abs(u) + Math.abs(v);
      return [aa(d - 0.42, 8 * px), aa(Math.abs(d - 0.48) - 0.015, 8 * px), detail(x, y)];
    };
    case 'rug': return (x, y) => {
      // one rug across the whole texture (base colour = the field, 2nd = ivory, 3rd = gold thread):
      // ivory guard, gold line, a border band with an ivory diamond chain, gold line, ivory guard, then a
      // field with a faint ivory lattice and gold knots at its crossings, and a stepped central medallion
      const fr = (t: number): number => t - Math.floor(t);
      const u = x / n, v = y / n, e = Math.min(u, v, 1 - u, 1 - v);
      const weave = 0.9 + 0.06 * (((x >> 1) + (y >> 1)) % 2) + 0.04 * grain(x, y);
      const line = (d: number, w: number): number => aa(Math.abs(d) - w, 1.5 * px);
      let ivory = 0, gold = 0;
      if (e < 0.02) ivory = 1;
      else if (e < 0.1) {
        gold = Math.max(line(e - 0.024, 0.0035), line(e - 0.096, 0.0035));
        // diamond chain along the band (runs along whichever edge is nearest)
        const along = (Math.min(u, 1 - u) < Math.min(v, 1 - v) ? v : u) * 26, w = (e - 0.06) / 0.03;
        const dd = Math.abs(fr(along) - 0.5) * 2 + Math.abs(w);
        ivory = Math.max(aa(dd - 0.62, 0.08), 0) * (1 - aa(dd - 0.3, 0.08)) + aa(dd - 0.16, 0.08);
      } else if (e < 0.11) ivory = 1;
      else {
        const lu = (u - 0.5) * 6, lv = (v - 0.5) * 9;
        const du = Math.abs(fr(lu + lv) - 0.5), dv = Math.abs(fr(lu - lv) - 0.5);
        ivory = 0.32 * Math.max(line(du - 0.5 + 0.02, 0.012), line(dv - 0.5 + 0.02, 0.012));
        const knot = Math.hypot(fr(lu + lv + 0.5) - 0.5, fr(lu - lv + 0.5) - 0.5);
        gold = aa(knot - 0.05, 0.03);
        // medallion: stepped diamond with gold outlines, ivory band, inner field, ivory rosette
        const md = Math.abs((u - 0.5) / 0.2) + Math.abs((v - 0.5) / 0.28);
        if (md < 1.04) {
          ivory = md > 0.88 ? 1 : md > 0.6 ? 0 : md > 0.5 ? 0.9 : md > 0.22 ? 0.12 * line(fr(md * 12) - 0.5, 0.2) : 1;
          gold = Math.max(line(md - 1.0, 0.012), line(md - 0.86, 0.01), line(md - 0.48, 0.01), line(md - 0.2, 0.012));
          const ro = Math.hypot((u - 0.5) / 0.2, (v - 0.5) / 0.28), ang = Math.atan2(v - 0.5, u - 0.5);
          if (md < 0.2) { ivory = 1 - aa(ro - 0.07 - 0.03 * Math.cos(ang * 8), 0.02); gold = Math.max(gold, aa(ro - 0.035, 0.015)); }
        }
      }
      return [Math.min(1, ivory), Math.min(1, gold), weave];
    };
  }
}

const maskBases = new Map<string, THREE.CanvasTexture>();
/** A mask texture (cached image, per-scene GPU texture) with the given repeat. */
export function maskTexture(k: Mask, size: number, repeat: [number, number] = [1, 1]): THREE.CanvasTexture {
  const key = `mask:${k}:${size}`;
  let base = maskBases.get(key);
  if (!base) {
    const f = maskField(k, size, 11);
    const c = image(key, size, (i, x, y, d) => { const [a, b, det] = f(x, y); d[i] = Math.round(a * 255); d[i + 1] = Math.round(b * 255); d[i + 2] = Math.round(det * 255); d[i + 3] = 255; });
    base = new THREE.CanvasTexture(c);
    base.wrapS = base.wrapT = k === 'rug' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    base.anisotropy = 4;
    base.colorSpace = THREE.NoColorSpace;
    maskBases.set(key, base);
  }
  const t = base.clone();
  t.repeat.set(repeat[0], repeat[1]);
  return t;
}
