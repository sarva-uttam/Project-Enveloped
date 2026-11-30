# Integrated website review — 27 November 2026

The existing open PRs #20, #12, #13 and #6 were merged with owner authorization. This website integrates showroom source f8ac4d22ba6fce2aae69f657a33a78007e98e44d with the approved preparation assets and decisions on main. It is a review implementation, not deployment or final visual acceptance.

## Included

- Approved v7-r2 automatic envelope entrance, impact, falling cascade and rotating letter-video playlist on the actual homepage.
- Approved stacked envelope logo, favicon assets, social preview and Christmas Magic illustrated cover.
- Expanded occasions, grouped annual celebrations before personal occasions; honest concept/empty states; a small upcoming fixed-date list.
- Separate quick and detailed Google Forms settings, preferred discussion platforms and official email wording. No contact values have been invented.
- Draft service and refund policies reflecting 40% deposit, 60% completion payment, one included revision round and one week of hosting, subject to the documented details still required before publication.
- Existing device-only saved designs and account information page. Sign-in is not implemented.

Christmas Magic's standalone runtime is unchanged. Indexing remains blocked for review.

## Verification

`npm ci`, `npm run typecheck`, `npm test` (30 tests) and `npm run build` succeeded in this workspace.

`e2e/integrated-review.mjs` provides the focused integration browser checks. They have NOT run: the installed Chromium launcher has no executable, the official browser download was denied, and the separate cloud browser could not reach workspace localhost. Existing prototype evidence documents previous runs, not this integration. Safari, real devices, video appearance, motion and layout require review.

## Review locally

From website/: run `npm ci` then `npm run dev`. Open http://127.0.0.1:5190/. On desktop, the development preview opens at 384 × 832 with a desktop switch. Production excludes this wrapper. Review a first visit in a fresh browser session; subsequent visits show the settled hero.

Check the automatic entrance, Browse/back navigation, playlist, marquee, catalogue filtering, quick/detailed enquiry choices, saved designs and policy pages. With Playwright Chromium installed, run `node e2e/integrated-review.mjs` while the dev server runs.

## Publication details still held aside

Business identity, contact destinations, respondent form URLs, domain/hosting, retention and outstanding policy details, media-use records, real-device checks and final launch authorization remain tracked in the release preparation documents. This review does not resolve them or publish anything.

## Update — 29 November 2026

The complete catalogue update (all 53 approved concept covers, grouped collection, wording, restored records) and its checks are described in [CATALOGUE-REVIEW.md](CATALOGUE-REVIEW.md). The browser checks above have now run in Chromium; results are in docs/evidence/catalogue-review-2026-11-29/.
