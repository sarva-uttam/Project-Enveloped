# Step 5 brief (owner, 22 November 2026, verbatim)

Supplied files: `Interactive buttons.zip` (three reference sheets: "01 — During interaction", "02 — Before play", "03 — Finale") and `Christmas Stationery Frame With Transparent Opening-1.png`. They are kept outside Git; the cleaned frame pieces used by the demo are in `src/experiments/christmas-action/ui/assets/`.

---

Continue Big-Project-2026.

STEP 5 — FRAME AND FUNCTIONAL SCREEN CONTROLS

Implement the supplied frame and three button layouts in the separate Christmas review demo.

Read applicable repository instructions and inspect the current working state. Preserve a recoverable checkpoint, including any unpushed work. Verify the current branch rather than assuming an earlier commit is still current.

Leave production and unrelated experiments untouched.

1. SCOPE AND EXISTING DEFECTS

The owner wants to move forward with Step 5.

Record these Step 4 issues as unresolved:
- Wrists are excessively thin and pinched.
- Hands visibly pass through some objects.
- The gift’s current brown appearance does not communicate Christmas.

Do not mark these resolved or Step 4 visually approved. Do not rebuild the hands or rework the main scenario during this task.

Preserve the latest owner-directed sequence, including no visible legs, no reading thumb, whole-letter scrolling and the final fireplace/tree views.

2. INSPECT SUPPLIED ASSETS

Extract and inspect all files in Interactive buttons.zip.

Identify the three reference sheets:
- During interaction.
- Before Play.
- Finale.

Use them as screen-placement plans and style references.

Use the supplied Christmas frame as a SEPARATE decorative component.

Final palette:
- Evergreen.
- Cranberry.
- Gold.
- Ivory.

Red/blue placement annotations are not final button colours. Do not reproduce sheet labels, numbering, guides or explanatory text in the interface.

3. FRAME IMPLEMENTATION

Use the supplied frame design faithfully:
- Evergreen border.
- Fine gold edging.
- Cranberry accents.
- Festive corner arrangements.
- Top-centre star.

Inspect the actual alpha channel. The centre must be genuinely transparent in the application; a black or checkerboard preview must not become an opaque layer over the scene.

Clean obvious edge contamination if present, preserving the design.

The frame:
- Appears before Play.
- Fades away when Play starts.
- Remains absent during exploration, the main action and invitation reading.
- Returns after the closing transition reaches the relaxed finale.

Keep the 3D scene full size underneath it. Do not shrink the scene into a smaller canvas to fit the opening.

Preserve the frame’s proportions and corner shapes. Use responsive asset treatment or separate edge/corner sections if needed; do not stretch ornaments.

Keep the mild opening/finale dimming, with the room still bright and readable.

Decorative layers must not intercept pointer input.

4. BUTTON DESIGN

Use rounded-square buttons with symbols only.

Match the supplied designs and palette. If sheets contain complete example screens, extract/recreate individual controls rather than placing the entire reference sheet over the scene.

Buttons must be separate functional elements with:
- Accessible names.
- Keyboard operation.
- Visible focus.
- Clear pressed, active and disabled states.
- Touch targets at least 44 × 44 CSS pixels.
- Comfortable spacing and safe-area offsets.

No visible words inside the buttons.

Use a consistent icon family and visual weight.

5. BEFORE PLAY

Show the frame and a three-button row around the lower-middle of the screen, following the reference sheet.

Order:
LEFT — Eye, grey and disabled.
CENTRE — Play, larger and active.
RIGHT — RSVP, grey and disabled.

Disabled Eye and RSVP:
- Do not activate by touch or keyboard.
- Are exposed as disabled to assistive technology.
- Do not open placeholder dialogs.

The central Play replaces the previous Begin control. Do not leave duplicate start controls.

Play:
- Starts the existing configured experience.
- Swiftly fades out the frame and opening button row.
- Removes the mild opening dimming.
- Shows the interaction controls.

Do not silently change the existing navigation/journey behaviour.

6. DURING INTERACTION

After Play, show:
- Pause at TOP LEFT.
- Sound and Share SIDE BY SIDE at TOP RIGHT.

Follow the sheet’s icon order. Keep all controls inside safe areas with consistent margins.

Pause:
- Pauses the active journey/action and coordinated animation timelines.
- Stops exploration movement and clears held input.
- Changes to a Play/resume symbol while paused.
- Resumes from the same state without jumps or accumulated elapsed time.
- Coordinates correctly with hidden-tab pausing.

Sound:
- Toggles the existing audio system’s mute state.
- Shows a clear muted/unmuted symbol.
- Respects browser audio restrictions.
- Does not add new music or sound design in this task.
- If no audio exists, show an honest disabled state and report that limitation.

Share:
- Shares the configured invitation URL using native sharing where supported.
- Otherwise offers a copy-link fallback.
- Handles cancellation quietly.
- Reports copy failure accurately.
- Does not publish, send messages automatically or expose development parameters.

Keep exploration controls, if present, from overlapping this layout. Do not add another joystick button unless required by an existing mode; retain its current behaviour and place it clear of the supplied control zones.

7. INVITATION READING

Keep the whole-letter scrolling experience and accessible close control.

Temporarily hide the Pause control and other scene controls while the reading dialog is open, so they do not overlap or compete with the letter.

Preserve the underlying audio preference.

On closing the letter, restore controls appropriate to the state being returned to.

Prevent button taps from moving the camera, scrolling the letter accidentally or triggering scene actions underneath.

8. FINALE

After the letter exits and the deeper seated settling transition finishes, fade the frame back in.

Show the lower-middle three-button row:
LEFT — Eye, active.
CENTRE — Replay, larger and active.
RIGHT — RSVP, active.

Sound and Share remain at TOP RIGHT.
Pause disappears.

The frame and controls stay fixed to the screen while the background performs its peaceful fireplace/tree viewing cycle.

Eye:
- Reopens the invitation directly.
- Does not replay the gift action.
- Hides the frame and finale controls during reading.
- Closing returns to the finale without replaying the initial sitting/settling action.
- Each reopening starts the letter at its top.

Replay:
- Performs a complete reset of props, hands, camera, triggers, scrolling and timelines.
- Starts the existing experience again without a page reload.
- Fades out the frame/finale row and restores interaction controls.
- Prevents repeated taps from starting competing runs.

RSVP:
- Opens the existing configured RSVP destination or flow.
- Preserve return to the finale if it is an in-page dialog.
- Do not invent an address, service or submission endpoint.
- Do not submit any response automatically.

If no RSVP configuration exists, implement a clearly labelled development-only sample flow so the active button can be reviewed. Do not claim responses are sent or saved. Document what production configuration is still needed.

9. RESPONSIVE SCREEN PLAN

Treat the reference sheets as the placement authority.

Anchor controls to screen regions rather than hard-coding one screenshot’s pixel coordinates.

Keep:
- The central Play/Replay visibly larger than its neighbours.
- The three-button row around the lower-middle.
- Clear separation between frame ornament and button hit areas.
- Top controls clear of notches and browser safe areas.
- Important scene actions unobstructed.

Review at 384 × 832 first, then a narrower and a taller portrait viewport. Check a desktop viewport for clipping.

Do not redesign the camera or move major scenery to accommodate the overlay.

10. IMPLEMENTATION STRUCTURE

Keep separate:
- Decorative frame asset/component.
- Reusable button presentation.
- State-based placement and visibility.
- Button actions.
- Christmas styling/configuration.

Use existing state and pause/audio/navigation mechanisms. Avoid parallel controllers or duplicate global listeners.

Reset and teardown must remove stale handlers, pending transitions and held input.

Respect reduced motion with brief fades instead of elaborate interface animation.

11. EFFICIENT WORKFLOW

Minimise token use and elapsed time:
- Read relevant files and instructions only.
- Reuse existing components and test tools.
- Avoid unrelated refactoring, new dependencies, large logs and repeated explanations.
- Inspect the three static layouts before testing complete playback.
- Run affected checks first.
- Rerun passing checks only after relevant changes.
- Record once the implementation is stable.
- Keep documentation concise.

Do not edit files while a final recording is running if that would reload its page.

12. VALIDATION

Verify:
- Transparent frame centre and undistorted decoration.
- Correct opening, interaction, reading and finale layouts.
- Disabled opening Eye/RSVP.
- Play and Replay state transitions.
- Pause/resume without timeline jumps.
- Sound state and existing audio behaviour.
- Native share/copy fallback and cancellation.
- Eye reopening and return to finale.
- RSVP’s actual configured behaviour or explicit demo limitation.
- Safe-area placement, touch targets and keyboard access.
- No overlay input leaking into the scene.
- Reset/replay, resizing, tab visibility and reduced motion.
- No regression to the Step 4 sequence.

Run relevant tests, typecheck and review build.

13. DELIVERY

Provide:
- Three screenshots matching the supplied placement sheets.
- One short recording demonstrating the controls and transitions.
- Review URL/restart instructions.
- Concise validation results and limitations.
- Changed files and branch/commit.

Record Step 5 separately from the unresolved Step 4 visual defects.

Commit and push the review work to the experiment branch.

Do not merge, deploy, modify production or mark the template approved.
