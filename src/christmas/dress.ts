// Lighting and glow for a built Christmas scene, shared by the kit review route and the Christmas
// demonstration: collects the emissive bulb materials, the standard materials (per-family environment
// reflections) and the tree glow lights, builds the halo sprites, then applies the lighting preset.
import * as THREE from 'three';
import type { Registry } from '../render/registry';
import { KitLighting, type LightPreset } from './lighting';
import { Halos, type GlowMode, type HaloStyle } from './glow';

export interface Dressing { lighting: KitLighting; halos: Halos; bulbMats: THREE.MeshStandardMaterial[] }

export function dressScene(scene: THREE.Scene, reg: Registry, renderer: THREE.WebGLRenderer, lighting: KitLighting, preset: LightPreset, glow: GlowMode, onHalo?: (v: number) => void, haloStyle: HaloStyle = 'soft'): Dressing {
  const bulbMats: THREE.MeshStandardMaterial[] = [];
  const std = new Set<THREE.MeshStandardMaterial>(), treeLights: THREE.PointLight[] = [];
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
    if (m?.emissive && m.emissiveIntensity > 1 && !bulbMats.includes(m)) bulbMats.push(m);
    if (m?.isMeshStandardMaterial) std.add(m);
    if (o.name === 'treeGlow') treeLights.push(o as THREE.PointLight);
  });
  const halos = new Halos(scene, reg, haloStyle);
  halos.points.visible = glow === 'halo';
  lighting.attach([...std], treeLights, (v) => { halos.intensity = v; onHalo?.(v); });
  lighting.apply(preset, renderer, bulbMats);
  return { lighting, halos, bulbMats };
}
