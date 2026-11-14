# Stage 2 — Christmas Crisp Pixel treatment (styling comparison)

> **Update, 14 November 2026:** the owner approved the Christmas environment and the Crisp Pixel visual direction as a selling-template design (design approval only: not deployed, not fully performance-validated, not approved on a physical phone). Detailed 3D stays available as another treatment. The invitation reveal pass that follows is in [INVITATION-REVEAL.md](INVITATION-REVEAL.md).

Status: **implemented and checked on desktop headless Chromium (emulated portrait viewports, software renderer). A styling proposal awaiting owner comparison with Detailed 3D. Neither treatment is approved: both are gallery candidates. Physical phone testing is deferred by the owner and remains pending; no phone performance is claimed.**

Branch `feature/christmas-crisp-pixel`, based on `feature/christmas-journey` @ `4f3200c`. Evidence was generated against the production review build (`npm run build:review`) by `node e2e/crisp.mjs` (raw data: [christmas-kit/crisp-pixel/results.json](christmas-kit/crisp-pixel/results.json)), `EXTRA=style=crisp node e2e/christmas.mjs` (the shared journey checks on this treatment) and `ROUTE=christmas Q=style=crisp node e2e/record.mjs`.

This is a styling comparison. The room layout, components, camera route, timings, hand animation and grips, box interaction and invitation content are the same as in the [Christmas journey](CHRISTMAS-JOURNEY.md). Only how the image is made changes. Matched captures use identical camera positions at every beat (checked).

## Review links

Dev server (`npm run dev`); the same paths work on the review build at `http://127.0.0.1:4173/`. On a desktop each link opens the 384 × 832 portrait with the review panel beside it.

| View | Link |
|---|---|
| Crisp Pixel, whole journey | http://127.0.0.1:5173/christmas.html?style=crisp |
| Opening | http://127.0.0.1:5173/christmas.html?style=crisp&view=opening |
| Arrival | http://127.0.0.1:5173/christmas.html?style=crisp&view=arrival |
| Approach | http://127.0.0.1:5173/christmas.html?style=crisp&view=approach |
| Contact | http://127.0.0.1:5173/christmas.html?style=crisp&view=contact |
| Lift | http://127.0.0.1:5173/christmas.html?style=crisp&view=lift |
| Reveal | http://127.0.0.1:5173/christmas.html?style=crisp&view=reveal |
| Placement | http://127.0.0.1:5173/christmas.html?style=crisp&view=placement |
| Closing | http://127.0.0.1:5173/christmas.html?style=crisp&view=closing |
| Detailed 3D, same beats | drop `style=crisp`, e.g. http://127.0.0.1:5173/christmas.html?view=reveal |

**Treatment switch.** The top bar has **Detailed 3D | Crisp Pixel**; the active one is highlighted, and the panel's *Active settings* line names it with the internal resolution. Switching rebuilds the scene and returns to the same journey moment: phase, time, idle clock and sway, so the camera, box and hands are where they were (checked to 1e-6 m). If the journey was paused it stays paused. The panel also offers **Pixel density** (216 / 270 / 360 wide, without a rebuild) and `&px=` in the link. Orbit inspection stays a separate development mode. The palette, lighting and glow choices carry across a switch.

![Desktop: the portrait in Crisp Pixel with the review panel beside it](christmas-kit/crisp-pixel/desktop-crisp-1440x900.png)

## How this differs from the rejected Stage 1 Pixel option

The Stage 1 Pixel treatment (`src/treatments/pixel.ts`) is unchanged and still available on the comparison page. This treatment does not restore its settings:

| | Stage 1 Pixel (rejected as too coarse) | Crisp Pixel (this pass) |
|---|---|---|
| Scene | the plain test room | the full Christmas room and components, unchanged in layout |
| Geometry | flat-sided, 8-segment cylinders, no trim | the Christmas geometry, with 16-segment cylinders and single-step chamfers (clean highlight edges) |
| Textures | 32 px, nearest-filtered patterns (blocky texels swimming against the screen grid) | 128–256 px procedural maps, mipmapped, flattened towards their average: coherent patches, never finer than the pixel grid |
| Lighting | 4 flat toon bands from a hemisphere, a sun and a lamp; no shadows | the Christmas lights and the console key shadow. Light is quantised in 0.55-stop bands; the darkest bands lean cool plum, so shadows are coloured and readable; surfaces keep part of their own hue under warm light |
| Colour | 40-level posterisation of a dull palette | neutral tone mapping, saturation × 1.22, then fixed 15-bit colour (32 levels per channel), no dithering |
| Edges | none | 1-pixel coloured outlines (a darker shade of the object's own colour) where a near opaque object stands in front of a farther one: hands, box, furniture, gifts. Not on foliage or instanced ornaments, so they do not sparkle |
| Light sources | none | small stepped golden halos: 3–11 px, three flat rings, MAX blending |
| Invitation text | not legible (in-world texture at pixel resolution) | lettering drawn at full device resolution on the card's own geometry, hidden where fingers or the box cover the card |
| Resolution | ~270 px wide with ×4 on the phone. On a DPR-1 laptop the old rule fell back to an unpixelated full-resolution image | 270 × 585 at ×4 on the S24 Ultra buffer, and never less than ×2 anywhere (see below) |

## Pixel rendering

`src/render/crisp.ts`, in order:

1. **Scene pass.** The scene renders into a half-float target at the internal resolution, with a depth texture and no antialiasing.
2. **Post pass at the internal resolution.** Neutral tone mapping, a saturation lift, outlines from the depth texture, then 15-bit colour reduction. Nothing in this pass depends on time or frame number, so a still moment renders identically every frame (checked).
3. **Upscale.** The image is enlarged to the canvas by a whole number with nearest-neighbour sampling. The canvas has `antialias: false` and CSS `image-rendering: pixelated`, so the browser does not smooth the desktop frame's CSS scale either. A check reads back the canvas and finds every 4 × 4 block a single colour.
4. **Ink.** The card lettering is drawn at full device resolution (below).

**Internal resolution and density.** The enlargement is the whole number closest to *device width ÷ target width*, and never less than ×2. The internal size is the device buffer divided by it, centred. The grid is fixed to the canvas and does not change during the journey, so it cannot crawl. Resizing recomputes it (a window resize or rotation), always as a whole number of at least ×2.

| Device buffer | Enlargement | Internal (art pixels) |
|---|---|---|
| S24 Ultra emulation, 1080 × 2340 (384 × 832 CSS at DPR 2.8125) | ×4 | **270 × 585** |
| Desktop frame at DPR 1 (1440 × 900 window: 393 × 852) | ×2 | 197 × 426 |
| Desktop frame at DPR 1, 1600 × 1000 window (439 × 952) | ×2 | 220 × 476 |
| Desktop frame at DPR 1, 1280 × 760 window (329 × 712) | ×2 | 165 × 356 |
| Desktop at DPR 2 (768 × 1664) | ×3 | 256 × 555 |

**On a DPR-1 laptop the portrait frame is only ~400 device pixels wide, so 270 art pixels cannot be shown with whole-number enlargement.** It shows ×2 (about 200 wide) instead. Each art pixel then has about the same visual size as on the phone at ×4, but there are about a quarter fewer across the portrait. For judging the chosen density, use the comparison sheets (exact 1080-pixel phone frames), a HiDPI display, or the phone once it is tested.

### Three internal resolutions compared

Matched paused captures, all at 1080 × 2340 device pixels (each width divides it exactly), at the opening, approach, contact, reveal and closing. Each sheet shows all three at full device resolution:

[opening](christmas-kit/crisp-pixel/sheet-resolutions-opening.png) · [approach](christmas-kit/crisp-pixel/sheet-resolutions-approach.png) · [contact](christmas-kit/crisp-pixel/sheet-resolutions-contact.png) · [reveal](christmas-kit/crisp-pixel/sheet-resolutions-reveal.png) · [closing](christmas-kit/crisp-pixel/sheet-resolutions-closing.png)

![Resolution comparison at the approach](christmas-kit/crisp-pixel/sheet-resolutions-approach.png)

| Internal | Enlargement | Reading |
|---|---|---|
| 216 × 468 | ×5 | Strong pixel character. The bead garland, ribbon crossings on small gifts and the gold vine on the skirt break into single dots. Fingers along the box read as one mass. |
| **270 × 585 (chosen)** | ×4 | Clearly pixel art on the phone. Baubles, bows, star, gift ribbons, garland lights, the window's firs and the runner's gold border stay recognisable. Each finger has its own outline at the grip. |
| 360 × 780 | ×3 | The most detail, but at ×3 on a 500 ppi phone an art pixel is about 0.15 mm: it reads as a slightly soft image rather than deliberate pixel art, and costs 1.8× the pixels of 270. |

Shimmer while moving (below) is nearly the same at all three widths, so it did not decide the choice. **270 × 585 is chosen as the balance of crispness, decorative detail and readability.** It is also the Stage 1 Pixel option's phone resolution: the coarseness the owner saw came from that treatment's materials, geometry and lighting, not from the resolution alone. Earlier Stage 1 reviews were also seen at whatever density the reviewer's display allowed. This is a judgement on still frames and the frame-by-frame recording; the owner decides.

## Material and lighting adaptation

Every lit material in the room and on the hands gets the ramp in `adaptMaterial` (`src/render/crisp.ts`). It is injected into three's standard and physical shaders, so the lights, shadows and palette bindings stay shared with Detailed 3D:

- **Stepped light.** The light reaching a surface (outgoing ÷ albedo luminance) is quantised into 0.55-stop bands. The banding is full on curved objects (ornaments, hands, bows) and at shadow edges. It is softened to 30 % where the light changes slowly over a large flat area, measured with screen-space derivatives. Without this, a point light's falloff drew wide concentric rings on walls and the door. Walls, panels, ceiling and floor are additionally capped at 35 % banding.
- **Coloured shade.** The darkest bands are tinted towards a cool plum (`shade`), so shadows read as colour rather than mud.
- **Hue keeping.** Each surface keeps 30 % of its own hue at the banded brightness, and foliage keeps 55 %. Cranberry, evergreen, ivory, walnut and gold stay apart under the warm lights, and the foliage stays green around the bulbs.
- **Flattened textures.** Procedural wood grain, weave, plaster, paper and needles are mixed 35 % detail / 65 % average (needles 25 %), and normal and roughness maps are not generated. Drawn masks (rug, runner, skirt, wrapping papers) and the card keep their full pattern.
- **Shadows.** three.js's PCF filter rotates its samples with per-pixel noise. At this resolution that noise became speckle along every shadow edge, so the key light's shadow radius is 0 here (a clean 2 × 2 hardware comparison that the bands then step).
- **Highlights.** Brass, gold baubles and the star keep their metallic reflections of the evening environment. Banded, these become deliberate bright highlight shapes.

**Halos.** One draw for all 445 bulbs and flames: odd whole-pixel sprites (3 to 11 art pixels) with a pale-gold centre, a gold ring and an amber ring. MAX blending means a halo only shows where it is brighter than what is already there. Neighbouring halos cannot add up, and bright surfaces receive nothing: no haze and no bloom.

**Simplified for this resolution.** Some tiny geometry or patterns became noise and are simplified. Component identities and the layout are unchanged:

| Item | Change in Crisp Pixel |
|---|---|
| Rug fringe tassels (room and hall rugs) | hidden (a row of sub-pixel ivory sticks) |
| Bevels | single-step chamfers instead of 2-segment rounding |
| Cylinders | 16 segments instead of 28 |
| Procedural textures | 128–256 px instead of 256–1024 px; no normal or roughness maps |

## Hands and invitation

The grips, motion and framing are the approved ones; the shared hand checks pass on this treatment (below). Skin and sleeve use the same ramp. Outlines in a darker shade of each surface give every finger and the cuff a separate edge, and the ivory cuff stands apart from the grey sleeve and the skin.

**Lettering.** The in-world card shows paper, borders and corner motifs at pixel resolution. The words are drawn by a second pass at full device resolution:

- The pass uses the card mesh's own geometry and camera, so alignment is exact.
- It uses a 1024 px texture, more texels than the card's 579 device pixels at the reveal.
- It compares its depth with the low-resolution depth of each art pixel, so a finger or the box wall in front of the card hides the lettering, along that object's pixel silhouette.

The checks confirm that the lettering lands only inside the card's projected outline at the reveal and draws nothing while the card is inside the closed box. The **Details** sheet, the screen-reader announcement and the no-WebGL fallback are unchanged; the shared checks pass.

## Comparison sheets and recording

- Eight matched beats, Detailed 3D left and Crisp Pixel right (Crisp shown at ×2, exact pixels; JPEG):
  - [1 opening](christmas-kit/crisp-pixel/sheet-compare-1-opening.jpg)
  - [2 arrival](christmas-kit/crisp-pixel/sheet-compare-2-arrival.jpg)
  - [3 approach](christmas-kit/crisp-pixel/sheet-compare-3-approach.jpg)
  - [4 contact](christmas-kit/crisp-pixel/sheet-compare-4-contact.jpg)
  - [5 lift](christmas-kit/crisp-pixel/sheet-compare-5-lift.jpg)
  - [6 reveal](christmas-kit/crisp-pixel/sheet-compare-6-reveal.jpg)
  - [7 placement](christmas-kit/crisp-pixel/sheet-compare-7-placement.jpg)
  - [8 closing](christmas-kit/crisp-pixel/sheet-compare-8-closing.jpg)
- [Journey overview](christmas-kit/crisp-pixel/sheet-journey-overview.png): all eight beats of both treatments.
- Full-resolution Crisp Pixel beat frames (PNG, exact): `christmas-kit/crisp-pixel/beat-crisp-*.png`.
- Normal-speed recording: [christmas-crisp-journey.webm](christmas-kit/crisp-pixel/christmas-crisp-journey.webm), 26.4 s at 30 fps. It is rendered frame by frame at exact normal speed, so the software renderer's slowness does not change the timing. The frames are 540 × 1170, which is the 270 × 585 art pixels at exactly ×2; VP9 compression softens the pixel edges slightly, so the live page is the reference for crispness..

![All eight beats, Detailed 3D above and Crisp Pixel below](christmas-kit/crisp-pixel/sheet-journey-overview.png)

## Validation

### Inspection of motion

The recording was inspected frame by frame (normal speed, 30 fps), alongside the shimmer measurement below. Findings:

- **The pixel grid itself never moves.** The internal size and the enlargement are fixed for the whole journey.
- **No large-area colour flicker.** Walls, panels and the floor change band only where the light falloff moves across them.
- **Halos stay stable.** Their size steps by whole pixels with distance, and none overlap into haze.
- **Text stays sharp.** The lettering is sharp from the moment the card rises, and is cut cleanly by the thumbs.
- **Shimmer is concentrated on the tree's fronds and on the garland edges.** It is strongest during the tree moment and the turn to the console. The hands and box keep clear silhouettes through the grip and lift, and no finger disappears. The gold trim lines (panel beads, runner border) step along their length as the camera turns but do not blink on and off.

### Shimmer measurement

Method: a pixel that changes strongly in one frame and returns in the next (A → B → A, differences ≥ 40 / ≥ 40 / ≤ 12 of 255) counts as shimmer, not motion. Measured at 60 fps steps over 14 frames, on the internal pixel grid. Detailed 3D is measured at the same pixel count (270 × 585 CSS at DPR 1, MSAA on) for reference. Figures are the percentage of pixels per frame.

| Segment | 216 | **270** | 360 | 270, full texture detail and no outlines | Detailed 3D at 270 × 585 | Pixels changing at all (270) |
|---|---|---|---|---|---|---|
| walk through the doorway | 0.52 | **0.49** | 0.46 | 0.44 | 0.27 | 14 % |
| tree moment | 0.71 | **0.71** | 0.71 | 0.68 | 0.27 | 23 % |
| turn to the console | 0.19 | **0.21** | 0.24 | 0.18 | 0.19 | 15 % |
| lift (box and hands move) | 0.20 | **0.24** | 0.31 | 0.20 | 0.06 | 12 % |

What this shows:

- Crisp Pixel shimmers about 2–3 times as much as antialiased Detailed 3D at the same pixel count. The worst case is the tree moment, where the needle fronds are thinner than an art pixel. Without antialiasing, a frond either covers a pixel's centre or misses it.
- Under 1 % of the frame flickers at any time, against 12–23 % changing because the camera is moving.
- The outlines add a little shimmer (0.03–0.05 points). Flattening the textures reduces how much changes but not A → B → A flicker.
- Resolution makes almost no difference.

The remaining shimmer is a geometry problem; see the limitations.

### Checks

**Crisp Pixel suite (`e2e/crisp.mjs`): 11/11 pass, 0 page errors.**

1. Matched captures: identical camera at every beat.
2. 270 × 585 at exactly ×4 on 1080 × 2340, offset 0.
3. No smoothing: every 4 × 4 canvas block is one colour, antialias off, CSS pixelated, colours on the 32-level grid.
4. Paused frames identical render to render, at the walk and the reveal.
5. Lettering at full resolution only inside the card, and hidden in the closed box.
6. Stepped halos use MAX blending, with an odd size cap of at most 2 % of the internal height.
7. Detailed → Crisp switch at the paused reveal keeps phase, time, pause, camera, box and hands (delta 0). The previous WebGL context is released, and one canvas remains.
8. Crisp → Detailed switch mid-walk keeps moment, camera and box (delta 0).
9. Repeated switching: identical GPU geometry and texture counts on each visit (Crisp 253/32, Detailed 254/45).
10. The top-bar switch is labelled and shows the active treatment.
11. Desktop 1440 × 900: portrait with the panel beside it, ×2, pixelated, active treatment named. Window resizes keep a whole-number enlargement of at least ×2.

**The shared Christmas journey checks on Crisp Pixel (`EXTRA=style=crisp node e2e/christmas.mjs`): 19/19 pass, 0 page errors.** These cover camera clearance and the near plane, box rest, ownership transfers, hand contact, motion continuity and framing, reveal readability and occlusion, repeated taps, replay, pause and hidden tab, audio, reduced motion, no-WebGL and asset failure, resources over replays and palette or lighting changes, and the desktop and phone presentation. Raw data: [journey-checks/results-checks.json](christmas-kit/crisp-pixel/journey-checks/results-checks.json).

**Regression on the unchanged treatments:** the same 19 Christmas journey checks on Detailed 3D pass 19/19 ([raw](christmas-kit/crisp-pixel/regression/christmas-detailed/results-checks.json)); the kit checks pass 16/16 ([raw](christmas-kit/crisp-pixel/regression/kit/results-checks.json)); the Stage 2 box and lantern journeys and lifecycle pass 32/32 ([raw](christmas-kit/crisp-pixel/regression/stage2/results-checks.json)), all with 0 page errors. Typecheck and both builds pass, and the unit tests pass (48/48, including four new tests of the resolution rule in `tests/crisp.test.ts`). No assertion was loosened. One new check was corrected before it was first recorded: it asked for the art-pixel width to stay within 15 % after a window resize. The intended rule is a whole-number scale of at least ×2, and in a smaller desktop frame that floor gives fewer art pixels. The check now states that rule, and the measured sizes are reported above.

## Cost (software renderer, comparative only)

Desktop headless Chromium, SwiftShader (a CPU rasteriser), emulated 384 × 832 at DPR 2.8125, production review build:

- Detailed 3D caps the pixel ratio at 2 and renders 768 × 1664 with MSAA.
- Crisp Pixel renders 270 × 585, then a post pass and the upscale to 1080 × 2340.
- Draw calls and triangles are exact `renderer.info` totals for one frame.
- "Shadow" is the per-frame key-shadow pass while the box or hands move.
- Times are the median of 3 renders read back to the CPU. **They compare the two treatments on this machine only and say nothing about the phone.**

| Beat | Detailed calls / triangles | Crisp calls / triangles | Shadow pass (D / C) | Software ms per frame (D / C) |
|---|---|---|---|---|
| opening | 257 / 356k | 258 / 323k | — | 1739 / 402 |
| arrival | 200 / 344k | 202 / 317k | — | 1629 / 241 |
| approach | 109 / 311k | 111 / 296k | — | 1641 / 246 |
| contact | 69 / 308k | 71 / 300k | 107 / 210k · 107 / 198k | 937 / 165 |
| lift | 70 / 308k | 73 / 301k | 107 / 210k · 107 / 198k | 972 / 179 |
| reveal | 71 / 308k | 74 / 301k | 107 / 210k · 107 / 198k | 919 / 172 |
| placement | 69 / 308k | 71 / 300k | 107 / 210k · 107 / 198k | 920 / 168 |
| closing | 116 / 312k | 118 / 297k | — | 1035 / 184 |

| | Detailed 3D | Crisp Pixel |
|---|---|---|
| Estimated texture memory (material maps + environment + shadow map + Crisp render targets) | 75.1 MB (70.6 + 0.5 + 4) | 25.7 MB (18.8 + 0.5 + 4 + 2.4) |
| Texture images | 41 | 26 (including the 1024 px lettering texture) |
| Shader programs | 26 | 29 |
| Warm-up (compile and upload behind the loading screen) | 1,397 ms | 918 ms |
| Navigation to first frame | 4.3 s | 3.0 s |
| Comparison-page bundle (`dist/assets/index-*.js`) | 770 kB with the Crisp module included (about +13 kB; the module is shared code) | |

**Lower resolution does not reduce geometry or draw calls.** Crisp Pixel draws the same scene: 2–3 more calls for its passes, and about 3–9 % fewer triangles from the 16-segment cylinders and simpler chamfers. Its software time is lower because this rasteriser's cost is dominated by per-pixel shading, and Crisp shades 158k pixels instead of 1.28M. A phone GPU spends its time differently: vertex work and draw submission are unchanged, and only the fragment work falls. Texture memory falls because its patterns are smaller and have no normal or roughness maps.

## Reusable pixel styling controls

All in one `CrispSettings` object (`src/render/crisp.ts`, defaults in `CRISP_DEFAULTS`). A design can override them through `DesignOptions.crisp`.

| Control | Default | Effect |
|---|---|---|
| `targetWidth` | 270 | art pixels across the portrait (whole-number enlargement chosen from it) |
| `minScale` | 2 | smallest enlargement |
| `levels` | 32 | colour reduction per channel after tone mapping (0 = off) |
| `saturation`, `exposure` | 1.22, 1.08 | grade after tone mapping |
| `outline`, `outlineJump` | 0.85, 0.035 | outline darkness; depth jump (fraction of distance) that makes an edge |
| `bandStops` | 0.55 | lighting band width in stops (0 = smooth) |
| `largeBand` | 0.35 | band strength cap on walls, panels, ceiling and floor |
| `shade` | (0.72, 0.68, 1.05) | tint reached by the darkest bands |
| `hueKeep`, `foliageHueKeep` | 0.30, 0.55 | how much of each surface's own hue survives warm light |
| `detail` | 0.35 | procedural texture detail kept (1 = unchanged) |

Per material: band strength, hue keeping, outline on or off, and texture detail (set by `Experience.adaptCrisp` from the palette slot). The treatment itself (`src/treatments/crisp.ts`) sets geometry and texture sizes; `CRISP_KIT_STYLE` (`src/christmas/style.ts`) sets the Christmas pattern sizes.

## Limitations

- **Shimmer during movement.** The tree's needle fronds and other sub-pixel geometry flicker about 2–3 times as much as in antialiased Detailed 3D (measured above), most visibly during the tree moment. Possible next steps, not done: fewer and broader fronds at pixel resolution, or a coarser foliage card for the tree in this treatment.
- **Desktop density.** On a DPR-1 laptop the portrait frame is ×2 at about 200 × 430, not the chosen 270 × 585 (see above).
- **Rings on the door.** The stepped light still shows soft concentric steps near the hall light on the door and the upper hall wall in the opening shot.
- **Lettering lighting.** The full-resolution lettering is not lit: it stays at full ink strength in the card's shadow band, where the Detailed 3D lettering darkens with the paper.
- **The text layer is a separate pass.** The lettering is crisper than everything around it; this is the readable-text option the brief asked for, and it is a visible style mix.
- **Software timings** say nothing about the phone. **Physical S24 Ultra testing is deferred by the owner and pending.**
- Both treatments, the room layout, the camera and the timings await owner approval.
