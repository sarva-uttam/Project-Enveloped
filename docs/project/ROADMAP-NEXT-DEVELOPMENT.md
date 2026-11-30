# Next development roadmap

Prepared 29 November 2026 for owner review. Planning only: nothing below is authorised to build until the owner
approves a milestone. Publication inputs stay in the deferred checklist in
[Package 7](RELEASE-PREPARATION-PACKAGE-7.md#consolidated-deferred-publication-checklist); this roadmap links to it
rather than repeating it. No contact values, prices or providers are chosen here.

## How the work is ordered

Two items can start without any platform decision:

- **1. Real survey and contact connections.** Google Forms and WhatsApp are already the chosen channels; the code
  only needs the owner's real values.
- **6. Internal quotation calculator.** Runs locally for the owner; it needs a confirmed price table, not a backend.

Items 2, 3, 4, 5 and 7 all need the same foundation first: a **backend, sign-in, file storage and hosting decision**
(open in [OPEN-DECISIONS.md](OPEN-DECISIONS.md): "Final authentication provider…" and "Backend, hosting and
notification provider and operating budget"). Building any of them before that decision would mean building twice.
Item 8 runs alongside everything and closes with the owner's deployment decision.

| Order | Item | Can start now? | Main blocker |
| --- | --- | --- | --- |
| 1 | Survey and contact connections | Yes, with owner values | WhatsApp number, two form links, email |
| 2 | Quotation calculator (item 6) | Yes, with a confirmed price table | Current prices, deposit and extras |
| 3 | Platform foundation (decision, then a thin slice) | Decision only | Provider, sign-in method, budget |
| 4 | Owner admin dashboard (item 3) | After 3 | Foundation |
| 5 | Accounts and synced saved designs (item 2) | After 3 | Foundation, privacy notice |
| 6 | Customer projects, private previews, revisions (item 4) | After 3 and 4 | Review/approval rules |
| 7 | Delivery, activation, hosting expiry and extensions (item 5) | After 3 | Hosting start and extension rules |
| 8 | Stored RSVP (item 7) | After 3 and 7 | RSVP rules, retention |
| — | Final publication preparation (item 8) | Ongoing | Package 7 checklist, deployment decision |

---

## 1. Real survey and contact connections

**What people can do.** A visitor taps Quick enquiry, Detailed enquiry or WhatsApp on any page and reaches the real
form or chat, with the design they were looking at already named. The owner receives submissions in Google Forms and
messages in WhatsApp Business.

**Already exists.**
- `website/src/config/contact.ts` reads `VITE_WHATSAPP_NUMBER`, `VITE_SURVEY_URL`, `VITE_SHORT_SURVEY_URL`,
  `VITE_SURVEY_TEMPLATE_FIELD`, `VITE_CUSTOM_REQUEST_URL`, `VITE_CONTACT_EMAIL` and `VITE_SITE_URL`, validates each,
  and lists the missing ones (`missingSettings`).
- `website/src/lib/handoff.ts` builds the WhatsApp message and form links (`whatsappUrl`, `surveyUrl`,
  `surveyCarriesTemplate`); unit tests cover them.
- `website/src/ui/enquiry.ts` shows "Not connected yet" for every missing setting, so nothing fake is ever shown.
- Approved quick/detailed entry copy is already on the page.
- **WhatsApp Business connected (30 Nov 2026):** +230 5803 7538 → `https://wa.me/23058037538`, kept in the committed
  `website/.env` because it is a public contact value (every visitor can see it in the page and in WhatsApp links;
  storing it outside Git would not make it private). `.env.local` can override it. Every WhatsApp route keeps the
  template, concept or custom-request context in the prepared message; the visitor sends it themselves. This is the
  website's number, separate from the host RSVP number configured inside Christmas Magic.

**Dependencies and missing decisions** (owner inputs, already listed under "Enquiries" in Package 7):
- ~~WhatsApp Business number~~ and ~~Quick and Detailed form respondent links~~ (all supplied and connected 30 Nov 2026); optional prefill entry ID for the design name;
  public contact email.
- Whether custom requests use the Detailed form or a separate form.
- Form settings: whether email addresses are collected, sign-in required, confirmation wording.
- Privacy notice text that names Google Forms and WhatsApp as recipients (Package 7, "Privacy").

**Small first implementation.** Public business values (the WhatsApp number, and later the respondent links and
public email) are visible to every visitor, so they may live in the committed `website/.env` (decision record
30 Nov 2026, WhatsApp; the owner may instead choose `.env.local`). Private credentials never go in either. Add one synthetic test
mode to `e2e/integrated-review.mjs` that runs with test values and checks every enquiry button opens the expected
form/WhatsApp address with the design name prefilled. Update the privacy page wording only once the owner approves it.

**How completion is verified.** Every enquiry route opens the right destination at 360/384/412 px; a synthetic
submission is received by the owner (owner confirms); no private credential is committed to Git (public contact
values may be); "Not connected yet"
disappears only for settings that are configured.

## 2. User accounts and synchronised saved designs

> **Update 29 November 2026:** the studio interface (My invitations, Saved, Settings, profile editing, one page per
> invitation) is built for owner review on `review/account-studio`, with a development-only demonstration. What real
> accounts need, and which owner decisions block them, is in [ACCOUNT-BACKEND-REQUIREMENTS.md](ACCOUNT-BACKEND-REQUIREMENTS.md).

**What people can do.** A customer signs in and sees the same saved designs on every device. Designs saved before
signing in are added to the account, never lost.

**Already exists.**
- Saved designs on the device: `website/src/lib/favourites.ts` (`enveloped.favourites.v1`).
- The agreed merge rule, already written and tested: `mergeFavourites` in `website/src/lib/account.ts` (account order
  first, then device-only designs, no duplicates, device copy kept until the account copy is confirmed).
- `/account` page that honestly says sign-in is not available yet.

**Dependencies and missing decisions.**
- Platform foundation (provider, sign-in method such as email link or Google, recovery, owner two-factor).
- Privacy notice covering stored account data and retention.
- Whether accounts are needed before customer projects (item 4) exist, or arrive together with them.

**Small first implementation.** After the foundation decision: sign in, sign out, and one synced list of saved
design slugs using `mergeFavourites`. No profile fields, no order data.

**How completion is verified.** Unit tests for merge and conflict cases; browser check that a design saved signed-out
appears after sign-in on a second browser context; signing out leaves the device list intact; no secrets in the build.

## 3. Owner admin dashboard (catalogue, artwork, availability, featured designs, hero media)

**What the owner can do.** Change a design's name, selling point, journey, cover, availability (Design concept /
Ready to personalise), featured flag and the hero video playlist, then preview and publish, without editing code.

**Already exists.**
- The catalogue is plain data, written so admin tools can manage it later: `website/src/content/catalogue.ts`,
  `concept-stories.ts`, `concept-covers.ts`.
- Cover pipeline producing 320/480/960 WebP from approved originals: `website/tools/catalogue-covers/build.mjs`.
- Hero playlist in one file: `website/src/hero-v7/letter-playlist.ts`.
- Unit tests that enforce catalogue honesty (one design per occasion, only real templates "available", 2:3 covers).

**Dependencies and missing decisions.**
- Platform foundation (owner-only sign-in with two-factor, storage for images and video).
- "Source/configuration workflow in owner admin versus Claude production" (OPEN-DECISIONS).
- Whether published changes go live immediately or through a review step.

**Owner website settings (recorded 30 Nov 2026, not built).** Part of the same owner-only area, never a public or
unprotected developer page:
- Public business email: the owner enters it once the domain email exists (until then the Contact page says the
  business email is not published yet).
- WhatsApp Business contact (today: `website/.env`).
- Quick and Detailed survey respondent links (today: `website/.env`, connected 30 Nov 2026).
- Other website configuration, to be discussed later.
- Rule: public business configuration (shown to visitors; may live in Git or the settings store) is kept separate
  from private credentials (API keys, provider secrets, sign-in settings), which never enter the public bundle,
  `VITE_*` variables or Git, and are managed only in the hosting provider's secret store.
- Until this area exists, values change through the `.env` files and a rebuild.

**Small first implementation.** A read-only owner page listing every design with its status, cover and featured flag,
plus one editable field (featured on/off) saved through the foundation, with the same honesty checks the unit tests
use running before save.

**How completion is verified.** Only the owner account can open it; a change appears on the public catalogue after
publish; invalid states (for example marking an unbuilt concept as ready) are refused; existing catalogue tests still
pass.

## 4. Customer project progress, private previews and revision requests

**What people can do.** A customer sees their order's progress ("2 of 7 steps completed"), opens a private preview
link, and sends one consolidated revision request. The owner updates steps and uploads preview versions.

**Already exists.**
- Agreed design for progress, change requests and approval in `docs/product/CLIENT-REVIEW-AND-DELIVERY.md`
  (step labels still pending approval).
- Commercial rules: written quote, 40% deposit, preview approval with one included revision round, 60% before the
  guest link (`website/src/content/site.ts` ORDER_STEPS).

**Dependencies and missing decisions.**
- Foundation and accounts (item 2) and admin (item 3).
- Customer step names and how they map to the six internal phases; what counts as one revision round; what happens
  to an approved version when a new one is uploaded; approval wording (OPEN-DECISIONS, "private review and release").

**Small first implementation.** Owner creates a project record with a checklist; the customer, signed in, sees the
step count and explanations. No previews or uploads yet.

**How completion is verified.** A customer sees only their own project; the owner's internal notes are never visible
to the customer; step changes are recorded with a date.

## 5. Invitation delivery, activation, hosting expiry and extensions

**What people can do.** After the final payment, the customer receives the guest link by email. It works for one
week on the dates agreed in the quote, then shows a polite expiry page. The owner can extend it.

**Already exists.**
- Customer wording: one week of hosting with dates set in the quote (`website/src/content/site.ts`), and the proposed
  "seven consecutive days from an agreed activation date" rule in the draft terms.
- The standalone Christmas Magic build (`templates/christmas-magic/`) as the first deliverable invitation.

**Dependencies and missing decisions.**
- Foundation and hosting choice; domain (Package 7, "Domain/hosting").
- Hosting start rule, extension options and prices, expiry page wording, what happens to guest data after expiry
  (OPEN-DECISIONS, "RSVP and hosting"). Package 7 says not to promise automated expiry until it is verified.

**Small first implementation.** An activation record (start date, end date) checked when the guest link opens: before
start shows "opens on…", after end shows the expiry page. Owner changes the end date by hand to extend.

**How completion is verified.** Tests with fixed dates for before/during/after; the Christmas Magic build loads only
during the active window; extending moves the end date and nothing else.

## 6. Internal quotation calculator

**What the owner can do.** Enter the package, number of personalised links, custom work and any extras, and get a
total with the 40% deposit and 60% balance, ready to copy into the written quote. Owner-only; not on the public site.

**Already exists.**
- Commercial rule 40% / 60% and one included revision (CLAUDE.md, `site.ts`).
- Provisional research values in `docs/product/PRICING-AND-PAYMENTS.md`. Its old 30% deposit and two/three revision
  rounds were marked superseded on 29 November 2026. Its prices are planning values, not approved.

**Dependencies and missing decisions.**
- The confirmed price table: packages, base prices, extra-link price, how custom work is entered, hosting extensions,
  rounding rule (MUR), whether prices are shown with or without tax.
- No backend needed: it can run locally from a price file the owner edits.

**Small first implementation.** A local page (dev-only, excluded from the public build like the preview shell) that
reads a price file and calculates total, deposit and balance, with unit tests for rounding and the 40/60 split.

**How completion is verified.** Unit tests with owner-supplied example quotes reproduce the owner's own totals; the
page is absent from the production build; no prices appear on public pages.

## 7. Stored RSVP as an alternative to WhatsApp

**What people can do.** A guest replies inside the invitation (attending or not, party size, optional message). The
host sees a list and can export it. WhatsApp replies remain available.

**Already exists.**
- Christmas Magic already has an RSVP reader section and configurable wording
  (`templates/christmas-magic/src/config/invitation-content.ts`), with WhatsApp handoff; replies are not stored.
- Package pricing research mentions RSVP reporting (not approved).

**Dependencies and missing decisions.**
- Foundation and delivery (item 5), since responses belong to an active invitation.
- Named guests or headcount per household, party limits, closing date, duplicates, response editing, exports,
  forwarded-link handling, capacity (the 150 cap is not adopted), retention and deletion (OPEN-DECISIONS).

**Small first implementation.** One shared-link invitation stores a reply (name, attending, party size) and the host
sees a read-only list. No editing, no personalised links.

**How completion is verified.** Replies persist and appear for that host only; invalid input is refused; the
standalone Christmas Magic experience behaves the same when RSVP storage is switched off.

## 8. Final publication preparation

**What it delivers.** The public site at the owner's domain, with real contact routes, published policies and a
recorded deployment.

**Already exists.** The Package 7 checklist, the integrated review candidate on PR #21, the deployment sequence and
the local test plan in [Package 7](RELEASE-PREPARATION-PACKAGE-7.md).

**Dependencies and missing decisions.** Everything in the Package 7 deferred checklist (business identity, enquiry
links, privacy, policies and legal review, media rights, brand check, domain and hosting, real-device tests) and the
owner's explicit deployment decision.

**Small first implementation.** Merge the approved review candidate; then complete item 1 so the site has working
enquiries before anything is published.

**How completion is verified.** As listed in Package 7's deployment sequence: public HTTPS, direct routes and 404s,
assets, forms, sharing previews, real Android and iPhone checks, and a deployment record with rollback.

---

## Recommended next milestone

*Updated 29 November 2026.*

1. **Owner review of the account studio interface** and of PR #21; adjust the same interface if needed.
2. **Real survey and contact connections (item 1)** as soon as the two Google Form respondent links, the WhatsApp
   Business number and the public email are supplied. The survey questions are complete; this is a small connection
   task, and it is the only thing between the site and real enquiries.
3. **Next major milestone: platform foundation decision, then the first account slice**. This means sign-in and
   sign-out, a private profile, and saved designs synced with `mergeFavourites`. It plugs real data into the studio
   screens that already exist.
   - Customer projects, uploads and notifications follow later, one at a time.
   - The decisions needed are listed in ACCOUNT-BACKEND-REQUIREMENTS.md.
