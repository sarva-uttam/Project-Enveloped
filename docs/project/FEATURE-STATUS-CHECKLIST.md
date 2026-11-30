# Feature-status checklist (audited 30 November 2026)

Audited against the code on the review branches, not against documents. Draft PR #21 (`review/integrated-public-website`, public website) and the stacked draft PR #24 (`review/account-studio`, account studio) are **for owner review: nothing here is merged, deployed or approved.**

**What each status means:**
- **working:** real behaviour that visitors get on the review build.
- **partial:** works, but something requested is still missing.
- **review-demo only:** exists only in the development-server account demonstration (`/account?demo=1`) with sample data; production never shows it.
- **documented only:** described in records, with no working feature.
- **missing:** not built.
- **superseded:** replaced by a later owner instruction.
- **built, not live:** real code on `review/account-infrastructure` (draft, stacked on #24), switched on only when an account service is configured. Production still shows "Signing in is not available yet". What has been verified is stated in each row: database rules in an in-process Postgres (PGlite), photo checks against real JPEGs, screens against a development-only stand-in. The full run against the local Supabase service (`e2e/account-stack.mjs`) is written but waits for Docker.

"Checked" means automated checks in headless desktop Chromium at 360/384/412/1280 px. Nothing has been checked on real phones or in Safari.

## Public website

| Requirement | Status | Where it exists | Still needed | Blocked by a decision or connection? |
| --- | --- | --- | --- | --- |
| Approved hero: entrance, impact, sparks, cascade, letter-video playlist, placement, interruption (first-tap fixes) | working | `website/src/hero-v7/`, `views/home.ts`; checks `e2e/hero-opening.mjs` 88/88, `e2e/home-hero.mjs` 37/37, tap and press 20/20 | The cascade's own layout movement at 360 px is 0.114, above the usual 0.1 guideline. It is recorded as not accepted. | Owner visual judgement only |
| Headline font-loading movement | working | Metric-matched fallbacks in `styles/tokens.css`; font share 0 at 360/384/412, including slow font files | — | No |
| Occasion marquee: no Pause word or Concept labels, one chip style with symbols, 34 px/s, discreet icon stop/start, pause on hover/focus/touch, reduced motion still and scrollable | working | `hero-v7/marquee.ts`, `marquee.css`; `e2e/home-refinements.mjs` | Owner's view on how visible the small stop glyph should be | No |
| "Coming up" section removed | working | `views/home.ts` (`upcomingOccasions` kept for the rail) | — | No |
| "Inside an invitation" four-image walkthrough (Enter, Explore, Discover, Read) | working | `views/story.ts`, `public/images/story/`, originals in `assets/story/inside-an-invitation-2026-11-30/`; fill the phone screen at individual focal points (no letterbox, 30 Nov 2026, final round); credited as "Illustrations of Christmas Magic"; no video | — | No |
| Gameplay-video walkthrough (30 Nov, earlier the same day) | superseded | Removed: the video, stills, timeline and capture script | — | — |
| "Made personal" demonstration (message and details, music, reply with the planned form labelled) | working | `views/personal.ts` | — | No |
| Short guest benefits in a distinct layout | working | `views/personal.ts` (`guestSection`) | — | No |
| Catalogue (54 designs, approved covers), concept descriptions, occasion groups, filters | working | `content/catalogue.ts`, `concept-stories.ts`, `views/catalogue.ts`, `views/detail.ts`; unit tests enforce honesty | — | No |
| Saved designs (heart, on this device) | working | `lib/favourites.ts`, `/favourites`, account Saved tab | Cross-device sync: see Customer account | No (device saving) |
| Consistent icon-only actions with names, tooltips and 44 px targets (pencil, camera, gear, ×, back, copy, share, heart, marquee stop); words kept for consequential actions | working | Shared tooltip in `styles/components.css`. The header, account and studio tooltips are on #24; on #21 alone the header buttons have names but no tooltips. | — | No |
| WhatsApp Business +230 5803 7538 with contextual messages (template, concept, custom, general) | working | `website/.env`, `lib/handoff.ts`, `ui/enquiry.ts`; checked on five routes | Real-device check that WhatsApp opens | No |
| Quick and Detailed survey connections | working (connected 30 Nov 2026) | `website/.env` → `VITE_SHORT_SURVEY_URL` and `VITE_SURVEY_URL` (exact `forms.gle` respondent links, both verified to open public `viewform` pages without sign-in); `ui/enquiry.ts` shows "Quick enquiry" and "Detailed brief", each with a one-line explanation, plus WhatsApp. Custom requests offer the Detailed brief only. | The design name is not pre-filled: no verified prefill field id exists, so the panel asks visitors to mention it. A synthetic submission received by the owner is not yet confirmed. | No (an optional prefill field id would improve it) |
| Public payment wording without percentages; exact amounts in the quote; consistent terms | working (website) / documented only (quotes) | Public copy in `content/site.ts`, `views/detail.ts` and policies, guarded by a unit test and browser check. Quote template in `docs/product/customer-communication/ENGLISH-MESSAGES.md` §6. Internal 40/60, one revision and one week of hosting in `SERVICE-TERMS-PACKAGE-5.md`. | Quotes are written and sent by hand; there is no quote tool (see owner tools) | No |
| Contact page, public email | partial | `views/contact.ts` says "Business email not published yet" | The public email (the owner enters it once the domain email exists) | Yes: domain email (deferred) |
| Mobile and desktop layouts, keyboard, reduced motion, no overflow | working (automated) / partial (devices) | Layout sweep 0 faults; `home-refinements`, `integrated-review` 86/86, `account-review` | Real Android and iPhone (Safari) checks | Needs test phones or remote testing |
| Privacy and cookies pages | partial | `views/policies.ts` (lists local and session storage, including the marquee stop) | Final privacy notice naming Google Forms and WhatsApp as recipients; retention; business identity | Yes: deferred publication inputs |

## Customer account

| Requirement | Status | Where it exists | Still needed | Blocked by a decision or connection? |
| --- | --- | --- | --- | --- |
| Studio shell (My invitations, Saved, Settings) with honest empty states | working | `views/account.ts`; production shows "Signing in is not available yet" | — | No |
| In-place account tabs with a moving indicator, kept panel state, Back/Forward/direct links, keyboard | working (also in production) | `lib/router.ts` (`family` / `update`), `views/account.ts`; `account-review` 142/142 | — | No |
| Private profile, display name, optional private username (with validation) | built, not live | `profiles` table with the same rules as the website, private to its owner (`supabase/migrations/`); `views/account-live.ts` | Real-stack test run (Docker); provider approval | Yes: provider decision |
| Avatar and cover: add, change, remove, gallery or files, camera, circle or 3 : 1 crop, reposition from the original | built, not live (uploads) / review-demo (re-position later) | Existing editor reused; `profile-photo` function checks type, size, structure and exact size, removes metadata, replaces and removes files; private bucket, signed addresses; cancel and retry in the profile form | Real-stack run; real-camera checks. Originals are not kept, so re-positioning a saved picture means choosing it again (owner to confirm) | Yes: provider decision; retention decision |
| Real sign-in, recovery and sign-out | built, not live | `/account/sign-in`: emailed 6-digit code (10 minutes, resend after 60 s), recovery by requesting a new code, sign-out in Settings; session refresh and ended-session state (`account/session.ts`) | Real-stack run; production email sender | Yes: provider, sign-in method and email sender |
| Persistent profile settings (email, platform, language, notifications) and secure uploads | built, not live | Settings tab saves to `profiles`; checked after reload with the stand-in | Notification emails themselves (later milestone) | Yes: provider decision |
| Saved designs across devices, preserving existing device saves | built, not live | `saved_designs` (one row per account and design, so no duplicates); `planSync` merges on sign-in and sends later changes; device list kept on sign-out (unit-tested) | Real-stack run across two browsers | Yes: provider decision |
| Current and completed invitations | review-demo only | Sample projects in `account/demo-data.ts` (development only) | Real project records | Yes: backend and owner project tool |
| Project progress (five stages) and next actions | review-demo only | `account/model.ts` (`nextAction`, stages; unit-tested), `account/studio.ts` | Real data from the owner tool | Yes: backend |
| Preview review, revision requests and approvals | review-demo only | Demo project page ("Approve this preview" / "Request changes" show a demonstration notice) | Private previews, a stored decision, owner notification | Yes: backend |
| Guest links and hosting dates | review-demo only | Demo project page (copy and share icons, hosting facts) | Real delivery and hosting records | Yes: backend and hosting |
| Privacy and account-deletion controls | partial | Clearing device saves works; deleting an account in the database removes its profile and saved designs (cascade); its picture files must be removed separately (not yet automated). Customers are told download/delete is "not available on the website yet, message us" | Self-service download and delete; retention rule | Yes: retention decision |

## Owner tools and future features

| Requirement | Status | Where it exists | Still needed | Blocked by a decision or connection? |
| --- | --- | --- | --- | --- |
| Owner-only administration and developer settings | built, not live (owner role only) | `owner_accounts` (no customer can write to it), `is_owner()` requires two-step sign-in in the session; `/account/owner` | Full admin dashboard is a later milestone | Yes: provider decision |
| Editable public email, WhatsApp and survey configuration | built, not live | `public_settings` (seeded with +230 5803 7538 and both form links; email unset), owner-only changes, validated in the database and the page; the site reads it after start-up, `website/.env` stays the fallback | Real-stack run | Yes: provider decision |
| Catalogue and template management, including Christmas experience activation | documented only | Catalogue is plain data (`content/catalogue.ts`), written for later tooling; ROADMAP §3 | Admin tool. Christmas Magic launch status (is it approved for sale?), music and frame rights. | Yes: backend; owner decision on Christmas Magic release |
| Customer/project management and manually verified payment status | documented only | ROADMAP §4; process in `docs/product/` | Owner project tool; payment stays outside the website | Yes: backend |
| Quotation calculator | documented only | ROADMAP §6; pricing rules in `PRICING-AND-PAYMENTS.md` (amounts unset) | Approved prices | Yes: prices not approved |
| Invitation delivery, hosting and expiry management | documented only | ROADMAP §5; one-week hosting rule | Hosting platform and activation/expiry process | Yes: hosting decision |
| Built-in RSVP with storage (alternative to WhatsApp) | documented only | ROADMAP §7; shown as "Planned" in Made personal; Christmas Magic has the WhatsApp response card only | Storage, privacy and guest data rules | Yes: backend and privacy decision |
| Release checklist and outstanding publication inputs | working (record) | `docs/project/RELEASE-PREPARATION-PACKAGE-7.md` | The deferred inputs themselves | Yes: deferred by the owner |

## Public configuration and secrets

`website/.env` holds only public business values (WhatsApp number, survey respondent links), which every visitor can see. Private credentials (provider keys, sign-in secrets) must never go in `VITE_*` variables, `.env` or Git. When a backend exists, they belong in the hosting provider's secret store. The Christmas Magic host RSVP number is separate (`templates/christmas-magic/.env.local`, ignored by Git).
