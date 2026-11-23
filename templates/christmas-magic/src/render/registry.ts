// Palette bindings and resource tracking for one built scene. Palette changes recolour the bound
// materials and lights in place (no rebuild). dispose() releases every tracked GPU resource.
import * as THREE from 'three';
import type { Palette } from '../config/template';

export type Slot = Exclude<keyof Palette, 'id' | 'label' | 'approval'>;

type Colored = THREE.Material & { color?: THREE.Color; emissive?: THREE.Color };

interface Binding { target: Colored | THREE.Light; slot: Slot; tint: number; mode: 'color' | 'emissive' }

export class Registry {
  private readonly bindings: Binding[] = [];
  private readonly fns: ((p: Palette) => void)[] = [];
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  palette: Palette;

  constructor(palette: Palette) { this.palette = palette; }

  bind<T extends Colored | THREE.Light>(target: T, slot: Slot, tint = 1, mode: 'color' | 'emissive' = 'color'): T {
    const b: Binding = { target, slot, tint, mode };
    this.bindings.push(b);
    this.applyOne(b, this.palette);
    if (!(target as THREE.Light).isLight) this.material(target as THREE.Material);
    return target;
  }

  onPalette(fn: (p: Palette) => void): void { this.fns.push(fn); fn(this.palette); }

  apply(p: Palette): void {
    this.palette = p;
    for (const b of this.bindings) this.applyOne(b, p);
    for (const fn of this.fns) fn(p);
  }

  /** Palette slot a material or light is bound to (first binding), if any. */
  slotOf(target: object): Slot | undefined { return this.bindings.find((b) => b.target === target)?.slot; }

  /** Number of palette-bound targets (diagnostics/tests). */
  get boundCount(): number { return this.bindings.length; }

  private applyOne(b: Binding, p: Palette): void {
    const c = new THREE.Color(p[b.slot]);
    if (b.tint !== 1) c.multiplyScalar(b.tint);
    const t = b.target as Colored & { isLight?: boolean };
    if (t.isLight) (t as unknown as THREE.Light).color.copy(c);
    else if (b.mode === 'emissive' && t.emissive) t.emissive.copy(c);
    else if (t.color) t.color.copy(c);
  }

  geometry<T extends THREE.BufferGeometry>(g: T): T { this.geometries.add(g); return g; }
  material<T extends THREE.Material>(m: T): T {
    this.materials.add(m);
    for (const v of Object.values(m)) if ((v as THREE.Texture | null)?.isTexture) this.textures.add(v as THREE.Texture);
    return m;
  }
  texture<T extends THREE.Texture>(t: T): T { this.textures.add(t); return t; }

  /** Track everything reachable from an object (used for loaded models). */
  trackObject(o: THREE.Object3D): void {
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.geometry) this.geometry(m.geometry);
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => this.material(x));
    });
  }

  stats(): { geometries: number; materials: number; textures: number } {
    return { geometries: this.geometries.size, materials: this.materials.size, textures: this.textures.size };
  }

  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.geometries.clear(); this.materials.clear(); this.textures.clear();
    this.bindings.length = 0; this.fns.length = 0;
  }
}
