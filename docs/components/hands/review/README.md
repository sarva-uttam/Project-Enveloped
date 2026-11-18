# Hands component: first-version review record (18 November 2026)

**Status:** first version for owner review. Not approved, not merged, not deployed, and not in any guest view.
**Branch:** `feature/hand-forearm-component`, from the committed production state `7a23214`, so it carries that branch's history. **Recoverable checkpoint:** tag `hand-forearm-01-base` at `7a23214`, pushed.

The exact brief and the reference inventory are in [PROMPT.md](PROMPT.md); usage and configuration are in [../README.md](../README.md).

## Refinement pass (19 November 2026)

One focused pass on look, framing and grip. The rig, clip system and contact mechanics are kept. Recoverable checkpoint before it: tag `hand-forearm-01-pass1` (`dd1b50c`). Matched before/after images: [before-after-first-person.jpg](before-after-first-person.jpg) (384 x 832) and [before-after-inspection.jpg](before-after-inspection.jpg) (1280 x 720).

- **Universal style:** plain, neutral slate sleeves by default with adjustable colour (`plainSleeve`); the Christmas gingham is no longer the default and lives with the template (the demo offers it only as a labelled example).
- **Framing:**
  - Shoulders moved 3 cm lower and 5 cm further back.
  - Elbows point down for raised gestures, out at the table, and lower part-way during the lift (the elbow direction is now a channel of each target).
  - Demo first-person view at 78 deg (was 84), box 2 cm further away (0.43 m).
  - Measured: elbows and upper arms never inside the 384 x 832 frame; the palm and thumb stay in frame from the pre-contact pose to the release.
- **Anatomy:**
  - Broader wrist with an intermediate palm-heel section (no pinch).
  - Gentler forearm taper; fingers about 5 % shorter and 6 % fuller with fuller pads, varied per finger.
  - Thumb base lower and more in front of the palm.
  - Wider joint blending (less pinching in bends); palm shading follows the palm's shape rather than its normals (no patches); thumb crease only at the IP joint.
- **Poses:**
  - Spread hands about 5 cm further apart with the thumbs less open (they no longer meet).
  - The left hand varies slightly from a mirror of the right (position, 4 deg turn, spread, curl).
  - Raised gestures sit lower and nearer so they fit the portrait view.
- **Grip:**
  - Fingers close along an arched path and touch with their pads; the thumb wraps round the front vertical edge towards the front face.
  - The palm sits just behind that edge.
  - The solve now checks wrist limits with the box lifted and swaying, and may move the palm back on a turned box.
  - The hold sway is slightly smaller.
- **Assertions updated for the intended grip:** during the hold, both palms and at least three fingers per hand touch (within 2 mm), and the thumb stays within 8 mm. Penetration, no-slip, grip-before-lift and release-after-support checks are unchanged. Wrist and forearm clamps stay under 2 deg while touching; up to 3 deg is allowed only while a hand hovers before contact on the turned box.

**Remaining limitations from this pass:**
- During the reach, the hands briefly leave the portrait frame as they swing round the box's corner.
- The palms-to-camera pose still touches the portrait frame's sides.
- At 16:9 the elbows are visible in some frames while the box is held.
- On the small and tall boxes the thumb stops a few millimetres short of the front face.
- The fingers remain somewhat tube-like at this resolution: the mesh was refined, not rebuilt.

## Review route and launch

From `~/projects/Big-Project-2026-experiments/hand-forearm-01`:

```bash
npx vite --host 127.0.0.1 --port 5184 --strictPort
```

Open http://127.0.0.1:5184/hands.html.

- **Controls:** the top-left Controls button opens the panel. It is open by default on wide screens.
- **Playback:** clip selection, Play/Pause, Replay, Reset, the timeline scrubber and speed (0.1-2x).
- **Reference poses:** a list jumps the model to each of the eleven compared poses, labelled with the reference timestamp. Two file pickers let you choose your own local copies of the reference videos, which then show the reference frame beside the model. They play from your disk only; nothing is uploaded, served or bundled.
- **Views:** first person, front, side, top, two close contact views, and free orbit (drag).
- **Overlays:** skeleton and contact targets. Digit markers are green when touching (2 mm or less), amber within 12 mm, grey otherwise. Cyan marks the configured palm targets.
- **Settings:** box size, placement and turn; lift; duration scale; grip targets (both sides, or left or right); finger touch offset; skin tone and sleeve.
- **Readout:** the live contact measurements.
- **Query options:** `?clip=fullSequence`, `?view=side`, `?panel=0|1`, `?chrome=0` (no button, for captures), `?crisp=0` (full-resolution comparison), `?px=360` (art width).

**Build:** the route is added to `npm run build:review` only. `npm run build`, the shipped bundle, is unchanged: `index.html` only. No video is in `public/` or the bundle.

## Method actually used

- **Motion:** keyframes written by hand from timestamped playback frames, then corrected for anatomy and solved through the rig. No tracking or motion capture: the generated footage's dots have no known 3D coordinates, and no tracker was available. Nothing here claims faithful reconstruction.
- **Rig and mesh:** built procedurally in code for this component; the Diva placeholder mesh is not used.
- **Contact:** solved on the skinned vertices, not hand-placed.

## Automated checks

All 103 project tests pass: 84 existing and 19 new, in `tests/hands-component.test.ts` and `tests/hands-contact.test.ts`. TypeScript passes, and the review build succeeds.

**Anatomy and rig:**
- 2 arms of 19 bones; 5 digits of 3 joints each.
- Every authored pose sits inside the joint limits, and out-of-range requests are clamped.
- The left arm mirrors the right exactly.
- The thumb folds over the fingers in the fist and opens near the palm plane in the spread.

**Surface:**
- One closed, connected skin per arm: no edge is used by an odd number of triangles.
- Normalised skin weights.

**Contact, on the skinned mesh, every frame of every clip at 60 Hz:**
- Box overlap no more than squeeze + 0.6 mm (1.6 mm); no table overlap; no hand-to-hand overlap.
- The sleeve cloth: no table overlap, box overlap within the same 1.6 mm. Checked for the long sleeve, and for the rolled sleeve through the whole sequence.
- Different digits of one hand overlap by less than 2 mm (capsules at 85 % of the joint radii). The 1.5 mm worst case is where the fist's thumb rests on the fingers.
- No joint changes more than 8° per frame, no wrist moves more than 15 mm per frame, and no hand turns more than 10° per frame (snap detectors).
- Forearm-twist and wrist clamps stay under 2°.

**Grip:**
- Through the hold, both palms and at least three fingers of each hand stay within 2 mm of the box, and each thumb within 8 mm (refinement pass; on the default box all four fingers touch and the thumbs are 1.4 mm off the front face).
- The hand-in-box pose varies by under 1 mm and 0.5°.
- The box doesn't move until the grip has closed; the fingers start opening only 0.5 s after the box is back on the table, and it settles without a velocity jump.

**Clip switches:** for every ordered pair of the ten clips (100 cases), switched halfway through the first, every third frame through the crossfade and 0.3 s into the second clip is checked. No box, table or hand-to-hand overlap. A wider probe at 30 %, 70 % and 100 % (300 cases) was also clean.

**Box variations (same checks at 30 Hz, no manual adjustment):**
- **Smaller box, moved left:** 0.20 x 0.15 x 0.16 m. The solver raised the right palm 31 mm to clear the table and the cuff. Smaller boxes fail; see the limitations.
- **Larger box, further away, turned 8°:** 0.26 x 0.20 x 0.21 m. The solver leaned the right hand's fingers 66° instead of 62°.
- **Taller, narrower box:** 0.20 x 0.22 x 0.17 m.

**Player:**
- Crossfades between clips switched mid-clip show no jumps.
- A request mid-hold first lowers and releases the box: it never drops and the hands never let go while it is raised.
- Reset returns the hands, box and time to rest.

**Scripted browser checks** (`e2e/hands-review.mjs`, `review/results.json`), all true:
- **Panel and clips:** the panel opens and closes; a clip chosen in the panel is played.
- **Reset and Replay:** Reset puts time at 0 and the hands and box at rest; Replay restarts.
- **Hidden tab:** the loop stops and the clock freezes, then resumes.
- **Resize:** 900 x 900 gives a 300 x 300 render at x3.
- **Contact at the hold:** every digit at -1.0 mm and both palms at -1.2 mm (contact squeeze).
- **Variations in the demo:** all three report all digits touching.
- **Reference poses in the panel:** choosing "A 1.00 s - spread" jumps to `openSpread` at 1.30 s. With a local copy of reference A chosen in the file picker, the reference frame at 1.00 s is shown beside the model. That capture shows the reference footage, so it is kept outside Git: `references/hand-forearm-01/compare/demo-reference-panel-A-1.00s.png`.
- **Errors:** none on the page.

## Visual inspection (by eye, separate from the checks)

**Anatomy and style:**
- **Readability:** five readable fingers per hand at 360 art pixels across the portrait view.
- **Pixel art:** stepped lighting with cool shade, 1-pixel outlines, 2-3 colour pixel nails and short crease marks; no photographic texture or markers.
- **Continuity:** knuckles, thumb web and wrist read as one surface, with no gaps.
- **Sleeve:** the cuff covers the wrist join.

**Poses against the reference** (the comparisons below):
- **Claw (A 0.04 s), fist (A 2.00 s), palms down with fingers inward (A 4.50 s) and palms to the camera (A 5.00 s):** close in pose.
- **Spread (A 1.00 s):** the hands are closer together than the reference, so the thumbs nearly meet in the middle. They do not intersect.
- **Box:** rest, reach, hold, lowered and release follow the reference's sequence and hand placement.
- **Grip (B 2.50 s):** differs. The reference's thumbs wrap onto the front face; the model's lie on the side faces, palms flat, fingers leaning forward and slightly spread.

**Contact from several angles:**
- Side, top, front, close right, and below-left views show palms flush on the faces and fingers resting on them.
- Nothing visibly sinks in (wide captures 04-10).

**Motion** (from the recordings):
- Transitions are continuous: no snapping wrists or fingers at clip changes.
- The box and the hands move as one while held.

**Weak points:**
- **Portrait framing:** during `reach` and `returnRest` the hands briefly leave the 384 x 832 frame, swinging round the box's corner, and at rest they sit at the frame edges.
- **Inspection resolution:** the Crisp pipeline gives 320 x 180 art pixels at 1280 x 720, so the wide view is coarse.
- **Sleeve:** it twists by half the forearm rotation; the plain default hides this, a patterned sleeve visibly turns on wrist rotations.
- **Fingers:** they are rounder and more tube-like than real fingers; there are no knuckle wrinkles beyond the crease marks.
- **Demo stage:** dim, saturated and plain. It is a test fixture, not a design.

## Performance (comparative only)

Headless Chromium 156 with SwiftShader software WebGL. These figures say nothing about phone performance; physical S24 Ultra testing remains deferred. Measured while `fullSequence` plays for 6 s; `results.json` holds the last run, and runs vary by about 20-50 % on this shared machine:

| Viewport | Render | Frame p50 / p95 | Draw calls | Triangles |
|---|---|---|---|---|
| 384 x 832 CSS px at DPR 2.8125 (1080 x 2340) | 360 x 780 art pixels, x3 | 100 / 133 ms (other runs 100 / 200) | 29 | 146k |
| 1280 x 720 CSS px at DPR 1 | 320 x 180 art pixels, x4 | 83 / 117 ms (other runs 67 / 100) | 29 | 146k |

- **Load:** about 0.66 s in the page from start to the first clip set: mesh about 0.28 s, then the grip solve and clip build. A box or grip change in the panel rebuilds in about 0.3 s.
- **Mesh:** 72.8k triangles for both arms with sleeves. The triangle counts above include the shadow pass.

## Evidence

**In Git** (`docs/components/hands/review/`):
- **`captures/fp-01..13-*.png`:** first person at 384 x 832, DPR 2.8125. Rest, claw, spread, fist, palms down, palms to the camera, reach, contact, grip, lift and hold, lower, release, return.
- **`captures/wide-01..11-*.png`:** 1280 x 720. Rest, contact, hold from first person, side, front and top; grip in the right and below-left close views; overlays; the fist skeleton.
- **`captures/variant-*-hold.png`:** the three box variations, held.
- **`captures/look-*.png`:** skin tones and sleeve options.
- **`compare/model-<A|B>-<time>-<pose>.png`:** the model at each reference timestamp.
- **`results.json`:** the scripted checks and timings.

**Outside Git** (reference material and large recordings are not committed):
- **Reference-against-model comparisons:** `~/projects/Big-Project-2026-experiments/references/hand-forearm-01/compare/`. Each image pairs a labelled reference frame with the model: `compare-sheet.jpg` holds all eleven, and there is one `compare-<ref>-<time>-<pose>.jpg` per pose. They are made by `e2e/hands-compare.mjs`.
- **Reference videos and frames:** `~/projects/Big-Project-2026-experiments/references/hand-forearm-01/{video,frames}/`.
- **Wide demo recording:** `~/projects/Big-Project-2026-experiments/recordings/hands-01-demo-wide.webm`. 22.9 s at 30 fps, 1280 x 720.
  - Contents: rest, the rise through the transit pose, open and spread, curl and reopen, wrist rotation, the return through the transit pose into the full sequence, a side replay of grip-lift-hold, and a contact close-up with overlays.
  - Size: 1,996,420 bytes. SHA-256 `5d069266ec4093c6c9b0fcb26a79093f1f80db604fb2e27a5a0924775e7c13c5`.
- **Portrait recording:** `~/projects/Big-Project-2026-experiments/recordings/hands-01-fullsequence-portrait.webm`. 9.4 s at 30 fps; the full sequence at 384 x 832, encoded 720 x 1560 nearest-neighbour.
  - Size: 723,252 bytes. SHA-256 `d8e3ea661de9966a025162f01d47c34ba2febeae7d074809fe47362ac792bd0c`.
- **How the recordings were made:** by `e2e/hands-record.mjs`, which steps the real player in exact 1/30 s increments, so speed is true despite the software renderer. Timeline in `hands-01-recordings.json`.

## Remaining limitations

- **Thumbs:** they stay on the side faces rather than the front face (see the README's manual-adjustment list).
- **Tested range:** only the box sizes, placements and turns listed above. No other object shapes.
- **Low boxes:** boxes 14 cm tall or less leave one right-hand digit 3-8 mm short of contact, because the hand must rise to keep its cuff off the table. Found by the tests; see the README's manual-adjustment list.
- **Switching detours:** a switch from a low pose rises through the transit pose first, so switching from rest to a free gesture takes about 1-1.5 s longer than a direct blend.
- **Physics:** none. The box follows the hands kinematically, with no mass, friction or deformation.
- **Wrist and palm:** a linear-blend-skinned wrist; at full flexion the palm-side wrist compresses slightly. No palm arch beyond the thenar pads.
- **Portrait framing:** the hands briefly leave the portrait frame during the reach and the return.
- **Speed:** clip timing follows the generated references, whose own pacing is not calibrated.
- **Digit overlap:** checked with capsules for different digits of one hand. Adjacent proximal phalanges are not checked; they sit side by side at the knuckles.
- **Not built, as instructed:** ribbon removal, lid opening, the Christmas main scenario, and integration into any template.
- **Phone testing:** deferred.
