# Stage 2 — Christmas camera and reveal demonstration

> **Update, 14 November 2026:** the arrival, the held beat and the reveal of this journey were reworked in the invitation reveal pass (room-arrival look-around, palm-supported hold, card reveal into an HTML reading view): see [INVITATION-REVEAL.md](INVITATION-REVEAL.md). The beats and figures below describe the earlier demonstration (`feature/christmas-journey`).

Status: **implemented and checked on desktop headless Chromium (emulated portrait viewports, software renderer). A proposal awaiting owner review: the room layout, camera route, stops and timings are not approved. Physical phone testing is deferred by the owner and remains pending; no phone performance is claimed.**

Branch `feature/christmas-journey`, based on `feature/christmas-kit` @ `8917114`. Evidence generated against the production review build (`npm run build:review`) by `node e2e/christmas.mjs` (raw data: [christmas-kit/journey/results.json](christmas-kit/journey/results.json)), `node e2e/kit-plan.mjs` and `ROUTE=christmas node e2e/record.mjs`.

This demonstration shows the reusable Christmas room, a directed camera and the approved two-handed box interaction working together. The Stage 1 test room stays a test fixture and does not define this design. The owner's Christmas reference image guided the room's arrangement (entrance, console with a framed focal wall, tree by the window, gifts and rug); dimensions were adapted to camera clearance and hand reach.

A second styling treatment of this same journey, **Crisp Pixel**, is compared in [the Crisp Pixel review](CRISP-PIXEL.md) (`?style=crisp`, or the top-bar switch).

## Review links

Dev server (`npm run dev`); the same paths work on the review build at `http://127.0.0.1:4173/`. On a desktop each opens as the 384 × 832 portrait with the review panel beside it; on a phone the panel is a collapsed **Review** drawer inside the stage.

| Beat | Link |
|---|---|
| Whole journey (tap to begin) | http://127.0.0.1:5173/christmas.html |
| Opening | http://127.0.0.1:5173/christmas.html?view=opening |
| Arrival | http://127.0.0.1:5173/christmas.html?view=arrival |
| Approach | http://127.0.0.1:5173/christmas.html?view=approach |
| Contact | http://127.0.0.1:5173/christmas.html?view=contact |
| Lift | http://127.0.0.1:5173/christmas.html?view=lift |
| Reveal | http://127.0.0.1:5173/christmas.html?view=reveal |
| Placement | http://127.0.0.1:5173/christmas.html?view=placement |
| Closing | http://127.0.0.1:5173/christmas.html?view=closing |
| Labelled top-down plan with the camera passage | http://127.0.0.1:5173/kit.html?view=top |

Presets open paused; **Resume** (or the panel's beat buttons) continues. Options: `&light=evening|neutral|night`, `&glow=halo|none`, `&palette=christmas-luminous|christmas-evergreen|marigold-dusk|ivory-walnut`, `&speed=0.5` (slow motion). The panel shows the active palette, lighting and glow, offers orbit inspection (a separate mode that pauses the journey) and live cost figures.

![Desktop: the portrait stage with the review panel beside it](christmas-kit/journey/desktop-christmas-1440x900.png)

## Top-down plan

![Labelled top-down plan: entrance hall, door, console, tree, rug, camera passage and stops](christmas-kit/journey/plan-top-down.jpg)

The plan is turned so the walk runs up the portrait: the entrance hall is at the bottom, the room above it.

| Area | Position (metres, room centre at 0, 0) | Notes |
|---|---|---|
| Entrance hall | x −4.50 … −1.84, z −1.30 … 0.80 | Runner rug, two floor lanterns, cranberry panels on the door wall, warm ceiling light. Only what the opening shot needs. |
| Door | in the left wall, centre z −0.25; 0.86 × 2.05 m | The existing hinged door opens into the room (0 → 90°), carrying the entrance wreath on its hall face. Lit greenery frames both faces. |
| Room | x −1.70 … 1.70, z −1.50 … 1.50, 2.6 m high | Open front (review cameras). |
| Console and invitation box | console x −0.70 … 0.40 against the back wall; box at (−0.15, 0.804, −1.276) on the velvet runner | Interaction zone 0.36 × 0.30 m kept clear. Focal panel above it: wreath, lit garland with velvet-bowed corners; tall candlesticks either side. |
| Tree and gifts | tree at (0.95, −0.78), radius 0.56 m, on a velvet skirt | Gifts round the stand; a second gift group on the rug. |
| Decorative boundaries | cranberry panels on every wall; window greenery; pedestal with lantern beside the door | Wall pieces, panels, greenery runs, furniture and gifts are the boxes used by the clearance check. |
| Clear camera passage | the dashed line and the pale band on the plan (0.4 m wide) | Checked: the camera keeps ≥ 0.2 m from every component, wall piece and the swinging door along the whole route. |

### Camera stops and the interaction position

| # | Stop | Camera position → look-at (m) | When |
|---|---|---|---|
| 1 | Opening: the decorated entrance | (−4.15, 1.45, −0.25) → (−1.84, 1.18, −0.25) | Before the first tap |
| 2 | Doorway | (−1.78, 1.52, −0.27) → (0.10, 1.22, −0.55) | End of the arrival |
| 3 | Tree moment | (−1.10, 1.50, −0.33) → (0.90, 1.08, −0.78) | Early in the approach |
| 4 | Console lean (interaction position) | (−0.15, 1.22, −0.976) → (−0.15, 0.78, −1.316) | Hands, pickup, reveal, placement |
| 5 | Closing | (0.05, 1.52, 0.62) → (−0.04, 1.08, −1.30) | After the hands withdraw, with Replay |

The console stops (lean and reading) keep exactly the offsets from the box that were approved in Stage 2 pass 1, so the measured hand framing and reveal readability carry over unchanged.

## The sequence

| Beat | What happens | Duration |
|---|---|---|
| Opening | Composed portrait of the decorated entrance. **Tap to begin** starts the music from that gesture. | until the tap |
| Arrival | The door swings open on its hinge (0.2–2.6 s). The camera starts walking at 1.4 s, with the door already half open, and passes through the doorway on a clear line. Taps are ignored. | 6.2 s |
| Approach | The room opens up. The tree gets a short readable look, then the camera turns and settles at the console. One continuous walk from the hall: even speed between a gentle start and stop, so speed doesn't change at the beat boundary. | 3.4 s |
| Hands and pickup | The forearms rise into view; **Tap to pick up the invitation** appears once the camera is still. | 0.9 s, then waits |
| Contact and lift | The approved two-handed grip and lift, unchanged. Hands and forearms are visible; upper arms and shoulders stay out of frame (measured). | 1.1 + 0.6 + 1.5 s |
| Reveal | The lid opens and the card rises to face the camera. The camera holds still while reading; **Details** opens the accessible text sheet. | 1.8 s, then waits |
| Placement | **Tap to place it back**: the lid closes, the box returns to the runner and is resting there before the hands let go. | 0.6 + 1.4 + 0.6 s |
| Closing | The hands withdraw (0.9 s) while the camera eases back over 3.2 s into the closing view. **Replay** appears. | 3.2 s |

Reduced motion (system setting): the camera holds three shots (opening, tree moment, console) joined by 0.35 s fades instead of travelling; the door still opens.

| Opening | Arrival | Approach | Contact |
|---|---|---|---|
| ![](christmas-kit/journey/beat-1-opening.jpg) | ![](christmas-kit/journey/beat-2-arrival.jpg) | ![](christmas-kit/journey/beat-3-approach.jpg) | ![](christmas-kit/journey/beat-4-contact.jpg) |

| Lift | Reveal | Placement | Closing |
|---|---|---|---|
| ![](christmas-kit/journey/beat-5-lift.jpg) | ![](christmas-kit/journey/beat-6-reveal.jpg) | ![](christmas-kit/journey/beat-7-placement.jpg) | ![](christmas-kit/journey/beat-8-closing.jpg) |

Normal-speed recording, rendered frame by frame so the playback speed is exact: [christmas-kit/journey/christmas-journey.webm](christmas-kit/journey/christmas-journey.webm). Beats were tapped 1.5 s after each prompt appeared.

## Configuration the owner can direct

Every camera position, look-at, stop, duration, the door timing, the walk start and the reduced-motion shots live in one object, `CHRISTMAS_JOURNEY` in `src/christmas/journey.ts`. Beat presets are `CHRISTMAS_PRESETS` in `src/app/app.ts`. The room is `buildVignette` in `src/christmas/vignette.ts` (reusable components from `src/christmas/`).

How it fits the shared mechanism (nothing is forked):

- The journey state machine gains an optional **arrival** beat between the opening tap and the approach. It is used only when a design has an entrance, so the Stage 1 journeys are unchanged.
- The approved box takes its rest pose and camera stops from the design. Its hold pose is derived from the reading camera exactly as before.
- The contact field for the hands is the console top and runner.
- The Christmas set (room, lights, glow, camera route) is loaded only by the Christmas route, so the comparison page doesn't carry the kit.

## Checks

`e2e/christmas.mjs` against the review build, emulated 384 × 832 portrait at DPR 2.8125 (the earlier S24 Ultra emulation):

| Result | Check |
|---|---|
| Pass | camera route (entrance -> console, and the closing move) keeps >= 0.2 m from every component, wall piece and the swinging door; near plane 0.02 m |
| Pass | the box rests on the runner anchor (exact), door closed at the opening and fully open (90 deg) before the camera is within 0.25 m of the doorway |
| Pass | console: one box instance; world transform preserved at the table->hands transfer |
| Pass | console: box resting on the runner (gap < 1 mm, on the console, upright) at the hands->table transfer |
| Pass | console: hand contact while holding < 2 mm; reach <= 1 |
| Pass | console: hand motion continuous from pickup to withdraw; hands clear of the console and box outside the grip |
| Pass | console: hands enter and leave outside the frame (no pop-in) |
| Pass | console: arm framing at every beat: upper arm/shoulder <= 1% of its mesh in frame; forearm >= 25% while its hand is in view |
| Pass | reveal: card fully in frame and at least 40% of the frame width; every sampled point of the card is unobstructed (no lid, finger, decoration or interface); camera still while reading |
| Pass | 6 rapid taps at the opening start the arrival exactly once; 8 at each beat give one pickup, one reveal, one placement |
| Pass | closing offers Replay; replay returns to the entrance: door closed, box on the runner with the lid shut, hands hidden |
| Pass | audio starts from the start tap; pause freezes the journey and suspends audio; resume continues |
| Pass | hidden tab pauses and visible resumes; mute toggles |
| Pass | reduced motion: the camera holds shots (two cuts, each through a fade) instead of travelling; the door still opens |
| Pass | no WebGL: error shown and the invitation details remain reachable |
| Pass | asset failure shows an actionable error; retry recovers the Christmas scene |
| Pass | repeated replays and palette/lighting changes keep one scene and stable GPU geometry/texture counts |
| Pass | desktop: centred 384x832 portrait stage, review panel beside it (not over it) |
| Pass | phone 412x915 (emulated): stage fills the viewport; review panel is a collapsed drawer; prompt and controls inside |

19 of 19 pass, 0 page errors. The closest the camera comes to any component, wall piece or the swinging door along the whole route is 0.26 m (the tree's bounding box, during the closing move). The door is fully open before the camera is within 0.25 m of the doorway. At the reveal the card is 206 × 128 CSS px, fully in frame, and all 20 sampled rays from the camera reach the card first.

On this run two checks first failed because of the checks themselves: a fixed 1.2–1.5 s wait was shorter than one software frame at DPR 2.8. They now wait for the next frame, up to 60 s, and pass. The clearance check also found a real problem: the first closing view brought the camera within 14 mm of the tree's bounds, so the closing camera was moved.

Also run: typecheck, `npm run build`, `npm run build:review`, unit tests (44 tests), the kit checks (16 of 16) and the approved box and lantern journeys (32 of 32, rerun because shared code changed), all with 0 page errors.

## Measurements (software renderer, comparative only)

SwiftShader in headless Chromium on this desktop. The timings compare runs on this machine with each other; they say nothing about a phone.

| Beat | Main pass calls | Main pass triangles | Shadow pass (per frame) | Software ms/frame |
|---|---|---|---|---|
| opening | 257 | 356,264 | static (not re-rendered) | 2,156 |
| arrival | 200 | 344,238 | static (not re-rendered) | 1,937 |
| approach | 109 | 310,986 | static (not re-rendered) | 1,967 |
| contact | 69 | 307,730 | 107 calls, 210,002 tris | 1,124 |
| lift | 70 | 307,586 | 107 calls, 210,002 tris | 1,190 |
| reveal | 71 | 307,886 | 107 calls, 210,002 tris | 1,178 |
| placement | 69 | 307,730 | 107 calls, 210,002 tris | 1,167 |
| closing | 116 | 312,056 | static (not re-rendered) | 1,127 |

- **Opening:** it has the most draw calls (257). Seen from the hall, the whole room behind the wall is still drawn, because there is no occlusion culling. A possible optimisation, not done: hide the room's contents until the door starts to open.
- **Hand and box beats:** the key light's shadow is re-rendered every frame (107 calls, 210k triangles) so the box and hands cast correct shadows on the runner. That roughly doubles the triangles drawn per frame in those beats.
- **Texture memory (estimated):** 75.1 MB in 41 images, of which materials 70.6 MB, environment 0.5 MB, shadow map 4 MB. Same method as the kit: RGBA8 at 4 B/px, ×4/3 with mipmaps.
- **Loading:**
  - downloads: the route's chunk is 31 kB compressed, the shared chunk 185 kB, and the hands model 1.26 MB
  - first frame: 4.3 s after navigation, warm browser cache, software renderer
  - warm-up (shader compile and upload behind the loading screen): 1,156 ms, 26 shader programs
- **Comparison page bundle:** 714 kB → 757 kB raw (about +11 kB gzipped). The Christmas kit loads only on the Christmas route, but the three.js classes it uses are bundled with three.js in the shared chunk.
- **Frame rate:** none is given. This software renderer draws about 0.5 frames per second, which says nothing about a phone. The recording is instead rendered frame by frame at exact normal speed.

## Limitations

- **Physical phone testing is deferred by the owner and still pending.** Frame rates on the S24 Ultra are unknown.
- The layout, camera route, stops and timings are a proposal. The final template layout and camera await owner approval.
- While the hands or box move, the key light's shadow is re-rendered every frame so their shadows on the runner are correct. This is the largest per-frame cost of the interaction beats (see measurements). A cheaper option, a dedicated shadow light for only the box and hands, was considered and not built: it would weaken the static shadows.
- The entrance hall exists only for the opening shot (no back wall behind the camera).
- Hands, sleeves and the box remain the placeholder pass 1 assets.
- The arrival is 6.2 s and the whole travel 9.6 s. The owner may prefer it shorter: the walk speed and door timing are single values in the configuration.
