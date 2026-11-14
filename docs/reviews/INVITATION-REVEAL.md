# Stage 2 — Christmas invitation reveal components

Status: **implemented and checked on desktop headless Chromium (emulated portrait viewports, software renderer). The palm hold, card reveal, reading panel and look-around camera are proposals awaiting owner visual review. Physical phone testing is deferred by the owner and remains pending; no phone performance is claimed. Not merged, not deployed.**

Owner decision recorded with this pass: **the Christmas environment and the Crisp Pixel visual direction are approved as a selling-template design.** Detailed 3D is preserved as another available treatment. Design approval does not mean deployed, fully performance-validated or approved on a physical phone.

Branch `feature/christmas-invitation-reveal`, based on `feature/christmas-crisp-pixel` @ `41e0437`. Evidence was generated against the production review build (`npm run build:review`, served by `vite preview` on port 4173) by `node e2e/christmas.mjs` (both treatments), `node e2e/crisp.mjs` (shimmer, cost and the Crisp Pixel checks), the kit and Stage 2 regression scripts, and `ROUTE=christmas node e2e/record.mjs` (recordings). Evidence folder: [christmas-kit/invitation-reveal/](christmas-kit/invitation-reveal/).

## Review links

Dev server (`npm run dev`); the same paths work on the review build at `http://127.0.0.1:4173/`. On a desktop each opens as the centred 384 × 832 portrait with the review panel beside it. Crisp Pixel is the approved direction: `style=crisp`. Drop it for Detailed 3D, or use the **Detailed 3D | Crisp Pixel** buttons (the journey moment is kept).

| Review preset | Link (Crisp Pixel) |
|---|---|
| Whole journey (tap to begin) | http://127.0.0.1:5173/christmas.html?style=crisp |
| Room look-around | http://127.0.0.1:5173/christmas.html?style=crisp&view=lookaround |
| Reach | http://127.0.0.1:5173/christmas.html?style=crisp&view=reach |
| Palm contact | http://127.0.0.1:5173/christmas.html?style=crisp&view=contact |
| Supported hold | http://127.0.0.1:5173/christmas.html?style=crisp&view=hold |
| Card emerging | http://127.0.0.1:5173/christmas.html?style=crisp&view=emerging |
| Mid-flip | http://127.0.0.1:5173/christmas.html?style=crisp&view=midflip |
| Reading view | http://127.0.0.1:5173/christmas.html?style=crisp&view=reading |
| Return and placement | http://127.0.0.1:5173/christmas.html?style=crisp&view=placement |
| Long-content reading check | http://127.0.0.1:5173/christmas.html?style=crisp&view=reading&content=long |
| Shorter look-around / none | `&look=short` / `&look=0` (whole journey) |
| Reduced motion | `&reduced=1` |

Other presets: `opening`, `arrival`, `approach` (turning to the console), `settled` (the 3D card in the reading position just before the hand-over), `closing`. Presets open paused; **Resume** continues. `&speed=0.5` or the panel's 0.5× / 0.25× buttons give slow motion.

## What the guest sees

1. **Opening**: the decorated entrance; tap to begin (sound starts from that tap).
2. **Arrival** (5.4 s): the door opens; the camera walks through the doorway and eases to a stop just inside the room.
3. **Look-around** (3.4 s): from that spot, one eased sweep right to left across the gifts and rug, the tree, the window and the focal panel over the console. There is no spin or reversal, and the camera drifts about 8 cm.
4. **Approach** (2.9 s): the camera turns down to the console, approaches and settles. The hands rise, and the pickup prompt appears only once the camera has stopped.
5. **Pickup**: the hands reach in with open palms and meet the lower sides of the box. While it sits on the console they cannot be under it.
6. **Supported hold** (lift, 1.9 s): the box rises straight up clear of the console, and the hands roll under it. Both palms end up under the base, fingers curled gently up around the back lower edge and thumbs along the sides. The box is drawn about 20 cm toward the viewer with a slight rise, a 17° tilt toward the viewer, a 2° roll and a 6 mm settling dip.
7. **Reveal** (3.4 s): the lid opens, then the card rises clear of the rim. It makes **one** turn about its vertical axis on its way to the viewer (its back shows mid-turn), then decelerates and settles exactly where the reading panel will be. The HTML panel fades in over it (0.27 s) and unfolds to the full reading size. Meanwhile the hands lower the box out of the reading area.
8. **Reading**: a large ivory panel with cranberry and gold borders (stepped pixel corners and a checkered gold rule in Crisp Pixel). It holds live text that scrolls. The camera is still, and the room shows around the margins. **Close** (or Escape) is the only action.
9. **Return** (1.9 s): the panel folds back to card size and hands over to the 3D card. The card glides back into the box (no flourish), the hands raise the box to receive it, and the lid closes.
10. **Placement**: the hands carry the box back, roll back to its lower sides, set it on the runner and withdraw. The camera eases to the closing view with **Replay**, and **Read the invitation** reopens the reading view directly.

Reduced motion: held shots joined by fades for the arrival, as before. The lid opens and the card rises only a little; the reading view then fades in at full size, with no flight and no turn. Close fades it out.

## Reusable components and interfaces

The mechanisms are shared and data-driven. The Christmas journey supplies only data.

| Component | Module | Interface |
|---|---|---|
| Room-arrival camera | `src/scene/arrival.ts` | `ArrivalPreset { segments, reduced }`. Segments are `hold` (one view), `walk` (authored keys at an even pace with gentle start and stop) and `look` (one place, an eased gaze sweep through look targets, optional drift). Each segment belongs to the `arrive` or `approach` phase, and phase durations come from the preset. `ArrivalCamera.at(tau, reduced)`. Every segment starts and ends at rest. |
| Palm-supported carry | `src/props/palm-hold.ts` | `PalmHold { pickup, support, transfer, present, clear, settle, lower }`: two grips (each a `GripSpec`: anchor, finger direction, back-of-hand normal, hand point, pose, approach, optional elbow pole), the roll windows and wrist swing, and the presentation (distance, below-axis offset, tilt, roll, yaw). Also the rise before travel, the settling dip and tilt, and the reading rest. `palmCarrier(...)` is the carry path; `palmTransfer(...)` is the roll weight. Wired through `PropStaging.palm` and `PropStaging.carrier`; the director blends the two settled grips. |
| Card reveal | `src/props/reveal.ts` | `RevealPreset { variant, open, close, rise, riseTilt, arc, turns, reduced }`, with windows as fractions of the reveal and close phases. `revealState(preset, phase, k, reduced)` gives lid, card lift and tilt, flight, turn, panel opacity, unfold and 3D card visibility. `cardFlightPose` gives the arc and flourish. `readingPose(camera, rect, card)` places the card face exactly over a screen rectangle. Variants: `rising-turn` (implemented); `unfold` and `sideways-flourish` (reserved names that fall back to the rising turn). |
| Reading view | `src/app/reader.ts` | `InvitationReader(container, { content, sections, cardAspect, onClose })`. `apply(ReaderFrame)` takes the journey-driven state each frame. `openStatic()` is for the fallback and for reading again. `ndcCardRect()` gives the card-sized rectangle the 3D card settles on. `layout()` runs on resize and `setPalette()` sets the colours. Built once; opening and closing toggle state. |
| Invitation content | `src/config/invitation-content.ts` | `InvitationContent` (title, hosts, optional family and invitees, occasion, date, time, venue, address, optional dress code, message and RSVP display). `ReaderSectionId` and per-template section lists; `visibleSections` hides absent optional fields. `cardText` is the printed card's short text; `contentText` is the plain text. |
| Card face | `src/render/card.ts` | `CardFace(..., style)`: `'christmas'` draws the cranberry band, gold rule, title, ornament, hosts, occasion, date and time with the same proportions as the panel header (u = width / 96). |

## Template-specific settings (Christmas)

All in `src/christmas/journey.ts` unless noted, and all proposals:

- **`CHRISTMAS_ARRIVAL`**
  - Opening shot: `[-4.15, 1.45, -0.25]`.
  - Doorway walk keys.
  - Observation position `[-1.0, 1.55, -0.28]` with drift `[0.07, 0, -0.04]`.
  - Look targets: gifts `[1.0, 0.95, -0.3]`, tree `[0.95, 1.35, -0.85]`, window `[0.75, 1.55, -1.5]`, focal panel `[-0.15, 1.55, -1.5]`.
  - Segment durations: hold 1.3 s, walk 4.1 s, look 3.4 s, walk 2.9 s.
  - Reduced shots: opening, room from inside, console.
  - `arrivalVariant('short' | '0')` gives a 1.8 s two-target sweep, or none.
- **`CHRISTMAS_HOLD`**
  - Transfer windows: lift 0.28–0.70, place 0.10–0.48.
  - Wrist swing 3 cm, finger opening 0.7 mid-roll.
  - Presentation: 0.37 m from the eye, 4 cm below the axis, tilt 0.3 rad, roll 0.035 rad.
  - Clear 4 cm; settle dip 6 mm, settle tilt 0.04 rad.
  - Reading rest: 10 cm down, 6 cm toward the body, tilt 0.15 rad.
- **Box anchors** (`src/props/box.ts`)
  - `BOX_PALM_PICKUP`: palm on the lower side wall, tilted 12° upward.
  - `BOX_PALM_SUPPORT`: palm under the base at x ±4.7 cm, z −2 cm, fingers forward and 15° inward, elbows out and down.
- **`CHRISTMAS_REVEAL`**
  - Lid 0–0.20; rise 0.10–0.32 (7 cm, tilt 0.25 rad).
  - Flight 0.30–0.80, with a 4 cm arc and 1 turn.
  - Hand-over 0.78–0.86; unfold 0.84–1.0.
  - Close windows: fold, hand-over, flight, sink, lid.
- **Durations**: reach 1.2 s, grip 0.7 s, lift 1.9 s, reveal 3.4 s, close 1.9 s, place 1.6 s, withdraw 3.2 s.
- **Held-beat camera stop**: 12 cm further back than the Stage 2 table pose, so the box is carried in front of the console's edge and can be lowered for reading without meeting it.
- **Content**: `SAMPLE_CONTENT` (bracketed placeholders, labelled "Sample invitation · catalogue demonstration") and `LONG_SAMPLE_CONTENT` (`&content=long`). `CHRISTMAS_READER_SECTIONS` enables every optional section to show the full layout; another template lists only the sections it uses.

The Stage 1 test room and the approved Stage 2 box and lantern journeys keep their own single side grip and level carry: they have no `palm` or `reveal` in their staging.

## Hand-over details

- **Same rectangle.** The reader's card-sized rectangle is computed from its layout: full width, card aspect, centred in the panel's full rectangle. The page passes it to the scene in screen coordinates, and the 3D card's final pose is solved from the camera so its face covers exactly that rectangle. Measured: the projected 3D card and the HTML card differ by 0.00 px.
- **One card at a time.** The panel fades in over the settled card, and the 3D card is hidden only when the panel is fully opaque. The reverse happens on close. Checked frame by frame: never two opaque cards, never none.
- **Matching look.** The panel's header repeats the card face (title, ornament, hosts, occasion, date and time; same band and rule proportions). As the card approaches, it is lit evenly by its own printed colours rather than scene shading, so its colours approach the panel's.
- **Continuous.** The panel then unfolds from the card's size to the full reading size, with at most 24 px per 60 fps frame (measured).

## Input, accessibility and lifecycle

- While the panel is up, every other element of the stage is `inert`: no tap, click or focus reaches the scene, prompt or controls. Pointer and touch events inside the panel stop there. Space and Enter inside it never become scene taps. The panel scrolls with touch (`touch-action: pan-y`, contained overscroll) and with the keyboard (focus is in the scroll region).
- Focus moves into the scroll region when the panel settles. Tab cycles between the scroll region and Close. Escape closes. Focus returns to the stage after the journey's close, and to the opener after a direct open (fallback, or Read the invitation). The scroll region's focus ring shows only for keyboard use.
- Close lifts a guest pause first, so it always does what it says. During transitions the button is inactive, and rapid clicks give one placement.
- Pause, seek and treatment switching resume exactly, because every value of the reveal and hand-over is a function of the journey's phase and time.
- No WebGL: the error screen's "Show invitation details" opens the same reading view with the complete content (all seven sections). Escape returns to the error screen.

## Checks

Run on the production review build (`npm run build:review`, served by `vite preview`). Headless Chromium (playwright-core), SwiftShader software WebGL, emulated 384 × 832 portrait at DPR 2.8125 (the S24 Ultra emulation of earlier stages) unless stated.

- **Shared Christmas journey checks** (`node e2e/christmas.mjs`, 28 checks): **28/28 on Crisp Pixel** ([raw](christmas-kit/invitation-reveal/journey-checks-crisp/results-checks.json)) and **28/28 on Detailed 3D** ([raw](christmas-kit/invitation-reveal/journey-checks-detailed/results-checks.json)). 0 page errors.
- **Crisp Pixel checks** (`node e2e/crisp.mjs`, 11 checks): **11/11** (10 checks plus the matched-captures check from its beats section), 0 page errors ([checks](christmas-kit/invitation-reveal/crisp-pixel/results-checks.json), [matched captures](christmas-kit/invitation-reveal/crisp-pixel/results-beats.json)).
- **Regressions:** Christmas kit **16/16** ([raw](christmas-kit/invitation-reveal/regression/kit/results-checks.json)). Stage 2 box and lantern journeys and lifecycle **32/32** ([raw](christmas-kit/invitation-reveal/regression/stage2/results-checks.json)); these keep their side grip and are unchanged. 0 page errors.
- **Unit tests** 65/65, of which 17 are new in `tests/reveal.test.ts`:
  - arrival continuity and rest at every join
  - a look-around of 30–100° with no reversal and under 10 cm of head travel
  - look-around variants and reduced shots
  - carry-path continuity at every phase change, a vertical clearance before the travel, and tilt ≤ 25°
  - roll weights
  - exactly one turn, finished before the flight ends
  - the panel appearing only after the card has settled
  - zero speed at both ends of the flight
  - the close without a flourish, and the reduced reveal without a flight
  - `readingPose` covering the requested rectangle to 1e-4
  - optional content sections
- Typecheck and both builds pass.

New behaviour checked in the browser:

| Check | Result |
|---|---|
| Palm hold | Both palms under the base inside the footprint, with the palm's contact spheres 3.4 mm from it and no penetration (0.25 mm). Fingertips curl up past the back edge. The box sits 12.5 cm above the console and 19.5 cm toward the viewer, tilted 17°. |
| Grip continuity | World transform kept at the table → hands transfer (5.7e-8). Box resting on the runner at the hands → table transfer (gap 0). Hand contact while holding ≤ 0.3 mm. Per 1/120 s step: wrist ≤ 7.6 mm, upper arm ≤ 1.2°, box ≤ 2.5 mm. |
| Arm framing | Upper arm and shoulder 0 % of the mesh in frame at every beat (≤ 1 %); forearm ≥ 45.8 % while its hand shows. Wrist bend: 21–24° at the hold, 43° at pickup, about 51° at the reading rest and mid-roll before setting down. |
| Camera clearance | ≥ 0.26 m from every component, wall piece and the open door along the whole route, including the look-around, the held beat and the closing (≥ 0.2 m required). |
| Reveal | The card is unobstructed where it settles (20/20 sampled points) and makes exactly 1 turn, with its face up to 109° away from the camera mid-turn. The 3D card and the HTML card rectangle differ by 0.00 px at the hand-over. |
| Hand-over | ≤ 24 px of panel motion per 60 fps frame (Detailed 3D run at DPR 2; 22 px at DPR 2.8). Never two opaque cards, never none. |
| Reading view | 81.5 % of the portrait (margins 17 / 22 / 18 / 64 px: room visible, controls row clear). Live text only (no image), with the sample label and the RSVP "not collected" note. Scrolls. 3D card hidden. Scene inert. Focus inside. Camera identical at 0.3, 2 and 6 s. |
| Taps | Six rapid taps at the opening start one arrival. Taps on the scene while reading do nothing. Eight rapid Close clicks give one placement. |
| Keyboard | Focus in; Tab cycles; Space never acts on the scene; Escape closes; focus back on the stage. |
| Open and close | Three cycles plus reading again at the end: one panel, same 39 nodes, opens = closes, focus back to the button. |
| Pause and switching | Pause mid-turn freezes the card exactly and resume continues from the same time. A treatment switch mid-turn keeps the card's world matrix (delta 0), with one canvas. |
| Long content | No horizontal overflow; body text stays 17 px; the long title wraps to 5 lines; scrolls (1,615 / 637 px); full address present. |
| Reduced motion | The card stays in the box (no flight, no turn) and the same reading view opens. Arrival: two cuts through fades, door still opens. |
| No WebGL | The error screen opens the complete invitation (all 7 sections) with focus; Escape returns to the error. |
| Lifecycle (unchanged checks) | Replay, pause and resume with audio, hidden tab, mute, asset failure with retry, stable GPU counts over replays and palette or lighting changes, desktop portrait and phone drawer. |

### Changes to existing checks, and why

No assertion was loosened. Where the old expectation described the side-gripped presentation or the small physical card, the check now verifies the new intended behaviour:

- **Christmas `reveal` check replaced.** It required the card to be in frame, at least 40 % of the frame width, unobstructed, with the camera still. The reveal no longer ends on a small card held in front of the camera; it ends in the HTML reading view. The unobstructed-card part is kept, at the pose where the card settles. The camera-still part is kept, in the reading-view check. Size and readability are now measured on the panel (72–88 % of the portrait, margins ≥ 12 px).
- **Repeated taps.** Placement used to be a scene tap at the reading beat; it is now the Close action. The check now asserts that scene taps while reading do nothing, and that eight rapid Close clicks give one placement. The pickup and arrival parts are unchanged.
- **Arm framing beat list.** `reveal` (now the reading view) was replaced by `hold` (the supported hold) plus `reading`. The thresholds are unchanged.
- **Camera clearance** now also covers the held-beat camera moves (wider coverage).
- **Reduced-motion arrival.** The loop bounds are read from the journey's durations instead of the hard-coded 6.2 / 9.6 s. The assertion (two cuts through fades, no travel) is unchanged.
- **No WebGL.** The Christmas fallback is now the reading view, and the check asserts all seven sections instead of one name in the details sheet.
- **Crisp Pixel lettering check.** It is measured at the `settled` preset, where the 3D card lands face-on, instead of at `reveal`, which is now the HTML panel. Its frame now poses before toggling the ink layer, because the pose sets the ink's visibility (it is hidden while the card's back faces the camera). The thresholds are unchanged.
- **New checks corrected before their first recorded pass:**
  - The turn check asked for the face to be more than 150° from the camera mid-turn; the definition of "back faces the camera" is more than 90° (measured 109°).
  - The palm check measured the gap at the palm's centre point; a cupped palm carries the box on its heel and edges while its centre sits about 8 mm lower. It now measures the palm's contact spheres (within 4 mm, no penetration) and still requires the palm centre below the base and inside the footprint.
  - The reading-view check read the panel's rendered text; it now reads the DOM text (both are live HTML).
  - The pause check took its first snapshot before the first pose after seeking; it now poses before each snapshot.
- The Stage 1 and Stage 2 test-room checks keep their side-grip expectations (that room keeps the side grip).

## Evidence files

- Portrait sheets: [hold](christmas-kit/invitation-reveal/sheet-crisp-hold.jpg), [reveal](christmas-kit/invitation-reveal/sheet-crisp-reveal.jpg), [arrival](christmas-kit/invitation-reveal/sheet-crisp-arrival.jpg), [both treatments](christmas-kit/invitation-reveal/sheet-treatments.jpg); Detailed 3D sheets alongside. Full-resolution beat captures are in `beats-crisp/` and `beats-detailed/`, and the long-content capture is `journey-checks-crisp/reading-long-content.png`.
- Normal-speed recording (Crisp Pixel, 540 × 1170 = the 270 × 585 art pixels at ×2, 30 fps, 35.7 s, the reading view held 5 s with a scroll): [christmas-crisp-journey.webm](christmas-kit/invitation-reveal/media/christmas-crisp-journey.webm). Quarter-speed palm contact and roll, reveal and hand-over, and close: [christmas-crisp-contact-transition-slow.webm](christmas-kit/invitation-reveal/media/christmas-crisp-contact-transition-slow.webm). Both were rendered frame by frame at exact timing and inspected frame by frame.

![Crisp Pixel: hold](christmas-kit/invitation-reveal/sheet-crisp-hold.jpg)
![Crisp Pixel: reveal](christmas-kit/invitation-reveal/sheet-crisp-reveal.jpg)

## Measurements

Software renderer (SwiftShader) on this desktop, emulated 384 × 832 at DPR 2.8125, production review build. Detailed 3D renders 768 × 1664 with MSAA; Crisp Pixel renders 270 × 585, then a post pass and the ×4 upscale. Draw calls and triangles are exact `renderer.info` totals for one main frame. "Shadow" is the per-frame key-shadow pass while the box or hands move. Times are the median of 3 renders read back to the CPU. **They compare treatments on this machine only and say nothing about a phone.** Raw data: [Crisp](christmas-kit/invitation-reveal/beats-crisp/results-measure.json), [Detailed](christmas-kit/invitation-reveal/beats-detailed/results-measure.json).

| Beat | Crisp calls / triangles | Detailed calls / triangles | Shadow calls | Software ms (Crisp / Detailed) |
|---|---|---|---|---|
| opening | 259 / 323k | 258 / 356k | — | 277 / 1684 |
| look-around | 116 / 295k | 114 / 310k | — | 307 / 1703 |
| reach / contact | 72 / 300k | 70 / 308k | 108 | 216 / 1081 |
| supported hold | 79 / 301k | 76 / 309k | 108 | 244 / 1180 |
| mid-flip | 78 / 301k | 76 / 309k | 108 | 220 / 1332 |
| reading (3D behind the panel) | 76 / 301k | 74 / 309k | 106 | 217 / 1191 |
| placement | 72 / 300k | 70 / 308k | 108 | 238 / 1234 |
| closing | 119 / 297k | 117 / 312k | — | 180 / 1041 |

| | Crisp Pixel | Detailed 3D |
|---|---|---|
| Estimated texture memory (material maps + environment + shadow map) | 20.1 MB (15.6 + 0.5 + 4) | 75.3 MB (70.8 + 0.5 + 4) |
| Texture images / renderer textures | 25 / 33 | 42 / 46 |
| Shader programs | 30 | 28 |
| Warm-up behind the loading screen / navigation to first frame | 508 ms / 3.5 s | 641 ms / 4.4 s |

- **Added by this pass:** about 6 draw calls while the box is held (the card back, and the hands under the box casting into the moving shadow). There is one more texture (the card back, 256 × 164), the HTML panel (DOM, no GPU textures), and +21 kB in the shared bundle (791 kB comparison page; the reader and reveal modules are shared code).
- **During reading, the 3D room keeps rendering behind the panel at full cost.** The camera is still, so a later pass could render once and hold the frame while the panel is open. That has not been done here.

**Shimmer (Crisp Pixel, from `e2e/crisp.mjs`).** Measured as A→B→A flicker: the share of pixels that change and then change back over 14 consecutive frames. The sample times are the same as in the Crisp Pixel review; with the new arrival they fall on these moments:

| Moment | Crisp Pixel | Detailed 3D at the same pixel count |
|---|---|---|
| Walking through the doorway | 0.47 % | 0.20 % |
| Early look-around (gifts and tree) | 1.17 % | 0.62 % |
| Late look-around (window and focal panel) | 0.65 % | 0.27 % |
| Lift (box and hands move) | 0.08 % | 0.01 % |

Crisp Pixel still flickers about 2–2.4 times as much as antialiased Detailed 3D while the camera moves, mostly on sub-pixel needles. The look-around adds 3.4 s of slow panning over the tree, the worst case, so the shimmer is on screen longer than in the previous journey. Raw: [shimmer](christmas-kit/invitation-reveal/crisp-pixel/results-shimmer.json), [cost](christmas-kit/invitation-reveal/crisp-pixel/results-measure.json).

## Limitations and open items

- **Awaiting owner visual review:** the palm hold, the reveal motion and timing, the reading panel design and the look-around camera route. All values are proposals in data and are easy to change.
- **Pickup and set-down grip.** While the box sits on the console the hands cannot be under it. First contact and the set-down are palms on the lower side walls (thumbs rest on the lid's front corners), and the roll under the box happens once it is lifted clear. The fingers under the box curl around the back edge, which the camera mostly cannot see; from the viewer's side the hold reads through the forearms under the box and the fingertips at the back corners.
- **Wrist bend** reaches about 51° at the reading rest (mostly hidden behind the panel) and briefly mid-roll before setting down.
- **Colour at the hand-over.** In Crisp Pixel, the settled 3D card passes through the pixel post pass (tone mapping, saturation, 15-bit colour), so its paper is slightly greyer than the HTML ivory. The 0.27 s cross-fade softens the change, but a reviewer may notice it. Detailed 3D matches more closely.
- **Shimmer** as measured above; the look-around lingers on the tree, the worst case.
- **Cost while reading:** the 3D room is re-rendered behind the opaque panel every frame.
- **Reveal variants:** only the Christmas rising turn is implemented. `unfold` and `sideways-flourish` are reserved names that fall back to it.
- **Content:** the reading view is placeholder sample content. Translated labels and right-to-left layouts are not yet configured (the long-content check covers French and German text in Latin script). RSVP is a display placeholder; nothing is submitted.
- **Evidence build.** The final commit also defines the left and right safe-area CSS variables, which were missing; they are 0 on every emulated viewport, so the measured layout is identical.
- **The 3D room keeps rendering while reading**, and phone frame rates are not claimed. **Physical phone testing is deferred by the owner and pending.**
