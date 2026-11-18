// Christmas room 08: the faint magical circle at the main-action position (point 2 of the floor plan).
// A champagne-gold ring with a faint inner glow and a few slow pixel sparkles, drawn with banded (stepped) alpha
// so it reads as Crisp Pixel art; a restrained slow pulse. Cheap: one quad and one small point set, additive, no
// depth writes, lifted 1.2 mm above the floor with a polygon offset (no z-fighting), never a collider. With
// reduced motion it is a quiet static ring (no pulse, no sparkles). After activation it fades out and stops
// updating; reset() brings it back.
import * as THREE from 'three';
import type { MarkerSettings } from './planning';

const N_SPARKS = 14;

const RING_VERT = /* glsl */ `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RING_FRAG = /* glsl */ `
uniform vec3 uCol; uniform float uAlpha; uniform float uPulse; uniform float uT;
varying vec2 vP;
void main() {
  float r = length(vP);                         // 0 at the centre, 1 at the ring
  float ring = smoothstep(0.80, 0.90, r) * (1.0 - smoothstep(0.96, 1.02, r));
  float inner = 0.20 * (1.0 - smoothstep(0.0, 0.85, r));
  // eight small pixel motes slowly circling just inside the ring
  float a = atan(vP.y, vP.x) + uT * 0.12;
  float motes = step(0.86, cos(a * 8.0)) * step(0.66, r) * (1.0 - step(0.74, r)) * 0.6;
  float v = max(ring, max(inner, motes)) * uAlpha * (0.8 + 0.2 * uPulse);
  v = floor(v * 5.0 + 0.5) / 5.0;               // banded alpha: crisp, deliberate edges
  if (v <= 0.0) discard;
  gl_FragColor = vec4(uCol * v, 1.0);
}`;

const SPARK_VERT = /* glsl */ `
attribute float aLife; uniform float uSize; varying float vA;
void main() { vA = aLife; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize; }`;
const SPARK_FRAG = /* glsl */ `
uniform vec3 uCol; uniform float uAlpha; varying float vA;
void main() { float v = floor(sin(vA * 3.14159) * uAlpha * 4.0 + 0.5) / 4.0; if (v <= 0.0) discard; gl_FragColor = vec4(uCol * v, 1.0); }`;

export class ActionMarker {
  readonly group = new THREE.Group();
  private readonly ring: THREE.Mesh;
  private readonly sparks: THREE.Points;
  private readonly ringU = { uCol: { value: new THREE.Color('#ffd98c') }, uAlpha: { value: 0.5 }, uPulse: { value: 0 }, uT: { value: 0 } };
  private readonly sparkU = { uCol: { value: new THREE.Color('#fff0c4') }, uAlpha: { value: 0.6 }, uSize: { value: 2 } };
  private readonly seed: Float32Array;
  private fadeStart: number | null = null;
  private fade = 1;
  reducedMotion = false;
  /** Trigger-boundary outline (development only). */
  readonly bounds: THREE.LineLoop;

  constructor(private cfg: MarkerSettings) {
    this.group.name = 'actionMarker';
    const ringMat = new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: this.ringU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.0012;
    this.ring.renderOrder = 2;
    this.ring.frustumCulled = false;
    const pos = new Float32Array(N_SPARKS * 3), life = new Float32Array(N_SPARKS);
    this.seed = new Float32Array(N_SPARKS * 3);
    for (let i = 0; i < N_SPARKS; i++) { this.seed.set([Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * 0.85, Math.random()], i * 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
    this.sparks = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, uniforms: this.sparkU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = 3;
    const circle: THREE.Vector3[] = [];
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; circle.push(new THREE.Vector3(Math.cos(a), 0.02, Math.sin(a))); }
    this.bounds = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(circle), new THREE.LineBasicMaterial({ color: '#46e0ff', depthTest: false, transparent: true }));
    this.bounds.renderOrder = 4;
    this.bounds.visible = false;
    this.group.add(this.ring, this.sparks, this.bounds);
    this.configure(cfg);
  }

  configure(cfg: MarkerSettings, triggerRadius = cfg.radius): void {
    this.cfg = cfg;
    this.group.position.set(cfg.x, 0, cfg.z);
    this.ring.scale.set(cfg.radius, cfg.radius, 1);
    this.bounds.scale.set(triggerRadius, 1, triggerRadius);
  }

  /** True while it is shown (not faded out). */
  get active(): boolean { return this.group.visible && this.fade > 0; }

  /** Begin the fade-out (after activation). */
  fadeOut(now: number): void { if (this.fadeStart === null) this.fadeStart = now; }

  /** Show again at full strength (reset / re-arm). */
  reset(): void { this.fadeStart = null; this.fade = 1; this.group.visible = true; }

  /** Per frame; cheap, and skipped entirely once faded out. `t` in seconds. */
  update(t: number): void {
    if (this.fadeStart !== null) {
      this.fade = Math.max(0, 1 - (t - this.fadeStart) / 1.4);
      if (this.fade <= 0) { this.ring.visible = this.sparks.visible = false; return; }
    }
    this.ring.visible = true;
    const c = this.cfg, k = this.fade;
    this.ringU.uAlpha.value = (0.25 + 0.55 * c.brightness) * k;
    this.ringU.uPulse.value = this.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.25);
    this.ringU.uT.value = this.reducedMotion ? 0 : t;
    this.sparks.visible = !this.reducedMotion && c.intensity > 0.01;
    if (!this.sparks.visible) return;
    this.sparkU.uAlpha.value = (0.35 + 0.5 * c.brightness) * k;
    const pos = this.sparks.geometry.getAttribute('position') as THREE.BufferAttribute, life = this.sparks.geometry.getAttribute('aLife') as THREE.BufferAttribute;
    const shown = Math.round(N_SPARKS * c.intensity);
    for (let i = 0; i < N_SPARKS; i++) {
      const [a, rr, off] = [this.seed[i * 3], this.seed[i * 3 + 1], this.seed[i * 3 + 2]];
      const ph = (t * 0.16 + off) % 1;                       // slow 6 s life: rise and fade
      const drift = a + t * 0.05;
      pos.setXYZ(i, Math.cos(drift) * rr * c.radius, 0.03 + ph * 0.55, Math.sin(drift) * rr * c.radius);
      life.setX(i, i < shown ? ph : 0);
    }
    pos.needsUpdate = true; life.needsUpdate = true;
  }
}
