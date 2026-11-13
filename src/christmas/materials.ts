// Shared Christmas kit materials. Every material is a palette-slot binding made through the scene's Kit
// (tracked for disposal, recoloured in place on palette change). Texture repeats are passed per surface
// in world units (metres per tile) so grain and weave keep one scale across components.
//
// Light response by family (refinement pass): brass/champagne/copper are fully metallic with low
// roughness (clear highlights from the warm environment map); glossy baubles are smooth dielectrics;
// ribbon is satin (sheen); walnut is lightly polished; paper is semi-matte; fabric, foliage and plaster are
// matte. Environment reflection strength per family is set by KitLighting (envWeight below).
import * as THREE from 'three';
import type { Kit } from '../scene/kit';
import type { Slot } from '../render/registry';
import { patternTextures, maskTexture, type Mask } from '../render/textures';

/** Metres per texture tile. */
export const TILE = { plaster: 1.4, plank: 0.9, wood: 0.5, cloth: 0.13, paper: 0.25 } as const;

const rep = (w: number, h: number, tile: number): [number, number] => [Math.max(0.25, w / tile), Math.max(0.25, h / tile)];

/** Environment-reflection weight for a material (multiplied by the lighting preset's environment level):
 *  metals and glossy surfaces reflect the warm room strongly, matte surfaces barely. */
export function envWeight(m: THREE.MeshStandardMaterial): number {
  if (m.metalness > 0.5) return 2.2;
  if (m.roughness < 0.3) return 1.4;
  if (m.roughness < 0.5) return 0.9;
  return 0.5;
}

/** Per-kit cache for materials made here directly (satin, multi-colour paper). */
const own = new WeakMap<Kit, Map<string, THREE.Material>>();
function cached<T extends THREE.Material>(kit: Kit, key: string, make: () => T): T {
  let m = own.get(kit);
  if (!m) own.set(kit, (m = new Map()));
  const hit = m.get(key);
  if (hit) return hit as T;
  const made = make();
  m.set(key, made);
  return made;
}

/** Normal + roughness maps of a grey pattern, for materials built here. */
function relief(kit: Kit, pattern: 'fabric' | 'paper', repeat: [number, number]) {
  const tx = kit.t.textures!;
  const size = Math.max(tx.size * 2, kit.opts.patternSize?.[pattern] ?? 0);
  return patternTextures(pattern, { size, nearest: tx.nearest, normals: tx.normals, repeat, normalStrength: kit.opts.sharedNormals ? 1 : 0.8 });
}

export function kitMaterials(kit: Kit) {
  const reg = kit.reg;
  return {
    /** Cranberry panel field (painted, softly satin): the dominant wall colour of the reference pass. */
    panel: (w: number, h: number) => kit.mat({ slot: 'panel', pattern: 'paint', repeat: rep(w, h, TILE.plaster), roughness: 0.62, bump: 0.5 }),
    plaster: (w: number, h: number) => kit.mat({ slot: 'wall', pattern: 'plaster', repeat: rep(w, h, TILE.plaster), roughness: 0.92, bump: 0.8 }),
    /** Walnut joinery (frames, trim, furniture): lightly polished. */
    walnut: (w = 0.5, h = 0.5, close = 2) => kit.mat({ slot: 'tableWood', pattern: 'wood', repeat: rep(w, h, TILE.wood), roughness: 0.4, bump: 0.6, close }),
    /** Lighter natural wood (floor boards). */
    floor: (w: number, d: number) => kit.mat({ slot: 'floor', pattern: 'planks', repeat: rep(w, d, TILE.plank), roughness: 0.55, bump: 0.7, close: 4 }),
    /** Trim: wood in the trim colour, finer grain. */
    trim: (w = 0.5) => kit.mat({ slot: 'wallTrim', pattern: 'wood', repeat: rep(w, 0.2, TILE.wood), roughness: 0.45, bump: 0.4, close: 2 }),
    /** Ceiling plaster, a step darker than the walls (the room's upper corners recede). */
    ceiling: (w: number, d: number) => kit.mat({ slot: 'wall', pattern: 'plaster', repeat: rep(w, d, TILE.plaster), tint: 0.78, roughness: 0.95 }),
    /** Antique brass / gold: fully metallic, clear highlights. */
    brass: (rough = 0.26) => kit.mat({ slot: 'metal', pattern: 'brushed', roughness: rough, metalness: 1, close: 2 }),
    /** Pale champagne gold and copper accents (small amounts). */
    champagne: (rough = 0.24) => kit.mat({ slot: 'champagne', pattern: 'brushed', roughness: rough, metalness: 1, close: 2 }),
    copper: (rough = 0.28) => kit.mat({ slot: 'copper', pattern: 'brushed', roughness: rough, metalness: 1, close: 2 }),
    ivory: (rough = 0.62) => kit.mat({ slot: 'card', pattern: 'paper', roughness: rough, close: 2 }),
    evergreenCloth: (w = 0.5, h = 0.5) => kit.mat({ slot: 'tableCloth', pattern: 'fabric', repeat: rep(w, h, TILE.cloth), roughness: 0.95, bump: 1, close: 2 }),
    /** Evergreen needles (double-sided fronds): matte. */
    foliage: () => kit.mat({ slot: 'foliage', pattern: 'needles', roughness: 0.88, bump: 1.0, side: THREE.DoubleSide, close: 2 }),
    /** Dark inner foliage mass (fills gaps behind the fronds; no texture needed). */
    foliageCore: () => kit.mat({ slot: 'foliage', tint: 0.4, roughness: 1 }),
    /** Tree's inner mass: needle texture at a darker tone (foliage in its own shade). */
    foliageMass: () => kit.mat({ slot: 'foliage', pattern: 'needles', repeat: [6, 5], tint: 0.55, roughness: 0.95, bump: 1, side: THREE.DoubleSide }),
    bark: () => kit.mat({ slot: 'tableWood', pattern: 'wood', tint: 0.7, repeat: [1, 3], roughness: 0.9, bump: 1.2 }),
    /** Cranberry: glossy (berries, glossy baubles) by default. */
    berry: (rough = 0.2, metal = 0) => kit.mat({ slot: 'berry', pattern: 'paint', roughness: rough, metalness: metal }),
    /** Satin ribbon: a soft sheen across the weave (physical sheen), metallic for the gold slot. */
    ribbon: (slot: 'berry' | 'metal' | 'card' | 'champagne' | 'copper' = 'berry') => cached(kit, `satin:${slot}`, () => {
      const metal = slot === 'metal' || slot === 'champagne' || slot === 'copper';
      const r = relief(kit, 'fabric', [0.5, 4]);
      const m = reg.material(new THREE.MeshPhysicalMaterial({
        map: r.map, normalMap: r.normal ?? null, roughnessMap: r.rough ?? null, normalScale: new THREE.Vector2(0.3, 0.3),
        roughness: metal ? 0.3 : 0.36, metalness: metal ? 0.9 : 0, sheen: metal ? 0 : 0.9, sheenRoughness: 0.32, sheenColor: new THREE.Color(0xfff0e0),
      }));
      reg.bind(m, slot, kit.opts.normalizeMaps ? 1 / r.meanLinear : 1);
      m.userData.pattern = 'fabric';
      return m;
    }),
    /** Burgundy velvet (runners, bows, tree skirt): matte pile that brightens at grazing angles (physical
     *  sheen) instead of a specular highlight; deep where it faces the light. */
    velvet: () => cached(kit, 'velvet', () => {
      const r = relief(kit, 'fabric', [3, 3]);
      const m = reg.material(new THREE.MeshPhysicalMaterial({
        map: r.map, normalMap: r.normal ?? null, normalScale: new THREE.Vector2(0.25, 0.25),
        roughness: 0.9, metalness: 0, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(),
      }));
      reg.bind(m, 'velvet', kit.opts.normalizeMaps ? 1 / r.meanLinear : 1);
      m.userData.pattern = 'fabric';
      reg.onPalette((p) => m.sheenColor.set(p.velvet).multiplyScalar(1.8).lerp(new THREE.Color(0xffd0c8), 0.12));
      return m;
    }),
    /** Plain wrapping paper (semi-matte, restrained texture). */
    paper: (slot: 'giftA' | 'giftB' | 'card' | 'berry') => kit.mat({ slot, pattern: 'paper', roughness: 0.62, bump: 0.6, close: 2 }),
    /** Patterned wrapping paper / textile: base slot plus up to two palette colours drawn by a mask (the
     *  third is a glossier metallic foil, e.g. gold stripes). One shared shader program for all of them. */
    wrap: (base: Slot, second: Slot, third: Slot, mask: Mask, repeat: [number, number] = [1, 1], o: WrapOpts = {}) =>
      cached(kit, `wrap:${base}:${second}:${third}:${mask}:${repeat.join('x')}:${JSON.stringify(o)}`, () => multiTone(kit, base, second, third, mask, repeat, o)),
    /** Small warm bulbs: emissive pale gold (bound to the palette's bulb slot), tone-mapped, controlled. */
    bulb: (r = reg) => {
      const m = r.material(new THREE.MeshStandardMaterial({ color: 0x2a1a08, emissiveIntensity: 2.4, roughness: 0.3 }));
      r.bind(m, 'bulb', 1, 'emissive');
      return m;
    },
    /** Window glass (transparent, no depth write, no shadows). */
    glass: () => reg.material(new THREE.MeshStandardMaterial({ color: 0xdde8ee, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false })),
  };
}
export type KitMaterials = ReturnType<typeof kitMaterials>;

/** Multi-colour surface: the mask's red and green channels blend the second and third palette colours over
 *  the base; the third may be metallic foil. Blue carries surface detail. */
export interface WrapOpts {
  rough?: number; foilRough?: number; foilMetal?: number; relief?: 'paper' | 'fabric';
  /** Velvet pile (physical sheen) instead of paper/woven: runner and tree skirt. */
  velvet?: boolean;
  /** Drawn masks: image height / width (the surface's proportions) and width in pixels. */
  aspect?: number; size?: number;
}

function multiTone(kit: Kit, base: Slot, second: Slot, third: Slot, mask: Mask, repeat: [number, number], o: WrapOpts): THREE.MeshStandardMaterial {
  const reg = kit.reg;
  const tx = kit.t.textures!;
  const r = relief(kit, o.relief ?? 'paper', [repeat[0] * 2, repeat[1] * 2]);
  // drawn masks are one picture across a whole surface (rug 1024 px across ~1.9 m in the foreground, runner
  // and skirt 512 px); wrapping papers tile 1-4 times across a gift, so 256 px per tile already gives more
  // texels than screen pixels at the closest view
  const map = reg.texture(maskTexture(mask, o.size ?? tx.size, repeat, o.aspect ?? 1));
  const params = { map, normalMap: r.normal ?? null, roughnessMap: r.rough ?? null, normalScale: new THREE.Vector2(0.35, 0.35), roughness: o.rough ?? 0.62, metalness: 0 };
  const m = reg.material(o.velvet
    ? new THREE.MeshPhysicalMaterial({ ...params, normalScale: new THREE.Vector2(0.22, 0.22), roughness: o.rough ?? 0.9, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color() })
    : new THREE.MeshStandardMaterial(params));
  if (o.velvet) reg.onPalette((p) => (m as THREE.MeshPhysicalMaterial).sheenColor.set(p[base]).multiplyScalar(1.8).lerp(new THREE.Color(0xffd0c8), 0.12));
  const u = { toneB: { value: new THREE.Color() }, toneC: { value: new THREE.Color() }, foilRough: { value: o.foilRough ?? 0.3 }, foilMetal: { value: o.foilMetal ?? 0.9 } };
  reg.bind(m, base);
  reg.onPalette((p) => { u.toneB.value.set(p[second]); u.toneC.value.set(p[third]); });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform vec3 toneB;\nuniform vec3 toneC;\nuniform float foilRough;\nuniform float foilMetal;')
      .replace('#include <map_fragment>', 'vec4 toneMask = texture2D( map, vMapUv );\ndiffuseColor.rgb = mix( mix( diffuseColor.rgb, toneB, toneMask.r ), toneC, toneMask.g ) * toneMask.b;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix( metalnessFactor, foilMetal, toneMask.g );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, foilRough, toneMask.g );');
  };
  m.customProgramCacheKey = () => 'christmas-multitone';
  m.userData.multiTone = { base, second, third, mask };
  return m;
}
