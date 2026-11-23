# Phase 3 — Directed camera journey

## Direction comes from the owner

Use exploration recordings, captured poses, the annotated floor plan and explicit viewing instructions. Record route order, look targets, intended pauses, pace, eye height, field of view and how the guest reaches the main action. Captured poses guide the result; they are not necessarily stop points.

The floor plan controls the route. Do not infer a new tour just because another route is easier to animate. If geometry makes the requested route unsafe, propose and record a small adjustment.

## Construct the journey

Animate camera position and viewing direction independently. Use a continuous path with gentle acceleration/deceleration, readable views and restrained turns. Avoid snapping, sliding through furniture, sudden zooms and excessive head bob. Keep route/timing/look targets in editable configuration.

The Christmas approach begins at the porch/entrance and moves into the furnished room toward point 2. The established plan passes left of the coffee table, acknowledges the window/tree and settles toward the fireplace. Door motion and clearance must agree with the route; moving door decorations travel with the leaf, fixed trim remains attached to the frame.

The implemented guided walk reuses room 01’s route intentions fitted to room 08’s geometry. Its doorway path was adjusted for clearance. Preserve the owner’s intended sights when refining that fit.

## Guided/manual switch

Play starts the guided journey. The navigation/joystick icon switches between automatic travel and guest exploration; it is not merely a joystick visibility switch.

- Switching to manual preserves the current camera pose and clears held input.
- Switching back blends onto a collision-safe point ahead on the route without replaying the entrance.
- Only one controller owns the camera at a time.
- Both controllers reach the same one-shot point-2 action mechanism.
- Hide the switch before Play, during the main action, reading and finale.
- Replay resets the guided journey and trigger.

Do not let automatic motion fight manual input. A close or decorative overlay must not accidentally enable navigation. Pause freezes whichever controller is active. Hidden-tab handling clears input and prevents time jumps.

## Reduced motion and validation

Provide a calm alternative that avoids the full moving tour; the current Christmas implementation uses a brief fade to point 2. A mode switch during that transition must still be respected.

Check the route against room colliders, door clearance and porch edges. Inspect positions between keyframes, not just endpoints. Review portrait composition and natural turn speed. Exercise both switching directions, pause/resume, tab hiding, replay, repeated taps and mixed-mode arrival without double activation.

## Handoff

Save the approved route plan, camera settings, look targets, timing, collision adjustments and journey recording. Phase 4 takes camera ownership at point 2 and must begin from a stable pose.
