// Christmas main action: the invitation letter as one continuous sheet of paper. The same object folds into the
// envelope, unfolds in the air, flies to the reader and is then held and moved while the guest reads, so its
// paper, border and ornaments never change between the 3D flight and reading. The readable text is real HTML laid
// over it (reader.ts); both are sized from READING, so the border and ornaments drawn here sit where the text
// leaves room for them. While it flies, the paper carries the same text painted from the HTML layout ("inked"),
// so it never reads as a blank sheet; the page swaps to the plain paper under the live HTML text while the letter
// is off-screen.
//
// Geometry: a strip of constant length whose cross-section is integrated along its length from fold creases
// (an accordion of N panels) and a gentle overall flex, so unfolding bends the paper instead of rotating rigid
// panels on hinges. Width and length come from the reader's measured layout at run time.
import * as THREE from 'three';

/** Reading layout shared by the HTML text and the paper texture (CSS pixels unless noted). */
export const READING = {
  /** Sheet width as a fraction of the viewport, its cap, and the left margin (centred). */
  widthFrac: 0.88, maxWidth: 560, leftFrac: 0.06,
  /** Gap above the sheet when read from the top (fraction of the viewport height, at least the safe area). */
  topFrac: 0.05,
  /** Text padding inside the sheet (clear of the border and corner flourishes). */
  padX: 36, padTop: 64, padBottom: 72,
  /** Border inset from the paper's edge, and the ornaments' centres from the top and bottom edges. */
  border: 9, ornamentTop: 30, ornamentBottom: 34,
  /** Physical width of the letter (m); its length follows the text's aspect. */
  paperWidth: 0.16,
  /** Longest panel that still fits the envelope when folded (m). */
  maxPanel: 0.1,
} as const;

const CREAM = '#fbf1da', FIBRE = '#f1e3c2', GOLD = '#d6a446', GOLD_D = '#a87a2c', CRAN = '#7c1424', HOLLY = '#2e7a3a', HOLLY_D = '#1f5a2a', BERRY = '#c22a3a';

/** The paper drawn into a canvas for a sheet of cssW x cssH CSS pixels (2 CSS px per texel, rows top to bottom). */
function paperPixels(cssW: number, cssH: number): { data: Uint8Array; tw: number; th: number } {
  const tw = Math.max(32, Math.round(cssW / 2)), th = Math.max(32, Math.round(cssH / 2)), px = (v: number): number => Math.round(v / 2);
  // drawn into a pixel buffer (no DOM needed), rows top to bottom
  const data = new Uint8Array(tw * th * 4), col = new THREE.Color();
  const fill = (x0: number, y0: number, w: number, h: number, c: string): void => {
    col.set(c); const r = Math.round(col.r * 255), gg = Math.round(col.g * 255), bb = Math.round(col.b * 255);
    for (let y = Math.max(0, y0); y < Math.min(th, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(tw, x0 + w); x++) data.set([r, gg, bb, 255], (y * tw + x) * 4);
  };
  fill(0, 0, tw, th, CREAM);
  for (let y = 0; y < th; y++) for (let x = (y * 7) % 11; x < tw; x += 11 + ((x * 3 + y) % 5)) fill(x, y, 1, 1, FIBRE);
  const b = px(READING.border);
  const rect = fill;
  // double gold border with a cranberry hairline between
  rect(b, b, tw - 2 * b, 1, GOLD); rect(b, th - b - 1, tw - 2 * b, 1, GOLD); rect(b, b, 1, th - 2 * b, GOLD); rect(tw - b - 1, b, 1, th - 2 * b, GOLD);
  rect(b + 2, b + 2, tw - 2 * b - 4, 1, CRAN); rect(b + 2, th - b - 3, tw - 2 * b - 4, 1, CRAN); rect(b + 2, b + 2, 1, th - 2 * b - 4, CRAN); rect(tw - b - 3, b + 2, 1, th - 2 * b - 4, CRAN);
  // corner flourishes
  for (const [cx, cy, dx, dy] of [[b + 4, b + 4, 1, 1], [tw - b - 5, b + 4, -1, 1], [b + 4, th - b - 5, 1, -1], [tw - b - 5, th - b - 5, -1, -1]]) {
    rect(cx, cy, 1, 1, GOLD); rect(cx + dx, cy, 1, 1, GOLD_D); rect(cx, cy + dy, 1, 1, GOLD_D); rect(cx + 2 * dx, cy + dy, 1, 1, GOLD); rect(cx + dx, cy + 2 * dy, 1, 1, GOLD);
  }
  // holly sprig at the top, a small gold star at the bottom (the text leaves room for both)
  const holly = (cx: number, cy: number): void => {
    for (const s of [-1, 1]) { for (let k = 0; k < 5; k++) rect(cx + s * (2 + k), cy - (k === 2 ? 1 : 0), 1, 2, k % 2 ? HOLLY_D : HOLLY); }
    rect(cx - 1, cy, 2, 2, BERRY); rect(cx, cy - 1, 1, 1, BERRY); rect(cx - 1, cy + 2, 1, 1, CRAN);
  };
  holly(Math.round(tw / 2), px(READING.ornamentTop));
  const sy = th - px(READING.ornamentBottom), sx = Math.round(tw / 2);
  rect(sx, sy - 2, 1, 5, GOLD); rect(sx - 2, sy, 5, 1, GOLD); rect(sx, sy, 1, 1, '#fff0c0');
  for (const s of [-1, 1]) for (let k = 4; k < 14; k++) if (k % 3) rect(sx + s * k, sy, 1, 1, GOLD_D);
  return { data, tw, th };
}

/** Texels per CSS px of the inked paper (text needs more resolution than the pixel-art paper). */
const INK_SCALE = 2;

function canvasTex(c: HTMLCanvasElement, nearest: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = !nearest;
  t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  return t;
}

/** Paints the letter's text into a context at a scale (texels per CSS px); see LetterReader.paintText. */
export type InkPainter = (ctx: CanvasRenderingContext2D, scale: number) => void;

export class Letter {
  readonly root = new THREE.Group();
  readonly material: THREE.MeshStandardMaterial;
  private mesh: THREE.Mesh | null = null;
  /** Paper size (m) and number of accordion panels. */
  w: number = READING.paperWidth;
  h: number = READING.paperWidth * 1.4;
  panels = 3;
  private cols = 5;
  private rows = 0;
  private key = '';
  private unfold = 0;
  private flex = 0;
  private plain: THREE.Texture | null = null;
  private inkedTex: THREE.Texture | null = null;
  /** Whether the paper shows its painted text (flight) or plain paper under the live HTML text (reading). */
  inked = false;
  /** Paints the text for the inked paper; set by the page once the reader exists. */
  painter: InkPainter | null = null;

  constructor() {
    this.material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.42 });
    this.resize(400, 560);
  }

  /** Size the paper to a reading sheet of cssW x cssH CSS pixels (same aspect, fixed physical width). */
  resize(cssW: number, cssH: number, force = false): void {
    const key = `${Math.round(cssW)}x${Math.round(cssH)}`;
    if (key === this.key && !force) return;
    this.key = key;
    this.w = READING.paperWidth;
    this.h = this.w * (cssH / cssW);
    this.panels = Math.max(2, Math.ceil(this.h / READING.maxPanel));
    this.rows = this.panels * 10 + 1;
    this.plain?.dispose(); this.inkedTex?.dispose();
    const { data, tw, th } = paperPixels(cssW, cssH);
    if (typeof document === 'undefined') {
      // no DOM (unit tests): the plain paper as a data texture, used for both states
      const t = new THREE.DataTexture(data, tw, th, THREE.RGBAFormat); t.flipY = true; t.needsUpdate = true;
      this.plain = this.inkedTex = t;
      this.setInked(this.inked, true);
      this.buildMesh();
      return;
    }
    const paper = document.createElement('canvas'); paper.width = tw; paper.height = th;
    paper.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(data), tw, th), 0, 0);
    this.plain = canvasTex(paper, true);
    const ink = document.createElement('canvas'); ink.width = Math.round(cssW * INK_SCALE); ink.height = Math.round(cssH * INK_SCALE);
    const ctx = ink.getContext('2d')!;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(paper, 0, 0, ink.width, ink.height);
    this.painter?.(ctx, INK_SCALE);
    this.inkedTex = canvasTex(ink, false);
    this.setInked(this.inked, true);
    this.buildMesh();
  }

  private buildMesh(): void {
    const geo = new THREE.PlaneGeometry(1, 1, this.cols - 1, this.rows - 1);
    // one sheet object for the letter's life: a re-measure swaps only its geometry
    if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.geometry = geo; }
    else { this.mesh = new THREE.Mesh(geo, this.material); this.mesh.castShadow = true; this.mesh.name = 'letterSheet'; this.root.add(this.mesh); }
    this.shape(this.unfold, this.flex, true);
  }

  /** Show the painted text (flight) or the plain paper (reading, under the HTML text). */
  setInked(on: boolean, force = false): void {
    if (on === this.inked && !force) return;
    this.inked = on;
    this.material.map = this.material.emissiveMap = on ? this.inkedTex : this.plain;
    this.material.needsUpdate = true;
  }

  /** Paper height of one folded panel (m). */
  get panel(): number { return this.h / this.panels; }

  /** 0 = folded into its panels (an accordion) .. 1 = flat. `flex` adds a gentle bend along its length; `wave`
   *  (radians of heading) travels down the sheet with `phase`, so flying paper ripples without stretching. */
  setUnfold(k: number, flex = 0, wave = 0, phase = 0): void { this.shape(k, flex, false, wave, phase); }

  private wave = 0;
  private phase = 0;

  private shape(k: number, flex: number, force: boolean, wave = this.wave, phase = this.phase): void {
    const e = Math.min(1, Math.max(0, k));
    if (!force && e === this.unfold && flex === this.flex && wave === this.wave && phase === this.phase) return;
    this.unfold = e; this.flex = flex; this.wave = wave; this.phase = phase;
    const pos = this.mesh!.geometry.getAttribute('position') as THREE.BufferAttribute;
    // tight creases (as folded paper): the folded stack stays thin enough for the envelope's pocket
    const n = this.rows, ph = this.panel, crease = Math.min(0.0024, ph * 0.03);
    // integrate the strip's cross-section from the top edge down: heading changes at each crease (alternating
    // directions, staggered so the top folds open first) plus a gentle flex along the whole length
    const ys: number[] = [0], zs: number[] = [0];
    let y = 0, z = 0;
    const ds = this.h / (n - 1);
    for (let i = 1; i < n; i++) {
      const s = (i - 0.5) * ds;
      let theta = -Math.PI / 2 + flex * (s / this.h - 0.5) * 0.5 + wave * Math.sin(2 * Math.PI * 1.3 * (s / this.h) - phase);
      for (let f = 1; f < this.panels; f++) {
        const open = Math.min(1, Math.max(0, e * 1.35 - (f - 1) * (0.35 / Math.max(1, this.panels - 1))));
        const fold = (1 - open) * (Math.PI - 0.016) * (f % 2 ? 1 : -1); // panels lie almost flat when folded
        const w = Math.min(1, Math.max(0, (s - (f * ph - crease / 2)) / crease));
        theta += fold * w * w * (3 - 2 * w);
      }
      y += Math.sin(theta) * ds;
      z += Math.cos(theta) * ds;
      ys.push(y); zs.push(z);
    }
    // centre the shape on the root (folded: the stack; flat: the sheet)
    const cy = (Math.max(...ys) + Math.min(...ys)) / 2, cz = (Math.max(...zs) + Math.min(...zs)) / 2;
    const bend = flex * 0.012;
    for (let r = 0; r < n; r++) for (let c = 0; c < this.cols; c++) {
      const u = c / (this.cols - 1) - 0.5, i = r * this.cols + c;
      pos.setXYZ(i, u * this.w, ys[r] - cy, zs[r] - cz + bend * (u * u * 4 - 1));
    }
    pos.needsUpdate = true;
    this.mesh!.geometry.computeVertexNormals();
    this.mesh!.geometry.computeBoundingSphere();
  }
}
