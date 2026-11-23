// Christmas main action: the envelope and the folded invitation (Step 6 refinement). A real paper pocket: front
// and back panels of cream paper with a narrow inner gap that holds the folded letter, closed at the sides and
// bottom by the folded seams and open at the top, where a separate lined flap is hinged. The front carries a gold
// filigree border; the back shows the folded side and bottom flaps; the inside is lined in cranberry with tiny gold
// stars. The wax seal is modelled: an irregular pool of red wax with a raised rim, an embossed gold star and a holly
// sprig of two leaves and three berries. Pixel textures drawn in code (the room's Crisp Pixel look).
import * as THREE from 'three';
import { pixelTex } from './gift';
import { Letter } from './letter';

/** Outer size (m): width, height, and the paper panel thickness and inner gap (the folded letter is ~2.9 mm). */
export const ENV = { w: 0.178, h: 0.118, panel: 0.0009, gap: 0.0042 } as const;
/** Overall thickness. */
export const ENV_T = ENV.gap + 2 * ENV.panel;

const cream = '#f6ead0', cream2 = '#ead9b3', crease = '#d9c49a', hi = '#fff6e2', gold = '#d6a446', gold2 = '#b98a33', cran = '#8e1b2c', cran2 = '#a52438';

function frontTex(): THREE.DataTexture {
  return pixelTex(72, 48, (set) => {
    for (let y = 0; y < 48; y++) for (let x = 0; x < 72; x++) set(x, y, (x * 7 + y * 3) % 23 === 0 ? cream2 : cream);
    // double gold border with corner filigree and a small centred star
    for (let x = 2; x < 70; x++) { set(x, 2, gold); set(x, 45, gold); set(x, 4, gold2); set(x, 43, gold2); }
    for (let y = 2; y < 46; y++) { set(2, y, gold); set(69, y, gold); set(4, y, gold2); set(67, y, gold2); }
    for (const [cx, cy, dx, dy] of [[6, 6, 1, 1], [65, 6, -1, 1], [6, 41, 1, -1], [65, 41, -1, -1]]) {
      for (let k = 0; k < 5; k++) { set(cx + dx * k, cy, gold); set(cx, cy + dy * k, gold); }
      set(cx + dx * 2, cy + dy * 2, gold2); set(cx + dx * 3, cy + dy * 1, gold2); set(cx + dx * 1, cy + dy * 3, gold2);
    }
    for (const [x, y] of [[36, 21], [35, 22], [36, 22], [37, 22], [34, 23], [35, 23], [36, 23], [37, 23], [38, 23], [35, 24], [36, 24], [37, 24], [36, 25], [33, 23], [39, 23], [36, 20], [36, 26]]) set(x, y, gold);
  });
}
function backTex(): THREE.DataTexture {
  // the back of the pocket: side flaps folded in from left and right, the bottom flap folded up over them
  return pixelTex(72, 48, (set) => {
    for (let y = 0; y < 48; y++) for (let x = 0; x < 72; x++) set(x, y, (x * 5 + y * 7) % 29 === 0 ? cream2 : cream);
    const cx = 36, cy = 26;
    for (let k = 0; k <= 36; k++) {
      const yl = Math.round((k / 36) * cy);
      set(k, yl, crease); set(k, yl + 1, hi); set(71 - k, yl, crease); set(71 - k, yl + 1, hi); // side flap edges from the top corners
    }
    for (let k = 0; k <= 36; k++) { const yb = 47 - Math.round((k / 36) * (47 - cy + 3)); set(k, yb, crease); set(71 - k, yb, crease); set(k, yb + 1, cream2); set(71 - k, yb + 1, cream2); } // bottom flap
    for (let x = 0; x < 72; x++) { set(x, 0, gold2); set(x, 47, gold2); }
    for (let y = 0; y < 48; y++) { set(0, y, gold2); set(71, y, gold2); }
    for (let x = cx - 1; x <= cx + 1; x++) set(x, cy - 1, crease);
  });
}
function flapTex(): THREE.DataTexture {
  return pixelTex(72, 36, (set) => {
    for (let y = 0; y < 36; y++) for (let x = 0; x < 72; x++) set(x, y, (x * 3 + y * 11) % 31 === 0 ? cream2 : cream);
    // gold edging along the flap's two sloping edges, a fine inner line, a highlight along the fold
    for (let k = 0; k < 36; k++) { const x = Math.round(k), y = 35 - k; set(x, y, gold); set(71 - x, y, gold); set(x + 3, y, gold2); set(68 - x, y, gold2); }
    for (let x = 0; x < 72; x++) set(x, 35, hi);
  });
}
function linerTex(): THREE.DataTexture {
  return pixelTex(24, 24, (set) => {
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) set(x, y, (x + 2 * y) % 11 === 0 ? cran2 : cran);
    for (const [x, y] of [[5, 5], [17, 11], [8, 18]]) { set(x, y, gold); set(x - 1, y, gold2); set(x + 1, y, gold2); set(x, y - 1, gold2); set(x, y + 1, gold2); }
  }, [3, 2]);
}

/** A 6-pointed star outline (radius r). */
function starShape(r: number, inner = 0.45): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6 + Math.PI / 2, rr = i % 2 ? r * inner : r; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
  s.closePath();
  return s;
}
/** A holly leaf outline: pointed ends and three spines a side (length l along +x). */
function leafShape(l: number, w: number): THREE.Shape {
  const s = new THREE.Shape(); s.moveTo(0, 0);
  const n = 3;
  for (let i = 1; i <= n; i++) { const x = (i / (n + 1)) * l; s.lineTo(x - l * 0.08, w * 0.35); s.lineTo(x, w * 0.5 + (i === 2 ? w * 0.08 : 0)); }
  s.lineTo(l, 0);
  for (let i = n; i >= 1; i--) { const x = (i / (n + 1)) * l; s.lineTo(x, -w * 0.5 - (i === 2 ? w * 0.08 : 0)); s.lineTo(x - l * 0.08, -w * 0.35); }
  s.closePath();
  return s;
}

/** The wax seal (its face towards +Z, centred): pool, rim, embossed star, holly sprig. */
function waxSeal(mats: THREE.Material[]): THREE.Group {
  const [wax, waxDark, waxGold, holly, berry] = mats;
  const g = new THREE.Group();
  // an irregular pool of wax: a short cylinder whose edge is pushed in and out (deterministic)
  const pool = new THREE.CylinderGeometry(0.0128, 0.0142, 0.0022, 22, 1);
  const p = pool.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-5) continue; const a = Math.atan2(z, x), k = 1 + 0.06 * Math.sin(a * 5 + 0.7) + 0.035 * Math.sin(a * 9 + 2.1); p.setX(i, x * k); p.setZ(i, z * k); }
  pool.computeVertexNormals();
  const disc = new THREE.Mesh(pool, wax); disc.rotation.x = Math.PI / 2; g.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0098, 0.0011, 6, 24), waxDark); rim.position.z = 0.0011; g.add(rim);
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.0062), { depth: 0.0006, bevelEnabled: false }), waxGold); star.position.z = 0.0011; g.add(star);
  for (const dx of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(leafShape(0.011, 0.0052), { depth: 0.0005, bevelEnabled: false }), holly);
    leaf.position.set(dx * 0.0015, -0.0118, 0.0012); leaf.rotation.z = dx > 0 ? -0.35 : Math.PI + 0.35; g.add(leaf);
  }
  for (const [bx, by] of [[-0.0022, -0.0112], [0.0022, -0.0112], [0, -0.0084]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 8, 6), berry); b.position.set(bx, by, 0.0019); g.add(b); }
  return g;
}

export class Envelope {
  readonly root = new THREE.Group();
  /** Hinge along the top edge of the back panel (flap open: rotation.x towards -PI). */
  readonly flapPivot = new THREE.Group();
  readonly letter: Letter;
  readonly materials: THREE.MeshStandardMaterial[] = [];

  constructor() {
    const { w, h, panel: tp, gap } = ENV;
    // paper glows faintly (like the letter) so it reads as cream from any side of the firelight
    const glow = (m: THREE.MeshStandardMaterial, k = 0.3): THREE.MeshStandardMaterial => { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = m.map ? k : k * 0.8; if (!m.map) m.emissive.set(cream2); return m; };
    const front = glow(new THREE.MeshStandardMaterial({ map: frontTex(), roughness: 0.9 }));
    const back = glow(new THREE.MeshStandardMaterial({ map: backTex(), roughness: 0.9 }));
    const edge = glow(new THREE.MeshStandardMaterial({ color: cream2, roughness: 0.92 }));
    const inner = glow(new THREE.MeshStandardMaterial({ color: cream2, roughness: 0.95 }), 0.2);
    const liner = glow(new THREE.MeshStandardMaterial({ map: linerTex(), roughness: 0.85, side: THREE.DoubleSide }), 0.16);
    const flapM = glow(new THREE.MeshStandardMaterial({ map: flapTex(), roughness: 0.9 }));
    const wax = new THREE.MeshStandardMaterial({ color: '#a8182c', roughness: 0.42, metalness: 0.05 });
    const waxDark = new THREE.MeshStandardMaterial({ color: '#7e0f20', roughness: 0.5 });
    const waxGold = new THREE.MeshStandardMaterial({ color: '#e9b84f', roughness: 0.35, metalness: 0.45 });
    const holly = new THREE.MeshStandardMaterial({ color: '#2f7a3c', roughness: 0.7 });
    const berry = new THREE.MeshStandardMaterial({ color: '#c8202e', roughness: 0.45 });
    this.materials.push(front, back, edge, inner, liner, flapM, wax, waxDark, waxGold, holly, berry);
    // the pocket: front panel (+Z), back panel (-Z), the gap between them closed at the sides and bottom
    const zf = gap / 2 + tp / 2;
    // BoxGeometry face order: +x, -x, +y, -y, +z, -z
    const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(w, h, tp), [edge, edge, edge, edge, front, inner]); frontPanel.position.z = zf;
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(w, h, tp), [edge, edge, edge, edge, liner, back]); backPanel.position.z = -zf;
    const seam = 0.006;
    const left = new THREE.Mesh(new THREE.BoxGeometry(seam, h, gap), edge); left.position.x = -w / 2 + seam / 2;
    const right = left.clone(); right.position.x = w / 2 - seam / 2;
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(w - 2 * seam, seam, gap), edge); bottom.position.y = -h / 2 + seam / 2;
    for (const m of [frontPanel, backPanel]) m.castShadow = true;
    // the flap: a triangle with a softened tip, hinged at the back panel's top edge; cream outside, liner inside
    const fh = h * 0.6, tri = new THREE.Shape();
    tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0.008, -fh + 0.006); tri.quadraticCurveTo(0, -fh - 0.001, -0.008, -fh + 0.006); tri.closePath();
    const flapGeo = new THREE.ShapeGeometry(tri, 6);
    const uvs = flapGeo.getAttribute('uv') as THREE.BufferAttribute, p = flapGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < uvs.count; i++) uvs.setXY(i, (p.getX(i) + w / 2) / w, 1 + p.getY(i) / fh);
    const flapOut = new THREE.Mesh(flapGeo, flapM); flapOut.rotation.y = Math.PI; flapOut.position.z = -0.0004;
    const flapIn = new THREE.Mesh(flapGeo, liner); flapIn.position.z = 0.0001;
    this.flapPivot.position.set(0, h / 2, -gap / 2 - tp);
    this.flapPivot.add(flapOut, flapIn);
    const seal = waxSeal([wax, waxDark, waxGold, holly, berry]);
    seal.position.set(0, -fh + 0.014, -0.0012); seal.rotation.y = Math.PI;
    this.flapPivot.add(seal);
    this.letter = new Letter();
    // the folded letter sits in the pocket's gap, a little below the opening
    this.letter.root.position.set(0, -0.006, 0);
    this.root.add(frontPanel, backPanel, left, right, bottom, this.flapPivot, this.letter.root);
  }

  /** 0 closed .. 1 fully open (the flap folds back over the top edge). */
  setFlap(k: number): void {
    this.flapPivot.rotation.x = -k * Math.PI * 0.94;
  }
}
