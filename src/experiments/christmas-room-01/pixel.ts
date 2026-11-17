// Christmas room experiment 01: pixel-art texture toolkit. Textures are drawn texel by texel on small canvases
// at load time (no image files) and magnified with nearest-neighbour filtering, so their pixels stay crisp
// and align with the Crisp Pixel art grid instead of being smoothed. Colours are sampled by eye from the
// reference (warm reds, golds, evergreen, cream, timber browns).
import * as THREE from 'three';
import { seeded } from './core';

/** Reference-led colours (hex strings for canvas drawing). */
export const C = {
  red: '#b3122a', redDark: '#7a0c1e', redDeep: '#4e0714', redLight: '#d8323e', redHi: '#ef6a5a',
  gold: '#e8b444', goldDark: '#a8701e', goldLight: '#ffe08a', goldDeep: '#6e4612',
  green: '#1f6a34', greenDark: '#11401f', greenLight: '#3f9446', greenDeep: '#0a2a14',
  cream: '#f4e6c4', creamDark: '#d6c098', white: '#fffaf0', snow: '#e8f0ff', snowShade: '#a9bde0',
  wood: '#7a4a26', woodDark: '#4e2c16', woodDeep: '#2e180c', woodLight: '#a8703a', woodHi: '#c89052',
  stone: '#c8ae88', stoneDark: '#8a6e50', stoneLight: '#efdcb8', mortar: '#5e4632',
  night: '#14203e', nightDeep: '#0a1128', nightLight: '#2a3e6a', window: '#ffd27a', windowHi: '#fff0b8',
  brown: '#8a5a2e', brownDark: '#5c3818', skin: '#f2c8a0', ink: '#2a140c',
} as const;

export type Draw = (p: Pix) => void;

/** Texel-level drawing on a canvas (integer coordinates, no anti-aliasing). */
export class Pix {
  readonly ctx: CanvasRenderingContext2D;
  readonly rnd: () => number;
  constructor(readonly canvas: HTMLCanvasElement, readonly w: number, readonly h: number, seed: number) {
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.rnd = seeded(seed);
  }
  rect(x: number, y: number, w: number, h: number, col: string): void { this.ctx.fillStyle = col; this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  px(x: number, y: number, col: string): void { this.rect(x, y, 1, 1, col); }
  /** Wrapped pixel (tiling textures). */
  pw(x: number, y: number, col: string): void { this.px(((Math.round(x) % this.w) + this.w) % this.w, ((Math.round(y) % this.h) + this.h) % this.h, col); }
  fill(col: string): void { this.rect(0, 0, this.w, this.h, col); }
  clear(): void { this.ctx.clearRect(0, 0, this.w, this.h); }
  /** Sprinkle n single texels of a colour (texture grain, never smooth noise). */
  speckle(n: number, col: string, x = 0, y = 0, w = this.w, h = this.h): void {
    for (let i = 0; i < n; i++) this.px(x + Math.floor(this.rnd() * w), y + Math.floor(this.rnd() * h), col);
  }
  /** Stamp a sprite: rows of characters, each mapped to a colour ('.' or ' ' = transparent). */
  sprite(x: number, y: number, rows: readonly string[], map: Record<string, string>, wrap = false): void {
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = map[row[i]]; if (c) (wrap ? this.pw(x + i, y + j, c) : this.px(x + i, y + j, c)); } });
  }
  /** Filled disc on the texel grid. */
  disc(cx: number, cy: number, r: number, col: string): void {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) this.px(x, y, col);
  }
  /** Horizontal or vertical line. */
  hline(x0: number, x1: number, y: number, col: string): void { this.rect(x0, y, x1 - x0 + 1, 1, col); }
  vline(x: number, y0: number, y1: number, col: string): void { this.rect(x, y0, 1, y1 - y0 + 1, col); }
}

export interface TexOpts { repeat?: [number, number]; seed?: number; srgb?: boolean; wrap?: boolean }

/** A pixel-art canvas texture: nearest-neighbour magnification (crisp texels), mipmapped minification. */
export function pixTexture(w: number, h: number, draw: Draw, o: TexOpts = {}): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(new Pix(c, w, h, o.seed ?? (w * 31 + h)));
  const t = new THREE.CanvasTexture(c);
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  if (o.wrap || o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  if (o.repeat) t.repeat.set(...o.repeat);
  return t;
}

// ---------------------------------------------------------------- shared sprites

/** 9 x 9 snowflake. */
export const SNOWFLAKE_9 = [
  '....a....',
  '.a..a..a.',
  '..a.a.a..',
  '...aaa...',
  'aaaaaaaaa',
  '...aaa...',
  '..a.a.a..',
  '.a..a..a.',
  '....a....',
] as const;

/** 15 x 15 ornate snowflake (rug centre motifs). */
export const SNOWFLAKE_15 = [
  '.......a.......',
  '.....a.a.a.....',
  '..a...aaa...a..',
  '...a...a...a...',
  '....a..a..a....',
  '.a...a.a.a...a.',
  '..aa..aaa..aa..',
  'aaaaaaaaaaaaaaa',
  '..aa..aaa..aa..',
  '.a...a.a.a...a.',
  '....a..a..a....',
  '...a...a...a...',
  '..a...aaa...a..',
  '.....a.a.a.....',
  '.......a.......',
] as const;

/** 7 x 6 reindeer (stockings). */
export const REINDEER = [
  'a.a....',
  '.aa....',
  '.aaaaa.',
  '..aaaa.',
  '..a..a.',
  '..a..a.',
] as const;

/** 7 x 7 holly sprig: leaves (g/d) and berries (r). */
export const HOLLY = [
  'g.....d',
  'gg...dd',
  '.gg.dd.',
  '..grd..',
  '.grrrd.',
  'gg.r.dd',
  'g.....d',
] as const;

/** 7 x 9 small tree (bunting, cushions). */
export const MINI_TREE = [
  '...y...',
  '...g...',
  '..ggg..',
  '.ggrgg.',
  '..ggg..',
  '.ggggg.',
  'ggrggrg',
  '...b...',
  '...b...',
] as const;

/** 7 x 9 gingerbread man. */
export const GINGER = [
  '..bbb..',
  '..bwb..',
  '.wbbbw.',
  'bbbwbbb',
  '..brb..',
  '..bwb..',
  '.bb.bb.',
  '.b...b.',
  'bb...bb',
] as const;
