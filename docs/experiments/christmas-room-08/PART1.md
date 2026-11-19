# Christmas room 08, Part 1: step-2 preparation, camera planning and the point-2 action marker (19 November 2026)

Brief: [PART1-PROMPT.md](PART1-PROMPT.md). Review evidence: `part1/` (screenshots and `results.json`).
Not approved, not merged, not deployed, and not connected to any guest journey.

## Owner decision

The eight-reference Christmas demo is recorded as **successful for its intended experiment**: building a coherent, attractive, explorable environment from several views of the same space. It was an adaptation using existing furniture and decorations. Success is not production approval, deployment readiness or verified phone performance, and no individual component is approved by it.

## Standard environment workflow (adopted)

1. **Initial environment:** build the 3D environment from one main visual reference.
2. **Complete, refine and make explorable:** implement the additional consistent reference views (normally the eight-view set: four walls, ceiling, floor and both porch directions, adapted to the environment) and the floor plan, to complete the space, improve construction and appearance, establish boundaries and provide adjustable exploration controls.
3. **Directed camera journey:** made from the owner's exploration recordings, captured camera poses and instructions.
4. **Main action scenario:** the owner-defined action, object-specific hand movements, invitation reveal and ending.

Existing-template customer orders mainly change content and approved configuration; new actions remain explicit component-development work.

## Step-2 inspection

Sixteen close views were rendered at 384 x 832 (object backs, wall/ceiling/floor joins, furniture contact, doorway and porch, chimney sides, behind the tree): no exposed open backs, no floating furniture, clean joins and consistent materials. No construction change was needed; the successful assets were kept as they were. One view behind the tree showed the mantel edge-on from a camera height the walker cannot reach (not a defect).

**Reference assumption (point 2):** the annotated floor plan places point 2 directly in front of the fireplace, on its centre line, about 1.8 m from the back wall. In room 08 that is (0, -4.0), 0.9 m in front of the hearth. The plan draws the fireplace slightly right of the room's centre; room 08's chimney is centred (reference 1), so the marker follows the fireplace's centre line. Experiment 01 used the same plan point (px 530, 455).

## Exploration and camera-planning controls

Open with `?panel=1` (or press P). Everything persists locally when storage is available; if it is not, settings last for the visit and the panel says so.

| Control | Range (default) |
|---|---|
| Walking speed | 0.4-2.5 m/s (1.3) |
| Look sensitivity, horizontal and vertical | 0.3-2.5x each (1) |
| Standing eye height | 1.10-1.85 m (1.60) |
| Field of view (vertical) | 50-95 deg (84) |
| Footstep bob | 0-0.04 m (0, off for planning) |

Buttons:
- Reset to starting position.
- Restore default settings.
- Capture pose: numbered in order, each with position, yaw, pitch, unit view direction and field of view. Each pose has Go and Delete; Clear all poses.
- Export to box and download, as JSON (`christmas-room-08/camera-planning`, version 1, with settings, marker and poses).
- Import from box or file: values are clamped to the ranges, invalid poses dropped, the order kept.

Input:
- Touch joystick and drag to look, and desktop WASD or arrows (Q / E turn) with mouse drag, all work together.
- Panel controls never move the camera; movement keys are ignored while a panel control has focus.
- Blur, a hidden tab, a cancelled pointer or lost pointer capture release every held input.
- The icon-only joystick toggle stays at the top left inside the safe area.
- Collision is independent of eye height and field of view: tested at 1.85 m and 95 deg.

**Using it for step 3:**
1. Walk the room at your preferred speed and field of view.
2. Capture a pose at each view you want the journey to show, in order.
3. Export the JSON and send it with any exploration recording.

The poses are references for the directed journey, not automatic stops.

## Point-2 marker and trigger

- **Marker** (`src/experiments/christmas-room-08/marker.ts`):
  - A champagne-gold ring with a faint inner glow, eight slowly circling pixel motes and up to 14 sparse sparkles drifting up over 6 s, with a 5 s pulse. Banded alpha keeps edges crisp.
  - It is one quad and one point set, additive, without depth writes, 1.2 mm above the floor with a polygon offset. It is never a collider, and it stops updating once faded.
  - Reduced motion gives a static ring with no sparkles.
  - Development settings: position, radius, brightness and sparkle intensity.
- **Trigger** (`src/components/action-trigger/trigger.ts`): a floor circle at the marker (default centre (0, -4.0), radius 0.46 m).
  - Entering it starts the action once per run; looking at it does nothing.
  - It emits a single action-start event with `{ source, at, time, n }`.
  - A second caller (exploration or a future journey) is refused until `reset()`.
  - The boundary outline shows only from the development panel.
- **Part 1 placeholder response:** the event is recorded (shown in the panel status and dispatched as `c8:action-start`), the marker fades over 1.4 s, and exploration continues. Re-arm from the panel.

## Validation (19 November 2026)

**Automated:**
- `tests/christmas-room-08-planning.test.ts` (5 tests): data round-trip and order, clamping and refusal, bob defaulting to zero, the one-shot trigger with a refused second caller and re-arming, and point 2 reachable on foot through collision.
- `e2e/christmas-room-08-part1.mjs` at 384 x 832, DPR 2.8125, headless Chromium 156 with SwiftShader; everything true, no page errors:
  - **Settings:** speed, eye height, field of view and look sensitivity take effect.
  - **Input:** walking with dragging works, and blur stops movement; panel input never moves the camera.
  - **Collision:** walls and hearth hold at a 1.85 m eye and 95 deg field of view.
  - **Poses:** three captured, exported, cleared and re-imported in the same order.
  - **Storage:** settings persist after reload; defaults and reset work; blocked storage throws nothing.
  - **Trigger:** entry from three directions fires exactly once each run, with the marker faded and exploration still enabled. A journey call was refused; re-arming works.
  - **Browser:** hidden-tab pause and resume, and resize, work. Reduced motion gives a static marker.
  - **Other routes:** `index.html`, `christmas-room-01.html` and `merry-christmas.html` load without page errors.

**Visual review** (screenshots `part1/01..07`): the marker is visible from the approach and from the side without overpowering the hearth, and the reduced-motion marker is quiet. Judged by eye in still captures and the recording.

**Navigation recording:** `~/projects/Big-Project-2026-experiments/recordings/christmas-room-08-part1-to-marker.webm`, 8.3 s, 20,470,011 bytes, SHA-256 `818f720e33c434e5abee17a09624ea57b5017b6c94e0170d2e4fb352b1b0488f`. It runs from the porch through the door down the room onto point 2, then holds while the marker fades. The walker is stepped in exact 1/30 s increments.

**Performance:** unchanged from the demo's earlier figures (software rendering, comparative only). The marker adds one draw call and one point draw; it is not measurable at this precision. Phone testing remains deferred.

## Launch

From `~/projects/Big-Project-2026-experiments/christmas-room-8ref`, run `npx vite --host 127.0.0.1 --port 5183 --strictPort`. Then open http://127.0.0.1:5183/christmas-room-08.html, adding `?panel=1` for the planning panel.

**Step 4 (Part 2):** the placeholder response is replaced by the real main action in a separate review demo, `christmas-action.html` on `experiment/christmas-main-action`. See [the step-4 record](../christmas-action/README.md).
