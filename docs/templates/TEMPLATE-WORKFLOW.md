# Building a catalogue template: the working method

A practical checklist drawn from the Merry Christmas template (first implementation 16 November 2026, refinement 17 November 2026). Use it for the next owner design. It is a method, not a framework: each template keeps its own geometry, choreography and decoration, and shares only proven mechanisms.

## 1. Brief and references

- Read the owner's completed design questionnaire, any clarifications report (it overrides older answers and images where they conflict) and every reference file. Record the source list and any conflict, with how it was resolved, at the top of the template's review document.
- The order of authority: the owner's latest direction, then the clarifications, then the questionnaire, then the floor plan (furniture relationships and orientation), then the art references (visual identity, interpreted through the approved Crisp Pixel treatment). Decorative details or poses in generated images never outrank explicit movement instructions.
- Ask the owner only about a genuine blocking contradiction, and bundle the questions.

## 2. Floor plan and object manifest

- Write the plan as data (`plan.ts`): world units in metres, the axes stated, one constant per object or cluster.
- Keep an **object manifest** in the plan's header: object | dimensions | position/orientation | support/attachment | purpose. Settle proportions and placement there before building geometry, and update it whenever the layout changes.
- Place what the hands must reach **from where the camera will be** before tuning anything else. Measure the reach (the placeholder arms reach about 0.35 m from the shoulder, 0.32 m comfortably). Move the prop before moving the shoulder or stretching the arm.
- Build substantial, grounded construction: deliberate modules, recessed openings, solid supports, clear silhouettes. Static parts may follow a construction module; moving parts move freely.
- Generate a plan diagram from the live data (`e2e/merry-plan.mjs` draws the room, furniture, door swing, route and gaze from the template's modules), so the evidence cannot drift from the code.

## 3. Camera route with viewing targets

- All route data sits in one module (`camera.ts`): named keys, path points, gaze keys by time, speed profile, the seated transition and the walking offset. Rendering and interaction code only ask "camera for (beat, k)".
- Separate the collision-safe path from the visual walking offset (vertical only, scaled by speed, absent in reduced motion).
- When the brief says "admire while walking", make it one continuous beat: a C1 speed profile with gentle slowdowns, gaze directions joined by C1 curves, and a walk that hands its velocity into the next motion (the sit). Pauses belong only to physical actions.
- Check every join in the unit tests: position, gaze, speed, angular speed, plus clearance from walls, doorways and open doors.

## 4. Interactions: start, contact and end states

For each hand action write down the start state, the contact (what touches what, and where), what moves because of the contact, and the end state (where the prop goes, even off screen). Then:

- Drive props from the contact. The log moves because the poker tip passes its surface; the door leaf follows the knob the hand holds; the ribbon comes off because the pinching hand draws it.
- Expose small diagnostics (held, contact distance, depth, reach) and assert them in the browser checks. "Near" is not "holding": assert the contact distance and that the grip stays connected while the prop moves.
- Prefer authored, deterministic deformation (the ribbon's strips) over simulation. Make it a function of (beat, t) so pause, seek, replay and resize hold exactly.

## 5. Reveal and reading

- Define which face is visible, how each part opens, where every object starts and where it goes afterwards.
- Never show two copies of the same text at once. A clean method: the 3D object leaves the frame and the HTML reading surface re-enters, opaque, from the same edge. One content source (`MERRY_TEXT`) feeds both.
- Keep the reading surface live HTML: sharp text, safe-area spacing, a close control clear of the other controls, focus and Escape handling, the background inert.

## 6. Internal visual checks

Passing tests is not the finish line. Render paused frames at every checkpoint at the real portrait size (`e2e/merry-beats.mjs`, contact sheets), then the slow-motion contact sequences (`e2e/merry-record.mjs`). At each checkpoint ask:

- Does the action read clearly?
- Is anything floating or unsupported?
- Is the composition useful, or is something important cropped?
- Is it continuous with the previous moment?
- Does it hold at phone size?

Fix clear defects before reporting. Two defects caught only this way in the Merry Christmas refinement: an edit that commented out a call on the same line, and the open door filling the view.

## 7. Regression validation

- Typecheck, both builds, unit tests and the template's browser checks (`node e2e/merry-journey.mjs`).
- Rerun the earlier suites before recommending a merge (Christmas, Crisp Pixel, kit, Stage 1 comparison, box and lantern), pointed at a scratch output folder so committed evidence is not overwritten.
- Matched before and after captures with costs (`e2e/merry-compare.mjs`): draw calls, triangles, estimated texture memory, readiness time and comparative software timings. These never stand in for phone measurements.
- When an intended behaviour changes, update the old expectation, say why in the test file, and keep the unrelated assertions. Never loosen a threshold to pass.

## 8. Owner review

Report what changed, how to run it, the exact review views, the evidence, the checks, the limitations and decisions still open, the branch and commit, and whether the work was pushed or deployed. Visual acceptance and stage completion are the owner's decisions.

## Shared mechanisms and template-specific parts

| Shared (reuse as is) | Template configuration (data) | Template-specific (per design) |
|---|---|---|
| Crisp Pixel pipeline, palette registry, kit materials, lighting rig, stepped halos, static batching | `plan.ts` (plan and manifest), `timeline.ts` (beats and durations), `camera.ts` (keys, route, gaze, speed, walking offset), letter text | set assembly, room and porch parts, the gift, the ribbon, the reveal staging, decoration |
| Placeholder arm rig (IK, poses), pause controller, asset loading, frame modes | sound cue table, tap beats | hand choreography per action |
| Letter reader, attendance demonstration, pixel icons (in this template for now) | | |

Extract a mechanism into shared code only when a second template needs it. The letter reader, the attendance demonstration, the pixel icons and the ribbon are candidates, but they stay in the template until then.
