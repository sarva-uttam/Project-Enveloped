# Step 6, focused refinement of Steps 4 and 5: review record

**Status: for owner review. Not approved, not merged, not deployed.** Production, the guest view and other experiments are untouched. The verbatim brief is in [PROMPT.md](PROMPT.md).

- **Branch:** `experiment/christmas-main-action`, from `28831e7` (Step 5). Checkpoint: tag `checkpoint/step6-before-refinement` (pushed).
- **Run:** `npm run dev -- --port 5186`, then open `http://127.0.0.1:5186/christmas-action.html`.
  - Restart: reload, or use Replay in the finale. `?dev=1` adds stage jumps; `?motion=reduce` forces reduced motion.
- **Still unresolved from Step 4:** the gift's brown appearance (not part of this brief).
- **Separate setup items, still open:** music, real RSVP delivery, the public share URL.

## 1–2. Medallion buttons and the row ornament (`ui/button.ts`, `ui/icons.ts`, `ui/controls.ts`, `ui/ui.css`)

**Medallions.** Smooth circular medallions from the three new sheets, deliberately smooth over the Crisp Pixel room:
- polished gold rim with an inner bevel;
- fine cranberry ring;
- evergreen face with a faint laurel wreath and soft top light;
- ivory symbol with a soft shadow.

**States.** Disabled controls use the sheets' silver medallion with an embossed symbol. Pressed, focus, toggled and hover states are kept.

**Symbols.** Redrawn to the sheets' proportions:
- an almond eye with a ringed iris (not a camera);
- an open circular arrow with its head at the upper right (not a square);
- a rounded play triangle;
- an envelope with a tick badge;
- a speaker with three waves (muted: a cross);
- share nodes.

**Ornament.** Fine gold lines with curls leave the opening/finale row on both sides, and a small diamond with twin scrolls sits beneath the centre button.
- There is no panel or second frame.
- The ornament is decorative SVG: `aria-hidden`, no pointer events. It belongs to the row, so it shows only at the opening and the finale.
- The flourish length shrinks so it always stays inside the frame's opening. At 384 px it is 33 px; at 360 px, 23 px.

**Sizes.** Medallion and ornament sizes are configurable in `CHRISTMAS_UI.sizes`: centre 78, sides 58, top 48, gap 14, ornament 52, ornament gap 5 and ornament below 64 px.

**Placement and behaviour** are as in Step 5.

Images:
- [medallions-row-opening-3x.png](medallions-row-opening-3x.png), [medallions-row-finale-3x.png](medallions-row-finale-3x.png)
- [medallions-384x832.png](medallions-384x832.png), [medallions-360x740.png](medallions-360x740.png)
- Before: [../step5/01-before-play.png](../step5/01-before-play.png), [../step5/03-finale.png](../step5/03-finale.png)

## 3. Wrists (`src/components/hands/skeleton.ts`, `mesh.ts`, `anatomy.ts`)

**Cause, measured.** The guest's warming pose asks for about 185° of forearm rotation. That rotation and the whole wrist bend were blended across one or two skin joints. Linear blending contracts the surface by cos(angle / 2) across each blend, so the wrist's cross-section fell to **50 %** of its rest area.

**Fix,** within the existing rig:
1. **One helper bone at the wrist.** Each arm now has 20 bones. The forearm rotation is spread over three blends: a third at mid-forearm, a third plus half the bend at the helper, and the rest at the hand. The hand's world transform is unchanged, so grips, contacts and every consumer of `bones.hand` are unaffected.
2. **Backs of the hands angled slightly outward in the warming pose,** palms still towards the fire. The pose asks for 149° instead of 185°.
   - Moving the elbows outward was tried and reverted: it brought the upper arms into view, which Step 4 forbids.
3. **Moderately broader transition from forearm to palm,** with the gentle taper kept. Forearm at the wrist: 32.2 × 22.5 mm (was 31.5 × 21.5). Palm heel: 34 × 20.3 mm (was 33.5 × 19.5).
   - Broadening further pushed the component's own `wristRotation` demo clip past its contact tolerance, so it was held at this size.

**Result.** The worst ring anywhere on the forearm or wrist is **0.81** of rest (warming; was 0.48–0.50). 95 % of the 540 sampled rings keep at least 90 %.
- The cuffs stay attached. The sleeve uses the same weights, with the hand's share capped.
- Images: [before-after-hands.png](before-after-hands.png) (top row before, bottom row after).

## 4. Intersections (`action.ts`, `staging.ts`)

**Method.** Penetration was measured on the real skinned hand and sleeve vertices against:
- the gift base as a solid;
- the lid as a hollow skirt, measured from its outer faces;
- the floor.

Sampling stepped through the action as playback does. No render-order tricks were used. The authored corrections are below.

| Problem (before) | Correction |
| --- | --- |
| Left support hand 32–37 mm inside the box from the lift on | Support wrist moved 30 mm out and 20 mm down, fingers levelled (0.6 mm contact under the box) |
| Side grips solved on the walls only, so thumb and fingers went through the lid's overhanging skirt | Grips solved against the lid's outer size, palm height 0.45 / 0.35 of the box |
| Right hand cut through the box going from grip to ribbon (48 mm), and from floor grip to hold (7 mm) | It steps out before its fingers open; the blend towards the pinch is delayed; clearance arcs bow moving hands around the gift (`arcs` in staging) |
| Curled fingers 22 mm into the box face while pinching the ribbon | The pinch lifts the tail 4.5 cm off the face (the ribbon follows the fingertips) |
| Lid grip 23 mm into the box wall below the lid | Grip higher on the skirt, fingers tilted up |
| Hands dipped 41 mm through the floor while reaching down (in view) | A floor guard keeps the wrists at least 14 cm above the floor on the way down, released before contact |

**Result,** stepped through the whole action:
- gift box: at most 0.8 mm (skin contact);
- visible lid contact: at most 2.4 mm (the grip on the skirt);
- floor: 0 mm.

**Remaining.** About 6 mm into the lid's skirt while the lid is put down and let go (20.5–20.7 s). Every overlapping vertex is off screen there, and the wrist is at its joint limit in that pose. The fingers on the ribbon follow an authored path; the ribbon has no collision.

## 5. Navigation switch (`journey.ts`, `main.ts`)

**Guided walk.** The switch now changes between the **guided walk** (the default after Play) and **exploring freely**.

**Route.** It reuses room 01's recorded plan and viewing intentions: through the doorway, left of the coffee table to the fireplace, looking through the door, then left to the window and tree, then right to the fireplace.
- It is re-fitted to room 08's coordinates (door at x −1.0, coffee table at x 0.09–0.81) and checked against room 08's own colliders.
- The doorway section runs 12 cm right of centre, because the open leaf left only 1.4 cm.
- It keeps at least 8.9 cm beyond the walker's radius after the porch start.

**Switching.**
- **To manual:** exploration starts at the current pose (0 jump) and held input is cleared.
- **Back to guided:** the walk rejoins the route a little ahead of the nearest point. It only moves forward, never replays the entrance, and takes a straight approach checked against furniture. It blends position and view, then resumes.
- **One controller:** the journey writes the walker's pose, or the walker takes input; never both.
- **Trigger:** both modes use the same one-shot point-2 trigger.
- **Visibility:** the switch is hidden before Play and during the action, reading and finale.

**Pause, replay, reduced motion.** Pause freezes both modes. Replay restarts the guided walk. Reduced motion turns the guided walk into a brief fade to point 2.

**Touch.** On touch screens the virtual joystick appears only in manual mode.

## 6. Envelope (`envelope.ts`, `letter.ts`)

**The pocket.** A real paper pocket: front and back panels of cream paper with a 4.2 mm inner gap, closed by folded side and bottom seams and open at the top, with a separate flap.
- **Front:** a double gold border, corner filigree and a small star.
- **Back:** the folded side and bottom flaps.
- **Interior and flap lining:** cranberry with tiny gold stars.

**The wax seal** is modelled: an irregular pool of red wax, a raised rim, an embossed gold star and a holly sprig of two leaves and three berries.

**The letter.**
- The folded letter's stack was 10.7 mm thick and poked through the old 4 mm envelope. The creases are now flatter (2.9 mm stack), so it lies wholly inside the pocket.
- It slides up through the opening until it is clear (5 mm above the top edge) before it unfolds.
- Its printed side faces the guest; the text used to read mirrored as it emerged.
- The box shake, envelope flight and hover are unchanged.

Image: [envelope-hover.png](envelope-hover.png).

## 7. Letter flight: one bottom entry

**Before:** the letter flew up off the top, the sheet swept down past the whole view, then it slid up from the bottom.

**Now:**
1. A brief magical flight with travelling ripples (up to 25 mm, paper length constant): it lifts, swirls aside, then glides down past the bottom edge.
2. Out of sight, it hands over to the waiting reading sheet, which has the same paper, proportions, ornament and text.
3. The sheet slides up into the reading position once, and only ever rises.

Whole-letter scrolling, the close control, the diagonal-left exit and the finale are unchanged.
- Images: [before-after-reveal.png](before-after-reveal.png) (top before, bottom after; same stage names).

## Validation

- **Step 6 checks:** `node e2e/christmas-action-refine-checks.mjs`. **21/21 pass** at 384×832 and 360×740; [results-refine.json](results-refine.json). They cover:
  - forearm and wrist volume;
  - box, lid and floor clearance;
  - guided default and input ignored while guided;
  - switching both ways with 0 jump;
  - Pause in both modes;
  - the one-shot trigger after mixed and guided-only walks;
  - the envelope pocket, the letter's exit through the opening and the modelled seal;
  - the single bottom entry and the ripples without stretch;
  - medallions and ornament at both sizes;
  - reduced motion and replay;
  - no page errors.
- **Step 5 checks:** `node e2e/christmas-action-ui-checks.mjs`: **35/35 pass** on the final interface code; [results-ui-step5.json](results-ui-step5.json).
- **Step 4 checks:** `node e2e/christmas-action-checks.mjs`: **45/45 pass** (a full run, then sections 3 and 5 rerun after the last warming-pose change); [regression-step4.json](regression-step4.json). The Step 4 evidence files in the parent folder are untouched.
- **Superseded checks, replaced** (not loosened):

  | Old check | Replaced by |
  | --- | --- |
  | Play enables walking input | Play starts the guided walk; input waits for the switch (and is tested in manual mode) |
  | interaction controls: Pause, Sound, Share | plus the navigation switch |
  | 19 bones per arm | 20, with the wrist helper between the twist and the hand |
  | letter arrives from above, passes below, slides in | it waits below and rises once |

- **Unit tests:** 149/149, including the new `tests/christmas-guided-walk.test.ts`. Typecheck and `npm run build:review` pass.
- **Recording:** one run on the final code, made with `node e2e/christmas-action-step6-record.mjs`. It steps the real page at 1/30 s with real taps, marked by a white ring.
  - **Where:** kept outside Git at `Big-Project-2026-experiments/recordings/christmas-step6-refinement.webm`, with its `.json`.
  - **Format:** 57.2 s, 480×1040 at 30 fps, VP9, 43 MB, SHA-256 `be4075ddf09075fb49c7e1273f60b5f2d7a30af5c96321f657663c4e376be14a`; no page errors.
  - **Contents:**
    - Play (1.4 s), then the guided walk;
    - switch to exploring freely and walk (4.6 s);
    - back to the guided walk with the rejoin (7.6 s);
    - guided arrival at point 2 (15.7 s);
    - the action with the corrected hands, the envelope and the wavy flight with its single bottom entry;
    - reading (47.2 s), close (49.8 s), finale (53.2 s).
  - **Frame sheet:** [recording-frames-every-2s.png](recording-frames-every-2s.png).

## Limitations

- **Lid set-down overlap.** About 6 mm into the lid's skirt while it is put down off screen (above).
- **Wrists at warming.** They keep 81 % of their cross-section, not 100 %. Linear blending cannot keep full volume at 149° of forearm rotation without more helper bones or a different skinning method.
- **Joint limits.** The right wrist still reaches its limit while carrying the lid down, so that pose is approximate.
- **Approach speed.** The hands' approach to the gift moves up to about 1 m/s for a moment. This is unchanged from Step 4.
- **Ribbon.** Authored, with no collision.
- **Letter size.** The flying letter grows as it comes towards the guest on its way down; this is perspective, not a scale change.
- **Ornament on narrow screens.** The flourishes are short on narrow screens (23 px at 360 wide), because the frame's opening limits them.
- **Not tested on a physical phone.** Physical-phone testing is still pending.
- **Visual acceptance belongs to the owner.**

## Step 7 follow-up (23 November 2026, owner brief: four small refinements)

- **Centre medallion:** Play and Replay are 15 % larger (78 → 90 px); Eye and RSVP are unchanged, and the flourishes still fit inside the frame.
- **Invitation text:** about 20 % larger throughout, with the hierarchy kept. Body 19.2, title 31, labels 14.4, hosts 24 and note 15.6 px. The paper is the same width, the text wraps naturally and the paper grows taller, so the bottom scroll limit rose to 333 px. Bounds re-measure through the existing `ResizeObserver` and `fonts.ready`.
- **Finale Eye:** the letter rises from below into the reading position over 0.5 s, in front of the finale view.
  - The head-turn cycle holds at its current pose, and the frame and controls fade out. Nothing of the main scenario replays, and no hands appear.
  - × or Escape lowers it below the screen over 0.55 s, then the frame and controls return and the finale cycle resumes where it was. Focus returns to Eye.
  - Taps during a transition are ignored. The first reveal keeps its diagonal-left close.
- **Close control:** the same medallion component (gold rim, cranberry ring, evergreen face, ivory ×), 48 px, at the top right. Its accessible name is kept.
- **Checked:**
  - unit tests 149/149, typecheck, review build;
  - `e2e/christmas-action-ui-checks.mjs` 35/35;
  - a scripted run of Eye → raise → read (top and bottom) → lower → finale, twice, once closed with Escape and once with the × button;
  - the opening and finale rows and the larger text in screenshots.
- **Not rerun:** the Step 4 and Step 6 suites (unaffected areas) and any new recording.
