# Stage 1 — graphics comparison

> Historical comparison brief retained from 12 November 2026. It is not the current next task. See [current state](../../project/CURRENT-STATE.md) and [the six-phase workflow](../../workflow/README.md). Its stage number belongs to the platform roadmap.


## Goal

Give the owner a fair working comparison of visual quality and mobile cost before selecting the new product's rendering style.

## Setup and scope

Inspect the current branch, root instructions and relevant Diva-2026 reference source first. Create a focused graphics-comparison branch. Add the smallest suitable local browser scaffold, pinned dependencies, scripts and run instructions. State the tooling choice.

Build one comparison page with three selectable treatments:

1. Crisp pixel styling inspired by the completed Diwali project.
2. Smooth stylised 3D with soft shapes and stepped lighting.
3. More detailed stylised 3D with richer textures, materials and lighting.

These are comparison candidates. The owner chooses after review.

Use the same simple room, entrance, table, prop, hand action, camera keyframes, text and viewport for all three. Materials, lighting and appropriate geometry detail can differ to demonstrate the treatment. Explain those differences in measurements.

## Scene

The camera starts at an entrance, moves along an authored route to the table, pauses for a tap, then the hands pick up the prop and reveal sample invitation details. Include place/release if it can be demonstrated cleanly with this small setup.

Use a neutral test object or suitable existing reference object. Mark all placeholder assets. Work toward the best useful appearance within a small scene. Final production-hand approval is a separate visual decision.

Guests tap at action beats. Camera control remains scripted. Diagnostic orbit controls can exist only in a clearly separate inspection mode.

## Minimum shared configuration

Include template ID/version, treatment ID, allowed palette definitions, sample invitation text and music selection. Expose supported fields only. The same configuration concept will later carry customer selections.

Offer two approved-for-comparison palettes and a controlled audio sample with documented source. Palette changes should update intended materials without rebuilding the world. Begin audio from an intentional gesture.

## Lifecycle and mobile behaviour

Provide loading/progress, an actionable failure state, pause/resume, mute, restart and reduced-motion handling. Keep touch targets usable and text legible. Handle browser resize, tab backgrounding and asset disposal.

A replay resets prop ownership and hand/camera state. Repeated taps must not duplicate pickup or reveal. Contact should read clearly at the closest view. Inspect the lamp-carry reference for consistent hand support and ownership continuity.

## Owner review

Provide a URL or localhost route with a treatment selector and repeatable view/action presets. Report actual setup commands.

Capture the same opening, interaction and reveal views for all treatments. Include performance context, draw calls, triangles, loading asset bytes and observed frame pacing where measurable. Report physical phone results only after they are actually observed.

Measure on the owner Samsung S24 Ultra through a review handoff. If access is unavailable, complete automated/emulated work and provide exact phone-review steps with device validation pending.

Include checks for config variation, interaction continuity, replay, pause/background behaviour, errors and resize. Typecheck and build. Reuse established test tools where appropriate.

## Deliverable and stopping point

- Working mobile comparison page and source.
- Accurate README setup instructions.
- Config sample and brief module map.
- docs/reviews/GRAPHICS-COMPARISON.md with screenshots/paths, settings, measurements, limitations and pending checks.
- Focused commit and private branch push.
- Owner review request selecting the visual treatment and hand quality direction.

Stop after this stage. Catalogue, production accounts and customer payments need their own approved stages.
