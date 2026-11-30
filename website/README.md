# Enveloped public website — integrated local review

**Status: integrated local review. Not deployed; integration awaits visual review.** A mobile-first showroom for
personalised interactive 3D invitations and wishes: browse a small catalogue of portrait template images, open a
template, save designs on this device, and start an enquiry through Google Forms or WhatsApp Business.

There is no checkout, payment, subscription, customer editor, admin, sign-in or playable template on this website.
Every template preview is a static image; the home page's envelope animation is a separate presentation asset, not a
template demo. Christmas Magic (`templates/christmas-magic/`) is preserved and **not connected**.

Technology matches the Christmas template: TypeScript, Vite 8, Vitest, Playwright (checks only). No framework and
no runtime dependencies. Node 20 or newer.

See [the integration review record](docs/INTEGRATED-LOCAL-REVIEW.md) for the current scope, verification and pending publication details. Earlier evidence and prototype notes below describe their own checkpoints.

## Run it

From this folder (`website/`):

```sh
npm ci
cp .env.example .env.local   # optional: add the business WhatsApp number and Google Form (see Configuration)
npm run dev                  # http://127.0.0.1:5190/
```

| What | Command |
| --- | --- |
| Development server | `npm run dev` → <http://127.0.0.1:5190/> |
| Typecheck | `npm run typecheck` |
| Unit tests | `npm test` |
| Production build | `npm run build` → `dist/` |
| Preview the build | `npm run preview` → <http://127.0.0.1:4190/> |
| Review checks + screenshots + recording | see the header of `e2e/review.mjs` (configured and unconfigured runs) |
| Homepage refinements (marquee, Inside an invitation illustrations, Made personal, guests, WhatsApp, surveys) | `npm run dev`, then `node e2e/home-refinements.mjs` |
| Rebuild the Inside an invitation web images | `node tools/story-art/build.mjs` (originals in `assets/story/`) |
| Regenerate the share image | `npm run dev`, then `node e2e/make-share-image.mjs` |

**Localhost review defaults to the mobile presentation.** On a PC, the dev server shows the website centred in a
384 × 832 portrait preview (scaled down to fit shorter screens), with the real mobile layout, navigation and
controls; the site scrolls inside it. A development-only toggle above it switches between **Mobile preview** and
**Desktop preview** (the responsive 16:9 layout); the choice is remembered, and `?preview=desktop` or
`?preview=mobile` overrides it once. On a real phone there is no frame or toggle; the site fills the screen and
respects safe areas. The preview shell lives in `src/dev/` and is not included in `npm run build`.

## Pages

`/` home · `/templates` (address keeps the view: `?group=annual|personal|message`, `?occasion=…&status=…&type=…`) · `/templates/<slug>` ·
`/occasions` · `/custom` · `/how-it-works` · `/favourites` · `/account` · `/contact` · `/privacy` · `/terms` ·
`/refunds` · `/cookies` · anything else shows the not-found page.

It is a single-page site: a static host must rewrite every path to `/index.html` (Vite dev/preview already do).

## Configuration

`VITE_*` values are built into the public bundle — only public business details belong there. Missing or invalid
values show an honest "not set up yet" state instead of a broken link.

| Setting | Purpose | Current state |
| --- | --- | --- |
| `VITE_WHATSAPP_NUMBER` | WhatsApp Business number, digits with country code | **Missing** |
| `VITE_SURVEY_URL` | Google Forms survey (`docs.google.com/forms/…` or `forms.gle/…`) | **Missing** |
| `VITE_SURVEY_TEMPLATE_FIELD` | Form pre-fill field id (`entry.123…`) to carry the template name | Missing (optional) |
| `VITE_CUSTOM_REQUEST_URL` | Separate custom-request form; otherwise the survey, marked "Custom request" | Missing (optional) |
| `VITE_CONTACT_EMAIL` | Public business email on Contact | Missing (optional) |
| `VITE_SITE_URL` | Public https origin, for absolute share-preview links | Missing (domain not chosen) |

## Where things live

| To change | Where |
| --- | --- |
| Templates, occasions, browsing groups, availability, fixed vs personalised lists, images | `src/content/catalogue.ts` (48 occasion covers' alt text: `src/content/concept-covers.ts`) |
| Complete collection page (grouped sections, chips, filter sheet) and its styles | `src/views/catalogue.ts`, `src/styles/catalogue.css` |
| Shared wording: steps, personalisation, FAQs, missing policy details | `src/content/site.ts` |
| Contact destinations and validation | `src/config/contact.ts` |
| WhatsApp message and survey pre-fill | `src/lib/handoff.ts` |
| Favourites store (device now; account store later) | `src/lib/favourites.ts`, `src/state.ts` |
| Account status (no provider yet) | `src/lib/account.ts` |
| Routing, Back/scroll restore, page transitions | `src/lib/router.ts` |
| Hero v7 r2 — **owner-approved 25 Nov 2026 at f7ebc16**, on the homepage since PR #21: envelope, opening controller, impact cascade, letter-video playlist, occasion marquee. Homepage checks `e2e/home-hero.mjs`; prototype checks `e2e/hero-opening.mjs` (`/prototype/hero-opening.html`, dev only) | `src/hero-v7/`, `src/views/home.ts` |
| Hero animation (video, still fallback, pause/resume) and occasions strip styles | `src/views/hero.ts`, `src/styles/hero.css` |
| Hero video assets and how they are rebuilt from the supplied clip | `public/media/hero/`, `tools/hero-video/` (see its README), original in `media-source/hero-envelope/` |
| Home sections (occasions strip, collection carousel, story, personalisation example, steps, guest notes, enquiry band, questions) | `src/views/sections.ts`, `src/styles/pages.css` |
| Account page (no provider yet) and the device-to-account favourites merge rule | `src/views/account.ts`, `src/lib/account.ts` |
| Motion (reveals, press + gleam, heart pop, flying envelope/heart, filter rearrange) | `src/lib/motion.ts`, `src/styles/motion.css` |
| Animated dialog closing | `src/lib/dialog.ts` |
| Colours, type, spacing, shadows | `src/styles/tokens.css` |

Catalogue data is plain data, so later owner-admin work can manage it without redesigning pages.

## Assets and rights

| Asset | Source | Status |
| --- | --- | --- |
| Christmas Magic stills (`public/images/templates/`) | Rendered on 24 Nov 2026 from `templates/christmas-magic` (commit d2161a3, template 28854e2) with the frame and controls hidden; WebP | Project code renders. No Play controls shown |
| Concept covers (`public/images/covers/<slug>-{320,480,960}.webp`) | Web copies of the 53 owner-approved covers in `assets/catalogue/` (approved 28 Nov 2026), made by `node tools/catalogue-covers/build.mjs` (headless Chromium resize, WebP q 0.82); originals untouched | Approved artwork for **Design concepts**; the invitations themselves are not built. The earlier placeholder SVGs were removed |
| Hero envelope animation (`public/media/hero/`) | Supplied clip `gemini_generated_video_fd68397e.mp4` (owner-supplied; the file name suggests it was AI-generated), cleaned and keyed by `tools/hero-video/` | Frames 0–57 only; letter text removed; the source's game-screenshot scene is not used. A decorative “N” monogram on the flap and “M” on the seal remain (owner to judge) |
| Hero prototype v7 letter videos (`public/media/hero-letter/`: `letter`, `garden`, `ballroom`, `skyland`) | Owner-supplied clips `gemini_generated_video_5f6b6db0`, `_0b6eac6b`, `_a69f4d5e`, `_bb0eb006` (originals in `media-source/hero-letter-video/`; file names suggest AI generation), re-encoded by `tools/hero-letter-video/README.md` | Prototype only. **Illustrative footage, not template previews**: the playlist (`src/hero-v7/letter-playlist.ts`) is separate from the catalogue. Audio removed; full portrait frame 432 × 768, cropped on the letter by CSS; first-frame and wording stills per clip. No watermark or interface seen |
| Stacked logo, favicon, touch icon | Approved envelope-and-wordmark exports from `assets/brand/enveloped/` (PR #19) | Approved logo direction; existing-use/trademark check pending |
| Fraunces display font (`public/fonts/`) | Fraunces variable, Latin subset, from the `@fontsource-variable/fraunces` 5.3.0 package; self-hosted, no font service | SIL Open Font License 1.1 (`public/fonts/Fraunces-OFL.txt`) |
| Share image (`public/images/share/enveloped-og.jpg`) | Approved sculptural-envelope sharing artwork (`assets/social/`) | Site-wide only; real platform previews untested until a public address exists |

Not used, because their rights are not cleared: the Christmas frame artwork, the Suno music, and the Divali legacy
sprites and previews. No Evite artwork or wording was copied; the Evite recording guided layout only.

## Visual language (refinement of 25 Nov 2026, second pass)

- **Surfaces:** quiet ivory paper with a fine grain; one deep warm "night" surface (story section, footer). Red,
  vermilion and orange stay the identity but are reserved for primary actions, the "Ready to personalise" status and
  small accents; the ivory-and-gold envelope sits on the same paper.
- **Type:** Fraunces for expressive headings (one red italic phrase, in the home headline only); system sans for
  functional text; small uppercase labels in a quiet grey with a vermilion rule. Metadata is never below 13px.
- **Controls:** solid red button = the main action; solid green button = WhatsApp (always the same colour, never the
  main action's red); outlined button = other secondary actions; red text link = navigation; rounded chip = a
  selectable filter or occasion.
- **Artwork:** every design sits in the same ivory mat with the title, then "Ready to personalise" or "Design
  concept" and the occasion.
- **Motion:** the hero envelope loop (pauses off screen and in hidden tabs, resumes after navigation, still image
  under reduced motion or when playback fails); cards morph into the detail view and back from their visible
  position, with the old page leaving before the new one arrives; the enquiry envelope flight; the heart flight;
  filter rearrange; button press and gleam. Notices replace each other instead of piling up.

## Known limitations

- Phone layouts were checked in desktop Chromium with emulated viewports. **Physical-phone testing is pending.**
- Accounts: the owner wants profiles, but no sign-in provider is selected (open decision). `/account` is a separate,
  honest page: what accounts will hold, what works today (saved designs on this device, clearing them, privacy). No
  sign-in control exists. The rule for merging device favourites into an account is written and tested
  (`mergeFavourites` in `src/lib/account.ts`): combine, account order first, never drop anything.
- Hero animation: the supplied clip's festive scene reveal could not be used (game screenshot with game interface;
  not Christmas Magic; corrupted entry). The hero shows the clean opening with a blank letter until the owner chooses
  to accept it, supply new footage, or approve placing the real Christmas Magic still in the resting letter. Safari
  (H.264 file) was not tested here; Chromium plays the VP9 file and, with WebM blocked, the H.264 file.
- Share previews: a crawler-facing preview exists only site-wide, as a relative image URL until `VITE_SITE_URL`
  is set. Per-template previews would need pre-rendering. `noindex` and `robots.txt` block indexing for review.
- Policy pages are labelled drafts listing the missing owner details; they have had no legal review.
- Review evidence: `docs/evidence/after/` (screenshots, `hero/` edge, loop and source-defect sheets, a 42-second
  recording at normal speed with three hero cycles and the main journey, check results, local performance) and
  `docs/evidence/before-4ccdad2/` (the previous refinement) and `before-a220bdb/` (the first version). The configured run used
  **placeholder test values** (`10000000000`, `TEST-FORM-ID`, `entry.1000000`), not business contacts. The current
  real state, with no contacts configured, is shown in `384x832-enquiry-panel.jpg` and
  `results-unconfigured.json`.
- Recording and timings come from headless desktop Chromium (software rendering) on a local server: they are not
  phone frame rates or real network load times.
- All 53 concepts use approved cover artwork but remain "Design concept": their invitations are not built. The 48
  newer concepts are titled by occasion name because no design titles are approved.
- Latest review (29 Nov 2026): `docs/CATALOGUE-REVIEW.md` and `docs/evidence/catalogue-review-2026-11-29/`.
- Loading: a plain "Loading Enveloped…" line shows until the script starts, and the image areas show a tinted
  placeholder while pictures load. If a page fails to render, a short error message links back to the homepage;
  that fallback was not exercised by the checks.

