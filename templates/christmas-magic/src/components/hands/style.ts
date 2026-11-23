// Hands component: Crisp Pixel styling (the only module that knows about colours and textures).
//
// Skin: one restrained palette per tone (skin, palm, crease, nail, nail rim). The mesh carries per-vertex
// fields (nail, crease, palmar side); this shader picks a palette colour per PIXEL by thresholding them, so
// nail and crease edges stay crisp at any mesh density, and the project's Crisp Pixel ramp (stepped
// lighting, coloured shade, 1-pixel outlines; src/render/crisp.ts) is applied on top.
// Sleeve: plain and neutral by default (any colour via plainSleeve), with a slightly darker cuff band. Small
// nearest-filtered patterns (gingham, plaid, knit) remain available for event styling passed in by a template.
import * as THREE from 'three';
import { adaptMaterial, type CrispMaterialUniforms } from '../../render/crisp';
import type { SleeveLength } from './mesh';

export interface SkinPalette { skin: string; palm: string; crease: string; nail: string; rim: string }

/** Skin tone presets (restrained 5-colour palettes). */
export const SKIN_TONES: Record<'light' | 'medium' | 'tan' | 'brown' | 'deep', SkinPalette> = {
  light: { skin: '#e2ad88', palm: '#eec0a0', crease: '#c08868', nail: '#f2d4c6', rim: '#c48c74' },
  medium: { skin: '#c98c5e', palm: '#dba47a', crease: '#8f5a3c', nail: '#e6bba5', rim: '#a8705a' },
  tan: { skin: '#ad7046', palm: '#c48a60', crease: '#774728', nail: '#d8a68c', rim: '#915e3e' },
  brown: { skin: '#87522f', palm: '#a46c4c', crease: '#55301a', nail: '#c08e74', rim: '#6c3f25' },
  deep: { skin: '#5c3921', palm: '#7b5035', crease: '#371f10', nail: '#a37660', rim: '#482b17' },
};

export type SleevePattern = 'gingham' | 'plaid' | 'plain' | 'knit';

export interface HandStyle {
  skin: SkinPalette;
  sleeve: { length: SleeveLength; pattern: SleevePattern; base: string; a: string; b: string };
}

/** Universal default: a plain, neutral sleeve (slate grey with a faint weave). Event styling (for example the
 *  Christmas template's cranberry-and-cream gingham) is passed in by the template, not kept here. */
export const STYLE_DEFAULT: HandStyle = {
  skin: SKIN_TONES.light,
  sleeve: { length: 'long', pattern: 'plain', base: '#6b7280', a: '#5b6170', b: '#4b505c' },
};

/** A plain sleeve of any colour (the weave and cuff shades follow from it). */
export function plainSleeve(colour: string, length: HandStyle['sleeve']['length'] = 'long'): HandStyle['sleeve'] {
  const c = new THREE.Color(colour);
  return { length, pattern: 'plain', base: `#${c.getHexString()}`, a: `#${c.clone().multiplyScalar(0.86).getHexString()}`, b: `#${c.clone().multiplyScalar(0.72).getHexString()}` };
}

/** Pixel-art sleeve pattern (16 x 16 texels, nearest filtered, repeating). */
export function sleeveTexture(pattern: SleevePattern, base: string, a: string, b: string): THREE.Texture {
  const N = 16;
  const data = new Uint8Array(N * N * 4);
  const rgb = (h: string): [number, number, number] => { const c = new THREE.Color(h); return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)]; };
  const C = { base: rgb(base), a: rgb(a), b: rgb(b) };
  const dark = (c: [number, number, number], k: number): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let c = C.base;
    if (pattern === 'gingham') {
      const sx = (x >> 2) % 2 === 0, sy = (y >> 2) % 2 === 0;
      c = sx && sy ? C.b : sx || sy ? C.a : C.base;
    } else if (pattern === 'plaid') {
      const bx = x < 8, by = y < 8;
      c = bx && by ? C.b : bx || by ? C.a : C.base;
      if (x === 11 || y === 11) c = dark(C.base, 1.18);
    } else if (pattern === 'plain') {
      c = (x + 2 * y) % 5 === 0 ? dark(C.base, 0.9) : C.base;
    } else {
      c = x % 4 === 0 ? dark(C.base, 0.78) : x % 4 === 2 ? dark(C.base, 1.06) : C.base;
    }
    data.set([Math.min(255, c[0]), Math.min(255, c[1]), Math.min(255, c[2]), 255], (y * N + x) * 4);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

export interface SkinUniforms {
  uSkin: THREE.IUniform<THREE.Color>; uPalm: THREE.IUniform<THREE.Color>; uCrease: THREE.IUniform<THREE.Color>;
  uNail: THREE.IUniform<THREE.Color>; uRim: THREE.IUniform<THREE.Color>; uSleeveEnd: THREE.IUniform<number>;
}

/** Skin material: palette colours chosen per pixel from the mesh's mark fields; skin under the sleeve is
 *  discarded (so it can never poke through the cloth). */
export function skinMaterial(p: SkinPalette, sleeveEnd: number, crisp: CrispMaterialUniforms | null): { material: THREE.MeshStandardMaterial; uniforms: SkinUniforms } {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0 });
  m.name = 'handSkin';
  const u: SkinUniforms = {
    uSkin: { value: new THREE.Color(p.skin) }, uPalm: { value: new THREE.Color(p.palm) }, uCrease: { value: new THREE.Color(p.crease) },
    uNail: { value: new THREE.Color(p.nail) }, uRim: { value: new THREE.Color(p.rim) }, uSleeveEnd: { value: sleeveEnd },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'attribute vec4 aMark;\nattribute float aBindY;\nvarying vec4 vMark;\nvarying float vBindY;\nvoid main() {\n  vMark = aMark;\n  vBindY = aBindY;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform vec3 uSkin;\nuniform vec3 uPalm;\nuniform vec3 uCrease;\nuniform vec3 uNail;\nuniform vec3 uRim;\nuniform float uSleeveEnd;\nvarying vec4 vMark;\nvarying float vBindY;\nvoid main() {\n  if (vBindY < uSleeveEnd - 0.012) discard;')
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec3 pal = uSkin;
  if (vMark.z > 0.0) pal = uPalm;
  if (vMark.y > 0.0) pal = uCrease;
  if (vMark.x > 0.0) pal = uNail; else if (vMark.x > -0.2) pal = uRim;
  vec4 diffuseColor = vec4( pal, opacity );`);
  };
  m.customProgramCacheKey = () => 'handSkin';
  if (crisp) adaptMaterial(m, crisp, { band: 1, hueKeep: 0.42, outline: 1, detail: 1 });
  return { material: m, uniforms: u };
}

/** Sleeve material (double sided: the opening shows the inside). The cuff band is a little darker. */
export function sleeveMaterial(s: HandStyle['sleeve'], crisp: CrispMaterialUniforms | null): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ map: sleeveTexture(s.pattern, s.base, s.a, s.b), roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
  m.name = 'handSleeve';
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aBand;\nvarying float vBand;\nvoid main() {\n  vBand = aBand;');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'varying float vBand;\nvoid main() {')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= mix(1.0, 0.86, step(0.5, vBand));\n  if (!gl_FrontFacing) diffuseColor.rgb *= 0.55;');
  };
  m.customProgramCacheKey = () => 'handSleeve';
  if (crisp) adaptMaterial(m, crisp, { band: 1, hueKeep: 0.35, outline: 1, detail: 1 });
  return m;
}
