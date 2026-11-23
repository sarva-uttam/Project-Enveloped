# Decision history

## Authority

Owner instructions in the project conversation are the authority for this baseline. Later explicit owner decisions supersede earlier proposals. Update the affected specification and this history when scope changes.

## 12 November 2026 — planning baseline

The owner authorised publishing all discussed and approved decisions to the private Big-Project-2026 repository, adding Claude instructions and preparing graphics comparison.

### Approved direction

- Mobile interface for the application, customer/owner screens and guest webpages.
- Owner-created prepared catalogue designs with public sample previews.
- Directed camera movement and guest taps.
- First-person hands as the leading actor.
- Diva-2026 as a reference.
- Customer palette gallery, collection music or uploaded music.
- Owner control over objects and scene details.
- Owner-approved top-down plan per design and optional custom sketch reference.
- Custom layout enquiry with owner feasibility/quote review.
- One event per order.
- Sole owner-admin, customer accounts and private My invitations previews/comments.
- Manual deposit and balance verification with explicit owner release.
- Separate payment, production and delivery status.
- Customer-visible completed-step count and Not started/In progress/Completed/Reworking labels.
- Consolidated change requests, rework impact review and customer acceptance of additional charges.
- One-hour fresh-order edit window in principle.
- Six requested languages.
- Three/six/twelve-month hosting choices and an invitation recording requirement.
- Samsung S24 Ultra for initial physical testing.

### Provisional commercial baseline

MUR 2,900 Essential, MUR 4,900 Personal with 50 links, Signature from MUR 9,900, 30% deposit and provisional MUR 60 additional link. Revision counts and service times remain working values pending final business publication.

### Open details

See OPEN-DECISIONS.md. In particular the graphics choice, exact production checklist labels, early-production edit cutoff, language coverage, hosting mapping and recording specification remain open.

### Implementation state

Stage 0 planning package is published by this task. No application code existed at inspection. Stage 1 graphics comparison is the next authorised implementation with owner review before progression.

### Source assessment

The two supplied DeepSeek planning responses were reviewed. Their component-first approach informs the stage plan. Their free-navigation suggestion, blanket rebuild assumption, delayed release controls and mixed status list were corrected by the owner discussion.

Backend/vendor recommendations, unsupported legal claims and arbitrary performance limits were not adopted as binding rules. The original complete owner 40-rule list remains to be supplied for exact reconciliation.

## 12 November 2026 — Stage 1 graphics comparison implemented, awaiting owner review

Factual status. No new product rule is approved by this entry.

- Branch `feature/graphics-comparison` contains the comparison page, development route, unit and browser checks, and [the review report](reviews/GRAPHICS-COMPARISON.md).
- Reversible technical choices made locally: Vite 8.3.5 + TypeScript 7.0.2 + three.js 0.187.0, vitest and playwright-core (the same toolchain as Diva-2026), pinned in `package-lock.json`. No services, subscriptions or paid assets.
- Three treatments built over one shared room, prop, camera route, hand action, text and viewport: pixel, soft 3D and detailed 3D.
- Diva-2026's rigged first-person arms (mesh and solver) are reused as labelled placeholders; provenance in [ASSETS.md](ASSETS.md). Music is synthesised in code.
- Checks: typecheck, build, 17 unit tests and 16 browser lifecycle checks pass on desktop headless Chromium with an emulated S24 Ultra viewport. All timings are from a software renderer.
- Pending: Samsung S24 Ultra measurement, owner selection of the visual treatment and hand-quality direction. Not merged, not deployed.

## 13 November 2026 — Owner decision on Stage 1; refinement pass implemented, awaiting owner review

Owner decision (recorded as given): **"Detailed 3D selected as the visual direction. Reusable base approval pending refinement review and physical-phone evaluation."**

- The room and invitation box remain the test scene. Pixel and Soft 3D remain available as comparison options.
- Owner observations recorded: the hand movement began smoothly but became janky at one moment; Pixel is too coarse for the intended invitations; Soft 3D is clear but visually simple; Detailed 3D has the most appealing depth and material detail; final interface styling will depend on each invitation template.
- Refinement pass on `feature/graphics-comparison` (factual status, no new product rule):
  - Hand-motion hitch diagnosed and fixed: the per-frame contact push-out against a thin tabletop, a per-frame elbow-branch switch in the ported IK, a per-frame finger-curl search, a rest pose inside the tabletop, a hidden pose inside the table, idle sway that switched on at beats, and route timing that changed speed at keyframes. Evidence and method in [the review report](reviews/GRAPHICS-COMPARISON.md#hand-motion-hitch).
  - Reveal recomposed: the box is presented with its open top facing the camera, the lid opens to about 77 degrees (nearly edge-on), the printed card carries the whole invitation and is the single visual focus; the HTML details are announced to screen readers, open on request with a Details button, and remain the failure fallback.
  - Close-up materials refined (wood grain, weave, paper, ribbon, skin, sleeve and cuff; roughness-map range corrected). No palette colour was changed.
  - Detailed 3D cost investigated: the window light's shadow is now rendered once from static objects, the lamp shadow is narrowed to the table, shaders and textures are prepared during loading. Device pixel ratio cap kept at 2 pending phone measurement.
- Checks run on desktop headless Chromium with an emulated S24 Ultra viewport; all timings are from a software renderer. **Physical S24 Ultra evaluation is pending.** Not merged, not deployed.

## 13 November 2026 — Owner decisions after the Stage 1 refinement; Stage 2 authorised

Owner decisions (recorded as given):

- Detailed stylised 3D is accepted as one art direction.
- Crisp pixel art matching the accepted Diva-2026 appearance is the second art direction. The coarse Stage 1 Pixel treatment has not met that visual standard.
- The repaired pickup/reveal/placement animation is accepted as the starting behaviour.
- Normal gameplay shows hands, wrists and forearms; biceps and shoulders stay outside the frame.
- The blue comparison palette is retired. Coordinated warm palettes appropriate to the design are used.
- The owner controls the camera route; guests tap at planned interaction beats.
- Final interface artwork will vary by template.
- Physical Samsung S24 Ultra performance testing remains pending.

Stage 2 (component foundation) is implemented in reviewable passes. Pass 1 = final Stage 1 adjustments + the first reusable hands-and-objects pass, then owner review. Upcoming passes, not started: environment pieces, camera/reveal components, and a combined sample.

## 13 November 2026 — Stage 2 pass 1 (hands and objects) implemented, awaiting owner review

Factual status, branch `feature/stage2-hands-objects` (from `feature/graphics-comparison` @ 6970012). No new product rule is approved by this entry.

- Desktop review shows the phone portrait (384 × 832 CSS px reference) centred and scaled as a whole; phones fill the viewport. Diagnostics stay on the development route.
- Arm framing re-tuned (shoulder, elbow pole, waiting pose; per-grip elbow pole for the lantern) and measured on the skinned mesh at every beat for both props.
- Test palettes: "Marigold dusk" (sleeve and key light warmed) and new "Ivory & walnut"; "Lagoon evening" removed. Both marked test palettes pending owner approval.
- Second test prop: a handled lantern, carried one-handed by its arched handle with a hook grip, and put down on a new spot. The box stays as the baseline. Both use one shared hand/ownership/journey mechanism with object-specific grip, contact and staging definitions (see [the Stage 2 review](reviews/STAGE-2-HANDS-OBJECTS.md)).
- A placement defect found during this pass is fixed: the prop could be handed to the table at the last rendered frame's pose (a few millimetres above it) and replayed presets left it at its start spot.
- The crisp Diva-style pixel treatment is recorded as the second art direction but not built in this pass; the Stage 1 Pixel treatment remains only as a comparison option.
- Checks run on desktop headless Chromium (emulated phone viewports, software renderer). S24 Ultra results pending. Not merged, not deployed.

## 13 November 2026 — Stage 2 pass 1 approved; Christmas chosen as the first template direction

Owner decisions (recorded as given):

- Stage 1 graphics exploration is complete. Accepted visual directions: detailed stylised 3D and crisp pixel art matching the accepted Diva-2026 aesthetic. Detailed stylised 3D is used for the Christmas component pass.
- Stage 2 pass 1 (hands and objects, box and lantern) is visually approved.
- The test room is a temporary integration fixture, to be retired once the production templates and their review tools exist. The approved box and lantern demonstrations stay available meanwhile.
- Christmas is the first template direction. This pass prepares its environment and decoration kit.
- The final Christmas layout, camera sequence and central interaction await owner approval after the kit review. The owner controls the camera; guests tap at planned moments.

## 13 November 2026 — Stage 2 pass 2 (Christmas environment/decor kit) implemented, awaiting owner review

Factual status, branch `feature/christmas-kit` (from `feature/stage2-hands-objects` @ 01d4841). No new product rule is approved by this entry.

- 18 procedural components (architecture, furniture, decoration) with stated dimensions, orientation conventions, placement anchors and palette slots, reviewed on a development route (`kit.html`) with a component list, individual views, an assembled vignette (a review proposal, not the template), a top-down plan with names and markers, door states, close views and lighting presets. See [the Christmas kit review](reviews/CHRISTMAS-KIT.md).
- Palette slots added for the kit (foliage, metal, berry, two gift papers, bulb); a Christmas test palette "Evergreen & brass" is available on the kit route, pending approval. No assets were bought; nothing was downloaded; all geometry and textures are generated in code.
- Small corrections to the approved box prop found by the new flicker check: its base and walls no longer share faces and one ribbon band is 1 mm proud of the other. Hands, grips and choreography are unchanged.
- Checks run on desktop headless Chromium with emulated viewports and a software renderer. S24 Ultra testing pending. Not merged, not deployed.

## 13 November 2026 — Christmas kit colour, lighting and decoration refinement implemented, awaiting owner visual approval

Owner direction (recorded as given): the kit read as dull and insufficiently abundant; refine its art direction toward a richly decorated, luminous Christmas evening (substantial cranberry, deep evergreen with brighter accents, warm ivory breathing room, golden brass, deep walnut, pale-gold light centres with gentle amber glow, small champagne and copper accents), keeping the Detailed 3D quality and the reusable component structure. A Diwali image was named as the reference for richness, highlights, contrast, density and depth; it was not attached to the task as received, so the stated qualities were used. The vignette remains a component demonstration; its floor plan and camera do not establish the final Christmas template.

Factual status, branch `feature/christmas-kit` (continuing from `30eb9f4`). No new product rule is approved by this entry.

- Configuration errors found and corrected on the kit route: grey surface patterns multiplied palette colours 30–50 % darker than their values (now normalised); the window light came from behind the back wall without shadows and lit only faces turned away from the camera; the key light followed the camera like a flash; metals reflected a grey studio at a scene-wide low level; warm fill lights used the saturated bulb colour and tinted walls and ceiling ochre.
- Lights are now motivated (ceiling key over the console, candle-and-lantern fill, tree glow, cool moonlight, low ambient) with the invitation area brightest; a generated evening environment gives brass and baubles small warm highlights. Light-source glow uses point-sprite halos by default; bloom is available for comparison and was not chosen (cost and softened edges).
- New test palette "Cranberry & gold evening" (pending approval); existing palettes kept; two accent slots (champagne, copper) added to every palette.
- Abundance: lit greenery framing the doorway and window with corner clusters and tapered end drops, lights threaded through garlands, a patterned rug, mantel and console groupings, a wall wreath, eight gift proportions with five wrapping patterns, ornament clusters and a bead garland on the tree. Mantel raised to 1.42 m so its garland stays above the console's interaction clearance; the console zone, door swing (now also checked against the door greenery) and the approved box and lantern journeys are preserved.
- Cost: static decorations batched and repeated geometry shared; draw calls fell, triangles rose; see [the review](reviews/CHRISTMAS-KIT.md#refinement-pass-colour-lighting-and-decoration) for matched before/after measurements and the texture-memory method.
- Checks run on desktop headless Chromium with emulated viewports and a software renderer. **Physical S24 Ultra performance remains unverified.** Not merged, not deployed.

## 13 November 2026 — Christmas visual refinement (reference image) implemented, awaiting owner review

Owner direction (recorded as given): use the attached Christmas room image as the principal art-direction reference — substantial cranberry wall panels framed by walnut and restrained gold, warm ivory architectural accents, deep evergreen, ruby and gold ornaments, burgundy velvet runners and ribbons with fine gold borders, polished walnut, connected greenery round the door, window and focal wall, a full tree with coherent gift clusters, bright light centres with gentle amber halos, and a restrained cool night view — translated into the existing stylised Detailed 3D kit with real reusable components (the image is not placed in the scene). Fix the laptop recording's issues: dominant blank cream walls, white glow patches round lights, the loud geometric rug, disconnected clusters, a weak console focus. The "Cranberry & gold evening" palette with evening light and halo glow is the default kit review state; other palettes stay available. Phone testing is deferred by the owner.

The image was received and inspected for this pass.

Factual status, branch `feature/christmas-journey` (from `feature/christmas-kit` @ `8917114`). No new product rule is approved by this entry.

- New reusable components: framed cranberry wall panel (walnut moulding, gold bead), ivory cornice, velvet runner (console option) with a drawn gold border and tassel, velvet tree skirt, instanced velvet bows, a procedural night view through the window, a richer wreath (gold baubles, cones, velvet bow). The rug is now a quiet cranberry field with a gold vine border. Two palette slots added to every palette: `panel` and `velvet`.
- The assembled room replaces the floating mantel shelf with a framed focal panel over the console (wreath, lit garland, velvet-bowed corners, tall candlesticks); the mantel shelf stays in the kit. A small entrance hall outside the door carries the decorated entrance (wreath on the door's hall face, framing greenery, floor lanterns, runner).
- Halo glow no longer produces white patches: screen blending instead of additive, a size cap relative to the frame height, a fade inside 0.5 m of the camera, dimmer centres. The ivory bauble finish (grey-beige under evening light) is replaced by ruby.
- Cost audit: ribbon bands carried invisible 0.8 mm rounding (~3,700 triangles per gift), baubles, beads and bulbs were over-tessellated, and the frond had 48 triangles where 40 read the same; these savings pay for the fuller tree. Matched before/after figures in [the kit review](reviews/CHRISTMAS-KIT.md#reference-pass-the-owners-christmas-room-image).
- Checks on desktop headless Chromium (emulated viewports, software renderer). Physical phone testing deferred by the owner and still pending. Not merged, not deployed.

## 13 November 2026 — Christmas camera/reveal demonstration implemented, awaiting owner review

Owner direction (recorded as given): build one review-only Christmas journey showing the reusable environment, a directed camera and the approved box interaction together — opening on the decorated entrance (tap to begin, audio from that gesture), the door opening on its hinge as the camera passes through a clear doorway, a short approach that gives the tree a readable moment and settles at the console, the approved two-handed pickup, lift and reveal (camera still while reading, Details and fallback kept), placement on the next deliberate tap, hands withdrawn, a composed closing view with Replay. Camera positions, targets, durations and easing in one structured configuration. A documented top-down layout first. The Stage 1 room stays a test fixture.

Factual status, branch `feature/christmas-journey`. No new product rule is approved by this entry.

- Route `christmas.html` (development review build only) runs the shared invitation page with a Christmas set; paused presets for opening, arrival, approach, contact, lift, reveal, placement and closing; review panel beside the 384 × 832 portrait (drawer on phones); orbit inspection kept separate from the experience. See [the Christmas journey review](reviews/CHRISTMAS-JOURNEY.md) for the labelled plan, camera stops, beats, recording, checks and measurements.
- Shared mechanism extended, not forked: an optional arrival beat in the journey state machine; the approved box accepts a design's rest pose and camera stops (its hold pose is derived from the reading camera exactly as before); the hands' contact field comes from the design's support. The comparison page and the approved box and lantern journeys are unchanged (regression checks rerun).
- **The final template layout and camera await owner approval.** Physical phone testing is deferred by the owner and still pending. Not merged, not deployed.

## 14 November 2026 — Christmas Crisp Pixel treatment implemented; both styles awaiting owner comparison

Owner direction (recorded as given): keep the current Detailed 3D Christmas journey as a gallery candidate, pending final approval, and develop a second treatment — vibrant, crisp pixel-art Christmas — as a styling comparison that preserves the room layout, camera route, timing, hand animation, box interaction and invitation content. The earlier Stage 1 Pixel option was rejected as excessively coarse and is not to be simply restored. Target: strong cranberry and ruby, deep evergreen with brighter highlights, luminous gold and brass, warm ivory, deep walnut, small midnight-blue accents; saturated midtones, readable coloured shadows, selective bright highlights; deliberately authored pixel art. Physical phone testing remains deferred.

Factual status, branch `feature/christmas-crisp-pixel` (from `feature/christmas-journey` @ `4f3200c`). No new product rule is approved by this entry.

- Crisp Pixel renders the unchanged Christmas room at an internal resolution chosen as a whole-number division of the device buffer (minimum ×2), with nearest-neighbour enlargement and no smoothing anywhere. It adds stepped lighting bands with cool coloured shade, per-surface hue keeping, flattened procedural textures, 1-pixel coloured outlines on near opaque objects, fixed 15-bit colour without dithering, small stepped halos with max blending, and the invitation lettering drawn at full device resolution on the card's own geometry. Details, accessible text and fallback are unchanged.
- Three internal widths were compared with matched captures (216, 270 and 360 on the 1080 × 2340 S24 Ultra buffer); 270 × 585 (×4) is proposed. On a DPR-1 desktop the portrait frame can only show ×2 (~200 × 430).
- A **Detailed 3D | Crisp Pixel** switch on the Christmas review route rebuilds the scene and restores the same journey moment and camera; resources are released (checked).
- Measured: Crisp Pixel has about 2–3 times the frame-to-frame shimmer of antialiased Detailed 3D at the same pixel count, mostly from sub-pixel foliage; same draw calls, 3–9 % fewer triangles, about a third of the estimated texture memory; software-renderer timings are comparative only. See [the Crisp Pixel review](reviews/CRISP-PIXEL.md).
- Statuses: Detailed 3D and Crisp Pixel both await owner comparison and approval; the final layout and camera await approval; physical phone testing deferred by the owner and pending. Not merged, not deployed.

## 14 November 2026 — Owner approves the Christmas environment and Crisp Pixel direction; invitation reveal components implemented, awaiting owner visual review

Owner decision (recorded as given): **the Christmas environment and the Crisp Pixel visual direction are approved as a selling-template design.** Detailed 3D is preserved as another available treatment. This is a design approval only: it does not mean deployed, fully performance-validated, or approved on a physical phone (physical phone testing remains deferred by the owner and pending).

Owner direction for the next pass (recorded as given): continue Stage 2 with three reusable mechanisms — palm-supported gift handling (replacing the level, side-gripped presentation), an animated card reveal leading into a readable, scrollable invitation (every invitation will eventually present a readable card on screen; the entrance animation can vary by template; only the Christmas variant now), and a configurable room-arrival look-around (a proposed starting preset; the owner remains the final camera director). Preserve the approved environment. Placeholder invitation content clearly labelled; optional sections configurable; RSVP a display placeholder only. No accounts, payment, RSVP submission or unrelated platform features.

Factual status, branch `feature/christmas-invitation-reveal` (from `feature/christmas-crisp-pixel` @ `41e0437`). No other product rule is approved by this entry.

- Palm-supported hold: the hands meet the lower sides of the box on the console, lift it clear, roll under it (both palms under the base, fingers curled around the lower back edge, thumbs along the sides), draw it toward the viewer with a gentle rise, tilt and settle; they roll back to the sides before setting it down. Adapted from the existing grip system (two settled grips and a blend), configurable anchors and presentation (`src/props/palm-hold.ts`).
- Card reveal: the lid opens, the card rises, makes one turn on its way to the viewer, decelerates and settles exactly over the reading panel's first rectangle; the HTML panel fades in over it and unfolds. Mechanism and motion preset are separate (`src/props/reveal.ts`); only the Christmas "rising turn" exists; other variant names are reserved.
- Reading view: live HTML text from a structured content object (`src/config/invitation-content.ts`), about 80 % of the usable portrait, scrollable, Close/Escape, focus management, the scene inert underneath, Crisp Pixel borders in Crisp Pixel mode (`src/app/reader.ts`). It is also the no-WebGL fallback and can be read again at the end.
- Room-arrival look-around: segments (hold, walk, look) with positions, look targets, durations and easing as data (`src/scene/arrival.ts`; the Christmas preset in `src/christmas/journey.ts`); shorter or no look-around supported; reduced motion uses held shots and a fade-in of the reading view without the flight.
- The held beat's camera stop moved 12 cm further back so the box is carried in front of the console's edge. The Stage 1 test room and the approved Stage 2 box and lantern journeys keep their side grip (regression checks rerun).
- **The palm hold, reveal motion, reading panel and look-around camera are proposals awaiting owner visual review.** Physical phone testing deferred by the owner and still pending. Not merged, not deployed. See [the invitation reveal review](reviews/INVITATION-REVEAL.md).

## 16 November 2026 — "Merry Christmas" template (owner design): first implementation, awaiting owner review

Owner direction (recorded as given): implement the owner's Christmas design from the completed questionnaire (ADQ - Christmas Magic V1), the clarifications report of 16 November 2026 (which supersedes conflicting older answers and images) and the reference ZIP; preserve the continuous 3D space, crisp pixel style and agreed interactions; treat the report's tap sequence as the working interpretation; verify the full journey on mobile-sized screens; do not mark Stage 2 complete or move to Stage 3 until its checks are satisfied.

Owner decisions during the pass (recorded as given):

- **Seat at the fireplace (stop 6, not on the floor plan): a fireside floor cushion.**
- **The Q10 extras (teddy bears, floating Santa Claus balloons, music box, wall painting) are included now.**

Factual status, branch `feature/merry-christmas-template` (from `feature/christmas-invitation-reveal` @ `5d67ecb`). No other product rule is approved by this entry.

- A separate template runtime (`src/templates/merry-christmas/`) on the shared Crisp Pixel pipeline, Christmas kit, lighting rig and arm rig; review route `merry-christmas.html` (review build only). The earlier Christmas route is unchanged.
- One continuous porch-to-living-room space from the owner's floor plan; the clarified journey (start tap, gift pickup tap, automatic box opening, envelope tap; the poker lowered out of view, never returned on screen; the gift closed until in both hands; the fireside ending with Replay, Eye and RSVP); a scrollable letter; owner-supplied music and campfire audio (licences to be confirmed) and synthesised placeholder effects.
- Local, reversible adjustments: room sized 4.6 × 4.4 m (the plan has no scale); the poker on a stand at the hearth's front-right corner within a seated reach; the arms' shoulder joint 9 cm further forward in this template (placeholder arms' short reach).
- Checks: typecheck and both builds pass; unit tests 72/72 (7 new); journey checks 50/50 with 0 page errors on emulated phone screens (software WebGL). Physical S24 Ultra testing remains pending (deferred by the owner). See [the Merry Christmas review](reviews/MERRY-CHRISTMAS.md).
- **Stage 2 is not complete.** Remaining: owner visual approval (including the working tap sequence), owner decisions on audio licences, placeholder effects, hands and lettering, any fixes with checks rerun, the physical phone check (or explicit acceptance without it), and the stage decision to merge. Not merged, not deployed.

## 17 November 2026 — "Merry Christmas" template: owner-approved refinement implemented, awaiting owner visual approval

Owner direction (recorded as given; approved for implementation): a coordinated refinement of the Merry Christmas journey — a slower entrance with a knob-and-hinge door (knob on the left, hinges on the right as seen from the porch, opening inward); the room admired **while walking** (no sightseeing stops); an enlarged, richly decorated room following the floor plan (the single-seat chair facing the table); the guest seated from the poker through the gift, the reading and the ending; contact-driven poker action; flexible ribbon removal; a separate folded letter extracted from the envelope, unfolded and handed over to the reading letter; a fuller ending composition; icon-only ending controls; an attendance **demonstration** distinct from reading (nothing sent). Preserve the Crisp Pixel identity, the story and tap sequence, placeholder invitation content, the checked sleeves, and the music and campfire integration.

Factual status, branch `feature/merry-christmas-refinement` (from `feature/merry-christmas-template` @ `459bee9`). No other product rule is approved by this entry.

- Implemented as described in [the Merry Christmas review](reviews/MERRY-CHRISTMAS.md), with its requirement checklist, conflicts and resolutions, evidence and measurements; the reusable method is in [the template workflow](templates/TEMPLATE-WORKFLOW.md).
- Local, reversible choices made to keep the hand actions within the placeholder arms' reach (measured, all contacts at or under 0.92 of the arm's length): the poker leans in a low stand just right of the seat; the selected gift rests on a stool at the seat's left; the template keeps the shoulder joint 9 cm forward (audited, retained, documented). The room is 5.4 × 5.0 m (from 4.6 × 4.4 m). The door opens to 135 degrees.
- The attendance panel is a local demonstration only: no network request, no storage, no guest identity; it says the choice is not sent. Production RSVP collection remains a later, separately approved stage.
- Checks on desktop headless Chromium with emulated phone screens (software WebGL); see the review for the counts. Physical S24 Ultra testing remains pending. Production hands, the lettering font and the commercial rights of the supplied music and campfire recording remain unresolved.
- **The revision awaits owner visual approval. Stage 2 is not complete.** Not merged, not deployed.

## 17 November 2026 — "Merry Christmas" template: reference-led art and interaction pass implemented, awaiting owner visual review

Owner direction (recorded as given; approved for implementation, still Stage 2): a reference-led Christmas art upgrade from the owner's "Christmas magic" reference ZIP (the full living-room image for atmosphere and abundance; prop, material and icon sheets for components and buttons; the approved floor plan and written instructions keep authority over placement and behaviour); a continuous, comfortable door entrance without the close lean; natural seated gift handling (the earlier wrist bend rejected); ribbon that stays flexible to the end; a more beautiful envelope keeping its flight; a continuous letter-to-reading transition; interface controls in the icon sheet's style; Replay that waits for a fresh tap; a Christmas-framed fireside ending; focused checks, evidence and reusable documentation. Crisp Pixel stays primary and Detailed 3D available. Physical phone testing remains deferred by the owner.

Factual status, branch `feature/merry-christmas-art-pass` (from `feature/merry-christmas-refinement` @ `d1ebe6e`). No other product rule is approved by this entry.

- Implemented as described in [the Merry Christmas review](reviews/MERRY-CHRISTMAS.md) (reference map, per-correction table, evidence, before and after costs, limitations); the reusable method is folded into [the template workflow](templates/TEMPLATE-WORKFLOW.md).
- Local, reversible choices: the knob is operated by the left hand from just right of it (knob raised from 1.00 to 1.05 m, a normal handle height, so the short placeholder arm reaches it standing upright); the door is guided to about 20 degrees and swings on while the guest passes through the latch-side gap; the selected gift is 21.5 × 15 × 18 cm (was 24 × 17 × 20) and the envelope 18.5 × 12.5 cm (was 17 × 11.5) so the box and both hands fit the portrait frame; the fireside cushion is hidden once sat on; the opened box is set on the floor after the reveal; the bookshelf, rocking horse, bunting, wall garlands and hanging ornaments are new decoration within the approved plan (the firewood basket moved 0.3 m toward the fireplace).
- Replay now returns to the idle opening and waits for a fresh tap (it used to restart the journey at once).
- The attendance panel remains a local demonstration only.
- Checks on desktop headless Chromium with emulated phone screens (software WebGL); counts in the review. Rendering costs are desktop software-renderer findings, comparative only. Physical phone testing remains pending. Production hands, the lettering font and the commercial rights of the supplied music and campfire recording remain unresolved.
- **The pass awaits owner visual review. Stage 2 is not complete.** Not merged, not deployed.

## 17 November 2026 — Experiment 01: reference-led Christmas room (Crisp Pixel), first delivery awaiting owner review

Factual status, branch `experiment/christmas-room-pixel-01` (separate worktree, from `7a23214`). Workstream B experiment; no product rule is approved by this entry and nothing is integrated into a template.

- Implemented as described in [the experiment record](experiments/christmas-room-01/README.md): a 3D room built from the owner's single reference image, in the Crisp Pixel direction, with one "Enter room" control for a short directed move; review route `christmas-room-01.html` (review build only). The exact prompt is preserved in [PROMPT.md](experiments/christmas-room-01/PROMPT.md); the reference image is not committed.
- Code is isolated in `src/experiments/christmas-room-01/`; shared rendering code is reused unchanged; the Merry Christmas template and its running refinement were not touched.
- Checks: typecheck, review build and the existing unit tests pass; the scripted route check passed (control, repeated taps, hidden tab, reset, resize, reduced motion, no runtime errors in the delivered run). One intermittent runtime error, seen in an earlier internal run, was traced after delivery to floating-point overshoot in the move's easing. It is fixed, and a regression test guards it. Timings are desktop software-renderer figures, comparative only; physical phone testing remains pending.
- **Awaiting owner visual review. Not approved, not merged, not deployed.**

## 17 November 2026 — Experiment 01: refinement pass 2 (lighting, rug, seating, hanging lantern), awaiting owner review

Factual status, branch `experiment/christmas-room-pixel-01`. Owner-directed revision of the Workstream B experiment. No product rule is approved by this entry.

- The first result is preserved at tag `christmas-room-01-first-result` (`1992fab`).
- Implemented as described in [the revision record](experiments/christmas-room-01/revision-2/README.md): local lighting with contact shadows and one shadow map; a cranberry-and-gold rug texture; rounded upholstered seating with layered pillows and draped throws; a smaller brass-and-glass hanging lantern. Layout, camera path and interaction are unchanged.
- Checks: typecheck, review build and unit tests pass; the scripted route check passed with no runtime errors. Matched before/after stills are retained. Desktop software-renderer frame time rose by about 12–13 %; physical phone testing remains pending.
- **Awaiting owner visual review. Not approved, not merged, not deployed.**

## 17 November 2026 — Experiment 01: pass 3 (complete room, directed journey), awaiting owner review

Factual status, branch `experiment/christmas-room-pixel-01`. Owner-directed revision of the Workstream B experiment. No product rule is approved by this entry.

- The pass-2 result is preserved at tag `christmas-room-01-pass2` (`c90ecb5`).
- Implemented as described in [the pass-3 record](experiments/christmas-room-01/pass-3/README.md): the room is re-laid from the owner's annotated floor plan and completed on all sides, with inferred areas identified. One tap starts a continuous journey from the porch, through the open door and round the left of the coffee table, to the fireplace, with position and viewing direction controlled separately. Gentle fill was added.
- Checks: typecheck, review build and unit tests pass; the scripted route check passed with no runtime errors. A recording of the journey is kept outside Git. Frame time is unchanged from pass 2 at the start view and lower at the end view (desktop software renderer); physical phone testing remains pending.
- **Awaiting owner visual review. Not approved, not merged, not deployed.**

## 18 November 2026 — Experiment 01: pass 4 (camera movement step 3: door opening, entry and journey), awaiting owner review

Factual status, branch `experiment/christmas-room-pixel-01`. Owner-directed revision of the Workstream B experiment. No product rule is approved by this entry.

- The pass-3 result is preserved at tag `christmas-room-01-pass3` (`c5ef67d`).
- Implemented as described in [the pass-4 record](experiments/christmas-room-01/pass-4/README.md):
  - The sequence starts on the porch, facing the closed, decorated door.
  - One tap opens the door inward on its left-jamb hinges while the camera holds, then begins a continuous walk through the doorway and round the left of the coffee table to the fireplace.
  - The view looks through the doorway, then towards the window and tree, then gently towards the fireplace, armchair and shelving, settling square on the fireplace as the walk stops.
  - Subtle footstep motion is configurable, and off for reduced motion.
  - The coffee table and rug moved 0.35 m towards the entrance for the final framing.
- New development component: the [hinged door](components/hinged-door/README.md) (hinge motion and entry sequencing, with a demo route `hinged-door.html`). It is **not approved** and not used by any template.
- Checks: typecheck, review build and unit tests pass, and the scripted route check passed (details and figures in the pass-4 record). A recording of the sequence is kept outside Git. Timings are desktop software-renderer figures, comparative only; physical phone testing remains pending.
- **Awaiting owner visual review. Not approved, not merged, not deployed.**

## 18 November 2026 — Christmas room 08: eight-reference environment demo (free exploration), first result awaiting owner review

Factual status, branch `experiment/christmas-room-8ref` (separate worktree, from `299ccc4`). Workstream B demo. No product rule is approved by this entry.

- Implemented as described in [the demo record](experiments/christmas-room-08/README.md): one Crisp Pixel 3D environment built from the owner's eight reference images, which are not committed. Its parts:
  - a barrel-vaulted timber room;
  - a stone-pillar porch;
  - a real 3D snowy exterior with a village;
  - free exploration on its own review route, `christmas-room-08.html` (review build only).
- The prompt and the reference inventory are in [PROMPT.md](experiments/christmas-room-08/PROMPT.md).
- **Owner decision, scoped:** this prompt asks for free movement, drag-to-look and a touch joystick, which `CLAUDE.md` reserves for an owner decision. The decision is recorded here **for this demo route only**. Guest experiences remain directed, and the controls are not added to any guest view or template.
- An adaptation, not a fresh build: experiment 01's build kit, decorations and furniture are reused. The vault, porch, exterior, navigation and textures are new.
- The door is held open by the hinged-door development component (not approved); no door action was developed.
- Checks: typecheck, review build and unit tests pass, and the scripted route check passed (details in the record). An exploration recording is kept outside Git. Timings are desktop software-renderer figures, comparative only; physical phone testing remains pending.
- **Awaiting owner visual review. Not approved, not merged, not deployed, not integrated into the guest view.**

## 19 November 2026 — eight-reference demo successful; standard four-step environment workflow

Owner decision (recorded as given): the eight-reference Christmas demo is successful for its intended experiment, a coherent, attractive, explorable environment from several views of the same space. It was an adaptation using existing furniture and decorations. This is not production approval, deployment readiness or verified phone performance, and no individual component is approved.

Adopted standard process:
1. **Initial environment** from one main visual reference.
2. **Complete, refine and make explorable**, implementing the additional consistent reference views (normally eight: four walls, ceiling, floor, both porch directions) and the floor plan, with boundaries and adjustable exploration controls.
3. **Directed camera journey** from the owner's exploration recordings, captured poses and instructions.
4. **Main action scenario** (owner-defined action, object-specific hand movements, invitation reveal and ending).

Existing-template customer orders mainly change content and approved configuration; new actions remain explicit component-development work.

Part 1 status: step-2 camera-planning controls, the point-2 marker and the one-shot action trigger (placeholder response) are implemented on `experiment/christmas-room-8ref` (details in [the Part 1 record](experiments/christmas-room-08/PART1.md)). Not merged, not deployed. Step 4 followed in Part 2 (below).


Part 2 status (19 November 2026): step 4, the Christmas main action, is implemented for owner review on `experiment/christmas-main-action` (route `christmas-action.html`, review build only). See [the step-4 record](experiments/christmas-action/README.md) and the verbatim brief in [PART2-PROMPT.md](experiments/christmas-action/PART2-PROMPT.md). The demo runs the opening dimming and Begin, then exploration, the point-2 trigger, the seated warming and gift retrieval, the ribbon, the lid, the envelope reveal, the HTML invitation and the seated ending. Only the hand component from 7ec7b9e was brought in. Not approved, not merged, not deployed; the guest view and production work are unchanged.

Owner direction (19 November 2026, recorded as given): remove the full-screen decorative garland frame from the opening and the seated ending, with no replacement frame, corner decoration, generated image, title or control redesign; keep Begin, the light dimming, the action, the invitation and the seated fireplace ending. Done on the same branch; the room's own decorations, the props and the invitation styling are unchanged.

Owner's revised main scenario (22 November 2026): implemented for owner review on `experiment/christmas-main-action`. It removes the leg/lap geometry and the letter-holding hand, and covers:
- the gift farther away near the tree, retrieved with a seated lean and held up for opening;
- one-action ribbon removal with a gravity fall;
- the lid put aside;
- the increasing shake, then the envelope's diagonal pause;
- the letter arriving from above and below;
- whole-letter reading with the four reading defects fixed;
- the diagonal-left exit, then a deeper settle with alternating fireplace and tree views.

Record: [REVIEW.md](experiments/christmas-action/stage4-revised/REVIEW.md); verbatim specification: [PROMPT.md](experiments/christmas-action/stage4-revised/PROMPT.md). Not approved, not merged, not deployed.

Owner review of step 4 (22 November 2026, recorded as given): the following step-4 issues are **unresolved**, and step 4 is not visually approved.
- The wrists are excessively thin and pinched.
- The hands visibly pass through some objects.
- The gift's current brown appearance does not communicate Christmas.

Step 5, frame and functional screen controls (22 November 2026): implemented for owner review on `experiment/christmas-main-action`.
- It supersedes the 19 November "no replacement frame" direction for this demo. The owner-supplied Christmas stationery frame now shows at the opening and the finale, as a separate decorative layer with its opening cleaned to full transparency.
- Three control layouts follow the owner's reference sheets:
  - Before Play: Eye and RSVP disabled, Play larger.
  - During interaction: Pause; Sound and Share.
  - Finale: Eye, Replay larger, RSVP; Sound and Share.
- Play replaces Begin.
- Local, reversible choices:
  - Sound is shown disabled because the demo has no audio.
  - With no RSVP configuration, RSVP opens a labelled development sample that sends and saves nothing.
  - Share uses the page address without its query until an invitation URL is configured.
  - The joystick toggle moves below Pause.

Record: [step5/REVIEW.md](experiments/christmas-action/step5/REVIEW.md); verbatim brief: [step5/PROMPT.md](experiments/christmas-action/step5/PROMPT.md). Checks ran on desktop headless Chromium with software WebGL; physical phone testing is pending. Not approved, not merged, not deployed.

Step 6, focused refinement of Steps 4 and 5 (owner brief of 22 November 2026; implemented 23 November 2026): for owner review on `experiment/christmas-main-action`.
- **Buttons.** The owner's circular medallion sheets supersede the Step 5 rounded-square pixel buttons. The buttons are smooth medallions; disabled controls are silver. Fine gold flourishes sit around the opening/finale row.
- **Wrists.** The pinch is fixed in the hand rig with one wrist helper bone (20 bones per arm). The hand's world transform is unchanged.
  - The warming pose's hands are angled slightly so the forearm turns 149° instead of 185°.
  - The wrist is moderately broader.
- **Intersections.** The hand/gift/lid/floor intersections are corrected with measured, authored clearance (support, grips, pinch, arcs, floor guard). One 6 mm overlap with the lid remains while it is put down off screen.
- **Navigation.** The navigation button switches between a guided walk (the default after Play) and exploring freely. The walk reuses room 01's route and viewing plan, re-fitted to room 08's coordinates and colliders.
- **Envelope and letter.** The envelope is a real pocket with seams, a lined flap and a modelled wax seal. The letter flies with travelling ripples, finishes below the view and enters the reading position from the bottom once.
- **Local, reversible choices:** the guided walk as the default; the ornament and medallion sizes; the clearance values in `staging.ts`.

Still unresolved:
- the gift's brown appearance (Step 4);
- music, real RSVP delivery and the public share URL.

Record: [step6/REVIEW.md](experiments/christmas-action/step6/REVIEW.md); verbatim brief: [step6/PROMPT.md](experiments/christmas-action/step6/PROMPT.md). Checks ran on desktop headless Chromium with software WebGL; physical phone testing is pending. Not approved, not merged, not deployed.

Step 7 (23 November 2026): four small refinements on `experiment/christmas-main-action`: a larger centre medallion, about 20 % larger invitation text, the finale Eye as a short in-scene raise and lower of the letter, and the letter's × as a matching medallion. Record: [step6/REVIEW.md](experiments/christmas-action/step6/REVIEW.md#step-7-follow-up-23-november-2026-owner-brief-four-small-refinements). Not approved, not merged, not deployed.

Step 8 (23 November 2026), on `experiment/christmas-main-action`:
- **Music.** The supplied track `Christmas magic - usesuno.com.mp3` (the zip's only track) plays from Play at 25 % volume.
  - It loops and pauses with Pause and hidden tabs. Replay restarts it. Sound mutes and unmutes, and the preference is remembered locally.
  - The path and volume are in `CHRISTMAS_UI.music`. The track's commercial rights are unconfirmed.
- **RSVP.** RSVP now uses WhatsApp, to the host number `+230 59219524` given by the owner.
  - The guest enters their name, attending or not, and a party size when attending, then chooses "Continue in WhatsApp" and presses Send in WhatsApp.
  - The page stores and sends nothing. The development sample is removed.
- **Future option (recorded only).** Clients will choose WhatsApp RSVP or a built-in form with storage in the client survey. Built-in storage is deferred: no database, backend or survey change now.
- **Checked:**
  - RSVP unit tests (3);
  - a focused browser run of music start, mute and memory, pause/resume, hidden tab, replay, RSVP validation, the encoded link and close/focus return;
  - typecheck and review build.
- **Not rerun:** the Step 5 suite. Its Sound-disabled and RSVP-sample checks are now superseded and need updating.

Not approved, not merged, not deployed.
