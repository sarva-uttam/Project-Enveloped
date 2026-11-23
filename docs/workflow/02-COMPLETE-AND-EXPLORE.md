# Phase 2 — Complete, refine and make explorable

## Required reference coverage

Implement additional consistent views as a required part of this phase. Normally use an eight-view set covering four walls, ceiling, floor and both porch directions. Adapt the coverage to the setting rather than forcing a porch into every design.

For Christmas this means fireplace wall, window/tree wall, seating wall, entrance wall, ceiling, overhead floor view, porch toward the door and porch outward. Reconcile these with the floor plan. Record conflicts, selected interpretations and scale assumptions.

The successful eight-reference experiment adapted existing furniture and decorations. Preserve its atmosphere and layout; success does not authorise an unrelated redesign or imply production readiness.

## Complete construction

Inspect exposed object sides and backs, joins between walls/ceiling/floor, furniture floor contact, door frame/leaf separation, porch construction and boundaries. Fix obvious clipping, floating objects and inconsistent materials. Inspect from realistic walking and seated angles.

Create collision boundaries for walls, furniture and porch edges. Camera height and field-of-view settings must not bypass movement boundaries or place the viewpoint in geometry. The goal is a usable space, not unrestricted movement through decoration.

## Exploration and planning tools

Provide simultaneous touch joystick movement and drag-to-look, plus desktop keyboard/mouse input. Clear input on release, blur and hidden tabs. Panel interaction must not move the camera.

The temporary navigation icon sits inside the safe area with an accessible name and no visible wording. Its final guest behaviour is defined in Phase 3.

Development controls include:
- Walking speed and horizontal/vertical look sensitivity.
- Standing eye height and field of view.
- Footstep bob, including zero; default off for camera planning.
- Reset starting position and restore defaults.
- Numbered camera-pose capture.
- Ordered pose/settings JSON import and export.

Each pose contains position, viewing orientation and field of view. Captures are references for direction, not automatic mandatory stops. Validate imported data and preserve order. Persist settings locally when available and handle storage failure without breaking exploration.

## Point 2 and action handoff

Use point 2 on the owner’s plan in front of the fireplace. If the plan source is missing, reuse the established fireplace trigger and document that assumption.

Place a faint warm-gold/champagne floor circle with restrained pulse and sparse sparkles. It should invite approach without text, arrows or intense bloom. Avoid z-fighting and physical obstruction. Keep effects inexpensive and inactive when hidden; reduced motion uses a quiet static marker.

Expose marker position, radius, brightness and intensity in development controls. Show trigger bounds only in development mode.

Keep trigger detection separate from its response. Provide entry-based activation, once per run, one action-start callback, activation status and explicit reset/re-arm. Looking toward the marker does not activate it. At this preparatory phase, emit the placeholder event and fade the marker while allowing exploration; do not invent the main scene. Phase 4 later attaches the real action to the same mechanism.

## Handoff and checks

Review at 384 × 832 plus an appropriate wide inspection view. Verify simultaneous move/look, boundaries, input cancellation, settings/reset/storage failure, pose import/export, marker approach, trigger entry/one-shot/reset, resize and reduced motion. Record actual inspection methods and performance separately. Physical-phone testing remains a separate requirement.

Retain complete references, floor plan, collision decisions, planning JSON, trigger configuration and a short exploration recording for Phase 3.
