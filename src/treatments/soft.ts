// Treatment 2: smooth stylised 3D (rounded shapes, smooth normals, flat colour, 3-step light bands,
// soft contact shadows, full display resolution with antialiasing).
import * as THREE from 'three';
import type { Treatment } from './types';
import { gradientMap } from './toon';

export function softTreatment(): Treatment {
  const grad = gradientMap([105, 185, 255]);
  const toon = (o: THREE.MeshToonMaterialParameters = {}): THREE.MeshToonMaterial => new THREE.MeshToonMaterial({ gradientMap: grad, ...o });
  return {
    id: 'soft',
    label: 'Soft 3D',
    summary: 'Full display resolution (devicePixelRatio capped at 2) with MSAA; rounded-box geometry (radius up to 3 cm) and 20-segment cylinders; flat palette colours without textures; 3-step toon light bands with a stronger key light; gentle palette-tinted depth fog; soft radial contact-shadow decals; no shadow maps.',
    renderer: { antialias: true, pixelRatioCap: 2, pixel: null, shadows: false, toneMapping: THREE.NoToneMapping, exposure: 1 },
    geometry: { segments: 20, round: 0.03, roundSegments: 3, extras: false },
    textures: null,
    card: { w: 1024, h: 655, pixel: false },
    material: (spec) => toon({ side: spec.side ?? THREE.FrontSide }),
    glow: () => new THREE.MeshBasicMaterial({ toneMapped: false }),
    skin: () => toon({ color: 0xc8a083, vertexColors: true }),
    nail: () => toon({ color: 0xe2b8a4 }),
    cardMaterial: (map) => toon({ map, color: 0xffffff, side: THREE.DoubleSide }),
    lights(scene, reg) {
      const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.15);
      reg.bind(hemi, 'lightWarm');
      hemi.groundColor.set(0x4a3a40);
      const sun = new THREE.DirectionalLight(0xe6eeff, 1.7);
      sun.position.set(3, 3.6, 0.8);
      // gentle depth fog in a darkened wall colour (palette-bound)
      const fog = new THREE.Fog(0x000000, 3.5, 11);
      reg.onPalette((p) => { fog.color.set(p.wall).multiplyScalar(0.55); });
      scene.fog = fog;
      const lamp = new THREE.PointLight(0xffffff, 2.6, 6, 2);
      reg.bind(lamp, 'lightWarm');
      lamp.position.set(0, 1.65, -0.9);
      scene.add(hemi, sun, lamp);
    },
    decal: 'soft',
  };
}
