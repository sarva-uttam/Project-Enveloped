# Christmas room 08, Part 1: input (verbatim)

The owner's Part 1 brief, preserved exactly as supplied on 19 November 2026. The owner's annotated floor plan
(`Floor plan.png`, SHA-256 `595593632d2e522ed6e0e510eb1731a07a30f654ed8727d788d97e74ea322c25`) is kept outside
the repository in `~/projects/Big-Project-2026-experiments/references/christmas-main-action/`.

---

We are working on Big-Project-2026.

This is PART 1 OF 2: formalise the successful environment workflow and prepare the eight-reference Christmas demo for camera planning and a future main action.

Part 2 will follow after the owner defines the main action in step 4. Do not invent that action now.

Inspect repository instructions and the current branches/worktrees first. Work within the eight-reference experiment. Preserve a recoverable checkpoint and leave the one-image experiment, existing guest view and separate Christmas production work untouched.

1. RECORD THE OWNER’S WORKFLOW DECISION

Record the eight-reference Christmas demo as SUCCESSFUL for its intended experiment: creating a coherent, attractive, explorable environment using multiple views of the same space.

Be precise:
- This was an adaptation using existing furniture and decorations.
- Success does not mean production approval, deployment readiness or verified phone performance.
- Do not mark individual components approved without owner review.

Adopt this standard process:

STEP 1 — INITIAL ENVIRONMENT
Build the initial 3D environment from one main visual reference.

STEP 2 — COMPLETE, REFINE AND MAKE EXPLORABLE
A crucial required part of this step is implementing the additional consistent reference views, normally the eight-view set covering four walls, ceiling, floor and both porch directions, adapted to the environment.

Use those references and the floor plan to complete the space, improve its construction and appearance, establish boundaries and provide adjustable exploration controls.

STEP 3 — DIRECTED CAMERA JOURNEY
Use the owner’s exploration recordings, captured camera poses and instructions to create the directed journey.

STEP 4 — MAIN ACTION SCENARIO
Develop the owner-defined action, object-specific hand movements, invitation reveal and ending as required.

Existing-template customer orders should primarily change content and approved configuration. New actions remain explicit component-development work.

2. COMPLETE STEP-2 PREPARATION IN THE DEMO

Preserve the successful atmosphere and layout. Inspect for visible construction problems and make focused improvements where needed:
- Exposed sides and backs of objects.
- Wall, ceiling and floor joins.
- Furniture contact with the floor.
- Doorway and porch construction.
- Obvious clipping, floating objects or inconsistent materials.

Avoid an unrelated redesign or rebuilding successful assets. Record any remaining reference conflicts and assumptions.

3. OWNER EXPLORATION AND CAMERA-PLANNING CONTROLS

Keep the temporary icon-only joystick toggle at the top-left, inside the safe area, with no visible wording and an accessible name.

Provide a development panel with clearly labelled controls for:
- Walking speed.
- Horizontal and vertical look sensitivity.
- Standing eye height.
- Field of view.
- Footstep bob amount, including zero; default off for planning.
- Reset to the starting position.
- Capture numbered camera poses.
- Export and import camera-planning settings and captured poses as JSON.

Each captured pose must include position, viewing orientation and field of view. Preserve pose order. Captured poses are references, not automatic stops in the eventual journey.

Persist settings locally where available, handle storage failures gracefully, and provide a restore-defaults option.

Maintain touch joystick plus drag-to-look and desktop keyboard/mouse controls. Walking and looking must work together. Panel interaction must not accidentally move the camera, and releasing input, losing focus or hiding the tab must not leave movement stuck.

Retain collision boundaries around walls, furniture and porch edges. Height and field-of-view adjustments must not bypass movement boundaries or place the camera inside geometry.

4. POSITION 2: MAGICAL ACTION MARKER

Use point 2 on the owner’s annotated floor plan as the intended main-action location in front of the fireplace. Consult the existing recorded plan and trigger configuration. If the exact plan file is unavailable, use the previously established fireplace trigger and document that assumption.

Place a faint magical circle on the floor there:
- Subtle warm gold or champagne light.
- Sparse, gently drifting sparkles.
- A restrained, slow pulse.
- Consistent with the Crisp Pixel environment.
- No text, large arrow, intense bloom or distracting particle storm.
- Clearly visible enough to suggest “come here” without overpowering the room.

Keep the marker above the floor without z-fighting. It must not act as a physical obstacle. Use inexpensive rendering and stop unnecessary effects when hidden or inactive. Respect reduced motion with a quiet static marker.

Expose development settings for the marker’s position, radius, brightness and effect intensity. Show trigger boundaries only in development mode.

5. PREPARE THE MAIN-ACTION HANDOFF

The marker and its trigger represent where the main action will begin.

Implement or reuse:
- A configurable trigger volume associated with point 2.
- One activation per run.
- A single action-start event or callback.
- Explicit reset/re-arm behaviour.

The trigger activates when the guest enters its area, not merely when looking toward it.

The main action does not exist yet. For this part:
- Emit and record the placeholder action-start event.
- Show activation status in the development panel.
- Gently fade the marker after activation.
- Keep exploration available; do not freeze the camera, show an invented scene or display a fake completion message.

Keep trigger detection separate from the future response. Later, the directed journey and exploration mode must be able to call the same action-start mechanism without double activation. Do not connect or change the existing guest journey during this task.

6. VALIDATION AND DELIVERY

Review in desktop mobile portrait presentation at 384 × 832. Physical-phone testing remains deferred.

Verify:
- Adjustable walking and looking.
- Simultaneous movement and looking.
- Collision boundaries.
- Settings reset and persistence.
- Camera-pose capture and JSON export/import.
- Marker appearance from the approach.
- Trigger entry, one-shot activation, marker fade and re-arming.
- Resizing, tab visibility and reduced motion.
- No regression to the existing experiment or guest routes.

Run relevant checks. Report visual review, navigation behaviour and performance separately, including actual inspection methods and limitations.

Retain this exact prompt and update the experiment record with:
- The owner’s successful-demo decision.
- The revised four-step process.
- Step-2 controls and how to use them for step 3.
- The marker and trigger configuration.
- Screenshots, a short demonstration recording and validation results.
- Branch/commit and review URL or launch instructions.

Deliver PART 1 for review. Keep the demo separate from the guest view. Do not merge, deploy, implement the main action or mark step 4 complete.
