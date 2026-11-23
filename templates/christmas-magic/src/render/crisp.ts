// Crisp Pixel treatment: render pipeline and material adaptation (Christmas styling comparison, REVIEW
// PROPOSAL). Not the Stage 1 Pixel treatment (src/treatments/pixel.ts, kept unchanged as a comparison
// option): that one drew a simplified room at ~270 px wide with 4 flat toon bands, 32 px nearest-filtered
// textures, flat-sided geometry and no shadows. This one keeps the full Christmas room, its lighting and
// shadows, and changes only how the image is made:
//
//   1. scene  -> HDR target at a controlled internal resolution (an exact integer division of the
//                device buffer), with a depth texture. No antialiasing.
//   2. post   -> same internal resolution: neutral tone mapping, a saturation lift, 1-pixel coloured
//                outlines where a near object stands in front of a farther one (opaque, non-instanced
//                materials only, so foliage and small ornaments do not sparkle with outlines), then a fixed
//                15-bit colour reduction (32 levels per channel, no dithering: nothing changes between
//                frames unless the scene does).
//   3. upscale -> the canvas, nearest neighbour, integer factor (CSS image-rendering: pixelated as well,
//                so the browser never smooths it either).
//   4. ink    -> the invitation's lettering drawn at full device resolution on the card's own geometry,
//                hidden wherever the low-resolution depth shows something in front of the card (fingers).
//
// Materials (adaptMaterial): lighting is quantised into bands of a fixed fraction of a stop (a stepped
// colour ramp with the darkest bands leaning towards a cool plum shade, so shadows are coloured and
// readable), each surface keeps part of its own hue under the warm lights, and procedural grain / weave /
// needle textures are flattened towards their average (coherent patches instead of noise).
import * as THREE from 'three';

/** Reusable pixel styling controls (one object; the review route can change them live). */
export interface CrispSettings {
  /** Internal width the integer scale is chosen for (art pixels across the portrait). */
  targetWidth: number;
  /** Smallest enlargement: a pixel treatment always shows its pixels (desktop frames at DPR 1 get x2). */
  minScale: number;
  /** Colour reduction: levels per channel after tone mapping (32 = 15-bit colour). 0 = off. */
  levels: number;
  /** Saturation multiplier applied after tone mapping (sRGB). */
  saturation: number;
  /** Tone-mapping exposure (the post pass applies the neutral tone mapping itself). */
  exposure: number;
  /** Outline darkness 0..1 and the depth jump that makes an edge (fraction of the distance). */
  outline: number;
  outlineJump: number;
  /** Lighting band width in stops (0 = smooth lighting). */
  bandStops: number;
  /** Shade tint reached by the darkest bands (linear RGB multiplier). */
  shade: [number, number, number];
  /** How much each surface keeps its own hue at its banded brightness (0 = pure light colour). */
  hueKeep: number;
  /** Band strength on large walls, panels, ceiling and floor (point-light falloff otherwise draws rings). */
  largeBand: number;
  /** Foliage keeps more of its green under warm light. */
  foliageHueKeep: number;
  /** Texture detail kept from procedural grain/weave/needle maps (1 = unchanged, 0 = flat average). */
  detail: number;
}

export const CRISP_DEFAULTS: CrispSettings = {
  targetWidth: 270, minScale: 2, levels: 32, saturation: 1.22, exposure: 1.08,
  outline: 0.85, outlineJump: 0.035, bandStops: 0.55, shade: [0.72, 0.68, 1.05], hueKeep: 0.3, largeBand: 0.35, foliageHueKeep: 0.55, detail: 0.35,
};

/** Internal widths compared in the review (exact integer divisions of the 1080 px wide S24 Ultra buffer:
 *  x5, x4, x3). */
export const CRISP_RESOLUTIONS = [216, 270, 360] as const;

/** Object layer of the full-resolution ink pass (never rendered by the main camera). */
export const INK_LAYER = 5;

export interface CrispView { scale: number; w: number; h: number; offsetX: number; offsetY: number }

/** Internal resolution for a device buffer: the integer enlargement closest to the target width (at least
 *  minScale), the internal size that covers the buffer at that scale, and the centring offset. */
export function crispView(deviceW: number, deviceH: number, targetWidth: number, minScale = 2): CrispView {
  const scale = Math.max(minScale, Math.round(deviceW / targetWidth));
  const w = Math.ceil(deviceW / scale), h = Math.ceil(deviceH / scale);
  return { scale, w, h, offsetX: Math.floor((w * scale - deviceW) / 2), offsetY: Math.floor((h * scale - deviceH) / 2) };
}

const LIN_DEPTH = /* glsl */ `
uniform sampler2D tDepth;
uniform float near;
uniform float far;
float viewDist(ivec2 p) { float d = texelFetch(tDepth, p, 0).x; return near * far / (far - d * (far - near)); }`;

const QUAD_VERT = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const POST_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform float exposure;
uniform float saturation;
uniform float levels;
uniform float outline;
uniform float outlineJump;
${LIN_DEPTH}
const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
vec3 neutral(vec3 color) {
  const float S = 0.8 - 0.04; const float D = 0.15;
  float x = min(color.r, min(color.g, color.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  color -= off;
  float peak = max(color.r, max(color.g, color.b));
  if (peak < S) return color;
  float d = 1.0 - S; float np = 1.0 - d * d / (peak + d - S);
  color *= np / peak;
  float g = 1.0 - 1.0 / (D * (peak - np) + 1.0);
  return mix(color, vec3(np), g);
}
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 mx = textureSize(tColor, 0) - 1;
  vec4 s = texelFetch(tColor, p, 0);
  vec3 c = toSRGB(clamp(neutral(max(s.rgb, 0.0) * exposure), 0.0, 1.0));
  c = clamp(mix(vec3(dot(c, LUM)), c, saturation), 0.0, 1.0);
  if (outline > 0.0 && s.a > 0.5) {
    float d = viewDist(p), edge = 0.0;
    for (int i = 0; i < 4; i++) {
      ivec2 o = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1);
      float dn = viewDist(clamp(p + o, ivec2(0), mx));
      float slope = max(d - viewDist(clamp(p - o, ivec2(0), mx)), 0.0);
      // a jump to something farther, beyond what the surface's own slope would give: a silhouette
      if (dn - d > outlineJump * d + slope * 2.0) edge = 1.0;
    }
    c = mix(c, c * c * 0.82, edge * outline);
  }
  if (levels > 0.0) c = floor(c * (levels - 1.0) + 0.5) / (levels - 1.0);
  gl_FragColor = vec4(c, 1.0);
}`;

const UP_FRAG = /* glsl */ `
uniform sampler2D tPost;
uniform float scale;
uniform vec2 offset;
void main() { gl_FragColor = texelFetch(tPost, ivec2(floor((gl_FragCoord.xy + offset) / scale)), 0); }`;

const INK_VERT = /* glsl */ `
varying vec2 vUv;
varying float vDist;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const INK_FRAG = /* glsl */ `
uniform sampler2D map;
uniform float scale;
uniform vec2 offset;
uniform float shade;
varying vec2 vUv;
varying float vDist;
${LIN_DEPTH}
void main() {
  vec4 ink = texture2D(map, vUv);
  if (ink.a < 0.02) discard;
  float d = viewDist(ivec2(floor((gl_FragCoord.xy + offset) / scale)));
  // something nearer than the card covers this pixel in the low-resolution image (a finger, the box wall)
  if (d < vDist - (0.004 + 0.01 * vDist)) discard;
  gl_FragColor = vec4(ink.rgb * shade, ink.a);
}`;

/** The pixel passes for one renderer. */
export class CrispPass {
  readonly scene: THREE.WebGLRenderTarget;
  readonly post: THREE.WebGLRenderTarget;
  private readonly postMat: THREE.ShaderMaterial;
  private readonly upMat: THREE.ShaderMaterial;
  private readonly quad: THREE.Mesh;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** Uniforms shared with every ink layer (depth texture, mapping, camera range). */
  readonly inkUniforms: Record<string, THREE.IUniform>;
  view: CrispView = { scale: 1, w: 1, h: 1, offsetX: 0, offsetY: 0 };

  constructor(readonly settings: CrispSettings) {
    this.scene = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true });
    this.scene.depthTexture = new THREE.DepthTexture(1, 1);
    this.scene.depthTexture.type = THREE.UnsignedIntType;
    this.post = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false });
    const s = settings;
    this.postMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT, fragmentShader: POST_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: {
        tColor: { value: this.scene.texture }, tDepth: { value: this.scene.depthTexture }, near: { value: 0.02 }, far: { value: 40 },
        exposure: { value: s.exposure }, saturation: { value: s.saturation }, levels: { value: s.levels }, outline: { value: s.outline }, outlineJump: { value: s.outlineJump },
      },
    });
    this.upMat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT, fragmentShader: UP_FRAG, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tPost: { value: this.post.texture }, scale: { value: 1 }, offset: { value: new THREE.Vector2() } },
    });
    this.inkUniforms = { tDepth: this.postMat.uniforms.tDepth, near: this.postMat.uniforms.near, far: this.postMat.uniforms.far, scale: this.upMat.uniforms.scale, offset: this.upMat.uniforms.offset };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  /** Re-read the live settings into the post pass (review route tuning). */
  sync(): void {
    const u = this.postMat.uniforms, s = this.settings;
    u.exposure.value = s.exposure; u.saturation.value = s.saturation; u.levels.value = s.levels; u.outline.value = s.outline; u.outlineJump.value = s.outlineJump;
  }

  resize(deviceW: number, deviceH: number): CrispView {
    const v = crispView(deviceW, deviceH, this.settings.targetWidth, this.settings.minScale);
    this.view = v;
    this.scene.setSize(v.w, v.h);
    this.post.setSize(v.w, v.h);
    this.upMat.uniforms.scale.value = v.scale;
    (this.upMat.uniforms.offset.value as THREE.Vector2).set(v.offsetX, v.offsetY);
    return v;
  }

  render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.postMat.uniforms.near.value = camera.near;
    this.postMat.uniforms.far.value = camera.far;
    renderer.setRenderTarget(this.scene);
    renderer.render(scene, camera);
    this.quad.material = this.postMat;
    renderer.setRenderTarget(this.post);
    renderer.render(this.quadScene, this.quadCam);
    this.quad.material = this.upMat;
    renderer.setRenderTarget(null);
    renderer.render(this.quadScene, this.quadCam);
    // full-resolution ink: only INK_LAYER objects, no clear, no lights, no shadow-map updates
    const layers = camera.layers.mask, autoClear = renderer.autoClear, shadowAuto = renderer.shadowMap.autoUpdate, bg = scene.background;
    camera.layers.set(INK_LAYER);
    renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; scene.background = null;
    renderer.render(scene, camera);
    camera.layers.mask = layers; renderer.autoClear = autoClear; renderer.shadowMap.autoUpdate = shadowAuto; scene.background = bg;
  }

  /** Bytes held by the pass's render targets (memory estimate). */
  bytes(): number { const { w, h } = this.view; return w * h * (8 + 4 + 4); }

  dispose(): void {
    this.scene.depthTexture?.dispose();
    this.scene.dispose(); this.post.dispose();
    this.postMat.dispose(); this.upMat.dispose(); this.quad.geometry.dispose();
  }
}

/** Full-resolution lettering for a card mesh: same geometry, drawn by the ink pass. */
export function inkLayer(card: THREE.Mesh, map: THREE.Texture, pass: CrispPass): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    vertexShader: INK_VERT, fragmentShader: INK_FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { ...pass.inkUniforms, map: { value: map }, shade: { value: 1 } },
  });
  const m = new THREE.Mesh(card.geometry, mat);
  m.name = 'cardInk';
  m.position.z = 0.0004; // in front of the card face (plane normal)
  m.layers.set(INK_LAYER);
  m.frustumCulled = false;
  card.add(m);
  return m;
}

// ------------------------------------------------------------------ material adaptation

/** Live material controls shared by every adapted material. */
export interface CrispMaterialUniforms { pxStep: THREE.IUniform<number>; pxShade: THREE.IUniform<THREE.Color> }
export function crispMaterialUniforms(s: CrispSettings): CrispMaterialUniforms {
  return { pxStep: { value: s.bandStops }, pxShade: { value: new THREE.Color(...s.shade) } };
}

export interface AdaptOptions {
  /** How strongly the lighting is banded (1 = full steps; large walls use less, so a point light's falloff
   *  does not draw concentric rings across them). */
  band: number;
  /** Keep this much of the surface's own hue (foliage keeps more). */
  hueKeep: number;
  /** 1 = outlined where it stands in front of something; 0 = never (foliage). */
  outline: number;
  /** Texture detail kept (procedural grey patterns only; cards and drawn masks keep theirs). */
  detail: number;
}

const RAMP = /* glsl */ `
{
  // stepped lighting: the light reaching this surface (outgoing / albedo luminance) is quantised into bands
  // of pxStep stops; the darkest bands lean towards the shade tint; part of the surface's own hue is kept.
  // (Derivatives are taken before any branch: they are undefined inside non-uniform control flow.)
  const vec3 LUMW = vec3(0.2126, 0.7152, 0.0722);
  float la = max(dot(diffuseColor.rgb, LUMW), 0.015);
  float lo = max(dot(outgoingLight, LUMW), 1e-6);
  float e = lo / la;
  float le = log2(e) / max(pxStep, 1e-3);
  // band where the light changes quickly across the surface (curved ornaments, hands, shadow edges);
  // soften where it changes slowly over a large flat area (a point light's falloff on a wall or a door
  // would otherwise draw wide concentric rings)
  float pxBand = pxBandMax * mix(0.3, 1.0, smoothstep(0.02, 0.1, fwidth(le))) * step(1e-3, pxStep);
  float eq = exp2((floor(le) + 0.5) * max(pxStep, 1e-3));
  float eb = mix(e, eq, pxBand);
  vec3 c = mix(outgoingLight * (eb / e), diffuseColor.rgb * eb, pxHueKeep);
  c *= mix(vec3(1.0), pxShade, 1.0 - smoothstep(0.06, 0.55, eb));
  outgoingLight = c;
}
`;

/** Adapt one lit material to the pixel treatment (in place, before its first compile). */
export function adaptMaterial(m: THREE.MeshStandardMaterial, u: CrispMaterialUniforms, o: AdaptOptions): void {
  if (m.userData.crisp) return;
  const own = { pxBandMax: { value: o.band }, pxHueKeep: { value: o.hueKeep }, pxOutline: { value: o.outline }, pxDetail: { value: o.detail } };
  m.userData.crisp = own;
  const prev = m.onBeforeCompile;
  const prevKey = m.customProgramCacheKey.call(m);
  m.onBeforeCompile = function (sh, r) {
    prev.call(this, sh, r);
    Object.assign(sh.uniforms, u, own);
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform float pxStep;\nuniform vec3 pxShade;\nuniform float pxBandMax;\nuniform float pxHueKeep;\nuniform float pxOutline;\nuniform float pxDetail;\nvoid main() {')
      // flatten procedural grain towards its average (the top mip level); a no-op where the material
      // replaced the map chunk itself (multi-colour masks)
      .replace('#include <map_fragment>', '#ifdef USE_MAP\n  vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n  sampledDiffuseColor = mix( texture2D( map, vMapUv, 16.0 ), sampledDiffuseColor, pxDetail );\n  diffuseColor *= sampledDiffuseColor;\n#endif')
      .replace('#include <opaque_fragment>', `${RAMP}\n#include <opaque_fragment>\n#ifdef OPAQUE\n#ifdef USE_INSTANCING\n  gl_FragColor.a = 0.0;\n#else\n  gl_FragColor.a = pxOutline;\n#endif\n#endif`);
  };
  m.customProgramCacheKey = () => `${prevKey}|crisp`;
  m.needsUpdate = true;
}

/** Emissive light sources (bulbs) keep their own look. */
export function isEmitter(m: THREE.MeshStandardMaterial): boolean {
  return m.emissiveIntensity > 1 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.01;
}

/** Adapt every lit material under a root. `classify` returns the options for a material (or null to skip). */
export function adaptTree(root: THREE.Object3D, u: CrispMaterialUniforms, classify: (m: THREE.MeshStandardMaterial) => AdaptOptions | null): number {
  const seen = new Set<THREE.Material>();
  let n = 0;
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (seen.has(mat)) continue;
      seen.add(mat);
      const std = mat as THREE.MeshStandardMaterial;
      if (!std.isMeshStandardMaterial || isEmitter(std)) continue;
      const opt = classify(std);
      if (!opt) continue;
      adaptMaterial(std, u, opt);
      n++;
    }
  });
  return n;
}
