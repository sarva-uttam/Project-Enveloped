// Renderer wrapper: full-resolution rendering, or the pixel pass (low-resolution target enlarged by an
// exact integer factor with nearest-neighbour sampling, ported from Diva-2026 src/v3/render/pixel.ts).
// Counts draw calls and triangles across all passes of a frame.
import * as THREE from 'three';
import type { RendererSettings } from '../treatments/types';
import { CrispPass } from './crisp';

const VERT = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = /* glsl */ `
uniform sampler2D tWorld;
uniform vec2 logical;
uniform float scale;
uniform vec2 offset;
uniform float levels;
void main() {
  vec2 p = floor((gl_FragCoord.xy + offset) / scale);
  vec4 c = texture2D(tWorld, (p + 0.5) / logical);
  gl_FragColor = vec4(c.rgb, 1.0);
  #include <colorspace_fragment>
  if (levels > 0.0) gl_FragColor.rgb = floor(gl_FragColor.rgb * levels + 0.5) / levels;
}`;

export interface ViewStats { cssW: number; cssH: number; dpr: number; deviceW: number; deviceH: number; renderW: number; renderH: number; scale: number }

export class Pipeline {
  readonly renderer: THREE.WebGLRenderer;
  private target: THREE.WebGLRenderTarget | null = null;
  private quadScene: THREE.Scene | null = null;
  private quadMat: THREE.ShaderMaterial | null = null;
  private readonly quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  view: ViewStats = { cssW: 1, cssH: 1, dpr: 1, deviceW: 1, deviceH: 1, renderW: 1, renderH: 1, scale: 1 };
  last = { calls: 0, triangles: 0 };
  /** Crisp Pixel passes (null for the other treatments). */
  readonly crisp: CrispPass | null = null;

  constructor(readonly canvas: HTMLCanvasElement, readonly settings: RendererSettings) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: settings.antialias, alpha: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = settings.toneMapping;
    this.renderer.toneMappingExposure = settings.exposure;
    this.renderer.shadowMap.enabled = settings.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.info.autoReset = false;
    if (settings.crisp) {
      this.crisp = new CrispPass(settings.crisp);
      // the browser must not smooth the enlarged canvas either (the desktop frame is CSS-scaled)
      canvas.style.imageRendering = 'pixelated';
    }
    if (settings.pixel) {
      this.target = new THREE.WebGLRenderTarget(288, 512, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false });
      this.target.texture.colorSpace = THREE.SRGBColorSpace;
      this.quadMat = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
        uniforms: { tWorld: { value: this.target.texture }, logical: { value: new THREE.Vector2(288, 512) }, scale: { value: 1 }, offset: { value: new THREE.Vector2() }, levels: { value: settings.pixel.levels } },
      });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.quadMat);
      quad.frustumCulled = false;
      this.quadScene = new THREE.Scene();
      this.quadScene.add(quad);
    }
  }

  /** Pixel treatment's logical width target (dev route can change it). */
  pixelWidth = 288;

  /** Development override of the full-resolution treatments' pixel-ratio cap (dev route, ?pr=). */
  pixelRatioOverride: number | null = null;

  resize(cssW: number, cssH: number, dpr: number, pixelRatioCap = this.pixelRatioOverride ?? this.settings.pixelRatioCap): ViewStats {
    const deviceW = Math.max(1, Math.round(cssW * dpr)), deviceH = Math.max(1, Math.round(cssH * dpr));
    if (this.crisp) {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(deviceW, deviceH, false);
      const v = this.crisp.resize(deviceW, deviceH);
      this.view = { cssW, cssH, dpr, deviceW, deviceH, renderW: v.w, renderH: v.h, scale: v.scale };
    } else if (this.target && this.quadMat) {
      this.pixelWidth = this.settings.pixel ? this.pixelWidth : 288;
      const scale = Math.max(1, Math.round(deviceW / this.pixelWidth));
      const lw = Math.ceil(deviceW / scale), lh = Math.ceil(deviceH / scale);
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(deviceW, deviceH, false);
      this.target.setSize(lw, lh);
      const u = this.quadMat.uniforms;
      (u.logical.value as THREE.Vector2).set(lw, lh);
      u.scale.value = scale;
      (u.offset.value as THREE.Vector2).set((lw * scale - deviceW) / 2, (lh * scale - deviceH) / 2);
      this.view = { cssW, cssH, dpr, deviceW, deviceH, renderW: lw, renderH: lh, scale };
    } else {
      const pr = Math.min(dpr, pixelRatioCap);
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(cssW, cssH, false);
      const b = this.renderer.getDrawingBufferSize(new THREE.Vector2());
      this.view = { cssW, cssH, dpr, deviceW, deviceH, renderW: b.x, renderH: b.y, scale: 1 };
    }
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    return this.view;
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    const info = this.renderer.info;
    info.reset();
    if (this.crisp) this.crisp.render(this.renderer, scene, camera as THREE.PerspectiveCamera);
    else if (this.target && this.quadScene) {
      this.renderer.setRenderTarget(this.target);
      this.renderer.render(scene, camera);
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.quadScene, this.quadCam);
    } else this.renderer.render(scene, camera);
    this.last = { calls: info.render.calls, triangles: info.render.triangles };
  }

  dispose(): void {
    this.crisp?.dispose();
    this.target?.dispose();
    this.quadMat?.dispose();
    this.quadScene?.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
