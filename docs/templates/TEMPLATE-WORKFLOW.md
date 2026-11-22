# Building a catalogue template: the working method

A practical checklist drawn from the Merry Christmas template (first implementation 16 November 2026, refinement 17 November 2026, art and interaction pass 17 November 2026, focused visual refinement 17 November 2026). Use it for the next owner design. It is a method, not a framework: each template keeps its own geometry, choreography and decoration, and shares only proven mechanisms. Examples from the Christmas template are labelled as such; they are not universal rules.

## 1. Brief and references

- Read the owner's completed design questionnaire, any clarifications report (it overrides older answers and images where they conflict) and every reference file **at a useful resolution**. Record the source list, a short **reference map** (which file governs which decision) and any conflict, with how it was resolved, at the top of the template's review document.
- The order of authority:

  | Reference | Governs |
  |---|---|
  | The owner's latest written instructions | behaviour and corrections |
  | The approved floor plan and camera annotations | placement, orientation and route |
  | A full composed scene image, if supplied | overall direction: abundance, lighting, material character |
  | Prop and material sheets | the appearance of individual components |
  | An interface icon sheet | button styling and icon language |

  A composed illustration never overrides the floor plan or an explicit instruction (Christmas example: the full-room image shows snowy houses outside the window, but the written instruction asks for a garden barrier and no neighbouring houses, so the instruction wins).
- Reference sheets are references, not texture atlases: they have backgrounds, mixed perspectives and enlarged studies. Build components from them; never paste a sheet, or crop neighbouring cells, onto an object or a button.
- If a file the brief names is missing, say exactly which, and continue with what does not depend on it.
- Ask the owner only about a genuine blocking contradiction, and bundle the questions.

## 2. Floor plan and object manifest

- Write the plan as data (`plan.ts`): world units in metres, the axes stated, one constant per object or cluster.
- Keep an **object manifest** in the plan's header: object | dimensions | position/orientation | support/attachment | purpose. Settle proportions and placement there before building geometry, and update it whenever the layout changes.
- Build substantial, grounded construction: deliberate modules, recessed openings, solid supports, clear silhouettes. Static parts may follow a construction module; moving parts move freely. Do not impose a rigid "everything is cubes on one grid" rule where the references call for shaped furniture, bows and cloth.
- Generate a plan diagram from the live data (`e2e/merry-plan.mjs` draws the room, furniture, door swing, route and gaze from the template's modules), so the evidence cannot drift from the code.

## 3. Comfortable poses first, then the props around them

- Measure the hands' reach from where the camera will be (the placeholder arms reach about 0.35 m from the shoulder, 0.32 m comfortably). Design the contact pose (wrist in line with the forearm, fingers visibly on the object, no extreme bend), then place the prop and its resting surface around it. Move the prop before moving the shoulder or stretching the arm; never push the camera against the object to make a reach.
- Choose the hand from the geometry (Christmas example: the door knob is on the guest's left, so the guest stands just right of it and uses the **left** hand: the knob comes straight in front of that shoulder).
- In first person, hands must read: place the grip where the hand is **outside the object's silhouette** from the eye (a box held by its sides hides the hands; at the front corners, turned slightly in, they show). Size a handled object so it and both hands fit the portrait frame.
- Avoid a support transfer while the object moves (it is where wrists bend unnaturally); keep one grip fixed in the object's frame, and change support only while the object is held still.
- Things the guest's own body would cover (the seat cushion once sat on) may simply be hidden.
- Judge the poses visually at normal speed **and** in close-up. A collision or reach check passing is not proof that a pose looks natural.

## 4. Camera route with directed looking

- All route data sits in one module (`camera.ts`): named keys, path points, gaze keys by time, speed profiles, the seated transition and the walking offset. Rendering and interaction code only ask "camera for (beat, k)".
- **Continuous walking with directed looking:** the guest looks around while walking; there are no sightseeing stops. Use a C1 speed profile with gentle slowdowns, gaze directions joined by C1 curves, and hand each motion's velocity into the next (entrance → walk → sit). Pauses belong only to physical actions, and even those may overlap the walking (the speed eases, it does not stop).
- **An entrance is one action:** approach, reach, grasp, turn, push, pass through, release and withdraw, overlapping. Share the door's swing curve between the camera, the hand and the door; while the hand holds the knob, key the eye to follow it; keep the gaze on the hand and knob while the leaf is close, then lift it through the gap that opens on the latch side; check the leaf stays ahead of the camera along its arc.
- Separate the collision-safe path from the visual walking offset (vertical only, scaled by speed, absent in reduced motion). Keep a reduced-motion version with the same meaningful sequence.
- Check every join in the unit tests: position, gaze, speed, angular speed, no stationary interval, clearance from walls, doorways and open doors.

## 5. Interactions: start, contact and end states

For each hand action write down the start state, the contact (what touches what, and where), what moves because of the contact, and the end state (where the prop goes, even off screen; Christmas example: after the reveal the opened box is set on the floor, out of the ending's frame). Then:

- Drive props from the contact (the log moves because the poker tip passes its surface; the door follows the knob the hand holds; the ribbon comes off because the pinching hand draws it).
- Expose small diagnostics (held, contact distance, depth, reach) and assert them in the browser checks. "Near" is not "holding".
- Prefer authored, deterministic deformation over simulation; make it a function of (beat, t) so pause, seek, replay and resize hold exactly.
- **Flexible fabric (ribbon, cloth strips):** never let it become a rigid shape. Loose strands are arc-length chains integrated segment by segment (exact length; they bend wherever the direction changes); a blend between two shapes is re-chained to the exact length and then kept out of solid objects (alternate the two a few times). Keep it deforming through its last visible movement, and let it leave the view (or settle) instead of vanishing. The strip's width follows its own tangent, so a hanging strand faces the viewer instead of turning edge-on.

## 6. Reveal and reading: one object, one design

- **Shared visual identity:** keep one set of design colours (Christmas example: cranberry, gold, ivory, holly green) for the gift, the envelope, the 3D letter and the HTML reading paper, so the objects read as one family.
- **A continuous 3D-to-HTML handover:** measure the HTML reading layout as it will appear (scroll 0, settled; the browser's own line boxes), draw the 3D object's face from that layout, bring the 3D object to rest exactly on the HTML paper's screen rectangle (square to the camera), fade the live HTML in over its aligned double in a fraction of a second, then hide the 3D object. Dim the scene only once the HTML is opaque (a dim over the 3D object reads as a grey-to-cream step). Check alignment, no blank frame and a single letter afterwards.
- Never show two copies of the same text offset from each other. One content source feeds both.
- Keep the reading surface live HTML: sharp text, safe-area spacing, a close control clear of the other controls, focus and Escape handling, the background inert, an internal scroll area rather than shrinking content to fit.

## 7. Interface and ending

- Build interface buttons from the icon sheet's language as scalable drawings made in code (Christmas example: a 24 × 24 pixel grid SVG per button, with a shadow, stepped border, face, symbol and a small corner ornament). Provide alternate states the sheet lacks (muted, play, close). Icons only, accessible names, visible keyboard focus, touch targets of 48 px or more, distinct pressed, toggled and disabled states.
- Controls fade in about two seconds after the start tap, and never cover the reading paper's close control.
- **Replay returns to the idle start:** close any open panel; reset the journey, camera, hands, props and transient effects (including any sound still playing); bring the music back to its pre-start level; restore the start prompt; wait for a fresh tap; then start the journey, the audio and the controls delay exactly as on first load. Repeated Replay must be harmless.
- A template may close with its own **ending decoration** as a light overlay: restrained, clear of the centre and of every control, inside the safe areas, no constant sparkle, faded in once the ending settles, aside while a panel is open, gone on replay. Its content belongs to the template.

## 8. Establish visual quality from the guest's own views

**Establish the environment's visual quality from actual guest-camera views before combining further art changes with interaction redesigns.** An object inventory, an orbit view or a passing test says little about what the guest sees. A practical sequence (Christmas example: the focused visual refinement of 17 November 2026):

- Freeze the working journey: taps, door, route, look directions, handled props, reading view, replay, audio, controls, reduced motion. Change only environmental geometry, materials, decoration and lighting.
- Pick a few guest views the owner names (match supplied screenshots to exact `beat` and `t` positions) and give each a deterministic development link.
- Capture them before changing anything and write a short gap list per view: weakest shapes, plain or badly scaled surfaces, missing material character, lighting, decoration gaps, clutter, framing. Work from that list.
- Fix the largest surfaces first. Walls, ceiling, floor and stone fill most of a portrait frame; their material, at the scale it renders (Christmas example: 270 art pixels across, about 0.8 cm per art pixel at 3 m), sets the room's quality before any ornament does. Size texture tiles in metres, draw detail in clusters of two or more texels, and use mipmapped minification so patterns stay stable in motion.
- Add decoration where those views look, in groups (greenery with cones, berries and bows; a textile corner), and keep it out of the route, the door swing and every reach.
- Add light only from plausible sources in the room. Never change the global exposure or saturation.
- Compare matched before and after captures with a labelled reference crop. Record the costs of the same views. Check that the journey still passes. A camera look target may change only where a view needs it; record the old and new value. Revert a change that makes the view worse.

## 9. Internal visual checks

Passing tests is not the finish line. Render paused frames at every checkpoint at the real portrait size (`e2e/merry-beats.mjs`, contact sheets), then slow-motion contact sequences and a normal-speed journey (`e2e/merry-record.mjs`). Judge smoothness from the normal-speed footage, not only from slow motion. At each checkpoint ask:

- Does the action read clearly? Are the hands visible where they act?
- Is anything floating or unsupported?
- Is the composition useful, or is something important cropped?
- Is it continuous with the previous moment?
- Does it hold at phone size?

Distinguish, in the review, what was watched from what was only checked programmatically.

## 10. Regression and cost validation

- Typecheck, both builds, unit tests and the template's browser checks.
- Rerun the earlier suites before recommending a merge, pointed at a scratch output folder so committed evidence is not overwritten.
- Matched before and after captures with costs (`e2e/merry-compare.mjs`, run against the previous commit from a temporary worktree and against the new work): draw calls, triangles, estimated texture memory, readiness time. Software timings are comparative only and never stand in for phone measurements.
- Cheap, safe savings: skip an interior while a closed door hides it (shown again a frame before the leaf moves); render less often behind an opaque reading panel; batch static decoration per area; share materials.
- **Shimmer:** measure it, do not guess. A useful metric is the mean luminance change inside the object's screen box when the camera yaws by a quarter of an art pixel (aliased detail flips; stable detail barely changes). Compare matched views before and after a change, keep what measurably helps, and report what remains.
- When an intended behaviour changes, update the old expectation, say why in the test file, and keep the unrelated assertions. Never loosen a threshold to pass.

## 11. Owner review

Report what changed against each requested correction, how to run it, the exact review views, the evidence, the checks, the costs, the limitations and decisions still open, the branch and commit, and whether the work was pushed or deployed. Visual acceptance and stage completion are the owner's decisions; performance validation (on a physical phone) is a separate step.

## Shared mechanisms and template-specific parts

| Shared (reuse as is) | Template configuration (data) | Template-specific (per design) |
|---|---|---|
| Crisp Pixel pipeline, palette registry, kit materials, lighting rig, stepped halos, static batching | `plan.ts` (plan, manifest, door swing), `timeline.ts` (beats and durations), `camera.ts` (keys, entrance, route, gaze, speed, walking offset), letter text, design colours | set assembly, room and porch parts, decoration, the gift, the ribbon, the reveal staging, the ending decoration |
| Placeholder arm rig (IK, poses), pause controller, asset loading, frame modes | sound cue table, tap beats | hand choreography per action |
| Letter reader with its handover measurement, attendance demonstration, pixel buttons (in this template for now) | | |

Extract a mechanism into shared code only when a second template needs it. The letter reader and handover, the attendance demonstration, the pixel buttons, the ending overlay and the ribbon are candidates, but they stay in the template until then.
