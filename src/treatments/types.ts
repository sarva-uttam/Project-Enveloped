// What a graphics treatment may change: materials, lighting, renderer settings and geometry detail.
// It may NOT change the layout, prop, hand action, camera keyframes, text or viewport.
import type * as THREE from 'three';
import type { TreatmentId } from '../config/template';
import type { Registry, Slot } from '../render/registry';
import type { Pattern } from '../render/textures';
import type { CrispSettings } from '../render/crisp';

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
  /** Seen at the closest gameplay distance (table top, runner, box, ribbon, sleeves): the treatment may
   *  generate this surface's procedural maps up to this many times its base resolution (capped by
   *  Treatment.textures.closeScale). */
  close?: number;
}

export interface RendererSettings {
  antialias: boolean;
  /** Cap on devicePixelRatio for full-resolution treatments (initial value; tune after measurement). */
  pixelRatioCap: number;
  /** Pixel treatment: logical width target and colour posterisation levels. */
  pixel: { targetWidth: number; levels: number } | null;
  /** Crisp Pixel treatment (Christmas styling comparison): internal-resolution passes in src/render/crisp.ts. */
  crisp?: CrispSettings | null;
  shadows: boolean;
  toneMapping: THREE.ToneMapping;
  exposure: number;
}

/** Object layers used by shadow-casting lights (in addition to layer 0, which the camera renders). */
export const SHADOW_LAYERS = {
  /** Never moves: room, furniture. Rendered once into the static (window) shadow map. */
  static: 1,
  /** Near the table, including the moving box and hands: rendered into the lamp's shadow every frame. */
  table: 2,
} as const;

export interface Treatment {
  id: TreatmentId | 'crisp';
  label: string;
  /** Plain-language description of what differs (shown in the review document and dev route). */
  summary: string;
  renderer: RendererSettings;
  geometry: { segments: number; round: number; roundSegments: number; extras: boolean };
  textures: { size: number; nearest: boolean; normals: boolean; closeScale?: number } | null;
  /** Printed card face size; layer 'paper' leaves the lettering to a separate full-resolution pass. */
  card: { w: number; h: number; pixel: boolean; layer?: 'all' | 'paper' };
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
