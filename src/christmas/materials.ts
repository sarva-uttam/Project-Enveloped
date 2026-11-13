// Shared Christmas kit materials. Every material is a palette-slot binding made through the scene's Kit
// (tracked for disposal, recoloured in place on palette change). Texture repeats are passed per surface
// in world units (metres per tile) so grain and weave keep one scale across components.
import * as THREE from 'three';
import type { Kit } from '../scene/kit';

/** Metres per texture tile. */
export const TILE = { plaster: 1.4, plank: 0.9, wood: 0.5, cloth: 0.13, paper: 0.25 } as const;

const rep = (w: number, h: number, tile: number): [number, number] => [Math.max(0.25, w / tile), Math.max(0.25, h / tile)];

export function kitMaterials(kit: Kit) {
  return {
    plaster: (w: number, h: number) => kit.mat({ slot: 'wall', pattern: 'plaster', repeat: rep(w, h, TILE.plaster), roughness: 0.92, bump: 0.8 }),
    /** Walnut joinery (frames, trim, furniture). */
    walnut: (w = 0.5, h = 0.5, close = 2) => kit.mat({ slot: 'tableWood', pattern: 'wood', repeat: rep(w, h, TILE.wood), roughness: 0.55, bump: 0.6, close }),
    /** Lighter natural wood (floor boards). */
    floor: (w: number, d: number) => kit.mat({ slot: 'floor', pattern: 'planks', repeat: rep(w, d, TILE.plank), roughness: 0.62, bump: 0.7, close: 4 }),
    /** Trim: wood in the trim colour, finer grain. */
    trim: (w = 0.5) => kit.mat({ slot: 'wallTrim', pattern: 'wood', repeat: rep(w, 0.2, TILE.wood), roughness: 0.5, bump: 0.4, close: 2 }),
    ceiling: (w: number, d: number) => kit.mat({ slot: 'wall', pattern: 'plaster', repeat: rep(w, d, TILE.plaster), tint: 0.93, roughness: 0.95 }),
    /** Antique brass / gold. */
    brass: (rough = 0.32) => kit.mat({ slot: 'metal', pattern: 'brushed', roughness: rough, metalness: 0.85, close: 2 }),
    ivory: (rough = 0.7) => kit.mat({ slot: 'card', pattern: 'paper', roughness: rough, close: 2 }),
    evergreenCloth: (w = 0.5, h = 0.5) => kit.mat({ slot: 'tableCloth', pattern: 'fabric', repeat: rep(w, h, TILE.cloth), roughness: 0.95, bump: 1, close: 2 }),
    /** Evergreen needles (double-sided fronds). */
    foliage: () => kit.mat({ slot: 'foliage', pattern: 'needles', roughness: 0.86, bump: 1.0, side: THREE.DoubleSide, close: 2 }),
    /** Dark inner foliage mass (fills gaps behind the fronds; no texture needed). */
    foliageCore: () => kit.mat({ slot: 'foliage', tint: 0.45, roughness: 1 }),
    bark: () => kit.mat({ slot: 'tableWood', pattern: 'wood', tint: 0.7, repeat: [1, 3], roughness: 0.9, bump: 1.2 }),
    berry: (rough = 0.35, metal = 0.25) => kit.mat({ slot: 'berry', pattern: 'paint', roughness: rough, metalness: metal }),
    /** Satin ribbon. */
    ribbon: (slot: 'berry' | 'metal' | 'card' = 'berry') => kit.mat({ slot, pattern: 'fabric', repeat: [0.5, 4], roughness: slot === 'metal' ? 0.4 : 0.5, metalness: slot === 'metal' ? 0.5 : 0, bump: 0.5, close: 2 }),
    paper: (slot: 'giftA' | 'giftB' | 'card' | 'berry') => kit.mat({ slot, pattern: 'paper', roughness: 0.78, bump: 0.8, close: 2 }),
    /** Small warm bulbs: emissive amber (bound to the palette's bulb slot), tone-mapped, controlled. */
    bulb: (reg = kit.reg) => {
      const m = reg.material(new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissiveIntensity: 2.4, roughness: 0.3 }));
      reg.bind(m, 'bulb', 1, 'emissive');
      return m;
    },
    /** Window glass (transparent, no depth write, no shadows). */
    glass: () => kit.reg.material(new THREE.MeshStandardMaterial({ color: 0xdde8ee, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false })),
  };
}
export type KitMaterials = ReturnType<typeof kitMaterials>;
