# Current state — 23 November 2026

## Inspection baseline

Remote `main` was inspected at `fe3d8b356c60ec26209b49c46b40a3bdd4719cce`. It contains the original planning documentation rather than the working application. The Christmas experiment was inspected at `e23dcced6835dcc5b181552df295232a6b7589bb`.

This document reconciles repository records with the owner’s later conversation. It is not a fresh runtime or physical-device test. Do not mistake reported checks from earlier commits for checks run during this documentation update.

## Implementation and requirements

| Area | Current status | Qualification |
|---|---|---|
| Eight-reference environment | Successful for its experiment | Adaptation using existing furniture/decorations; no blanket component or production approval |
| Exploration/planning | Developed in environment work | Controls, boundaries, pose capture and marker/trigger are part of the workflow |
| Directed journey | Implemented in Christmas demo | Guided default, manual switch and safe route rejoin; owner visual review still matters |
| Hand component | Built/refined separately and reused | Neutral defaults; authored clips, not tracked reconstruction or general physics |
| Christmas main action | Implemented end to end | Remaining visual/contact defects below |
| Frame and medallions | Implemented | Frame opening/finale only; 90 px Play/Replay and matching 48 px reader close |
| Whole-letter reader | Implemented | Larger text; first close diagonal-left; finale Eye raises/lowers without replay |
| Music | Implemented: 25%, 2 s fade-in, 12.5% from reading (1.5 s), mute/pause/tab/replay | Commercial rights unresolved; not listened to |
| WhatsApp response | Implemented | Guest sends manually; no stored responses or host dashboard |
| Configurable response card | Implemented (28854e2) | Invitation/wish presets; guest allowance 20 is an unconfirmed demo setting |
| Branding/selected ornament | Implemented (28854e2) | Stacked emblem/wordmark redrawn from the concept board; final brand assets not supplied |
| Built-in response storage | Deferred | Future client survey choice; no backend implementation claimed |
| Physical-phone validation | Pending | Desktop emulation/software rendering does not replace it |
| Saved template package | Merged into `main` as templates/christmas-magic | Preserved development template; not visual or release approval |
| Public website (showroom) | Complete local-review candidate on `review/integrated-public-website` (draft PR #21), updated 29 Nov 2026 | Approved hero v7 r2 (f7ebc16) on the homepage, approved brand assets, Christmas Magic Ready to personalise, 53 approved concept covers as Design concepts across all 54 occasions. Browser-emulated checks only; physical phones, Safari/WebKit, contact/form details, legal review and visual acceptance pending. See website/docs/CATALOGUE-REVIEW.md. Not merged or deployed |
| Account studio | Review interface on `review/account-studio` (stacked on PR #21), 29 Nov 2026; not approved | Production view shows real device-saved designs and honest empty states; sample-data demonstration on the development server only. No sign-in, storage, uploads or project system: see ACCOUNT-BACKEND-REQUIREMENTS.md |
| Public deployment | Pending | No deployment/production approval inferred |

## Source and evidence

- **Canonical package:** [templates/christmas-magic](../../templates/christmas-magic/README.md), copied from `experiment/christmas-main-action` at 28854e2 (tag `checkpoint/christmas-main-action-28854e2`). Its README lists the checks run on the package itself.
- `feature/merry-christmas-visual-refinement` (fc88fde) is an alternative experiment for the separate Merry Christmas route; not included.

- [Christmas branch](https://github.com/sarva-uttam/Big-Project-2026/tree/experiment/christmas-main-action)
- [Main-action review record](https://github.com/sarva-uttam/Big-Project-2026/blob/e23dcced6835dcc5b181552df295232a6b7589bb/docs/experiments/christmas-action/README.md)
- [Step 5 presentation review](https://github.com/sarva-uttam/Big-Project-2026/blob/e23dcced6835dcc5b181552df295232a6b7589bb/docs/experiments/christmas-action/step5/REVIEW.md)
- [Later refinement and Step 7 follow-up](https://github.com/sarva-uttam/Big-Project-2026/blob/e23dcced6835dcc5b181552df295232a6b7589bb/docs/experiments/christmas-action/step6/REVIEW.md)
- [Music/WhatsApp implementation commit](https://github.com/sarva-uttam/Big-Project-2026/commit/e23dcced6835dcc5b181552df295232a6b7589bb)

Some early sections of the experimental README describe superseded choreography. Read its revision notices and later records before copying a requirement. Later “Step 6/7/8” report names are refinements inside the six-phase workflow, not the current phase numbering.

## Known defects and release work

- Gift art remains a plain brown box despite the requested distinctive Christmas gift.
- Warming wrist deformation improved from roughly half to 81% of rest cross-section; remaining narrowing is visible quality debt.
- The refinement record reports up to about 6 mm of off-screen overlap during lid set-down; the wrist pose there remains approximate.
- The loose ribbon follows authored animation without collision.
- Physical-phone performance, native sharing and real-device WhatsApp/audio behaviour remain unverified.
- Two older Step 5 expectations on the experiment branch still describe disabled Sound and the development RSVP sample; the package uses its own smoke and Step 5 checks instead.
- The supplied music’s commercial rights, production host/contact configuration and real public share URL need resolution.

The owner moved ahead with presentation despite open Phase 4 design flaws. This did not turn those flaws into accepted production quality.

## Historical checks — not rerun here

The refinement record reports 149 unit tests, 35 Step 5 browser checks, 45 Step 4 checks and 21 refinement checks at their stated commits. Step 7 reran the unit suite and Step 5 checks, not every earlier suite. The music/WhatsApp report describes three added unit tests, focused browser checks, typecheck and review build; it explicitly notes stale Step 5 checks.

Keep each result tied to its actual revision, method and limitations. Do not add historical counts together into a new “all pass” claim.

## Next sequence

1. Finish the narrowly scoped requested Phase 5 changes and confirm selected brand assets.
2. Resolve or explicitly review the remaining Phase 4 defects.
3. Update affected checks and record the final integrated experience once.
4. Complete Phase 6 device, rights, configuration and release checks.
5. Request the owner’s deployment decision with a concrete candidate.
