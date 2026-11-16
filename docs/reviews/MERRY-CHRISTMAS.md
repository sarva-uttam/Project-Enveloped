# Stage 2 — "Merry Christmas" template (owner design): refinement

Status: **the owner-approved refinement is implemented, inspected and checked on desktop headless Chromium (emulated phone screens, software WebGL). It awaits the owner's visual approval. Physical phone testing remains pending. Stage 2 is not complete: see [completion criteria](#remaining-stage-2-work-and-completion-criteria). Not merged, not deployed.**

Branch `feature/merry-christmas-refinement`, from `feature/merry-christmas-template` @ `459bee9` (the first implementation, 16 November 2026; summary in [History](#history-the-first-implementation)).

Sources:

- the owner's refinement direction of 17 November 2026: the latest approved changes, which take precedence
- `Christmas_Design_Clarifications_for_Claude.pdf` (16 November 2026)
- `ADQ - Christmas Magic V1.pdf` (the completed questionnaire)
- the floor plan, camera-journey drawing, reference images, music and campfire audio in `Christmas Template V1.zip` and beside it

Order of authority used: the refinement direction, then the clarifications, then the questionnaire, then the floor plan (relationships and orientation, with the approved enlargement), then the art references (identity, through Crisp Pixel). The method is written up for reuse in [the template workflow](../templates/TEMPLATE-WORKFLOW.md).

## Review links

Run `npm run dev`. The same paths work on the review build (`npm run build:review`, then `npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review`).

| View | Link |
|---|---|
| The guest journey (tap "Step inside") | http://127.0.0.1:5173/merry-christmas.html?panel=0 |
| With the review panel (beats, slow motion, orbit) | http://127.0.0.1:5173/merry-christmas.html |
| Knob grasp and turn | `?view=reachKnob&t=1.6` |
| Door guided inward | `?view=openDoor&t=0.7` |
| The continuous walk (sofa · tree · window · tree · fire) | `?view=walk&t=4.8`, `&t=7.5`, `&t=9`, `&t=11.5`, `&t=14` |
| Seated poker: grip · log contact | `?view=pokerReach&t=1.6`, `?view=poke&t=1.9` |
| Seated closed-gift pickup · supported hold | `?view=lean&t=1.3`, `?view=lift&t=2.7` |
| Ribbon loosening · sliding · cleared | `?view=untie&t=0.7`, `&t=1.4`, `&t=2.1` |
| Lid opening | `?view=openLid&t=0.9` |
| Envelope settles · letter slides out · unfolds | `?view=extract&t=0.1`, `?view=extract&t=1.6`, `?view=unfold&t=0.9` |
| Reading letter arrives · reading | `?view=arrive&t=0.4`, `?view=reading` |
| Ending (icon controls) | `?view=ending&t=3` |
| Reduced motion | add `&reduced=1` |
| The set without the journey | http://127.0.0.1:5173/merry-christmas.html?stops=1&view=overview (also `porch`, `knob`, `doorway`, `tree`, `window`, `approach`, `seated`, `poker`, `gift`, `ending`) |

To open the attendance demonstration, go to `?view=ending`, resume, and tap the right-hand button.

## Requirement checklist

Abbreviations: **U** unit test (`tests/merry-christmas.test.ts`), **B** browser check (`node e2e/merry-journey.mjs`), **V** inspected visually in captures and recordings. All code is in `src/templates/merry-christmas/`.

| Requirement | Where | Validation | Result / limitation |
|---|---|---|---|
| Object manifest; world units stated | `plan.ts` header | V; [plan diagram](merry-christmas/plan-route.svg) drawn from the live data | Done |
| Substantial construction, pixel style kept | `parts-*.ts`, `parts-decor.ts` | V | Done within the approved style (no voxel rule) |
| Room enlarged, not sparse | `plan.ts` (5.4 × 5.0 m) | U (area bounds) · V | Done |
| Armchair faces the table, as on the plan | `plan.ts` `ARMCHAIR.rot = 0` | U · V (overview) | Done |
| Seated reach before props; shoulder offset audited | `plan.ts` (`SEAT_EYE`, `POKER`, `STOOL`), `experience.ts` `SHOULDER_FWD` | B: every contact ≤ 0.92 of the arm (max measured 0.31 m) | Done; the 9 cm shoulder offset is retained and documented (placeholder arms reach 0.35 m) |
| Clear route, door swing, hand space; no floating props | `camera.ts`, `plan.ts` | U (walls, doorway, open leaf) · B · V | Done |
| Fuller tree; about ten gifts in stacks; stockings, bells, trinkets; Santa figures; bears; cushions and throw; chandelier; connecting greenery | `set.ts`, `parts-decor.ts` | V | Done: tree 2.45 m, 3 stacks and 3 singles (11 boxes), 5 stockings, 2 bell clusters, 5 miniature Santas, 3 bears, a candy-cane jar, a brass chandelier with greenery |
| Tree shimmer investigated | `e2e` measurement (below) | Measured | **Not reduced**: the texture-detail change made no measurable difference, so it was reverted. The remaining shimmer comes from fine frond and bulb geometry in the shared tree |
| Slower door approach | `timeline.ts` (4.6 s) | V | Done |
| Knob LEFT, hinges RIGHT, opens INWARD (real pivot) | `parts-porch.ts` `frontDoor` | B (world pivot and knob positions; inward travel) | Done |
| Grasp, close, turn, guide, release, withdraw, pass through | `experience.ts` (`reachKnob`, `openDoor`, `DOOR_MOTION`) | B (holding only after closure; grip connected while guided, ≤ 3 cm; withdraws; door past 80° at the threshold) · V · slow clip | Done |
| Admire while walking; no stops; smooth joins | `camera.ts` `MERRY_WALK`, `WalkRoute` | U (C1 speed, accel and angular-accel bounds, no stops, walk-to-sit velocity continuity) · B | Done |
| Gentle walking motion; off when seated or reduced | `camera.ts` `walkOffset` | U · B (under 1.5 cm, mid-walk) | Done |
| Window from a distance; no neighbouring house; fence, bushes, snow, sky; frost; cool light | `paint.ts`, `parts-porch.ts` `gardenOutside`, `parts-room.ts` `bigWindow`, `lighting.ts` | V | Done. A shooting star was **not added** (optional) |
| Stepped Crisp Pixel fire; restrained embers | `parts-room.ts` `Fire` | V | Done (cell-quantised flame, stepped-time flicker, smaller core, fewer sparks) |
| Seated poker: grip, tip meets a log, the log moves by contact, embers, lower out of view | `experience.ts` `posePoker`, `POKE` | B (no movement before contact; the log moves and stays; restrained embers; lowered off its stand) · slow clip | Done |
| Seated closed-gift pickup and support transfer | `experience.ts` `poseGift`, `poseHands` | B (seated; closed throughout; both hands) · V | Done |
| Flexible ribbon: loosen, collapse, slide round edges, drape, fall; clears before the lid | `ribbon.ts` | U (no lid or wall penetration; length conserved within 12 %; gone after release) · B (cleared before the lid; support during the lid) · slow clip | Done |
| Envelope flight; separate folded letter extracted; unfold; out of frame; re-enters | `reveal.ts`, `envelope.ts` `FoldedLetter` | B (diagonal settle; separation; envelope out of frame; unfolded; leaves the top) · V · slow clip | Done |
| Clean reading transition, one content source | `reveal.ts`, `letter.ts` (`--mc-enter`) | B (only one letter on screen; opaque paper) · V frame by frame in the slow clip | Done: the 3D letter leaves through the top before the HTML letter enters from the top |
| Close and reopen; X clear of Sound and Share; no re-trigger or jitter | `letter.ts`, `page.css` | B | Done |
| Ending: fire is the subject; Christmas framing; seated | `camera.ts` `ending`, `endingLean` | B · V | Done. The tree is not in the ending frame: a portrait frame at the seat is about 42° wide. Mantel garland, stockings and the opened gift frame the fire instead |
| Icon-only controls: small Replay, large Eye, small attendance; names, focus, targets, pressed state | `icons.ts`, `page.ts`, `page.css` | B (labels, sizes, order, focus ring, no overlaps at 384 × 832 and 412 × 915) | Done |
| Attendance demonstration; says nothing is sent; no network | `rsvp-demo.ts` | U · B (choose, confirm, change, close; no "sent" claim; zero requests) | Done. Production RSVP not built (later stage) |
| Tap sequence and input rules kept | `timeline.ts` | U · B | Done |
| Lifecycle: pause, hidden tab, audio, replay, reduced motion, resize, failure, no-WebGL | `page.ts`, `experience.ts` | B (pause freezes the ribbon; hidden tab during the unfold; replay resets the log, ribbon, letter and choice) | Done |
| Costs controlled; before and after reported | `e2e/merry-compare.mjs` | Measured (below) | Done; software timings are not phone results |

## Conflicts and how they were resolved

- **Poker position (plan: against the back wall, right of the fireplace).** A poker there is out of a seated reach. It now leans in a low brass stand just right of the seat, its handle about 0.6 m high. An upright handle at about 0.85 m is beyond the placeholder arm from a floor cushion, wherever it stands.
- **Gift position (drawing: among the presents by the tree).** It now rests on a walnut stool at the seat's left, between the tree and the fireplace. That keeps it within the seated reach and apart from the decorative presents.
- **Shoulder offset.** Audited: the placeholder arm is about 60 % of an adult arm. Props were moved first, and the 9 cm offset is kept so that the knob and the held box stay within 0.92 of the arm. Production hands would remove it.
- **Door swing.** The door opens to 135° rather than 90°, so the open leaf folds back toward the front wall instead of filling the view inside the doorway. The leaf hangs flush with the porch face and pivots on its room-side edge.
- **"Pause" in the drawing at the window and tree.** Superseded by the direction to admire while walking. The window keeps a gentle slowdown, but never a stop.
- **Ending composition.** The drawing's "end holding the gift" was already replaced by the seated ending in the clarifications. The ending now sits back slightly for a wider frame, and leans in for each fire-tending gesture.

## Layout and route

![Plan and route](merry-christmas/plan-route.svg)

The diagram is generated from `plan.ts` and `camera.ts` by `node e2e/merry-plan.mjs`. The object manifest is in the header of `plan.ts`.

## Evidence

Simulated renders of the review route (headless Chromium, SwiftShader), not device recordings. Every frame is stepped at exactly 1/20 s, so playback speed is exact.

- **Normal-speed guest journey:** [merry-journey.webm](merry-christmas/media/merry-journey.webm). Taps come 1.5 s after each prompt. The invitation is read for 6 s with a slow scroll, then closed. The ending is held through the first fire-tending gesture.
- **Quarter-speed clips:** [door](merry-christmas/media/merry-door-slow.webm) · [poker](merry-christmas/media/merry-poker-slow.webm) · [ribbon and lid](merry-christmas/media/merry-ribbon-slow.webm) · [letter extraction, unfold and reading handover](merry-christmas/media/merry-letter-slow.webm).
- **Paused frames at every checkpoint:** [beats/](merry-christmas/beats/) (`node e2e/merry-beats.mjs`); set views in [stops/](merry-christmas/stops/).
- **Matched before and after portraits:** [compare/before](merry-christmas/compare/before/) and [compare/after](merry-christmas/compare/after/), with the same labels (porch, door, walk-window, seated, poker, held, flight, reading, ending). Beat names differ between the revisions, so each label maps to the equivalent moment.
- **Journey check captures and results:** [journey/](merry-christmas/journey/) (`results-checks.json`).

### Internal visual review

These defects were found in the rendered frames and fixed before delivery:

- the knob mirrored onto the hinge side
- the open door filling the view inside the doorway
- the window plane never added: an edit had commented out the call on the same line
- distant sight lines through the lower window hitting the snow ground (now real fence and bushes)
- the 3D letter looking grey under an early dim
- a loud tartan floor cushion in every seated view (now plain evergreen)
- a tight ending crop
- the hand losing the knob as the door swung away (the body now leans in and the release comes earlier)

The browser checks caught several over-extended reaches that are now fixed: the knob, the poker handle, the held box, the ribbon release, the lowered poker and the ending gesture.

## Checks

- Typecheck; production build; review build.
- Unit tests: **81/81** (the Merry Christmas file has 16).
- Merry Christmas browser checks: **82/82, no page errors** (`node e2e/merry-journey.mjs`; 384 × 832 and 412 × 915 emulated).
- Earlier suites, rerun against the review build into a scratch folder (committed evidence untouched), all with 0 page errors:
  - Christmas journey (`e2e/christmas.mjs`): **28/28**, and **28/28** on Crisp Pixel (`EXTRA=style=crisp`).
  - Crisp Pixel checks (`ONLY=checks e2e/crisp.mjs`): **10/10**.
  - Kit checks (`ONLY=checks e2e/kit.mjs`): **16/16**.
  - Stage 1 comparison with box and lantern (`e2e/review.mjs`): **32/32**.

Changed expectations, explained in the test file:

- **Beat names:** knob and door, one walk, a seated lean, the extract, unfold and arrive beats.
- **Plan checks:** the armchair now faces the table; the seated reach covers the poker and the stool.
- **The doorway band:** now limited to the wall's thickness, because the knob stance stands on the porch beside the opening.

The continuity, speed and 62°/s turn limits are unchanged. These are functional checks. They do not prove artistic quality or phone performance.

## Measurements (software renderer: comparative only)

The same 384 × 832 portrait at DPR 2.8125 for both revisions, from `node e2e/merry-compare.mjs`, with matched moments. Texture memory is estimated from image sizes: width × height × 4 bytes, × 4/3 when mipmapped.

| Moment | Draw calls | Triangles | Shader programs |
|---|---|---|---|
| Porch | 288 → 314 | 520k → 552k | 28 → 29 |
| Door (hand on it) | 519 → 501 | 822k → 916k | 32 → 33 |
| Walking past the window | 56 → 76 | 313k → 346k | 32 → 33 |
| Seated at the fire | 83 → 89 | 317k → 338k | 32 → 33 |
| Poker | 360 → 384 | 716k → 745k | 32 → 33 |
| Box held open | 372 → 418 | 718k → 756k | 34 → 36 |
| Flight | 93 → 100 | 324k → 334k | 35 → 37 |
| Reading | 78 → 79 | 323k → 334k | 35 → 37 |
| Ending | 83 → 98 | 317k → 345k | 35 → 37 |

- **Textures:** 106 → 108, an estimated 22.6 → 22.8 MB.
- **Ready (load and shader preparation, to the first rendered frame):** 4.1 → 4.3 s on this machine.
- **Route chunk:** 104 → 127 kB (37 → 46 kB gzip).
- **Software frame timings** were measured (median of 12 synchronous paused-frame renders), but they are noisy. They do not capture GPU completion, so they are omitted here. They are in `compare/*/costs.json`.
- **Lights:** no light was added per bulb. The chandelier candles and the decoration lights use the existing stepped halo pass. The dynamic lights are the existing set, with the moonlight's range raised slightly for the larger room.
- **Hands:** while visible they still trigger the per-frame shadow update.
- **Tree shimmer:** the mean per-pixel luminance change in the tree's screen box, between renders 1/30 s apart while walking past it, was 17.3 (0–255 scale) at both foliage-detail settings (0.7 and 0.45). Hiding the halos lowered it only to 17.0. The metric is dominated by legitimate camera motion, so no shimmer reduction is claimed. The setting stays at its approved value.

## Limitations and open decisions

- **Placeholder hands:** short reach (0.35 m); the props were placed for it, and the shoulder sits 9 cm forward in this template. Production hands are still an open decision.
- **Tree shimmer:** not reduced (see above). A real reduction needs changes to the shared tree's fronds and bulbs, which also affect the earlier templates.
- **Tree in the ending frame:** not included; see the checklist.
- **Shooting star:** optional; not added.
- **Audio rights:** the music (made with Suno) and the campfire recording ("Soundspace") still need their commercial licences confirmed. The sound effects are synthesised placeholders.
- **Lettering font:** none bundled. Host names use the device's script font.
- **Attendance:** a local demonstration only. Production RSVP is a later stage.
- **Verification:** physical S24 Ultra testing is pending. All checks here are emulated, with software WebGL.
- **Invitation content:** placeholder sample text until real customer information is supplied.

## Remaining Stage 2 work and completion criteria

Stage 2's pass 4 (the combined sample: the first Christmas template) is complete only when all of these hold:

1. **Owner visual approval** of this refinement, including the local reach deviations (poker stand and gift stool).
2. **Owner decisions** on:
   - the music and campfire licences
   - the placeholder sound effects
   - production hands
   - the lettering font
3. **Fixes** from the owner's review, with the checks rerun: unit tests, `node e2e/merry-journey.mjs`, typecheck, both builds, and the earlier suites.
4. **Physical S24 Ultra check** (performance, audio, touch, scrolling), or the owner's explicit acceptance without it.
5. **The owner's stage decision** to merge. Deployment is separate.

Stage 3 is not started.

## History: the first implementation

Built on 16 November 2026 on `feature/merry-christmas-template`, ending at `459bee9`. Its review is in this file's Git history. It established:

- the separate template runtime on the shared Crisp Pixel pipeline, kit, lighting and arm rig
- the porch-to-living-room set
- the clarified tap sequence: start, gift, automatic opening, envelope
- the scrollable letter
- the owner's music and campfire audio
- the owner's two decisions: a fireside floor cushion, and the Q10 extras included

The refinement above replaces its door push, scenic stops, standing gift pickup, rigid ribbon, card handover and text-labelled ending buttons.
