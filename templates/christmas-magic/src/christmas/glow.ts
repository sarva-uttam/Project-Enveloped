// Light-source glow for the Christmas kit. Two approaches, compared on the review route (&glow=):
//
//   halo  (default) one point-sprite batch for every bulb and flame: a pale-gold centre and a restrained
//         amber falloff, depth-tested (foliage in front hides it). One draw call, no extra render targets,
//         nothing else in the image is blurred, so ornament edges and text stay crisp.
//         Reference pass (laptop recording showed large white patches): sprites are SCREEN-blended
//         (1 - (1 - a)(1 - b)) instead of added, so dense garlands and bright surfaces can no longer sum to
//         white; a sprite's size is capped at a fraction of the frame height and it fades out when the
//         camera comes within ~0.5 m (passing a garland no longer fills the frame with glow); the centre
//         is dimmer and the falloff narrower.
//   bloom UnrealBloomPass on a half-float render target (threshold on the bright emissive centres): a
//         softer, more photographic spread, at the cost of several full-screen passes and render targets.
//   none  emissive bulbs only (the previous pass).
//
// Emitters are collected from the built scene: instanced meshes named 'bulbs' and meshes named 'flame'.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { Registry } from '../render/registry';

export type GlowMode = 'halo' | 'bloom' | 'none';
export const GLOW_MODES: readonly GlowMode[] = ['halo', 'bloom', 'none'];

const VERT = /* glsl */ `
attribute float size;
attribute float bright;
uniform float scale;
uniform float maxPx;
varying float vBright;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float dist = -mv.z;
  // pulled 2 cm toward the camera so the sprite is not cut by its own bulb
  mv.xyz += normalize(-mv.xyz) * 0.02;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(size * scale / dist, maxPx);
  // close to the camera a bulb is seen as itself, not as a glow: fade the halo out inside ~0.5 m
  vBright = bright * smoothstep(0.18, 0.55, dist);
}`;
const FRAG = /* glsl */ `
uniform vec3 core;
uniform vec3 glow;
uniform float intensity;
varying float vBright;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  if (r > 1.0) discard;
  float centre = exp(-r * r * 30.0);            // small pale-gold centre
  float halo = pow(1.0 - r, 3.0) * 0.2;           // restrained amber falloff
  vec3 c = min(vec3(1.0), (core * centre * 0.85 + glow * halo) * intensity * vBright);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// Crisp Pixel variant: small stepped halos on the pixel grid. Odd whole-pixel sprite sizes (3, 5, 7 ... art
// pixels), three flat rings (pale-gold centre, gold, amber) and MAX blending: a halo only shows where it is
// brighter than what is already there, so neighbouring halos never add up and bright surfaces get nothing.
const STEP_VERT = /* glsl */ `
attribute float size;
attribute float bright;
uniform float scale;
uniform float maxPx;
varying float vBright;
varying float vPx;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float dist = -mv.z;
  mv.xyz += normalize(-mv.xyz) * 0.02;
  gl_Position = projectionMatrix * mv;
  float px = clamp(floor(size * 0.55 * scale / dist * 0.5) * 2.0 + 1.0, 3.0, maxPx);
  gl_PointSize = px;
  vPx = px;
  vBright = bright * smoothstep(0.18, 0.55, dist);
}`;
const STEP_FRAG = /* glsl */ `
uniform vec3 core;
uniform vec3 glow;
uniform float intensity;
varying float vBright;
varying float vPx;
void main() {
  vec2 q = floor(gl_PointCoord * vPx) - floor(vPx * 0.5);
  float r = length(q), R = (vPx - 1.0) * 0.5;
  float ring = r <= max(0.5, R * 0.34) ? 1.0 : r <= R * 0.7 ? 0.42 : r <= R + 0.2 ? 0.18 : 0.0;
  if (ring == 0.0) discard;
  vec3 c = (ring > 0.9 ? core * 1.6 : glow * ring * 1.4) * intensity * vBright;
  gl_FragColor = vec4(c, 0.0);
}`;

export type HaloStyle = 'soft' | 'stepped';

export class Halos {
  readonly points: THREE.Points;
  private readonly mat: THREE.ShaderMaterial;
  readonly count: number;

  constructor(scene: THREE.Scene, reg: Registry, readonly style: HaloStyle = 'soft') {
    scene.updateMatrixWorld(true);
    const pos: number[] = [], size: number[] = [], bright: number[] = [];
    const m = new THREE.Matrix4(), v = new THREE.Vector3();
    scene.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh && o.name === 'bulbs') {
        for (let i = 0; i < im.count; i++) {
          im.getMatrixAt(i, m);
          v.setFromMatrixPosition(m.premultiply(im.matrixWorld));
          const s = new THREE.Vector3().setFromMatrixScale(m).x; // bulb radius
          pos.push(v.x, v.y, v.z); size.push(Math.max(0.045, s * 6.2)); bright.push(1);
        }
      } else if ((o as THREE.Mesh).isMesh && o.name === 'flame') {
        o.getWorldPosition(v);
        pos.push(v.x, v.y, v.z); size.push(0.09); bright.push(1.0);
      }
    });
    this.count = pos.length / 3;
    const g = reg.geometry(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
    g.setAttribute('bright', new THREE.Float32BufferAttribute(bright, 1));
    this.mat = reg.material(new THREE.ShaderMaterial(style === 'stepped' ? {
      vertexShader: STEP_VERT, fragmentShader: STEP_FRAG, transparent: true, depthWrite: false, depthTest: true, toneMapped: false,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { scale: { value: 400 }, maxPx: { value: 11 }, core: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, intensity: { value: 1 } },
    } : {
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: true,
      // screen blend: result = src + dst - src * dst (never brighter than white, little added on bright areas)
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor,
      uniforms: { scale: { value: 400 }, maxPx: { value: 40 }, core: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, intensity: { value: 1 } },
    }));
    reg.onPalette((p) => {
      const c = new THREE.Color(p.bulb);
      (this.mat.uniforms.core.value as THREE.Color).copy(c).lerp(new THREE.Color(0xfff2d0), 0.2); // pale-gold centre
      (this.mat.uniforms.glow.value as THREE.Color).copy(c).multiply(new THREE.Color(1, 0.7, 0.38)); // amber falloff
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.name = 'halos';
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    scene.add(this.points);
  }

  set intensity(v: number) { this.mat.uniforms.intensity.value = v; }

  /** Pixels per metre at distance 1 for the current camera and drawing-buffer height. */
  update(camera: THREE.Camera, bufferHeight: number): void {
    const p = (camera as THREE.PerspectiveCamera).projectionMatrix.elements[5];
    this.mat.uniforms.scale.value = (camera as THREE.OrthographicCamera).isOrthographicCamera ? bufferHeight * 0.1 : (p * bufferHeight) / 2;
    // largest halo: 3.2 % of the frame height (about 27 CSS px on the 832 px portrait), whatever the DPR
    this.mat.uniforms.maxPx.value = this.style === 'stepped' ? Math.max(3, Math.floor(bufferHeight * 0.02 / 2) * 2 + 1) : Math.max(6, bufferHeight * 0.032);
  }
}

/** Bloom post-processing chain (comparison option). */
export class Bloom {
  readonly composer: EffectComposer;
  readonly pass: UnrealBloomPass;
  private readonly render: RenderPass;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    this.composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 }));
    this.render = new RenderPass(scene, camera);
    // threshold sits above lit surfaces (linear, before tone mapping): only emissive centres bloom
    this.pass = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.55, 0.35, 1.6);
    this.composer.addPass(this.render);
    this.composer.addPass(this.pass);
    this.composer.addPass(new OutputPass());
  }

  setCamera(c: THREE.Camera): void { this.render.camera = c; }
  setSize(w: number, h: number): void { this.composer.setPixelRatio(1); this.composer.setSize(w, h); }
  set strength(v: number) { this.pass.strength = 0.55 * v; }

  /** Render targets (for the memory estimate): composer ping-pong + bloom mip chain. */
  targets(): { name: string; w: number; h: number; bytes: number }[] {
    const out: { name: string; w: number; h: number; bytes: number }[] = [];
    const c = this.composer as unknown as { renderTarget1: THREE.WebGLRenderTarget; renderTarget2: THREE.WebGLRenderTarget };
    for (const [n, t] of [['composer1', c.renderTarget1], ['composer2', c.renderTarget2]] as const) out.push({ name: n, w: t.width, h: t.height, bytes: t.width * t.height * 8 * (t.samples ? 2 : 1) });
    const p = this.pass as unknown as { renderTargetsHorizontal: THREE.WebGLRenderTarget[]; renderTargetsVertical: THREE.WebGLRenderTarget[]; renderTargetBright: THREE.WebGLRenderTarget };
    for (const t of [p.renderTargetBright, ...p.renderTargetsHorizontal, ...p.renderTargetsVertical]) out.push({ name: 'bloom', w: t.width, h: t.height, bytes: t.width * t.height * 8 });
    return out;
  }

  dispose(): void { this.composer.dispose(); this.pass.dispose(); }
}
