# Experiment 01, pass 4: door opening, entry and journey (camera movement step 3)

**Status: owner-directed revision, delivered for owner review. Not approved, not merged, not deployed, and not part of any
template.** The hinged-door component is a development component and is **not approved**. The prompt is preserved verbatim,
with the reference identifiers, in [PROMPT.md](PROMPT.md).

Earlier results remain recoverable at tags:
- `christmas-room-01-first-result` (`1992fab`)
- `christmas-room-01-pass2` (`c90ecb5`)
- `christmas-room-01-pass3` (`c5ef67d`, the checkpoint made before this pass)

## Evidence

| What | Where |
|---|---|
| Recording of the complete sequence (16.1 s: 1 s closed-door hold before the tap, the 13.64 s sequence, 1.5 s end hold; 720 × 1560 VP9 WebM, 30.2 MB) | `~/projects/Big-Project-2026-experiments/recordings/christmas-room-01-pass4-sequence.webm`, SHA-256 `3e04120166f00f65396b61dbdabf4bc6cc38777185788370087dc041dc158d29`, with `…sequence.json` alongside. Kept out of Git (large recording). Regenerate with `OUT=../recordings/christmas-room-01-pass4-sequence.webm node e2e/christmas-room-01-record.mjs`. |
| Frames from that recording, every 0.5 s | [sequence-frames-every-0.5s.png](sequence-frames-every-0.5s.png) |
| Matched stills on the sequence clock (seconds after the tap) | `captures/01-start.png` (closed door), `02-door-opening`, `02b-door-open-walk-begins`, `03-approach`, `03b-threshold`, `04-inside-turning-left`, `04b-window-and-tree`, `04c-turning-to-fireplace`, `04d-fireplace-armchair-shelving`, `04e-settling`, `04f-arriving`, `05-end`; the times are in `results.json` (`stillTimes`) |
| The door at 0, 0.5 and 1 open, from inside and from above | `captures/door-inside-0/05/1.png`, `captures/door-above-0/05/1.png` |
| Room review views (development only) | `captures/review-*.png`: every wall, the ceiling, the floor, the porch from outside, and the two door views |
| Validation and measurements | [captures/results.json](captures/results.json) |
| Pass 3 against pass 4, matched start and end | [compare-pass3-pass4.png](compare-pass3-pass4.png) |

## The sequence

One clock, in seconds from the tap, drives the door, the camera, the view and the footsteps. Seek, reset, replay, a hidden tab and
the recorder therefore always agree.

| Time after the tap | What happens |
|---|---|
| Before the tap | Establishing view: the closed, decorated door seen from under the porch roof, 1.85 m out. It holds until the one tap. |
| 0.25–2.45 s | The door opens inward on the left-jamb hinges (ease in and out, to 108°). The camera stays still. |
| 1.64 s | The walk begins. The camera has held at least 1.2 s (the minimum) and the door is 70 % open, which gives the walk its clearance. |
| 1.64–4.0 s | The walk eases in from rest (2.4 s ramp). |
| to about 6.5 s | Approach and threshold, looking straight through the doorway (within 1° of straight ahead until 0.4 m inside). |
| about 6.5–8.6 s | Inside, the view drifts left towards the curtained window and the tree while walking (to about −21°). |
| about 8.6–10.9 s | The view turns gently right towards the fireplace, armchair and shelving (at most +23°; pass 3 swung to +50°). |
| 10.4–13.64 s | The walk decelerates (3.2 s ramp) and the view settles square on the fireplace. Both finish together at 13.64 s. |

**Route:** 5.59 m along the traced red route, round the left of the coffee table, at a top speed of 0.61 m/s. There is no
intermediate stop, no extra tap and no free navigation.

**View:** look targets keyed by the fraction of the path walked, interpolated with a monotone cubic, so turns blend without
overshoot. The camera looks at the target from wherever it is, with a world-up vector, so it never rolls.
- Fastest turn: 29°/s.
- Field of view: 54° across, narrower than pass 3's 57°, so there is less wide-angle stretch.

**Footsteps:**
- A 9 mm vertical motion, one cycle per 0.72 m step of distance walked.
- Scaled by walking speed, so it fades in and out with the walk and is exactly zero at rest. The look direction is unaffected.
- Configurable, including zero (development panel: off, default, 2×).
- Forced to zero for reduced-motion users. They keep the pass-3 alternative: a short dip to dark and a cut to the arrival view,
  door open.

**Final framing:** the stop is on the chimney's centre line, 3.0 m from the chimney breast, facing it directly. Part of the tree
(with its presents) shows on the left and part of the shelving on the right.

## The door

- **Hinges:** at the left jamb, as the plan's door-swing symbol shows. The axis sits at the jamb's interior face, so the leaf
  clears the jamb timber, and the door opens inward.
- **Moving with the door:** the wreath (berries, gold baubles, cones and warm lights), the red ribbon from the top rail, the bow,
  the iron straps and the ring handles.
- **Fixed to the frame:** the pine garland with warm fairy lights on both faces, the big bow and the gold bells.
- **Clearance:** at least 0.30 m between the camera and the leaf or its wreath at every moment, measured over the whole
  sequence. The closest point is 0.301 m, passing the wreath just inside the threshold.
- **Reusable part:** the hinge motion and entry sequencing are a separate development component, documented in
  [docs/components/hinged-door](../../../components/hinged-door/README.md), with a demo route (`hinged-door.html`). This door's
  dimensions, hinge side, angle, timing and decoration live in `layout.ts`.

## Configuration (`src/experiments/christmas-room-01/layout.ts`)

| Setting | Name | Value |
|---|---|---|
| Route | `ROUTE_XZ` | 11 points traced from the plan |
| Viewing targets | `VIEW_KEYS` | through the doorway → window and tree → fireplace, armchair and shelving → fireplace |
| Standing height | `EYE` | 1.58 m (pass 3: 1.52 m) |
| Door timing | `DOOR_TIMING` | 0.25 s delay, 2.2 s opening |
| Entry rule | `ENTRY` | minimum hold 1.2 s, door 70 % open |
| Walking duration | `JOURNEY` | 12 s; 2.4 s acceleration, 3.2 s deceleration |
| Footstep amount | `FOOTSTEP` | 9 mm (0 allowed), 0.72 m step |
| Final framing | `VIEW`, last route point and target | 54° across; stop 3.0 m from the breast; target 1.3 m high on the breast |
| Door | `DOOR`, `DOOR_HINGE`, `DOOR_HINGE_CONFIG`, `DOOR_WREATH` | as above |

## Development controls (never shown to guests)

- **Sections:** each plays one stretch of the sequence and holds:
  1. door opens (camera held);
  2. approach and threshold;
  3. look to the window and tree;
  4. turn to the fireplace;
  5. settle at the fireplace.

  The guest sequence itself has no pauses.
- **Door:**
  - replay the door alone, with the camera held;
  - fix the door at 0, 0.5 or 1;
  - return it to following the sequence.
- **Motion:** speed at 1×, 0.5× or 0.25×; footsteps off, default or 2×; poses at fractions of the sequence.
- **Views:**
  - the room review views (every wall, the ceiling, the floor, the porch from outside);
  - the door from inside and from above;
  - orbit inspection;
  - live cost figures and the two clearances.

## Changes to the environment, and why

- **Door:** closed at the start, with its own wreath, red ribbon and bow and warm lights. The frame garland and fairy lights stay
  on the frame. A soft warm light on the door's outer face lifts the establishing view.
- **Inside frame garland:** its hinge-side run moved 0.18 m further out, so the opening leaf passes clear of it.
- **Coffee table and rug:** moved 0.35 m nearer the entrance; the lantern hangs over the table as before. This is a final-framing
  change. It lets the stop stand 3.0 m back from the breast, which keeps part of the tree and the shelving in the portrait
  without widening the field of view.
- **Porch:** deepened by 0.3 m, so the start stands under the porch roof 1.85 m from the door.
- **Route:** retraced around the moved table, and straight on for 0.65 m inside the door, so the turn left does not begin until
  the camera is clear of the open leaf.

## What was inspected, and how

- **Browser:** headless Chromium 156 with SwiftShader (software WebGL), at 384 × 832 CSS px, DPR 2.8125, art width 360.
- **The motion.** I cannot play video, so I inspected the recording through its frames:
  - all 33 frames at 0.5 s steps (the contact sheet);
  - three consecutive 1/30 s frames at two walking moments (t = 6.0 s, crossing into the room; t = 10.0 s, turning towards the
    fireplace). These moved coherently at contact-sheet scale. That scale cannot show a one-pixel vertical crawl from the
    footstep motion, and moments other than these two are not checked for shimmer.
  - the measured curves (the heading, turn-rate, speed and footstep tests in `tests/christmas-room-01.test.ts`).

  Smoothness judgements rest on those frames and figures, not on watching playback.
- **Stills inspected:** all twelve sequence stills, the six door-state views and the review views.
  - The closed-door composition frames the whole door, its frame garland, bow and bells, with wall either side.
  - The door opens inward on the left jamb, with the wreath and ribbon turning with the leaf.
  - The threshold crossing looks straight through the doorway.
  - The left look shows the curtained window and the tree.
  - The turn right shows the fireplace, the shelving and the armchair, not the bare right wall.
  - The end view keeps part of the tree and the shelving.
- **Fixed during the pass:**
  - The first start view was too tight (the frame garland touched the edges and the bells were cut off), so the start moved
    back 0.3 m.
  - The first door clearance check failed: the route bent towards the open leaf's wreath. The leaf now opens to 108° and the
    route runs 0.1 m further straight inside the door.
  - The route passed 0.37 m from the display table; it now keeps 0.47 m.
  - The first top-down door view sat inside the leaf's sweep height.
  - The door's parts were one draw call each, plus their shadows; they are now merged within the door, and only the leaf casts
    a shadow.
  - A separate door light cost about 10 % frame time; it was replaced by moving the existing front fill.

## Validation

All checks in [captures/results.json](captures/results.json) passed, with no runtime errors:
- **Start:** the door is closed and the sequence clock at zero; the entry control is visible.
- **One tap starts the whole sequence:** the door opens, then the walk, with no further input. A repeated tap is ignored, and the
  control is hidden while the sequence runs.
- **Camera held during the door:** the position is identical at five times between 0 and 1.62 s while the door's opening rises
  from 0 to 0.69. The walk begins at 1.64 s, at 70 % open.
- **Pause and resume (hidden tab):** the loop stops, the clock, door and journey freeze, and all resume.
- **Completion:** the sequence completes with the door fully open.
- **Reset and replay:** a development reset during a replay (door part-open) restores the closed door, the exact initial camera
  position, orientation and field of view, and the sequence clock; a fresh tap replays.
- **Resize:** 412 × 915 adapts.
- **Reduced motion:** a dip to dark and a cut to the arrival view, door open, footsteps zero. A reset closes the door again.
- **Unit tests:** typecheck, the review build and 94 unit tests pass, including the new hinged-door tests and the rewritten
  sequence tests:
  - hold and entry;
  - door clearance over time (0.301 m against 0.30 m);
  - straight view through the threshold;
  - turn rate under 35°/s;
  - rightward look under 30°;
  - the view still settling during the last second;
  - footsteps bounded by speed and zero at rest or when off;
  - furniture clearance 0.47 m.

## Performance (software renderer only; physical phone testing deferred)

The software renderer was noisier today than in pass 3: pass 3's own start view measured 383–417 ms now, against 300 ms on
17 November. So pass 3 (served from tag `christmas-room-01-pass3` on a separate port) and pass 4 were measured back to back in
one browser, alternating, two rounds each, 7 s per sample at 384 × 832, DPR 2.8125
([captures/perf-matched-pass3-pass4.json](captures/perf-matched-pass3-pass4.json)).

| View | Pass 3 p50 (two rounds) | Pass 4 p50 (two rounds) | Draw calls, pass 3 → 4 | Triangles, pass 3 → 4 |
|---|---|---|---|---|
| Start (pass 4: the closed door) | 417 / 383 ms | 400 / 433 ms | 248 → 273 | 327 k → 339 k |
| End (pass 4: 0.8 m further back) | 383 / 383 ms | 433 / 400 ms | 177 → 190 | 313 k → 316 k |
| Identical pose ("fireplace wall" review view) | 250 / 250 ms | 267 / 267 ms | 235 → 231 | 325 k → 325 k |

- In the identical pose pass 4 is one frame-interval step slower (about 7 %). The start and end views changed, so they show the
  new compositions' cost, not a like-for-like change.
- The p95 figures rest on one or two of the 12–27 frames per sample and swing widely (366–1350 ms); they are not used to compare.
- Texture memory is estimated at 0.65 MB, unchanged.
- Static batching merges 1,046 of 1,142 meshes; the door's parts are merged within the door.
- These are desktop software-renderer timings, comparative only. They say nothing about phone performance; physical phone
  testing remains deferred.

## Remaining limitations

- **Narrow door clearance.** The camera passes the open door's wreath with 0.301 m against the 0.30 m allowance. It is met, but
  only just. Opening the door further would bring the leaf's tip close to the display table, and moving the route right would
  tighten the coffee table.
- **Sideways final approach.** The last stretch of the walk drifts right, towards the centre line, while the view settles
  forward on the fireplace. This is the cost of standing well back from the fireplace within the space past the table.
- **Footstep crawl unverified.** At art width 360, the 9 mm footstep motion moves near objects by one or two art pixels. Whether
  this reads as a subtle step or as pixel crawl needs the owner's review of the recording or the live route; the panel can turn it
  off or double it.
- **No halos on door-mounted lights.** The wreath's warm lights have no halo; the shared halo collector reads light positions
  once, so moving lights are left out. The frame garland's lights keep their halos.
- **Tight end composition.** The fireplace still fills the middle of the end view; the tree and shelving show as edges.
- **Pre-existing limitations remain:** the plain upper right wall, simple porch and windows, blocky figures, DPR-dependent desktop
  pixel scale, and real-time software playback slower than the true pace (the recording renders exact times).
- **Door component scope:** a single rigid leaf on a vertical axis; no latch, handle, sound or collision. See
  [its limitations](../../../components/hinged-door/README.md#limitations).

## How to open it for review

From `~/projects/Big-Project-2026-experiments/christmas-room-pixel-01`:

```bash
npx vite --host 127.0.0.1 --port 5181 --strictPort
```

- Guest view: <http://127.0.0.1:5181/christmas-room-01.html?panel=0>. Tap "Enter room" once for the whole sequence.
- Development panel (sections, door controls, footsteps, review views, live costs): <http://127.0.0.1:5181/christmas-room-01.html>
- Door component demo (development only): <http://127.0.0.1:5181/hinged-door.html>
- For the evidence's pixel scale, use DevTools device emulation at 384 × 832, DPR 2.8125, with `?frame=fill`.
