// Christmas main action: the special gift. A substantial deep-cranberry box with fine gold ornament (an inset gold
// line and corner flourishes on every face, a small gold star on the front), a separate lid with gold piping on
// its skirt, real wall thickness, and a lined interior that darkens with depth (quilted velvet floor, lighter rim)
// so the cream envelope reads clearly inside. It glows warmly but faintly while it waits; the interior can glow
// softly during the reveal. The ribbon and envelope are separate objects (ribbon.ts, envelope.ts). Pixel textures
// are drawn in code (nearest filtered). It is deliberately unlike the striped red and green presents under the tree.
import * as THREE from 'three';

export interface GiftSize { w: number; h: number; d: number; lidH: number; wall: number; overhang: number; /** Height of the padded insert the envelope lies on. */ insert: number }
/** Substantial in both hands, still believable to lift and open on the lap. */
export const GIFT_SIZE: GiftSize = { w: 0.22, h: 0.16, d: 0.18, lidH: 0.042, wall: 0.007, overhang: 0.004, insert: 0.07 };

/** Pixel texture from a draw callback (nearest filtered, sRGB). */
export function pixelTex(w: number, h: number, draw: (set: (x: number, y: number, c: string) => void) => void, repeat: [number, number] = [1, 1]): THREE.DataTexture {
  const data = new Uint8Array(w * h * 4), col = new THREE.Color();
  draw((x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; col.set(c); data.set([col.r * 255, col.g * 255, col.b * 255, 255], ((h - 1 - y) * w + x) * 4); });
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat); t.needsUpdate = true;
  return t;
}

const CRAN = '#6a0f1d', CRAN_D = '#580b18', CRAN_L = '#7a1626', GOLD = '#e0b04e', GOLD_D = '#b5852f', GOLD_L = '#ffe39a';

/** Deep cranberry face with a faint damask lattice, an inset fine gold line, corner flourishes and (optionally)
 *  a small four-point star at the centre. Mapped 0..1 over each box face. */
function faceTex(w: number, h: number, star: boolean, seed = 0): THREE.DataTexture {
  return pixelTex(w, h, (set) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const lattice = (x + y + seed) % 6 === 0 || (x - y + 600 + seed) % 6 === 0;
      set(x, y, lattice ? CRAN_L : (x * 7 + y * 3) % 17 === 0 ? CRAN_D : CRAN);
    }
    const i = 2;
    for (let x = i; x < w - i; x++) { set(x, i, GOLD); set(x, h - 1 - i, GOLD); }
    for (let y = i; y < h - i; y++) { set(i, y, GOLD); set(w - 1 - i, y, GOLD); }
    // corner flourishes: a small gold curl inside each corner
    for (const [cx, cy, dx, dy] of [[i + 2, i + 2, 1, 1], [w - 3 - i, i + 2, -1, 1], [i + 2, h - 3 - i, 1, -1], [w - 3 - i, h - 3 - i, -1, -1]]) {
      set(cx, cy, GOLD_L); set(cx + dx, cy, GOLD_D); set(cx, cy + dy, GOLD_D); set(cx + 2 * dx, cy + dy, GOLD_D); set(cx + dx, cy + 2 * dy, GOLD_D);
    }
    if (star) {
      const cx = Math.floor(w / 2), cy = Math.floor(h / 2);
      set(cx, cy, GOLD_L);
      for (let k = 1; k <= 3; k++) { const c = k === 1 ? GOLD : GOLD_D; set(cx + k, cy, c); set(cx - k, cy, c); set(cx, cy + k, c); set(cx, cy - k, c); }
      set(cx + 1, cy + 1, GOLD_D); set(cx - 1, cy - 1, GOLD_D); set(cx + 1, cy - 1, GOLD_D); set(cx - 1, cy + 1, GOLD_D);
    }
  });
}

/** Lid skirt: cranberry with gold piping along its top and bottom edges. */
function skirtTex(): THREE.DataTexture {
  return pixelTex(32, 8, (set) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 32; x++) set(x, y, (x * 5 + y) % 13 === 0 ? CRAN_D : CRAN);
    for (let x = 0; x < 32; x++) { set(x, 0, GOLD_L); set(x, 1, GOLD_D); set(x, 7, GOLD); set(x, 6, GOLD_D); }
    for (let x = 3; x < 32; x += 6) set(x, 4, GOLD_D);
  });
}

/** Inner walls: velvet lining, lighter near the rim and darker towards the floor (reads as depth). */
function liningTex(): THREE.DataTexture {
  return pixelTex(16, 16, (set) => {
    const rows = ['#3a0610', '#3f0712', '#450914', '#4b0a16', '#520c19', '#5a0f1c', '#62121f', '#6c1724'];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const base = rows[Math.min(7, Math.floor((15 - y) / 2))];
      set(x, y, (x + y * 3) % 9 === 0 ? '#2e040c' : base);
    }
    for (let x = 0; x < 16; x++) { set(x, 0, GOLD_D); set(x, 1, '#8a2232'); }
  });
}

/** Inner floor: quilted cranberry satin, slightly lighter in the middle where the envelope lies. */
function floorTex(): THREE.DataTexture {
  return pixelTex(24, 20, (set) => {
    for (let y = 0; y < 20; y++) for (let x = 0; x < 24; x++) {
      const dx = (x - 11.5) / 12, dy = (y - 9.5) / 10, r = Math.hypot(dx, dy);
      const quilt = (x + y) % 6 === 0 || (x - y + 60) % 6 === 0;
      set(x, y, quilt ? '#3e0712' : r < 0.45 ? '#7a1828' : r < 0.75 ? '#661322' : '#520d1b');
    }
  });
}

export class Gift {
  readonly root = new THREE.Group();
  /** The box base (open top); its origin is the base centre on its support (floor, then the lap). */
  readonly base = new THREE.Group();
  /** The separate lid; its origin is the bottom of its skirt, at the centre. */
  readonly lid = new THREE.Group();
  readonly glow: THREE.Mesh;
  private readonly glowMat: THREE.ShaderMaterial;
  readonly materials: THREE.MeshStandardMaterial[] = [];
  private readonly outer: THREE.MeshStandardMaterial[];
  private readonly innerFloor: THREE.MeshStandardMaterial;

  constructor(readonly s: GiftSize = GIFT_SIZE) {
    const mk = (map: THREE.Texture): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.08, emissive: new THREE.Color('#4a0814'), emissiveIntensity: 0.2 });
    const front = mk(faceTex(46, 32, true)), side = mk(faceTex(38, 32, false, 2)), plain = mk(faceTex(40, 34, false, 4));
    const lidTop = mk(faceTex(46, 38, false, 1)), skirt = mk(skirtTex());
    const lining = new THREE.MeshStandardMaterial({ map: liningTex(), roughness: 0.96, side: THREE.DoubleSide });
    this.innerFloor = new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.85, emissive: new THREE.Color('#ff9a4a'), emissiveIntensity: 0.06 });
    const rim = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.45, metalness: 0.4 });
    this.outer = [front, side, plain, lidTop, skirt];
    this.materials.push(front, side, plain, lidTop, skirt, lining, this.innerFloor, rim);
    const { w, h, d, wall, lidH, overhang } = s;
    const add = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number): THREE.Mesh => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
    // base: floor slab plus four walls (ornamented outside, gold top edge) with lined inner faces
    const wallH = h - lidH * 0.6; // the lid's skirt covers the top of the walls when closed
    add(this.base, new THREE.BoxGeometry(w, wall, d), plain, 0, wall / 2, 0);
    // a padded insert raised inside the box (quilted satin top), so the envelope lies where it can be seen from the lap
    add(this.base, new THREE.BoxGeometry(w - 2 * wall - 0.002, s.insert - wall, d - 2 * wall - 0.002), [lining, lining, this.innerFloor, lining, lining, lining], 0, wall + (s.insert - wall) / 2, 0);
    // BoxGeometry face order: +x, -x, +y, -y, +z, -z
    for (const sx of [-1, 1]) {
      add(this.base, new THREE.BoxGeometry(wall, wallH, d), [side, side, rim, plain, plain, plain], sx * (w / 2 - wall / 2), wallH / 2, 0);
      add(this.base, new THREE.PlaneGeometry(d - 2 * wall, wallH - wall).rotateY(-sx * Math.PI / 2), lining, sx * (w / 2 - wall - 0.0004), wall + (wallH - wall) / 2, 0);
    }
    for (const sz of [-1, 1]) {
      add(this.base, new THREE.BoxGeometry(w - 2 * wall, wallH, wall), [plain, plain, rim, plain, sz > 0 ? front : plain, plain], 0, wallH / 2, sz * (d / 2 - wall / 2));
      add(this.base, new THREE.PlaneGeometry(w - 2 * wall, wallH - wall).rotateY(sz > 0 ? Math.PI : 0), lining, 0, wall + (wallH - wall) / 2, sz * (d / 2 - wall - 0.0004));
    }
    // lid: ornamented top slab and four piped skirt walls slightly larger than the box; lined inside
    const lw = w + 2 * (wall * 0.5 + overhang), ld = d + 2 * (wall * 0.5 + overhang);
    add(this.lid, new THREE.BoxGeometry(lw, wall, ld), [skirt, skirt, lidTop, lining, skirt, skirt], 0, lidH - wall / 2, 0);
    for (const sx of [-1, 1]) add(this.lid, new THREE.BoxGeometry(wall, lidH, ld), skirt, sx * (lw / 2 - wall / 2), lidH / 2, 0);
    for (const sz of [-1, 1]) add(this.lid, new THREE.BoxGeometry(lw - 2 * wall, lidH, wall), skirt, 0, lidH / 2, sz * (ld / 2 - wall / 2));
    add(this.lid, new THREE.PlaneGeometry(lw - 2 * wall, ld - 2 * wall).rotateX(Math.PI / 2), lining, 0, lidH - wall - 0.0006, 0);
    this.base.add(this.lid);
    this.root.add(this.base);
    this.placeLid();
    // a faint warm halo close round the box while it waits (small and soft, so it never reads as the trigger ring)
    this.glowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uA: { value: 0.4 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uA; varying vec2 vP; void main(){ float r = length(vP); float v = (1.0 - smoothstep(0.45, 1.0, r)) * uA; v = floor(v * 4.0 + 0.5) / 4.0; if (v <= 0.0) discard; gl_FragColor = vec4(vec3(1.0, 0.72, 0.38) * v, 1.0); }',
    });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.glowMat);
    this.glow.rotation.x = -Math.PI / 2; this.glow.position.y = 0.0015; this.glow.scale.set(0.19, 0.19, 1); this.glow.renderOrder = 2;
  }

  /** Lid seated on the box (local to the base). */
  placeLid(): void { this.lid.position.set(0, this.s.h - this.s.lidH, 0); this.lid.quaternion.identity(); }

  /** Waiting glow strength (0 = off); the box's own warm emission follows it. */
  setGlow(k: number, t: number): void {
    this.glow.visible = k > 0.01;
    (this.glowMat.uniforms.uA as THREE.IUniform<number>).value = k * (0.32 + 0.08 * Math.sin(t * 1.6));
    for (const m of this.outer) m.emissiveIntensity = 0.1 + 0.22 * k * (0.85 + 0.15 * Math.sin(t * 1.6));
  }

  /** Soft warm light inside the open box (0 = none), used while the envelope stirs. */
  setInnerGlow(k: number): void { this.innerFloor.emissiveIntensity = 0.06 + 0.3 * k; }
}
