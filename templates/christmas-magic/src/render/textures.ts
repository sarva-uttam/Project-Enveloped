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
export type Mask = 'stripes' | 'dots' | 'plaid' | 'stars' | 'diamonds' | DrawnMask;
/** Masks drawn as one picture across a whole surface (not tiled), with vector strokes: the rug, the console
 *  runner (top and pointed drape unfolded into one image) and the tree skirt. */
export type DrawnMask = 'rug' | 'runner' | 'skirt';
export const DRAWN_MASKS: readonly DrawnMask[] = ['rug', 'runner', 'skirt'];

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
    default: throw new Error(`${k} is a drawn mask`);
  }
}

const maskBases = new Map<string, THREE.CanvasTexture>();
/** A mask texture (cached image, per-scene GPU texture) with the given repeat. */
export function maskTexture(k: Mask, size: number, repeat: [number, number] = [1, 1], aspect = 1): THREE.CanvasTexture {
  const drawn = (DRAWN_MASKS as readonly string[]).includes(k);
  const key = `mask:${k}:${size}:${drawn ? aspect.toFixed(3) : ''}`;
  let base = maskBases.get(key);
  if (!base) {
    let c: HTMLCanvasElement;
    if (drawn) c = drawnMask(k as DrawnMask, size, Math.max(16, Math.round(size * aspect)));
    else {
      const f = maskField(k, size, 11);
      c = image(key, size, (i, x, y, d) => { const [a, b, det] = f(x, y); d[i] = Math.round(a * 255); d[i + 1] = Math.round(b * 255); d[i + 2] = Math.round(det * 255); d[i + 3] = 255; });
    }
    base = new THREE.CanvasTexture(c);
    base.wrapS = base.wrapT = drawn ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    base.anisotropy = 4;
    base.colorSpace = THREE.NoColorSpace;
    maskBases.set(key, base);
  }
  const t = base.clone();
  t.repeat.set(repeat[0], repeat[1]);
  return t;
}

// ------------------------------------------------------------------ drawn masks (rug, runner, skirt)
/** Runner proportions (metres): width, flat length on the console top, drape length to the point. Shared
 *  with the runner geometry (src/christmas/furniture.ts) so the drawn border follows the cloth's outline. */
export const RUNNER_SHAPE = { w: 0.34, top: 0.42, drape: 0.24, point: 0.11 } as const;

/** Inward offset of a convex polygon (clockwise or anticlockwise, given in drawing order). */
function insetPolygon(pts: [number, number][], d: number): [number, number][] {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n]; area += x0 * y1 - x1 * y0; }
  const sgn = area > 0 ? 1 : -1;
  const lines = pts.map((p, i) => {
    const q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    const nx = (-dy / l) * sgn, ny = (dx / l) * sgn; // inward normal
    return { px: p[0] + nx * d, py: p[1] + ny * d, dx, dy };
  });
  return lines.map((a, i) => {
    const b = lines[(i + n - 1) % n];
    const den = a.dx * b.dy - a.dy * b.dx;
    if (Math.abs(den) < 1e-9) return [a.px, a.py] as [number, number];
    const t = ((b.px - a.px) * b.dy - (b.py - a.py) * b.dx) / den;
    return [a.px + a.dx * t, a.py + a.dy * t] as [number, number];
  });
}

/** A gold vine along a sampled path (s in 0..1 -> point and unit normal): a gently waving stem with a leaf
 *  pair and a small curl in every period. `amp`, `period`, `lw` in pixels. */
function vine(g: CanvasRenderingContext2D, at: (s: number) => { x: number; y: number; nx: number; ny: number }, length: number, amp: number, period: number, lw: number): void {
  const n = Math.max(1, Math.round(length / period)), steps = Math.max(8, Math.round(length / 2));
  const pt = (s: number): { x: number; y: number; tx: number; ty: number; nx: number; ny: number } => {
    const p = at(s), w = amp * Math.sin(2 * Math.PI * n * s);
    const q = at(Math.min(1, s + 1e-3)), r = at(Math.max(0, s - 1e-3));
    const tl = Math.hypot(q.x - r.x, q.y - r.y) || 1;
    return { x: p.x + p.nx * w, y: p.y + p.ny * w, tx: (q.x - r.x) / tl, ty: (q.y - r.y) / tl, nx: p.nx, ny: p.ny };
  };
  g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= steps; i++) { const p = pt(i / steps); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }
  g.stroke();
  const leaf = (x: number, y: number, ang: number, L: number): void => {
    g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.ellipse(L / 2, 0, L / 2, L / 5.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
  };
  for (let i = 0; i < n * 2; i++) {
    const s = (i + 0.5) / (2 * n), p = pt(s), side = i % 2 ? 1 : -1;
    const base = Math.atan2(p.ty, p.tx);
    // leaf pair leaning forward off the stem toward the outside of the wave
    leaf(p.x, p.y, base + side * 0.75, amp * 1.5);
    leaf(p.x, p.y, base + side * 0.25 + Math.PI * 0.12 * side, amp * 1.0);
    // curl at the crest
    const c = pt((i + 1) / (2 * n) - 0.25 / (2 * n));
    const cx = c.x + c.nx * side * amp * 0.55, cy = c.y + c.ny * side * amp * 0.55;
    g.lineWidth = lw * 0.8;
    g.beginPath(); g.arc(cx, cy, amp * 0.4, base, base + Math.PI * 1.4 * side, side < 0); g.stroke();
    g.beginPath(); g.arc(cx, cy, amp * 0.1, 0, Math.PI * 2); g.fill();
    g.lineWidth = lw;
  }
}

/** Corner rosette: four leaves round a dot. */
function rosette(g: CanvasRenderingContext2D, x: number, y: number, r: number, rot = Math.PI / 4): void {
  for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y); g.rotate(rot + (k * Math.PI) / 2); g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.55, r * 0.22, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
  g.beginPath(); g.arc(x, y, r * 0.22, 0, Math.PI * 2); g.fill();
}

function strokePoly(g: CanvasRenderingContext2D, pts: [number, number][], lw: number): void {
  g.lineWidth = lw; g.lineJoin = 'miter'; g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath(); g.stroke();
}

/** Drawn mask image (W x H px): G = gold thread, B = surface detail (weave/pile) darkened where a band is
 *  shaded, R = 0 (unused). The gold and the shading are vector-drawn, so edges stay clean at any size. */
function drawnMask(k: DrawnMask, W: number, H: number): HTMLCanvasElement {
  const key = `drawn:${k}:${W}x${H}`;
  const hit = images.get(key);
  if (hit) return hit;
  const layer = (): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = g.strokeStyle = '#fff'; return [c, g]; };
  const [, gold] = layer(), [, shade] = layer();
  if (k === 'rug') {
    // rug 1.9 x 1.25 m at default: quiet cranberry field; a slightly deeper border band between two fine
    // gold lines carrying a gold vine scroll, rosettes at the corners, a hairline inner guard
    const ppm = W / 1.9, m = (x: number): number => x * ppm;
    const band0 = m(0.045), band1 = m(0.155);
    shade.fillRect(0, 0, W, H); shade.fillStyle = '#000'; shade.fillRect(band1, band1, W - 2 * band1, H - 2 * band1);
    shade.fillStyle = '#555'; shade.fillRect(0, 0, W, band0 * 0.6); shade.fillRect(0, H - band0 * 0.6, W, band0 * 0.6); shade.fillRect(0, 0, band0 * 0.6, H); shade.fillRect(W - band0 * 0.6, 0, band0 * 0.6, H);
    const rect = (d: number): [number, number][] => [[d, d], [W - d, d], [W - d, H - d], [d, H - d]];
    strokePoly(gold, rect(band0), m(0.006));
    strokePoly(gold, rect(band1), m(0.005));
    strokePoly(gold, rect(band1 + m(0.022)), m(0.0018));
    const mid = (band0 + band1) / 2, amp = m(0.026), lw = m(0.0045), gap = m(0.09);
    const seg = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number): void => {
      const L = Math.hypot(x1 - x0, y1 - y0);
      vine(gold, (s) => ({ x: x0 + (x1 - x0) * s, y: y0 + (y1 - y0) * s, nx, ny }), L, amp, m(0.2), lw);
    };
    seg(mid + gap, mid, W - mid - gap, mid, 0, 1); seg(W - mid - gap, H - mid, mid + gap, H - mid, 0, -1);
    seg(mid, H - mid - gap, mid, mid + gap, 1, 0); seg(W - mid, mid + gap, W - mid, H - mid - gap, -1, 0);
    for (const [x, y] of rect(mid)) rosette(gold, x, y, m(0.05));
  } else if (k === 'runner') {
    // unfolded runner: flat part (y 0 .. top) then the drape ending in a point at the bottom of the image
    const S = RUNNER_SHAPE, L = S.top + S.drape, sx = W / S.w, sy = H / L;
    const P = (x: number, y: number): [number, number] => [x * sx, y * sy];
    const outline: [number, number][] = [[0, 0], [S.w, 0], [S.w, L - S.point], [S.w / 2, L], [0, L - S.point]];
    const px = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => P(x, y));
    // inset in metres (sx ~ sy by construction)
    strokePoly(gold, px(insetPolygon(outline, 0.016)), 0.0035 * sx);
    strokePoly(gold, px(insetPolygon(outline, 0.026)), 0.0014 * sx);
    shade.fillRect(0, 0, W, H); shade.fillStyle = '#000';
    const inner = px(insetPolygon(outline, 0.016));
    shade.beginPath(); inner.forEach(([x, y], i) => (i ? shade.lineTo(x, y) : shade.moveTo(x, y))); shade.closePath(); shade.fill();
    // vine flourish in the drape: up the centre from the point, and a short scroll each side
    const tipY = L - 0.045, top = S.top + 0.02;
    vine(gold, (s) => { const [x, y] = P(S.w / 2, tipY - (tipY - top) * s); return { x, y, nx: 1, ny: 0 }; }, (tipY - top) * sy, 0.01 * sx, 0.06 * sy, 0.0026 * sx);
    rosette(gold, ...P(S.w / 2, top - 0.012), 0.022 * sx);
    rosette(gold, ...P(S.w / 2, 0.05), 0.02 * sx);
  } else {
    // round tree skirt: deeper border ring between gold lines with a vine running round it
    const c = W / 2, R = W / 2;
    shade.beginPath(); shade.arc(c, c, R, 0, Math.PI * 2); shade.arc(c, c, R * 0.82, 0, Math.PI * 2, true); shade.fill();
    gold.lineWidth = R * 0.012; gold.beginPath(); gold.arc(c, c, R * 0.955, 0, Math.PI * 2); gold.stroke();
    gold.lineWidth = R * 0.009; gold.beginPath(); gold.arc(c, c, R * 0.82, 0, Math.PI * 2); gold.stroke();
    const rv = R * 0.887;
    vine(gold, (s) => { const a = s * Math.PI * 2; return { x: c + Math.cos(a) * rv, y: c + Math.sin(a) * rv, nx: Math.cos(a), ny: Math.sin(a) }; }, Math.PI * 2 * rv, R * 0.032, R * 0.22, R * 0.009);
  }
  const gd = gold.getImageData(0, 0, W, H).data, sd = shade.getImageData(0, 0, W, H).data;
  const r = rng(29);
  const grain = noise2(W, H, Math.max(8, Math.round(W / 3)), r), drift = noise2(W, H, 5, r);
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const og = out.getContext('2d')!;
  const img = og.createImageData(W, H), d = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const pile = 0.93 + 0.045 * grain(x, y) + 0.025 * drift(x, y);
    d[i] = 0; d[i + 1] = gd[i]; d[i + 2] = Math.round(255 * pile * (1 - 0.2 * (sd[i] / 255))); d[i + 3] = 255;
  }
  og.putImageData(img, 0, 0);
  images.set(key, out);
  return out;
}
