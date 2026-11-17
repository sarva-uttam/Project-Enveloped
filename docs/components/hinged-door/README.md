# Hinged door (component under development)

**Review status:** a development component, started in Christmas room experiment 01, pass 4. It is **not approved**, not part of
any template, and not used by the Christmas production session.

This file records the reusable mechanics. This door's own configuration is listed separately at the end.

## What it does

It opens a door leaf on its hinges and decides when a following camera walk may begin.

- **Motion:** the leaf turns about the hinge's vertical axis from closed to a configured angle. It starts after a delay and
  follows an ease-in-out curve by default, so it starts gently and stops softly.
- **Sequencing:** given the door's timing and an entry rule, `planEntry()` returns:
  - when the leaf starts moving;
  - when it is fully open;
  - when the walk may begin.

  The walk begins at the later of two moments: when a minimum stationary hold has passed (so the guest registers the opening),
  or when the leaf has opened far enough to give the walk its clearance.
- **Geometry for checks:** `leafInPlan()` and `distanceToSegment()` let a scene measure the clearance between its camera path
  and the moving leaf without rendering.

## Files

| File | Contents |
|---|---|
| `src/components/hinged-door/motion.ts` | Pure functions (no three.js): `openFraction`, `openingSign`, `leafRotation`, `leafInPlan`, `distanceToSegment`, `timeToReach`, `planEntry`. |
| `src/components/hinged-door/three.ts` | `HingedDoor`: wraps a pivot object on the hinge axis and turns it to an opening fraction. Whatever is parented to the pivot moves with the door. |
| `src/components/hinged-door/demo.ts`, `hinged-door.html` | Development-only demo: a plain wall, frame and leaf, with replay, fixed opening fractions, and all four hinge-side and swing combinations. A marker walks through once the walk may begin. |
| `tests/hinged-door.test.ts` | Unit tests: opening direction for every hinge side and swing, the leaf's plan endpoints, the easing range, `planEntry` honouring both rules, the distance helper. |

## Configuration

| Setting | Type | Meaning |
|---|---|---|
| `width` | metres | Hinge axis to the leaf's free edge. |
| `openDeg` | degrees | Fully open angle. |
| `hingeSide` | `left` / `right` | The jamb carrying the hinges, as seen from outside looking in. |
| `swing` | `inward` / `outward` | Inward means towards the door frame's −z side. |
| `delay`, `duration`, `easing` | seconds, seconds, function | When the leaf starts moving after the trigger, how long it takes, and the curve it follows. |
| `minHold`, `entryFraction` | seconds, 0..1 | The entry rule: the camera stays still at least `minHold`, and until the leaf is this fraction open. |

## How a scene uses it

1. Build the leaf **closed**, parented to a pivot group placed on the hinge axis.
   - Put the axis at the jamb face on the swing side, so the leaf clears the jamb timber.
   - Parent anything mounted on the door to the pivot (handle, straps, wreath, ribbon).
   - Keep frame and wall decoration elsewhere, so it stays put.
2. Create `new HingedDoor(pivot, config)`. Each frame, call `setOpen(openFraction(t, timing))` from the same clock that drives
   the camera.
3. Use `planEntry()` to place the walk's start on that clock.
4. Check the clearance between the camera path and the moving leaf over the whole sequence, using `leafInPlan()` and
   `distanceToSegment()`. Count the depth of anything mounted on the door.

## Limitations

- **Rigid leaf only:** a single leaf turning about a vertical axis. No double doors, sliding doors, latch or handle animation,
  sound, or physics.
- **No collisions:** nothing stops the leaf passing through furniture or wall decoration. The scene must keep its sweep clear,
  and check it, for example with a top-down development view.
- **Leaf-only clearance:** the clearance helpers model the leaf as a segment in plan. A scene adds its own allowance for mounted
  decoration (pass 4 models the wreath as a second segment).
- **Monotonic easing:** `timeToReach()` and `planEntry()` assume the easing never moves backwards. A bounce or overshoot curve
  would need a different rule.
- **Static batching:** a scene that merges static meshes must leave the pivot's children unmerged. The experiment excludes
  `doorPivot` in `merge.ts`.
- **Halos:** the shared halo collector reads fairy-light positions once, at start-up. Lights mounted on a moving leaf therefore
  get no halo; the experiment builds them in their own instancing scope so they are not collected.

## This scene's configuration (Christmas room 01, pass 4)

These values live in `src/experiments/christmas-room-01/layout.ts`. They are not part of the component.

| Setting | Value |
|---|---|
| Door | 0.9 m opening, 0.88 m leaf, 2.15 m high, plank leaf 5 cm thick, in a 0.3 m deep timber frame |
| Hinges | Left jamb (the plan's door-swing symbol), at the jamb's interior face; opens inward to 108° |
| Timing | 0.25 s delay, 2.2 s opening; the camera holds at least 1.2 s and until the door is 70 % open (the walk begins at 1.64 s) |
| Clearance | At least 0.30 m between the camera and the leaf or its wreath, checked over the whole sequence (0.301 m at the closest) |
| On the door, moving with it | Wreath (radius 0.23 m, with berries, baubles, cones and warm lights), red ribbon from the top rail to the wreath, red bow, iron straps, ring handles |
| On the frame, fixed | Pine garland with warm fairy lights on both faces, the large bow, the gold bells |
