// Christmas room 08: pixel-art textures new to the eight-reference demo (drawn texel by texel, nearest
// magnification, as experiment 01's texture kit, which this demo also imports unchanged):
//   honey wall boards (the references' walls are warmer and lighter than experiment 01's), vault planks,
//   the gold-snowflake rug with its border (references 1-4, 6), snow, exterior siding, path cobbles,
//   village windows.
import type * as THREE from 'three';
import type { Build } from '../christmas-room-01/core';
import { C, Pix, pixTexture, SNOWFLAKE_9, SNOWFLAKE_15 } from '../christmas-room-01/pixel';

/** Boards along the texture's v axis (copied from experiment 01's textures.ts, which does not export it). */
function boards(p: Pix, n: number, base: readonly string[], gap: string, hi: string, grain: string): void {
  const bw = p.w / n;
  for (let b = 0; b < n; b++) {
    const x0 = b * bw, col = base[Math.floor(p.rnd() * base.length)];
    p.rect(x0, 0, bw, p.h, col);
    for (let k = 0; k < bw * 1.6; k++) { const gx = x0 + 1 + Math.floor(p.rnd() * (bw - 2)), gy = Math.floor(p.rnd() * p.h), len = 3 + Math.floor(p.rnd() * 9); p.rect(gx, gy, 1, len, grain); }
    if (p.rnd() < 0.5) { const ky = Math.floor(p.rnd() * (p.h - 4)), kx = x0 + 2 + Math.floor(p.rnd() * (bw - 5)); p.rect(kx, ky, 2, 3, gap); p.px(kx, ky + 1, grain); }
    p.rect(x0, 0, 1, p.h, gap);
    p.rect(x0 + 1, 0, 1, p.h, hi);
    const jy = Math.floor(p.rnd() * p.h); p.rect(x0, jy, bw, 1, gap);
  }
}

/** Honey-toned vertical wall boards (references 1-4). */
export const wall8Tex = (b: Build): THREE.Texture => b.tex('wall8', () => pixTexture(64, 64, (p) =>
  boards(p, 4, ['#9a5a2c', '#8e5228', '#a46232'], '#3a1c0c', '#c88446', '#6a3818'), { wrap: true, seed: 15 }));
/** Vault planks running along the room between the ribs (reference 5). */
export const vaultTex = (b: Build): THREE.Texture => b.tex('vault8', () => pixTexture(64, 64, (p) =>
  boards(p, 5, ['#7a4422', '#844a26', '#70401e'], '#2e160a', '#a8683a', '#552c12'), { wrap: true, seed: 17 }));
/** Weathered exterior siding (darker, cooler: seen at night). */
export const sidingTex = (b: Build): THREE.Texture => b.tex('siding8', () => pixTexture(64, 64, (p) =>
  boards(p, 4, ['#6a3e22', '#5e361e', '#724426'], '#24120a', '#8a5a34', '#3e2212'), { wrap: true, seed: 19 }));

/** Red rug with gold snowflakes in a grid and a gold-patterned border (references 1-4, 6). 160 x 224 texels. */
export const snowRugTex = (b: Build): THREE.Texture => b.tex('rug8', () => pixTexture(160, 224, (p) => {
  const W = p.w, H = p.h;
  p.fill('#9e1424');
  p.speckle(1600, '#b81e2c'); p.speckle(900, '#7e0e1c');
  // border: cream fringe line, gold bands, a red band with a gold zig-zag and dots
  const band = (i: number, col: string): void => { p.rect(i, i, W - 2 * i, 1, col); p.rect(i, H - 1 - i, W - 2 * i, 1, col); p.rect(i, i, 1, H - 2 * i, col); p.rect(W - 1 - i, i, 1, H - 2 * i, col); };
  for (let i = 0; i < 12; i++) band(i, '#8a0e1e');
  band(1, C.goldDark); band(2, C.gold); band(10, C.gold); band(11, C.goldDark);
  for (let t = 4; t < W - 4; t++) { const y = 5 + (Math.floor(t / 2) % 2 ? 1 : 0) + (t % 4 === 0 ? 1 : 0); p.px(t, y, C.goldLight); p.px(t, H - 1 - y, C.goldLight); }
  for (let t = 4; t < H - 4; t++) { const x = 5 + (Math.floor(t / 2) % 2 ? 1 : 0) + (t % 4 === 0 ? 1 : 0); p.px(x, t, C.goldLight); p.px(W - 1 - x, t, C.goldLight); }
  for (let t = 16; t < W - 16; t += 8) { p.px(t, 8, C.cream); p.px(t, H - 9, C.cream); }
  for (let t = 16; t < H - 16; t += 8) { p.px(8, t, C.cream); p.px(W - 9, t, C.cream); }
  // snowflakes: a 4 x 6 grid of large ones, small ones between
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
    p.sprite(18 + i * 34 - 6, 22 + j * 34 - 6, SNOWFLAKE_15, { a: C.goldDeep }); // shadow, one texel down-right
    p.sprite(18 + i * 34 - 7, 22 + j * 34 - 7, SNOWFLAKE_15, { a: C.gold });
  }
  const small = { a: C.goldLight };
  for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) p.sprite(35 + i * 34 - 4, 39 + j * 34 - 4, SNOWFLAKE_9, small);
}, { seed: 23 }));

/** Snow: blue-white with sparkle texels (tiling). */
export const snowTex = (b: Build): THREE.Texture => b.tex('snow8', () => pixTexture(32, 32, (p) => {
  p.fill('#dce6fb'); p.speckle(140, '#c4d2f0'); p.speckle(60, '#b0c2e8'); p.speckle(24, '#ffffff');
}, { wrap: true, seed: 29 }));

/** Path cobbles: grey-violet stones, dark joints, a dusting of snow (tiling). */
export const cobbleTex = (b: Build): THREE.Texture => b.tex('cobble8', () => pixTexture(32, 32, (p) => {
  p.fill('#4a4458');
  for (let y = 0; y < 32; y += 8) for (let x = (y / 8) % 2 ? -4 : 0; x < 32; x += 8) {
    p.rect(x + 1, y + 1, 6, 6, ['#8a8496', '#7a7488', '#9690a4'][Math.floor(p.rnd() * 3)]);
    p.rect(x + 1, y + 1, 6, 1, '#aaa4b8');
  }
  p.speckle(40, '#e8eefc');
}, { wrap: true, seed: 31 }));

/** Village house wall: timber with two lit windows (repeats across a wall). */
export const villageTex = (b: Build, wall: string): THREE.Texture => b.tex(`village8-${wall}`, () => pixTexture(16, 16, (p) => {
  p.fill(wall); p.speckle(30, '#00000033');
  for (const x of [2, 9]) { p.rect(x, 5, 5, 6, C.window); p.rect(x, 5, 5, 1, C.windowHi); p.vline(x + 2, 5, 10, '#6a3a18'); p.hline(x, x + 4, 8, '#6a3a18'); }
}, { wrap: true, seed: 37 }));

/** Glow map for village walls: only the windows (black elsewhere), so the windows light up at night. */
export const villageGlowTex = (b: Build): THREE.Texture => b.tex('village8-glow', () => pixTexture(16, 16, (p) => {
  p.fill('#000000');
  for (const x of [2, 9]) { p.rect(x, 5, 5, 6, '#ffb84a'); p.rect(x, 5, 5, 1, '#ffe7a8'); p.vline(x + 2, 5, 10, '#000000'); p.hline(x, x + 4, 8, '#000000'); }
}, { wrap: true, seed: 37 }));
