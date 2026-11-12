# Claude Code instructions

## Read before implementation

Read README.md, docs/PRODUCT.md, docs/PRICING-PAYMENTS.md, docs/PRODUCTION-REVIEW.md, docs/DEVELOPMENT.md and docs/OPEN-DECISIONS.md. The current executable task is docs/stages/01-GRAPHICS-COMPARISON.md.

This root file uses Claude Code's conventional uppercase filename. Keep a single authoritative instruction file.

The owner directs product scope and art. Explicit later owner decisions supersede these documents. Record an approved change in the relevant document and decision history.

## Current stage and review boundary

Implement only the graphics comparison and its small shared interaction scene. Finish the working implementation, appropriate checks and review evidence, then stop for owner selection. Do not advance into catalogue, accounts, payments, survey or RSVP during this stage.

The graphics treatments and example test-room layout in the stage brief are a comparison proposal authorised for exploration. The owner selects the final visual standard.

## Product rules

- Build every interface around mobile use, including customer pages, owner admin, previews and guest invitations.
- The browser implementation comes first. App packaging is a later stage with native requirements to assess.
- Camera direction belongs to the owner. Guests tap at scripted interaction beats. Free movement, drag-to-look and joystick controls require a new owner decision.
- First-person hands lead the journey. Inspect Diva-2026's reference behaviour before selecting an implementation.
- Customers choose approved palettes and music, enter their event details, and may upload music.
- Customers cannot edit objects or scene details.
- Each catalogue design has an owner-approved top-down floor plan.
- An optional customer sketch is a top-down production reference. The owner reviews feasibility, camera movement, price and delivery implications.
- Owner-created designs define available options. Keep a design's identity and supported configuration explicit.
- One event per order.
- Only Uttam Torry is the administrator at launch.

## Scope and authority

Separate approved requirements, provisional business values and unresolved decisions. Never turn an open question or a DeepSeek recommendation into an approved rule.

The visible seven-step production counter is approved. Its precise seven labels are still a proposed list. The one-hour edit window is approved in principle, but its interaction with early production remains open.

The tentative catalogue of 14 occasions is a planning shortlist. Festival dates and final launch designs need confirmation.

## Work habits

- Inspect the repository and existing instructions first. Preserve unrelated work.
- Prefer small, readable modules and explicit state over a universal scene generator.
- Use approved references to build the relevant behaviour. Inspect before copying or rebuilding prior work.
- Centralise customer text, timings, palette slots and design configuration.
- Keep runtime invitation data separate from template source and approved template version.
- Separate shared mechanisms from design-specific geometry, assets and camera choreography.
- Use placeholders only to prove a mechanism. Label placeholder graphics and hands honestly.
- Settle technical details locally when reversible. Ask the owner about business or creative decisions that affect scope.
- Avoid adding services, subscriptions, paid assets or commercial integrations without owner approval.
- Keep secrets, customer data and payment receipts out of Git.
- Keep implementation controls and diagnostic overlays on development routes.

## Testing and evidence

- Typecheck and build the implementation. Run existing relevant checks and add tests only for meaningful regressions or required behaviour.
- Compare treatments with identical scene layout, camera, action and viewport.
- Document actual device, browser, viewport, render settings and measurement method.
- Measure rather than promise a frame rate. Separate software-rendered timings from physical-phone results.
- If a phone is unavailable, complete desktop/emulated checks and report physical verification as pending.
- Verify pause/resume, hidden-tab handling, replay, resize and repeated taps for the implemented scene.
- Treat visual acceptance as an owner decision independent of passing tests.
- Do not loosen an assertion to hide an unexplained failure.
- Report failures, skipped checks, inferred measurements and asset limitations.
- Avoid universal pixel-ratio, texture-size or reuse-percentage rules. Tune the scene after measurement.

## Later backend invariants

These apply when the relevant stage is authorised.

- Enforce customer ownership and allowed field changes on the server.
- Customer access to an order must never permit changing price, payment verification, owner permissions or release state.
- Owner identity comes from trusted server-managed authorisation. A browser variable or editable profile role cannot confer admin powers.
- Keep payment, production and delivery status separate.
- Prices and accepted extras are frozen per order with an auditable revision.
- Receipt submission is pending evidence. Only the owner confirms actual receipt of funds.
- Begin production after deposit verification and complete required information.
- Release requires the appropriate approved invitation version, verified full payment and explicit owner action.
- Check release permission for guest pages, configuration, media and RSVP endpoints. A hidden button is insufficient.
- Keep private preview assets and receipts access-controlled.
- Record important actions, version approvals, payment confirmations and change requests.
- Make retries safe against duplicate orders, payments and RSVPs.
- Verify current service capabilities and security decisions against official documentation before implementation.

## Git and handoff

Work in sarva-uttam/Big-Project-2026. Create a focused implementation branch such as feature/graphics-comparison after checking local and remote state. Keep the repo private. Preserve the completed Diva reference.

Create reviewable commits. Pushing task work to the private repository is authorised by the owner. Merging a stage and publishing a new application deployment require the owner's stage decision.

At each review boundary report what changed, how to run it, exact review views, evidence, checks, limitations, branch and commit, and whether work was pushed or deployed. Update docs/DECISIONS.md with the factual stage status.
