# Stage 2 pass 2 — Christmas environment and decoration kit

Status: **pass 2 implemented; colour, lighting and decoration refinement and the reference-image pass implemented and checked on desktop headless Chromium (emulated viewports, software renderer). Awaiting owner visual review. Physical phone testing is deferred by the owner and remains pending.** The Christmas camera/reveal demonstration built on this kit has its own report: [Christmas journey review](CHRISTMAS-JOURNEY.md).

The reference-image pass is described first ([below](#reference-pass-the-owners-christmas-room-image)), then the earlier refinement pass; the pass 2 sections after them describe the kit's contract, which is unchanged apart from the components the reference pass adds. Their measurement and check tables are kept as the pass 2 record; the current figures are in the refinement section. The capture files in `christmas-kit/` were regenerated for this pass.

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
| Close views | http://127.0.0.1:5173/kit.html?view=close&c=entrance (also `focal`, `foliage`, `gifts`, `wood`, `fabric`, `trim`, `invitation`) |
| New components (reference pass) | http://127.0.0.1:5173/kit.html?view=component&c=wallPanel · `c=treeSkirt` · `c=rug` · `c=console&v=runner` · `c=wreath` |
| Christmas camera/reveal demonstration | http://127.0.0.1:5173/christmas.html (see [the journey review](CHRISTMAS-JOURNEY.md)) |
| Light-source glow | add `&glow=halo` (default), `&glow=bloom`, `&glow=none` |
| Lighting comparison | add `&light=evening`, `&light=neutral`, `&light=night` |
| Palettes | add `&palette=christmas-luminous` (refinement and reference pass, default here), `christmas-evergreen` (pass 2), `marigold-dusk`, `ivory-walnut` |
| Preserved box journey | http://127.0.0.1:5173/?t=detailed (diagnostics: http://127.0.0.1:5173/dev.html?t=detailed) |
| Preserved lantern journey | http://127.0.0.1:5173/?t=detailed&prop=lantern |

On a desktop the kit route keeps the 384 × 832 portrait stage centred and scaled to fit, with the review panel (views, component list, variants, door state, lighting, palette, orbit and marker toggles, live cost figures) beside it. On a phone the stage fills the screen and the panel is a collapsed **Review** drawer inside it. Orbit (`&orbit=1`), top-down and `&frame=wide` are explicit development views.

![Desktop window: portrait stage with the review panel beside it](christmas-kit/desktop-kit-1440x900.png)


## Reference pass: the owner's Christmas room image

The owner directed this pass with an image of a decorated Christmas room. **The image was received and inspected.** Its qualities were translated into the existing stylised Detailed 3D kit as reusable components; the image itself is not used in the scene:

- substantial cranberry wall panels framed in walnut with restrained gold
- warm ivory architectural accents
- deep evergreen, with ruby and gold ornaments
- burgundy velvet with fine gold borders
- polished walnut
- greenery connecting the door, window and focal wall
- a full tree with gift clusters
- bright light centres with gentle amber halos
- a cool night view through the window

### Before and after (matched portrait captures)

All shots use cameras defined in `e2e/kit-compare.mjs`, at the same 384 × 832 CSS px portrait, DPR 2, with the evening preset (one neutral-light pair). "Before" is a build of `8917114`; "after" is this pass. Both use *Cranberry & gold evening* with halo glow. Files are in [christmas-kit/reference-pass/](christmas-kit/reference-pass/); raw figures are in `before.json` and `after.json`.

| | Before (`8917114`) | After |
|---|---|---|
| Vignette | ![](christmas-kit/reference-pass/before-vignette.jpg) | ![](christmas-kit/reference-pass/after-vignette.jpg) |
| Entrance (from the hall) | ![](christmas-kit/reference-pass/before-entrance.jpg) | ![](christmas-kit/reference-pass/after-entrance.jpg) |
| Console focal composition | ![](christmas-kit/reference-pass/before-focal.jpg) | ![](christmas-kit/reference-pass/after-focal.jpg) |
| Tree | ![](christmas-kit/reference-pass/before-tree.jpg) | ![](christmas-kit/reference-pass/after-tree.jpg) |
| Gifts and textiles | ![](christmas-kit/reference-pass/before-gifts.jpg) | ![](christmas-kit/reference-pass/after-gifts.jpg) |
| Invitation area | ![](christmas-kit/reference-pass/before-invitation.jpg) | ![](christmas-kit/reference-pass/after-invitation.jpg) |
| Doorway (room side) | ![](christmas-kit/reference-pass/before-doorway.jpg) | ![](christmas-kit/reference-pass/after-doorway.jpg) |
| Vignette, neutral light | ![](christmas-kit/reference-pass/before-vignette-neutral.jpg) | ![](christmas-kit/reference-pass/after-vignette-neutral.jpg) |

### Laptop-recording issues and what changed

| Issue | Change |
|---|---|
| Blank cream walls dominated | Framed cranberry panels (new `wallPanel`: walnut moulding, gold bead) above and below the dado rail on every wall. An ivory cornice and the strips between the panels keep ivory as an accent. |
| White glow patches round lights | Halos are now blended with a "screen" operation (overlaps can't sum past white). Each halo's size is capped at 3.2 % of the frame height, halos fade out inside 0.5 m of the camera, and centres are dimmer. Bulb emissive levels and the tree glow light are lowered, so foliage near the lights stays green. |
| Loud geometric rug | A quiet cranberry field, a slightly deeper border band between fine gold lines, a gold vine scroll and corner rosettes, drawn to the rug's own proportions. |
| Disconnected clusters | Ribbon and greenery repeat through the room: the same burgundy velvet bow on the garland corners, the wreaths and the tree (instanced). The velvet repeats on the runner and the tree skirt with matching gold borders. Gold and champagne baubles appear on both wreaths and the tree. |
| Weak console focus | The floating mantel shelf is replaced by a framed focal panel over the console carrying a 0.5 m wreath and a lit garland with velvet-bowed corners. Tall candlesticks flank a velvet runner, and the box rests on the runner in the clear zone. The mantel shelf stays in the kit. |

Other changes:

- **Tree:** filled out with 17 whorls (was 14), four side-frond pairs per branch, wider fronds and a ruffled, needle-textured inner mass. Burgundy velvet bows; ornaments balanced toward gold (5 of 8). The ivory bauble finish, which read grey-beige under evening light, is replaced by ruby. The star is two crossed extrusions, so it reads from the side.
- **Wreath:** now 108 fronds scaled by size, with five groups of berries, gold and champagne baubles and pine cones, and a velvet bow.
- **Night view:** a procedural night beyond the window: a sky with a moon glow and stars, snowy hills, and fir silhouettes with snow, on two planes for parallax. Restrained and cool.
- **Entrance hall:** a small hall outside the door for the opening shot. It has the door's hall-face wreath, framing greenery, two floor lanterns, a runner, narrow cranberry panels and a warm ceiling light (one added light, no shadows).
- **Palette:** slots `panel` and `velvet` added to every palette. *Cranberry & gold evening* with evening light and halo glow is the default review state, and the panel shows the active settings. The other palettes remain.

### Geometry and texture audit

`e2e/kit-audit.mjs` lists triangles per mesh. Before this pass the vignette had 344k triangles:

- **Ribbon bands:** each gift spent about 3,700 triangles on ribbon bands with 0.8 mm rounded corners, invisible at any viewing distance (51k in total). They are now plain boxes.
- **Bauble spheres:** 20 × 12 → 16 × 10 segments.
- **Bead garland:** beads 7 × 4 → 6 × 3.
- **Bulbs:** 8 × 5 → 6 × 4, under their halos; caps now open 5-sided.
- **Frond:** 48 → 40 triangles, a sub-pixel outline difference at portrait distances.

These savings pay for the fuller tree, the wreaths, the bows and the panels.

| Measure (same cameras) | Before (`8917114`) | After |
|---|---|---|
| Vignette draw calls / triangles | 133 / 343,968 | 154 / 325,558 |
| Static shadow pass (rendered once) | 93 calls / 188,514 tris | 99 calls / 174,394 tris |
| Tree view | 82 / 307,196 | 94 / 304,842 |
| Invitation view | 65 / 285,036 | 75 / 298,682 |
| Entrance view (from the hall) | 182 / 362,262 (no hall: the wall's back) | 257 / 356,264 |
| Estimated texture memory | 68.9 MB, 36 images | 75.1 MB, 41 images |
| Shader programs | 15 | 21 |
| Navigation → first frame (software) | 10.9 s | 13.6 s |
| Software ms per frame, vignette / tree / invitation | 1,401 / 1,632 / 725 | 1,683 / 2,167 / 809 |

What the cost figures show:

- **Triangles:** down 5 % in the vignette, although the room is now far fuller.
- **Draw calls:** up 16 %, from the panels, the night view, the hall and the velvet materials.
- **Textures:** up 6.2 MB. The new images are:
  - the rug mask (1024 × 674)
  - the runner mask (512 × 994)
  - the skirt mask (512 × 512)
  - the hall-runner mask (512 × 212)
  - the night view (512 × 416 sky and 768 × 624 firs)
- **Shader programs:** six more, from the velvet (physical sheen) variants, the night view and the tree's double-sided inner mass.
- **Software frame time:** up 10–35 %. The tree view is costliest: its large double-sided inner cone draws many pixels twice. Making it single-sided is the first optimisation to try.

These software timings compare the two builds on this machine only. No phone performance is claimed.

### Checks for this pass

- `e2e/kit.mjs`: 16 of 16, 0 page errors. All 24 components build, including the new `wallPanel` and `treeSkirt`, and every placed object rests on its anchor within 1 mm. Two checks were extended rather than relaxed:
  - each component must stay inside its own area, the room or the entrance hall
  - the door-swing check now covers the greenery on both faces of the doorway and every mesh the leaf carries, including the entrance wreath
- The first full run (`christmas-kit/results.json`, 13 of 16) found three real faults, now fixed. The final check results are in `christmas-kit/results-checks.json` (16 of 16). The kit captures in `christmas-kit/` come from that first run, from before the fixes moved the bowl 1 cm and shrank the skirt 2 cm in radius; the matched comparison and the journey captures come from the final build. The faults: the bauble bowl overhung its support area by 7 mm, the tree skirt crossed the back wall by 6 mm, and the clear-zone check had measured the whole panel group's bounds instead of each panel's.
- Unit tests: 44, including the panel parts' flicker rule and the arrival beat.
- The approved box and lantern journeys: 32 of 32.

### Remaining limitations

- Physical phone testing is deferred by the owner and still pending.
- Foliage remains stylised sprays up close.
- The velvet is a sheen approximation, not true pile.
- The drawn gold borders are flat colour, not embroidery relief.
- The door's wood grain stretches on the tall leaf.
- The panels are plain fields: the reference's gold corner ornaments are not drawn.
- Bow loops still read slightly as rings at small sizes.

## Refinement pass: colour, lighting and decoration

Owner direction: the kit read as dull and not abundant enough. Aim for a richly decorated, luminous Christmas evening while keeping the Detailed 3D treatment and the component structure. A Diwali image was named as the reference for richness, highlights, contrast, density and depth. **It was not attached to the task as received**, so I worked from those stated qualities alone.

### Before and after (matched portrait captures)

Every pair uses the same camera, the same 384 × 832 CSS px portrait at DPR 2 (768 × 1664 rendered), the vignette with the door closed and the evening preset. The neutral pair separates palette changes from lighting changes. The cameras are defined in `e2e/kit-compare.mjs`, not taken from either build, so both builds are photographed identically. "Before" is a build of `30eb9f4` with the *Evergreen & brass* palette. "After" is this pass with *Cranberry & gold evening* and halo glow.

| View | Before | After |
|---|---|---|
| Full vignette | ![](christmas-kit/refinement/before-vignette.jpg) | ![](christmas-kit/refinement/after-vignette.jpg) |
| Doorway | ![](christmas-kit/refinement/before-doorway.jpg) | ![](christmas-kit/refinement/after-doorway.jpg) |
| Tree and foliage | ![](christmas-kit/refinement/before-tree.jpg) | ![](christmas-kit/refinement/after-tree.jpg) |
| Gifts and textiles | ![](christmas-kit/refinement/before-gifts.jpg) | ![](christmas-kit/refinement/after-gifts.jpg) |
| Invitation interaction area | ![](christmas-kit/refinement/before-invitation.jpg) | ![](christmas-kit/refinement/after-invitation.jpg) |
| Neutral light (materials) | ![](christmas-kit/refinement/before-vignette-neutral.jpg) | ![](christmas-kit/refinement/after-vignette-neutral.jpg) |

More comparisons from the same cameras:

- `after-bloom-*` (bloom instead of halos)
- `after-noglow-*` (emissive bulbs only)
- `after-evergreen-palette-*` (the pass 2 palette under the new lighting and materials)
- in `christmas-kit/`: `vignette-night.jpg`, `vignette-bloom.jpg`, `vignette-ivory-walnut.jpg`

In the invitation view the mantel now sits 12 cm higher; see the layout notes below.

### Configuration errors found and corrected

I inspected the colour management, tone mapping, materials and lighting before changing any values. Output is sRGB with neutral (hue-preserving) tone mapping, and colour textures are sRGB. Those settings were correct and are unchanged. These were wrong:

1. **Texture darkening.** The grey detail patterns are sRGB-encoded and multiply the palette colour. In linear light they averaged 0.5 (wood, planks, needles) to 0.8 (plaster), so walnut and foliage rendered about half as bright as their palette values. That was the main cause of the dull, brown look.
   - Fix: on the kit route, each surface's colour is divided by its pattern's linear mean, so the rendered average now equals the palette value.
   - Control: `KitOptions.normalizeMaps`.
2. **Window light.** It shone from behind the back wall with no shadow, so it lit only faces turned away from the camera. That is why the evening and neutral presets looked almost identical.
   - Fix: it is replaced by a dim, cool moonlight from the window side.
3. **Key light.** It followed the camera like a flash, which flattened form.
   - Fix: the room views use fixed, motivated light positions. Component views keep a studio set-up.
4. **Metals and gloss.** These reflected a grey studio environment at one scene-wide low level, because three.js's scene environment overrides each material's own reflection strength.
   - Fix: a generated evening room is now the environment, with dark warm walls, a pale-gold lamp, warm points and a cool window. Each material gets its own reflection strength by family.
5. **Orange wash.** The fill and tree lights used the saturated bulb amber, which tinted the walls and ceiling ochre.
   - Fix: they now use the pale warm-light colour. Only the bulbs themselves are amber.
6. **Bauble finish.** The burgundy bauble finish was partly metallic (0.35), which muddies a dielectric colour. It is now replaced by distinct finishes.

### Art direction changes and their purpose

| Change | Visual purpose |
|---|---|
| New test palette *Cranberry & gold evening* (`christmas-luminous`, pending approval). Saturated cranberry rug, gifts, ribbons and baubles; deep evergreen; warm ivory walls and paper; golden brass; deep walnut; pale-gold bulbs. Two accent slots, `champagne` and `copper`, added to every palette. Existing palettes are kept with their values. | Large, recognisable colour areas that stay apart under warm light |
| Light hierarchy: a ceiling key over the console (the brightest lit surface is the invitation area and the mantel display); candle-and-lantern fill (mantel end, pedestal, doorway); tree glow (gifts, rug); cool moonlight; low ambient; ceiling a step darker | A focal point, midtone furniture, receding corners |
| Glow: one point-sprite batch for all 341 bulbs and flames, with a pale-gold centre and a restrained amber falloff. Additive and depth-tested, so foliage in front hides it. | Luminous sources without blurring edges or text |
| Materials: fully metallic brass, champagne and copper with clear highlights; five bauble finishes (mirror gold, glossy cranberry, ivory pearl, champagne, matte cranberry velvet); satin ribbon (physical sheen); semi-matte paper; lightly polished walnut; matte fabric, foliage and plaster | Each surface responds to light differently |
| Greenery framing the doorway: a lit head run, corner clusters and tapered lit drops. Lit swag round the window. Lights threaded through every garland. New `garlandCorner` and `garlandEnd` components. | Fuller, layered framing |
| Tree: baubles on every second branch tip, with clusters of three; a champagne bead garland in a spiral; bulbs on and inside the branches; brighter new-growth tips in the garlands | Deliberate ornament groupings, depth inside the tree |
| Eight gift proportions and five wrapping patterns (candy stripe with gold pinstripe, gold stars, tartan, polka dot, harlequin), plus plain papers; stacked and foreground gifts; gifts on the console's lower shelf | Varied heights, sizes and wraps |
| Patterned rug (new `rug` component): medallion, lattice, border and fringe | Foreground decoration and a large cranberry area |
| Mantel display (two lit candlesticks, a bowl of baubles, small gifts); bowl of baubles on the console; wall wreath; right wall closing the corner beside the tree | Small groupings, closed background |

Layout notes:

- The mantel moved from 1.30 to 1.42 m. The new lit garland's lowest fronds then stay above the console interaction clearance (top + 0.4 m), so the clear-zone check still passes without any exemption.
- The console's top-right gift moved to the lower shelf and a bauble bowl took its place.
- The interaction zone, door swing and future camera passage stay clear. The rug is flat and clear of the door swing. The approved hands, grips, box and lantern journeys are unchanged.

### Reusable styling controls versus Christmas-specific choices

**Reusable** (any template can opt in; the approved journeys keep the defaults, so their appearance is unchanged):

- `KitOptions` in `src/scene/kit.ts`: `normalizeMaps`, `patternSize` (one image size per pattern), `sharedNormals` (one normal image per pattern, with relief set by `normalScale`)
- multi-colour mask materials (`wrap` in `materials.ts`, masks in `textures.ts`)
- `Halos` and `Bloom` (`glow.ts`)
- `batchStatic` and `sharedGeometry` (`batch.ts`)
- the per-family reflection weights (`envWeight`)
- the preset structure in `KitLighting` (fixed lights; presets change values only)

**Christmas-specific:**

- the palette values
- the evening environment's content
- light positions and preset values
- the wrapping and rug patterns
- the greenery, tree, gift and rug components
- the vignette layout

### Measurements, before and after

Method: desktop headless Chromium 156.0.8078.4 (Playwright) with SwiftShader software WebGL, emulating 384 × 832 CSS px at DPR 2 (768 × 1664 rendered), on the production review build. The cameras are identical for each pair. Draw calls and triangles come from `renderer.info` over one full frame. The shadow pass is measured by forcing the static shadow to re-render and subtracting a frame without it. It only runs after something moves.

Software time per frame is the median of 5 frames, with the review loop's own renders paused and queued work drained first. **These times compare builds on this machine only. They are not phone frame rates. Physical S24 Ultra performance remains unverified.**

| View | Before: calls / triangles / ms | After (halo): calls / triangles / ms |
|---|---|---|
| Full vignette | 175 / 165,584 / 860 | 133 / 343,968 / 1,128 |
| Doorway | 78 / 20,676 / 384 | 79 / 158,088 / 534 |
| Tree and foliage | 135 / 156,800 / 973 | 82 / 307,196 / 1,264 |
| Gifts and textiles | 92 / 136,578 / 1,080 | 60 / 297,268 / 1,312 |
| Invitation area | 51 / 126,340 / 419 | 65 / 285,036 / 614 |
| Static shadow pass (when re-rendered) | 221 / 156,598 | 93 / 188,514 |

- **Draw calls fell** in the vignette (175 → 133) and shadow pass (221 → 93) despite much more decoration.
  - After assembly, static decorations sharing geometry and material are batched: 90 instanced meshes became 15 and 35 meshes became 8. Gifts are merged into 2 meshes each instead of 13.
  - Wall-hugging garlands no longer cast shadows; their speckled shadow read as noise.
  - Architecture, furniture, gifts and anything animated or interactive are not batched, so the flicker and overlap checks still see them individually.
- **Triangles roughly doubled.** The causes:
  - more foliage: 2,607 fronds and 125k triangles, against 1,673 fronds and 80k before
  - about 150 more baubles, kept at the same 20 × 12 tessellation
  - a bead garland of small spheres
  - 341 bulbs
- **One tessellation reduction, stated openly:** bulb spheres went from 13 × 8 to 8 × 5 segments. They are 2–4 px across at room distance.
- **Software frame time** rose about 30–45%. About 40% of a frame is foliage (measured by hiding groups). Halos cost about 1 call, with time within measurement noise (vignette 1,128 ms halo against 1,139 ms none).

Glow comparison (vignette, same camera):

| | Halo (chosen) | Bloom | None |
|---|---|---|---|
| Draw calls | 133 | 146 | 132 |
| Software ms per frame | 1,128 | 1,426 | 1,139 |
| Extra render targets | none | 47.9 MB (two 768 × 1664 half-float targets with 4× MSAA plus the bloom mip chain) | none |
| Shader programs | 15 | 35 | 15 |
| Appearance | Crisp centres, restrained falloff, edges and text untouched | Softer golden haze, but it also blooms the lit wall above the console and softens ornament edges | Bulbs read as dots |

Texture memory, estimated by counting every distinct image the scene uses:

- RGBA8 canvases at 4 bytes per pixel, × 4/3 with mipmaps
- the PMREM environment at 8 bytes per pixel
- the shadow map at 4 bytes per pixel

| | Before | After |
|---|---|---|
| Images | 40 | 36 |
| Material textures | 66.7 MB | 64.4 MB |
| Environment map | 0.5 MB | 0.5 MB |
| Shadow map | 4.0 MB | 4.0 MB |
| **Total** | **71.2 MB** | **68.9 MB** |

The pass 2 report's ≈67 MB figure was the material textures alone; this audit adds the environment and shadow maps. The removed duplication:

- one normal image per pattern instead of one per relief strength (512 px normal maps 9 → 5, 256 px 4 → 2)
- one size per pattern, using the largest requested, which never lowers a surface's resolution (walnut is now 1024 px everywhere instead of 256, 512 and 1024)

New content added the rug mask at 1024 px and five wrapping masks at 256 px per tile. No existing surface lost resolution. The largest items are still the 1024 px wood and plank sets.

Loading:

- Navigation to first frame: 6.4 s → 9.5 s on the software renderer.
- Scene build: 2.3 s → 2.7 s.
- Shader programs: 11 → 15. The four new ones are the multi-colour paper, satin, halo and bulb variants. Shaders are compiled behind the loading overlay; the `renderer.compile` call itself takes about 26 ms.
- Palette, light and glow changes apply in place without rebuilding. Bloom compiles its own programs and allocates its targets when selected, and releases the targets when deselected (checked).

### Checks for this pass

- Typecheck, both builds and 36 unit tests pass. The two new unit tests prove that no wrapped-gift parts share a face plane, and that every gift rests on its base.
- `e2e/kit.mjs`: **16/16** checks pass with 0 page errors ([results.json](christmas-kit/results.json)). New or extended:
  - all 22 components and 14 variants build
  - resources return to the same counts after cycling and rebuilding
  - more than 20 placed objects rest within 1 mm on their anchors, including gifts on the rug and a gift stacked on a gift
  - nothing intersects and everything stays inside the room
  - the console zone holds only the invitation box
  - the door leaf clears the door greenery at every 5° from 0 to 90°, with at least 31.6 mm clearance
  - glow modes switch in place
  - palette and lighting changes apply in place
  - desktop portrait and phone drawer layouts
  - the no-WebGL fallback
- Approved box and lantern journeys (`e2e/review.mjs`, checks): **32/32** pass with 0 page errors ([regression](christmas-kit/regression/results-checks.json)). They were re-run because shared rendering code (`src/scene/kit.ts`, `src/render/textures.ts`) changed. The new controls are opt-in and those journeys do not use them.
- I inspected every capture myself during tuning. I corrected these before handover:
  - an orange wash on walls and ceiling
  - a hot, yellow key-light spot on the wall
  - halos that were too large and white
  - a near-black door
  - fronds reaching into the plaster
  - a garland reaching into the interaction clearance
  - bowl baubles sinking below the bowl
  - crowded top-down labels

### Remaining limitations

- **Physical S24 Ultra performance is unverified.** Triangles roughly doubled and software frame time rose by about a third, so phone measurement should come before template assembly.
- Foliage up close still reads as stylised serrated sprays. Garland fronds are 40% of the frame cost.
- Ivory pearl baubles read grey-beige under the evening preset. They are white under neutral light.
- The rug pattern is bold and graphic. Its scale and contrast are a starting point.
- Bloom is kept only as a comparison option.
- Texture memory (68.9 MB) is still dominated by the 1024 px wood and plank sets.
- Component inspection views still show the dark backdrop beyond the 3 m review floor.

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
- **Texture memory** (68.9 MB after the refinement audit) is high for a phone and should be measured on the S24 Ultra.
- The night preset tints the ceiling warm; the evening preset still shows a soft warm pool behind the shelf.
- The pedestal column's grain runs round the column (a turned look) rather than along it.
- (Refinement) Garlands now follow any path, with corner clusters, tapered end drops and threaded lights.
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
