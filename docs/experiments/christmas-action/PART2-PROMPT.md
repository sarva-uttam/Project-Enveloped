# Part 2 prompt (verbatim, owner brief of 19 November 2026)

The reference image named in the brief (`Elegant Christmas envelope and gift box frame.png`) is kept outside Git.

````text
PART 2 OF 2: develop STEP 4 — the Christmas main action scenario, using the eight-reference environment and the refined reusable hand component.

Implement the complete sequence below in an isolated Christmas review demo. Work efficiently, reuse existing mechanics and deliver a working result for owner review.

1. INSPECT AND PRESERVE

Read applicable repository instructions and inspect branches/worktrees.

Locate:
- The eight-reference Christmas experiment.
- Part 1’s exploration settings, position-2 marker and action-start trigger.
- The refined hand component on feature/hand-forearm-component; the last reported refinement commit is 7ec7b9e. Verify the actual current state.

Create an isolated integration branch/worktree and recoverable checkpoint. Bring in only the required component changes and dependencies. Do not merge development branches wholesale into production.

Leave the existing guest view, one-image experiment, separate Christmas production work and unrelated changes untouched.

If Part 1 is incomplete, implement only the missing prerequisites needed for this scenario and report them.

2. VISUAL DIRECTION AND REUSE

Preserve the successful room, lighting and ambiance.

Use the supplied reference image for:
- The distinctive main gift box.
- Its ribbon and separate lid.
- The envelope.
- The decorative border around the screen edges.

Separate useful image elements where practical, or recreate them faithfully for their roles. Build handled objects as actual 3D objects with visible interiors and appropriate thickness. Do not substitute a flat picture for the gift interaction.

Everything must match the environment’s animated Crisp Pixel style.

Reuse the refined articulated hands. Keep their core universal and unthemed:
- Neutral sleeves by default.
- Scene-specific styling passed through configuration.
- No Christmas assumptions inside the reusable hand component.

Do not rebuild the hand system. Add the specific poses and contact targets this scenario needs.

3. OPENING PRESENTATION

On opening this separate demo:
- Show the environment’s starting composition.
- Display the reference-inspired decorative border along the screen edges.
- Apply a light dimming overlay: the room must remain bright and inviting.
- Show an accessible Begin button.

Begin swiftly fades the border and dimming away, then enables the demo’s existing exploration.

Do not invent a new directed route for the eight-reference room. Preserve any route already deliberately connected to this demo. The established production guest journey remains untouched.

The faint magical circle at position 2 should guide exploration toward the fireplace.

4. TRIGGER AND CAMERA HANDOFF

Entering position 2 starts the main action once per run.

Replace Part 1’s placeholder response in this demo with the actual scenario. Reuse its single action-start mechanism.

On activation:
- Clear held navigation input.
- Disable and hide exploration controls.
- Fade the magical marker.
- Smoothly take control from the current camera pose.
- Gently face the fireplace and settle into a consistent action position.
- Lower the viewpoint naturally into sitting.

Handle entry from different viewing directions without snapping, moving through furniture or crossing the fire.

Keep camera/head orientation separate from the body and arm reference frame. Looking left must not automatically rotate the warming hands with the head.

5. WARMING HANDS

Once seated, extend both forearms and open hands toward the fire.

Use relaxed, slightly curved fingers and subtle left/right differences. Avoid the rigid, fully spread demonstration pose.

Hold briefly with restrained natural movement. Keep hands safely outside the fire and upper arms outside the intended first-person frame.

Retain enough room context around the hands to preserve the beautiful fireside composition.

6. NOTICE AND RETRIEVE THE GIFT

Place one distinctive, softly glowing gift on the floor to the seated guest’s left.

It should look a little removed from the body but remain reachable through a believable seated lean. Configure its placement around the actual arm reach.

While the torso and warming hands remain facing forward:
- Slowly turn the head left.
- Let the view register the glowing gift.

Then:
- Withdraw the hands from the fire.
- Turn the torso and arms toward the gift.
- Lean forward naturally.
- Reach with both hands.
- Establish a convincing grip before moving the box.
- Pull it toward the body and lift it slightly off the floor.
- Settle upright with the box supported low in front of the body.

Keep it comfortably away from the camera and below eye level. Do not let it fill the entire view or hide the main interaction.

7. REMOVE THE RIBBON

One hand steadies the supported box while the other pinches and pulls a visible ribbon end.

The ribbon must behave like soft, flowing fabric:
- The bow loosens visibly.
- Loops collapse as the end is pulled.
- The ribbon slides over the lid and edges.
- It clears the box and settles naturally.

The desired fluidity is graceful and liquid-like, but it remains a ribbon with width, continuity and weight.

Use controlled deformation and authored animation where practical. Do not introduce a full cloth simulation unless already available and clearly necessary.

Avoid rigid ribbon pieces, unexplained disappearance, cutting through the box or fingers, and sudden changes in ribbon length.

8. OPEN THE BOX

Keep the box supported on the lap or by a clearly established support pose.

The left hand steadies it. The right hand grips the separate lid, lifts it clear and places it in a reachable resting location.

Show the inside of the box and the envelope within.

Maintain continuous object positions and believable support. Do not leave the lid or box floating unintentionally.

9. MAGICAL ENVELOPE REVEAL

The envelope begins to tremble inside the open box, gently rocking the box with it.

After approximately one second:
- The envelope jumps or rises magically out.
- It makes a short, graceful flight with flips, turns and changes in distance from the camera.
- Keep the important moments visible in the portrait frame.
- Avoid chaotic spinning, camera intersections or prolonged disappearance off-screen.

The hands respond subtly to the box’s movement. Keep the magic concentrated on the envelope.

Open the envelope flap visibly. The folded invitation slips out, initially falling a little before magic carries it upward.

The paper unfolds along believable folds, turns and flies toward the screen.

10. TRANSITION INTO THE READABLE INVITATION

Blend the flying paper into a stable invitation panel covering approximately 90% of the available screen, with comfortable safe-area margins.

Use real, selectable HTML text for the reading view.

Provide:
- An elegant design consistent with the envelope and Christmas reference.
- Clear typography and comfortable spacing.
- Vertical scrolling within the invitation.
- A subtle downward indicator while more content remains below.
- An × button at the invitation’s top-right with an accessible name.
- Keyboard access, appropriate focus handling and Escape-to-close.

Keep the close control visible and usable while scrolling. Prevent scrolling or clicking the invitation from affecting the 3D camera.

Use existing invitation content/configuration if available. Otherwise provide clearly labelled development sample content through configuration; do not invent real names, dates, venues or RSVP destinations.

Do not automatically close the invitation or require reaching its bottom before closing.

While it is open, the scene waits. Keep only restrained ambient activity behind it.

11. CLOSE AND END

When the guest closes the invitation:
- Remove it with a gentle transition.
- Leave the box and lid in physically coherent resting positions; place the box down first if necessary.
- Lower the hands into a relaxed resting position.
- Turn the torso and head smoothly back toward the fireplace.
- Remain seated.

Once the view settles:
- Fade the decorative border back along the screen edges.
- Restore the same light dimming used at the opening.
- Keep the fireplace and room clearly visible and inviting.
- Continue restrained ambient fire and room effects.

This is the ending. Do not restart exploration or replay automatically.

Keep the border out of the action and reading stages. It appears at the opening and returns after the final seated view settles.

12. SEQUENCING AND REUSABILITY

Use an explicit sequence/state controller so camera, hands, props and UI stay synchronised.

Keep configurable:
- Action position and seated height.
- Gift placement and grip targets.
- Motion timings and pauses.
- Ribbon paths and deformation.
- Envelope/paper flight.
- Invitation content.
- Border and dimming intensity.

Keep reusable mechanics separate from Christmas styling and scene configuration. Avoid building an unnecessarily broad framework.

Ensure:
- One activation per run.
- Repeated input cannot start competing sequences.
- Hidden-tab pause/resume preserves synchronisation.
- Reset/replay restores every prop, ribbon, hand pose, camera pose, trigger and overlay.
- Resizing does not restart or corrupt the action.
- Reduced motion offers brief fades and restrained poses instead of large turns, spins and flight, while retaining the invitation and ending.

Add development-only controls to replay/scrub the principal action stages and jump directly to the invitation. Keep these out of the guest-like demo view.

13. EFFICIENT IMPLEMENTATION AND REVIEW

Complete this as one implementation task with internal inspection and fixes before delivery.

Work in three internal checkpoints:
A. Trigger, seated camera, warming hands and gift retrieval.
B. Ribbon, lid and magical paper reveal.
C. Readable invitation, closing and final frame.

Do not stop for owner confirmation between checkpoints unless an actual blocker requires a decision.

Reuse existing code, capture tools and tests. Avoid unrelated refactoring, new dependencies and excessive documentation.

Review key contact poses before expensive full recordings. Once stable, capture one full demonstration and a concise set of important screenshots.

Do not repeatedly rerun passing checks without a new change or unresolved issue.

14. VALIDATION

Review primarily at 384 × 832 portrait, with additional inspection angles for hand/object contact.

Verify:
- Begin removes opening border/dimming.
- Position-2 entry activates once from different approach directions.
- Exploration releases control cleanly.
- Sitting and head/body turns remain coherent.
- Hands contact props before moving them.
- Ribbon and lid clear the box.
- Envelope and paper remain readable as actions in portrait framing.
- The invitation scrolls and closes correctly by touch/mouse/keyboard.
- Closing produces the intended seated fireplace ending.
- Border/dimming return only at the appropriate time.
- Reset/replay, resizing, hidden-tab pause/resume and reduced motion.
- Existing unrelated routes remain unaffected.

Run relevant tests, typecheck and review build.

Distinguish automated checks from visual judgement. State the actual motion-review method and limitations. Report performance with browser, renderer and viewport; physical-phone testing remains deferred.

15. DELIVERY

Provide:
- Review URL and restart instructions.
- One complete demonstration recording, including opening, exploration to the trigger, main action, invitation scrolling/closing and ending.
- Key screenshots.
- Concise validation results and remaining limitations.
- Changed files and branch/commit.
- A short explanation of reusable mechanics versus Christmas configuration.

Retain this exact prompt and update the existing experiment record concisely.

Deliver Part 2 for owner review in the separate demo. Do not merge, deploy, replace the existing guest view or mark the scenario approved.

````
