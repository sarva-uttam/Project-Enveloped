# Phase 4 — Main scenario, reveal and ending

## General production rule

The owner defines the action. A different event may reuse the rig and reveal mechanisms, but its object interactions and choreography require explicit planning. Do not assume every template needs a fireplace or gift.

Break the scene into clear beats with camera ownership, hand targets, object ownership and transition conditions. Keep timings configurable. Use one authoritative action timeline/state flow so pause, replay and reduced motion affect every component consistently.

## Christmas sequence — current owner direction

1. **Arrive and sit.** Entering point 2 triggers the scene once. Fade the marker, clear navigation input and gently lower into a proper seated view. Show no thighs, knees or leg geometry.
2. **Warm the hands.** Hands and forearms enter from the bottom and extend somewhat away from the viewpoint toward the fire. Keep upper arms/elbows outside the composition. Hands are relaxed and open; wrists must retain a believable shape without pinching or twisted mesh.
3. **Notice the gift.** While warming, look left toward a softly glowing gift some distance away near the tree. Let the head/view lead naturally rather than immediately swinging the whole body.
4. **Reach, retrieve and lift.** Lean lower to reach, grip the gift, pull it toward the body and lift it into a clearly elevated presentation. The view now faces between the Christmas tree and fireplace. The box should be distinctive, larger and recognisably Christmas-themed. A plain brown box remains an unresolved design mismatch.
5. **Remove the ribbon.** The right hand pulls the ribbon off in one flowing action. It slides away and falls. Keep the camera on the gift; do not follow the loose ribbon.
6. **Open the lid.** The right hand removes the lid with readable contact and clearance. Reveal the envelope inside. The gift must remain supported, not float because the hands have moved away.
7. **Build the magic.** The box shakes from gentle to vigorous while the envelope prepares to escape. Animate the object rather than shaking the entire camera.
8. **Envelope flight.** The envelope jumps out, flips and travels through depth, then pauses diagonally. Its pocket, seams, lining, flap and wax seal should read as a crafted envelope. Open the flap and release the letter through the opening.
9. **Letter flight and arrival.** The paper moves with soft travelling waves, flies up/down and out of view, then finishes below the screen. Hand over to the reading paper and slide it up from below once. Keep the printed side facing the guest; avoid duplicated sheets, mirrored text, thickness conflicts and an obvious 3D-to-reader cut.
10. **Read.** Present the letter at roughly 90% of the screen’s available width with comfortable margins. The whole paper, text, border and ornaments move together when scrolling. Do not put a scrolling text rectangle inside a fixed paper image. No visible thumb is required.
11. **Close.** × or Escape sends the first-reveal letter diagonally off to the left. Clear reading input and restore the appropriate camera state.
12. **Settle.** Lower the seated camera a little further, look toward the fireplace, then gently alternate between the fire and tree with relaxed holds. Keep the owner’s close fireside viewpoint. Phase 5 restores the finale frame and controls.

## Hands, contact and prop ownership

Use stylised articulated hands and forearms with neutral component defaults; the template supplies sleeve styling. Reference videos informed hand-authored clips, not automatic reconstruction.

Match reach distance to the actual box. Preserve volume through wrist bends/twist, use credible grips and avoid intersecting sleeves, fingers, box, lid, floor and nearby geometry. Validate the rendered skin where practical, not only skeleton anchors. Maintain an object’s world transform when handing it between world and hand ownership.

Known current limits include residual wrist narrowing, an off-screen lid overlap and an authored ribbon without collision. These are documented defects/approximations, not a general physics solution. Avoid hiding a poor pose by introducing upper arms or moving the camera away from the intended composition.

## Reading behaviour

Use readable selectable/accessible text where feasible. Keep the established hierarchy; current reference sizes are body 19.2 px and title 31 px, responsive to viewport. More content makes the paper taller; it does not shrink all text to fit.

Support touch drag, wheel and keyboard scrolling with clamped bounds and natural inertia. A swipe held still before release should not coast on stale velocity. Re-measure paper after font/content/layout changes. Input belongs to the reader, not the room.

The close control stays reachable, has an accessible name and visible keyboard focus, and does not cover text. Keep focus in the reading dialog; return it to the invoking control when appropriate. Test short/long content, top/bottom limits, repeated opening, resize and font loading.

## Finale Eye is a separate short action

Eye raises the letter from below while holding the current finale camera pose. It opens at the top, without replaying the gift, ribbon, envelope or sitting sequence. Closing lowers the letter below the screen, restores finale controls and resumes the held camera cycle.

The existing timings are approximately 0.5 s up and 0.55 s down. Ignore repeated taps during transitions. Replay, unlike Eye, resets the entire run including reader position, hidden hand poses, initial camera, props, ribbon and trigger.

## Handoff and acceptance

Review motion in a recording as well as stills: warming, reaching, grip, lift, ribbon, lid, envelope, paper transition, scroll, first close, ending and Eye re-open. Check pause/hidden tab/replay at transitions and reduced motion. Report contact tolerances, visible defects and renderer/device limits honestly. Passing checks does not approve anatomy, timing or visual appeal.
