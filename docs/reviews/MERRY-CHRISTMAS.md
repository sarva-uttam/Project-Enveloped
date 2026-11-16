# Stage 2 — "Merry Christmas" template (owner design, first implementation)

Status: **implemented and checked on desktop headless Chromium (emulated phone screens, software WebGL). A proposal awaiting owner visual review. Physical phone testing remains pending (deferred by the owner). Stage 2 is not complete: see [completion criteria](#remaining-stage-2-work-and-completion-criteria). Not merged, not deployed.**

Branch `feature/merry-christmas-template` (from `feature/christmas-invitation-reveal` @ `5d67ecb`).

Sources, inspected in full for this pass:

- `ADQ - Christmas Magic V1.pdf` (the completed design questionnaire, 120 questions)
- `Christmas_Design_Clarifications_for_Claude.pdf` (16 November 2026). It takes precedence over conflicting older answers and images.
- `Christmas Template V1.zip`: 13 files, identical to the loose files beside it. They are 10 reference images, the camera journey drawing, the top-down floor plan, the music track and a campfire recording.

## Review links

Dev server (`npm run dev`); the same paths work on the review build (`npm run build:review`, then `npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review`). On a desktop the page shows the 384 × 832 phone portrait with a development panel beside it; on a phone it fills the screen.

| View | Link |
|---|---|
| The guest journey (tap "Step inside") | http://127.0.0.1:5173/merry-christmas.html?panel=0 |
| With the review panel (beats, slow motion, orbit) | http://127.0.0.1:5173/merry-christmas.html |
| Paused at a beat | `?view=<beat>`, e.g. `?view=poke`, `?view=awaitPickup`, `?view=flight&t=3.6`, `?view=reading`, `?view=ending` |
| Long-content letter | `?view=reading&content=long` |
| Reduced motion | `&reduced=1` |
| The set at the drawing's camera stops (no journey) | http://127.0.0.1:5173/merry-christmas.html?stops=1&view=overview (also `porch`, `sofa`, `tree`, `window`, `approach`, `seated`, `poker`, `gifts`, `collect`, `kneel`) |

## 1. Existing Christmas template compared with this design

The existing route (`christmas.html`, approved environment and Crisp Pixel direction) is an earlier demonstration. Its interior hall leads through a side door into a small panelled room with a console. The approved box sits on the console, and the card reveal ends by placing the box back. This design is a different template: porch, front door, a living room built from the owner's floor plan, fireplace, poker, a gift among the presents, an envelope flight and a fireside ending. I built it as its own template runtime (`src/templates/merry-christmas/`). The existing route is unchanged.

**Already working and reused:**

- the Crisp Pixel pipeline (270 art pixels across, ×4 on the S24 Ultra emulation)
- the Christmas kit: walls, cranberry panels, cornice, beamed ceiling, floor, the full tree, skirt, gifts, wreath, lit garlands, corner bows, lanterns
- the kit lighting rig, halos and environment reflections, repositioned so the fire is the main light
- the first-person arm rig: the placeholder hands, now in a checked cranberry-and-cream sleeve (Q72)
- pause reasons, asset loading with retry, the phone frame, no-WebGL detection
- the structured sample invitation content

**Changed for this design:**

| Area | Existing | Merry Christmas (implemented) |
|---|---|---|
| Opening | Interior hall, "Tap to begin" | Covered porch at eye level facing the closed door, snow falling; greeting "A Little Christmas Magic Awaits"; "Step inside" at the doormat (Q43-Q48) |
| Door | Swings open by itself | The right forearm enters and the palm pushes the door inward; the camera pauses, then passes once clear; the door stays open (Q57-Q64, Q73) |
| Room | Panelled room with a console | The owner's plan: tree back-left, stone fireplace, poker beside it, armchair, coffee table, sofa on the right wall, large left window with the neighbour's house (Q28-Q38) |
| Camera | Look-around, then the console | The owner's route: sofa right, tree left, window pause, curve to the fire scanning the tree from star to base, sit, poker, twinkle, rise, gift, kneel, lift, reveal, read, back to the seat |
| Interaction | Palm hold of a box, card rising turn | Poker nudging the logs; closed-gift pickup (sides, then palms under); ribbon and lid opened in the hands with a small confetti pop; envelope tap, magical flight, card into the letter (Q77-Q85) |
| Reading | About 80 % panel; Close folds the card back | About 88 % width long letter; the whole paper scrolls; X on the invitation; gold "V" hint; room dimmed and blurred; Close lowers the paper; Eye reopens it at the same scroll position (Q87-Q96) |
| Ending | Closing view with Replay | Seated at the fire, small gaze shifts, occasional poker gestures; Replay, Eye and RSVP in the bottom third; Sound and Share top right; no Pause (Q113-Q119) |
| Controls | Bottom-right buttons | Pause top left, Sound above Share top right, fading in 2 s after the start tap; stepped cranberry-and-gold pixel buttons; pause screen with a central Play (Q110-Q114) |
| Audio | Synthesised bells | Owner's track fading up from the tap; owner's campfire loop, louder near the fire; door, step, poker, ribbon, lid, confetti, magic and paper effects (Q106-Q109) |

**Conflicts found, and how they were resolved:**

| Conflict | Resolution |
|---|---|
| The questionnaire returns the poker to its holder (Q51, Q73, Q77, Q78) | Clarifications: it is lowered out of view instead. Off screen it lies beside the cushion, and its stand stays empty until Replay |
| Q77 describes picking up an open box | Clarifications and the closed-box hand guide: the box stays closed until it is in both hands |
| Q82 says opening the box starts the reveal, while Q8/Q54 ask for a tap | The clarifications' sequence is the working interpretation: start tap, then pickup tap, automatic opening, envelope tap. It is not yet a confirmed extra interaction |
| The journey drawing ends at stop 10 holding the gift | Clarifications Q116/Q117: the ending is seated at the fire |
| Q26/Q27 say one space, but the opening is a porch | Clarifications: the porch is the approach to the same continuous space, with no cuts |
| Q19 was left blank, and Q20 carries a colour answer | The clarifications' replacement answers apply |
| The plan has no seat at stop 6 | **Owner decision (16 November 2026): a fireside floor cushion** |
| Q10 lists teddy bears, Santa balloons, a music box and a painting, which Q36 omits | **Owner decision (16 November 2026): include them now** |
| The plan's poker sits against the back wall, out of a seated reach | Local, reversible adjustment: a brass stand at the hearth's front-right corner |
| Q90 asks for the room blurred, Q91 and the clarifications for it dimmed | Both: dimmed with a light blur |

**Missing or limited materials:**

- **Sound effects (Q108):** none were supplied, so the effects are synthesised placeholders.
- **Music "Christmas magic" (made with Suno):** commercial use depends on the account plan, so the licence needs your confirmation. Until then it's used in the review route only.
- **Campfire recording ("Soundspace"):** its source and licence need confirmation; review route only.
- **Q75 attachment "Festive Door, Fire…":** it appears as the three separate door, poker and gift images, and I used those.
- **Floor plan scale:** none was given. I sized the room at 4.6 × 4.4 m with a 2.7 m ceiling ("cosy, not spacious").
- **Production hands (adult male, Q72):** the hands are placeholders, and the production hand model is still an open decision.
- **Handwritten lettering (Q88):** no paid or web font is bundled. Host names use the device's script font, so their appearance varies by device.

## 2. What was built

| Module (`src/templates/merry-christmas/`) | Purpose |
|---|---|
| `plan.ts` | The plan in metres (data) |
| `paint.ts` | Artwork drawn in code: stone, gingham sleeve, the night outside with the neighbour's house, rug, stockings, painting, door wood |
| `parts-room.ts`, `parts-porch.ts`, `gift.ts`, `envelope.ts` | Fireplace with an animated stepped-pixel fire and sparks, poker and stand, seating, table, cushion, lamp, basket, stockings, mantel village, candles, curtains, window, poinsettia, teddy bears, Santa balloons, music box, painting; the porch, front door and exterior; the selected gift; the envelope, card, golden trail and confetti |
| `set.ts`, `lighting.ts`, `scene.ts` | Assembly and static batching; the fire as the main amber light, with cool moonlight; snowfall; the light twinkle |
| `timeline.ts` | The journey state machine: beats, durations, tap stops (unit-tested) |
| `camera.ts` | The directed camera: walks, gaze sweeps, sitting, the startle (unit-tested) |
| `experience.ts` | Posing for (beat, time): door, poker, gift, flight, card handover, hands, sound cues |
| `letter.ts`, `page.ts`, `page.css`, `audio.ts` | The letter, the guest page and lifecycle, the audio |

The journey's beats and durations, all proposals stored in `timeline.ts`:

| Beat | What happens | Duration |
|---|---|---|
| intro | Porch, greeting; **tap "Step inside"** | waits |
| approachDoor | Walk to the door | 2.8 s |
| push | The right palm pushes the door inward | 2.6 s |
| enter | Through the doorway, looking right at the sofa | 3.8 s |
| lookTree | Slowly left to the tree | 3.0 s |
| window | Turn to the window, brief pause | 3.8 s |
| toFire | Curve to the fireplace, scanning the tree from star to base | 8.0 s |
| sit | Lean, dip and settle onto the cushion | 2.2 s |
| watch | Look at the fire | 1.8 s |
| pokerReach | Look right, grip the poker, lift it | 2.1 s |
| poke | Three short pushes into the fire, with sparks | 2.8 s |
| pokerLower | Lower the poker out of view while looking left | 2.2 s |
| twinkle | The selected gift twinkles | 2.2 s |
| rise | Stand up | 1.6 s |
| toGift | Approach the presents | 2.6 s |
| awaitPickup | **Tap the gift** | waits |
| kneel | Bend | 1.5 s |
| grip | Grip opposite sides near the base | 0.8 s |
| lift | Palms under; hold at the chest | 2.4 s |
| untie | Loosen the ribbon | 1.7 s |
| openLid | Lift the lid; confetti | 1.6 s |
| awaitEnvelope | **Tap the envelope** | waits |
| flight | Magical flight; the camera startles up; the box leaves the frame | 4.4 s |
| card | The card settles on the letter | 1.6 s |
| reading | The letter; **X** closes it | waits |
| lower | The paper lowers | 0.9 s |
| toSeat | Back toward the fire | 2.6 s |
| sitEnd | Sit again | 2.2 s |
| ending | Flames; Replay, Eye, RSVP | continues |

## 3. Checks

All run on 16 November 2026 in the playwright-core Chromium (156.0.8078.4) with SwiftShader software WebGL on this desktop (WSL2).

- **Typecheck, `npm run build` and `npm run build:review`:** pass.
- **Unit tests:** **72/72**. 7 are new in `tests/merry-christmas.test.ts`:
  - the tap sequence
  - no duplicated actions
  - Close only while reading
  - replay
  - no cuts between beats
  - gentle motion (gaze turns under 62°/s except the startle)
  - passing the doorway and keeping clear of the walls
  - a seated reach to the poker
- **Journey checks:** `node e2e/merry-journey.mjs`, **50/50, 0 page errors** ([raw](merry-christmas/journey/results-checks.json)). Viewports are 384 × 832 at DPR 2, plus 412 × 915 at DPR 2.625 for phone fill. Time is stepped deterministically because a software frame takes about 1 s. The checks cover:
  - start
  - controls appearing at 2 s, in position
  - audio from the tap
  - the door push and the door staying open
  - footstep and door sounds
  - seated eye height
  - the poker in the fire, lowered and not returned
  - the twinkle
  - the gift prompt
  - a far tap ignored, and eight taps giving one pickup
  - the box closed at the grip
  - the chest-height hold
  - automatic opening
  - one reveal
  - the startle
  - hands and box out of the frame
  - the card landing on the letter (width and centre match exactly)
  - the letter 88 % wide
  - the X on the invitation
  - the room dimmed and the scene inert
  - scrolling, and the V hint
  - a single close
  - ending controls in the bottom third, with no Pause
  - fire tending
  - Eye at the previous scroll position
  - RSVP at its section
  - Escape
  - pause and resume
  - a hidden tab
  - Sound
  - resize
  - replay resetting every object
  - no GPU growth
  - phone fill
  - reduced motion
  - the no-WebGL fallback
- **Real defects these checks found and fixed:**
  - Share covered the letter's X.
  - The raised letter jittered, which made Close intermittent.
  - RSVP scrolled to the wrong offset, and the letter's scroll position was applied a frame late (an intermittent failure under software rendering).
  - Turns were faster than "gentle"; gaze is now interpolated as a direction.
  - The door-push target lost its parent.
  - The box's bands cut through its open interior.
  - The fire's shadow re-rendered continuously.
- **Regressions:** no shared module changed. The only shared-file edit is `vite.config.ts`, which adds the route. The existing Christmas, kit and Stage 2 browser suites were not rerun in this pass.

Captures at the S24 Ultra emulation (384 × 832, DPR 2.8125):

- [33 beats](merry-christmas/beats/)
- [13 stops](merry-christmas/stops/)
- [the check run](merry-christmas/journey/)

| Opening | Door push | Seated | Poker |
|---|---|---|---|
| ![](merry-christmas/journey/01-opening.jpg) | ![](merry-christmas/journey/02-push.jpg) | ![](merry-christmas/journey/04-seated.jpg) | ![](merry-christmas/journey/05-poke.jpg) |

| Held, closed | Opening the box | Flight | Letter |
|---|---|---|---|
| ![](merry-christmas/journey/08-hold.jpg) | ![](merry-christmas/journey/09-open.jpg) | ![](merry-christmas/journey/11-flight.jpg) | ![](merry-christmas/journey/12-reading.jpg) |

| Gift waiting | Envelope tap | Ending | Overview (inspection) |
|---|---|---|---|
| ![](merry-christmas/journey/07-await-pickup.jpg) | ![](merry-christmas/journey/10-await-envelope.jpg) | ![](merry-christmas/journey/15-ending.jpg) | ![](merry-christmas/stops/overview.jpg) |

## 4. Measurements (software renderer: comparative only)

At the S24 Ultra emulation (raw figures in [beats/results.json](merry-christmas/beats/results.json)):

- **Porch:** about 250–290 draw calls and 0.43–0.52 M triangles. The room behind the wall is also drawn; there is no occlusion culling.
- **Room walks and seated views:** 55–110 calls and 0.31–0.34 M triangles.
- **While hands or objects move:** the fire's shadow re-renders, at about 350–520 calls and 0.6–0.8 M triangles. The door push is the heaviest moment.
- **Quiet ending:** 83 calls.

GPU memory: 344 geometries, 50 textures and 39 programs, stable across replay.

Downloads:

- The route's chunk is 104 kB (37 kB gzip), plus the shared chunk of 861 kB (227 kB gzip).
- The hands model is 1.29 MB.
- The music is 2.89 MB and the campfire 0.24 MB.

**Physical S24 Ultra performance is pending.** If the phone needs it, the options are hiding the room while on the porch, a smaller fire shadow, or loading the music after the first frame.

## 5. Limitations

- **Placeholder hands:** the arms are the placeholder rig. Their reach is short, so this template sets the shoulder 9 cm further forward. Palms under the held box are hidden by the box; the sleeves show.
- **Visual judgement still needed:** visual acceptance is yours. Fire, flight and lighting are tuned on captures only.
- **No real-time recording:** a software renderer cannot play back in real time, so there is no normal-speed recording.
- **Share:** uses the device's share sheet, or copies the link.
- **RSVP:** shows the letter's RSVP section with "Replies are not collected in this demonstration". Submission belongs to Stage 6.
- **Text:** the invitation text uses sample placeholders. The greeting and introduction are the questionnaire's sample wording (Q46).
- **Pre-tap audio:** browsers usually block sound before the first tap, so "barely audible before the tap" only works where audio is already allowed.

## Remaining Stage 2 work and completion criteria

Stage 2's remaining pass is "(4) combined sample: the first Christmas template". It is complete only when all of these hold:

1. **Owner visual approval** of this template: layout, camera route and timings, hand actions, fire, gift, flight, letter, ending and controls. This includes confirming the working tap sequence.
2. **Owner decisions** on:
   - the music and campfire licences
   - the placeholder sound effects
   - the hands for a selling template, or the production hand model
   - the lettering font
3. **Fixes** from your review, with the checks rerun: unit tests, `node e2e/merry-journey.mjs`, typecheck and both builds. The existing Christmas, kit and Stage 2 browser suites also need rerunning before a merge.
4. **Physical S24 Ultra check:** performance, audio, touch and scrolling. It stays pending until it is done, or until you explicitly accept the template without it.
5. **Your stage decision** to merge. Deployment is a separate decision.

Stage 3 is not started.
