// Treatment 3: more detailed stylised 3D (physically based materials with procedural colour, normal and
// roughness maps; image-based ambient light from a generated room environment; shadow-mapped key lights;
// filmic tone mapping; bevelled geometry and extra architectural trim).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SHADOW_LAYERS, type Treatment } from './types';

export function detailedTreatment(): Treatment {
  return {
    id: 'detailed',
    label: 'Detailed 3D',
    summary: 'Full display resolution (devicePixelRatio capped at 2) with MSAA; MeshStandardMaterial with procedural colour, normal and roughness maps (tabletop 1024 px, other close-up surfaces 512 px, the rest 256 px); generated room-environment lighting (PMREM); a 1024 px lamp shadow (table area, updated every frame) and a 1024 px window shadow of the static room (rendered once); neutral (hue-preserving) tone mapping; bevelled geometry, 28-segment cylinders, wainscot rail, door panels and table apron.',
    renderer: { antialias: true, pixelRatioCap: 2, pixel: null, shadows: true, toneMapping: THREE.NeutralToneMapping, exposure: 1.0 },
    geometry: { segments: 28, round: 0.012, roundSegments: 2, extras: true },
    // close-up surfaces get larger maps: tabletop 1024 px, runner/box/ribbon/sleeves 512 px; the rest 256 px
    textures: { size: 256, nearest: false, normals: true, closeScale: 4 },
    card: { w: 1024, h: 655, pixel: false },
    material: (spec, maps) => new THREE.MeshStandardMaterial({
      map: maps.map ?? null, normalMap: maps.normal ?? null, roughnessMap: maps.rough ?? null,
      roughness: spec.roughness ?? 0.8, metalness: spec.metalness ?? 0, side: spec.side ?? THREE.FrontSide,
      normalScale: new THREE.Vector2(0.6, 0.6),
    }),
    glow: () => new THREE.MeshBasicMaterial({ toneMapped: false }),
    // skin: soft sheen at grazing angles stands in for light scattering through skin (no subsurface pass);
    // matte enough that the knuckles do not read as plastic
    skin: () => new THREE.MeshPhysicalMaterial({ color: 0xc8987a, vertexColors: true, roughness: 0.58, sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xff9a7a), specularIntensity: 0.6 }),
    nail: () => new THREE.MeshStandardMaterial({ color: 0xe4b8a6, roughness: 0.4 }),
    cardMaterial: (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide }),
    lights(scene, reg, renderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const env = pmrem.fromScene(room, 0.04).texture;
      room.dispose(); // the generated room's own geometry/materials
      pmrem.dispose();
      reg.texture(env);
      scene.environment = env;
      scene.environmentIntensity = 0.35;
      const hemi = new THREE.HemisphereLight(0xffffff, 0x2a2024, 0.45);
      reg.bind(hemi, 'lightWarm');
      const spot = new THREE.SpotLight(0xffffff, 14, 6, 0.85, 0.65, 2);
      reg.bind(spot, 'lightWarm');
      spot.position.set(0, 2.25, -0.9);
      spot.target.position.set(0, 0.7, -0.9);
      spot.castShadow = true;
      spot.shadow.mapSize.set(1024, 1024);
      // the lamp's shadow is the moving one (box and hands over the table): it updates every frame, but its
      // frustum is narrowed to the table (focus) and only table-area objects cast into it
      spot.shadow.focus = 0.45;
      spot.shadow.camera.layers.set(SHADOW_LAYERS.table);
      spot.shadow.bias = -0.0004;
      spot.shadow.normalBias = 0.01;
      spot.shadow.radius = 4;
      const sun = new THREE.DirectionalLight(0xd6e2ff, 1.6);
      sun.position.set(4, 3.4, -0.4);
      sun.target.position.set(0, 0.5, -0.6);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      const s = sun.shadow.camera as THREE.OrthographicCamera;
      s.left = -2.6; s.right = 2.6; s.top = 2.6; s.bottom = -2.6; s.near = 0.5; s.far = 9;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
      // the window light's shadow only shows the static room: rendered once, then reused (Stage 1 rendered
      // both shadow maps every frame: 149 of 192 draw calls in the close view were shadow passes)
      sun.shadow.camera.layers.set(SHADOW_LAYERS.static);
      sun.shadow.autoUpdate = false;
      sun.shadow.needsUpdate = true;
      const fill = new THREE.PointLight(0xffffff, 1.2, 5, 2);
      reg.bind(fill, 'lightWarm');
      fill.position.set(-1.2, 1.9, 1.2);
      scene.add(hemi, spot, spot.target, sun, sun.target, fill);
    },
    decal: 'subtle',
  };
}
