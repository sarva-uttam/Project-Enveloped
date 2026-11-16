// Merry Christmas template: artwork drawn in code at load time (canvas 2D, no image files). Fixed design
// colours, not palette slots: rough fireplace stone, the checked shirt sleeve the questionnaire specifies
// (Q72), the snowy night outside (Q32-Q34), the snowflake rug (Q36), knitted stockings, the wall painting.
// Every texture is tracked by the scene's Registry and released with the scene.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function canvasTexture(kit: Kit, w: number, h: number, draw: Draw, o: { repeat?: [number, number]; srgb?: boolean } = {}): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = kit.reg.texture(new THREE.CanvasTexture(c));
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  t.anisotropy = 4;
  return t;
}

/** Deterministic random (xorshift), so every load draws the same artwork. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1_000_000) / 1_000_000; };
}

/** Lit material with a fixed colour map (tracked; adapted by Crisp Pixel like every lit material). */
export function fixedMat(kit: Kit, map: THREE.Texture | null, o: { color?: number; rough?: number; metal?: number; side?: THREE.Side; emissive?: number; emissiveMap?: THREE.Texture } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map, color: o.color ?? 0xffffff, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
  if (o.emissive !== undefined) { m.emissive = new THREE.Color(o.emissive); if (o.emissiveMap) m.emissiveMap = o.emissiveMap; m.emissiveIntensity = 1; }
  return kit.reg.material(m);
}

/** Rough fireplace / porch stone: irregular courses of warm grey blocks with darker mortar and chipped
 *  highlights (one tile ~0.9 m). */
export function stoneTexture(kit: Kit, tone: 'warm' | 'cool' = 'warm'): THREE.CanvasTexture {
  return canvasTexture(kit, 256, 256, (c, w, h) => {
    const r = seeded(tone === 'warm' ? 11 : 12);
    c.fillStyle = tone === 'warm' ? '#4d4038' : '#3e3d42'; c.fillRect(0, 0, w, h);
    const base = tone === 'warm' ? [150, 138, 122] : [136, 136, 140];
    let y = 0;
    while (y < h) {
      const ch = 26 + Math.floor(r() * 16);
      let x = -Math.floor(r() * 40);
      while (x < w) {
        const bw = 34 + Math.floor(r() * 40);
        const k = 0.8 + r() * 0.35;
        const col = base.map((v) => Math.round(v * k));
        c.fillStyle = `rgb(${col.join(',')})`;
        const draw = (ox: number): void => {
          c.beginPath();
          c.roundRect(x + ox + 2, y + 2, bw - 4, ch - 4, 5);
          c.fill();
          // upper-left highlight and lower-right shade: stepped, readable in pixel art
          c.fillStyle = `rgba(255,240,220,${0.12 + r() * 0.08})`; c.fillRect(x + ox + 4, y + 3, bw - 10, 3);
          c.fillStyle = 'rgba(30,20,15,0.22)'; c.fillRect(x + ox + 4, y + ch - 6, bw - 8, 3);
          c.fillStyle = `rgb(${col.join(',')})`;
        };
        draw(0); if (x + bw > w) draw(-w);
        x += bw;
      }
      y += ch;
    }
  });
}

/** Checked shirt sleeve: muted cranberry and cream gingham (Q72), woven-check overlap tone. */
export function ginghamTexture(kit: Kit): THREE.CanvasTexture {
  return canvasTexture(kit, 64, 64, (c, w) => {
    const s = w / 4; // 4 checks per tile
    c.fillStyle = '#ecdcc0'; c.fillRect(0, 0, w, w);
    c.fillStyle = 'rgba(140,34,52,0.55)';
    for (let i = 0; i < 4; i += 2) { c.fillRect(i * s, 0, s, w); c.fillRect(0, i * s, w, s); }
    c.fillStyle = '#7e1f30';
    for (let i = 0; i < 4; i += 2) for (let j = 0; j < 4; j += 2) c.fillRect(i * s, j * s, s, s);
  }, { repeat: [5, 5] });
}

/** Snowflake rug: cranberry field, cream and gold snowflakes, evergreen and gold border (restrained). */
export function rugTexture(kit: Kit, aspect: number): THREE.CanvasTexture {
  const W = 256, H = Math.round(256 * aspect);
  return canvasTexture(kit, W, H, (c) => {
    c.fillStyle = '#8a1a2a'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1d4a33'; c.fillRect(0, 0, W, 18); c.fillRect(0, H - 18, W, 18); c.fillRect(0, 0, 18, H); c.fillRect(W - 18, 0, 18, H);
    c.strokeStyle = '#d8a94a'; c.lineWidth = 2; c.strokeRect(20, 20, W - 40, H - 40); c.strokeRect(6, 6, W - 12, H - 12);
    const flake = (x: number, y: number, s: number, col: string): void => {
      c.strokeStyle = col; c.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3;
        c.beginPath(); c.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); c.stroke();
      }
      c.fillStyle = col; c.fillRect(x - 2, y - 2, 4, 4);
    };
    const r = seeded(7);
    for (let y = 48; y < H - 30; y += 52) for (let x = 46 + ((y / 52) % 2) * 26; x < W - 30; x += 52) flake(x, y, 9 + r() * 3, r() > 0.5 ? '#e8d6b0' : '#d8a94a');
    // evergreen sprigs along the inner border
    c.fillStyle = '#2c6a44';
    for (let x = 30; x < W - 30; x += 16) { c.fillRect(x, 26, 8, 3); c.fillRect(x, H - 29, 8, 3); }
  });
}

/** Knitted stocking: red knit with a cream cuff band and a cream snowflake (front face). */
export function stockingTexture(kit: Kit, variant: number): THREE.CanvasTexture {
  return canvasTexture(kit, 64, 96, (c, w, h) => {
    c.fillStyle = variant === 1 ? '#1f5a3a' : '#a3192d'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 ? 0 : 2; x < w; x += 4) c.fillRect(x, y, 2, 2); // knit stitches
    c.fillStyle = '#f0e4cc'; c.fillRect(0, 0, w, 24);
    c.fillStyle = 'rgba(0,0,0,0.08)'; for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 2, 24);
    c.strokeStyle = '#f0e4cc'; c.lineWidth = 3;
    const x0 = w / 2, y0 = 52;
    for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; c.beginPath(); c.moveTo(x0 - Math.cos(a) * 11, y0 - Math.sin(a) * 11); c.lineTo(x0 + Math.cos(a) * 11, y0 + Math.sin(a) * 11); c.stroke(); }
  });
}

/** The snowy Christmas night outside (Q32-Q34): deep blue starry sky, moonlit hills, a warmly lit
 *  neighbour's house with a decorated porch, snow-covered pines, snow on the ground. One painted panel; the
 *  window and the porch sides see different parts of it. `house`: include the neighbour's house. */
export function nightTexture(kit: Kit, house: boolean): THREE.CanvasTexture {
  return canvasTexture(kit, 512, 320, (c, W, H) => {
    const r = seeded(house ? 21 : 22);
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#07112a'); sky.addColorStop(0.55, '#14275a'); sky.addColorStop(0.82, '#2c4a7c'); sky.addColorStop(1, '#3a5a8a');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) { c.globalAlpha = 0.35 + r() * 0.65; c.fillStyle = '#eef3ff'; c.fillRect(Math.floor(r() * W), Math.floor(r() ** 1.5 * H * 0.6), 1, 1); }
    c.globalAlpha = 1;
    const moon = c.createRadialGradient(W * 0.78, H * 0.18, 0, W * 0.78, H * 0.18, 60);
    moon.addColorStop(0, 'rgba(230,236,255,0.6)'); moon.addColorStop(0.15, 'rgba(200,214,250,0.22)'); moon.addColorStop(1, 'rgba(120,150,220,0)');
    c.fillStyle = moon; c.fillRect(0, 0, W, H);
    c.fillStyle = '#f2f5ff'; c.beginPath(); c.arc(W * 0.78, H * 0.18, 9, 0, Math.PI * 2); c.fill();
    // moonlit hills
    c.fillStyle = '#5e7aa8';
    c.beginPath(); c.moveTo(0, H * 0.62); for (let x = 0; x <= W; x += 8) c.lineTo(x, H * 0.6 + 14 * Math.sin(x / 70) + 6 * Math.sin(x / 23)); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    c.fillStyle = '#93a9cf';
    c.beginPath(); c.moveTo(0, H * 0.72); for (let x = 0; x <= W; x += 8) c.lineTo(x, H * 0.7 + 8 * Math.sin(x / 45 + 1)); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    // distant cottages with glowing windows
    for (let i = 0; i < 5; i++) {
      const x = 30 + i * 105 + r() * 30, y = H * 0.66 + r() * 6, s = 0.5 + r() * 0.3;
      c.fillStyle = '#26324e'; c.fillRect(x, y - 16 * s, 30 * s, 16 * s);
      c.fillStyle = '#dfe8f8'; c.beginPath(); c.moveTo(x - 3, y - 15 * s); c.lineTo(x + 15 * s, y - 28 * s); c.lineTo(x + 30 * s + 3, y - 15 * s); c.fill();
      c.fillStyle = '#ffc56a'; c.fillRect(x + 6 * s, y - 11 * s, 4, 4); c.fillRect(x + 18 * s, y - 11 * s, 4, 4);
    }
    const pine = (x: number, base: number, hgt: number): void => {
      c.fillStyle = '#132a2a';
      for (let k = 0; k < 5; k++) { const t = k / 5, y = base - hgt * t, ww = hgt * 0.42 * (1 - t * 0.8); c.beginPath(); c.moveTo(x, y - hgt * 0.3); c.lineTo(x + ww / 2, y); c.lineTo(x - ww / 2, y); c.fill(); }
      c.fillStyle = 'rgba(222,232,250,0.92)';
      for (let k = 0; k < 5; k++) { const t = k / 5, y = base - hgt * t, ww = hgt * 0.42 * (1 - t * 0.8); c.fillRect(x - ww * 0.32, y - 3, ww * 0.64, 3); }
      c.fillRect(x - 2, base - hgt * 1.08, 4, 4);
    };
    if (house) {
      // the neighbour's house: warm windows, a lit porch with a wreath, snow on the roof
      const hx = W * 0.55, hy = H * 0.8, hw = 96, hh = 44;
      c.fillStyle = '#3b2a2a'; c.fillRect(hx - hw / 2, hy - hh, hw, hh);
      c.fillStyle = '#2a1c1e'; for (let y = hy - hh; y < hy; y += 6) c.fillRect(hx - hw / 2, y, hw, 1);
      c.fillStyle = '#e8eefa'; c.beginPath(); c.moveTo(hx - hw / 2 - 12, hy - hh + 2); c.lineTo(hx, hy - hh - 48); c.lineTo(hx + hw / 2 + 12, hy - hh + 2); c.fill();
      c.fillStyle = '#4a3334'; c.beginPath(); c.moveTo(hx - hw / 2 - 4, hy - hh + 2); c.lineTo(hx, hy - hh - 40); c.lineTo(hx + hw / 2 + 4, hy - hh + 2); c.fill();
      c.fillStyle = '#e8eefa'; c.fillRect(hx - hw / 2 - 12, hy - hh - 2, hw + 24, 5);
      c.fillStyle = '#e8eefa'; c.fillRect(hx + 30, hy - hh - 52, 14, 30); c.fillStyle = '#5a4040'; c.fillRect(hx + 32, hy - hh - 46, 10, 24); // chimney
      for (const [wx, wy] of [[-55, -48], [-25, -48], [25, -48], [55, -48], [-55, -22], [55, -22]] as const) {
        c.fillStyle = '#ffd27a'; c.fillRect(hx + wx - 8, hy + wy, 16, 14);
        c.fillStyle = '#ff9f3a'; c.fillRect(hx + wx - 8, hy + wy + 9, 16, 5);
        c.fillStyle = '#3b2a2a'; c.fillRect(hx + wx - 1, hy + wy, 2, 14); c.fillRect(hx + wx - 8, hy + wy + 6, 16, 2);
      }
      c.fillStyle = '#7a2a20'; c.fillRect(hx - 9, hy - 30, 18, 30); // door
      c.fillStyle = '#2f6a3a'; c.beginPath(); c.arc(hx, hy - 20, 5, 0, Math.PI * 2); c.fill(); // wreath
      c.fillStyle = 'rgba(255,200,110,0.35)'; c.beginPath(); c.arc(hx, hy - 8, 30, Math.PI, 0); c.fill(); // porch glow
      // string lights along the eaves
      for (let x = hx - hw / 2; x <= hx + hw / 2; x += 9) { c.fillStyle = ['#ff6060', '#ffd060', '#60d070', '#ffd060'][Math.floor(x / 9) % 4]; c.fillRect(x, hy - hh + 4, 2, 2); }
      pine(hx - hw / 2 - 40, hy + 4, 110); pine(hx + hw / 2 + 36, hy + 6, 96); pine(40, H - 14, 150); pine(W - 40, H - 10, 160);
    } else {
      for (const [x, s] of [[60, 1], [150, 0.8], [250, 1.1], [360, 0.9], [460, 1.05]] as const) pine(x, H - 12, 130 * s);
    }
    c.fillStyle = '#d6e0f2'; c.fillRect(0, H - 14, W, 14); // snow ground
    c.fillStyle = '#b8c6e2'; for (let x = 0; x < W; x += 14) c.fillRect(x, H - 14, 7, 2);
  });
}

/** Framed wall painting (Q10): a small winter landscape (cottage, pines, moon) in oil-paint pixel tones. */
export function paintingTexture(kit: Kit): THREE.CanvasTexture {
  return canvasTexture(kit, 128, 96, (c, W, H) => {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#2a3f6e'); sky.addColorStop(0.6, '#6a7fa8'); sky.addColorStop(1, '#c8b49a');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    c.fillStyle = '#f4e6c4'; c.beginPath(); c.arc(98, 20, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e8ecf4'; c.beginPath(); c.moveTo(0, 66); c.quadraticCurveTo(50, 52, 128, 64); c.lineTo(128, 96); c.lineTo(0, 96); c.fill();
    c.fillStyle = '#5a2a22'; c.fillRect(48, 50, 26, 16); c.fillStyle = '#f2f4fa'; c.beginPath(); c.moveTo(44, 51); c.lineTo(61, 38); c.lineTo(78, 51); c.fill();
    c.fillStyle = '#ffcc66'; c.fillRect(53, 55, 5, 5); c.fillRect(64, 55, 5, 5);
    for (const [x, s] of [[20, 1], [32, 0.7], [96, 0.9], [110, 1.1]] as const) { c.fillStyle = '#1f3b2e'; c.beginPath(); c.moveTo(x, 66 - 34 * s); c.lineTo(x + 9 * s, 68); c.lineTo(x - 9 * s, 68); c.fill(); c.fillStyle = '#e8ecf4'; c.fillRect(x - 4 * s, 52 - 6 * s, 8 * s, 2); }
  });
}

/** Front-door wood: rich vertical grain for the leaf and frame (fixed walnut-red, as in the porch
 *  reference), so the door reads the same from the porch and from inside. */
export function doorWoodTexture(kit: Kit): THREE.CanvasTexture {
  return canvasTexture(kit, 128, 256, (c, W, H) => {
    const r = seeded(31);
    c.fillStyle = '#7a3a1c'; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 2) {
      const k = 0.85 + 0.25 * Math.sin(x * 0.21 + Math.sin(x * 0.05) * 3) + (r() - 0.5) * 0.1;
      c.fillStyle = `rgba(${Math.round(70 * k)},${Math.round(30 * k)},${Math.round(14 * k)},0.35)`;
      c.fillRect(x, 0, 2, H);
    }
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H; c.fillStyle = 'rgba(40,16,6,0.35)'; c.fillRect(x, y, 2, 10 + r() * 30); }
  }, { repeat: [1, 1] });
}
