// Christmas room experiment 01: build context shared by every builder. It caches geometries, materials and
// pixel-art textures by key (each is created once and released with the scene through the shared Registry),
// and gathers small repeated decorations into instanced batches (one draw call per geometry/material pair).
//
// Material kinds steer the Crisp Pixel adaptation (src/render/crisp.ts) in scene.ts:
//   'large'   walls, floor, ceiling, chimney: softened bands (a point light would draw rings across them)
//   'foliage' evergreen: keeps more of its green, never outlined
//   'cloth'   rugs, upholstery, stockings: normal bands, outlined
//   'solid'   everything else
import * as THREE from 'three';
import type { Registry } from '../../render/registry';

export type Kind = 'large' | 'foliage' | 'cloth' | 'solid';

export interface MatOpts {
  color?: number; map?: THREE.Texture | null; rough?: number; metal?: number; kind?: Kind;
  emissive?: number; emissiveMap?: THREE.Texture | null; emissiveIntensity?: number;
  side?: THREE.Side; alphaTest?: number; transparent?: boolean; opacity?: number; flat?: boolean;
}

interface Batch { geo: THREE.BufferGeometry; mat: THREE.Material; name: string; mats: THREE.Matrix4[]; colors: THREE.Color[]; shadow: boolean; scope: string }

export class Build {
  private readonly geos = new Map<string, THREE.BufferGeometry>();
  private readonly mats = new Map<string, THREE.Material>();
  private readonly texs = new Map<string, THREE.Texture>();
  private readonly batches = new Map<string, Batch>();
  /** Current instancing scope ('' = the room). Scoped batches are flushed under their own parent (e.g. a door
   *  leaf), their matrices are in that parent's frame, and their names carry the scope (so the halo collector,
   *  which reads 'bulbs' once at start-up, does not pin a moving light in place). */
  private scope = '';
  /** Instances flushed so far (every scope). */
  instanceCount = 0;
  /** Emissive bulb material shared by every fairy light (instanced 'bulbs' batch: halos read it). */
  readonly bulbMat: THREE.MeshStandardMaterial;

  constructor(readonly reg: Registry) {
    this.bulbMat = this.std('bulb', { color: 0xffe2a0, emissive: 0xffc460, emissiveIntensity: 2.6, rough: 0.4 });
  }

  geo<G extends THREE.BufferGeometry>(key: string, make: () => G): G {
    let g = this.geos.get(key);
    if (!g) { g = this.reg.geometry(make()); this.geos.set(key, g); }
    return g as G;
  }

  /** Cached standard material (key must identify the options). */
  std(key: string, o: MatOpts): THREE.MeshStandardMaterial {
    let m = this.mats.get(key) as THREE.MeshStandardMaterial | undefined;
    if (m) return m;
    m = new THREE.MeshStandardMaterial({
      color: o.color ?? 0xffffff, map: o.map ?? null, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0,
      side: o.side ?? THREE.FrontSide, alphaTest: o.alphaTest ?? 0, transparent: o.transparent ?? false, opacity: o.opacity ?? 1,
      flatShading: o.flat ?? false,
    });
    if (o.emissive !== undefined) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.emissiveIntensity ?? 1; m.emissiveMap = o.emissiveMap ?? null; }
    m.userData.kind = o.kind ?? 'solid';
    m.name = key;
    this.reg.material(m);
    this.mats.set(key, m);
    return m;
  }

  /** Cached texture (created by `make`, tracked for disposal). */
  tex(key: string, make: () => THREE.Texture): THREE.Texture {
    let t = this.texs.get(key);
    if (!t) { t = this.reg.texture(make()); this.texs.set(key, t); }
    return t;
  }

  /** A mesh that casts and receives shadows, placed by position / Euler rotation / scale. */
  mesh(geo: THREE.BufferGeometry, mat: THREE.Material, p: readonly number[] = [0, 0, 0], r: readonly number[] = [0, 0, 0], s: number | readonly number[] = 1, name = ''): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(p[0], p[1], p[2]);
    m.rotation.set(r[0], r[1], r[2]);
    if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
    m.castShadow = true; m.receiveShadow = true;
    if (name) m.name = name;
    return m;
  }

  /** Queue one instance of a small repeated decoration (world matrix; optional per-instance colour). */
  instance(key: string, geo: THREE.BufferGeometry, mat: THREE.Material, matrix: THREE.Matrix4, color?: THREE.ColorRepresentation, name = key, shadow = false): void {
    const k = this.scope ? `${this.scope}/${key}` : key;
    let b = this.batches.get(k);
    if (!b) { b = { geo, mat, name: this.scope ? `${this.scope}/${name}` : name, mats: [], colors: [], shadow, scope: this.scope }; this.batches.set(k, b); }
    b.mats.push(matrix.clone());
    b.colors.push(new THREE.Color(color ?? 0xffffff));
  }

  /** Queue one fairy light (radius r) at a world position. */
  bulb(p: THREE.Vector3, r = 0.018, tint: THREE.ColorRepresentation = 0xffffff): void {
    const g = this.geo('bulb', () => new THREE.IcosahedronGeometry(1, 0));
    this.instance('bulbs', g, this.bulbMat, new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(r, r, r)), tint, 'bulbs');
  }

  /** Run `fn` with instances queued in a named scope (coordinates in that scope's parent frame). */
  inScope<T>(scope: string, fn: () => T): T {
    const prev = this.scope; this.scope = scope;
    try { return fn(); } finally { this.scope = prev; }
  }

  /** Turn the queued instances of one scope into instanced meshes under `root` (the room scope: call once,
   *  after every builder ran). */
  flush(root: THREE.Object3D, scope = ''): { batches: number; instances: number } {
    let instances = 0, n = 0;
    for (const [key, b] of [...this.batches]) {
      if (b.scope !== scope) continue;
      this.batches.delete(key); n++;
      const im = new THREE.InstancedMesh(b.geo, b.mat, b.mats.length);
      b.mats.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, b.colors[i]); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.name = b.name;
      im.castShadow = b.shadow; im.receiveShadow = true;
      im.computeBoundingSphere();
      root.add(im);
      instances += b.mats.length;
    }
    this.instanceCount += instances;
    return { batches: n, instances };
  }
}

/** Matrix helper: position, Euler rotation, scale. */
export function trs(p: THREE.Vector3 | readonly number[], r: readonly number[] = [0, 0, 0], s: number | readonly number[] = 1): THREE.Matrix4 {
  const pos = p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2]);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
  const sc = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(s[0], s[1], s[2]);
  return new THREE.Matrix4().compose(pos, q, sc);
}

/** A named group placed in the room. */
export function group(name: string, p: readonly number[] = [0, 0, 0], ry = 0): THREE.Group {
  const g = new THREE.Group();
  g.name = name; g.position.set(p[0], p[1], p[2]); g.rotation.y = ry;
  return g;
}

export { seeded } from '../../christmas/greenery';
