// Crisp Pixel (Christmas styling comparison, REVIEW PROPOSAL). The Detailed 3D treatment's lights, shadows
// and physically based materials, made for a low internal resolution: no antialiasing, no normal or
// roughness maps (their fine relief is noise at this size), smaller procedural maps, single-step chamfers
// instead of rounded bevels (a clean highlight edge on the box and furniture), 16-segment cylinders. The pixel passes and the material ramp are in
// src/render/crisp.ts. Not the Stage 1 Pixel treatment (src/treatments/pixel.ts).
import * as THREE from 'three';
import type { Treatment } from './types';
import { detailedTreatment } from './detailed';
import { CRISP_DEFAULTS, type CrispSettings } from '../render/crisp';

export function crispPixelTreatment(settings: Partial<CrispSettings> = {}): Treatment {
  const d = detailedTreatment();
  const crisp = { ...CRISP_DEFAULTS, ...settings };
  return {
    ...d,
    id: 'crisp',
    label: 'Crisp Pixel',
    summary: `Christmas room rendered at about ${crisp.targetWidth} art pixels across the portrait (an exact integer division of the device buffer) and enlarged with nearest-neighbour sampling; lighting quantised into ${crisp.bandStops}-stop bands with cool coloured shade; 1-pixel coloured outlines on near opaque objects; 15-bit colour; procedural textures flattened; invitation lettering drawn at full resolution.`,
    renderer: { ...d.renderer, antialias: false, pixelRatioCap: 4, pixel: null, crisp, toneMapping: THREE.NeutralToneMapping },
    geometry: { segments: 16, round: 0.012, roundSegments: 1, extras: true },
    textures: { size: 128, nearest: false, normals: false, closeScale: 2 },
    // the in-world card carries paper, borders and motifs; the lettering is the full-resolution ink pass
    card: { w: 512, h: 328, pixel: false, layer: 'paper' },
  };
}
