# Stage 1 review — graphics comparison and Detailed 3D refinement

Status: **Stage 1 closed by owner decision (13 November 2026); final adjustments made in Stage 2 pass 1. Samsung S24 Ultra evaluation pending.**

Owner decision (13 November 2026): *"Detailed 3D selected as the visual direction. Reusable base approval pending refinement review and physical-phone evaluation."* Pixel and Soft 3D stay available as comparison options; the room and invitation box stay as the test scene.

Branch `feature/graphics-comparison`. Evidence regenerated 13 November 2026 against production review builds (`npm run build:review`, served by `vite preview`): the current build and, for before/after comparisons, the Stage 1 commit `23628f1` built the same way. Raw data: [results.json](graphics-comparison/results.json) (captures and checks), [motion-before.json](graphics-comparison/motion-before.json) / [motion-after.json](graphics-comparison/motion-after.json) (motion probe), [perf-before.json](graphics-comparison/perf-before.json) / [perf-after.json](graphics-comparison/perf-after.json) (cost probe).

## Final Stage 1 adjustments (made in Stage 2 pass 1, 13 November 2026)

Owner decisions after the refinement review: detailed stylised 3D accepted as one art direction; crisp pixel art matching Diva-2026 as the second (the coarse Pixel treatment below has not met that standard and stays only as a comparison option); the repaired pickup/reveal/placement accepted as the starting behaviour. The final adjustments are evidenced in [the Stage 2 review](STAGE-2-HANDS-OBJECTS.md):

- **Desktop portrait.** On a desktop the page now shows the phone portrait (384 × 832 CSS px) centred and scaled to fit; phones fill the viewport.
- **Arm framing.** Shoulder (0.142, −0.33, 0.02) → (0.21, −0.34, 0.03), elbow pole (0.75, −1, 0.35) → (1, −1.4, 0.2), waiting pose lower and nearer the centre. Measured on the skinned mesh: Stage 1 framing showed up to 16% of the upper-arm mesh at contact and placement and only 3–4% of the forearm while waiting; now 0% upper arm at every beat and 38–75% forearm.
- **Palettes.** "Lagoon evening" (blue) retired; "Ivory & walnut" added; Marigold's slate-blue sleeve and orange key light warmed. Captures below that show the lagoon palette are the Stage 1 record.
- **Placement fix.** The prop is now set exactly on its support at the hands-to-table transfer (it could be left a few millimetres high at the last rendered frame).

Phase name `lidClose` is now `carry` (the box closes its lid during it; the lantern is carried).

## Refinement pass (after the owner's selection)

### Hand-motion hitch

**Method.** `e2e/motion.mjs` steps the journey deterministically at 1/120 s (no rendering involved) and records, per step, the camera, the box, and for both arms the wrist, elbow, middle fingertip and the world rotation of the upper-arm, forearm-twist and hand bones, plus finger curls, contact penetration and frame visibility. It reports position steps, speed and acceleration (as the change of the velocity vector, not only of speed), angular speed, acceleration spikes against the local median, finger-curl reversals, and velocities either side of every phase boundary. A second pass plays the journey in real time and records frame intervals per phase. Because the deterministic pass does not render, a spike it reports is an animation discontinuity; uneven rendering only appears in the real-time pass.

**What was found (Stage 1 build, same probe).** Seven separate causes, the first three of which produce the visible "rickety" moment just after the pickup tap:

| # | Cause | Where | Measured in Stage 1 |
|---|---|---|---|
| 1 | The contact push-out (moves the hand out of solids) ran from scratch every frame during reach/release/withdraw against a tabletop modelled as a 49 mm slab. At a sample nearer the underside the field's gradient pointed **down**, so on some frames the hand was pushed through the board and on others up | `tableField`, `ArmRig.solveContact` | wrist jumping between three positions up to **125 mm apart on consecutive frames**; elbow 45 mm |
| 2 | The ported IK negated the elbow hinge axis only when the hand's axis disagreed with it. Along the reach the forearm twist passes ±90°, so the solver switched branch in a single frame (and the unswitched branch bent the elbow mesh backwards) | `ArmRig.solveArm` | upper arm and forearm rolling **178°** in one 1/120 s step, mid-reach and mid-withdraw |
| 3 | The finger grip was a per-frame binary search: while the hands were still approaching, the grip weight already curled the fingers toward the largest non-penetrating curl (a fist in open air); on reaching the box each finger snapped open, one after another | `ArmRig.solveContact` called every frame with a rising weight | fingertips jumping **31–44 mm** in one step; 318 curl reversals (twitch) |
| 4 | The rest pose (0.40 m below the eye) put the open fingers 23 mm into the tabletop while waiting at the pickup beat | `REST` in `director.ts` | 23 mm penetration |
| 5 | The hidden pose the hands rise from was inside the table and inside the frame | `HIDDEN` | up to 198 mm penetration; hands visible on the first/last visible frame (pop-in/out) |
| 6 | Idle sway switched on and off at beats | `cameraFor`, `carrierFor` | camera steps of 3.3–3.8 mm, box steps of 2.4–2.9 mm at beat boundaries |
| 7 | Route timing: each keyframe segment had its own speed, and the walk ended at 0.19 m/s then stopped dead as the hands came in | `routeAt` | camera acceleration spikes up to 6.5 m/s² at keyframes; velocity step at the end of the walk |

No stale parent/world matrix or frame-dependent smoothing was found: ownership changes preserve the world transform exactly (matrix delta ≤ 2.4e-7), the camera and carrier use the same easing, and per-step box motion was continuous at both attach and detach.

**Fixes.**

1. The table's contact field is now a solid extending 0.4 m below the top, so the push-out direction is always up (`tableField`).
2. The elbow hinge sign is fixed to the anatomical branch; forearm bones take the twist (`ArmRig.solveArm`).
3. The grip is solved **once**, at the final hand placement against the box and table (`ArmRig.settleGrip`), and held relative to the box. Every phase now blends between fixed key placements (rest → pre-grip → settled grip → held → pre-grip → hidden) with the same easing for position, orientation and finger pose, so speed is zero at every phase boundary. No per-frame curl search runs.
4. Rest pose raised and the hands rolled slightly inward (11 mm+ clearance; forearm twist stays moderate).
5. The hands now enter and leave just outside the frame's side edges, above the tabletop. (Below the frame is not usable here: the frame's lower edge points straight down and the shoulder is only ~9 cm above the table.) The pre-grip placement hovers 11 mm higher so the fingers clear the runner and the hands lower onto the box as they close.
6. Idle sway weights are critically damped springs stepped with the exact solution (frame-rate independent: a 50 ms seek step and a 120 Hz display reach the same state); the camera holds still while the revealed card is read.
7. The walk follows arc length with a trapezoidal speed profile (eased start and stop, constant speed between).

**Result (same probe, same thresholds).**

| Measure (1/120 s steps, pickup → withdraw unless stated) | Stage 1 | Refined |
|---|---:|---:|
| Acceleration spikes (any channel, > 6× local median and above a perceptual floor) | 388 | **0** |
| Peak upper-arm angular speed | 21,591 °/s (178° in one step) | **163 °/s** |
| Peak wrist speed | 18.2 m/s (solver jumps) | **1.19 m/s** |
| Peak wrist acceleration | 4,347 m/s² | **7.3 m/s²** |
| Finger-curl reversals (twitch) | 318 | **0** |
| Camera peak acceleration (whole journey) | 57.7 m/s² | **3.1 m/s²** |
| Max finger/palm penetration while the grip is held | 1.12 mm | **1.13 mm** |
| Max penetration outside the grip (reach, waiting, withdraw) | 198 mm | **none (≥ 4.5 mm clear)** |
| Hands inside the frame when they appear / disappear | yes / yes | **no / no** |

Frame strip, consecutive 1/120 s frames of the reach rendered by both builds from the same deterministic moments (`e2e/hitch-strip.mjs`): rows 1–2 cover the push-out toggling, rows 3–4 the elbow-branch flip.

![Hitch frame strip](graphics-comparison/hitch-strip.jpg)

Real-time pacing (software renderer, see below) also shows a first-use stall that Stage 1 had when the hands first appeared: the slowest frame of the journey was the first `handsIn` frame (1,973 ms against a 669 ms phase median), consistent with the hands' shaders compiling on first use because `renderer.compile` skips hidden objects. The scene now renders one warm-up frame with everything visible behind the loading screen (`Experience.warmUp`); refined `handsIn` peaks at 837 ms (median 724 ms). Isolated 1.5–1.6 s frames during `lidClose`/`place` appear in **both** builds' real-time runs and are not explained; they are software-renderer frames and were not investigated further.

**Inspecting it.** The comparison page plays at normal speed. On the development route, **Slow pickup (0.25x)** jumps to the pickup beat at quarter speed (tap to pick up); the speed selector (`&speed=`) applies to the whole journey.

### Reveal composition

- The box is presented with its open top turned to face the camera (`PRESENT` in `director.ts`: 0.35 m along the view axis, tilt 0.8 rad), slightly further than before so both hands and wrists sit inside the frame.
- The lid opens to ~77° (`PROP.reveal`), the angle at which it lies almost along the camera's line of sight: it reads clearly while it swings, then leaves a thin band with clear wall above it. Stage 1 opened it 155°, face-on, filling the upper third.
- The lid and card use one smooth ease (Stage 1's lid used a clamped overshoot whose speed changed abruptly). The card lifts 34 mm and tilts 0.2 rad toward the guest.
- **One focus:** the printed card carries the whole invitation (heading, hosts, occasion, date · time, venue), wrapping each field to at most two lines and shrinking to fit. The HTML copy is no longer overlaid on the reveal. It is announced to screen readers when the card is revealed, opens on request as a readable sheet from a **Details** button while the card is held (tapping closes it without advancing the journey), and is still what the failure fallback shows.
- The revealed view holds until the guest taps; the camera is still and the box breathes by about 1 mm.

### Close-up materials (Detailed 3D)

| Surface | Stage 1 | Refined |
|---|---|---|
| All normal-mapped surfaces | roughness map multiplied the material value by 0.55–0.95, so every surface rendered ~30% glossier than specified (wood at 0.45 rendered 0.25–0.43: the plastic look) | map range 0.84–1.0: the material value is the real roughness |
| Table top | 256 px over ~0.5 m (0.5 px/mm), repeat [2, 1] regardless of size (stretched), broad smeared grain | 1024 px tile, 0.5 m world scale on both axes (2 px/mm), 16 thin warped ring lines, pores stretched along the grain, low-frequency tone drift against visible repeats; roughness 0.6, normal 0.6 |
| Runner (cloth) | 1-pixel checker, which shimmered; repeat stretched 4:1 | plain weave (512 px, 8 px threads) with slub noise at a 13 cm world tile; roughness 0.95 |
| Box and lid | roughness 0.7–0.75 (effectively ~0.5) | matte card stock 0.8–0.92 with faint paper tooth, 512 px |
| Ribbon / bows | glossy (0.35, effectively ~0.25), heavy bump | satin 0.5 / bows 0.68, light weave relief |
| Hands | `MeshStandardMaterial` roughness 0.62 | `MeshPhysicalMaterial`, roughness 0.58, soft warm sheen at grazing angles (a stand-in for light scattering in skin; no subsurface pass), reduced specular |
| Sleeve / cuff | 1-pixel checker, roughness 0.85 | matte woven cotton, weave normal, 0.92–0.95 |
| Wall plaster | blotchy behind the reveal | contrast reduced (texture tile unchanged) |
| Picture on the back wall | z-fighting with its frame (pre-existing) | 2 mm proud of the frame |

No palette colour was changed. Generated images are cached across treatment switches and shared between surfaces with different repeats (one upload per image), so switching back to Detailed 3D takes ~0.1 s instead of regenerating (1024 px wood takes ~0.43 s to generate on this desktop CPU).

### Detailed 3D rendering cost

**Method.** `e2e/perf.mjs` freezes each matched view and renders it N = 5 times per configuration, reading back one pixel after each render so the time covers submission and rasterisation (`gl.finish()` alone returned before SwiftShader had finished). "Main pass only" disables shadow-map updates for that frame (existing maps are still sampled). Draw calls and triangles are exact; **times come from the SwiftShader CPU rasteriser and are comparable only with each other**. Both builds were measured the same way.

Shadow casters: 93 meshes / 48,212 triangles, of which 19 meshes / 37,826 triangles move (the box and the placeholder hands: the hands are 35,608 triangles and skinned, so each shadow pass re-skins them).

| View | Build | Draw calls | Triangles | Main pass alone (calls / tris) | Software time per frame |
|---|---|---:|---:|---|---:|
| Opening | Stage 1 | 208 | 26,768 | 75 / 9,688 | 311 ms |
| | Refined | **108** | **15,370** | 77 / 10,288 | 290 ms |
| Interaction | Stage 1 | 192 | 128,136 | 43 / 39,840 | 1,033 ms |
| | Refined | **82** | **80,530** | 43 / 39,840 | 799 ms |
| Reveal | Stage 1 | 194 | 128,448 | 45 / 40,152 | 773 ms |
| | Refined | **84** | **80,842** | 45 / 40,152 | 726 ms |

Findings:

- In Stage 1 the two shadow passes were 149 of the 192 close-view draw calls and 88k of its 128k triangles, but at most ~12% of software frame time (within run-to-run noise in the opening view): on this rasteriser the main pass's per-pixel shading dominates. Repeat runs of the same configuration differed by up to ~15%, so the time column shows direction, not precise savings.
- **Static shadows:** the window light now renders its shadow once, from static objects only (per-light shadow layers; `sun.shadow.autoUpdate = false`). Moving objects keep their grounding from the lamp shadow.
- **Fewer per-frame casters and a tighter frustum:** the lamp shadow (updated every frame) is narrowed to the table (`shadow.focus = 0.45`, which also raises its effective resolution there) and receives only table-area objects.
- **Shadow resolution:** 512 px for the lamp gave no measurable software gain after focusing, so 1024 px was kept.
- **Resolution** is the largest lever measured: pixel ratio 1.5 (576 × 1248) takes ~0.6× the time of 2 (768 × 1664), and 1.0 ~0.3×, in every view. It also softens the card text. The cap stays at 2 until it can be judged on the phone: the development route has a resolution selector (`&pr=1`, `1.5`, `2`, `3`) for that comparison.
- **First use:** all shader programs (including shadow and skinned variants) and textures are prepared during loading; the warm-up took ~0.2 s here.

None of this predicts the S24 Ultra's frame rate.

### Where Detailed 3D's work sits, and what another design reuses

Implementation time was **not recorded**. Commit timestamps exist (the Stage 1 implementation commit on 12 November 2026 and this refinement on 13 November) but say nothing reliable about effort, and this test scene is not evidence of any future design's production cost. What the code shows (non-blank lines in the current tree):

| Part | Source | Reuse by another design |
|---|---|---|
| Rendering pipeline, palette registry and disposal, journey state machine, pause/visibility, loading/errors, audio, settled-grip hand solver and arm rig, idle-sway springs, card text layout | Shared components, used by all treatments (`src/render/pipeline.ts` 97, `registry.ts` 64, `scene/journey.ts` 83, `app/*` ~800, `hands/rig.ts` 437 ported from Diva-2026, `hands/arms.ts` 57) | Directly |
| Detailed 3D material and lighting configuration | `src/treatments/detailed.ts`, 71 lines: PBR material factory, physical skin, environment light, lamp + window lights and shadow policy, tone mapping | Directly as a starting point; the lights' positions and shadow focus are tied to this room's lamp and window and must be re-placed per design |
| Procedural texture generation | `src/render/textures.ts`, 165 lines: wood, weave, paper, plaster, planks, rug patterns and the image cache | Patterns directly; each new surface type (stone, brass, marigold garland, …) needs a new generator or a real texture asset |
| Additional Detailed-only geometry | ~20 lines in `src/scene/room.ts` behind `geometry.extras` (wainscot and picture rails, door panels, table apron, leg rings), plus bevel settings in the shared kit | Mechanism directly; the trim itself is specific to this room |
| Design-specific | Floor plan (`plan.ts` 31), room and prop builders (`room.ts` 144, `prop.ts` 83), camera route and table poses (`route.ts` 45), choreography and hand key placements (`director.ts` 227, including hidden/rest/pre-grip poses, presentation pose, lid angle) | New work per design: new layout, new props and their grip anchors, new camera route, hand placements tuned to that camera, and lid/reveal framing like this pass |

Assets: the hands are a placeholder mesh from Diva-2026; everything else in the room is generated in code. A design with authored models or photographic textures would replace the procedural patterns for those surfaces and add asset production and provenance work.


## The comparison page

One page with three selectable treatments over the same room, prop, camera route, hand action, text and viewport:

| Treatment | What differs (and only this) |
|---|---|
| **Pixel** | World rendered at ~270 × 585 logical pixels on the test viewport, enlarged by an exact integer factor (×4) with nearest-neighbour sampling, 40-level posterisation; 4-step toon light bands; 32 px nearest-filtered patterns; stepped contact-shadow decals; flat-sided geometry, 8-segment cylinders; no antialiasing or shadow maps. Same method as Diva-2026. |
| **Soft 3D** | Display resolution with devicePixelRatio capped at 2 and MSAA; rounded-box geometry (up to 3 cm radius), 20-segment cylinders; flat palette colours without textures; 3-step toon bands with a stronger key light; palette-tinted depth fog; soft radial contact shadows; no shadow maps. |
| **Detailed 3D** (selected direction) | Display resolution with devicePixelRatio capped at 2 and MSAA; physically based materials with procedural colour, normal and roughness maps (tabletop 1024 px, other close-up surfaces 512 px, the rest 256 px); physical skin with sheen; generated room-environment lighting; a lamp shadow over the table updated every frame and a window shadow of the static room rendered once (1024 px each); neutral tone mapping; bevelled geometry, 28-segment cylinders, plus trim that does not move anything (wainscot and picture rails, door panels, table apron and turned-leg rings). |

The journey: tap to begin (starts sound) → scripted walk from the porch through the entrance, arcing right to lean over the table → **tap** → both hands reach, grip the box's sides and lift it toward the guest → the lid opens and the card rises with the sample invitation printed on it (Details opens the same text) → **tap** → the lid closes, the box is placed back and released, the hands withdraw → Replay. Taps elsewhere are ignored. Orbit inspection exists only on the development route.

### Matched captures

Same viewport (384 × 832 CSS px at DPR 2.8125 = 1080 × 2340 device px, emulated S24 Ultra portrait), same journey state for each column (presets replay the journey deterministically to the moment, then pause), marigold palette unless named.

| | Opening (`approach`, t = 1.2 s) | Interaction (grip complete) | Reveal (`awaitPlace`, t = 0.6 s) | Reveal, lagoon palette |
|---|---|---|---|---|
| Pixel | ![](graphics-comparison/pixel-opening.jpg) | ![](graphics-comparison/pixel-interaction.jpg) | ![](graphics-comparison/pixel-reveal.jpg) | ![](graphics-comparison/pixel-reveal-lagoon.jpg) |
| Soft 3D | ![](graphics-comparison/soft-opening.jpg) | ![](graphics-comparison/soft-interaction.jpg) | ![](graphics-comparison/soft-reveal.jpg) | ![](graphics-comparison/soft-reveal-lagoon.jpg) |
| Detailed 3D | ![](graphics-comparison/detailed-opening.jpg) | ![](graphics-comparison/detailed-interaction.jpg) | ![](graphics-comparison/detailed-reveal.jpg) | ![](graphics-comparison/detailed-reveal-lagoon.jpg) |

Captures are JPEG quality 92 of the full device-resolution frame. The live page is the reference for pixel crispness.

Live views (with `npm run dev`, or the preview server on port 4173):

- `http://127.0.0.1:5173/?t=pixel&view=opening` — change `t` to `soft` / `detailed`, `view` to `interaction` / `reveal`, or remove `view` for the full journey.
- `http://127.0.0.1:5173/dev.html?t=detailed&view=reveal` — the same frame with diagnostics.

## Test room (proposal for comparison only)

```
             back wall, framed panel
   +----------------------------------+
   |               lamp               |
   | shelf      [  table  ]           |  window (right wall)
   | vase      (    rug    )          |
   |                                  |
   |                 ^ camera arcs    |
   |                 | right, then    |
   +-------------[ door ]-------------+  front wall
                  porch  (camera starts here)
   room 4.0 × 5.0 m, height 2.9 m; table 1.0 × 0.62 m, 0.76 m high
   box 15 × 10.5 × 5 cm with lid and card (placeholder prop)
```

Camera keyframes and table poses: `src/scene/route.ts`. Plan dimensions: `src/scene/plan.ts`.

## Configuration

`InvitationConfig` = template ID (`test-room`) and version (`0.1.0`), treatment ID, palette ID, music ID and the seven text fields. `parseConfig` rejects any other field, unknown IDs and over-long text, so customer data cannot reach objects or scene details. Sample: `src/config/sample-invitation.json`. Palettes recolour bound materials, lights, fog and the card face in place without rebuilding the world (verified below). Both palettes are marked `comparison-only`.

Audio: two music tracks and a reveal chime are synthesised in the browser from code (`src/app/audio.ts`); no recordings. Audio starts only from the begin tap.

## Hands and prop

The hands are Diva-2026's rigged "Bloo arms v1" mesh with a neutral sleeve and no bangles, driven by Diva's ported IK, finger-pose and contact solver. They are **placeholders**. The prop is a neutral placeholder invitation box. Provenance: [docs/ASSETS.md](../ASSETS.md).

Diva's lamp-carry approach was kept: one prop object throughout; ownership moves table → carrier → table with `Object3D.attach`, so the world transform is preserved, and the hand targets are defined relative to grip anchors on the prop. Changes from Diva: the shoulder joint sits lower and slightly behind the eye (`src/hands/arms.ts`), because this camera looks steeply down at a table; and, in the refinement pass, the grip is solved once against the prop's signed-distance field and held (instead of searched every frame) and the elbow hinge sign is fixed (see [Hand-motion hitch](#hand-motion-hitch)). Skin, nail, sleeve and cuff materials were refined for Detailed 3D; the mesh is unchanged and still a placeholder: Diva's stylised proportions, no wrinkles or nails detail beyond the mesh, a single sleeve shape, and no subsurface skin.

## Measurements

**Environment.** Windows (WSL2) desktop, headless Chromium 156.0.8078.4 (playwright-core 1.64.1). WebGL renderer reported as `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`: a **CPU software renderer**. Emulated viewport 384 × 832 CSS px, DPR 2.8125, mobile + touch emulation.

**Method.** Draw calls and triangles are `renderer.info` totals for one frame over every pass (shadow-map passes and the pixel upscale pass included), sampled at the paused capture moment. Real-time segments start the journey with `tap()` and record `requestAnimationFrame` intervals until the next beat. Asset bytes come from the browser's resource timing (`encodedBodySize`, gzip from `vite preview`).

### Per frame at the capture moments (refined build)

| Treatment | Render target | View | Draw calls | Triangles | GPU geometries | Textures | Shader programs |
|---|---|---|---:|---:|---:|---:|---:|
| Pixel | 270 × 585, ×4 | opening | 60 | 772 | 69 | 13 | 18 |
| | | interaction | 35 | 35,958 | 69 | 13 | 18 |
| | | reveal | 36 | 35,970 | 69 | 13 | 18 |
| Soft 3D | 768 × 1664 | opening | 59 | 12,670 | 68 | 5 | 9 |
| | | interaction | 34 | 40,212 | 68 | 5 | 9 |
| | | reveal | 35 | 40,800 | 68 | 5 | 9 |
| Detailed 3D | 768 × 1664 | opening | 108 | 15,370 | 95 | 41 | 15 |
| | | interaction | 82 | 80,530 | 95 | 41 | 15 |
| | | reveal | 84 | 80,842 | 95 | 41 | 15 |

Counts are now taken after the loading warm-up, so the program column includes every program the journey will use (Stage 1 counted only those compiled so far). The placeholder arms are 35,608 triangles in every treatment and dominate close views. Stage 1's Detailed 3D figures (192 calls / 128,136 triangles in the close view) are compared in the cost section above.

### Loading

| Item | Bytes |
|---|---:|
| Application JavaScript (three.js + app), gzip as served | 182,517 |
| CSS, gzip | 1,702 |
| Placeholder hands GLB | 1,289,148 |
| Textures and audio | Generated on the device at start-up |

All three treatments load the same files. Treatment-specific work happens after loading: texture generation (Detailed 3D's close-up maps take up to ~0.4 s each on this desktop CPU the first time, then are reused), PMREM environment, and the warm-up frame (~0.2 s here).

### Real-time frame pacing — software renderer only

| Treatment | Segment | Frames | p50 interval | p95 | Max | Mean rate | Wall time (journey time) |
|---|---|---:|---:|---:|---:|---:|---|
| Pixel | approach | 282 | 33.3 ms | 50.1 ms | 233 ms | 28 fps | 10.1 s (9.0 s walk + beat) |
| | pickup → reveal | 109 | 50.0 ms | 66.7 ms | 83 ms | 22 fps | 5.0 s |
| Soft 3D | approach | 171 | 50.0 ms | 100 ms | 400 ms | 16 fps | 10.5 s |
| | pickup → reveal | 53 | 100 ms | 200 ms | 267 ms | 9 fps | 6.0 s |
| Detailed 3D | approach | 103 | 383 ms | 817 ms | 1217 ms | 2.3 fps | 44.9 s |
| | pickup → reveal | 53 | 717 ms | 1333 ms | 1583 ms | 1.4 fps | 38.7 s |

These numbers show **relative cost on a CPU rasteriser at 1080 × 2340 device pixels**, not phone performance, and must not be read as frame rates for the S24 Ultra or any GPU. Frame steps are clamped at 0.1 s, so on a device slower than 10 fps the journey slows down rather than skipping beats.

## Checks performed

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` — 24 unit tests: the 17 from Stage 1 (journey beats, repeated taps, ownership events, replay, config validation, route continuity, attach transform, carrier endpoints, box clear of the table) plus 7 motion tests (walk starts/stops at zero speed and has no speed steps; walk arrives at rest at the table pose; idle-sway spring gives the same state at any frame rate and never steps when its target changes; lid/card continuous into the held reveal; box presented facing the camera on the view axis) | 24/24 pass |
| `npm run build` and `npm run build:review` | Pass. Vite still warns that the single JS chunk exceeds 500 kB uncompressed (three.js) |
| Browser checks (`e2e/review.mjs`, production review build, emulated phone) | **20/20 pass, 0 page errors** |
| · palette change recolours in place (same scene and objects, colours and pixels changed) | Pass |
| · prop world transform preserved at table → hands (max matrix delta 3.8e-7) and hands → table (0) | Pass |
| · finger/palm penetration while holding ≤ 1.13 mm (limit 2 mm); reach ≤ 0.82 of full extension | Pass |
| · **new:** hand motion continuous from pickup to withdraw at 120 Hz: max arm-bone rotation 1.36° per step, wrist 9.9 mm, fingertip 10.0 mm, box 2.4 mm (limits 3°, 15 mm, 15 mm, 5 mm; Stage 1 measured 178° and 125 mm) | Pass |
| · **new:** grip settles with ≤ 1.12 mm contact; outside the grip the hands stay at least 1 mm clear of table and box | Pass |
| · **new:** hands appear and disappear outside the frame | Pass |
| · **new:** reveal shows the card only; the details are announced (status region), open from **Details**, and a tap closes them without advancing the journey | Pass |
| · 8 rapid real taps at the pickup beat → exactly 1 pickup and 1 reveal | Pass |
| · Restart from mid-journey → entrance, prop on table, lid closed, hands hidden | Pass |
| · Pause freezes journey time; Resume continues | Pass |
| · hidden tab pauses and visible resumes (**simulated** `visibilitychange`); returning visible does not override an explicit pause | Pass |
| · resize to landscape and back | Pass |
| · hands file blocked → actionable error; Retry recovers | Pass |
| · WebGL unavailable (simulated) → error, and "Show invitation details" opens the details sheet | Pass |
| · six treatment switches → one canvas, journey moment kept, no growth in GPU geometries/textures | Pass |
| · reduced motion → held keyframe shots joined by fades | Pass |
| · audio: begin tap starts the generated track, Pause suspends, Mute toggles | Pass (headless; nothing was listened to) |
| Motion probe (`e2e/motion.mjs`) on both builds | See [Hand-motion hitch](#hand-motion-hitch) |
| Cost probe (`e2e/perf.mjs`) on both builds | See [Detailed 3D rendering cost](#detailed-3d-rendering-cost) |

Test changes: the WebGL-failure check now looks for the details sheet being shown (it used to read the old overlay's opacity, which no longer exists); no assertion was loosened. Unit tests that called `carrierFor` were updated for its new signature (the reduced-motion flag moved into the sway weight).

## Limitations

- **No physical phone result.** Everything above is from desktop headless Chromium with an emulated S24 Ultra viewport and a software renderer. The emulated viewport is not a tested device.
- The room, prop and hands are placeholders. The hand mesh is unchanged from Diva-2026; only its materials were refined. Skin has no subsurface scattering; the sleeve is one shape.
- The hands now enter from just outside the frame's side edges; this is a choreography choice made to keep them out of the table, and the owner may prefer a different entrance.
- Pixel's in-world card text is not legible at its resolution (Details carries the text). Soft and Detailed cards are legible in the captures.
- Card text fitting was tested with the sample text only; long or non-Latin text has not been tested.
- Audio was not listened to. Hidden-tab and WebGL-failure checks use simulated events.
- Isolated slow real-time frames (~1.5 s) during `lidClose`/`place` occur in both builds on the software renderer and are unexplained.
- The pixel-ratio cap (2) is unchanged pending the phone comparison; resolution is the largest cost lever measured.
- The development route is only built by `npm run build:review`; nothing is deployed. Video recordings were not made.

## Phone review (S24 Ultra, pending)

Open the build on the phone as described in the [README](../../README.md#open-the-review-build-on-the-samsung-s24-ultra) (USB + Chrome port forwarding is the shortest route). Then:

1. **Continuous journey:** `http://localhost:4173/?t=detailed` — tap to begin and play through to Replay at normal speed. Repeat with the lagoon palette swatch.
2. **Pickup and placement at normal speed:** watch the reach, grip, lift, and the place/release/withdraw.
3. **Slow inspection around the repaired hitch:** `http://localhost:4173/dev.html?t=detailed` → **Slow pickup (0.25x)**, then tap to pick up. The speed selector applies to the whole journey.
4. **Held reveal:** the reveal waits for your tap; try **Details**.
5. **Lifecycle:** Pause/Resume, switch to another app and back, Restart, rotate the phone, rapid taps at each beat.
6. **Comparison:** switch to Pixel and Soft 3D with the buttons at the top (the moment is kept).
7. **Measurement (optional):** on `dev.html` read `frame p50/p95/max`, `calls`, `render` size at the walk and the reveal; try the resolution selector (pixel ratio 1.5 / 2 / 3) and note whether text and edges stay acceptable. Record Chrome version, display resolution setting and whether the phone got warm.

## Owner decisions requested

1. Visual review of the refined Detailed 3D (hand motion, reveal composition, close-up materials), towards approving it as the reusable graphics base.
2. After the phone run: whether the measured resolution lever is needed on the S24 Ultra.
3. Whether the side entrance of the hands is acceptable.
4. Hand direction (unchanged question): refine the Diva-derived hands further, or source production hands differently.

The component foundation and platform features do not start until this review is complete.
