// Christmas main action: the envelope and the folded invitation, recreated in 3D from the owner's reference
// sheet: a cream envelope with a gold filigree border, a hinged flap with a cranberry liner, a red wax seal with a
// gold snowflake and a holly sprig, and a tri-fold letter whose panels unfold along real hinge lines.
// Thin but solid (paper thickness), pixel textures drawn in code.
import * as THREE from 'three';
import { pixelTex } from './gift';

export const ENV = { w: 0.14, h: 0.095, t: 0.003 } as const;
export const LETTER = { w: 0.122, panel: 0.056 } as const; // three panels: unfolded 0.122 x 0.168

const cream = '#f6ead0', cream2 = '#ecdcb8', gold = '#d6a446', gold2 = '#b98a33', cran = '#8e1b2c';

function envelopeFront(): THREE.DataTexture {
  return pixelTex(56, 38, (set) => {
    for (let y = 0; y < 38; y++) for (let x = 0; x < 56; x++) set(x, y, (x * 7 + y * 3) % 19 === 0 ? cream2 : cream);
    for (let x = 1; x < 55; x++) { set(x, 1, gold); set(x, 36, gold); }
    for (let y = 1; y < 37; y++) { set(1, y, gold); set(54, y, gold); }
    // corner filigree
    for (const [cx, cy, dx, dy] of [[3, 3, 1, 1], [52, 3, -1, 1], [3, 34, 1, -1], [52, 34, -1, -1]]) { for (let k = 0; k < 4; k++) set(cx + dx * k, cy, gold2); for (let k = 0; k < 4; k++) set(cx, cy + dy * k, gold2); set(cx + dx * 2, cy + dy * 2, gold); }
    // the folded seams meeting below the flap
    for (let k = 0; k < 18; k++) { set(2 + k, 36 - Math.round(k * 0.9), cream2); set(53 - k, 36 - Math.round(k * 0.9), cream2); }
  });
}
function flapTex(): THREE.DataTexture {
  return pixelTex(56, 28, (set) => {
    for (let y = 0; y < 28; y++) for (let x = 0; x < 56; x++) set(x, y, cream);
    for (let x = 0; x < 56; x++) set(x, 27, gold);
    for (let k = 0; k < 27; k++) { set(Math.round(k), 27 - k, gold); set(55 - Math.round(k), 27 - k, gold); }
    for (const x of [24, 28, 32]) set(x, 22, gold2);
  });
}
function linerTex(): THREE.DataTexture {
  return pixelTex(16, 16, (set) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, (x + 2 * y) % 9 === 0 ? '#a52438' : cran); });
}
function letterTex(): THREE.DataTexture {
  return pixelTex(48, 66, (set) => {
    for (let y = 0; y < 66; y++) for (let x = 0; x < 48; x++) set(x, y, (x * 5 + y * 7) % 23 === 0 ? '#f2e2bf' : '#fbf1da');
    for (let x = 2; x < 46; x++) { set(x, 2, gold); set(x, 63, gold); }
    for (let y = 2; y < 64; y++) { set(2, y, gold); set(45, y, gold); }
    // a small holly mark and faint lines of writing (not legible; the readable invitation is HTML)
    set(23, 8, '#2e7a3a'); set(24, 8, '#2e7a3a'); set(22, 9, '#2e7a3a'); set(25, 9, '#2e7a3a'); set(23, 10, cran); set(24, 10, '#c22a3a');
    for (const y of [16, 20, 26, 30, 34, 40, 44, 50, 54]) for (let x = 9; x < (y % 4 === 0 ? 39 : 34); x++) if ((x + y) % 5 !== 0) set(x, y, '#c9b28a');
  });
}

export class Envelope {
  readonly root = new THREE.Group();
  /** Hinge along the top edge (flap open: rotation.x towards -PI). */
  readonly flapPivot = new THREE.Group();
  readonly letter: Letter;
  readonly materials: THREE.MeshStandardMaterial[] = [];

  constructor() {
    const { w, h, t } = ENV;
    const front = new THREE.MeshStandardMaterial({ map: envelopeFront(), roughness: 0.9 });
    const plain = new THREE.MeshStandardMaterial({ color: cream2, roughness: 0.92 });
    const liner = new THREE.MeshStandardMaterial({ map: linerTex(), roughness: 0.85, side: THREE.DoubleSide });
    const flapM = new THREE.MeshStandardMaterial({ map: flapTex(), roughness: 0.9, side: THREE.DoubleSide });
    const wax = new THREE.MeshStandardMaterial({ color: '#a8182c', roughness: 0.45, metalness: 0.05 });
    const waxGold = new THREE.MeshStandardMaterial({ color: '#e9b84f', roughness: 0.4, metalness: 0.4 });
    const holly = new THREE.MeshStandardMaterial({ color: '#2f7a3c', roughness: 0.7 });
    const berry = new THREE.MeshStandardMaterial({ color: '#c8202e', roughness: 0.5 });
    this.materials.push(front, plain, liner, flapM, wax, waxGold, holly, berry);
    // body: the envelope lies in its local XY plane, front facing +Z; origin at its centre
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, t), [plain, plain, plain, plain, front, plain]);
    body.castShadow = true;
    // the flap: a triangle hinged at the top edge, on the back (-Z) side; cranberry liner inside
    const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, -h * 0.62); tri.closePath();
    const flapGeo = new THREE.ShapeGeometry(tri);
    const uvs = flapGeo.getAttribute('uv') as THREE.BufferAttribute, p = flapGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < uvs.count; i++) uvs.setXY(i, (p.getX(i) + w / 2) / w, 1 + p.getY(i) / (h * 0.62));
    const flap = new THREE.Mesh(flapGeo, flapM);
    flap.position.z = -0.0006; flap.rotation.y = Math.PI;
    const flapLiner = new THREE.Mesh(flapGeo, liner); flapLiner.position.z = 0.0004; flapLiner.rotation.y = Math.PI;
    this.flapPivot.position.set(0, h / 2, -t / 2);
    this.flapPivot.add(flap, flapLiner);
    // wax seal at the flap's tip: a disc with a raised gold snowflake and a holly sprig
    const seal = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.013, 0.003, 14), wax); disc.rotation.x = Math.PI / 2; seal.add(disc);
    for (let k = 0; k < 3; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.0018, 0.0012), waxGold); bar.rotation.z = (k * Math.PI) / 3; bar.position.z = -0.0018; seal.add(bar); }
    for (const dx of [-1, 1]) { const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.005, 0.0015), holly); leaf.position.set(dx * 0.009, -0.011, -0.001); leaf.rotation.z = dx * 0.5; seal.add(leaf); }
    for (const [bx, by] of [[0, -0.011], [0.004, -0.014]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0025, 6, 4), berry); b.position.set(bx, by, -0.002); seal.add(b); }
    seal.position.set(0, -h * 0.58, -0.002); seal.rotation.y = Math.PI;
    this.flapPivot.add(seal);
    this.letter = new Letter();
    this.letter.root.position.set(0, -0.006, 0);
    this.root.add(body, this.flapPivot, this.letter.root);
  }

  /** 0 closed .. 1 fully open (the flap folds back over the top edge). */
  setFlap(k: number): void {
    this.flapPivot.rotation.x = -k * Math.PI * 0.94;
  }
}

/** The folded invitation: three panels on hinges (0 folded in thirds .. 1 flat). */
export class Letter {
  readonly root = new THREE.Group();
  private readonly mid: THREE.Mesh;
  private readonly topPivot = new THREE.Group();
  private readonly botPivot = new THREE.Group();
  readonly material: THREE.MeshStandardMaterial;

  constructor() {
    const { w, panel } = LETTER, t = 0.0008;
    const tex = letterTex();
    this.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, side: THREE.DoubleSide });
    const panelGeo = (row: number): THREE.BufferGeometry => {
      const g = new THREE.BoxGeometry(w, panel, t);
      const uv = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setY(i, (row + uv.getY(i)) / 3);
      return g;
    };
    this.mid = new THREE.Mesh(panelGeo(1), this.material);
    const top = new THREE.Mesh(panelGeo(2), this.material); top.position.y = panel / 2;
    const bot = new THREE.Mesh(panelGeo(0), this.material); bot.position.y = -panel / 2;
    this.topPivot.position.y = panel / 2; this.topPivot.add(top);
    this.botPivot.position.y = -panel / 2; this.botPivot.add(bot);
    this.root.add(this.mid, this.topPivot, this.botPivot);
    for (const m of [this.mid, top, bot]) m.castShadow = true;
    this.setUnfold(0);
  }

  /** 0 = folded in thirds (top folds back, bottom folds over it) .. 1 = flat. */
  setUnfold(k: number): void {
    const e = Math.min(1, Math.max(0, k));
    this.topPivot.rotation.x = -(1 - e) * Math.PI * 0.985;
    this.botPivot.rotation.x = (1 - Math.min(1, e * 1.4)) * Math.PI * 0.97;
    this.topPivot.position.z = -(1 - e) * 0.0009;
    this.botPivot.position.z = (1 - e) * 0.0009;
  }
}
