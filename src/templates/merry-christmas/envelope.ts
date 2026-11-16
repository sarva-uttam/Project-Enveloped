// Merry Christmas template: the envelope and card (Q81, Q83, Q85, Q87; references "Magical Christmas
// Envelope Reveal" and "Cranberry gift box with sealed letter"): warm ivory envelope with gold edging and
// visible paper thickness, a cranberry lining with tiny gold stars, a gold wax seal embossed with a
// snowflake. Inside it, a SEPARATE tri-folded letter (FoldedLetter): after the magical flight (curling golden
// trail, sparks, soft glow) the envelope's flap opens, the folded letter slides out of the top and clears it,
// unfolds with a magical rise and leaves through the top of the frame; the HTML reading letter then re-enters
// from the top (letter.ts). Also the small, local confetti pop of the box opening.
import * as THREE from 'three';
import type { Kit } from '../../scene/kit';
import { canvasTexture, fixedMat } from './paint';
import { MERRY_TEXT } from './letter';

export const ENV = { w: 0.17, h: 0.115, t: 0.006 } as const;
/** The letter unfolded (three panels of h/3); folded it measures w x h/3 and fits inside the envelope. */
export const LETTER = { w: 0.15, h: 0.27 } as const;

/** Envelope: origin at its centre, face (seal side, flap) toward +z, flap hinged on the top edge. */
export class Envelope {
  readonly root = new THREE.Group();
  readonly flapHinge = new THREE.Group();
  readonly glow: THREE.Mesh;
  private readonly glowMat: THREE.MeshBasicMaterial;

  constructor(kit: Kit) {
    this.root.name = 'envelope';
    const paperTex = canvasTexture(kit, 128, 96, (c, w, h) => {
      c.fillStyle = '#f2e6cc'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#d6aa4c'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4);
      // folded side seams (the diagonal folds of the back)
      c.strokeStyle = 'rgba(160,130,90,0.45)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(4, h - 4); c.lineTo(w / 2, h * 0.48); c.lineTo(w - 4, h - 4); c.stroke();
      for (const [x, y] of [[14, 14], [w - 14, h - 14], [w - 14, 14], [14, h - 14]] as const) { c.fillStyle = '#c99a3c'; c.fillRect(x - 2, y - 2, 4, 4); }
    });
    const paper = fixedMat(kit, paperTex, { rough: 0.7, emissive: 0x8a7a5e, emissiveMap: paperTex });
    const back = fixedMat(kit, null, { color: 0xeadcc0, rough: 0.75, emissive: 0x6e604a });
    const body = new THREE.Mesh(kit.box(ENV.w, ENV.h, ENV.t, 0.0015), [back, back, back, back, paper, back]);
    body.name = 'envelopeBody'; body.castShadow = true;
    this.root.add(body);
    // flap: a triangle hinged on the top edge; outside ivory with gold edge, inside cranberry with stars
    const liningTex = canvasTexture(kit, 64, 64, (c, w, h) => {
      c.fillStyle = '#8c1626'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e2b450';
      for (let y = 4; y < h; y += 9) for (let x = (y / 9) % 2 ? 2 : 6; x < w; x += 9) { c.fillRect(x, y, 2, 2); c.fillRect(x - 1, y + 0.5, 4, 1); }
    });
    const tri = new THREE.Shape(); tri.moveTo(-ENV.w / 2, 0); tri.lineTo(ENV.w / 2, 0); tri.lineTo(0, -ENV.h * 0.62); tri.lineTo(-ENV.w / 2, 0);
    const triGeo = kit.reg.geometry(new THREE.ShapeGeometry(tri));
    const p = triGeo.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / ENV.w + 0.5; uv[i * 2 + 1] = 1 + p.getY(i) / ENV.h; }
    triGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const outside = new THREE.Mesh(triGeo, fixedMat(kit, paperTex, { rough: 0.7, emissive: 0x8a7a5e, emissiveMap: paperTex }));
    outside.position.z = 0.0012; outside.name = 'flapOutside';
    const inside = new THREE.Mesh(triGeo, fixedMat(kit, liningTex, { rough: 0.8, side: THREE.BackSide, emissive: 0x5a3a3a, emissiveMap: liningTex }));
    inside.name = 'flapLining';
    this.flapHinge.position.set(0, ENV.h / 2, ENV.t / 2 + 0.0008);
    this.flapHinge.add(outside, inside);
    this.root.add(this.flapHinge);
    // gold wax seal with a snowflake at the flap's point (moves with the flap)
    const sealTex = canvasTexture(kit, 32, 32, (c, w) => {
      c.fillStyle = '#c8922e'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 1, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e8bb5a'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#a06e1c'; c.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; c.beginPath(); c.moveTo(w / 2 - Math.cos(a) * 9, w / 2 - Math.sin(a) * 9); c.lineTo(w / 2 + Math.cos(a) * 9, w / 2 + Math.sin(a) * 9); c.stroke(); }
    });
    const seal = new THREE.Mesh(kit.reg.geometry(new THREE.CylinderGeometry(0.014, 0.015, 0.004, 14)), [fixedMat(kit, null, { color: 0xb88228, rough: 0.35, metal: 0.6 }), fixedMat(kit, sealTex, { rough: 0.35, metal: 0.5 }), fixedMat(kit, null, { color: 0xb88228 })]);
    seal.rotation.x = Math.PI / 2; seal.position.set(0, -ENV.h * 0.6, 0.0035); seal.name = 'waxSeal';
    this.flapHinge.add(seal);
    // soft golden glow behind the envelope while it flies (Q85)
    this.glowMat = kit.reg.material(new THREE.MeshBasicMaterial({ map: canvasTexture(kit, 64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,214,120,0.9)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 }));
    this.glow = new THREE.Mesh(kit.plane(ENV.w * 2.2, ENV.h * 2.6), this.glowMat);
    this.glow.position.z = -0.01; this.glow.name = 'envelopeGlow'; this.glow.renderOrder = 3;
    this.root.add(this.glow);
  }

  /** Flap 0 closed .. 1 open: swung up and over to lie BEHIND the opening (past vertical), so the letter can
   *  slide out in front of it. */
  setFlap(u: number): void { this.flapHinge.rotation.x = -Math.min(1, Math.max(0, u)) * Math.PI * 1.08; }
  setGlow(u: number): void { this.glowMat.opacity = u; this.glow.visible = u > 0.01; }
}

/** The invitation letter, tri-folded (refinement direction, 16 November 2026): three ivory panels hinged on
 *  the middle one. Folded (fold 0): the bottom third folds up in front of the middle and the top third down
 *  over both, so the outside face shows the top panel's plain back. Unfolding opens the top panel first, then
 *  the bottom. Origin at the middle panel's centre; the printed face toward +z. The printed face is drawn
 *  from the same text the reading view shows (MERRY_TEXT) and the reading view's paper colours. */
export class FoldedLetter {
  readonly root = new THREE.Group();
  readonly topHinge = new THREE.Group();
  readonly bottomHinge = new THREE.Group();
  readonly panels: THREE.Group[] = [];
  constructor(kit: Kit) {
    this.root.name = 'foldedLetter';
    const W = 180, H = 324;
    const tex = canvasTexture(kit, W, H, (c, w, h) => {
      c.fillStyle = '#fbf3e0'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c9a046'; c.lineWidth = 3; c.strokeRect(5, 5, w - 10, h - 10);
      c.strokeStyle = '#e2c27a'; c.lineWidth = 1; c.strokeRect(10, 10, w - 20, h - 20);
      for (const [x, y] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16]] as const) { c.fillStyle = '#2c6a44'; c.fillRect(x - 7, y - 2, 14, 4); c.fillRect(x - 2, y - 7, 4, 14); c.fillStyle = '#c0182a'; c.fillRect(x - 2, y - 2, 4, 4); }
      c.fillStyle = '#9c1c2c'; c.textAlign = 'center'; c.font = 'bold 17px Georgia, serif';
      const words = MERRY_TEXT.greeting.split(' '), half = Math.ceil(words.length / 2);
      c.fillText(words.slice(0, half).join(' '), w / 2, 58); c.fillText(words.slice(half).join(' '), w / 2, 80);
      c.fillStyle = '#c9a046'; c.fillRect(w / 2 - 34, 94, 26, 2); c.fillRect(w / 2 + 8, 94, 26, 2); c.fillRect(w / 2 - 3, 91, 6, 6);
      c.fillStyle = '#25543c'; c.font = '11px Georgia, serif';
      let line = '', y = 120;
      for (const word of MERRY_TEXT.intro.split(' ')) { const t = line ? `${line} ${word}` : word; if (c.measureText(t).width > w - 40) { c.fillText(line, w / 2, y); line = word; y += 16; } else line = t; }
      if (line) c.fillText(line, w / 2, y);
      c.fillStyle = 'rgba(160,120,60,0.35)'; for (let i = 0; i < 5; i++) c.fillRect(30, 220 + i * 16, w - 60, 2);
    });
    const face = kit.reg.material(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    const back = kit.reg.material(new THREE.MeshBasicMaterial({ color: 0xeee2c4, toneMapped: false }));
    const ph = LETTER.h / 3;
    const panel = (i: number): THREE.Group => {
      const g = new THREE.Group(); g.name = `letterPanel${i}`;
      const geo = new THREE.PlaneGeometry(LETTER.w, ph);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let j = 0; j < uv.count; j++) uv.setY(j, (2 - i + uv.getY(j)) / 3); // panel 0 = top third of the face
      const f = new THREE.Mesh(kit.reg.geometry(geo), face); f.name = 'letterFace';
      const bk = new THREE.Mesh(kit.plane(LETTER.w, ph), back); bk.rotation.y = Math.PI; bk.name = 'letterBack';
      g.add(f, bk);
      return g;
    };
    const top = panel(0), mid = panel(1), bottom = panel(2);
    this.root.add(mid);
    this.topHinge.position.set(0, ph / 2, 0.0022); this.topHinge.add(top); top.position.y = ph / 2;
    this.bottomHinge.position.set(0, -ph / 2, 0.0011); this.bottomHinge.add(bottom); bottom.position.y = -ph / 2;
    this.root.add(this.topHinge, this.bottomHinge);
    this.panels.push(top, mid, bottom);
    this.setFold(0);
  }
  /** 0 folded .. 1 fully open (the top panel opens over 0..0.6, the bottom over 0.35..1). */
  setFold(u: number): void {
    const a = THREE.MathUtils.smoothstep(u, 0, 0.6), b = THREE.MathUtils.smoothstep(u, 0.35, 1);
    this.topHinge.rotation.x = Math.PI * 0.985 * (1 - a);
    this.bottomHinge.rotation.x = -Math.PI * 0.985 * (1 - b);
  }
}

/** Curling golden trail and sparks following the envelope (one points draw call, a short history). */
export class Trail {
  readonly points: THREE.Points;
  private readonly hist: THREE.Vector3[] = [];
  private readonly mat: THREE.PointsMaterial;
  constructor(kit: Kit, private readonly n = 46) {
    const g = kit.reg.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.mat = kit.reg.material(new THREE.PointsMaterial({ color: 0xffd36a, size: 0.0016, sizeAttenuation: true, transparent: true, depthWrite: false, toneMapped: false }));
    this.points = new THREE.Points(g, this.mat);
    this.points.name = 'magicTrail'; this.points.frustumCulled = false; this.points.visible = false;
  }
  reset(): void { this.hist.length = 0; this.points.visible = false; }
  /** Add the envelope's position for this frame; `strength` fades the trail. Positions are deterministic
   *  from the sampled path (the caller samples the same path at fixed steps), so pausing does not alter it. */
  setFromPath(samples: THREE.Vector3[], strength: number, time: number): void {
    const p = this.points.geometry.attributes.position as THREE.BufferAttribute;
    this.points.visible = strength > 0.01 && samples.length > 0;
    this.mat.opacity = Math.min(1, strength);
    for (let i = 0; i < this.n; i++) {
      const s = samples[Math.min(samples.length - 1, Math.floor((i / this.n) * samples.length))] ?? new THREE.Vector3(0, -50, 0);
      const swirl = 0.012 * (i / this.n);
      p.setXYZ(i, s.x + Math.sin(i * 1.7 + time * 6) * swirl, s.y + Math.cos(i * 1.3 + time * 5) * swirl, s.z);
    }
    p.needsUpdate = true;
  }
}

/** Small, local confetti and colourful puff when the lid comes off (the original overview; kept small so
 *  the envelope stays readable). Deterministic from its start time. */
export class Confetti {
  readonly points: THREE.Points;
  private readonly seed: Float32Array;
  constructor(kit: Kit, private readonly n = 46) {
    const g = kit.reg.geometry(new THREE.BufferGeometry());
    const col = new Float32Array(n * 3);
    const palette = [[0.85, 0.12, 0.18], [0.95, 0.75, 0.3], [0.15, 0.55, 0.3], [0.98, 0.92, 0.8], [0.35, 0.6, 0.95]];
    this.seed = new Float32Array(n * 3);
    let s = 99;
    const r = (): number => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
    for (let i = 0; i < n; i++) { const c = palette[i % palette.length]; col.set(c, i * 3); this.seed[i * 3] = r(); this.seed[i * 3 + 1] = r(); this.seed[i * 3 + 2] = r(); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.points = new THREE.Points(g, kit.reg.material(new THREE.PointsMaterial({ size: 0.0008, sizeAttenuation: true, vertexColors: true, toneMapped: false })));
    this.points.name = 'confetti'; this.points.frustumCulled = false; this.points.visible = false;
  }
  /** `age` seconds since the pop (negative or > 1.6 s: hidden). Positions relative to the points' parent. */
  set(age: number): void {
    this.points.visible = age >= 0 && age < 1.6;
    if (!this.points.visible) return;
    const p = this.points.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.n; i++) {
      const a = this.seed[i * 3] * Math.PI * 2, up = 0.75 + this.seed[i * 3 + 1] * 0.6, out = 0.12 + this.seed[i * 3 + 2] * 0.22;
      const t = age;
      p.setXYZ(i, Math.cos(a) * out * t * (1 - t * 0.25), up * t - 0.9 * t * t + 0.02, Math.sin(a) * out * t * 0.6);
    }
    p.needsUpdate = true;
  }
}
