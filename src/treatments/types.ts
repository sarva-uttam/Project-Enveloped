// What a graphics treatment may change: materials, lighting, renderer settings and geometry detail.
// It may NOT change the layout, prop, hand action, camera keyframes, text or viewport.
import type * as THREE from 'three';
import type { TreatmentId } from '../config/template';
import type { Registry, Slot } from '../render/registry';
import type { Pattern } from '../render/textures';

export interface SurfaceSpec {
  slot: Slot;
  pattern?: Pattern;
  /** Texture repeats across the surface (world-scaled by the builder where useful). */
  repeat?: [number, number];
  /** Brightness multiplier applied to the palette colour (e.g. darker trim). */
  tint?: number;
  /** Material character hints used by the detailed treatment. */
  roughness?: number;
  /** Normal-map strength for procedural relief (detailed treatment). */
  bump?: number;
  metalness?: number;
  side?: THREE.Side;
}

export interface RendererSettings {
  antialias: boolean;
  /** Cap on devicePixelRatio for full-resolution treatments (initial value; tune after measurement). */
  pixelRatioCap: number;
  /** Pixel treatment: logical width target and colour posterisation levels. */
  pixel: { targetWidth: number; levels: number } | null;
  shadows: boolean;
  toneMapping: THREE.ToneMapping;
  exposure: number;
}

export interface Treatment {
  id: TreatmentId;
  label: string;
  /** Plain-language description of what differs (shown in the review document and dev route). */
  summary: string;
  renderer: RendererSettings;
  geometry: { segments: number; round: number; roundSegments: number; extras: boolean };
  textures: { size: number; nearest: boolean; normals: boolean } | null;
  card: { w: number; h: number; pixel: boolean };
  /** Build an uncoloured material for a surface (the registry applies the palette colour). */
  material(spec: SurfaceSpec, maps: { map?: THREE.Texture; normal?: THREE.Texture; rough?: THREE.Texture }): THREE.Material;
  /** Unlit/emissive glow (lamp bulb, window sky). */
  glow(): THREE.Material;
  /** Fixed (non-palette) hand skin and nail materials. */
  skin(): THREE.Material;
  nail(): THREE.Material;
  /** Card face material with the printed texture. */
  cardMaterial(map: THREE.Texture): THREE.Material;
  lights(scene: THREE.Scene, reg: Registry, renderer: THREE.WebGLRenderer): void;
  /** Floor-aligned contact shadow texture style. */
  decal: 'stepped' | 'soft' | 'subtle';
}
