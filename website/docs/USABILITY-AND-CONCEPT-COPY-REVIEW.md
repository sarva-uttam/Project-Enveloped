# Usability and concept-copy follow-up — 29 November 2026

Implements the owner's approval of the review recommendations, including individual selling points and proposed experiences for all 53 concepts. Artwork, catalogue URLs and hero choreography remain unchanged. No merge or deployment.

## What changed

- Before-impact pointer presses retain the pressed block's actual screen position when settling adds layout space. Position is held through pointer-up and native click dispatch, including long presses; release listeners and timers are cleaned up on navigation. This addresses the cause of the lost first Browse tap without changing the animation timeline.
- Marquee uses Ready / Concept / Custom and the compact Chinese New Year label; accessible link names retain full occasion/status. CSS bounds chips to the viewport. Cards/details retain Design concept.
- All 53 concepts have distinct display names, selling points and three-part proposed journeys. The five existing working names remain. Copy is original, not copied from another invitation business; names have not been checked for trademark availability. Each page explicitly identifies the sequence as a creative direction subject to design/feasibility review, and retains the not-built/not-orderable notice.
- Removed internal hosting setup wording from the guest note. One week with dates agreed in the quote remains. The proposed activation-date rule remains in the visibly draft policy; no new hosting-start decision is inferred.
- Fixed-date Coming up selection and current featured set remain. General-message designs remain wishes only; the informational Account page and approved footer signature remain. Existing quick/detailed enquiry wording is retained under the owner's current approval.

## Three older marquee failures

The old helper required a duplicate chip to be wholly inside both edge margins, then manually changed the CSS track transform without updating the controller offset. A perfectly tappable partially visible clone could fail that helper; resuming motion could immediately undo the artificial positioning. The helper now finds a real visible 44px hit region on a clone, verifies elementFromPoint against that exact link, and leaves track positioning to the controller. Drag, pause and navigation assertions remain. This is an explained test correction, not a claim of a new browser pass.

## Verification at this follow-up

- Typecheck: pass.
- Unit tests: 36/36 pass; the obsolete no-design-titles assertion is replaced with distinct-title, selling-point, journey and concept-honesty coverage for all 53 designs.
- Production build: pass.
- Downloaded current catalogue derivatives and verified Git blob hashes against the source branch for local asset tests.
- Added e2e/usability-review.mjs: native mouse/touch first activation before/during/after impact, held press, chip width and concept detail wording. Run it with the dev server running.
- Browser execution: BLOCKED before the first check. Chromium executable is missing and the official browser download returns a network denial. No current browser counts, screenshots, Safari or real-device results are claimed. Prior browser counts in CATALOGUE-REVIEW.md refer to 410f7fe, not this change.

## Still pending

Run node e2e/usability-review.mjs, node e2e/home-hero.mjs, node e2e/hero-opening.mjs and node e2e/integrated-review.mjs in an environment with Playwright Chromium installed. Visually review the new copy and navigation. The homepage layout-shift measurements remain documented, not silently accepted as a stability pass. Publication inputs stay deferred under Package 7.

