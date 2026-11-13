// The invitation card's printed face (drawn in code). Redrawn in place when the palette changes.
import * as THREE from 'three';
import type { InvitationText, Palette } from '../config/template';

const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

export class CardFace {
  readonly canvas = document.createElement('canvas');
  readonly texture: THREE.CanvasTexture;
  /** 'all' = the whole printed face; 'paper' = paper, borders and motifs only; 'ink' = the lettering alone on
   *  a transparent background (Crisp Pixel draws it at full resolution over the low-resolution card). */
  constructor(readonly w: number, readonly h: number, readonly pixel: boolean, private readonly text: InvitationText, readonly layer: 'all' | 'paper' | 'ink' = 'all') {
    this.canvas.width = w;
    this.canvas.height = h;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    if (pixel) { this.texture.magFilter = THREE.NearestFilter; this.texture.minFilter = THREE.NearestFilter; this.texture.generateMipmaps = false; }
    else this.texture.anisotropy = 4;
  }

  draw(p: Palette): void {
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
}
