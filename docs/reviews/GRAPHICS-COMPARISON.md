# Stage 1 review — graphics comparison

Status: **implemented and checked on desktop with an emulated phone viewport. Awaiting owner visual selection. Samsung S24 Ultra measurement pending.**

Branch `feature/graphics-comparison`. Evidence generated 12 November 2026 by `node e2e/review.mjs` against the production review build (`npm run build:review`, served by `vite preview`). Raw numbers: [graphics-comparison/results.json](graphics-comparison/results.json).

## What to review

One page with three selectable treatments over the same room, prop, camera route, hand action, text and viewport:

| Treatment | What differs (and only this) |
|---|---|
| **Pixel** | World rendered at ~270 × 585 logical pixels on the test viewport, enlarged by an exact integer factor (×4) with nearest-neighbour sampling, 40-level posterisation; 4-step toon light bands; 32 px nearest-filtered patterns; stepped contact-shadow decals; flat-sided geometry, 8-segment cylinders; no antialiasing or shadow maps. Same method as Diva-2026. |
| **Soft 3D** | Display resolution with devicePixelRatio capped at 2 and MSAA; rounded-box geometry (up to 3 cm radius), 20-segment cylinders; flat palette colours without textures; 3-step toon bands with a stronger key light; palette-tinted depth fog; soft radial contact shadows; no shadow maps. |
| **Detailed 3D** | Display resolution with devicePixelRatio capped at 2 and MSAA; physically based materials with 256 px procedural colour, normal and roughness maps; generated room-environment lighting; spot and window lights with 1024 px shadow maps; neutral tone mapping; bevelled geometry, 28-segment cylinders, plus trim that does not move anything (wainscot and picture rails, door panels, table apron and turned-leg rings). |

The journey: tap to begin (starts sound) → scripted walk from the porch through the entrance, arcing right to lean over the table → **tap** → both hands reach, grip the box's sides and lift it toward the guest → the lid opens, the card rises and the sample details appear → **tap** → the lid closes, the box is placed back and released, the hands withdraw → Replay. Taps elsewhere are ignored. Orbit inspection exists only on the development route.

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

Diva's lamp-carry approach was kept: one prop object throughout; ownership moves table → carrier → table with `Object3D.attach`, so the world transform is preserved; both hands' wrist targets are derived from contact anchors on the prop every frame, and fingers curl until they touch the prop's signed-distance field. One change from Diva: the shoulder joint sits lower and slightly behind the eye (`src/hands/arms.ts`), because this camera looks steeply down at a table and Diva's shoulder position put the upper sleeves mid-frame.

## Measurements

**Environment.** Windows (WSL2) desktop, headless Chromium 156.0.8078.4 (playwright-core 1.64.1). WebGL renderer reported as `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`: a **CPU software renderer**. Emulated viewport 384 × 832 CSS px, DPR 2.8125, mobile + touch emulation.

**Method.** Draw calls and triangles are `renderer.info` totals for one frame over every pass (shadow-map passes and the pixel upscale pass included), sampled at the paused capture moment. Real-time segments start the journey with `tap()` and record `requestAnimationFrame` intervals until the next beat. Asset bytes come from the browser's resource timing (`encodedBodySize`, gzip from `vite preview`).

### Per frame at the capture moments

| Treatment | Render target | View | Draw calls | Triangles | GPU geometries | Textures | Shader programs |
|---|---|---|---:|---:|---:|---:|---:|
| Pixel | 270 × 585, ×4 | opening | 58 | 748 | 61 | 14 | 6 |
| | | interaction | 35 | 35,958 | 69 | 16 | 9 |
| | | reveal | 36 | 35,970 | 69 | 16 | 9 |
| Soft 3D | 768 × 1664 | opening | 57 | 11,494 | 60 | 3 | 5 |
| | | interaction | 34 | 40,212 | 68 | 5 | 8 |
| | | reveal | 35 | 40,800 | 68 | 5 | 8 |
| Detailed 3D | 768 × 1664 | opening | 208 | 26,768 | 87 | 38 | 10 |
| | | interaction | 192 | 128,136 | 95 | 40 | 15 |
| | | reveal | 194 | 128,448 | 95 | 40 | 15 |

The placeholder arms are 35,608 triangles in every treatment (2 × 13,000 skin, sleeves and cuffs) and dominate close views. The detailed treatment draws the scene three times per frame (two shadow maps plus the main pass), which is why its calls and triangles are roughly three times the others. Opening view without hands: 748 (pixel), 11,494 (soft) and 26,768 across three passes (detailed) triangles.

### Loading

| Item | Bytes |
|---|---:|
| Application JavaScript (three.js + app), gzip as served | 180,481 (695,728 uncompressed) |
| CSS, gzip | 1,638 |
| Placeholder hands GLB | 1,289,148 |
| Textures and audio | Generated on the device at start-up (the GLB's two small embedded sleeve/cuff textures are downloaded but unused) |

All three treatments load the same files. Treatment-specific cost is generated after loading (texture generation, shader compilation, PMREM environment for the detailed treatment).

### Real-time frame pacing — software renderer only

| Treatment | Segment | Frames | p50 interval | p95 | Max | Mean rate | Wall time (journey time) |
|---|---|---:|---:|---:|---:|---:|---|
| Pixel | approach | 380 | 33.2 ms | 33.4 ms | 133 ms | 38 fps | 10.0 s (9.9 s) |
| | pickup → reveal | 130 | 33.4 ms | 66.7 ms | 150 ms | 26 fps | 5.1 s (5.0 s) |
| Soft 3D | approach | 201 | 50.0 ms | 100 ms | 233 ms | 20 fps | 10.2 s |
| | pickup → reveal | 60 | 83.4 ms | 183 ms | 233 ms | 10 fps | 5.7 s |
| Detailed 3D | approach | 102 | 400 ms | 867 ms | 1383 ms | 2 fps | 44.5 s |
| | pickup → reveal | 52 | 750 ms | 1050 ms | 1483 ms | 1 fps | 39.4 s |

These numbers show **relative cost on a CPU rasteriser at 1080 × 2340**, not phone performance. They must not be read as frame rates for the S24 Ultra or any GPU. Frame steps are clamped at 0.1 s, so on a device slower than 10 fps the journey slows down rather than skipping beats (seen above for the detailed treatment).

## Checks performed

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` — 17 unit tests: journey beats, repeated taps, ownership events, multi-phase steps, replay, invalid time; config validation and sample file; route continuity; attach preserves world transform; carrier path endpoints; resting box clear of the table | 17/17 pass |
| `npm run build` and `npm run build:review` | Pass. Vite warns that the single JS chunk exceeds 500 kB uncompressed (three.js). Not split in this stage |
| Browser checks (`e2e/review.mjs`, production review build, emulated phone): | **16/16 pass, 0 page errors** |
| · palette change recolours in place: same scene object and box, same geometry count, one canvas, colours and pixels changed | Pass |
| · prop world transform preserved at table → hands (max matrix delta 2.4e-7) and hands → table (1.1e-16) | Pass |
| · finger/palm penetration while holding ≤ 1.12 mm (limit 2 mm); IK reach ≤ 0.82 of full extension | Pass |
| · 8 rapid real taps at the pickup beat → exactly 1 pickup and 1 reveal (7 ignored) | Pass |
| · Restart from mid-journey → entrance, prop on table at rest pose, lid closed, hands hidden | Pass |
| · Pause freezes journey time; Resume continues | Pass |
| · hidden tab pauses and visible resumes (**simulated** `visibilitychange`, not a real background tab); returning visible does not override an explicit pause | Pass |
| · resize to landscape and back: drawing buffer, integer pixel scale and camera aspect update | Pass |
| · hands file blocked → actionable error; Retry recovers | Pass |
| · WebGL unavailable (simulated) → error, and "Show invitation details" opens the details | Pass |
| · six treatment switches → one canvas, same journey moment kept, no growth in GPU geometries/textures for a repeated treatment | Pass |
| · reduced motion → held keyframe shots joined by fades, no walking bob | Pass |
| · audio: begin tap starts the generated track, Pause suspends, Mute toggles | Pass (headless; nothing was listened to) |

Defects found and fixed during these checks: the WebGL availability probe leaked a context on every rebuild, and disposing a previous treatment's renderer fired its context-lost handler, which showed a false error after a few switches. One unit test was removed because it measured shoulder-to-anchor distance instead of the IK's wrist target; reach is now checked on the real rig in the browser.

## Limitations

- **No physical phone result yet.** All timings are software-rendered.
- The room, prop and hands are placeholders. Hand skin, sleeve and cuff choices are not proposals.
- Not listened to: audio was verified programmatically only.
- Hidden-tab and WebGL-failure checks use simulated events.
- Visual issues seen in the captures: the open lid fills the top of the reveal frame; the detailed table wood is soft at the closest view; soft-treatment walls read almost flat; the pixel treatment's in-world card text is deliberately low resolution (the HTML details panel carries the readable text).
- Details-panel text has not been tested with long multilingual strings or non-Latin scripts.
- Pixel ratio caps (2) and pixel width (288 target) are initial settings, not measured optima. Tune them on the phone with the development route.
- The development route is only built by `npm run build:review`; nothing is deployed.

## Phone review steps (S24 Ultra, pending)

1. On the PC: `npm run build:review && npx vite preview --host 0.0.0.0 --port 4173 --outDir dist-review`. Under WSL2 the port must also be reachable from the LAN (WSL mirrored networking or a Windows port proxy), or use `adb reverse tcp:4173 tcp:4173` over USB.
2. On the phone (Chrome, battery saver off, screen at default FHD+ resolution, phone not charging if possible): open `http://<PC-address>:4173/dev.html?t=pixel`.
3. Tap **Tap to begin**, let the walk finish, tap to pick up, wait for the reveal. Read the panel: `frame p50/p95/max`, `calls`, `tris`, `render` size. Screenshot the panel at the reveal.
4. Restart, then repeat for `t=soft` and `t=detailed`. Optionally try the pixel-width selector and compare.
5. Check: pause/resume, switching apps and returning, rotating the phone, rapid taps at the beats, palette swatches, sound and mute.
6. Record Chrome version, the device's display resolution setting and temperature notes. Remote timing is also available from `chrome://inspect` on the PC.

## Owner decisions requested

1. Which visual treatment (pixel, soft 3D, detailed 3D, or a direction between them) to take into Stage 2.
2. Hand quality direction: whether the Diva-derived rig/mesh is a suitable base to refine, or production hands need a different source.
3. Whether the test-room layout and box prop are useful for Stage 2 component work or should be replaced.

Stage 2 does not start until these are answered.
