# Enveloped public website — first review version

**Status: local review version. Not deployed, not merged, not design-approved.** A mobile-first showroom for
personalised interactive 3D invitations and wishes: browse a small catalogue of portrait template images, open a
template, save favourites on this device, and start an enquiry through Google Forms or WhatsApp Business.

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
| Motion (reveals, gleam, heart, envelope flight) | `src/lib/motion.ts`, `src/styles/motion.css` |
| Colours, type, spacing | `src/styles/tokens.css` |

Catalogue data is plain data, so later owner-admin work can manage it without redesigning pages.

## Assets and rights

| Asset | Source | Status |
| --- | --- | --- |
| Christmas Magic stills (`public/images/templates/`) | Rendered on 24 Nov 2026 from `templates/christmas-magic` (commit d2161a3, template 28854e2) with the frame and controls hidden; WebP | Project code renders. No Play controls shown |
| Concept illustrations (`public/images/concepts/`) | Original SVGs drawn for this site, labelled "Concept illustration" | Temporary; replace with real design art |
| Stacked logo, favicon | Adapted from the Christmas template's redrawn concept vectors | **Provisional** — final brand artwork not supplied |
| Share image (`public/images/share/`) | Generated from the above by `e2e/make-share-image.mjs` | Provisional |

Not used, because their rights are not cleared: the Christmas frame artwork, the Suno music, and the Divali legacy
sprites and previews. No Evite artwork or wording was copied; the Evite recording guided layout only.

## Known limitations

- Phone layouts were checked in desktop Chromium with emulated viewports. **Physical-phone testing is pending.**
- Accounts: no sign-in provider is selected, so favourites are stored on this device only, and the website says so.
- Share previews: a crawler-facing preview exists only site-wide, as a relative image URL until `VITE_SITE_URL`
  is set. Per-template previews would need pre-rendering. `noindex` and `robots.txt` block indexing for review.
- Policy pages are labelled drafts listing the missing owner details; they have had no legal review.
- Fonts are system fonts, so headings can look slightly different on each device.
- Review evidence: `docs/evidence/` (screenshots, a 16-second motion recording, check results). The configured run
  used **placeholder test values** (`10000000000`, `TEST-FORM-ID`, `entry.1000000`), not business contacts. The
  current real state, with no contacts configured, is shown in `384x832-enquiry-panel-unconfigured.jpg` and
  `results-unconfigured.json`.
- Loading: a plain "Loading Enveloped…" line shows until the script starts, and the image areas show a tinted
  placeholder while pictures load. If a page fails to render, a short error message links back to the homepage;
  that fallback was not exercised by the checks.
