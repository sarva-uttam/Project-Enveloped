# Enveloped public website — refined review version

**Status: local review version. Not deployed, not merged, not design-approved.** A mobile-first showroom for
personalised interactive 3D invitations and wishes: browse a small catalogue of portrait template images, open a
template, save designs on this device, and start an enquiry through Google Forms or WhatsApp Business.

There is no checkout, payment, subscription, customer editor, admin or playable template on this website. Every
preview is a static image. Christmas Magic (`templates/christmas-magic/`) is preserved and **not connected**.

Technology matches the Christmas template: TypeScript, Vite 8, Vitest, Playwright (checks only). No framework and
no runtime dependencies. Node 20 or newer.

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
| Regenerate the share image | `npm run dev`, then `node e2e/make-share-image.mjs` |

**Localhost review defaults to the mobile presentation.** On a PC, the dev server shows the website centred in a
384 × 832 portrait preview (scaled down to fit shorter screens), with the real mobile layout, navigation and
controls; the site scrolls inside it. A development-only toggle above it switches between **Mobile preview** and
**Desktop preview** (the responsive 16:9 layout); the choice is remembered, and `?preview=desktop` or
`?preview=mobile` overrides it once. On a real phone there is no frame or toggle; the site fills the screen and
respects safe areas. The preview shell lives in `src/dev/` and is not included in `npm run build`.

## Pages

`/` home · `/templates` (filters in the address: `?occasion=…&status=…&type=…`) · `/templates/<slug>` ·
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
| Templates, occasions, availability, fixed vs personalised lists, images | `src/content/catalogue.ts` |
| Shared wording: steps, personalisation, FAQs, missing policy details | `src/content/site.ts` |
| Contact destinations and validation | `src/config/contact.ts` |
| WhatsApp message and survey pre-fill | `src/lib/handoff.ts` |
| Favourites store (device now; account store later) | `src/lib/favourites.ts`, `src/state.ts` |
| Account status (no provider yet) | `src/lib/account.ts` |
| Routing, Back/scroll restore, page transitions | `src/lib/router.ts` |
| Hero envelope (opening sequence, idle, tilt) | `src/views/hero.ts`, `src/styles/hero.css` |
| Home sections (collection rail, story, annotated invitation, paper trail, celebrations, enquiry finale) | `src/views/sections.ts`, `src/styles/pages.css` |
| Motion (reveals, press + gleam, heart pop, flying envelope/heart, filter rearrange) | `src/lib/motion.ts`, `src/styles/motion.css` |
| Animated dialog closing | `src/lib/dialog.ts` |
| Colours, type, spacing, shadows | `src/styles/tokens.css` |

Catalogue data is plain data, so later owner-admin work can manage it without redesigning pages.

## Assets and rights

| Asset | Source | Status |
| --- | --- | --- |
| Christmas Magic stills (`public/images/templates/`) | Rendered on 24 Nov 2026 from `templates/christmas-magic` (commit d2161a3, template 28854e2) with the frame and controls hidden; WebP | Project code renders. No Play controls shown |
| Concept illustrations (`public/images/concepts/`) | Original SVGs drawn for this site, labelled "Concept illustration" | Temporary; replace with real design art |
| Stacked logo, favicon | Adapted from the Christmas template's redrawn concept vectors (concept 09 emblem, concept 20 wordmark). The header uses a small-size cut of the same emblem (two bolder prongs per side, larger star) so it stays legible | **Provisional** — final brand artwork not supplied |
| Fraunces display font (`public/fonts/`) | Fraunces variable, Latin subset, from the `@fontsource-variable/fraunces` 5.3.0 package; self-hosted, no font service | SIL Open Font License 1.1 (`public/fonts/Fraunces-OFL.txt`) |
| Share image (`public/images/share/`) | Generated from the above by `e2e/make-share-image.mjs` | Provisional |

Not used, because their rights are not cleared: the Christmas frame artwork, the Suno music, and the Divali legacy
sprites and previews. No Evite artwork or wording was copied; the Evite recording guided layout only.

## Visual language (refinement of 25 Nov 2026)

- **Surfaces:** quiet ivory paper with a fine grain; one deep warm "night" surface (story section, footer) for
  contrast; vermilion reserved for focal points (envelope, primary actions, Available status) and one full-colour
  enquiry finale per page.
- **Type:** Fraunces for headings, with italic accents; system sans for reading. Metadata is never smaller than 13px.
- **Artwork:** every design sits in the same ivory mat (7px inset, 18/12px radii, one shadow) with title then a
  status line. Nothing is drawn over artwork except the save button.
- **Motion signature:** the envelope. The hero seal releases, the flap opens on its hinge showing its lining, light
  escapes and the portrait card rises and settles (about 1.6 s, never blocking); the enquiry button sends a small
  envelope into the panel's envelope, which opens; saving sends a small heart to the Saved designs link; cards
  morph into the detail view and back; filter changes slide cards into place; pages change with a shallow paper
  slide; menus and sheets open and close with coordinated backdrops. Loops pause off screen and in hidden tabs;
  reduced motion shows final states instantly.

## Known limitations

- Phone layouts were checked in desktop Chromium with emulated viewports. **Physical-phone testing is pending.**
- Accounts: no sign-in provider is selected. Saved designs are stored in this browser, and the website says so; `/account` opens Saved designs with the data controls. Real accounts can replace that view later (`src/lib/account.ts`).
- Share previews: a crawler-facing preview exists only site-wide, as a relative image URL until `VITE_SITE_URL`
  is set. Per-template previews would need pre-rendering. `noindex` and `robots.txt` block indexing for review.
- Policy pages are labelled drafts listing the missing owner details; they have had no legal review.
- Review evidence: `docs/evidence/after/` (screenshots, a 31-second motion recording at normal speed, check results,
  local performance measurements) and `docs/evidence/before-a220bdb/` (the first version). The configured run used
  **placeholder test values** (`10000000000`, `TEST-FORM-ID`, `entry.1000000`), not business contacts. The current
  real state, with no contacts configured, is shown in `384x832-enquiry-panel-unconfigured.jpg` and
  `results-unconfigured.json`.
- Recording and timings come from headless desktop Chromium (software rendering) on a local server: they are not
  phone frame rates or real network load times.
- The concept illustrations are still the simple original SVGs; they now share the collection's mat and labels, but
  final concept art is pending.
- Loading: a plain "Loading Enveloped…" line shows until the script starts, and the image areas show a tinted
  placeholder while pictures load. If a page fails to render, a short error message links back to the homepage;
  that fallback was not exercised by the checks.
