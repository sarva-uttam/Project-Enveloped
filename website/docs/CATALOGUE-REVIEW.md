> **Follow-up, 29 November 2026:** usability and concept-copy changes supersede the title, first-tap, chip-label and hosting-copy decisions below. See [the follow-up review](USABILITY-AND-CONCEPT-COPY-REVIEW.md). Older test counts below apply to 410f7fe, not the follow-up. Browser results for the follow-up are recorded there.

# Complete website update — local review, 29 November 2026

Branch `review/integrated-public-website` (draft PR #21). Builds on the PR #21 integration and current `main`
(53 approved concept covers). For local owner review only: **not merged, not deployed**. The standalone Christmas
Magic runtime (`templates/christmas-magic/`) is unchanged.

## Run it

```bash
cd website
npm ci
npm run dev        # http://127.0.0.1:5190/
```

On a desktop browser the localhost page opens in the 384 × 832 portrait preview, with a Mobile/Desktop toggle at
the top. The first visit in a browser session plays the hero entrance; later visits show the settled hero. To see the
entrance again, open a new private window.

## What changed

- **All 53 approved covers connected.** Every one of the 54 approved occasions has exactly one design: Christmas
  Magic (**Ready to personalise**) and 53 **Design concepts**. Corrected Raksha Bandhan, Mauritius Independence and
  Proposal covers are used; Pregnancy announcement keeps the original booties cover. Web copies (320/480/960 px WebP)
  are made from the untouched originals by `tools/catalogue-covers/build.mjs`.
- **Honest concepts.** Each concept card carries a “Design concept” tag on the artwork and in its status line. Detail
  pages say the artwork is approved but the invitation is not built and cannot be ordered as a template. The 48 newer
  concepts are titled by their occasion name (no invented design titles or stories). Old placeholder SVGs removed.
- **Complete collection on `/templates`.** Annual celebrations first, then personal and family occasions, then general
  messages, with category headings and counts, section chips (All · Annual · Personal & family · Messages), the
  filter sheet (occasion, status, type), an occasion view that also shows the rest of its category, and 2:3 portrait
  frames so artwork is never cropped. Five columns on wide screens.
- **Selective homepage.** Approved hero unchanged; Coming up (fixed-date occasions only); a rail of Christmas Magic,
  designs for the next fixed-date occasions and four featured concepts, with “All 54 designs”.
- **`/occasions`** lists all 54 occasions in the approved order, each with its cover and status, linking to its design.
- **Wording.** Written quote; 40% deposit before work; 60% after preview approval, before the guest link; one revision
  round; one week of hosting with dates in the quote; approved quick/detailed enquiry entry copy; custom requests use
  the detailed form only; “saved designs” used everywhere; marquee chips use the full status names.
- **Records restored.** The PR #21 merge had dropped the hero approval entries and the content audit; both are back
  (docs/project/DECISION-HISTORY.md, docs/project/WEBSITE-CONTENT-AUDIT.md).

## Views to review (phone first)

| View | Address |
| --- | --- |
| Hero entrance, impact, cascade, floating envelope, playlist | `/` in a fresh private window |
| Coming up and the collection rail | `/`, scroll below the marquee |
| Complete collection | `/templates` |
| One section | `/templates?group=personal`, `/templates?group=message` |
| One occasion and its category | `/templates?occasion=holi` |
| Ready template | `/templates/christmas-magic` |
| Corrected covers | `/templates/raksha-bandhan`, `/templates/mauritius-independence`, `/templates/proposal`, `/templates/pregnancy-announcement` |
| All occasions | `/occasions` |
| Enquiry panel | any detail page → Ask about / Enquire about; `/custom` → Start a custom request |
| Saved designs | tap a heart, then `/favourites` |
| Questions and commercial wording | `/how-it-works#faq`, `/terms`, `/refunds` |

## Checks run (29 November 2026)

Environment: WSL2 Linux, Node 24.20, headless desktop Chromium 156 (playwright-core 1.64.1), Vite dev server.
Emulated viewports 360 × 740, 384 × 832, 412 × 915, 1280 × 720, 1920 × 1080.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm test` | 36 / 36 pass (30 existing, 6 new catalogue invariants; three outdated placeholder-era assertions replaced deliberately) |
| `npm run build` | Pass; output is one `index.html`, no preview shell or prototype pages, `noindex` kept |
| `e2e/integrated-review.mjs` (PR #21 checks, extended) | 79 / 79 pass: routes and overflow at five sizes, 54 cards in approved groups, all 54 images load at 2:3 uncropped, corrected covers, chips/filters, Back position from deep in the list, saved designs, enquiry routing, reduced motion, desktop portrait preview, no page errors or failed requests |
| `e2e/home-hero.mjs` (new, homepage hero) | 36 / 36 pass: compact start, automatic entrance, headline fixed, impact moves content, video plays, playlist rotates, marquee drifts and pauses, off-screen pause, hidden-tab pause (emulated), resize at four sizes, later visit settled, scroll/key/press interruptions settle at once, Browse during the fall navigates, Back settled, rapid taps, reduced motion (no video download, still marquee) |
| `e2e/hero-opening.mjs` (approved f7ebc16 suite, prototype page) | 82 / 85. The 3 failures (marquee drag/repeated-chip helper finds no fully visible repeated chip) also occur with the original chip labels, so they predate this work: PR #21 shortened the marquee to 8 chips. Tapping a visible repeated chip on the homepage was checked separately and opens its category. One expectation was updated to the new chip labels |
| Production build in a browser (`npm run preview`) | 120 pages, no not-found pages or failed requests; all 54 catalogue images load; favicon, touch icon, logo and sharing image served; no preview shell |
| Internal link sweep | 120 pages reached from `/`; no not-found pages, failed requests or script errors |
| Brand files | favicon, touch icon, emblem, logo and sharing image are byte-identical to the approved exports |

Baseline before this work (PR #21 as pushed): 60 pass, 3 fail. The `/occasions` overflow at 360/384 px was real and
is fixed. The reduced-motion check counted `<source>` tags instead of downloads; it now checks downloads (none occur).

Evidence: `docs/evidence/catalogue-review-2026-11-29/` — `screens/` (26 views), `integration/`, `hero/` and
`approved-hero-suite/` (results and logs). Reproduce with `OUT=dir node e2e/catalogue-evidence.mjs` (and the two check scripts) while `npm run dev` runs.

## Limitations

- **No physical phones, Safari or WebKit.** Playwright WebKit cannot start here (about 40 system libraries missing;
  installing them needs administrator rights). All results are desktop Chromium with emulated viewports.
- Layout shift during the deliberate hero cascade: the prototype measures 0.096 at 384 × 832 (reproduced today); the
  homepage measures 0.11–0.115 at 384, 0.13–0.17 at 360 and 0.10–0.103 at 412, because more content sits below the
  hero and moves with the cascade. The cascade itself is unchanged.
- A press on Browse templates **before** the impact (while the envelope is still flying) settles the hero but does
  not follow the link; a second tap does. The approved prototype at f7ebc16 behaves the same.
- Cover weight: about 70 KB per card at 480 px (44 KB at 320 px), lazy-loaded; scrolling the whole catalogue on a
  phone loads roughly 3–4 MB. Not measured on a real network.
- Sharing previews are site-wide only; per-design previews would need pre-rendering. Untested until a public address exists.
- The old supplied-video hero (`public/media/hero/`, 944 KB) is no longer used on the homepage but is still copied
  into the build; removing it is a cleanup choice for you.
- Visual acceptance is your decision; passing checks do not establish it.

## Decisions needed

1. **Design titles.** The 48 newer concepts are shown under their occasion names. Do you want design titles for them,
   and do the five earlier working titles (Festival of Lights, Red Envelope, Moonlit Welcome, Garden Vows, Birthday
   Surprise) and their “Planned idea” descriptions stay?
2. **Enquiry entry wording.** The quick/detailed lines were marked “proposed” in the survey record; they are now used.
   Approve or edit.
3. **Hosting wording.** The site offers one week of hosting (dates in the quote) while the guest note says hosting
   for finished invitations is still being set up. The terms draft states the proposed “seven consecutive days from an
   agreed activation date”. Confirm both before publication.
4. **Hero first tap before impact** (above): accept as approved, or ask for a fix that keeps the choreography.
5. **Cascade layout-shift figure** on the homepage (0.11 at 384) versus the approved prototype figure (0.096): accept?
6. **Coming up** lists only fixed-date occasions (Christmas, New Year, Valentine’s Day). Movable festivals (Chinese New
   Year, Holi, Eid, Thaipoosam Cavadee and others) need confirmed 2027 Mauritius dates before they can appear.
7. **Homepage featured concepts:** currently Festival of Lights, Red Envelope, Garden Vows and Birthday Surprise, plus
   the upcoming New Year and Valentine’s Day designs. Change the selection if you prefer.
8. **Marquee chip labels** now read “Ready to personalise” / “Design concept” instead of “Ready” / “Concept”. The
   widest chip (“Chinese New Year / Spring Festival · Design concept”) is 454 px, wider than a 360 px screen. Keep
   the full names, or return to the shorter approved labels?
9. **General messages** (thank-you, congratulations, encouragement, thinking of you, get-well) are typed as wishes
   only, not invitations. Confirm.
10. Still open from the content audit: keep or hide the Account page; the footer descriptor line; the wording of the
    three prepared WhatsApp messages (a concept now says “design” instead of “template”).

## Still missing for publication (recorded, not invented)

WhatsApp Business number; both Google Forms respondent links and the optional template field id; public business
email; business identity and address; domain and hosting; published privacy notice and retention period; legal review
of the policy drafts; commercial-use evidence for the four hero clips and any music; name/tagline existence and
trademark check; physical Android and iPhone/Safari tests; explicit deployment decision. See
docs/project/RELEASE-PREPARATION-PACKAGE-7.md for the full checklist.
