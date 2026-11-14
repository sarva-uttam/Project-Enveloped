// The invitation card's printed face (drawn in code). Redrawn in place when the palette changes.
import * as THREE from 'three';
import type { InvitationText, Palette } from '../config/template';

const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

export class CardFace {
  readonly canvas = document.createElement('canvas');
  readonly texture: THREE.CanvasTexture;
  /** 'all' = the whole printed face; 'paper' = paper, borders and motifs only; 'ink' = the lettering alone on
   *  a transparent background (Crisp Pixel draws it at full resolution over the low-resolution card). */
  /** `style`: 'classic' (the comparison card) or 'christmas' (the invitation reveal: a cranberry band and a
   *  gold rule, title, ornament, hosts, occasion, date and time; the reading panel's header repeats this
   *  layout so the hand-over from the 3D card to the HTML panel is continuous). */
  constructor(readonly w: number, readonly h: number, readonly pixel: boolean, private readonly text: InvitationText, readonly layer: 'all' | 'paper' | 'ink' = 'all', readonly style: 'classic' | 'christmas' = 'classic') {
    this.canvas.width = w;
    this.canvas.height = h;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    if (pixel) { this.texture.magFilter = THREE.NearestFilter; this.texture.minFilter = THREE.NearestFilter; this.texture.generateMipmaps = false; }
    else this.texture.anisotropy = 4;
  }

  draw(p: Palette): void {
    if (this.style === 'christmas') { this.drawChristmas(p); return; }
    const g = this.canvas.getContext('2d')!;
    const { w, h } = this;
    g.imageSmoothingEnabled = !this.pixel;
    const u = Math.max(1, Math.round(w / 96));
    if (this.layer === 'ink') g.clearRect(0, 0, w, h);
    else {
    g.fillStyle = hex(p.card);
    g.fillRect(0, 0, w, h);
    g.strokeStyle = hex(p.propRibbon);
    g.lineWidth = u * 2;
    g.strokeRect(u * 3, u * 3, w - u * 6, h - u * 6);
    g.strokeStyle = hex(p.accent);
    g.lineWidth = u;
    g.strokeRect(u * 6, u * 6, w - u * 12, h - u * 12);
    // corner motifs
    g.fillStyle = hex(p.accent);
    for (const [x, y] of [[u * 6, u * 6], [w - u * 6, u * 6], [u * 6, h - u * 6], [w - u * 6, h - u * 6]]) {
      g.beginPath(); g.arc(x, y, u * 2.5, 0, Math.PI * 2); g.fill();
    }
    }
    if (this.layer === 'paper') { this.texture.needsUpdate = true; return; }
    g.fillStyle = hex(p.cardInk);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // The card carries the whole invitation (the reveal's single focus); the HTML copy is the accessible
    // text and the failure fallback. Each field wraps to at most two lines and the block shrinks to fit.
    const t = this.text;
    const serif = "Georgia, 'Times New Roman', serif";
    const rows: { text: string; style: string; size: number; gap: number }[] = [
      { text: t.heading, style: this.pixel ? 'bold' : 'italic', size: 0.15, gap: 0.03 },
      { text: t.hosts, style: 'bold', size: 0.12, gap: 0.035 },
      { text: t.occasion, style: this.pixel ? '' : 'italic', size: 0.075, gap: 0.03 },
      { text: `${t.date} \u00b7 ${t.time}`, style: '', size: 0.08, gap: 0.012 },
      { text: t.venue, style: '', size: 0.08, gap: 0 },
    ];
    const maxW = w - u * 18, maxH = h - u * 20;
    const wrap = (text: string, font: string): string[] => {
      g.font = font;
      if (g.measureText(text).width <= maxW) return [text];
      const words = text.split(/\s+/);
      let best: string[] = [text];
      for (let i = 1; i < words.length; i++) {
        const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
        if (Math.max(...l.map((x) => g.measureText(x).width)) < Math.max(...best.map((x) => g.measureText(x).width))) best = l;
      }
      return best;
    };
    let scale = 1, laid: { lines: string[]; font: string; px: number; gap: number }[] = [];
    for (let iter = 0; iter < 12; iter++) {
      laid = rows.map((r) => { const px = Math.max(this.pixel ? 7 : 8, Math.round(h * r.size * scale)); const font = `${r.style} ${px}px ${serif}`.trim(); return { lines: wrap(r.text, font), font, px, gap: h * r.gap * scale }; });
      const total = laid.reduce((sum, r) => sum + r.lines.length * r.px * 1.15 + r.gap, 0);
      const widest = Math.max(...laid.flatMap((r) => { g.font = r.font; return r.lines.map((x) => g.measureText(x).width); }));
      if (total <= maxH && widest <= maxW) break;
      scale *= 0.92;
    }
    const total = laid.reduce((sum, r) => sum + r.lines.length * r.px * 1.15 + r.gap, 0);
    let y = (h - total) / 2;
    for (const r of laid) {
      g.font = r.font;
      for (const line of r.lines) { y += r.px * 0.575; g.fillText(line, w / 2, y, maxW); y += r.px * 0.575; }
      y += r.gap;
    }
    this.texture.needsUpdate = true;
  }

  /** Christmas reveal card (proportions shared with .readerCard in src/app/styles.css: u = w / 96). */
  private drawChristmas(p: Palette): void {
    const g = this.canvas.getContext('2d')!;
    const { w, h } = this, u = w / 96;
    g.imageSmoothingEnabled = true;
    if (this.layer === 'ink') g.clearRect(0, 0, w, h);
    else {
      g.fillStyle = hex(p.card); g.fillRect(0, 0, w, h);
      g.strokeStyle = hex(p.propBase); g.lineWidth = u * 2.4; g.strokeRect(u * 2.7, u * 2.7, w - u * 5.4, h - u * 5.4);
      g.strokeStyle = hex(p.propRibbon); g.lineWidth = Math.max(1, u * 0.7); g.strokeRect(u * 5.55, u * 5.55, w - u * 11.1, h - u * 11.1);
      g.fillStyle = hex(p.propRibbon);
      for (const [x, y] of [[u * 5.55, u * 5.55], [w - u * 5.55, u * 5.55], [u * 5.55, h - u * 5.55], [w - u * 5.55, h - u * 5.55]]) { g.beginPath(); g.moveTo(x, y - u * 1.6); g.lineTo(x + u * 1.6, y); g.lineTo(x, y + u * 1.6); g.lineTo(x - u * 1.6, y); g.fill(); }
    }
    if (this.layer === 'paper') { this.texture.needsUpdate = true; return; }
    const t = this.text, serif = "Georgia, 'Times New Roman', serif";
    const rows = [
      { text: t.heading, font: (px: number) => `italic 600 ${px}px ${serif}`, size: 0.13, color: hex(p.propBase), gap: 0.0 },
      { text: '', font: () => '', size: 0.06, color: '', gap: 0.0, orn: true },
      { text: t.hosts, font: (px: number) => `700 ${px}px ${serif}`, size: 0.1, color: hex(p.cardInk), gap: 0.02 },
      { text: t.occasion, font: (px: number) => `italic ${px}px ${serif}`, size: 0.072, color: hex(p.cardInk), gap: 0.012 },
      { text: `${t.date} \u00b7 ${t.time}`, font: (px: number) => `${px}px ${serif}`, size: 0.072, color: hex(p.cardInk), gap: 0 },
    ];
    const maxW = w - u * 18, maxH = h - u * 16;
    let scale = 1;
    const lay = () => rows.map((r) => { const px = Math.round(h * r.size * scale); if (r.orn) return { r, lines: [] as string[], px }; g.font = r.font(px); return { r, lines: wrapText(g, r.text, maxW), px }; });
    let laid = lay();
    const height = () => laid.reduce((a, x) => a + (x.r.orn ? x.px : x.lines.length * x.px * 1.2) + h * x.r.gap * scale, 0);
    for (let i = 0; i < 12 && height() > maxH; i++) { scale *= 0.92; laid = lay(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let y = (h - height()) / 2;
    for (const x of laid) {
      if (x.r.orn) {
        const cy = y + x.px / 2, half = w * 0.23;
        g.fillStyle = hex(p.propRibbon);
        g.fillRect(w / 2 - half, cy - u * 0.25, half - u * 2, Math.max(1, u * 0.5)); g.fillRect(w / 2 + u * 2, cy - u * 0.25, half - u * 2, Math.max(1, u * 0.5));
        g.beginPath(); g.moveTo(w / 2, cy - u * 1.3); g.lineTo(w / 2 + u * 1.3, cy); g.lineTo(w / 2, cy + u * 1.3); g.lineTo(w / 2 - u * 1.3, cy); g.fill();
        y += x.px; continue;
      }
      g.font = x.r.font(x.px); g.fillStyle = x.r.color;
      for (const line of x.lines) { y += x.px * 0.6; g.fillText(line, w / 2, y, maxW); y += x.px * 0.6; }
      y += h * x.r.gap * scale;
    }
    this.texture.needsUpdate = true;
  }
}

/** Greedy word wrap (at most 3 lines; the caller shrinks the block if it does not fit). */
function wrapText(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/), lines: string[] = [];
  let cur = '';
  for (const wd of words) { const next = cur ? `${cur} ${wd}` : wd; if (g.measureText(next).width <= maxW || !cur) cur = next; else { lines.push(cur); cur = wd; } }
  if (cur) lines.push(cur);
  return lines.length > 3 ? [...lines.slice(0, 2), lines.slice(2).join(' ')] : lines;
}
