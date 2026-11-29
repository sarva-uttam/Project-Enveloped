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

## Browser verification and corrections (29 November 2026, after 1fad9be)

Environment: WSL2 Linux, Node 24.20, headless desktop Chromium (playwright-core 1.64.1), Vite dev server on port 5190, emulated viewports 360 × 740, 384 × 832, 412 × 915, 1280 × 720, 1366 × 768 and 1920 × 1080. No physical phones, Safari or WebKit (WebKit cannot start here).

Faults found in 1fad9be and fixed:

- **First tap still lost before the impact.** The pin kept the button under the finger, but the button's own 0.09 s transform transition animated that pin. For 90 ms the button sat 344 px lower and slid back up, so a normal tap released over empty space and the click never reached the link (it failed at 400, 900 and 1500 ms with mouse and touch). The pinned button now has no transition (`src/hero-v7/opening.ts`). After release it still glides into its place as before.
- **Repeated-chip check still failing (2 checks).** The keyboard check just before it moves the real last chip into view, which leaves every repeated chip off screen, so the revised helper found nothing. The check now drags the row (a real visitor action tracked by the controller) until a repeated chip is under the pointer, then taps it. Its assertions are unchanged.
- **Phone overflow on /templates (360 and 384 px).** Concept cards now show their occasion, and "concept·Grandparents’ Day" had no break point, so it was wider than the card column. Break points added at the separator; the card text column can no longer outgrow the card.
- **Enquiry heading lost the word "concept".** It now reads "Ask about the One Small Question concept". The detail page's main button says "Ask about this concept", the same as its sticky bar, so long names do not wrap onto two lines.
- **Copy that did not match the artwork (19 sentences).** Rings on the anniversary table (the cover shows glasses, cake and roses); a burgundy envelope (it is red); a cream box (the gender-reveal box has a pink-and-blue ribbon); a journal (it is a notebook and a sealed letter); a travel journal (it is an open book); the Ganesh cover described as a home shrine; envelopes and letters on the new-job, milestone-birthday and congratulations covers described as cards. Friendship Day and Game Night both used a game-piece move, so Friendship Day now saves a seat with a filled mug.
- **Test expectations** that used the old occasion-name titles were updated to the new names. Each still checks the same thing (title names the design once; the enquiry says it is a concept).

Results on the final code:

| Check | Result |
| --- | --- |
| Typecheck · unit tests · production build | Pass · 36 / 36 · pass |
| `e2e/usability-review.mjs` (extended) | 20 / 20: first press by mouse and touch at 400, 900, 1500, 2800 and 5000 ms; instant press before impact; Back to settled hero; held touch (raw touch events); keyboard Enter at 600 and 2800 ms; held mouse press; every chip ≤ 328 px at 360; concept detail title, proposed-experience heading and not-built notice |
| `e2e/home-hero.mjs` | 37 / 37 (the "press before impact" line is now a pass/fail check instead of a recorded limitation). Layout shift during the cascade: 0.162 at 360, 0.110 at 384, 0.098 at 412 |
| `e2e/hero-opening.mjs` (approved f7ebc16 suite) | 85 / 85 on the final code. One earlier run of 3 failed "sparks and button reaction in the same frame" (frames 158 vs 159): that frame was sampled at t = 1.6000000000030 s, essentially the exact impact time, when the button tilt is still zero. It comes from approved timing code that no commit changed. It is intermittent and was not altered, because fixing it would change the choreography |
| `e2e/integrated-review.mjs` | 79 / 79 |
| Christmas Magic runtime | 0 lines changed against main |

Screenshots: `docs/evidence/usability-review-2026-11-29/screens/` (27 views, including `360x740-marquee-short-labels.png`), `usability/holi-detail.png`.

## Earlier verification note from 1fad9be (superseded by the section above)


- Typecheck: pass.
- Unit tests: 36/36 pass; the obsolete no-design-titles assertion is replaced with distinct-title, selling-point, journey and concept-honesty coverage for all 53 designs.
- Production build: pass.
- Downloaded current catalogue derivatives and verified Git blob hashes against the source branch for local asset tests.
- Added e2e/usability-review.mjs: native mouse/touch first activation before/during/after impact, held press, chip width and concept detail wording. Run it with the dev server running.
- Browser execution: BLOCKED before the first check. Chromium executable is missing and the official browser download returns a network denial. No current browser counts, screenshots, Safari or real-device results are claimed. Prior browser counts in CATALOGUE-REVIEW.md refer to 410f7fe, not this change.

## Still pending

Run node e2e/usability-review.mjs, node e2e/home-hero.mjs, node e2e/hero-opening.mjs and node e2e/integrated-review.mjs in an environment with Playwright Chromium installed. Visually review the new copy and navigation. The homepage layout-shift measurements remain documented, not silently accepted as a stability pass. Publication inputs stay deferred under Package 7.

