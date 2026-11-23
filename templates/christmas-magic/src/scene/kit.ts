// Builder used by the room and prop modules: the shared layout asks for shapes and surfaces; the active
// treatment decides geometry detail and material character. Everything built is tracked for disposal.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { SHADOW_LAYERS, type Treatment, type SurfaceSpec } from '../treatments/types';
import type { Registry } from '../render/registry';
import { patternTextures, type Pattern } from '../render/textures';

/** Reusable styling controls a scene may opt into (the Christmas kit route does; the approved box and
 *  lantern journeys keep the defaults, so their appearance is unchanged).
 *  - normalizeMaps: divide each surface's palette colour by its pattern's mean (linear) brightness, so the
 *    rendered average equals the palette value instead of 30-50 % darker (grey patterns are sRGB-encoded
 *    and multiply the colour).
 *  - patternSize: one image size per pattern (the larger of this and the requested size), so the same
 *    pattern is not generated and uploaded at several sizes.
 *  - sharedNormals: one normal image per pattern at a reference strength; per-surface relief is set with
 *    the material's normalScale instead of a separate image per strength.  */
export interface KitOptions {
  normalizeMaps?: boolean;
  patternSize?: Partial<Record<Pattern, number>>;
  sharedNormals?: boolean;
}
const REF_NORMAL = 1;

export class Kit {
  private readonly mats = new Map<string, THREE.Material>();
  private decalMat: THREE.MeshBasicMaterial | null = null;

  constructor(readonly t: Treatment, readonly reg: Registry, readonly opts: KitOptions = {}) {}

  mat(spec: SurfaceSpec): THREE.Material {
    const key = `${spec.slot}:${spec.pattern ?? ''}:${spec.repeat?.join('x') ?? ''}:${spec.tint ?? 1}:${spec.roughness ?? ''}:${spec.metalness ?? ''}:${spec.side ?? ''}:${spec.bump ?? ''}:${spec.close ?? 0}`;
    const hit = this.mats.get(key);
    if (hit) return hit;
    const tx = this.t.textures, o = this.opts;
    let size = tx ? (spec.close && tx.closeScale ? Math.min(1024, tx.size * Math.min(spec.close, tx.closeScale)) : tx.size) : 0;
    if (spec.pattern && o.patternSize?.[spec.pattern]) size = Math.max(size, o.patternSize[spec.pattern]!);
    const maps = spec.pattern && tx
      ? patternTextures(spec.pattern, { size, nearest: tx.nearest, normals: tx.normals, repeat: spec.repeat ?? [1, 1], normalStrength: o.sharedNormals ? REF_NORMAL : spec.bump })
      : null;
    const m = this.t.material(spec, { map: maps?.map, normal: maps?.normal, rough: maps?.rough });
    const std = m as THREE.MeshStandardMaterial;
    if (o.sharedNormals && std.normalScale && maps?.normal) std.normalScale.multiplyScalar((spec.bump ?? 2.5) / REF_NORMAL);
    const comp = o.normalizeMaps && maps ? 1 / maps.meanLinear : 1;
    this.reg.bind(std, spec.slot, (spec.tint ?? 1) * comp);
    if (spec.pattern) m.userData.pattern = spec.pattern;
    this.mats.set(key, m);
    return m;
  }

  /** Emissive/unlit surface bound to a palette slot. */
  glow(slot: SurfaceSpec['slot'], tint = 1): THREE.Material {
    const key = `glow:${slot}:${tint}`;
    const hit = this.mats.get(key);
    if (hit) return hit;
    const m = this.t.glow() as THREE.MeshBasicMaterial;
    this.reg.bind(m, slot, tint);
    this.mats.set(key, m);
    return m;
  }

  box(w: number, h: number, d: number, round = this.t.geometry.round): THREE.BufferGeometry {
    const r = Math.min(round, Math.min(w, h, d) * 0.45);
    const g = r > 0.0005 ? new RoundedBoxGeometry(w, h, d, this.t.geometry.roundSegments, r) : new THREE.BoxGeometry(w, h, d);
    return this.reg.geometry(g);
  }

  cyl(rTop: number, rBottom: number, h: number, segScale = 1): THREE.BufferGeometry {
    return this.reg.geometry(new THREE.CylinderGeometry(rTop, rBottom, h, Math.max(6, Math.round(this.t.geometry.segments * segScale))));
  }

  sphere(r: number, segScale = 1): THREE.BufferGeometry {
    const s = Math.max(6, Math.round(this.t.geometry.segments * segScale));
    return this.reg.geometry(new THREE.SphereGeometry(r, s, Math.max(4, Math.round(s * 0.6))));
  }

  plane(w: number, h: number): THREE.BufferGeometry { return this.reg.geometry(new THREE.PlaneGeometry(w, h)); }

  mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D, name?: string): THREE.Mesh {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    if (name) o.name = name;
    const sh = this.t.renderer.shadows;
    o.castShadow = sh;
    o.receiveShadow = sh;
    o.layers.enable(SHADOW_LAYERS.static);
    parent?.add(o);
    return o;
  }

  /** Floor-aligned contact shadow (style follows the treatment). */
  decal(rx: number, rz: number, parent: THREE.Object3D, x: number, y: number, z: number): THREE.Mesh {
    if (!this.decalMat) {
      const style = this.t.decal;
      const n = style === 'stepped' ? 16 : 64;
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d')!;
      const img = g.createImageData(n, n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const d = Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2);
        let a: number;
        if (style === 'stepped') a = d < 0.55 ? 0.5 : d < 0.8 ? 0.3 : d < 1 ? 0.13 : 0;
        else { const s = Math.max(0, 1 - d); a = (style === 'soft' ? 0.5 : 0.28) * s * s * (3 - 2 * s); }
        const k = (j * n + i) * 4;
        img.data[k] = 20; img.data[k + 1] = 10; img.data[k + 2] = 8; img.data[k + 3] = Math.round(a * 255);
      }
      g.putImageData(img, 0, 0);
      const tex = this.reg.texture(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      if (style === 'stepped') { tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; }
      this.decalMat = this.reg.material(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    }
    const m = new THREE.Mesh(this.plane(rx * 2, rz * 2), this.decalMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y + 0.002, z);
    m.renderOrder = 1;
    m.name = 'contactShadow';
    parent.add(m);
    return m;
  }
}
