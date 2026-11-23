# Phase 5 — Presentation, controls, music and responses

## Screen plan before implementation

Create a separate annotated screen plan for opening, journey/action, reading and finale. Use the supplied frame and button references. Placement markings are annotations, not final button colours. Confirm safe areas, touch targets, reading clearance and narrow/short screen behaviour.

The Christmas stationery palette is evergreen, cranberry, gold and ivory. The scene remains Crisp Pixel; the frame and smooth circular medallions follow the supplied stationery art style.

## Frame and controls

The frame is a separate component. Its centre is truly transparent; remove stray centre pixels without erasing intended ornaments. Preserve corner/star/holly proportions when adapting aspect ratio and repeat only suitable edge strips. Decorative layers do not intercept scene taps.

| State | Frame | Controls |
|---|---|---|
| Before Play | Visible; room lightly dimmed if configured | Disabled Eye left, larger active Play centre, disabled RSVP right |
| Journey/exploration/action | Hidden | Pause top-left; Sound and Share top-right; navigation switch below Pause only while navigating |
| Reading and letter transitions | Hidden | Matching × at top-right; other controls step aside |
| Finale | Visible | Eye left, larger Replay centre, RSVP right; Sound and Share inside frame; no Pause/navigation switch |

Rows follow the owner’s lower-middle screen plan. Use responsive spacing that does not cover important action or collide with the frame. Preserve fine gold flourishes without making them a second heavy frame.

Play/Replay reference size is 90 px; Eye/RSVP remain smaller. The reader × is a 48 px medallion. Use gold rim, cranberry ring, evergreen face and ivory symbol; disabled controls use silver styling. Icons have accessible names despite no visible labels. Provide visible focus and comfortable touch targets.

Pause freezes camera, hands, props, particles, paper motion and audio, and clears held input. Resume continues from the paused state without elapsed-time jumps. Replay safely resets all state once even with repeated taps.

Share uses the configured released public URL. The demo currently falls back to its own address with development settings removed. Validate native share plus a useful copy fallback; do not distribute localhost as a client link.

## Music

Implemented at the inspected Christmas head:
- One supplied track starts from the Play gesture at 25% volume and loops.
- Sound mutes/unmutes and remembers that preference locally.
- Pause and hidden tabs pause playback; resume continues from the same point.
- Replay restarts the track.
- Load/play failure does not block the invitation; Sound becomes unavailable.

Latest requested refinement, **not yet verified implemented**:
- Fade in smoothly at the start instead of starting abruptly.
- Reduce the soundtrack to 50% or less of its normal configured level once the invitation reaches reading, and keep a calm background level afterward.
- Keep timings/levels configurable; e.g. a normal 25% level becomes 12.5% when halved. “50%” must not accidentally make a 25% track louder.
- Muting overrides fades. Pause, hidden tabs, replay and interrupted transitions must not leave stale competing volume animations.

Inspect current code and obtain an owner decision if the exact ducking moment needs changing. Source/permission records must cover commercial use of the supplied track before release.

## Response card and WhatsApp

The working WhatsApp adapter asks for name, attending/not attending and party size when attending. It opens a prefilled message to the configured host; the guest presses Send in WhatsApp. The webpage neither sends that reply itself nor stores it, and must not claim success merely because WhatsApp opened.

Do not hardcode the owner’s personal number into a reusable template or general documentation. Use a host-configured international destination. Validate the destination and required fields; if absent, show that responding is not configured.

The latest owner direction extends this into a small configurable response card:
- A discreet business logo at the top.
- Editable heading and introduction suitable for invitations or wishes.
- Client-selected fields, response choices and optional message.
- A default invitation preset: name, attending/declining, conditional party size and optional note.
- A wish/message preset: name and message, with attendance fields hidden.
- Optional deadline and host-set party allowance when relevant.

These presets are requirements for the next refinement, not verified features at `e23dcce`. Keep field selection in explicit configuration; an unrestricted form builder is unnecessary.

Use warm guest wording such as “Will you join us?” for an invitation. The invitation itself leads with event/host details; its response request can sit near the bottom. “RSVP” can remain the control’s accessible name. This is a design choice, not a rule that the word is forbidden as a form heading.

Clients will eventually choose **WhatsApp** or **built-in form with storage** in the survey. The latter is deferred. Do not add a database, host dashboard or fake “saved” message while implementing WhatsApp. Stored responses require separate privacy, access, duplication, editing and retention decisions.

## Branding and ornament — latest owner direction

Use the selected logo direction from concepts 09 and 20: the emblem and wordmark are stacked, emblem above wordmark, rather than on one line. Keep branding discreet. Use the supplied selected artwork as authority; do not reconstruct exact geometry or typography from a textual description.

Use consistent small placements on appropriate opening/finale stationery, the letter footer and response card; avoid duplicate marks and avoid overlaying the moving action. Maintain legibility and safe margins. Final reusable vector/master assets, dimensions and exact reference-to-design mapping still need recording.

The owner selected ornamental details by annotated coordinates. Preserve and name the supplied selections when assets are available. Coordinates alone are not a reproducible asset specification. Use light borders/dividers and restrained curls consistent with the frame, with no competing second border around the whole scene.

Brand placement, response-card customisation and music fades were put on hold during logo exploration and then authorised to resume. They are still pending implementation verification in the inspected repository.

## Handoff and checks

Exercise all states, disabled controls, keyboard focus, repeated taps, reader transitions, Eye/Replay distinction, music mute/pause/failure and exact WhatsApp payload. Test multiple portrait sizes and a wide view. Old checks expecting disabled Sound or a development RSVP sample must be updated for the implemented behaviour.

Provide state screenshots and one stable recording after final changes. Separate visual review from automated checks and real-device results.
