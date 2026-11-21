# Christmas main action (step 4), review demo

> **Current: the owner's revised main scenario (22 November 2026)** is implemented for review. See [stage4-revised/REVIEW.md](stage4-revised/REVIEW.md) and the verbatim specification [stage4-revised/PROMPT.md](stage4-revised/PROMPT.md). It supersedes the sequence, holding hand, lap and ending described below, which are kept as the record of the earlier pass.

**Status: for owner review. Not approved, not merged, not deployed.** The guest view, the one-image experiment and the production Christmas work are untouched. The exact brief is in [PART2-PROMPT.md](PART2-PROMPT.md).

- **Branch:** `experiment/christmas-main-action`, started from Part 1 (`experiment/christmas-room-8ref` @ 9c72ff9).
- **Checkpoint tag:** `christmas-main-action-base`.
- **Hands:** only the hand component and its tests were taken from `feature/hand-forearm-component` @ 7ec7b9e (commit 9e1602f). Nothing else from that branch was merged.

## Run it

```bash
npm install
npm run dev -- --port 5185
```

| What | URL |
| --- | --- |
| Guest-like view | `http://127.0.0.1:5185/christmas-action.html` |
| Development controls | `?dev=1`: stage jump, scrub, pause, jump to the invitation, replay |
| Reduced motion | `?motion=reduce`, or the operating-system setting |

`npm run build:review` includes the route. Reload the page to restart. There is no restart button in the guest-like view, by design.

## The sequence

1. **Opening.** The starting composition is shown with a light dimming (30% black, so the room stays bright) and a Begin button. Begin fades both away in 0.9 s and enables Part 1's exploration. There is no screen frame (see [Frame removed](#frame-removed)).
2. **Exploration.** The faint circle at point 2 guides the guest to the fireplace. No new route was added.
3. **Trigger.** Entering point 2 fires Part 1's one-shot `ActionTrigger`. Held input is cleared, the controls are hidden and the marker fades. The camera then blends from wherever it was to point 2, faces the fireplace and lowers to a seated eye height of 0.9 m.
4. **Warming hands.** The hands are relaxed and slightly curved, the left hand a little different from the right. They hold with restrained breathing in the fingers.
5. **Noticing the gift.** The head turns about 68° left to the glowing gift on the floor. The body frame stays still (measured 0°), so the arms do not swing with the head.
6. **Retrieval.** The guest withdraws, turns the torso, leans and reaches. The grip forms before the box moves. The box is pulled in, lifted slightly and set down low in front, where the left hand keeps steadying it.
7. **Ribbon.** The right hand pinches and pulls the tail. The bow loosens, the loops collapse, the band slides over the back edge, and the ribbon hangs from the hand, then settles on the floor.
8. **Lid.** The right hand lifts the separate lid and puts it down on the floor to the right. The envelope is visible inside the box.
9. **Envelope reveal.** The envelope trembles for 1.1 s and rocks the box (the left hand follows; the right hand flinches slightly). It flies out with two flips and a turn and comes to rest in front of the view. The flap opens, and the letter slips out, drops a little, rises, turns and unfolds along its two folds, then flies at the screen, where the invitation panel fades in over it.
10. **Invitation.** An HTML panel takes about 90% of the screen inside the safe areas.
    - Its text is real and selectable, with a more-below arrow while content remains.
    - The × button stays visible, its accessible name is "Close invitation", focus starts there and is trapped in the dialog, and Escape closes.
    - It never closes on its own and can be closed without scrolling to the bottom.
    - The content is the existing labelled sample (`SAMPLE_CONTENT`). No names, dates, venues or RSVP destinations were invented.
11. **Ending.**
    - The panel fades out over 0.45 s.
    - The left hand leaves the box, which is already resting on the floor. Both hands lower to rest.
    - The torso and head turn back to the fireplace, and the guest stays seated.
    - The same light dimming then returns over 1.2 s, with no frame. That is the ending: there is no restart and no replay.

## Frame removed

By owner direction on 19 November 2026, the full-screen decorative garland frame was removed from the opening and the seated ending. It was not replaced: no other frame, corner decoration, generated image, title or control redesign. The removal took out:
- the frame element and its CSS;
- the derived image `public/christmas-action/border.png`;
- the script that made it.

Begin, the light dimming and every room, porch and doorway decoration are unchanged, as are the props and the invitation styling. The checks now assert that no element in the page draws a border image, and that after Begin nothing is left over the canvas to block input.

## Reusable versus Christmas

**Reusable (no Christmas assumptions):**
- The hand component (`src/components/hands`), unchanged:
  - neutral `STYLE_DEFAULT` sleeve;
  - `solveGrip` / `attachedTarget` for the box grip.
- Part 1's `ActionTrigger`.
- `SoftRibbon` in `ribbon.ts`. It is a constant-length strip: authored keyframe paths are blended and resampled by arc length, the strip is carried along by parallel transport, and anchored keys keep their tucked end fixed. It is not a cloth simulation.
- `InvitationPanel`, which reads any `InvitationContent`.
- The time-sampled controller pattern in `action.ts`. Every object is a function of the action clock, which is what keeps scrubbing, pausing, resizing and replay in sync.

**Christmas configuration:**
- `CHRISTMAS_ACTION` holds:
  - seat and eye height;
  - gift yaw and distance;
  - grip height and finger tilt;
  - work position;
  - lean;
  - every stage duration;
  - the close timings.
- `CHRISTMAS_SCENE` holds the dimming, the fades and the hand style.
- `bowKeys` holds the ribbon paths.
- The props:
  - `gift.ts`: cranberry box with gold four-point stars, separate lid, wall thickness and interior;
  - `envelope.ts`: cream envelope with gold edging, hinged flap with liner, red wax seal with gold snowflake and holly, and a tri-fold letter.

## Evidence

**Automated** (`node e2e/christmas-action-checks.mjs`; [results.json](results.json), one clean full run on the final code):
- Environment: 384×832, Chromium 156 headless, SwiftShader.
- All 28 checks pass. They cover:
  - the opening, Begin and exploration, including that no frame is drawn and nothing is left over the canvas after Begin;
  - a single activation, and a refused second start;
  - smooth takeover from the walk and from four entry directions, staying clear of the hearth;
  - reach;
  - head/body separation;
  - hands kept out of the fire;
  - ribbon length (within 0.9%; the variation is polyline sampling);
  - lid and envelope continuity;
  - the flight staying on screen;
  - the letter-to-panel blend;
  - every invitation behaviour, by mouse wheel, drag, keyboard and emulated touch;
  - the gentle close and the ending holding for 10 s;
  - replay and a second activation;
  - hidden-tab pause and resume;
  - resize;
  - reduced motion;
  - no page errors.
- **Replay** is compared with the state evaluated at page load, not with authored keyframes. The comparison covers 98 groups of values:
  - the transform of every node under the gift, lid, envelope, letter and hands;
  - the resampled ribbon points and the camera;
  - the overlays, trigger, marker, walker and phase.

  The largest difference is 2×10⁻¹⁶, against a limit of 10⁻⁶. This check found a real fault, now fixed: the hidden hands kept the previous run's pose, and the takeover start was not reset.
- **Touch** is emulated: raw touch events through the Chrome DevTools Protocol in a mobile, touch-enabled context. A swipe scrolls the invitation to its end (248 px) without moving the camera, and a tap on × closes it. This is not a physical-phone test.

**Unit tests:** `tests/christmas-action.test.ts`, 10 tests:
- ribbon resampling and constant length;
- the anchored end stays tucked (this test caught a real bug);
- floor contact;
- stage order;
- camera continuity over the whole action from an awkward entry;
- head/body separation;
- pinch gap under 1 cm;
- the settled ribbon is clear of the placed lid;
- the close.

Full suite: 132 tests pass. Typecheck and `build:review` pass. `index.html`, `christmas-room-08.html` and `merry-christmas.html` still load with no page errors.

**Visual review method:**
- Deterministic contact stills at 384×832, captured with `e2e/christmas-action-shots.mjs`.
- One full recording made by stepping the real page at 1/30 s, with `e2e/christmas-action-record.mjs`.
- The recording is kept outside Git, in the `recordings/` folder beside the worktrees (`Big-Project-2026-experiments/recordings/christmas-main-action.webm`), with its `.json`. It was re-recorded on the final code (frame removed, letter-to-panel blend, gentle close). It is 52.7 s long, 720×1560 at 30 fps, VP9, 58 MB, SHA-256 `0a44939fcdcebd9c5289e92c78e905798f0b0460b616eab9193b02b1b971f946`, took 14.1 min to render, and logged no page errors. Its contents:
  - opening, 0–2.2 s;
  - exploration, 2.2–8.9 s;
  - the action, 8.9–40.1 s;
  - the invitation, scrolled slowly and closed with ×, 40.1–45.9 s;
  - closing, 45.9–49.5 s;
  - the ending, 49.5–52.7 s.
- Key stills are in [stills/](stills/) and [the checks' screenshots](.), with a frame sheet of the recording in [recording-frames-every-2s.png](recording-frames-every-2s.png).

**Timing:**
- Chromium 156 headless, SwiftShader software WebGL, 384×832 CSS px at DPR 1.
- During the reach: p50 17 ms, p90 436 ms per step-and-render.
- 258 draw calls, about 533k triangles, of which the hands are 73k.
- These are software-renderer numbers, not phone performance. Testing on the physical S24 Ultra is still pending.

## Limitations (owner judgement needed)

- **Box support.** The box is steadied on the floor directly in front of the seated guest rather than on the lap. The floor is the support pose.
- **Wrist clamping.** During the ribbon pull the right wrist reaches its limit (about 43° clamped away) for part of the stage, so the hand orientation is approximate. While pinched, the ribbon's end is pinned to the solved fingertips (measured gap 0 cm), so it never separates from the hand. The box grip itself has no clamping and all five digits are in contact.
- **Brief point not met: upper arm in frame during the head turn.** The fireside warming frame keeps the upper arms out of view; measured during warming, neither elbow is in frame. During the head turn to the gift, however, the left elbow and upper arm enter the lower-centre of the view: looking down-left at a gift on the floor while the left hand is still held to the fire puts that arm on the line of sight. Lowering the hands as the head turns reduces this but does not remove it. Removing it would need either a different gift placement, or letting the hands withdraw before the look. Both are owner choices.
- **Ribbon.** The ribbon is authored keyframe deformation plus the fingertip pin. It does not collide: its paths were authored to clear the box, and a unit test checks that the settled ribbon is clear of the placed lid. Other contacts were judged from key stills only.
- **Pinch.** The pinch pose is approximate, and the fingers do not wrap the ribbon end.
- **Ribbon pull framing.** During the pull (still 04) the right hand is outside the portrait frame: you see the ribbon leaving the right edge, not the pinching hand.
- **Reference fidelity.** The props were recreated in code from the reference rather than cut from it, so the star pattern, filigree and seal are pixel-art approximations.
- **Physical phone.** Not tested on a physical phone.
