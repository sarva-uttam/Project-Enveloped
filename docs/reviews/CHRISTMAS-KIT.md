# Stage 2 pass 2 — Christmas environment and decoration kit

Status: **implemented and checked on desktop headless Chromium (emulated viewports, software renderer). Awaiting owner visual review. Samsung S24 Ultra testing pending.**

Branch `feature/christmas-kit`, based on the approved Stage 2 pass 1 (`feature/stage2-hands-objects` @ `01d4841`). Evidence generated 13 November 2026 against the production review build by `node e2e/kit.mjs` (raw data: [christmas-kit/results.json](christmas-kit/results.json)); regression of the approved journeys by `e2e/review.mjs` (checks only: [christmas-kit/regression/results-checks.json](christmas-kit/regression/results-checks.json)).

Direction (owner): detailed stylised 3D; warm and welcoming — walnut and natural wood, deep evergreen, burgundy with restrained red, warm ivory, antique brass and gold, amber light; greens and reds as deliberate accents. The test room remains a temporary fixture. **The vignette below is a review proposal for the kit; its floor plan and cameras do not establish the customer template.** The final layout, camera sequence and central interaction await owner approval.

## Review links

Dev server (`npm run dev`); the same paths work on the review build at `http://127.0.0.1:4173/`.

| What | Link |
|---|---|
| Assembled Christmas vignette | http://127.0.0.1:5173/kit.html?view=vignette |
| Individual component review | http://127.0.0.1:5173/kit.html?view=component&c=tree (choose any component in the panel; `c=` id, `&v=` variant) |
| Top-down layout | http://127.0.0.1:5173/kit.html?view=top |
| Door states | http://127.0.0.1:5173/kit.html?view=door&state=0 · `state=0.5` · `state=1` |
| Close views | http://127.0.0.1:5173/kit.html?view=close&c=foliage (also `gifts`, `wood`, `fabric`, `trim`) |
| Lighting comparison | add `&light=evening`, `&light=neutral`, `&light=night` |
| Palettes | add `&palette=christmas-evergreen` (default here), `marigold-dusk`, `ivory-walnut` |
| Preserved box journey | http://127.0.0.1:5173/?t=detailed (diagnostics: http://127.0.0.1:5173/dev.html?t=detailed) |
| Preserved lantern journey | http://127.0.0.1:5173/?t=detailed&prop=lantern |

On a desktop the kit route keeps the 384 × 832 portrait stage centred and scaled to fit, with the review panel (views, component list, variants, door state, lighting, palette, orbit and marker toggles, live cost figures) beside it. On a phone the stage fills the screen and the panel is a collapsed **Review** drawer inside it. Orbit (`&orbit=1`), top-down and `&frame=wide` are explicit development views.

![Desktop window: portrait stage with the review panel beside it](christmas-kit/desktop-kit-1440x900.png)

## Conventions (every component)

- Metres, +y up. Origin at the base centre on its support (floor, tabletop, wall face) unless stated. Front faces +z.
- Wall-mounted pieces: back on z = 0, extending toward +z. Walls: length along x, centre plane z = 0, room face +z; doors and windows are built for such a wall.
- Each component (`src/christmas/types.ts`) has an id, label, plain-language dimensions, default dimensions with named variants, the palette slots its materials use, and anchors of kind `support` (surface + usable size), `attach`, `hang` or `clear` (kept free for a future hand interaction).
- Resource ownership: a component is built with the scene's `Kit`; every geometry, material and texture is tracked by that scene's `Registry` and released when the scene is disposed (component/view switches rebuild the scene). Instanced meshes are disposed explicitly. Only CPU-side pattern images are cached between scenes.
- Developer components only: the owner and Claude assemble them; customers never place or edit them. Palettes (material slots) are the only customer-facing variation.

## Component inventory

| Id | Component | Dimensions and orientation (defaults) | Variants | Anchors | Palette slots | Source |
|---|---|---|---|---|---|---|
| `floor` | Floor section | Plank slab w × d 2.4 × 2.0 m, 30 mm, top at y = 0, boards along x | small 1.2 × 1.2, long 3.6 × 1.6 | surface (support) | floor | `architecture.ts` |
| `wall` | Wall section | 2.0 × 2.6 m, 140 mm thick; skirting 120 mm and dado rail at 0.9 m on the room face; openings are real gaps (`wallPieces`) | short 1.0, tall 3.0 | room face (attach) | wall, wallTrim | `architecture.ts` |
| `corner` | Wall corner | L of 1.2 m and 1.0 m walls; one wall covers the outside corner, the other butts its room face; trim meets in the inside corner | — | inside corner | wall, wallTrim | `architecture.ts` |
| `trim` | Skirting and rail | Skirting 120 × 16 mm, rail 45 × 18 mm at 0.9 m; back on z = 0 | length | back (attach) | wallTrim | `architecture.ts` |
| `doorway` | Doorway with hinged door | Opening 0.86 × 2.05 m: walnut linings, stop beads, 75 mm architraves both faces, four-panel 42 mm walnut leaf hinged on the left at the room-side hinge corner, 3 mm gaps, brass hinges and knobs; opens 0–90° into the room | wide 0.96, tall 2.15 | wreath hook (hang, moves with the leaf), threshold (clear) | wall, wallTrim, tableWood, metal | `architecture.ts` |
| `window` | Window, frame and sill | Opening 1.0 × 1.1 m, sill 0.95 m: reveals, 50 mm frame, 2 × 3 glazing bars, glass, 55 mm room sill, exterior sill | narrow 0.7, low sill 0.75 | sill (support) | wall, wallTrim, tableWood | `architecture.ts` |
| `ceiling` | Ceiling with beams | Plaster ceiling at 2.6 m, three walnut beams 120 × 170 mm set into it | beam count, beam length | underside (hang) | wall, tableWood | `architecture.ts` |
| `console` | Console table | 1.10 × 0.40 × 0.80 m walnut, rounded 35 mm top, apron with drawer and brass pull, 50 mm square legs, lower shelf at 0.18 m; back edge on z = −d/2 | narrow 0.9, deep 0.48 | top (support 1.06 × 0.36), **interactionZone (clear 0.36 × 0.30, centre)**, topLeft / topRight, lowerShelf | tableWood, metal | `furniture.ts` |
| `pedestal` | Display pedestal | 0.95 m, 0.32 m square cap with an evergreen cloth inset and brass band, 12-sided column, stepped plinth | low 0.7, wide cap 0.4 | top (support 0.27 × 0.27) | tableWood, tableCloth, metal | `furniture.ts` |
| `mantel` | Mantel shelf | 1.20 × 0.20 m walnut board, 45 mm, top at 1.25 m, two corbels, moulded edge; back on z = 0 | short 0.8, low 1.05 | top (support), garlandL / garlandR (attach, brass hooks) | tableWood, metal | `furniture.ts` |
| `tree` | Christmas tree | 1.9 m to the star, base radius 0.62 m (0.56 in the vignette): stand with brass band, trunk, dark inner mass, 14 whorls of instanced fronds (main, three side pairs, tip spray), baubles hung from branch tips, bulbs on top of branches, brass star, one shared glow light | small 1.4 m, bare (no baubles/lights) | giftsFront / giftsLeft / giftsRight (floor support), star | foliage, tableWood, metal, berry, card, bulb | `tree.ts` |
| `wreath` | Door wreath | Ø 0.46 m: three rows of fronds swept round a recessed ring, berry clusters, burgundy bow; back on z = 0 | small Ø 0.34 | hook (hang) | foliage, berry | `greenery.ts` |
| `garland` | Greenery garland | 0.8 m section along x, ~0.13 m thick, optional sag; tiles without a seam (frond pattern period 8, first/last half a spacing in) | swag 1.0 m / 0.12 m sag, short 0.4 m | endL / endR (attach) | foliage, berry | `greenery.ts` |
| `baubles` | Baubles (three finishes) | Radius 26–42 mm: antique brass (polished), burgundy satin, ivory matte; brass cap and thread; display rail | radius | hanging points | metal, berry, card | `decor.ts`, `tree.ts` |
| `lights` | Warm string lights | 1.0 m fine dark wire, 60 mm sag, amber bulbs every 100 mm (emissive, no light per bulb) | tight sag, dense 70 mm | endL / endR (attach) | bulb, foliage | `decor.ts` |
| `gifts` | Wrapped gifts | tall 16×26×16 cm, flat 32×9×24, cube 20, small 12×10×12 (no bow), long 42×12×14; lid with 4 mm overhang and rim; ribbon 2 mm thick; restrained two-loop bow | five proportions; papers and ribbons by slot | top of each (support) | giftA, giftB, card, berry, metal | `decor.ts` |
| `candle` | Brass candlestick | Turned brass 0.17 m with drip pan, ivory taper 0.16 m, flame with the accepted fixed colour and flicker | short taper 0.10 | base (support) | metal, card | `decor.ts` |
| `lantern` | Lantern (approved prop) | The approved Stage 2 lantern used as decoration (accepted flame behaviour); the interaction stays on the lantern journey | lit / unlit | handleTop (hang) | accent, card | `decor.ts`, `props/lantern.ts` |

Static gifts need no new hand animation in this pass. The approved interactive invitation box is reused in the vignette on the console's clear interaction zone.

## Materials and palette slots

All kit materials are palette-slot bindings made through the existing material system (`src/christmas/materials.ts`), recoloured in place on palette change, with texture repeats given in world units (plaster 1.4 m, planks 0.9 m, wood grain 0.5 m, cloth 0.13 m per tile):

| Material | Slot | Character |
|---|---|---|
| Plaster walls / ceiling | wall | matte (0.92–0.95), faint relief |
| Walnut joinery and furniture | tableWood | wood grain, roughness 0.55; 1024 px on tabletops and the door leaf |
| Trim | wallTrim | finer grain, 0.5 |
| Floor boards | floor | planks, 0.62 |
| Antique brass | metal | brushed pattern, metalness 0.85, roughness 0.26–0.40 |
| Evergreen needles | foliage | new `needles` pattern, double-sided, roughness 0.86; dark inner mass at 45 % |
| Ivory (candle, card, baubles) | card | paper tooth, matte |
| Burgundy accents (berries, bow, baubles) | berry | satin paint |
| Gift papers | giftA, giftB, card, berry | paper tooth, 0.78 |
| Ribbons | berry, metal, card | satin weave |
| Bulbs | bulb | emissive amber, intensity set by the lighting preset |
| Glass | — | transparent (16–18 %), no depth write, no shadows |

New palette slots (added to every palette): `foliage`, `metal`, `berry`, `giftA`, `giftB`, `bulb`. A Christmas test palette **"Evergreen & brass"** (`christmas-evergreen`, kit route only, pending approval) uses walnut `#4e3020`, trim `#5b3a26`, ivory walls `#e6dac4`, evergreen foliage `#2f5a3e` and runner/cloth `#2c4636`, burgundy `#7a1f2b`, antique brass `#b08a48`, amber bulbs `#ffbf6a`, key light `#ffd6a0`. The two approved test palettes received matching values for the new slots.

## Lighting

One fixed light set for every preset (switching changes intensities and colours only, so no shader recompiles — checked): room-environment image light, hemisphere, one warm ceiling spot (the only shadow caster, 1024 px, static: re-rendered only when something moves), a dim window light, and one shared warm fill bound to the bulb colour. Bulbs are emissive and controlled per preset; the tree adds one internal glow light (no shadows), not one per bulb.

| Preset | Purpose |
|---|---|
| evening (default) | warm interior; amber key and fill, dim cool window |
| neutral | white key and bright window for judging materials and colour |
| night | bulbs and candle carry the scene |

## Evidence

Emulated portrait 384 × 832 CSS px at DPR 2 (768 × 1664 render), Detailed 3D, evening light and the Evergreen & brass palette unless named.

| Vignette — evening | Neutral | Night | Ivory & walnut palette |
|---|---|---|---|
| ![](christmas-kit/vignette-evening.jpg) | ![](christmas-kit/vignette-neutral.jpg) | ![](christmas-kit/vignette-night.jpg) | ![](christmas-kit/vignette-ivory-walnut.jpg) |

| Top-down (names, anchors: green support, blue attach, amber hang, dashed red clear) | Door closed | Door half-open | Door open |
|---|---|---|---|
| ![](christmas-kit/top-down.jpg) | ![](christmas-kit/door-closed.jpg) | ![](christmas-kit/door-half.jpg) | ![](christmas-kit/door-open.jpg) |

| Close: foliage | Close: gifts | Close: wood | Close: fabric | Close: trim |
|---|---|---|---|---|
| ![](christmas-kit/close-foliage.jpg) | ![](christmas-kit/close-gifts.jpg) | ![](christmas-kit/close-wood.jpg) | ![](christmas-kit/close-fabric.jpg) | ![](christmas-kit/close-trim.jpg) |

Individual components (with anchor markers): [floor](christmas-kit/component-floor.jpg) · [wall](christmas-kit/component-wall.jpg) · [corner](christmas-kit/component-corner.jpg) · [trim](christmas-kit/component-trim.jpg) · [doorway](christmas-kit/component-doorway.jpg) · [window](christmas-kit/component-window.jpg) · [ceiling](christmas-kit/component-ceiling.jpg) · [console](christmas-kit/component-console.jpg) · [pedestal](christmas-kit/component-pedestal.jpg) · [mantel](christmas-kit/component-mantel.jpg) · [tree](christmas-kit/component-tree.jpg) · [wreath](christmas-kit/component-wreath.jpg) · [garland](christmas-kit/component-garland.jpg) · [baubles](christmas-kit/component-baubles.jpg) · [lights](christmas-kit/component-lights.jpg) · [gifts](christmas-kit/component-gifts.jpg) · [candle](christmas-kit/component-candle.jpg) · [lantern](christmas-kit/component-lantern.jpg).

## Measurements

Environment: headless Chromium 156.0.8078.4; WebGL renderer `ANGLE … SwiftShader` — a **CPU rasteriser**; emulated 384 × 832 at DPR 2 (render 768 × 1664). Draw calls and triangles are exact; times are only comparable with each other and **say nothing about the phone**. "Main pass" = what a normal frame draws (the shadow is static); "shadow pass" = the extra pass when the static shadow is re-rendered (on build, door change or view change).

| View | Main pass: calls / triangles | Shadow pass (on change): calls / triangles | GPU geometries / textures / programs | Software ms per frame |
|---|---|---|---|---:|
| Vignette | 175 / 165,584 | 221 / 156,598 | 216 / 39 / 11 | 771 |
| Top-down | 237 / 182,966 | 218 / 155,698 | 218 / 41 / 11 | 502 |
| Door (open) | 78 / 20,676 | 154 / 138,094 | 139 / 36 / 11 | 381 |
| Close: foliage | 44 / 122,646 | 167 / 141,514 | 172 / 33 / 11 | 1,771 |

- **Foliage:** 1,673 instanced fronds (tree, wreath, garland), 48 triangles each = 80,304 triangles in 3 draw calls (one InstancedMesh each). Opaque double-sided geometry: no alpha cards, so no sorting or alpha-test overdraw. Foliage is about half of the vignette's triangles; the close foliage view is the slowest in software (large overlapping foliage area on screen — overdraw of opaque layers is the real cost there).
- **Transparency:** 5 transparent meshes (window glass, lantern panes), drawn after the opaque pass, no shadows.
- **Instancing:** fronds, baubles (one mesh per finish), bauble caps/threads and bulbs are instanced; architecture and furniture are individual meshes sharing cached materials. Draw calls are dominated by the many small trim/furniture/gift parts (≈ 175 in the vignette); merging static pieces per material is the obvious next step if the phone shows CPU-bound frames.
- **Textures:** 38 generated images, 13.1 megapixels, ≈ 67 MB of GPU memory with mipmaps (close-up surfaces at 512–1024 px plus normal and roughness maps). This is the largest phone risk in the kit; see refinements.
- **Loading:** no new downloaded assets. Kit route JavaScript 17.6 kB gzip (48 kB) plus the shared three.js chunk 169 kB gzip; navigation to the first rendered vignette frame 7.5 s in this software environment, of which the scene build (texture generation, shader compile, first shadow) is ≈ 2.3 s; rebuilding a view with cached images takes 0.3–0.5 s.
- **Resources:** switching through all 18 components and back, and rebuilding the same view repeatedly, return to the same GPU geometry and texture counts (checked). Two leaks were found and fixed: the generated room environment's own scene and its render target were not disposed (one geometry and one texture per rebuild; also fixed in the Detailed 3D treatment).

No approved graphics setting was lowered. The pixel-ratio cap stays at 2.

## Checks

| Check | Result |
|---|---|
| `npm run typecheck`, `npm run build`, `npm run build:review` | Pass |
| `npm test` — 34 unit tests (30 existing + 4 new: door leaf clears every frame part, stop and the wall at every 1 % of the swing for two door widths; closed leaf centred with 3 mm gaps and open at 90° on the hinge side; wall pieces cover the wall exactly except openings, without overlap; frond geometry size and seeded repeatability) | 34/34 pass |
| Kit browser checks (`e2e/kit.mjs`, review build, emulated viewports) | **14/14 pass, 0 page errors** |
| · all 18 components build alone with anchors and meshes; 10 dimensional variants build | Pass ×2 |
| · switching through every component and back returns to the same GPU geometry/texture counts | Pass |
| · placed objects rest on their anchors (base and lowest point within 1 mm, inside the anchor area): gifts on the floor, invitation box, candlestick and gift on the console, lantern on the pedestal | Pass |
| · free-standing items do not intersect (gifts, tree stand, pedestal, console) and stay inside the room | Pass |
| · the console's interaction zone holds only the invitation box | Pass |
| · no coplanar, same-facing, overlapping faces between axis-aligned box meshes in the vignette (flicker risk) | Pass (it first found architrave/head, crossing glazing bars, gift ribbon bands, bow tails, the approved box's base/walls and ribbons; all fixed) |
| · palette change recolours foliage and walls in place (same scene, same geometry count) | Pass |
| · lighting presets switch without new shader programs | Pass |
| · door 0–90° from the hinge edge into the room; the wreath moves with the leaf | Pass |
| · rebuilding the review keeps GPU geometry/texture counts stable | Pass |
| · desktop: centred 384 × 832 portrait, panel beside it; phone: stage fills, panel is a collapsed drawer | Pass ×2 |
| · kit route without WebGL (**simulated**) shows a readable error | Pass |
| Regression: `e2e/review.mjs` checks on the main page (box and lantern journeys, portrait desktop, phones, ownership/support, motion continuity, framing, pause/hidden tab, replay, taps, switching, failure fallback) | **32/32 pass, 0 page errors** |

The approved box prop received two geometry corrections from the flicker check (base 1 mm inside the walls, walls 1 mm above the base, one ribbon band 1 mm proud); its grips, hands and choreography are unchanged and the regression checks pass.

## Known limitations

- **No physical phone result.** All views are emulated; all timings are software-rendered.
- **Foliage up close** reads as stylised serrated sprays rather than individual needles; at the vignette distance it reads as a layered fir. Alpha-tested needle cards would look finer at the closest views at the cost of overdraw.
- **Texture memory** (≈ 67 MB) is high for a phone and should be measured on the S24 Ultra.
- The night preset tints the ceiling warm; the evening preset still shows a soft warm pool behind the shelf.
- The pedestal column's grain runs round the column (a turned look) rather than along it.
- The garland is a straight or gently sagging section; corner turns and multi-section swags are not built. String lights are a separate draped section, not threaded through the garland.
- Window glass shows the night sky colour only; there is no exterior.
- Gift ribbons are thin boxes (no fabric folds); bows are two loops and a knot.
- The hinged door's swing is set from the review panel; no hand interaction opens it.
- Component inspection views frame each piece automatically and are not art-directed.

## Suggested refinements before template assembly

1. **Tree foliage**: decide between the current geometry fronds and alpha-tested needle cards for close shots after the owner sees both at the template's camera distance; add a little more variation in the top third.
2. **Texture budget**: share close-up texture sets across the walnut pieces and drop roughness maps where the material is uniform, before phone testing; measure on the S24 Ultra.
3. **Draw calls**: merge static joinery and trim per material once the template layout is fixed.
4. **Garland and lights**: thread a bulb line through the garland and add a corner/end piece once the mantel or doorway placement is chosen.
5. **Lighting**: tune the warm pool and ceiling tint against the chosen template camera; decide whether the window shows an exterior.
6. **Gifts**: soften ribbon edges and give the bows more shape for the gift that becomes the central interaction, if it is a gift.

The owner's decisions next: the first Christmas template's setting, camera journey and central interaction.
