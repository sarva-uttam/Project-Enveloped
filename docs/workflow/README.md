# The six-phase template production workflow

This is the repeatable method for making a 3DWII template. “Step” and “phase” mean the same thing here. There are six phases; later Christmas refinement reports called “Step 6”, “Step 7” and “Step 8” are historical iteration names, not additional phases.

## Start with a brief

Collect occasion or wish, audience, wording, supported language, target devices, main reference, floor plan, intended journey, main action, invitation design, frame/control references, brand assets, audio and response method. Use the [production brief](../briefs/TEMPLATE-PRODUCTION-BRIEF.md).

Missing event names can be clearly labelled sample content. Missing creative direction must be recorded as an assumption rather than silently becoming an approved design. A floor plan establishes placement and movement; reference images establish appearance. Neither alone specifies every height, dimension or action.

## Produce in this order

| Phase | Required inputs | Reviewable output |
|---|---|---|
| [1 — Initial environment](01-INITIAL-ENVIRONMENT.md) | Main visual reference and initial plan | Coherent first 3D environment |
| [2 — Complete and explore](02-COMPLETE-AND-EXPLORE.md) | Additional consistent views, spatial plan | Complete space, boundaries, exploration, captured planning poses |
| [3 — Directed journey](03-DIRECTED-JOURNEY.md) | Owner recordings, ordered poses, route and viewing instructions | Directed route and safe guided/manual switching |
| [4 — Main scenario](04-MAIN-SCENARIO.md) | Owner-authored action and prop references | Continuous action, invitation reveal, reading and ending |
| [5 — Presentation and functions](05-PRESENTATION-AND-FUNCTIONS.md) | Screen placement plan, frame, controls, branding, audio, response settings | Complete opening, active and finale experience |
| [6 — Deployment](06-DEPLOYMENT.md) | Reviewed integrated version and release configuration | Owner-approved release, public link, live verification and rollback |

Work may return to an earlier phase when a later camera view reveals a construction fault. Identify the affected phase and fix the actual cause. Do not rename every refinement as a new production phase.

## Reviews and handoffs

At each handoff retain the source brief, reference inventory, assumptions, configuration, relevant screenshots, short recording where motion matters, checks, open defects and branch/commit. Large recordings and private source footage stay outside Git with a documented location. Preserve the exact owner prompt when practical.

Use explicit status language: requested, implemented, checked, awaiting owner review, accepted for the stated experiment, or released. Approval of one experiment is not approval of every prop, the whole template or deployment. A phase can be developed while specific visual defects remain open; do not hide that debt.

A recoverable commit/tag precedes substantial changes. Inspect branches/worktrees before editing. Preserve unrelated work and experimental references. Review builds keep development panels separate from the guest experience.

## Reuse and limits

Shared systems include the viewer, time/pause lifecycle, camera controllers, trigger mechanism, hand rig, contact targets, paper reader, controls, audio and response adapter. Template-specific assets include the room, floor plan, route, action timing, prop dimensions, ornaments and supported styles.

The hand rig is universal in styling: neutral defaults, adjustable skin and sleeves, and theme styling supplied by the template. Two video references informed authored clips; they did not create motion capture or a hand-physics system that can automatically perform every future task. Each new object/action needs suitable targets, poses and validation.

For an order using an accepted template, change client content and supported configuration rather than forking the runtime. Capture the exact template version and configuration for review and release. Different choreography, unsupported layouts or new props require an explicit development scope.

## Efficient implementation

Read the current state and affected files first. Reuse working components and focus the change. Avoid repeated repository scans, unnecessary mesh rebuilds, unrelated refactors, verbose logs and simultaneous recording/check jobs competing for one renderer. Resolve blocking failures before generating final evidence.

Run focused checks while iterating, then relevant final regression checks once on stable code. Repeat only what a later change affects. Never save time by omitting a required check, weakening an unexplained failure or claiming unperformed review. Keep updates and final handoffs concise and factual.

## Current example

The eight-reference Christmas environment succeeded as an adaptation using existing furniture and decorations. Its main action and presentation now run on the experiment branch, with remaining limitations. See [current state](../project/CURRENT-STATE.md). Deployment is still pending.
