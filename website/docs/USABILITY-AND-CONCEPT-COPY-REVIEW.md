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


## Second follow-up — review candidate (29 November 2026, after 5233ae1)

Same environment: headless desktop Chromium, Vite dev server on port 5190 and the production build on port 4190 for
the cascade and recording. No physical phones, Safari or WebKit.

### Intermittent impact check: a boundary sample, not an animation defect

- **What failed:** "sparks and the button reaction start in the same frame" (frames 158 vs 159), about one run in three.
- **Cause, with evidence:** the button's tilt grows from rest (3.6° peak, cubic onset over 0.12 s, ≈ 90°/s at
  contact) and is written into the transform only once it reaches 0.0005°, about 5.6 µs after contact. Chromium hands
  `performance.now()` out in 0.1 ms steps, so the entrance clock moves in 0.1 ms steps and can land exactly on the
  contact time (the failing run: t = 1.6000000000030 s). On that one frame the sparks start while the tilt is still
  zero. Eight natural runs landed 0.2–15.3 ms after contact and all showed the tilt. Posing the entrance at exactly
  1.6 s reproduces the failing frame every time. The timing code is the approved f7ebc16 code (cascade.ts differs
  only by a trailing line); no follow-up changed it.
- **Fix (check definition; choreography untouched):** outside that 5.6 µs window the check is exactly as before.
  Inside it, the button must have entered the cascade on the contact frame and be visibly tilted on the next frame.
  Three deterministic checks now cover the boundary on every run: just before contact (no sparks, button untouched),
  at contact (sparks start, button held in the cascade) and one frame after (visible tilt, sparks still running).
  This is a definition change: whether it counts as weakening is for the owner to judge.

### Concept copy reviewed against the pictures

All 53 covers were viewed beside their text this time, not only their alt text.
- **Corrected from the pictures:**
  - Anniversary: two gold rings do rest on the folded napkin; restored, after the last round removed it.
  - Thank-you: the twine ties the bouquet, not the letter.
  - Barbecue: the grill is already open.
  - Encouragement: the gateway is already open.
  - Farewell: no travel tag (it is now the note on the table).
  - Men's Day: the reveal is the sealed letter beside the gift.
  - Baby shower: a soft toy bunny.
- **Renamed to remove repeated title words** ("Little" ×5, "Welcome" ×4, "Together" ×3, and "Secret" twice side by
  side):

  | Before | After |
  | --- | --- |
  | Marigold Welcome (Ganesh Chaturthi) | Marigolds and Modak |
  | Another Round Together (Friendship Day) | A Seat Saved for You |
  | Little Adventures (Children's Day) | Adventures on the Page |
  | A Moment of Thanks (Men's Day) | Sunset by the Shore |
  | A Little Welcome (Baby shower) | A Bunny and a Bow |
  | Welcome, Little One (Newborn) | The Cradle by the Window |
  | A Little Comfort (Get well) | Breakfast in Bed |
  | The Secret Inside (Gender reveal) | Pink or Blue? |

  The five working names (Festival of Lights, Red Envelope, Moonlit Welcome, Garden Vows, Birthday Surprise) are kept.
- **Varied:**
  - one voice ("The view…", no longer mixed with "The camera…");
  - fewer selling points opening with "Let" and "Give";
  - fewer first steps opening with "Enter";
  - no repeated "new chapter" lines.
- Concept pages say "not built" once (under the badge), keep "Creative direction · proposed sequence", and the button
  panel now reads "Like this idea? Tell us you are interested, or ask for a custom design based on it."
- Names are still unchecked for trademarks and need the owner's editorial review.

### Every page checked for overflow, wrapping and overlap

New `e2e/layout-sweep.mjs` covers 120 pages × 360/384/412 px, plus the menu drawer, filter sheet, three enquiry panels
and Saved designs with entries. It checks four things:
- the page is wider than the screen;
- text spills past a box that clips it;
- a button or chip label wraps onto two lines;
- two controls overlap.

Found and fixed:
- "Enquire about Christmas Magic" needed 356 px in a 291–322 px panel. It now reads "Start an enquiry", the wording
  the site already uses; the panel heading still names Christmas Magic.
- The drawer's "Ask for a custom design" wrapped at 360 px. It now reads "Request a design", full width.
- The How it works chapter tabs broke "They are guided in" into four one-word lines at 360 px. Titles now balance
  over two lines, with slightly smaller text below 420 px.

The final sweep shows 0 faults. Excluded as intentional, with reasons in the script: rows that scroll sideways, the
closed drawer and collapsed footer groups (not visible), card hearts and fixed bars (overlays by design), and the
chapter tabs' two-line titles.

### Homepage cascade at 360, 384 and 412 px (recorded, not accepted on the owner's behalf)

`e2e/cascade-review.mjs` records each layout shift and what moved. Frames are in `cascade/`.

| Width | Production build total | The cascade itself | Other shifts |
| --- | --- | --- | --- |
| 360 × 740 | 0.147 | 0.114 (Browse templates 243 → 567 px) | 0.033: a headline line re-wraps when the Fraunces font replaces the fallback |
| 384 × 832 | 0.096 | 0.096 (252 → 596 px), the same as the approved prototype | none |
| 412 × 915 | 0.086 | 0.086 (263 → 630 px) | none |

- The higher homepage figures reported earlier (0.11 at 384) came from the dev server, which injects CSS after the
  first paint (a 16 px body shift). That shift does not happen in the production build.
- **Open concern:** at 360 px the cascade alone is above the 0.1 guideline. That is inherent to the approved effect at
  that width: the same distance moves a larger share of a shorter screen. It was left unchanged.
- The font-swap shift depends on the fallback font. This machine has DejaVu Serif; the fallback's metrics are tuned
  for Georgia/Noto Serif, which phones use. Measure it on a real phone before judging it.

### Recording and screenshots

- `recording/384x832-review-candidate.webm`: 22.5 s of video against 22.6 s of wall-clock time, so normal speed.
  Recorded from the production build, software rendered. It shows:
  - the automatic entrance, impact and settle;
  - the first letter cycle;
  - Browse templates and the catalogue;
  - the Holi concept page and its enquiry panel.
- `marks.json` lists what happens when.
- `screens/` holds 27 refreshed views.

### Results on the final code

| Check | Result |
| --- | --- |
| Typecheck · unit tests · production build | Pass · 36 / 36 · pass |
| `e2e/usability-review.mjs` | 20 / 20 |
| `e2e/home-hero.mjs` | 37 / 37 |
| `e2e/hero-opening.mjs` (approved suite + 3 boundary checks) | 88 / 88 |
| `e2e/integrated-review.mjs` | 79 / 79 |
| `e2e/layout-sweep.mjs` | 0 faults (120 pages × 3 sizes + 6 open states) |
| Christmas Magic runtime | 0 lines changed against main |
