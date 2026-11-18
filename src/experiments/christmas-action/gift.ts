// Christmas main action: the distinctive gift (recreated in 3D from the owner's reference sheet "Elegant
// Christmas envelope and gift box frame"): a cranberry box scattered with gold four-point stars, a separate lid
// with a skirt, real wall thickness and a visible interior, and a soft floor glow while it waits. The ribbon and
// envelope are separate objects (ribbon.ts, envelope.ts). Pixel textures are drawn in code (nearest filtered).
import * as THREE from 'three';

export interface GiftSize { w: number; h: number; d: number; lidH: number; wall: number; overhang: number }
export const GIFT_SIZE: GiftSize = { w: 0.2, h: 0.14, d: 0.17, lidH: 0.036, wall: 0.006, overhang: 0.004 };

/** Pixel texture from a draw callback (nearest filtered, sRGB). */
export function pixelTex(w: number, h: number, draw: (set: (x: number, y: number, c: string) => void) => void, repeat: [number, number] = [1, 1]): THREE.DataTexture {
  const data = new Uint8Array(w * h * 4), col = new THREE.Color();
  draw((x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; col.set(c); data.set([col.r * 255, col.g * 255, col.b * 255, 255], ((h - 1 - y) * w + x) * 4); });
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat); t.needsUpdate = true;
  return t;
}

/** Cranberry paper with gold four-point stars (the reference's box pattern). */
function starPaper(seed: number): THREE.DataTexture {
  return pixelTex(32, 32, (set) => {
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) set(x, y, (x * 3 + y * 5 + seed) % 23 === 0 ? '#7c1424' : '#8e1b2c');
    const stars: [number, number, number][] = [[5, 6, 2], [20, 4, 1], [26, 15, 2], [11, 19, 1], [4, 27, 1], [18, 26, 2], [29, 28, 1]];
    for (const [cx, cy, r] of stars) {
      set(cx, cy, '#ffe7a2');
      for (let k = 1; k <= r + 1; k++) { const c = k === 1 ? '#f2c45a' : '#d9a23e'; set(cx + k, cy, c); set(cx - k, cy, c); set(cx, cy + k, c); set(cx, cy - k, c); }
    }
  });
}
/** Inside of the box: deep cranberry card with a faint fold pattern (the cream envelope stands out on it). */
function interiorTex(): THREE.DataTexture {
  return pixelTex(16, 16, (set) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) set(x, y, (x + y) % 7 === 0 ? '#4a0c16' : (x * 2 + y) % 11 === 0 ? '#6e1422' : '#5c101c'); });
}

export class Gift {
  readonly root = new THREE.Group();
  /** The box base (open top); its origin is the base centre on the floor. */
  readonly base = new THREE.Group();
  /** The separate lid; its origin is the bottom of its skirt, at the centre. */
  readonly lid = new THREE.Group();
  readonly glow: THREE.Mesh;
  private readonly glowMat: THREE.ShaderMaterial;
  readonly materials: THREE.MeshStandardMaterial[] = [];

  constructor(readonly s: GiftSize = GIFT_SIZE) {
    const outer = new THREE.MeshStandardMaterial({ map: starPaper(0), roughness: 0.72, emissive: new THREE.Color('#5a0c18'), emissiveIntensity: 0.25 });
    const inner = new THREE.MeshStandardMaterial({ map: interiorTex(), roughness: 0.95, side: THREE.DoubleSide });
    const rim = new THREE.MeshStandardMaterial({ color: '#d9a23e', roughness: 0.5, metalness: 0.35 });
    const lidMat = new THREE.MeshStandardMaterial({ map: starPaper(7), roughness: 0.7, emissive: new THREE.Color('#5a0c18'), emissiveIntensity: 0.25 });
    this.materials.push(outer, inner, rim, lidMat);
    const { w, h, d, wall, lidH, overhang } = s;
    const add = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number): THREE.Mesh => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; };
    // base: floor slab plus four walls (outer pattern, gold top edge) and their inner faces
    const wallH = h - lidH * 0.6; // the lid's skirt covers the top of the walls when closed
    const edged = [outer, outer, rim, outer, outer, outer];
    add(this.base, new THREE.BoxGeometry(w, wall, d), outer, 0, wall / 2, 0);
    add(this.base, new THREE.PlaneGeometry(w - 2 * wall, d - 2 * wall).rotateX(-Math.PI / 2), inner, 0, wall + 0.0005, 0);
    for (const sx of [-1, 1]) {
      add(this.base, new THREE.BoxGeometry(wall, wallH, d), edged, sx * (w / 2 - wall / 2), wallH / 2, 0);
      add(this.base, new THREE.PlaneGeometry(d - 2 * wall, wallH - wall).rotateY(-sx * Math.PI / 2), inner, sx * (w / 2 - wall - 0.0004), wall + (wallH - wall) / 2, 0);
    }
    for (const sz of [-1, 1]) {
      add(this.base, new THREE.BoxGeometry(w - 2 * wall, wallH, wall), edged, 0, wallH / 2, sz * (d / 2 - wall / 2));
      add(this.base, new THREE.PlaneGeometry(w - 2 * wall, wallH - wall).rotateY(sz > 0 ? Math.PI : 0), inner, 0, wall + (wallH - wall) / 2, sz * (d / 2 - wall - 0.0004));
    }
    // lid: top slab and four skirt walls slightly larger than the box; its inside is visible from below
    const lw = w + 2 * (wall * 0.5 + overhang), ld = d + 2 * (wall * 0.5 + overhang);
    add(this.lid, new THREE.BoxGeometry(lw, wall, ld), lidMat, 0, lidH - wall / 2, 0);
    for (const sx of [-1, 1]) add(this.lid, new THREE.BoxGeometry(wall, lidH, ld), lidMat, sx * (lw / 2 - wall / 2), lidH / 2, 0);
    for (const sz of [-1, 1]) add(this.lid, new THREE.BoxGeometry(lw - 2 * wall, lidH, wall), lidMat, 0, lidH / 2, sz * (ld / 2 - wall / 2));
    add(this.lid, new THREE.PlaneGeometry(lw - 2 * wall, ld - 2 * wall).rotateX(Math.PI / 2), inner, 0, lidH - wall - 0.0006, 0);
    this.base.add(this.lid);
    this.root.add(this.base);
    this.placeLid();
    // the soft waiting glow: a warm banded disc on the floor under the gift (additive, cheap)
    this.glowMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uA: { value: 0.6 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform float uA; varying vec2 vP; void main(){ float r = length(vP); float v = (1.0 - smoothstep(0.35, 1.0, r)) * uA; v = floor(v * 5.0 + 0.5) / 5.0; if (v <= 0.0) discard; gl_FragColor = vec4(vec3(1.0, 0.78, 0.42) * v, 1.0); }',
    });
    this.glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.glowMat);
    this.glow.rotation.x = -Math.PI / 2; this.glow.position.y = 0.0015; this.glow.scale.set(0.26, 0.26, 1); this.glow.renderOrder = 2;
  }

  /** Lid seated on the box (local to the base). */
  placeLid(): void { this.lid.position.set(0, this.s.h - this.s.lidH, 0); this.lid.quaternion.identity(); }

  /** Waiting glow strength (0 = off); the box's own warm emission follows it. */
  setGlow(k: number, t: number): void {
    this.glow.visible = k > 0.01;
    (this.glowMat.uniforms.uA as THREE.IUniform<number>).value = k * (0.5 + 0.12 * Math.sin(t * 1.6));
    for (const m of [this.materials[0], this.materials[3]]) m.emissiveIntensity = 0.08 + 0.3 * k;
  }
}
