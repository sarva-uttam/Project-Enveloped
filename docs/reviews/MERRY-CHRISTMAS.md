# Stage 2 — "Merry Christmas" template (owner design): art and interaction pass

Status: **the reference-led art and interaction pass is implemented, inspected and checked on desktop headless Chromium (emulated phone screens, software WebGL). It awaits the owner's visual review; nothing here is visually approved. Physical phone testing remains deferred by the owner. Stage 2 is not complete: see [completion criteria](#remaining-stage-2-work-and-completion-criteria). Not merged, not deployed.**

Branch `feature/merry-christmas-art-pass`, from `feature/merry-christmas-refinement` @ `d1ebe6e` (the refinement of 17 November 2026; summary in [History](#history)).

## Sources and reference map

- The owner's art and interaction direction of 17 November 2026 (latest written instructions: behaviour and corrections).
- The approved floor plan and camera-journey drawing (`Christmas Template V1.zip`, used since the first implementation): placement, orientation and route. **The new reference ZIP contains no floor plan or camera notes**, so the approved plan in `plan.ts` keeps that authority.
- The owner's reference ZIP `Christmas magic.zip` (nine images, all inspected at full resolution):

| File | What it is | Governs here |
|---|---|---|
| `Pixel-art Christmas wonderland living room.png` (941 × 1672) | The full composed room | Overall direction: abundance, warm wood, cranberry fabrics, layered greenery with warm lights, gold highlights against a cool snowy night, depth. **Not** the layout (the plan governs) and **not** the view outside (its snowy houses yield to the written garden instruction) |
| `Christmas pixel icon reference sheet.png` (1536 × 1024) | Six buttons: pause, sound, share, replay, eye, envelope with check | Button styling and icon language (cranberry face, stepped gold border, dark offset shadow, ivory symbols, holly) |
| `Christmas pixel art reference atlas-1.png` | Tree, bows, baubles (red, gold, ivory), candy canes, gingerbread, toys, papers, gift boxes | The tree dressing, gift wrapping, bows |
| `Christmas toy and fireplace atlas-2.png` | Rocking horse, train, fireplace parts, tools, wreaths, garlands | The rocking horse, garlands, bows, fire tools |
| `Christmas Mantel Pixel Art Reference Sheet-3.png` | Candles, village houses, nutcrackers, stockings, books, carousel, snow globes, bells | The mantel and the bookshelf |
| `Christmas furniture and tabletop pixel atlas-4.png` | Armchair, upholstery, cushions, knitted throws, table, runner, candles, lanterns, mugs, cookies | Furniture, cushions, the table setting |
| `Christmas treats and textiles pixel art atlas-5.png` | Gingerbread, bowls, rug and textile patterns, Santa, poinsettia, snow globes, pinecones | Textiles, the bauble bowl, poinsettias |
| `Christmas sleigh and lighting pixel atlas-6.png` | Sleigh, reindeer, bells, bows, lanterns, light and material swatches | Lighting balance, material swatches |
| `Christmas Pixel Prop Reference Atlas.png` | Summary of props, including the envelope and letter card | Envelope and letter design |

The sheets were used as references only: no sheet, background or grid cell is placed in the scene or the interface. Everything is built from geometry and small canvas or SVG drawings made in code.

## Review links

Run `npm run dev`. The same paths work on the review build (`npm run build:review`, then `npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review`).

| View | Link |
|---|---|
| The guest journey (tap "Step inside") | http://127.0.0.1:5173/merry-christmas.html?panel=0 |
| With the review panel (beats, slow motion, orbit) | http://127.0.0.1:5173/merry-christmas.html |
| Entrance: arriving · grasp and turn · guiding · through the gap | `?view=approachDoor&t=3.3`, `?view=reachKnob&t=1.25`, `?view=openDoor&t=0.55`, `?view=openDoor&t=1.3` |
| The continuous walk (sofa · tree · window · tree · fire) | `?view=walk&t=3`, `&t=5.5`, `&t=8`, `&t=10.5`, `&t=12.5` |
| Seated poker | `?view=pokerReach&t=1.6`, `?view=poke&t=1.9` |
| Gift: side grip · held · ribbon drawn off · strands falling | `?view=grip&t=0.9`, `?view=lift&t=2.8`, `?view=untie&t=1.6`, `?view=untie&t=2.45` |
| Lid · envelope in the box | `?view=openLid&t=0.8`, `?view=awaitEnvelope` |
| Envelope settles · letter slides out · unfolds · glides | `?view=extract&t=0.1`, `?view=extract&t=1.6`, `?view=unfold&t=1.0`, `?view=unfold&t=2.0` |
| Handover (3D letter at rest · live paper fading in) · reading | `?view=arrive&t=0.3`, `?view=arrive&t=0.62`, `?view=reading` |
| Ending with its frame | `?view=ending&t=4` |
| Reduced motion | add `&reduced=1` |
| The set without the journey | http://127.0.0.1:5173/merry-christmas.html?stops=1&view=overview (also `porch`, `knob`, `doorway`, `tree`, `window`, `approach`, `seated`, `poker`, `gift`, `ending`) |

Replay: at `?view=ending` resume, tap the left button; the opening waits for "Step inside". Attendance: the right button.

## What changed against each requested correction

Abbreviations: **U** unit test (`tests/merry-christmas.test.ts`), **B** browser check (`node e2e/merry-journey.mjs`), **W** watched (stills, contact sheets or recordings inspected by eye), **M** measured. Code is in `src/templates/merry-christmas/`.

| Correction | What changed | Where | Validation | Result / limitation |
|---|---|---|---|---|
| Reference-led art upgrade | Warm plank walls above the cranberry wainscot; garlands with warm lights swagged along the wall tops with bows; bunting across the chimney breast; nutcrackers flanking the mantel; hanging gold stars and snowflakes (lowest 2.0 m); a walnut bookshelf (books, snow globe, miniature houses, nutcracker, carousel, potted tree, greenery and bow); a rocking horse by the tree; three more poinsettias; a dressed coffee table (runner with holly and tassels, cocoa mugs, cookie plate, brass bowl of baubles); a holly pillow on the sofa | `parts-festive.ts`, `set.ts`, `plan.ts` manifest | W (journey stills, set views, [reference comparison](merry-christmas/reference/reference-vs-implementation.jpg)) | Done as a translation of the reference's art direction into a moving room, not a reproduction from every view. Abundance kept off the route, the hand space and the gift's stool |
| Tree full and extravagant | Red satin ribbon swagged round it; seven large velvet bows; 26 large baubles in red, gold and ivory in clusters; candy canes; a bold double gold topper; the existing ~10 gifts in stacks, plus the rocking horse | `parts-festive.ts` `treeDressing`, `set.ts` | W | Done |
| Tree shimmer investigated | Sub-pixel sensitivity measured (below). Removing the shared tree's sub-pixel bead garland in this template measurably helped; removing the needle texture did not | `set.ts` | M (matched views; matched normal-speed clips `merry-tree-pass.webm`) | **Partly reduced** (3.17 → 3.07 on the metric, about 3 %). Residual shimmer remains: it comes from the shared tree's thin frond edges, which only a change to the shared tree (affecting earlier templates) would cure |
| Furniture and textiles | The existing cranberry sofa and armchair, tartan, snowflake and holly cushions, cream throw; the table setting above | `set.ts`, `parts-festive.ts` | W | Done within the existing furniture; the armchair still faces the table as on the plan |
| Fireplace and shelves | Nutcrackers, bunting, stockings, village, candles, lantern; the bookshelf right of the fireplace | as above | W | Done. Poker reach, log contact and embers unchanged (B) |
| Lighting | Unchanged rig; warm walls now carry the light; gold, cranberry and green read in the stills; bright centres on flames and bulbs; no camera-following light | `lighting.ts` (unchanged) | W | Kept. Ivory surfaces use slight self-light so they do not go grey |
| Door entrance (the close lean rejected) | One continuous action across approachDoor, reachKnob and openDoor: walk up the porch, slow (never stop) as the **left** hand reaches the knob from a normal standing height (no dip, no lean), keep creeping while it closes and turns, follow the knob inward while the hand guides the door to about 20°, let go and pass through the latch-side gap as the leaf swings on, handing the velocity to the walk. Knob raised to 1.05 m. Shared door-swing curve for camera, hand and door | `camera.ts` `EntranceRoute`, `plan.ts` `DOOR_SWING`, `knobWorld`, `experience.ts` | U (no stationary interval; velocity handed to the walk; knob within the left arm while held; standing height kept; leaf ahead of the camera by > 0.15 m along its arc) · B (left hand approaches then holds; grip connected while guided; releases and withdraws; passes inside the doorway; no stationary interval) · W (stills, slow clip, normal-speed journey) | Done. Knob left, hinges right, inward swing kept. **Limitation:** with the placeholder arm (0.35 m) the guest stands about 0.3 m from the door while reaching; production hands would allow a longer, more relaxed stance |
| Continuous walking | Kept; the walk now starts inside the room already moving, eases gently, gaze swings retimed so turning stays under the 62°/s limit | `camera.ts` | U · B | Done; reduced motion keeps the same sequence |
| Gift grasp (the wrist bend rejected) | Poses first: palms on the side faces near the front edge, the forearm turned in so the hand reads outside the box's silhouette; the same grip, fixed in the box's frame, from pickup through the lift (no support transfer mid-lift); for the ribbon the left hand eases under the box's left end while held still. Smaller box (21.5 × 15 × 18 cm) turned square to the guest; a shorter lean; the cushion hidden once sat on | `experience.ts` `giftPlace`, `GRIP_BOX`, `plan.ts` `GIFT` | B (seated, closed through grip and lift, within reach, both hands visible) · W (close-up stills; slow clip) | Done; no stand-up or lunge. **Limitation:** placeholder hands; the grip reads mostly as the wrists and backs of the hands at the box's sides |
| Ribbon flexible throughout | Bow loops collapse; band slack droops and slides over the edges; loose strands are arc-length chains that dangle and sway from the pinch; after release they keep deforming (free ends lag and flutter) while falling toward the lap and out of the frame; the fall carries into the lid beat (no pop). Width follows each strand's tangent | `ribbon.ts` | U (no lid or wall penetration; length within 12 %; shape keeps changing while falling; gone before the lid opens) · B (keeps deforming through the final visible fall; cleared before the lid) · W | Done (deterministic, no cloth engine) |
| Envelope | Larger (18.5 × 12.5 cm) and closer at its settle; pixel-art ivory paper with a gold edge and corner flourishes, paper thickness with a gilt edge, a flap with a gold edge and a cranberry star lining, a cranberry wax seal with a gold snowflake and holly; the flight's path and character unchanged | `envelope.ts`, `reveal.ts` `REVEAL.envSpan` | B (settles in view at a diagonal) · W | Done |
| Letter-to-reading continuity | The letter emerges, clears, unfolds with a rise and a small dip, then glides toward the guest along a gentle arc (growing as it nears) to rest exactly on the reading paper's rectangle; its face is drawn from the reading paper's measured layout (frame, holly corners, line positions, casing). The live paper fades in over it in about 0.24 s; the 3D letter is then hidden; the room dims only after. No exit from the frame, no slide, no size jump | `reveal.ts`, `envelope.ts` `FoldedLetter.drawFace`, `letter.ts` `measureHandover`, `page.ts` `syncHandover` | B (never a blank frame; while both show their edges coincide within 2 % of the width; brief overlap ending with the live paper only; cream colours) · W (frame by frame in stills) | Done. The invitation is 88 % of the portrait width with an internal scroll; the sample content stays labelled |
| Interface controls | Pixel-art buttons drawn in code after the icon sheet: shadow, stepped gold border, cranberry face with a darker band, ivory symbol with a gold highlight, holly; alternate symbols for play, muted and close; pressed, toggled (muted) and disabled states; close controls on the letter and the attendance panel in the same style | `icons.ts`, `page.css`, `letter.ts`, `rsvp-demo.ts` | B (icons only with accessible names; focus ring; 48 px or more; no overlaps at 384 × 832 and 412 × 915) · W | Done. Controls still fade in two seconds after the start tap |
| Replay waits for a fresh tap | Replay closes any panel, resets journey, camera, hands, props and effects (sounds still playing are stopped), brings the music back to its pre-start level, hides the controls and the ending frame, restores "Step inside" and waits; the fresh tap starts the journey and audio and the two-second controls delay | `page.ts` `replay`, `audio.ts` `idle`, `letter.ts` `forceHide` | B (idle at the opening after 3 s; repeated Replay harmless; fresh tap starts; controls hidden at 1 s, shown at 2.2 s) · W (`merry-replay.webm`) | Done |
| Attendance distinct and honest | Unchanged demonstration (attending / not attending, local confirmation, change, close; says nothing is sent) | `rsvp-demo.ts` | U · B (own panel; no "sent" claim; zero network requests) | Kept |
| Christmas ending frame | A thin pixel-art border overlay: garland strips with berries and static warm lights, a cranberry bow at the top centre, holly and brass bells at the bottom corners; fades in once the ending settles; aside while the letter or attendance panel is open; gone on replay; inside the safe areas; Sound and Share keep a clear corner | `ending-frame.ts`, `page.css`, `page.ts` | B (fades in; side garland 5.5 % of the width; no overlap with any control; no pointer capture; aside for both panels) · W | Done. The tree is still not in the ending view (about 42° wide at the seat); the mantel garland, stockings and the frame carry the festivity |
| Preserve working behaviour | Start tap and audio, pause, mute, hidden tab, repeated and off-target taps, scrolling and reading, focus, treatment switching, resize, reduced motion, failed-load recovery, no-WebGL fallback, review controls and paused beats | — | B (all lifecycle checks) · earlier suites (below) | Kept |
| Cost control | Interior skipped while the door is fully closed (back one frame before the leaf moves; batched separately from the porch); scene rendered at most 20 times a second behind the open reading letter; static decoration batched | `set.ts`, `experience.ts`, `page.ts` | M (below) · B | Done |

## Previously approved decisions (kept)

- The Crisp Pixel treatment as primary (Detailed 3D kept available); the story and tap sequence (start, gift, envelope); the porch-to-living-room continuous space; the knob on the left and hinges on the right, opening inward; one continuous walk; the guest seated from the poker to the ending; the fireside floor cushion; the poker stand beside the seat and the gift on a stool at the seat's left (reach deviations from the plan, recorded on 17 November); the garden view without neighbouring houses; the attendance demonstration (nothing sent); icon-only ending controls (small Replay, larger Eye, small attendance).

## Proposals awaiting visual approval (this pass)

- The art upgrade as a whole, and specifically the plank walls, the wall garlands, the bookshelf, the rocking horse, the hanging ornaments and the table setting.
- The left-hand entrance and its timing (approach 3.4 s, knob 1.3 s, door 2.0 s), with the knob at 1.05 m.
- The side-grip gift handling with the smaller box; the hidden cushion once seated.
- The falling ribbon.
- The envelope design and its larger settle.
- The handover (the 3D letter resting on the paper; the fade).
- The pixel buttons, including the holly on every button.
- The ending frame's design and density.

## Evidence

Simulated renders of the review route (headless Chromium, SwiftShader), not device recordings. Recordings step every frame at exactly 1/20 s, so playback speed is exact; they say nothing about real-time performance.

- **Normal-speed guest journey:** [merry-journey.webm](merry-christmas/media/merry-journey.webm) (taps 1.5 s after each prompt; reading 6 s with a slow scroll; ending with its frame and the first fire-tending gesture).
- **Quarter-speed clips:** [door entrance](merry-christmas/media/merry-door-slow.webm) · [gift grip and ribbon removal](merry-christmas/media/merry-gift-slow.webm) · [envelope to reading](merry-christmas/media/merry-letter-slow.webm) · [poker](merry-christmas/media/merry-poker-slow.webm).
- **Replay demonstration (normal speed):** [merry-replay.webm](merry-christmas/media/merry-replay.webm).
- **Matched tree pass (normal speed):** [this pass](merry-christmas/media/merry-tree-pass.webm) and [previous commit](merry-christmas/compare/before/merry-tree-pass.webm).
- **Ending screenshot:** [journey/15-ending.jpg](merry-christmas/journey/15-ending.jpg).
- **Matched room views, before and after:** [compare/before](merry-christmas/compare/before/) and [compare/after](merry-christmas/compare/after/) (porch, walk-tree, gift, letter, reading, ending; same moments, same viewport), and the set views in [stops/](merry-christmas/stops/) with the previous commit's in [compare/before-stops](merry-christmas/compare/before-stops/).
- **Reference to implementation:** [reference/reference-vs-implementation.jpg](merry-christmas/reference/reference-vs-implementation.jpg).
- **Paused frames at every checkpoint:** [beats/](merry-christmas/beats/) (`node e2e/merry-beats.mjs`).
- **Journey check captures and results:** [journey/](merry-christmas/journey/) (`results-checks.json`).
- **Plan diagram:** [plan-route.svg](merry-christmas/plan-route.svg).

### What was watched and what was only checked

- **Watched (by eye):** contact sheets and full-size stills of the entrance (every 0.15 to 0.3 s through the knob and door), the gift grip and hold (several pose iterations), the ribbon removal (every 0.15 to 0.4 s), the envelope, the unfold and the handover (frame pairs at the same moment), the ending with its frame, the attendance panel, the set views against the reference image, and the journey check captures.
- **Recordings inspected as frame sheets, not played in real time:**
  - Frames were taken from the recorded files themselves and inspected:
    - the journey, every 4 s
    - the door clip, every 1.5 s of clip time
    - the gift and ribbon clip, every 1.6 s
    - the envelope-to-reading clip, every 1.5 s, and every 0.5 s through the handover
    - the replay clip, every 0.7 s
  - The lengths were verified: journey 80.2 s, door 21.4 s, gift 33.8 s, letter 30.2 s, poker 21.4 s, replay 8.5 s, tree pass 8.5 s.
  - This environment cannot play video in real time, so smoothness at normal speed is checked by the kinematic tests (speed, acceleration, angular speed, no stationary interval), not by eye. The owner's normal-speed viewing remains the real judgement.
  - In the handover sheet, the letter pauses mid-air (the designed dip), then glides toward the guest with a slight tilt that settles flat. It is square and matched to the paper before the paper appears.
- **Checked programmatically only:** reach distances, contact distances, door clearance, ribbon length and penetration, handover alignment, control overlaps, network silence, lifecycle behaviour.

### Internal visual review: defects found in rendered frames and fixed

- the first entrance follow put the camera behind the leaf: the view was bare wood for over a second (the guest now keeps left, passes through the latch-side gap, and watches the hand and knob while the leaf is close)
- side-gripping hands hidden exactly behind the box's silhouette (moved to the front corners, turned in)
- the seat cushion filling the bottom of every seated view (hidden once sat on)
- the lifted ribbon forming rigid hoops; then strands hanging off the frame edge; then a dangling strand cutting through the lid (now drooping, centred, draped over the edge)
- fold seams showing as dark lines on the flat letter; holly corners and upper-case headings not matching the live paper (drawn from the measured layout, offsets flattened)
- envelope paper grain reading as hatching at 270 art pixels (removed)
- the tree ribbon reading as a wide plastic belt (narrowed, tucked in, swagged)
- the opened gift cluttering the ending's corner (now set on the floor beside the stool)
- the ending frame's top garland under the Sound and Share buttons (kept clear)

## Checks

- Typecheck; production build; review build.
- Unit tests: **84/84** (the Merry Christmas file has 19).
- Merry Christmas browser checks: **95/95, no page errors** (`node e2e/merry-journey.mjs`; 384 × 832 and 412 × 915 emulated).
- Earlier suites, rerun against the review build into scratch folders (committed evidence untouched): see [Regression results](#regression-results).

Changed expectations, explained in the test files:

- **Ribbon:** it no longer vanishes 0.5 s after release; it falls out of the frame and is hidden before the lid opens (new check: it keeps deforming while falling).
- **Door:** the left hand holds the knob; the old "open past 80° at the threshold" became "the leaf stays clearly ahead of the camera while passing through"; new checks for no stationary interval.
- **Letter:** the "leaves through the top" and "re-enters from the top" checks became handover checks (alignment, no gap, single letter after).
- **Replay:** returns to the idle opening (it used to restart at once).
- **Walk distance:** the walk now starts inside the room (3.4 m threshold for a 3.65 m route; the no-stop condition is unchanged).

Unchanged: the continuity of every join, the walking-speed and 62°/s turn limits, wall clearance, the reach limit (0.92 of the arm). These are functional checks; they do not prove artistic quality or phone performance.

### Regression results

All five ran against the review build (`npm run build:review`, served by `vite preview` on port 4173), with output written to scratch folders:

| Suite | Command | Result |
|---|---|---|
| Stage 1 Christmas scene (Detailed 3D) | `node e2e/christmas.mjs` | 28/28, no page errors |
| Stage 1 Christmas scene (Crisp Pixel) | `EXTRA=style=crisp node e2e/christmas.mjs` | 28/28, no page errors |
| Crisp Pixel pipeline | `ONLY=checks node e2e/crisp.mjs` | 10/10, no page errors |
| Kit | `ONLY=checks node e2e/kit.mjs` | 16/16, no page errors |
| Graphics comparison review | `node e2e/review.mjs` | 32/32, no page errors |
| Merry Christmas journey (review build) | `node e2e/merry-journey.mjs` | 95/95, no page errors |

## Measurements (desktop software renderer: comparative only)

The same 384 × 832 portrait at DPR 2.8125 for both revisions (the previous commit `d1ebe6e` served from a temporary worktree), from `node e2e/merry-compare.mjs`, at matched moments. Texture memory is estimated from image sizes (width × height × 4 bytes, × 4/3 when mipmapped). Draw calls include the shadow pass on frames where hands or objects move.

| Moment | Draw calls (before → after) | Triangles (before → after) | Frame ms, median of 12 (before → after) |
|---|---|---|---|
| Porch (closed door) | 314 → **148** | 552k → **260k** | 5.8 → 7.1 |
| Walk, passing the tree | 140 → 166 | 270k → 289k | 8.1 → 4.6 |
| Gift lifted | 403 → 408 | 757k → 791k | 6.2 → 4.9 |
| Letter extraction | 96 → 102 | 334k → 348k | 6.1 → 5.0 |
| Reading (behind the paper) | 79 → 85 | 334k → 348k | 4.3 → 6.4 |
| Ending | 98 → 95 | 345k → 352k | 7.2 → 6.7 |
| Door opening (extra) | 499 → 488 | 916k → 886k | — |
| Poker (extra) | 384 → 394 | 744k → 784k | — |

| Whole template | Before | After |
|---|---|---|
| Textures / estimated texture memory | 108 / 22.81 MB | 108 / 24.16 MB |
| Route script (gzip) | 127.1 kB (45.6 kB) | 155.8 kB (56.3 kB) |
| Route stylesheet (gzip) | 10.0 kB (3.0 kB) | 11.7 kB (3.4 kB) |
| Ready time (load to first journey frame), two back-to-back runs | 4.5 s, 5.1 s | 4.2 s, 5.2 s |

The porch saving comes from not drawing the room while the closed door hides it. The added decoration costs about 6 to 26 draw calls and 14k to 34k triangles in the room views, after batching it per area. The texture growth is the drawn pixel-art paper, flap, seal and letter face. Ready times are equal within noise. An earlier after-run of 19.7 s was taken while recordings loaded the machine and is discarded. Frame milliseconds are noisy under software rendering, so the before and after figures cross over and must not be read as a speed comparison.

- **Behind the reading letter:** the scene is rendered at most 20 times a second while the letter is open and readable (the fire keeps moving through the dimmed margins; any explicit frame request renders at once).
- **Tree shimmer metric:** mean luminance change (0–255) inside the tree's screen box when the camera yaws by a quarter of an art pixel, averaged over four tree views at 384 × 832: previous commit **3.17**, this pass **3.07**. Variants measured this pass: bead garland removed 3.07 (kept), needle texture removed 3.35 (rejected). Matched normal-speed clips are linked above.
- **Software frame timings** are not reported as frame rates; physical phone measurement remains pending.

## Known limitations

- **Placeholder hands:** short reach (0.35 m). The entrance stands about 0.3 m from the door while reaching; the gift grip reads mostly as wrists and hand backs at the box's sides; the shoulder sits 9 cm forward in this template. Production hands are still an open decision.
- **Density against the reference:** the full-room image is still richer than the build in several places. The ceiling is plain beams with no garland, and the floor keeps the existing star rug rather than the reference's snowflake rug. Shelves and the mantel carry fewer small objects. Whether to go further is an owner art call, because more detail raises cost and shimmer.
- **Tree shimmer:** reduced only slightly; residual shimmer from the shared tree's frond edges.
- **Tree in the ending view:** not included (the seated portrait view is about 42° wide).
- **Recordings:** software-rendered, frame-stepped; inspected as frame sheets, not played in real time in this environment.
- **3D letter text:** rendered at 270 art pixels, so it is soft until the live paper takes over a fifth of a second later (by design).
- **Audio rights:** the music (made with Suno) and the campfire recording ("Soundspace") still need their commercial licences confirmed. The sound effects are synthesised placeholders.
- **Lettering font:** none bundled. Host names use the device's script font, which also differs between the 3D face and the live paper if fonts differ.
- **Attendance:** a local demonstration only. Production RSVP is a later stage.
- **Invitation content:** labelled sample text until real customer information is supplied.

## Deferred phone checks

Physical phone testing (S24 Ultra: frame rate, thermal behaviour, audio start, touch, scrolling, safe areas) is deferred by the owner and remains pending. All figures here are desktop software-renderer findings.

## Remaining Stage 2 work and completion criteria

Stage 2's pass 4 (the combined sample: the first Christmas template) is complete only when all of these hold:

1. **Owner visual approval** of this pass and the refinement it builds on, including the local choices listed above.
2. **Owner decisions** on the music and campfire licences, the placeholder sound effects, production hands and the lettering font.
3. **Fixes** from the owner's review, with the checks rerun: unit tests, `node e2e/merry-journey.mjs`, typecheck, both builds, and the earlier suites.
4. **Physical phone check**, or the owner's explicit acceptance without it.
5. **The owner's stage decision** to merge. Deployment is separate.

Stage 3 is not started.

## History

- **First implementation** (16 November 2026, `feature/merry-christmas-template` @ `459bee9`): the separate template runtime on the shared Crisp Pixel pipeline, kit, lighting and arm rig; the porch-to-living-room set; the clarified tap sequence; the scrollable letter; the owner's music and campfire audio.
- **Refinement** (17 November 2026, `feature/merry-christmas-refinement` @ `d1ebe6e`): enlarged room following the plan, knob-and-hinge door, one continuous walk, seated poker and gift, flexible ribbon, letter extraction, icon-only ending controls and the attendance demonstration. Its full review is in this file's Git history.
- **This pass** (17 November 2026): above.
