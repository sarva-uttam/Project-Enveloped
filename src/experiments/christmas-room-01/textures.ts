// Christmas room experiment 01: the room's pixel-art textures, drawn after the reference (timber boards,
// fieldstone, the long snowflake rug, velvet, tartan, knits, stockings, wrapping papers, book spines, the snowy
// village outside the window). Each is created once per scene (Build.tex cache).
import type * as THREE from 'three';
import type { Build } from './core';
import { C, Pix, pixTexture, SNOWFLAKE_9, SNOWFLAKE_15, REINDEER, HOLLY, MINI_TREE, GINGER } from './pixel';

const lerpHex = (a: string, b: string, t: number): string => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number): number => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

/** Boards running along the texture's v axis (floor along z, walls vertical). */
function boards(p: Pix, n: number, base: readonly string[], gap: string, hi: string, grain: string): void {
  const bw = p.w / n;
  for (let b = 0; b < n; b++) {
    const x0 = b * bw, col = base[Math.floor(p.rnd() * base.length)];
    p.rect(x0, 0, bw, p.h, col);
    for (let k = 0; k < bw * 1.6; k++) { // lengthwise grain runs
      const gx = x0 + 1 + Math.floor(p.rnd() * (bw - 2)), gy = Math.floor(p.rnd() * p.h), len = 3 + Math.floor(p.rnd() * 9);
      p.rect(gx, gy, 1, len, grain);
    }
    if (p.rnd() < 0.5) { const ky = Math.floor(p.rnd() * (p.h - 4)); const kx = x0 + 2 + Math.floor(p.rnd() * (bw - 5)); p.rect(kx, ky, 2, 3, gap); p.px(kx, ky + 1, grain); } // knot
    p.rect(x0, 0, 1, p.h, gap); // gap
    p.rect(x0 + 1, 0, 1, p.h, hi); // lit edge
    const jy = Math.floor(p.rnd() * p.h); p.rect(x0, jy, bw, 1, gap); // butt joint
  }
}

export const floorTex = (b: Build): THREE.Texture => b.tex('floor', () => pixTexture(64, 64, (p) =>
  boards(p, 4, [C.wood, '#84522a', '#6e4220'], C.woodDeep, C.woodLight, C.woodDark), { wrap: true, seed: 3 }));

export const wallTex = (b: Build): THREE.Texture => b.tex('wall', () => pixTexture(64, 64, (p) =>
  boards(p, 4, ['#74442a', '#6a3e24', '#7c4c2e'], C.woodDeep, '#a06a3e', '#4a2814'), { wrap: true, seed: 5 }));

export const ceilingTex = (b: Build): THREE.Texture => b.tex('ceiling', () => pixTexture(64, 64, (p) =>
  boards(p, 5, ['#5e3a1e', '#664022', '#56341a'], C.woodDeep, '#7e5230', '#3e2412'), { wrap: true, seed: 7 }));

/** Dark structural timber: grain along u. */
export const beamTex = (b: Build): THREE.Texture => b.tex('beam', () => pixTexture(32, 16, (p) => {
  p.fill('#5a341a');
  for (let k = 0; k < 40; k++) p.rect(Math.floor(p.rnd() * 32), Math.floor(p.rnd() * 16), 3 + Math.floor(p.rnd() * 8), 1, p.rnd() < 0.5 ? '#40220e' : '#6e4422');
  p.hline(0, 31, 0, '#7e5230');
}, { wrap: true, seed: 9 }));

/** Fieldstone: irregular courses of warm beige blocks, dark mortar, lit top-left edges. */
export const stoneTex = (b: Build): THREE.Texture => b.tex('stone', () => pixTexture(64, 64, (p) => {
  p.fill(C.mortar);
  const tones = ['#c8ae88', '#d4ba92', '#b89c78', '#ccb08a', '#a88e6c', '#dcc49c'];
  let y = 0;
  while (y < 64) {
    const ch = 7 + Math.floor(p.rnd() * 4);
    let x = -Math.floor(p.rnd() * 10);
    while (x < 64) {
      const bw = 9 + Math.floor(p.rnd() * 9), col = tones[Math.floor(p.rnd() * tones.length)];
      for (const ox of [0, -64, 64]) {
        const x0 = x + ox + 1, y0 = y + 1, w = bw - 2, h = Math.min(ch - 2, 64 - y0);
        if (h <= 0) continue;
        p.rect(x0 + 1, y0, w - 2, h, col); p.rect(x0, y0 + 1, w, h - 2, col); // chipped corners
        p.rect(x0 + 1, y0, w - 3, 1, C.stoneLight); p.rect(x0, y0 + 1, 1, h - 3, C.stoneLight);
        p.rect(x0 + 2, y0 + h - 1, w - 3, 1, C.stoneDark); p.rect(x0 + w - 1, y0 + 2, 1, h - 3, C.stoneDark);
        p.speckle(2, C.stoneDark, x0 + 2, y0 + 2, Math.max(1, w - 4), Math.max(1, h - 4));
      }
      x += bw;
    }
    y += ch;
  }
}, { wrap: true, seed: 11 }));

/** The long rug (canvas top = the far end at the hearth). Refinement pass 2: a deep cranberry field with a
 *  low-contrast 2 x 2 weave (no single-texel noise, so it does not shimmer as the camera moves), a wide dark
 *  border carrying a gold scroll vine and holly sprigs between gold and cream rules, three ornate two-tone gold
 *  snowflake medallions down the centre with gold sprigs beside them, and sparse doubled-up snowflakes.
 *  Motif strokes are at least two texels wide. One texture, no tiling. */
export const rugTex = (b: Build): THREE.Texture => b.tex('rug', () => pixTexture(256, 320, (p) => {
  const W = 256, H = 320, F = 8; // fringe (pass 3: the plan's room rug, 2.1 x 2.7 m)
  const R = { base: '#7a1426', weave: '#701224', lift: '#86192c', border: '#4c0a16', borderWeave: '#440914' };
  const G = { gold: '#c99a3e', hi: '#e8c66c', shade: '#8a5a1e', cream: '#e6d2a6' };
  // scaled sprite stamp (each source texel becomes an s x s block)
  const stamp = (rows: readonly string[], x: number, y: number, s: number, map: Record<string, string>): void =>
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = map[row[i]]; if (c) p.rect(x + i * s, y + j * s, s, s, c); } });
  // field with a 2 x 2 block weave
  for (let y = F; y < H - F; y += 2) for (let x = 0; x < W; x += 2) p.rect(x, y, 2, 2, ((x + y) / 2) % 2 ? R.base : R.weave);
  // border band: dark cranberry, its own weave
  const B0 = 4, B1 = 30; // band from B0 to B1 texels in from the edge
  const band = (x: number, y: number, w: number, h: number): void => { for (let yy = y; yy < y + h; yy += 2) for (let xx = x; xx < x + w; xx += 2) p.rect(xx, yy, 2, 2, ((xx + yy) / 2) % 2 ? R.border : R.borderWeave); };
  band(0, F, W, B1); band(0, H - F - B1, W, B1); band(0, F, B1, H - 2 * F); band(W - B1, F, B1, H - 2 * F);
  // rules: outer gold, inner gold + cream + gold
  const frame = (inset: number, w: number, col: string): void => { p.rect(inset, F + inset, W - 2 * inset, w, col); p.rect(inset, H - F - inset - w, W - 2 * inset, w, col); p.rect(inset, F + inset, w, H - 2 * F - 2 * inset, col); p.rect(W - inset - w, F + inset, w, H - 2 * F - 2 * inset, col); };
  frame(1, 3, G.gold); frame(B1, 2, G.gold); frame(B1 + 2, 1, G.cream); frame(B1 + 3, 2, G.shade);
  // scroll vine along the band: a 2-texel gold wave with leaf pairs
  const mid = (B0 + B1) / 2 + 1;
  const vineAlong = (len: number, put: (t: number, o: number) => void): void => { for (let t = 0; t < len; t++) put(t, Math.round(Math.sin(t * 0.21) * 6)); };
  vineAlong(H - 2 * F - 2 * B1, (t, o) => { const y = F + B1 + t; p.rect(mid + o - 1, y, 2, 1, G.gold); p.rect(W - mid - o - 1, y, 2, 1, G.gold); if (t % 15 === 7) { p.rect(mid + o + 1, y - 1, 3, 2, G.hi); p.rect(W - mid - o - 4, y - 1, 3, 2, G.hi); } });
  vineAlong(W - 2 * B1, (t, o) => { const x = B1 + t; p.rect(x, F + mid + o - 1, 1, 2, G.gold); p.rect(x, H - F - mid - o - 1, 1, 2, G.gold); if (t % 15 === 7) { p.rect(x - 1, F + mid + o + 1, 2, 3, G.hi); p.rect(x - 1, H - F - mid - o - 4, 2, 3, G.hi); } });
  // holly sprigs (doubled) at the corners and along the long sides
  const holly = { g: '#2e6e36', d: '#1c4a26', r: '#d0303a' };
  const hollyAt = (x: number, y: number): void => stamp(HOLLY, x, y, 2, holly);
  for (const [x, y] of [[3, F + 3], [W - 17, F + 3], [3, H - F - 17], [W - 17, H - F - 17]] as const) hollyAt(x, y);
  for (let y = F + 90; y < H - F - 80; y += 70) { hollyAt(3, y); hollyAt(W - 17, y); }
  for (let x = 70; x < W - 70; x += 60) { hollyAt(x, F + 3); hollyAt(x, H - F - 17); }
  // field motifs
  const X0 = B1 + 6, X1 = W - B1 - 6;
  const medallion = (cy: number, s: number): void => {
    const c = W / 2, half = 7.5 * s;
    for (let a = 0; a < 16; a++) { const ang = (a / 16) * Math.PI * 2; p.rect(Math.round(c + Math.cos(ang) * (half + 6)) - 1, Math.round(cy + Math.sin(ang) * (half + 6)) - 1, 2, 2, G.shade); }
    stamp(SNOWFLAKE_15, c - half + 1, cy - half + 1, s, { a: G.shade });
    stamp(SNOWFLAKE_15, c - half, cy - half, s, { a: G.gold });
    p.disc(c, cy, s * 1.6, G.hi); p.disc(c, cy, s * 0.8, G.gold);
  };
  const SPRIG = ['....a....', '...aaa...', '.a..a..a.', 'aaa.a.aaa', '.a..a..a.', '....a....', '...a.a...', '..a...a..'] as const;
  const scrollPair = (cy: number): void => { stamp(SPRIG, X0 + 2, cy - 8, 2, { a: G.gold }); stamp(SPRIG, X1 - 20, cy - 8, 2, { a: G.gold }); };
  const MED: [number, number][] = [[H * 0.5, 5], [H * 0.2, 2], [H * 0.8, 2]];
  for (const [cy, sc] of MED) { medallion(cy, sc); scrollPair(cy); }
  // sparse doubled snowflakes on a staggered grid, kept clear of the medallions
  for (let r = 0, y = F + B1 + 18; y < H - F - B1 - 18; y += 46, r++) for (let x = X0 + 8 + (r % 2) * 34; x < X1 - 18; x += 68) {
    if (MED.some(([m, sc]) => Math.abs(y + 9 - m) < 10 * sc + 12 && Math.abs(x + 9 - W / 2) < 10 * sc + 12)) continue;
    stamp(SNOWFLAKE_9, x, y, 2, { a: G.gold });
  }
  for (let i = 0; i < 90; i++) { const x = X0 + Math.floor(p.rnd() * (X1 - X0) / 2) * 2, y = F + B1 + Math.floor(p.rnd() * (H - 2 * F - 2 * B1) / 2) * 2; p.rect(x, y, 2, 2, R.lift); }
  // fringe: cream threads in pairs
  p.ctx.clearRect(0, 0, W, F); p.ctx.clearRect(0, H - F, W, F);
  for (let x = 2; x < W - 2; x += 4) { p.rect(x, 0, 2, F, G.cream); p.rect(x, H - F, 2, F, G.cream); }
}, { seed: 13 }));

/** Red velvet with a fine pile and rare light specks. */
export const velvetTex = (b: Build, tone: 'red' | 'deep' = 'red'): THREE.Texture => b.tex(`velvet-${tone}`, () => pixTexture(16, 16, (p) => {
  p.fill(tone === 'red' ? '#a8142a' : '#6e0c1c');
  p.speckle(30, tone === 'red' ? '#901024' : '#580818'); p.speckle(8, tone === 'red' ? '#c62a3a' : '#8a1426');
}, { wrap: true, seed: tone === 'red' ? 17 : 19 }));

/** Button-tufted velvet (sofa and armchair backs): diamond pleats with dark buttons. */
export const tuftTex = (b: Build): THREE.Texture => b.tex('tuft', () => pixTexture(16, 16, (p) => {
  p.fill('#a8142a');
  for (let i = 0; i < 16; i++) { p.pw(i, i, '#7e0c1e'); p.pw(16 - i, i, '#7e0c1e'); p.pw(i, i + 1, '#c22a38'); }
  p.disc(8, 8, 1.2, '#4e0612'); p.disc(0, 0, 1.2, '#4e0612'); p.px(0, 15, '#4e0612'); p.px(15, 0, '#4e0612'); p.px(15, 15, '#4e0612');
}, { wrap: true, seed: 21 }));

/** Red and green tartan with gold and cream overchecks. */
export const plaidTex = (b: Build, base: 'red' | 'green' = 'red'): THREE.Texture => b.tex(`plaid-${base}`, () => pixTexture(16, 16, (p) => {
  const a = base === 'red' ? C.red : C.green, s = base === 'red' ? C.greenDark : C.redDark;
  p.fill(a);
  p.rect(4, 0, 4, 16, s); p.rect(0, 4, 16, 4, s);
  for (let i = 0; i < 16; i += 2) { p.px(4 + (i % 4) / 2, i, a); p.px(i, 5 + (i % 4) / 2, a); }
  p.rect(4, 4, 4, 4, C.greenDeep);
  p.vline(12, 0, 15, C.gold); p.hline(0, 15, 12, C.gold); p.vline(1, 0, 15, C.cream); p.hline(0, 15, 1, C.cream);
}, { wrap: true, seed: base === 'red' ? 23 : 25 }));

/** Chunky knit (cable columns of V stitches). */
export const knitTex = (b: Build, tone: 'cream' | 'red'): THREE.Texture => b.tex(`knit-${tone}`, () => pixTexture(16, 16, (p) => {
  const [base, dark, hi] = tone === 'cream' ? [C.cream, C.creamDark, C.white] : [C.red, C.redDark, C.redLight];
  p.fill(base);
  for (let y = 0; y < 16; y += 2) for (let c = 0; c < 16; c += 4) { p.pw(c, y, dark); p.pw(c + 3, y, dark); p.pw(c + 1, y + 1, hi); p.pw(c + 2, y + 1, hi); }
  p.vline(0, 0, 15, dark);
}, { wrap: true, seed: tone === 'cream' ? 27 : 29 }));

/** Cushion fronts: cream with a red snowflake, cream with holly, red plaid. */
export const cushionTex = (b: Build, kind: 'snow' | 'holly'): THREE.Texture => b.tex(`cushion-${kind}`, () => pixTexture(32, 32, (p) => {
  p.fill(C.cream); p.speckle(40, C.creamDark);
  p.rect(0, 0, 32, 2, C.red); p.rect(0, 30, 32, 2, C.red); p.rect(0, 0, 2, 32, C.red); p.rect(30, 0, 2, 32, C.red);
  if (kind === 'snow') { const m = { a: C.red }; p.sprite(8, 8, SNOWFLAKE_15, m); p.sprite(4, 4, ['a'], m); }
  else { const m = { g: C.green, d: C.greenDark, r: C.red }; p.sprite(12, 12, HOLLY, m); p.sprite(5, 5, HOLLY, m); p.sprite(20, 19, HOLLY, m); }
}, { seed: kind === 'snow' ? 31 : 33 }));

/** Knitted stocking: red body with a cream band of reindeer or snowflakes (texture over the shape's 1 x 1.5
 *  unit box: canvas top = cuff). */
export const stockingTex = (b: Build, motif: 'deer' | 'flake'): THREE.Texture => b.tex(`stocking-${motif}`, () => pixTexture(24, 36, (p) => {
  p.fill(C.red);
  for (let y = 0; y < 36; y += 2) for (let x = (y / 2) % 2; x < 24; x += 2) p.px(x, y, '#a40f25');
  p.rect(0, 0, 24, 8, C.white); p.speckle(30, C.creamDark, 0, 0, 24, 8); p.hline(0, 23, 8, C.creamDark);
  p.rect(0, 13, 24, 9, C.cream); p.hline(0, 23, 12, C.gold); p.hline(0, 23, 22, C.gold);
  if (motif === 'deer') { p.sprite(3, 15, REINDEER, { a: C.red }); p.sprite(13, 15, REINDEER, { a: C.red }); }
  else { p.sprite(2, 13, SNOWFLAKE_9, { a: C.red }); p.sprite(13, 13, SNOWFLAKE_9, { a: C.red }); }
  for (let x = 1; x < 24; x += 4) { p.px(x, 26, C.cream); p.px(x + 2, 28, C.cream); }
  p.rect(0, 30, 24, 6, C.cream); // heel / toe patch area
}, { seed: motif === 'deer' ? 35 : 37 }));

/** Book spines (one shelf run): varied widths, festive colours, gold bands. */
export const booksTex = (b: Build, seed: number): THREE.Texture => b.tex(`books-${seed}`, () => pixTexture(48, 24, (p) => {
  p.fill(C.woodDeep);
  const cols = [C.red, C.redDark, C.green, C.greenDark, C.cream, '#7a3a1a', C.red, C.green];
  let x = 0;
  while (x < 48) {
    const w = 3 + Math.floor(p.rnd() * 3), h = 18 + Math.floor(p.rnd() * 6), col = cols[Math.floor(p.rnd() * cols.length)];
    p.rect(x, 24 - h, w - 1, h, col);
    p.rect(x, 24 - h + 2, w - 1, 1, C.gold); p.rect(x, 21, w - 1, 1, C.gold);
    if (w > 3) p.rect(x + 1, 24 - h + 6, w - 3, 5, C.goldLight);
    p.vline(x + w - 1, 24 - h, 23, 'rgba(0,0,0,0.35)');
    x += w;
  }
}, { seed }));

export type Wrap = 'red' | 'green' | 'cream' | 'gold' | 'plaid';
/** Wrapping papers seen under the tree. */
export const wrapTex = (b: Build, kind: Wrap): THREE.Texture => kind === 'plaid' ? plaidTex(b, 'green') : b.tex(`wrap-${kind}`, () => pixTexture(16, 16, (p) => {
  if (kind === 'red') { p.fill(C.red); for (const [x, y] of [[3, 3], [11, 3], [7, 11], [15, 11]] as const) { p.pw(x, y, C.goldLight); p.pw(x + 1, y, C.gold); p.pw(x, y + 1, C.gold); } }
  else if (kind === 'green') { p.fill(C.green); for (let i = 0; i < 16; i += 8) { p.vline(i, 0, 15, C.red); p.vline(i + 1, 0, 15, C.white); } }
  else if (kind === 'cream') { p.fill(C.cream); p.sprite(4, 3, ['.a.', 'aaa', '.a.'], { a: C.red }); p.sprite(11, 10, ['.a.', 'aaa', '.a.'], { a: C.green }); }
  else { p.fill(C.gold); p.speckle(20, C.goldLight); p.speckle(14, C.goldDark); }
}, { wrap: true, seed: kind.length * 7 }));

/** Table runner: cream linen with holly, a red line inset (tassels are geometry). */
export const runnerTex = (b: Build): THREE.Texture => b.tex('runner', () => pixTexture(24, 64, (p) => {
  p.fill(C.cream); p.speckle(60, C.creamDark);
  p.rect(2, 2, 20, 1, C.red); p.rect(2, 61, 20, 1, C.red); p.rect(2, 2, 1, 60, C.red); p.rect(21, 2, 1, 60, C.red);
  const m = { g: C.green, d: C.greenDark, r: C.red };
  for (let y = 8; y < 60; y += 14) p.sprite(8, y, HOLLY, m);
  p.sprite(8, 52, ['..a..', '.aaa.', 'aaaaa'], { a: C.gold });
}, { seed: 39 }));

/** Night view through the window: dithered sky, stars, snowy hills, a lit village and church, snow. */
export const nightTex = (b: Build): THREE.Texture => b.tex('night', () => pixTexture(128, 96, (p) => {
  const sky = [C.nightDeep, C.night, '#1c2c56', C.nightLight];
  for (let y = 0; y < 60; y++) for (let x = 0; x < 128; x++) {
    const t = y / 60 * 3, i = Math.floor(t), f = t - i, dither = ((x + y) % 2) * 0.5;
    p.px(x, y, sky[Math.min(3, i + (f > 0.5 + dither * 0.5 ? 1 : 0))]);
  }
  p.speckle(40, C.white, 0, 0, 128, 40);
  // hills
  for (let x = 0; x < 128; x++) { const h1 = 58 + Math.round(Math.sin(x * 0.07) * 4 + Math.sin(x * 0.19) * 2); p.rect(x, h1, 1, 96 - h1, C.snowShade); p.px(x, h1, C.snow); }
  // firs
  for (let k = 0; k < 9; k++) { const x = 4 + k * 14 + Math.floor(p.rnd() * 6), y = 54 + Math.floor(p.rnd() * 6); for (let j = 0; j < 9; j++) { p.hline(x - Math.floor(j / 2), x + Math.floor(j / 2), y + j, j % 3 === 0 ? C.snow : C.greenDeep); } }
  // village
  const house = (x: number, y: number, w: number, h: number, wall: string): void => {
    p.rect(x, y, w, h, wall);
    for (let j = 0; j < Math.ceil(w / 2) + 1; j++) p.hline(x - 1 + j, x + w - j, y - j - 1, j === 0 ? C.white : C.snow);
    for (let wx = x + 1; wx < x + w - 1; wx += 3) { p.rect(wx, y + 2, 2, 2, C.window); p.px(wx, y + 2, C.windowHi); }
  };
  house(10, 72, 9, 7, '#6a3a2a'); house(24, 74, 7, 6, '#8a4a30'); house(40, 70, 10, 8, '#5a3a3a');
  house(74, 73, 8, 6, '#7a4030'); house(88, 70, 11, 8, '#5e3828'); house(106, 74, 8, 6, '#6a3a2a');
  // church
  p.rect(58, 64, 9, 14, '#4a3a4a'); for (let j = 0; j < 10; j++) p.hline(62 - Math.floor(j / 3), 62 + Math.floor(j / 3), 54 + j, j < 2 ? C.white : '#3a2e3e');
  p.rect(61, 67, 3, 4, C.window); p.px(62, 52, C.gold);
  p.rect(0, 84, 128, 12, C.snow); p.speckle(60, C.snowShade, 0, 84, 128, 12);
  p.speckle(90, C.white, 0, 0, 128, 84);
}, { seed: 41 }));

/** Bunting pennant (alpha): cream or red triangle with a gold edge and a small motif. */
export const pennantTex = (b: Build, red: boolean): THREE.Texture => b.tex(`pennant-${red}`, () => pixTexture(16, 20, (p) => {
  p.clear();
  for (let y = 0; y < 20; y++) { const half = Math.round(8 * (1 - y / 20)); p.hline(8 - half, 7 + half, y, red ? C.red : C.cream); p.px(8 - half, y, C.gold); p.px(7 + half, y, C.gold); }
  p.hline(0, 15, 0, C.gold); p.hline(0, 15, 1, C.goldDark);
  if (red) p.sprite(4, 3, SNOWFLAKE_9, { a: C.cream });
  else p.sprite(5, 3, MINI_TREE, { y: C.gold, g: C.green, r: C.red, b: C.brown });
}, { seed: red ? 43 : 45 }));

/** Little house facade (mantel and shelf village): wall, lit windows, door, snow-capped. */
export const houseTex = (b: Build, wall: string): THREE.Texture => b.tex(`house-${wall}`, () => pixTexture(12, 12, (p) => {
  p.fill(wall); p.speckle(6, 'rgba(0,0,0,0.2)');
  p.rect(2, 3, 3, 3, C.window); p.rect(7, 3, 3, 3, C.window); p.px(2, 3, C.windowHi); p.px(7, 3, C.windowHi);
  p.rect(5, 7, 2, 5, C.woodDark); p.rect(2, 8, 2, 2, C.window); p.rect(8, 8, 2, 2, C.window);
  p.hline(0, 11, 0, C.white);
}, { seed: wall.length }));

/** Gingerbread house walls: biscuit brown, white icing trims, candy dots, a lit window. */
export const gingerTex = (b: Build): THREE.Texture => b.tex('ginger', () => pixTexture(24, 16, (p) => {
  p.fill('#a8642a'); p.speckle(20, '#8a4e1e');
  p.hline(0, 23, 0, C.white); p.hline(0, 23, 15, C.white);
  for (let x = 1; x < 24; x += 3) p.px(x, 1, C.white);
  p.rect(4, 4, 5, 5, C.window); p.rect(15, 4, 5, 5, C.window); p.vline(6, 4, 8, C.white); p.hline(4, 8, 6, C.white); p.vline(17, 4, 8, C.white); p.hline(15, 19, 6, C.white);
  p.rect(10, 8, 4, 8, C.redDark); p.px(11, 11, C.gold);
  for (const [x, y] of [[2, 12], [21, 12], [9, 2], [14, 2]] as const) p.px(x, y, p.rnd() < 0.5 ? C.red : C.green);
}, { seed: 47 }));

/** Mug band: red with a cream snowflake row. */
export const mugTex = (b: Build): THREE.Texture => b.tex('mug', () => pixTexture(32, 12, (p) => {
  p.fill(C.red); p.hline(0, 31, 0, C.redLight);
  for (let x = 1; x < 32; x += 11) p.sprite(x, 1, SNOWFLAKE_9, { a: C.cream });
}, { wrap: true, seed: 49 }));

/** Plate of biscuits seen from above (alpha disc): gingerbread men, iced trees, stars. */
export const cookiesTex = (b: Build): THREE.Texture => b.tex('cookies', () => pixTexture(32, 32, (p) => {
  p.clear(); p.disc(16, 16, 15.5, C.goldDark); p.disc(16, 16, 14.5, C.white); p.disc(16, 16, 11, '#f0e8dc');
  const g = { b: '#b0662a', w: C.white, r: C.red };
  p.sprite(5, 6, GINGER, g); p.sprite(18, 4, GINGER, g); p.sprite(12, 18, GINGER, g);
  p.sprite(20, 15, MINI_TREE, { y: C.gold, g: C.greenLight, r: C.red, b: '#b0662a' });
  p.sprite(5, 18, ['..a..', '.aaa.', 'aaaaa', '.aaa.', '.a.a.'], { a: C.goldLight });
}, { seed: 51 }));

/** Candy-cane stripe. */
export const candyTex = (b: Build): THREE.Texture => b.tex('candy', () => pixTexture(8, 8, (p) => {
  p.fill(C.white); for (let i = 0; i < 8; i++) { p.pw(i, i, C.red); p.pw(i + 1, i, C.red); p.pw(i + 2, i, C.red); }
}, { wrap: true, seed: 53 }));

/** Ribbon: red satin with gold edges (v across the width). */
export const ribbonTex = (b: Build): THREE.Texture => b.tex('ribbon', () => pixTexture(4, 8, (p) => {
  p.fill('#a80e24'); p.hline(0, 3, 0, C.gold); p.hline(0, 3, 7, C.gold); p.hline(0, 3, 1, '#7a0a1a');
}, { wrap: true, seed: 55 }));

/** Advent house front: red with a grid of little cream doors. */
export const adventTex = (b: Build): THREE.Texture => b.tex('advent', () => pixTexture(16, 16, (p) => {
  p.fill(C.red);
  for (let y = 2; y < 15; y += 3) for (let x = 1; x < 15; x += 3) { p.rect(x, y, 2, 2, C.cream); p.px(x, y, C.gold); }
  p.hline(0, 15, 0, C.gold);
}, { seed: 57 }));

/** White lace snowflake ornament (alpha). */
export const flakeTex = (b: Build): THREE.Texture => b.tex('flake', () => pixTexture(17, 17, (p) => {
  p.clear(); p.sprite(1, 1, SNOWFLAKE_15, { a: C.white });
  p.px(8, 8, C.snowShade);
}, { seed: 59 }));

/** Gingerbread-man tree ornament (alpha). */
export const gingerManTex = (b: Build): THREE.Texture => b.tex('gingerman', () => pixTexture(7, 9, (p) => {
  p.clear(); p.sprite(0, 0, GINGER, { b: '#b0662a', w: C.white, r: C.red });
}, { seed: 61 }));

/** Brass lantern pane: warm glow with a candle (emissive, unlit look). */
export const paneTex = (b: Build): THREE.Texture => b.tex('pane', () => pixTexture(8, 12, (p) => {
  p.fill('#ffb24a'); p.rect(1, 1, 6, 10, '#ffd27a'); p.rect(3, 5, 2, 6, C.cream); p.px(3, 3, C.white); p.px(4, 4, C.windowHi); p.px(3, 4, C.window);
}, { seed: 63 }));

export { lerpHex };
