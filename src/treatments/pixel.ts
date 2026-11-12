// Treatment 1: crisp pixel styling inspired by Diva-2026 (low logical resolution, exact integer
// upscale, 4-step toon bands, tiny nearest-filtered patterns, stepped contact shadows, posterisation).
import * as THREE from 'three';
import type { Treatment } from './types';
import { gradientMap } from './toon';

export function pixelTreatment(): Treatment {
  const grad = gradientMap([70, 135, 200, 255]);
  const toon = (o: THREE.MeshToonMaterialParameters = {}): THREE.MeshToonMaterial => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  return {
    id: 'pixel',
    label: 'Pixel',
    summary: 'World drawn at ~288 logical pixels wide and enlarged by an exact integer factor (nearest neighbour); 4-step toon light bands; 16–32 px nearest-filtered patterns; 40-level posterisation; stepped contact-shadow decals; no shadow maps; flat-sided geometry with 8-segment cylinders.',
    renderer: { antialias: false, pixelRatioCap: 1, pixel: { targetWidth: 288, levels: 40 }, shadows: false, toneMapping: THREE.NoToneMapping, exposure: 1 },
    geometry: { segments: 8, round: 0, roundSegments: 1, extras: false },
    textures: { size: 32, nearest: true, normals: false },
    card: { w: 160, h: 102, pixel: true },
    material: (spec, maps) => toon({ map: maps.map ?? null, side: spec.side ?? THREE.FrontSide }),
    glow: () => new THREE.MeshBasicMaterial({ toneMapped: false }),
    skin: () => toon({ color: 0xc39878, vertexColors: true }),
    nail: () => toon({ color: 0xdcae98 }),
    cardMaterial: (map) => toon({ map, color: 0xffffff, side: THREE.DoubleSide }),
    lights(scene, reg) {
      const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.5);
      reg.bind(hemi, 'lightWarm');
      hemi.groundColor.set(0x3a2a24);
      const sun = new THREE.DirectionalLight(0xdfe8ff, 1.3);
      sun.position.set(3, 3.2, -0.6);
      const lamp = new THREE.PointLight(0xffffff, 2.2, 6, 2);
      reg.bind(lamp, 'lightWarm');
      lamp.position.set(0, 1.65, -0.9);
      scene.add(hemi, sun, lamp);
    },
    decal: 'stepped',
  };
}
