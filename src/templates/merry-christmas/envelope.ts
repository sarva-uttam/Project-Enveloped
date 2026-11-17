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
import { MERRY_TEXT, type HandoverLayout } from './letter';

export const ENV = { w: 0.185, h: 0.125, t: 0.007 } as const;
/** The letter unfolded (three panels of h/3); folded it measures w x h/3 and fits inside the envelope. Tall (2.4
 *  x its width) like the long reading paper, so at the handover it reaches past the bottom of the screen just as
 *  the scrolling paper does. The face includes the paper's gold border (the HTML paper's box-shadow frame). */
export const LETTER = { w: 0.15, h: 0.36 } as const;
/** The reading paper's frame outside its edge (CSS px; page.css .mcPaper box-shadow: 2 gold + 4 cream + 1 gold). */
export const PAPER_FRAME = 7;
/** Shared design colours (gift, envelope, letter, reading paper): cranberry, gold, ivory, holly green. */
export const DESIGN = { cream: '#fbf3e0', ivory: '#f3e6c8', ivoryShade: '#e2d1ac', gold: '#d4a84a', goldLight: '#f1cf7a', goldDark: '#9c7424', cran: '#9a1c2c', cranDark: '#6e1220', holly: '#2c6a44', hollyDark: '#1d4a30', berry: '#c0182a' } as const;

/** Envelope: origin at its centre, face (seal side, flap) toward +z, flap hinged on the top edge. */
export class Envelope {
  readonly root = new THREE.Group();
  readonly flapHinge = new THREE.Group();
  readonly glow: THREE.Mesh;
  private readonly glowMat: THREE.MeshBasicMaterial;

  constructor(kit: Kit) {
    this.root.name = 'envelope';
    // Pixel-art paper (refinement direction, 17 November 2026: larger, a clear silhouette, coordinated colours,
    // restrained gold edging and corners, a convincing seal and flap, visible paper thickness). Drawn on a small
    // canvas and magnified with nearest filtering, so every edge stays a crisp pixel step.
    const D = DESIGN, PX = 4; // texture pixels per art pixel
    const crisp = (t: THREE.Texture): THREE.Texture => { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
    const corner = (c: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number): void => {
      // a small gold flourish: an L bracket with a dot, mirrored per corner
      c.fillStyle = D.gold;
      c.fillRect(x, y, sx * 7 * PX, sy * PX); c.fillRect(x, y, sx * PX, sy * 7 * PX);
      c.fillStyle = D.goldLight; c.fillRect(x + sx * 2 * PX, y + sy * 2 * PX, sx * 2 * PX, sy * 2 * PX);
    };
    const paperTex = crisp(canvasTexture(kit, 46 * PX, 31 * PX, (c, w, h) => {
      c.fillStyle = D.ivory; c.fillRect(0, 0, w, h);
      // the back's folded seams, stepped
      c.fillStyle = D.ivoryShade;
      for (let i = 0; i < 23; i++) { const x0 = (i * w) / 46, y0 = h - PX - (i * (h * 0.52)) / 23; c.fillRect(Math.round(x0 / PX) * PX, Math.round(y0 / PX) * PX, PX, PX); c.fillRect(Math.round((w - PX - x0) / PX) * PX, Math.round(y0 / PX) * PX, PX, PX); }
      // gold edging: one art pixel inset by one, and the four corner flourishes
      c.fillStyle = D.gold; c.fillRect(PX, PX, w - 2 * PX, PX); c.fillRect(PX, h - 2 * PX, w - 2 * PX, PX); c.fillRect(PX, PX, PX, h - 2 * PX); c.fillRect(w - 2 * PX, PX, PX, h - 2 * PX);
      corner(c, 3 * PX, 3 * PX, 1, 1); corner(c, w - 4 * PX, 3 * PX, -1, 1); corner(c, 3 * PX, h - 4 * PX, 1, -1); corner(c, w - 4 * PX, h - 4 * PX, -1, -1);
    }));
    const paper = fixedMat(kit, paperTex, { rough: 0.72, emissive: 0xa89a7c, emissiveMap: paperTex });
    // paper thickness: the edges a step darker than the face, with a hairline of gold gilt
    const edge = fixedMat(kit, null, { color: 0xd9c296, rough: 0.6, metal: 0.15, emissive: 0x5e5038 });
    const back = fixedMat(kit, null, { color: 0xeadcc0, rough: 0.75, emissive: 0x6e604a });
    const body = new THREE.Mesh(kit.box(ENV.w, ENV.h, ENV.t, 0.0012), [edge, edge, edge, edge, paper, back]);
    body.name = 'envelopeBody'; body.castShadow = true;
    this.root.add(body);
    // flap: a triangle hinged on the top edge; outside ivory with a gold edge along both slanted sides, inside a
    // cranberry lining with tiny gold stars (the gift's paper)
    const flapTex = crisp(canvasTexture(kit, 46 * PX, 31 * PX, (c, w, h) => {
      c.fillStyle = D.ivory; c.fillRect(0, 0, w, h);
      const tipY = h * 0.62;
      for (let i = 0; i <= 46; i++) {
        const x = i * PX, y = Math.round(((x <= w / 2 ? x : w - x) / (w / 2)) * tipY / PX) * PX;
        c.fillStyle = D.gold; c.fillRect(x, y - 2 * PX, PX, PX); // gilt edge one pixel in from the cut
        c.fillStyle = D.ivoryShade; c.fillRect(x, y - PX, PX, PX); // the cut edge's shade
      }
      c.fillStyle = D.gold; c.fillRect(0, 0, w, PX);
    }));
    const liningTex = crisp(canvasTexture(kit, 16 * PX, 16 * PX, (c, w, h) => {
      c.fillStyle = D.cran; c.fillRect(0, 0, w, h);
      c.fillStyle = D.goldLight;
      for (let y = 2; y < 16; y += 5) for (let x = (y % 2) ? 1 : 3; x < 16; x += 5) { c.fillRect(x * PX, y * PX, PX, PX); c.fillRect((x - 1) * PX, y * PX + PX / 2, 3 * PX, PX / 2); }
    }));
    liningTex.wrapS = liningTex.wrapT = THREE.RepeatWrapping; liningTex.repeat.set(3, 2);
    const tri = new THREE.Shape(); tri.moveTo(-ENV.w / 2, 0); tri.lineTo(ENV.w / 2, 0); tri.lineTo(0, -ENV.h * 0.62); tri.lineTo(-ENV.w / 2, 0);
    const triGeo = kit.reg.geometry(new THREE.ShapeGeometry(tri));
    const p = triGeo.attributes.position as THREE.BufferAttribute, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / ENV.w + 0.5; uv[i * 2 + 1] = 1 + p.getY(i) / ENV.h; }
    triGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const outside = new THREE.Mesh(triGeo, fixedMat(kit, flapTex, { rough: 0.72, emissive: 0xa89a7c, emissiveMap: flapTex }));
    outside.position.z = 0.0012; outside.name = 'flapOutside';
    const inside = new THREE.Mesh(triGeo, fixedMat(kit, liningTex, { rough: 0.8, side: THREE.BackSide, emissive: 0x5a3a3a, emissiveMap: liningTex }));
    inside.name = 'flapLining';
    this.flapHinge.position.set(0, ENV.h / 2, ENV.t / 2 + 0.0008);
    this.flapHinge.add(outside, inside);
    this.root.add(this.flapHinge);
    // cranberry wax seal at the flap's point: an irregular stepped rim, a gold-leaf snowflake and a holly sprig
    // pressed into it (moves with the flap)
    const sealTex = crisp(canvasTexture(kit, 15 * PX, 15 * PX, (c, w) => {
      const C = 7.5;
      for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
        const dx = x + 0.5 - C, dy = y + 0.5 - C, r = Math.hypot(dx, dy), wob = 6.6 + 0.6 * Math.sin(Math.atan2(dy, dx) * 5);
        if (r > wob) continue;
        c.fillStyle = r > wob - 1.2 ? D.cranDark : r > 4.6 ? '#86182a' : D.cran;
        c.fillRect(x * PX, y * PX, PX, PX);
      }
      c.fillStyle = D.goldLight; // snowflake: three crossing strokes, pixel steps
      for (let i = -3; i <= 3; i++) { c.fillRect((7 + i) * PX, 7 * PX, PX, PX); c.fillRect(7 * PX, (7 + i) * PX, PX, PX); if (Math.abs(i) <= 2) { c.fillRect((7 + i) * PX, (7 + i) * PX, PX, PX); c.fillRect((7 + i) * PX, (7 - i) * PX, PX, PX); } }
      c.fillStyle = D.holly; c.fillRect(10 * PX, 2 * PX, 2 * PX, PX); c.fillRect(11 * PX, 3 * PX, 2 * PX, PX);
      c.fillStyle = D.berry; c.fillRect(10 * PX, 3 * PX, PX, PX);
      void w;
    }));
    const sealMat = fixedMat(kit, sealTex, { rough: 0.32, metal: 0.1, emissive: 0x3a0a10, emissiveMap: sealTex });
    sealMat.transparent = false; sealMat.alphaTest = 0.5;
    const sealRim = fixedMat(kit, null, { color: 0x7a1424, rough: 0.35 });
    const seal = new THREE.Mesh(kit.reg.geometry(new THREE.CylinderGeometry(0.0185, 0.0195, 0.005, 16)), [sealRim, sealMat, sealRim]);
    seal.rotation.x = Math.PI / 2; seal.position.set(0, -ENV.h * 0.6, 0.0038); seal.name = 'waxSeal';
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
  private readonly faceTex: THREE.CanvasTexture;
  /** The layout the face was last drawn from (null: the built-in default). */
  layout: HandoverLayout | null = null;
  constructor(kit: Kit) {
    this.root.name = 'foldedLetter';
    const W = 300, H = Math.round(300 * (LETTER.h / LETTER.w));
    const tex = canvasTexture(kit, W, H, (c, w, h) => FoldedLetter.drawFace(c, w, h, null));
    this.faceTex = tex;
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
  /** Redraw the printed face from the reading letter's measured layout (letter.ts measureHandover), so the 3D
   *  letter and the HTML paper coincide at the handover: same frame, corners, text and positions. */
  setLayout(l: HandoverLayout | null): void {
    this.layout = l;
    const cv = this.faceTex.image as HTMLCanvasElement;
    FoldedLetter.drawFace(cv.getContext('2d')!, cv.width, cv.height, l);
    this.faceTex.needsUpdate = true;
  }

  /** The face: the reading paper's design (page.css .mcPaper), in texture pixels. With a layout, text lines,
   *  rules and sprigs are placed where the browser lays them out (paper px + the frame, scaled to the width). */
  static drawFace(c: CanvasRenderingContext2D, w: number, h: number, l: HandoverLayout | null): void {
    const D = DESIGN, F = PAPER_FRAME;
    const paperW = l ? l.width : 338, s = w / (paperW + 2 * F);
    c.clearRect(0, 0, w, h);
    c.fillStyle = D.cream; c.fillRect(0, 0, w, h);
    // the frame outside the paper's edge: gold 1, cream 4, gold 2 (CSS px)
    c.fillStyle = D.gold; c.fillRect(0, 0, w, s); c.fillRect(0, 0, s, h); c.fillRect(w - s, 0, s, h);
    c.fillRect(5 * s, 5 * s, w - 10 * s, 2 * s); c.fillRect(5 * s, 5 * s, 2 * s, h); c.fillRect(w - 7 * s, 5 * s, 2 * s, h);
    // paper grain (the CSS repeating gradient: 2px lines every 4px)
    c.fillStyle = 'rgba(160,120,60,0.035)'; for (let y = F * s; y < h; y += 4 * s) c.fillRect(F * s, y, w - 2 * F * s, 2 * s);
    const P = (x: number, y: number): [number, number] => [(x + F) * s, (y + F) * s];
    // holly corners (top: left, and right 40 px in, as .mcCorner)
    // holly corners as page.css .mcCorner draws them (34 px: two crossing leaves at +-35 deg, two berries)
    const holly = (x: number, y: number, flip: number): void => {
      c.save(); c.translate(...P(x + (flip < 0 ? 34 : 0), y)); c.scale(flip * s, s);
      c.fillStyle = D.holly;
      for (const a of [35, -35]) { c.save(); c.translate(17, 17); c.rotate((-a * Math.PI) / 180); c.fillRect(-24, -3, 48, 6.1); c.restore(); }
      c.fillStyle = D.berry; c.beginPath(); c.arc(20.4, 13.6, 3.2, 0, 7); c.arc(15, 19, 3.2, 0, 7); c.fill();
      c.restore();
    };
    holly(6, 6, 1); holly(paperW - 74, 6, -1); // .mcCorner.tl at 6 px; .tr 40 px in from the right, mirrored
    const pw = paperW;
    if (!l) {
      c.fillStyle = D.cran; c.textAlign = 'center'; c.textBaseline = 'top'; c.font = `bold ${28 * s}px Georgia, serif`;
      const words = MERRY_TEXT.greeting.split(' '), half = Math.ceil(words.length / 2);
      c.fillText(words.slice(0, half).join(' '), ...P(pw / 2, 52)); c.fillText(words.slice(half).join(' '), ...P(pw / 2, 84));
      c.fillStyle = D.holly; c.font = `${17 * s}px Georgia, serif`;
      let line = '', y = 150;
      for (const word of MERRY_TEXT.intro.split(' ')) { const t = line ? `${line} ${word}` : word; if (c.measureText(t).width > (pw - 60) * s) { c.fillText(line, ...P(pw / 2, y)); line = word; y += 26; } else line = t; }
      if (line) c.fillText(line, ...P(pw / 2, y));
      return;
    }
    for (const r of l.rules) {
      c.fillStyle = D.gold; c.fillRect(...P(r.x, r.y), r.w * s, 2 * s);
      c.fillStyle = D.cream; c.fillRect(...P(r.x + r.w / 2 - 14, r.y - 6), 28 * s, 14 * s);
    }
    for (const sp of l.sprigs) {
      const [x, y] = P(sp.x, sp.y);
      c.fillStyle = D.holly; c.fillRect(x - 25 * s, y - 3 * s, 18 * s, 6 * s); c.fillRect(x + 7 * s, y - 3 * s, 18 * s, 6 * s);
      c.fillStyle = D.berry; c.beginPath(); c.arc(x, y, 3 * s, 0, 7); c.fill();
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const t of l.texts) {
      const m = /(\d+(?:\.\d+)?)px/.exec(t.font), px = m ? parseFloat(m[1]) : 16;
      c.font = t.font.replace(/(\d+(?:\.\d+)?)px/, `${px * s}px`);
      (c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${t.spacing * s}px`;
      c.fillStyle = t.color;
      c.fillText(t.text, ...P(t.x, t.y + t.lineH / 2));
    }
  }

  /** 0 folded .. 1 fully open (the top panel opens over 0..0.6, the bottom over 0.35..1). */
  setFold(u: number): void {
    const a = THREE.MathUtils.smoothstep(u, 0, 0.6), b = THREE.MathUtils.smoothstep(u, 0.35, 1);
    this.topHinge.rotation.x = Math.PI * 0.985 * (1 - a);
    this.bottomHinge.rotation.x = -Math.PI * 0.985 * (1 - b);
    // stacking offsets are only needed while folded; flat, the three panels lie in one plane (no seam lines)
    this.topHinge.position.z = 0.0022 * (1 - a); this.bottomHinge.position.z = 0.0011 * (1 - b);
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
