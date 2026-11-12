// The invitation card's printed face (drawn in code). Redrawn in place when the palette changes.
import * as THREE from 'three';
import type { InvitationText, Palette } from '../config/template';

const hex = (c: number): string => `#${c.toString(16).padStart(6, '0')}`;

export class CardFace {
  readonly canvas = document.createElement('canvas');
  readonly texture: THREE.CanvasTexture;
  constructor(readonly w: number, readonly h: number, readonly pixel: boolean, private readonly text: InvitationText) {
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
    g.fillStyle = hex(p.card);
    g.fillRect(0, 0, w, h);
    const u = Math.max(1, Math.round(w / 96));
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
    g.fillStyle = hex(p.cardInk);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${this.pixel ? 'bold ' : 'italic '}${Math.round(h * 0.17)}px Georgia, 'Times New Roman', serif`;
    g.fillText(this.text.heading, w / 2, h * 0.4);
    g.font = `${Math.round(h * 0.095)}px Georgia, 'Times New Roman', serif`;
    g.fillText(this.text.date, w / 2, h * 0.64);
    this.texture.needsUpdate = true;
  }
}
