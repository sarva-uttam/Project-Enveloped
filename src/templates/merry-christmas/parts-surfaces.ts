// Merry Christmas template: large-surface materials for the visual refinement (17 November 2026), drawn in
// code at load time (no image files). The guest-camera views showed broad, uniformly coloured surfaces
// (walls, ceiling, floor, fireplace stone, hearth) where the owner's full-room reference has warm wood,
// fieldstone and a patterned rug; these textures give those surfaces readable material character at the
// Crisp Pixel scale (270 art pixels across: about 0.8 cm per art pixel at 3 m, 0.3 cm at 1 m).
//
// Rules kept: detail in clusters of 2 or more texels (no single-texel noise that flickers in motion),
// restrained contrast, one consistent scale per material (texture tiles are sized in metres, so boards and
// stones keep their size across walls of any length), mipmapped minification (stable when the camera
// moves) with nearest magnification under Crisp Pixel. Wood stays bound to its palette slot (the canvas is
// a warm light grey that the palette colour multiplies), so palette changes still recolour it.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import type { Slot } from '../../render/registry';
import { canvasTexture, seeded } from './paint';

type Ctx = CanvasRenderingContext2D;

/** Texture sampling for a large surface: mipmaps for stable minification; nearest magnification under Crisp Pixel. */
function surfaceSampling<T extends THREE.Texture>(kit: Kit, t: T): T {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = kit.t.textures?.nearest ? THREE.NearestFilter : THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}

/** A lit material whose colour comes from a palette slot (times `tint`) over a fixed map. */
function boundMat(kit: Kit, map: THREE.Texture, slot: Slot, tint: number, rough: number): THREE.MeshStandardMaterial {
  const m = kit.reg.material(new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 }));
  kit.reg.bind(m, slot, tint);
  return m;
}

const grey = (v: number): string => { const c = Math.round(Math.max(0, Math.min(255, v))); return `rgb(${c},${c},${c})`; };
const warm = (v: number, a = 1): string => { const r = Math.round(Math.min(255, v * 1.04)), g = Math.round(Math.min(255, v)), b = Math.round(Math.min(255, v * 0.9)); return `rgba(${r},${g},${b},${a})`; };

/** Boards running along the canvas width: per board a tone, a lit upper bevel and a shaded lower edge,
 *  butt joints with nail pairs, long low-contrast grain streaks and the odd knot. `rows` boards per tile. */
function drawBoards(c: Ctx, W: number, H: number, rows: number, seed: number, o: { joints: number; base: number; spread: number; gap: number }): void {
  const r = seeded(seed), bh = H / rows;
  c.fillStyle = grey(o.gap); c.fillRect(0, 0, W, H);
  for (let i = 0; i < rows; i++) {
    const y = Math.round(i * bh), h = Math.round((i + 1) * bh) - y;
    const cuts: number[] = [];
    let x = -Math.floor(r() * (W / Math.max(1, o.joints)));
    while (x < W) { cuts.push(x); x += Math.round((W / Math.max(1, o.joints)) * (0.7 + r() * 0.6)); }
    cuts.push(W + 2);
    for (let k = 0; k < cuts.length - 1; k++) {
      const x0 = Math.max(0, cuts[k]), x1 = Math.min(W, cuts[k + 1]);
      if (x1 - x0 < 2) continue;
      const tone = o.base + (r() - 0.5) * o.spread;
      c.fillStyle = warm(tone); c.fillRect(x0 + 1, y + 1, x1 - x0 - 2, h - 2);
      // grain: long streaks two texels high (stable when minified), slightly darker or lighter
      for (let s = 0; s < Math.max(2, Math.round(h / 5)); s++) {
        const gy = y + 2 + Math.floor(r() * (h - 5)), gx = x0 + Math.floor(r() * (x1 - x0) * 0.5), gl = Math.round((x1 - x0) * (0.35 + r() * 0.6));
        c.fillStyle = r() > 0.5 ? warm(tone * 0.86, 0.8) : warm(Math.min(255, tone * 1.08), 0.7);
        c.fillRect(gx, gy, Math.max(0, Math.min(gl, x1 - gx - 2)), 2);
      }
      // knot (darker oval with a lighter rim), now and then
      if (r() > 0.72 && x1 - x0 > 30) {
        const kx = x0 + 10 + Math.floor(r() * (x1 - x0 - 20)), ky = y + Math.floor(h / 2) - 2;
        c.fillStyle = warm(tone * 1.06); c.fillRect(kx - 4, ky - 1, 10, 6);
        c.fillStyle = warm(tone * 0.62); c.fillRect(kx - 2, ky, 6, 4);
      }
      // bevel: lit upper edge, shaded lower edge (stepped, reads as board thickness)
      c.fillStyle = warm(Math.min(255, tone * 1.16)); c.fillRect(x0 + 1, y + 1, x1 - x0 - 2, 2);
      c.fillStyle = warm(tone * 0.72); c.fillRect(x0 + 1, y + h - 3, x1 - x0 - 2, 2);
      // nail pair beside each joint
      if (x0 > 0) { c.fillStyle = grey(o.gap * 1.4); c.fillRect(x0 + 3, y + 3, 2, 2); c.fillRect(x0 + 3, y + h - 6, 2, 2); }
    }
  }
}

const BOARD_TILE = 1.2; // metres per wall/ceiling board tile (10 boards of 12 cm)

/** Warm horizontal wall boarding (the reference room's wood walls) for a wall `w` x `h` m: 12 cm boards with
 *  staggered joints. Bound to the walnut palette slot, lighter than the joinery so the room stays luminous. */
export function wallBoards(kit: Kit, w: number, h: number): THREE.MeshStandardMaterial {
  const tex = surfaceSampling(kit, canvasTexture(kit, 256, 256, (c, W, H) => drawBoards(c, W, H, 10, 41, { joints: 2, base: 214, spread: 40, gap: 70 })));
  tex.repeat.set(w / BOARD_TILE, h / BOARD_TILE);
  return boundMat(kit, tex, 'tableWood', 2.05, 0.78);
}

/** Ceiling boards (darker, so the upper room recedes and the hanging decoration reads against it); boards
 *  run along the room's depth, across the beams. For a slab `w` (x) by `d` (z) m. */
export function ceilingBoards(kit: Kit, w: number, d: number): THREE.MeshStandardMaterial {
  const tex = surfaceSampling(kit, canvasTexture(kit, 256, 256, (c, W, H) => {
    const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
    drawBoards(tmp.getContext('2d')!, W, H, 9, 43, { joints: 1, base: 196, spread: 34, gap: 60 });
    c.translate(W, 0); c.rotate(Math.PI / 2); c.drawImage(tmp, 0, 0); // boards along the other axis
  }));
  tex.repeat.set(w / BOARD_TILE, d / BOARD_TILE);
  return boundMat(kit, tex, 'tableWood', 1.75, 0.85);
}

/** Wide floorboards (18 cm) along x with long staggered joints; bound to the floor palette slot. */
export function floorBoards(kit: Kit, w: number, d: number): THREE.MeshStandardMaterial {
  const TILE = 1.44;
  const tex = surfaceSampling(kit, canvasTexture(kit, 256, 256, (c, W, H) => drawBoards(c, W, H, 8, 47, { joints: 1, base: 206, spread: 44, gap: 58 })));
  tex.repeat.set(w / TILE, d / TILE);
  return boundMat(kit, tex, 'floor', 1.25, 0.55);
}

/** The festive rug (owner reference: a cranberry rug with a deliberate gold border and a large central
 *  snowflake): fringed ends, a gold-ruled evergreen border with a running holly-and-diamond band, a field of
 *  small cream and gold snowflakes, one large gold medallion snowflake. Fixed design colours. `aspect` =
 *  depth / width of the rug (the canvas follows it, so the pattern is not stretched). */
export function festiveRugTexture(kit: Kit, aspect: number): THREE.CanvasTexture {
  const W = 384, H = Math.round(W * aspect);
  const t = canvasTexture(kit, W, H, (c) => {
    const r = seeded(9);
    const RED = '#94192b', RED2 = '#7c1424', GOLD = '#d9a644', GOLD2 = '#b8862e', CREAM = '#eedcb4', GREEN = '#1f5236', GREEN2 = '#2e7048';
    c.fillStyle = RED; c.fillRect(0, 0, W, H);
    c.fillStyle = RED2; for (let y = 0; y < H; y += 4) for (let x = (y / 4) % 2 ? 0 : 4; x < W; x += 8) c.fillRect(x, y, 4, 2); // weave
    const fr = 8; // fringe at both short ends
    c.fillStyle = CREAM; c.fillRect(0, 0, W, fr); c.fillRect(0, H - fr, W, fr);
    c.fillStyle = '#c9b48c'; for (let x = 0; x < W; x += 4) { c.fillRect(x, 0, 2, fr); c.fillRect(x, H - fr, 2, fr); }
    const frame = (inset: number, col: string, lw: number): void => {
      const y0 = inset + fr, y1 = H - inset - fr;
      c.fillStyle = col; c.fillRect(inset, y0, W - inset * 2, lw); c.fillRect(inset, y1 - lw, W - inset * 2, lw); c.fillRect(inset, y0, lw, y1 - y0); c.fillRect(W - inset - lw, y0, lw, y1 - y0);
    };
    frame(4, GOLD, 4);
    const bandIn = 8, bandW = 22, by0 = bandIn + fr, by1 = H - bandIn - fr;
    c.fillStyle = GREEN;
    c.fillRect(bandIn, by0, W - bandIn * 2, bandW); c.fillRect(bandIn, by1 - bandW, W - bandIn * 2, bandW);
    c.fillRect(bandIn, by0, bandW, by1 - by0); c.fillRect(W - bandIn - bandW, by0, bandW, by1 - by0);
    const motif = (x: number, y: number, k: number): void => {
      if (k % 2) { c.fillStyle = GOLD; c.fillRect(x - 2, y - 6, 4, 12); c.fillRect(x - 6, y - 2, 12, 4); c.fillRect(x - 4, y - 4, 8, 8); }
      else { c.fillStyle = GREEN2; c.fillRect(x - 9, y - 3, 8, 5); c.fillRect(x + 1, y - 3, 8, 5); c.fillStyle = '#c42a2a'; c.fillRect(x - 2, y - 2, 4, 4); c.fillRect(x - 1, y + 2, 3, 3); }
    };
    const mid = bandW / 2;
    let k = 0;
    for (let x = bandIn + bandW + 10; x < W - bandIn - bandW - 6; x += 20, k++) { motif(x, by0 + mid, k); motif(x, by1 - mid, k); }
    k = 0;
    for (let y = by0 + bandW + 10; y < by1 - bandW - 6; y += 20, k++) { motif(bandIn + mid, y, k); motif(W - bandIn - mid, y, k); }
    frame(bandIn + bandW, GOLD, 3);
    frame(bandIn + bandW + 10, GOLD2, 2);
    // snowflake from stepped strokes (two texels or more wide)
    const flake = (x: number, y: number, s: number, col: string, lw: number): void => {
      c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'square';
      for (let a = 0; a < 3; a++) {
        const ang = (a * Math.PI) / 3 + Math.PI / 2, dx = Math.cos(ang) * s, dy = Math.sin(ang) * s;
        c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); c.stroke();
        for (const sg of [-1, 1]) {
          const px = x + sg * dx * 0.55, py = y + sg * dy * 0.55, bl = s * 0.32;
          for (const turn of [-0.6, 0.6]) { const bx = Math.cos(ang + turn) * bl * sg, bY = Math.sin(ang + turn) * bl * sg; c.beginPath(); c.moveTo(px, py); c.lineTo(px + bx, py + bY); c.stroke(); }
        }
      }
      c.fillStyle = col; c.fillRect(Math.round(x - lw), Math.round(y - lw), lw * 2, lw * 2);
    };
    const inner = bandIn + bandW + 16 + fr;
    const cx = W / 2, cy = H / 2, medR = Math.min(W, H) * 0.24;
    for (let y = inner + 14, row = 0; y < H - inner - 8; y += 38, row++) {
      for (let x = inner + 10 + (row % 2) * 19; x < W - inner - 6; x += 38) {
        if (Math.hypot(x - cx, (y - cy) * 0.9) < medR + 18) continue;
        flake(x, y, 8 + r() * 2, r() > 0.35 ? CREAM : GOLD, 2);
      }
    }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.fillStyle = GOLD2; c.fillRect(Math.round(cx + Math.cos(a) * (medR + 8)) - 2, Math.round(cy + Math.sin(a) * (medR + 8)) - 2, 4, 4); }
    flake(cx, cy, medR, GOLD, 5);
    flake(cx, cy, medR * 0.45, CREAM, 3);
  });
  surfaceSampling(kit, t);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Fieldstone for the chimney breast (about 0.9 m per tile): irregular rounded stones of mixed warm greys,
 *  ochres and a few rosy stones in staggered courses, deep mortar joints; each stone has a lit upper face, a
 *  shaded lower and right edge and a few two-texel tone clusters (no single-texel speckle). */
export function fieldstoneTexture(kit: Kit, tone: 'warm' | 'cool' = 'warm'): THREE.CanvasTexture {
  return canvasTexture(kit, 256, 256, (c, w, h) => {
    const r = seeded(tone === 'warm' ? 15 : 16);
    c.fillStyle = tone === 'warm' ? '#3a2e28' : '#34343a'; c.fillRect(0, 0, w, h);
    const bases: [number, number, number][] = tone === 'warm'
      ? [[164, 150, 132], [150, 134, 114], [176, 160, 136], [158, 128, 104], [138, 128, 120], [170, 140, 120]]
      : [[140, 140, 146], [128, 128, 134], [150, 148, 150]];
    let y = 0;
    while (y < h) {
      const ch = Math.min(17 + Math.floor(r() * 10), h - y);
      let x = -Math.floor(r() * 30);
      while (x < w) {
        const bw = 20 + Math.floor(r() * 30);
        const b = bases[Math.floor(r() * bases.length)], k = 0.86 + r() * 0.24;
        const col = (f: number): string => `rgb(${b.map((v) => Math.round(Math.min(255, v * k * f))).join(',')})`;
        const jitter = Math.floor(r() * 3);
        const spots = [0, 1, 2].map(() => [r(), r(), r(), r()]);
        const draw = (ox: number): void => {
          const sx = x + ox + 2, sy = y + 2 + jitter, sw = bw - 4, sh = ch - 4 - jitter;
          if (sh < 4) return;
          c.fillStyle = col(1); c.beginPath(); c.roundRect(sx, sy, sw, sh, 6); c.fill();
          c.fillStyle = col(1.14); c.beginPath(); c.roundRect(sx + 2, sy + 1, sw - 6, 4, 3); c.fill(); // lit upper face
          c.fillStyle = col(0.74); c.fillRect(sx + 4, sy + sh - 4, sw - 6, 3); // shaded lower edge
          c.fillStyle = col(0.82); c.fillRect(sx + sw - 4, sy + 4, 3, Math.max(0, sh - 7)); // shaded right edge
          for (const [a, bb, cc, dd] of spots) { c.fillStyle = col(a > 0.5 ? 0.9 : 1.07); c.fillRect(sx + 4 + Math.floor(bb * (sw - 12)), sy + 5 + Math.floor(cc * Math.max(1, sh - 11)), 4, 2 + Math.floor(dd * 2)); }
        };
        draw(0); if (x + bw > w) draw(-w);
        x += bw;
      }
      y += ch;
    }
  });
}

/** Hearth flagstones: large warm slate slabs with darker joints, a lit front edge and a few worn marks. */
export function hearthTexture(kit: Kit): THREE.CanvasTexture {
  return canvasTexture(kit, 128, 128, (c, w, h) => {
    const r = seeded(19);
    c.fillStyle = '#3e3430'; c.fillRect(0, 0, w, h);
    const slabs: [number, number, number, number][] = [[0, 0, 70, 60], [70, 0, 58, 60], [0, 60, 44, 68], [44, 60, 84, 68]];
    for (const [x, y, sw, sh] of slabs) {
      const v = 70 + Math.floor(r() * 22);
      c.fillStyle = `rgb(${v},${v - 8},${v - 16})`; c.fillRect(x + 2, y + 2, sw - 4, sh - 4);
      c.fillStyle = `rgb(${v + 22},${v + 14},${v + 4})`; c.fillRect(x + 2, y + 2, sw - 4, 2);
      c.fillStyle = `rgb(${v - 22},${v - 28},${v - 32})`; c.fillRect(x + 2, y + sh - 4, sw - 4, 2);
      for (let q = 0; q < 4; q++) { c.fillStyle = 'rgba(40,30,24,0.3)'; c.fillRect(x + 6 + Math.floor(r() * (sw - 16)), y + 6 + Math.floor(r() * (sh - 14)), 6, 2); }
    }
    void w; void h;
  });
}
