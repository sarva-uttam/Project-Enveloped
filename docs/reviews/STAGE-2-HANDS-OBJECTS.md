# Stage 2 review — pass 1: final Stage 1 adjustments and the first hands-and-objects pass

Status: **implemented and checked on desktop headless Chromium (emulated phone viewports, software renderer). Awaiting owner review. Samsung S24 Ultra testing pending.**

Branch `feature/stage2-hands-objects`, based on `feature/graphics-comparison` @ `6970012` (Stage 1 history preserved). Evidence generated 13 November 2026 against the production review build (`npm run build:review`, `vite preview`). Raw data in [stage-2/](stage-2/): `results.json` (captures, real-time measurements, checks), `motion-box.json` / `motion-lantern.json`, `perf.json`; recordings in [stage-2/media/](stage-2/media/).

Owner decisions this pass implements are recorded in [DECISIONS.md](../DECISIONS.md). Upcoming Stage 2 passes, not started: environment pieces, camera/reveal components, a combined sample.

## Review links

| Link (dev server, `npm run dev`) | Shows |
|---|---|
| http://127.0.0.1:5173/?t=detailed | Normal portrait journey with the invitation box |
| http://127.0.0.1:5173/?t=detailed&prop=lantern | Normal portrait journey with the lantern |
| http://127.0.0.1:5173/dev.html?t=detailed | Diagnostic view beside the portrait: prop selector, **Slow pickup (0.25x)**, speed, resolution, orbit inspection |
| http://127.0.0.1:5173/dev.html?t=detailed&frame=wide | Development only: wider inspection filling the desktop window |

Add `&view=opening|reach|contact|lift|hold|place|release` to jump to a paused preset, `&palette=ivory-walnut` for the second palette. The same paths work on the review build at `http://127.0.0.1:4173/`.

## 1. Desktop portrait review

On a desktop the page shows the reference phone portrait — 384 × 832 CSS px, the Stage 1 S24 Ultra emulation — centred in the window on a quiet background and scaled as a whole to fit (`src/app/frame.ts`). Because the stage keeps its phone layout size and is scaled with a CSS transform, the camera framing, tap targets and overlay layout are exactly those of the phone viewport; the canvas renders at device pixel ratio × scale so scaling up does not blur it. A wide window does not widen the stage. On a phone (coarse pointer, small screen) the stage fills the visible viewport using `100dvh` (follows the browser's changing toolbar height) and the safe-area insets. The diagnostics panel sits outside the stage on a desktop and stays on the development route; `dev.html?frame=wide` offers the wider inspection view explicitly.

![Desktop window with the centred portrait stage](stage-2/desktop-portrait-1440x900.png)

The 384 × 832 reference is an emulation value. The actual CSS viewport of the owner's phone (display-size setting, Chrome's toolbars) must be read during the phone test (the development panel's first line shows it).

## 2. Arm framing

Owner rule: normal gameplay shows hands, wrists and forearms; biceps and shoulders stay out of frame.

**Measurement.** `src/hands/framing.ts` assigns every third vertex of the skinned arm mesh to the part its strongest bone belongs to (upper arm; forearm incl. wrist twist; hand incl. fingers), skins it to the current pose and projects it. The review check reports, per beat, the share of each part's vertices inside the frame.

**What was wrong.** With the Stage 1 framing, at contact and placement 16% of the upper-arm mesh (elbows and the lower upper arms) sat in the bottom corners, a sliver of upper arm entered the frame before the hands at the hand beat, and while waiting only 3–4% of each forearm was visible (the forearms left through the side edges, so the hands looked detached).

**Change** (shoulder, elbow targets and entry/withdrawal paths adjusted together, no clipping or hiding of arm parts):

| | Stage 1 | Stage 2 |
|---|---|---|
| Shoulder (eye-relative, right; left mirrors) | (0.142, −0.33, 0.02) | (0.21, −0.34, 0.03) |
| Elbow pole (shared) | (0.75, −1, 0.35) | (1, −1.4, 0.2) |
| Lantern grip elbow pole (blended in during the reach, out during the withdrawal) | — | (3, −1, 0.6) |
| Waiting wrist | (0.17, −0.345, −0.25) | (0.12, −0.33, −0.28), fingers forward |
| Entry/exit (hidden) wrist | outside the side edges | unchanged (re-verified with the new shoulder) |

The values came from a measured search over shoulder and pole positions with a reach limit (≤ 0.95 of full extension) and the contact/penetration checks, then the waiting pose was searched for forearm visibility.

**Result (skinned-mesh share in frame).**

| Beat | Box: upper arm / forearm | Lantern: upper arm / forearm (right hand) |
|---|---|---|
| Waiting | 0% / 54% | 0% / 54% |
| Reach (mid) | 0% / 40–42% | 0% / 54–55% |
| Contact | 0% / 74–75% | 0% / 65% |
| Lift (mid) | 0% / 49–50% | 0% / 66–67% |
| Hold | 0% / 38–39% | 0% / 83% |
| Carry (mid) | 0% / 37–39% | 0% / 83–84% |
| Placement | 0% / 74–75% | 0% / 61–62% |
| Release | 0% / 53% | 0% / 58–60% |
| Entering / leaving | 0% / 0% (hands outside the frame) | 0% / 0% |

Reach peaks at 0.93 (box, waiting) and 0.95 (lantern, hold). Cut mesh ends and sleeve openings are at the shoulder end of the upper-arm mesh, which is never in frame.

## 3. Test palettes

"Lagoon evening" (blue) is retired from the choices. Two warm **test palettes, pending owner approval** (catalogue designs will have their own approved palettes):

- **Marigold dusk** (kept): sleeve slate blue `#5d6b86` → warm charcoal `#4d4045`; key light `#ffc58a` → `#ffd2a3` to reduce the orange cast on skin and walls. All other slots unchanged.
- **Ivory & walnut** (new): warm ivory walls `#eee3cf`, walnut trim/floor/table `#5a3a28` / `#76503a` / `#4f3222`, muted-rose runner `#b98078`, burgundy box `#6d1f2b` / lid `#84303c` with antique-gold ribbon `#c9a35a`, ivory card `#fbf4e6` with dark-brown ink, antique-gold accent `#b8924a`, warm charcoal sleeve, warm-white key light.

Changes go through the existing material slots only; skin is not a palette slot. Captures: [box hold, ivory](stage-2/box-detailed-hold-ivory.jpg), [lantern hold, ivory](stage-2/lantern-detailed-hold-ivory.jpg).

## 4. Hands and objects

### Component boundaries

| Shared mechanism (unchanged by a new prop) | Object-specific definition (`src/props/<prop>.ts`) |
|---|---|
| Arm rig, IK with fixed elbow sign, finger pose controls (`src/hands/rig.ts`) | Grip anchor(s) on the prop and the **hand point** that meets each anchor |
| One-off grip settle against the contact geometry (`settleGrip`, two modes) | Which mode: `bisect` (fingers lie on a flat face) or `close` (fingers close until they touch, for wrapping a bar) |
| Journey state machine, tap beats, repeated-tap protection, per-prop durations (`src/scene/journey.ts`) | Finger poses: grip, open (approach) and release |
| Ownership: table anchor ↔ carrier with `Object3D.attach`; placement snapped exactly onto the support before release (`src/app/experience.ts`) | Approach clearance (along the back of the hand, against the fingers, up) |
| Director: eases hands, carrier and camera between keys; equal easing for position, orientation and fingers; free (non-gripping) hand behaviour (`src/scene/director.ts`) | Contact geometry (signed-distance field of the prop's solid parts) |
| Lifecycle: pause, hidden tab, replay, reduced motion, audio, loading/failure (`src/app/`) | Staging: support pose, hold pose, carry end, placement pose, arc height, camera keys, optional elbow pole |

The contract is `HeldProp` / `GripSpec` / `PropStaging` in `src/props/types.ts` — deliberately small: two props, not a general animation framework.

### The two grips

| | Invitation box (baseline) | Lantern (new) |
|---|---|---|
| Hands | Both | Right hand; the left hand waits with it, then lowers out of view as the right hand reaches |
| Anchor | Middle of each side wall, a little toward the guest | Top of the arched handle bar |
| Hand point on the anchor | Palm centre | Palm side of the finger bases (the bar lies across the proximal phalanges, not under the palm) |
| Hand orientation | Palms flat on the walls, fingers along them toward the back | Back of the hand up, fingers crossing the bar away from the guest (hook grip) |
| Fingers | Settle to the largest clear curl against the flat wall | Close from a hook-ready open pose until each digit touches the bar; thumb closes over the near side |
| Weight | Held between the palms | Hangs below the hand |
| Action | Lift → present (lid opens, card rises) → carry (lid closes) → place back on the same spot | Lift (the guest straightens up; camera rises) → hold (flame brightens) → short carry → place on a new spot 14 cm to the right |
| Contact at the held grip | ≤ 1.12 mm | ≤ 0.23 mm |

**Why the lantern needed its own definitions, not the box grip stretched:** a bar must sit under the finger bases with the fingers wrapping it; the box's "palm centre on the anchor, largest clear curl" would put the palm on the bar, and a bisection on curl can skip past a thin bar to a closed fist. The hand must come from above with the fingers already softly hooked: the flat reach pose spread the little finger into the curved side of the handle as the hand came down (6.7 mm). The handle is 21 cm above the lantern's base; leaning over the table, the shoulder is only ~20 cm above the top, so the lantern could not be lifted clear without the guest straightening up (the lantern's camera keys rise with the lift). The shared elbow pole let the elbow into the frame while the hand was up at the handle, so the lantern grip carries its own elbow pole.

### Placement and release

At the hands-to-table transfer the carrier is now set to the placement's exact end pose before the table takes the prop. Previously the transfer used the carrier's last rendered pose: in real time the last frame can fall just short of the phase end (prop a few millimetres above the support), and replayed presets never posed it at all (the lantern was left at its start spot; the box hid this because it returns to its start spot). The support check records, at the transfer, the gap between the prop's base and the surface under it (runner or bare wood), whether it is over the table, and its tilt.

### Presets and route

Both demonstrations use authored camera keys (the box's are the Stage 1 keys; the lantern's are proposals for the owner's route) and the same short entrance walk. Presets: `opening`, `reach`, `contact`, `lift`, `hold`, `place`, `release` (Views menu or `&view=`). The prop selector is a development comparison control (`dev.html` panel or `&prop=`), not a customer option.

## Evidence

### Matched portrait captures

Emulated S24 Ultra portrait (384 × 832 CSS px, DPR 2.8125), Detailed 3D, marigold palette unless named. Each column is the same preset for both props.

| Preset | Box | Lantern |
|---|---|---|
| Opening | ![](stage-2/box-detailed-opening.jpg) | ![](stage-2/lantern-detailed-opening.jpg) |
| Reach | ![](stage-2/box-detailed-reach.jpg) | ![](stage-2/lantern-detailed-reach.jpg) |
| Contact | ![](stage-2/box-detailed-contact.jpg) | ![](stage-2/lantern-detailed-contact.jpg) |
| Lift | ![](stage-2/box-detailed-lift.jpg) | ![](stage-2/lantern-detailed-lift.jpg) |
| Hold | ![](stage-2/box-detailed-hold.jpg) | ![](stage-2/lantern-detailed-hold.jpg) |
| Placement | ![](stage-2/box-detailed-place.jpg) | ![](stage-2/lantern-detailed-place.jpg) |
| Release | ![](stage-2/box-detailed-release.jpg) | ![](stage-2/lantern-detailed-release.jpg) |
| Hold, ivory & walnut | ![](stage-2/box-detailed-hold-ivory.jpg) | ![](stage-2/lantern-detailed-hold-ivory.jpg) |

Comparison options (same presets): [box pixel contact](stage-2/box-pixel-contact.jpg) · [box pixel hold](stage-2/box-pixel-hold.jpg) · [box soft contact](stage-2/box-soft-contact.jpg) · [box soft hold](stage-2/box-soft-hold.jpg) · [lantern pixel contact](stage-2/lantern-pixel-contact.jpg) · [lantern pixel hold](stage-2/lantern-pixel-hold.jpg) · [lantern soft contact](stage-2/lantern-soft-contact.jpg) · [lantern soft hold](stage-2/lantern-soft-hold.jpg).

### Recordings

Rendered deterministically (fixed 1/30 s steps, every frame rendered and captured), so playback speed is exact even though the software renderer is slow; Detailed 3D, 480 × 1040, VP9 WebM, the beats tapped after a 1.5 s pause:

- [Box, full journey, normal speed](stage-2/media/box-journey.webm) · [box, contact and release at 0.25×](stage-2/media/box-contact-release-slow.webm)
- [Lantern, full journey, normal speed](stage-2/media/lantern-journey.webm) · [lantern, contact and release at 0.25×](stage-2/media/lantern-contact-release-slow.webm)

These are simulated renders of the scene, not screen recordings of a device.

### Motion (deterministic, 1/120 s steps, pickup → withdraw)

| | Box | Lantern |
|---|---:|---:|
| Acceleration spikes (any channel) | 0 | 0 |
| Peak upper-arm angular speed | 178 °/s | 173 °/s |
| Peak wrist speed | 1.19 m/s | 0.80 m/s |
| Finger-curl reversals (twitch) | 0 | 0 |
| Hands in frame when appearing / disappearing | no / no | no / no |
| Max penetration while the grip is held | 1.12 mm | 0.23 mm |

## Rendering cost (Detailed 3D)

`e2e/perf.mjs`: frozen frame per preset, N = 5 renders each, one-pixel read-back after each render. Draw calls and triangles are exact. **Times are from SwiftShader, a CPU rasteriser, on this desktop — comparable only with each other, not a phone frame rate.** Render resolution 768 × 1664 (384 × 832 CSS px at the treatment's pixel-ratio cap of 2). "Unique" = triangles of the visible meshes in the scene graph (before culling, drawn once); "as built" = everything drawn in the frame (main pass + the per-frame lamp shadow pass; the window shadow is static and not redrawn).

| Prop | Preset | Unique meshes / triangles | As built: calls / triangles | Main pass only: calls / triangles | Software ms (as built) | Main pass at pixel ratio 1.5 / 1 |
|---|---|---|---|---|---:|---|
| Box | Opening | 89 / 13,026 | 108 / 15,370 | 77 / 10,288 | 277 | 157 / 80 ms |
| | Contact | 97 / 48,634 | 82 / 80,530 | 43 / 39,840 | 712 | 407 / 218 ms |
| | Hold | 97 / 48,634 | 84 / 80,842 | 45 / 40,152 | 628 | 374 / 195 ms |
| | Placement | 97 / 48,634 | 82 / 80,530 | 43 / 39,840 | 718 | 418 / 219 ms |
| Lantern | Opening | 94 / 13,952 | 113 / 17,018 | 82 / 11,214 | 259 | 161 / 82 ms |
| | Contact | 102 / 49,560 | 90 / 82,454 | 51 / 41,042 | 632 | 368 / 189 ms |
| | Hold | 102 / 49,560 | 95 / 83,274 | 56 / 41,862 | 603 | 351 / 180 ms |
| | Placement | 102 / 49,560 | 91 / 82,306 | 52 / 40,894 | 612 | 378 / 186 ms |

The Stage 1 Detailed 3D optimisations are retained (static window shadow, table-focused lamp shadow, loading warm-up). The lantern adds 9 meshes / 926 triangles; its four glass panes are transparent (drawn after the opaque pass, no shadows). The placeholder hands (35,608 triangles, skinned) remain the largest single cost and are drawn in the main pass and the lamp shadow pass. No graphics setting was lowered in this pass; the pixel-ratio cap stays at 2 pending the phone comparison (the development panel's resolution selector compares 1 / 1.5 / 2 / 3 on the device).

### Real-time frame pacing — software renderer only

Environment: headless Chromium 156.0.8078.4, WebGL renderer `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)` — a CPU rasteriser on this Windows/WSL2 desktop. Emulated viewport 384 × 832 CSS px at DPR 2.8125; Pixel renders 270 × 585 ×4, Soft and Detailed 768 × 1664. Intervals are `requestAnimationFrame` gaps, rendering included.

| Treatment | Prop | Segment | Frames | p50 | p95 | Max | Peak calls / triangles |
|---|---|---|---:|---:|---:|---:|---|
| Pixel | box | approach | 333 | 33 ms | 50 ms | 167 ms | 61 / 35,958 |
| | | pickup → hold | 129 | 33 ms | 67 ms | 117 ms | 36 / 35,970 |
| Soft 3D | box | approach | 195 | 50 ms | 100 ms | 367 ms | 60 / 40,212 |
| | | pickup → hold | 58 | 100 ms | 183 ms | 250 ms | 35 / 40,800 |
| Detailed 3D | box | approach | 108 | 350 ms | 700 ms | 1,300 ms | 110 / 80,530 |
| | | pickup → hold | 54 | 667 ms | 1,350 ms | 1,400 ms | 84 / 80,842 |
| Detailed 3D | lantern | approach | 102 | 417 ms | 700 ms | 1,667 ms | 115 / 82,454 |
| | | pickup → hold | 50 | 633 ms | 683 ms | 917 ms | 95 / 83,274 |

These say nothing about the S24 Ultra's frame rate. Frame steps are clamped at 0.1 s, so here the journey runs slowly rather than skipping beats. Loading: application JavaScript 186,015 bytes gzip, CSS 1,848, placeholder hands GLB 1,289,148; the lantern adds no files.

## Checks

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` — 30 unit tests (24 from Stage 1 incl. motion rules, plus 6 new: support height on runner vs bare wood and every rest/place pose standing on it; carrier path continuous at every phase boundary for both props; per-prop phase durations; box and lantern grips object-specific) | 30/30 pass |
| `npm run build`, `npm run build:review` | Pass (Vite's existing warning: one JS chunk over 500 kB uncompressed) |
| Browser checks, `e2e/review.mjs` against the review build (emulated phone viewports unless stated) | **32/32 pass, 0 page errors** |
| · palette change recolours in place (same scene and objects) | Pass |
| · box / lantern: one prop instance; world transform preserved at table → hands (max matrix delta 3.8e-7 / 1.5e-7) | Pass ×2 |
| · box / lantern: at the hands → table transfer the prop rests on its support (gap 0, over the table, upright) and does not move while the fingers open | Pass ×2 |
| · box / lantern: contact while holding ≤ 1.12 / 0.23 mm (limit 2 mm); reach ≤ 0.89 / 0.95 | Pass ×2 |
| · box / lantern: hand motion continuous pickup → withdraw at 120 Hz (max arm-bone step 1.48° / 1.44°, wrist 9.9 / 6.7 mm, prop 2.4 / 2.1 mm) | Pass ×2 |
| · box / lantern: grip settles cleanly (≤ 1.12 / 0.36 mm through grip, hold and release) and the hands stay ≥ 1 mm clear of table and prop outside it | Pass ×2 |
| · box / lantern: hands enter and leave outside the frame (no pop-in) | Pass ×2 |
| · box / lantern: arm framing at every beat — upper arm 0% (limit 1%), forearm ≥ 37% / ≥ 54% while its hand is in view (limit 25%) | Pass ×2 |
| · desktop (not emulated as a phone): centred 384 × 832 portrait at 1440 × 900, 1920 × 1080 and 900 × 600 windows; canvas, controls, prompt and top bar aligned inside it; camera aspect identical to the phone | Pass |
| · phone viewports 360 × 780, 412 × 915, 384 × 832 (emulated): stage fills the viewport; controls inside, clear of the edges | Pass ×3 |
| · prop switches (lantern, box, lantern, box): one canvas, same beat kept, no GPU geometry/texture growth for a repeated prop | Pass |
| · 8 rapid real taps at the pickup beat → exactly 1 pickup and 1 reveal | Pass |
| · Restart → entrance, prop on the table, lid closed, hands hidden | Pass |
| · Pause/Resume; hidden tab pauses and visible resumes (**simulated** `visibilitychange`); explicit pause survives returning | Pass ×3 |
| · resize to landscape and back | Pass |
| · hands file blocked → actionable error; Retry recovers | Pass |
| · WebGL unavailable (**simulated**) → error, and the invitation details open | Pass |
| · six treatment switches → one canvas, moment kept, no resource growth | Pass |
| · reduced motion → held shots joined by fades | Pass |
| · reveal: card is the focus; details announced, open on request, close without advancing | Pass |
| · audio: begin tap starts the generated track; Pause suspends; Mute toggles | Pass (headless; nothing was listened to) |
| Motion probe `e2e/motion.mjs`, both props | 0 spikes, 0 finger reversals (table above) |
| Cost probe `e2e/perf.mjs`, both props | Table above |

Test changes: the ownership check now runs for both props and adds the support/placement assertions; the motion-continuity check runs for both props; the WebGL-failure, desktop and phone checks use the development route with its panel hidden (the same page, with the measurement hook). No assertion was loosened. After the full check run, the lantern's candle was shortened (cosmetic: the flame was hidden behind the cap at the held beat) and the matched captures and lantern recordings were regenerated; the hands, grips and staging did not change.

## Limitations

- **No physical phone result.** All layouts are emulated viewports; all timings are from a software renderer. The emulated 384 × 832 viewport is not a tested device.
- The room, both props and the hands are placeholders. The hand mesh is unchanged from Diva-2026 (short stylised arms: the framing works within that limit); skin has no subsurface scattering.
- The lantern's camera keys (rise with the lift, pan to the new spot) and the hands' side entry are proposals within the owner's control of the camera route.
- The lantern carry is one-handed; the free hand lowers out of view. A two-handed or steadying-hand variant is not built.
- The handle is rigid (a fixed arch, not a swinging bail).
- Pixel's in-world text is not legible and the crisp Diva-style pixel treatment is not built in this pass.
- The box card text was tested with the sample text only; long or non-Latin text is untested. The lantern carries no printed invitation; its details are available from **Details** at the held beat and in the failure fallback.
- Audio was not listened to; hidden-tab and WebGL-failure checks use simulated events.
- Isolated ~1.3–1.5 s real-time frames on the software renderer (both props, both builds since Stage 1) remain unexplained.

## S24 Ultra test (pending)

1. Phone: Developer options → USB debugging on; connect by USB and accept.
2. PC: `npm run build:review && npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review`.
3. PC, desktop Chrome: `chrome://inspect/#devices` → Port forwarding → `4173` → `localhost:4173`, enable.
4. Phone, Chrome: `http://localhost:4173/?t=detailed` (box) and `http://localhost:4173/?t=detailed&prop=lantern` (lantern).
5. Play each journey through at normal speed; repeat with the second palette swatch.
6. `http://localhost:4173/dev.html?t=detailed` → **Slow pickup (0.25x)**, tap: inspect contact and, after the hold, the placement and release. Use the prop selector for the lantern.
7. Check Pause/Resume, switching to another app and back, Restart, rotation, rapid taps at each beat, Details at the held beat.
8. Note from the panel: first line (CSS viewport and DPR, i.e. the real viewport to replace the 384 × 832 reference), `render` size, `frame p50/p95/max`, `calls`/`tris`; try the resolution selector. Record Chrome version, display-size setting and whether the phone got warm.
