# Step 4, owner's revised main scenario: review record

**Status: for owner review. Not approved, not merged, not deployed.** Production, the guest view and other experiments are untouched. The exact specification is in [PROMPT.md](PROMPT.md); it supersedes the earlier legs/lap, letter-holding hand, ribbon and ending instructions.

- **Branch:** `experiment/christmas-main-action`. Checkpoint before this work: tag `checkpoint/step4-before-revised-scenario` (a816a91, pushed).
- **Run:** `npm run dev -- --port 5185`, then open `http://127.0.0.1:5185/christmas-action.html`.
  - Restart: reload the page. With `?dev=1` there are stage jumps, a scrub bar, pause and Replay.
  - Reduced motion: add `?motion=reduce`.
- **Review build:** `npm run build:review` includes the route.

## The sequence as built

1. **Arrive and sit.** Entering point 2 fires the one-shot trigger.
   - Exploration input is released and the marker fades out.
   - The camera blends to the seat, faces the fireplace and lowers to a seated eye height of 0.9 m.
   - All leg, thigh, knee, shin and shoe geometry was deleted. The only seat geometry is a low bench, turned to the working view, that never rises above its cushion (checked). It sits behind and below every view, including the lean.
2. **Warm hands.** The forearms rise from the bottom edge and extend about 0.37 m forward towards the fire, clear of the guard (checked).
   - The elbows are kept down and back, so no upper arm is in view.
   - The fingers are relaxed and curved, and the left hand differs slightly from the right.
3. **Look left and retrieve.** The head turns about 49° left to the gift.
   - The gift waits 0.74 m away near the tree (before: 0.6 m). The torso and hands stay facing the fire (body yaw span 0°).
   - The hands then withdraw below the view, and the torso turns and leans 0.38 m forward and 0.27 m down.
   - Both hands grip before the box moves. The box is drawn 0.12 m along the floor towards the body, then lifted.
   - Returning from the lean, the view settles at 40° left, between the tree and the fireplace.
   - The box is held up in front of the body, 0.45 m ahead and 0.45 m below the eye. The left hand supports it from below and the right hand holds its side.
4. **Ribbon.** The right hand pinches the tail and pulls the bow undone in one continuous 1.5 s action, then lets go.
   - As the loops collapse, the ribbon length they release droops down the box front, so the ribbon keeps a constant length (0.69% maximum deviation).
   - The band slips off over the back edge. Released, the ribbon falls with a gravity timing (displacement ∝ t², about 0.36 s to the floor) and lies on the floor in front of the bench.
   - The camera does not follow it, and there is no pause.
   - The ribbon now shades as matte, partly self-lit satin with only a lengthwise sheen. The old cylindrical highlight read as a pipe, and a diagonal sheen read as a twisted cord. The band is 24 mm wide, and the bow loops lean back so they show their face to the raised view.
5. **Lid.** The right hand grips the lid's edge, lifts it and puts it down on the bench beside the right hip, out of view, turning it towards the forearm on the way.
   - The envelope is visible in the open box.
   - The box is restyled: brighter cranberry with a faint fleck instead of the damask lattice, a slimmer lid (42 → 32 mm) and one fine gold line on the skirt instead of the banding.
6. **Shaking.** The shaking builds over 2.8 s.
   - The frequency rises from 1.6 to 7.5 Hz with an integrated phase, so there is no jitter.
   - The amplitude grows with t². Measured tilt: 0.56° in the first third, 5.3° in the last.
   - Both hands are attached to the box frame. The support wrist slips 0 mm relative to the box.
   - The camera does not move (change 0).
7. **Envelope.** It jumps out at the peak, loops up and round with a flip, and pauses 0.42 m ahead, rolled 31° (diagonal).
   - The flap opens and the letter slips out of the envelope's top.
   - As the envelope becomes the focus, the right hand lets go and the left hand lowers the box out of view onto the bench beside the left hip.
   - The empty envelope then drifts down into the box.
8. **Letter.** It unfolds in front of the view and flies up out of the top.
   - While flying it carries the invitation's text, painted from the reader's own HTML layout, so it is not a blank strip.
   - Above the view it is handed to the reading sheet: live HTML text over the same plain paper.
   - The sheet sweeps down past the view and slides up into the reading position. Paper and text stay together throughout (checked, centres within 3 px).
9. **Reading.** No hand or thumb: both hands are out of view from the arrival on (checked).
   - The whole letter moves with scrolling: paper, border, ornaments and text.
   - Input is by wheel, touch or keyboard, with no automatic scrolling.
   - The × stays at the upper right, Escape closes, focus is trapped inside the dialog, and the camera does not move.
   - **The four defects are fixed and checked:**
     - Replay resets the scroll, its target and the offset.
     - A swipe held still for over 80 ms carries no momentum.
     - A tap on empty space returns focus to the text, so End still works.
     - A `ResizeObserver` and `fonts.ready` re-measure and re-ink the paper when the sheet's own layout changes.
10. **Close.** The paper and text leave together, diagonally up-left with a slight roll, over 1 s.
    - The text stays at full opacity while any paper is on screen (0 blank frames).
11. **Ending.** The eye lowers 7 cm once and the guest turns to the fireplace.
    - Hands and props stay out of view (checked).
    - Then, endlessly: a 7 s hold on the fire, a 4 s slow turn to the tree, a 6 s hold, a 4 s turn back. There are no reversals or further lowering, and the peak turn rate is 29.5°/s.
    - Reduced motion gives a stable fireside view.
    - The existing 30% ending dimming is unchanged; it is not a new overlay.

## Checkpoints (384 × 832, deterministic stills)

[checkpoints/](checkpoints/). Contact sheets: [sheet-ABC.png](checkpoints/sheet-ABC.png), [sheet-D.png](checkpoints/sheet-D.png).

- **A.** `A-warming`, `A2-notice`
- **B.** `B-lifted`
- **C.** `C1-ribbon-pinch`, `C2-ribbon-pull`, `C3-lid-lift`, `C4-envelope-revealed`
- **D.** `D1-reading`, `D2-exit`, `D3-settled-fire`, `D4-turning`, `D5-tree`

The scrolled reading view is [06-invitation-scrolled.png](../06-invitation-scrolled.png).

## Validation

- **Browser checks:** `node e2e/christmas-action-checks.mjs`, 46/46 pass on the final code (a full run, then sections 3–5 rerun after the last ribbon, framing and reduced-motion changes; [results.json](../results.json); Chromium headless, SwiftShader, 384×832). They cover:
  - the one-shot trigger and a clean exploration handoff;
  - the marker gone at activation;
  - no upper arms in view after the hands rise;
  - bottom-entry warming forearms;
  - reach ≤ 1;
  - no leg geometry;
  - ribbon release and fall;
  - the lid put away and the envelope revealed;
  - increasing shake with a still camera;
  - envelope and letter continuity;
  - live text on the plain paper through the arrival;
  - no hand during reading;
  - whole-letter scrolling both ways (wheel, keyboard, touch);
  - all four defects;
  - the diagonal-left exit with its text;
  - the deeper settle and the alternating ending;
  - replay to the page-load state, including the reading position (largest difference 2×10⁻¹⁶);
  - hidden-tab pause and resume;
  - resize during the action, and portrait-to-landscape while reading;
  - reduced motion, including no blank sheet while closing;
  - no page errors.
- **Superseded checks** were replaced, not loosened:

  | Old check | Replaced by |
  | --- | --- |
  | letter-holding hand and thumb | no hand in view from the arrival |
  | holding hand drawn by the moving paper | the letter scrolls back up too |
  | HTML text fades in over the letter | live text rides the plain paper through the arrival |
  | gentle fade on close | diagonal-left exit with its text |
  | letter put back in the box; box on the lap | deeper settle, fireplace view, hands and props out of view, then the alternation check |
  | lid on the footstool | lid on the bench |
  | envelope in the box until the tremble | envelope in the box until the shake's peak |

- **Unit tests:** 23 in `tests/christmas-action.test.ts`, 145 in the full suite. Typecheck and `build:review` pass.
- **Timing (software renderer, not a phone):** 17 ms p50 and 207 ms p90 per step-and-render during the reach; 273 draw calls; about 534k triangles. Physical-phone testing is still pending.
- **Recording:** see below.

**Final recording.** One full run on the final code, made by stepping the real page at 1/30 s with `e2e/christmas-action-record.mjs`.
- **Where:** kept outside Git at `Big-Project-2026-experiments/recordings/christmas-main-action-stage4-revised.webm`, with its `.json`.
- **Format:** 73.8 s, 720×1560 at 30 fps, VP9, 72 MB, SHA-256 `4249b213290e09f05cd1777bcc861ddcda2ee00707de21ec2b629401144fd5d5`.
- **Run:** rendered in 14.7 min; no page errors.
- **Contents:**
  - opening, 0–2.2 s;
  - exploration, 2.2–8.9 s;
  - the action, 8.9–40.2 s;
  - reading, with the wheel in both directions, 40.2–48.4 s;
  - closing, with the diagonal exit and settle, 48.4–51.8 s;
  - the ending, 51.8–73.8 s: fire hold, turn to the tree, tree hold, turn back.
- **Frame sheet** (one frame every 2 s): [recording-frames-every-2s.png](recording-frames-every-2s.png).

## Limitations

- **Wrist clamping (measured by the frame probe at 1/15 s).**
  - No clamp while warming, reaching, gripping, lifting, pulling the ribbon, gripping and lifting the lid, or shaking.
  - The right wrist clamps up to 20° while it carries the lid down beside the hip (`lidAway`, partly in view), and up to 7° while it comes back to the box (`regrip`, in view).
  - The left wrist clamps up to 38° while it puts the box down on the bench (`slip`, out of view).
  - Clamped amounts are taken out of the hand's orientation, so those poses are approximate.
- **Support hand.** The left support is a palm-up hand under the box's left half. From the guest's raised view the box hides most of it: the forearm reads clearly, the fingers do not.
- **Owner judgement: the ribbon's look.** Pulled, it reads as a flat strip. From the raised view, the tied bow's loops still have a fairly rounded silhouette at this resolution.
- **Fallen ribbon.** It shows briefly at the bottom-right edge during the lid and shake stages. It is out of the ending composition (checked).
- **Ribbon geometry.** It is authored deformation with a fingertip pin, not cloth. There is no collision; its paths were authored to clear the box.
- **Painted text on the flying letter.** It is drawn by canvas from the HTML layout, so the glyphs closely match but are not identical to the live text. The swap happens off-screen.
- **Envelope back.** It is a plain cream face; only the flap side carries the gold border and seal.
- **Owner judgement: the letter's proportions.** The flying letter keeps the reading sheet's proportions (about 1 : 3 at 384 px wide), so even inked it is a long sheet. Shortening it would need shorter or paginated content, or a smaller text size.
- **Owner judgement: framing while the ribbon falls.** The head is held level through the ribbon's fall and only eases back down afterwards, so it does not follow the ribbon.
- **Open choice for the owner: ending dimming.** The 30% dimming from the earlier approved design still returns at the ending. Removing it is a one-line change if the owner prefers the room undimmed.
- **Not tested on a physical phone.**
