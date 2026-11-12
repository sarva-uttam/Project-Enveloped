# Decision history

## Authority

Owner instructions in the project conversation are the authority for this baseline. Later explicit owner decisions supersede earlier proposals. Update the affected specification and this history when scope changes.

## 12 November 2026 — planning baseline

The owner authorised publishing all discussed and approved decisions to the private Big-Project-2026 repository, adding Claude instructions and preparing graphics comparison.

### Approved direction

- Mobile interface for the application, customer/owner screens and guest webpages.
- Owner-created prepared catalogue designs with public sample previews.
- Directed camera movement and guest taps.
- First-person hands as the leading actor.
- Diva-2026 as a reference.
- Customer palette gallery, collection music or uploaded music.
- Owner control over objects and scene details.
- Owner-approved top-down plan per design and optional custom sketch reference.
- Custom layout enquiry with owner feasibility/quote review.
- One event per order.
- Sole owner-admin, customer accounts and private My invitations previews/comments.
- Manual deposit and balance verification with explicit owner release.
- Separate payment, production and delivery status.
- Customer-visible completed-step count and Not started/In progress/Completed/Reworking labels.
- Consolidated change requests, rework impact review and customer acceptance of additional charges.
- One-hour fresh-order edit window in principle.
- Six requested languages.
- Three/six/twelve-month hosting choices and an invitation recording requirement.
- Samsung S24 Ultra for initial physical testing.

### Provisional commercial baseline

MUR 2,900 Essential, MUR 4,900 Personal with 50 links, Signature from MUR 9,900, 30% deposit and provisional MUR 60 additional link. Revision counts and service times remain working values pending final business publication.

### Open details

See OPEN-DECISIONS.md. In particular the graphics choice, exact production checklist labels, early-production edit cutoff, language coverage, hosting mapping and recording specification remain open.

### Implementation state

Stage 0 planning package is published by this task. No application code existed at inspection. Stage 1 graphics comparison is the next authorised implementation with owner review before progression.

### Source assessment

The two supplied DeepSeek planning responses were reviewed. Their component-first approach informs the stage plan. Their free-navigation suggestion, blanket rebuild assumption, delayed release controls and mixed status list were corrected by the owner discussion.

Backend/vendor recommendations, unsupported legal claims and arbitrary performance limits were not adopted as binding rules. The original complete owner 40-rule list remains to be supplied for exact reconciliation.

## 12 November 2026 — Stage 1 graphics comparison implemented, awaiting owner review

Factual status. No new product rule is approved by this entry.

- Branch `feature/graphics-comparison` contains the comparison page, development route, unit and browser checks, and [the review report](reviews/GRAPHICS-COMPARISON.md).
- Reversible technical choices made locally: Vite 8.3.5 + TypeScript 7.0.2 + three.js 0.187.0, vitest and playwright-core (the same toolchain as Diva-2026), pinned in `package-lock.json`. No services, subscriptions or paid assets.
- Three treatments built over one shared room, prop, camera route, hand action, text and viewport: pixel, soft 3D and detailed 3D.
- Diva-2026's rigged first-person arms (mesh and solver) are reused as labelled placeholders; provenance in [ASSETS.md](ASSETS.md). Music is synthesised in code.
- Checks: typecheck, build, 17 unit tests and 16 browser lifecycle checks pass on desktop headless Chromium with an emulated S24 Ultra viewport. All timings are from a software renderer.
- Pending: Samsung S24 Ultra measurement, owner selection of the visual treatment and hand-quality direction. Not merged, not deployed.
