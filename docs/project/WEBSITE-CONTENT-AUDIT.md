> **Status note — 29 November 2026.** This audit was written at the approved hero checkpoint (f7ebc16) and dropped from the repository when PR #21 merged; it is restored unchanged below as the record of that date. Since then: the hero is integrated on the homepage (2.1, 2.2, 8.4); the old supplied-video hero (7.4) is no longer used on the homepage, but its files in `public/media/hero/` are still copied into the build (944 KB) pending a cleanup decision; the approved logo, favicon and sharing image replace the provisional ones (7.1, 7.2); Christmas Magic is owner-approved as **Ready to personalise** (3.1, Package 4); the approved occasion list and 53 approved concept covers replace the eight occasions and SVG illustrations (2.7, 3.6, 7.5); “saved designs” is used throughout (5.3); terms use the site’s labels (6.5); draft service and refund terms now carry the approved Package 5 rules (6.2, 6.3, still drafts). Everything else, including contact details, form links, business identity, domain, legal review, clip rights and physical-device tests, remains open. Current list: website/docs/CATALOGUE-REVIEW.md.

# Public website — unfinished content audit

Date: 25 November 2026. Branch `feat/public-website-showroom`, audited at the approved hero checkpoint
`approved/hero-prototype-v7-f7ebc16` (commit f7ebc16). Scope: every public page, menu, footer, template detail,
dialog, account and saved-design page, error state and enquiry flow in `website/`, plus configuration and assets.

Nothing here has been changed yet. Priorities: **Blocks release** (cannot go public as is), **Important** (should be
resolved before launch), **Polish** (optional). "Owner" = the answer or asset only the owner can give. Proposed
wording is used only where existing facts support it; no prices, promises, business details or legal approval are
invented.

## 0. Approved or established content to preserve (do not rewrite)

| Item | Location | Status |
| --- | --- | --- |
| Hero prototype v7 r2: headline “Make your / invitation / *an experience.*”, caption “A little world. A special celebration.”, Browse templates + left-aligned “Or ask for a custom design →”, compact opening, automatic entrance (1 s), impact + sparks, falling cascade, settled envelope on the right, letter-video playlist, repeating reveal, right-moving occasion marquee | `website/src/hero-v7/`, `website/src/prototype/hero-opening.ts` | **Owner-approved 25 Nov 2026** (f7ebc16). Not yet on the homepage |
| Approved deliberate content movement (cascade) and its documented figures: 5 blocks × 344 px, ~0.9 s contact-to-rest, ~1,200 px/s peak, Chromium layout shift 0.096 (384 × 832, headless) | `docs/evidence/hero-prototype-v7-r2/checks.txt` | Accepted; figures must stay accurate |
| “A conversation, not a purchase” principle: scope and price agreed before work or payment; no payment on the website | enquiry dialog, FAQs, steps, detail pages | Consistent with product rules |
| Honest handoff wording: opening WhatsApp/Forms never claims a message was sent | `src/lib/handoff.ts`, `src/ui/enquiry.ts` | Keep (CLAUDE.md rule) |
| Honest “not set up yet” states for missing contacts | `src/config/contact.ts`, enquiry dialog, Contact | Keep until real values exist |
| Fixed-scene / personalised-content split (“The scene is ours. The words are yours.”) | `src/content/site.ts`, sections | Matches approved product rules |
| Concept labels: “Design concept”, “Concept illustration — not the finished design” | catalogue | Keep while concepts remain unbuilt |
| Saved designs on this device; merge rule “nothing you saved will be lost” | `src/lib/favourites.ts`, `src/lib/account.ts` | Implemented and tested |
| Fraunces font (SIL OFL, self-hosted) | `public/fonts/` | Licence included |

## 1. Business identity and contact details

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Enquiry dialog, Contact, Custom request, detail pages (`.env.local` → `VITE_WHATSAPP_NUMBER`) | “WhatsApp not connected yet” / “Not connected yet.” | No business WhatsApp number configured | Add the number to the build settings; the wording disappears automatically | WhatsApp Business number (international format) | Blocks release |
| 1.2 | Contact page, Email panel (`VITE_CONTACT_EMAIL`) | “Business email not published yet.” | No public email | Configure it, or remove the Email panel if no public email will exist | Public business email, or “no email” | Important |
| 1.3 | Policies draft box (`POLICY_MISSING`, `src/content/site.ts`) | “Registered business name and address” | Legal identity unknown | Add to Privacy/Terms once supplied | Registered business name, address, registration number if any | Blocks release |
| 1.4 | Footer, page titles, meta (`SITE.name`) | “Enveloped” | Trading name used everywhere; legal entity unconfirmed | Keep “Enveloped” as brand; add legal name in policies only | Confirm “Enveloped” is the public trading name | Important |
| 1.5 | `VITE_SITE_URL`, share links, robots | Not set; share image is relative | Domain not chosen | Set once chosen | Domain / public web address | Blocks release |
| 1.6 | Footer base | “© {year} Enveloped” | Fine once 1.3 is settled | Keep; optionally add legal name | — | Polish |

## 2. Homepage and general website copy

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 2.1 | Live homepage hero (`src/views/home.ts`, `src/views/hero.ts`, `public/media/hero/`) | Eyebrow “Personalised invitations and wishes”, lead “Interactive 3D invitations for celebrations in Mauritius, opened through a simple link.”, earlier supplied-video hero | Superseded by the approved prototype (which removes the lead and the old video) | Integrate the approved prototype in a separate task; then retire the old hero video and its “N”/“M” monogram question | Go-ahead for the integration task | Blocks release |
| 2.2 | Homepage occasions strip (`occasionStrip()`, `src/views/sections.ts`) | Static chips | Superseded by the approved marquee | Replace with the marquee during integration | (covered by 2.1) | Important |
| 2.3 | Footer brand line (`src/ui/footer.ts`) | “Personalised 3D invitations and wishes for celebrations in Mauritius, opened through a simple link.” | Repeats the hero lead the owner removed; acceptable in the footer | Keep, unless the owner prefers it removed everywhere | Keep or remove? | Polish |
| 2.4 | Collection heading (`src/views/sections.ts`) | “Christmas Magic is ready. More celebrations are being designed.” | “Ready” depends on 3.1 | Keep if 3.1 is confirmed; otherwise “Christmas Magic is our first design. More celebrations are being designed.” | (see 3.1) | Blocks release (with 3.1) |
| 2.5 | Guest notes (`GUEST_NOTES`, `src/content/site.ts`) | “Hosting finished invitations is still being built.” · “So far it has been checked in desktop Chrome with phone-sized screens; checks on a range of real phones are still to come.” | Public text about unfinished delivery and missing device testing | Keep honest until hosting exists and phones are tested; then rewrite to the verified facts | Hosting decision; physical-phone results | Blocks release |
| 2.6 | Header drawer (`src/ui/header.ts`) | “More celebrations · {n} in the making · Divali, Eid and more” | Accurate today (concepts exist); changes when catalogue changes | Keep; generated from catalogue | — | Polish |
| 2.7 | Occasion list (`OCCASIONS`, `src/content/catalogue.ts`) | Christmas, Divali, Eid-ul-Fitr, Chinese Spring Festival, Ganesh Chaturthi, Thaipoosam Cavadee, Weddings, Birthdays | Project records call the 14-occasion list a planning shortlist; launch set unconfirmed | Keep 8 until confirmed | Confirm the occasions shown at launch and their names/spellings | Important |
| 2.8 | Story section credit, Christmas stills | “Still images from Christmas Magic” | Fine | Keep | — | — |
| 2.9 | Boot and error states (`index.html`, `src/lib/router.ts`) | “Loading Enveloped…” · “Something went wrong … return to the homepage.” · noscript text | Error fallback not exercised by checks | Keep wording; add a check later | — | Polish |
| 2.10 | Not-found page | “This envelope is empty” | Fine | Keep | — | — |

## 3. Templates and catalogue information

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 3.1 | Christmas Magic `availability: 'available'` (`src/content/catalogue.ts`), label “Ready to personalise”, FAQ “exists and can be ordered now” | Christmas Magic shown as orderable | `OPEN-DECISIONS.md` still lists “Final release/catalogue approval for the developed Christmas template”; the template is on an unmerged experiment branch and finished-invitation hosting is not built | Until approved: keep the template visible but change its status to “In preparation” (label already exists), and adjust the FAQ to “A template that is ready to personalise can be ordered now.” | Is Christmas Magic approved for sale at launch? | Blocks release |
| 3.2 | Christmas Magic personalised list | “Invitation or wish: guests reply with attendance and numbers, or send a short message back through WhatsApp” | Configurable invitation/wish response presets are recorded as requested, not verified at the documented head | Keep only what the release build does; if presets are not verified: “Guests can reply through WhatsApp with a prepared message.” | Confirm which reply options the release build supports | Important |
| 3.3 | Christmas Magic experience text | “Guests can also switch to exploring the room on their own.” · “music playing softly” | Manual exploration is authorised; music fades are listed as unverified refinements | Keep exploration; keep “music … softly” only if the release build has it | Confirm with the release candidate | Important |
| 3.4 | Christmas Magic fixed list | “The decorative frame and controls” | The Christmas frame artwork’s rights are not cleared (README) | Confirm the frame ships; otherwise remove the line | Frame artwork rights / use | Important |
| 3.5 | Christmas gallery caption | “Your letter (sample wording)” with placeholder names/date | Sample content, clearly labelled | Keep the label; optionally render a neutral example later | — | Polish |
| 3.6 | Five concepts: Festival of Lights, Red Envelope, Moonlit Welcome, Garden Vows, Birthday Surprise (`public/images/concepts/*.svg`) | “Design concept”, “Planned idea: …”, simple SVG illustrations | Temporary art; names and stories are proposals, not approved designs | Keep labelled as concepts, or hide until approved | Approve, rename or hide each concept; final concept art when available | Important |
| 3.7 | Personalisation claims (`PERSONALISE_ITEMS`, detail pages) | “A track from our collection, or one you supply that we check is suitable to use.” · “Date, time, venue, dress code — only the sections you need.” | Customer music upload is approved; how it is checked/trimmed is open | Keep; avoid adding detail until decided | — | Polish |
| 3.8 | FAQ “Can I see Christmas Magic in motion?” | “…we can show you more of Christmas Magic while we discuss your event.” | Promise of a demo | Keep if the owner will show it on request | Confirm | Polish |

## 4. Surveys and WhatsApp enquiries

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 4.1 | Enquiry dialog (`VITE_SURVEY_URL`) | “Enquiry form · Not connected yet. Contact options are being set up.” | No Google Form configured | Configure the form address | Google Form link | Blocks release |
| 4.2 | Template pre-fill (`VITE_SURVEY_TEMPLATE_FIELD`) | Without it: “Please mention “{template}” in the form.” | Optional; template name otherwise typed by the visitor | Configure if the form has a “Which template?” question | `entry.N` id of that question (optional) | Polish |
| 4.3 | Custom request form (`VITE_CUSTOM_REQUEST_URL`) | Falls back to main survey marked “Custom request” | Optional | Decide one form or two | Separate custom form link, or “use the main form” | Polish |
| 4.4 | “What it asks” list (`src/ui/enquiry.ts`) | Occasion/design · Invitation or wish · Date, time and place · Names and wording · Music preferences · How we can reach you | Must match the real form | Align after the form exists | Final form questions | Important |
| 4.5 | WhatsApp prepared messages (`src/lib/handoff.ts`) | “Hello Enveloped, I am interested in the "{template}" template ({occasion}). Could we discuss my event?” (and general / custom variants) | Wording not owner-reviewed | Keep, or owner edits | Approve or edit the three messages (English only? French/Creole?) | Important |
| 4.6 | Custom brief example (`CUSTOM_BRIEF_EXAMPLE`) | “A Divali invitation for a family dinner … About 60 guests, replying on WhatsApp.” | Illustrative; labelled “Example of a useful brief” | Keep | — | Polish |
| 4.7 | Steps (`ORDER_STEPS`) | “We discuss the brief … We agree the scope and price with you before any work starts.” · “You review it … before it is released to your guests.” | Consistent with rules; deposit/review details open | Keep; add deposit wording only after payment terms are set | — | Polish |

## 5. Accounts and saved designs

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 5.1 | Account page (`src/views/account.ts`, `src/lib/account.ts`) | “Signing in is not available yet” · “Customer accounts are planned for a later version of the website.” · “Planned for accounts: Profile / Settings and privacy / Saved designs everywhere” | Public page about an unbuilt feature; provider undecided | Either keep the honest page, or hide `/account` (and the header/footer links) until accounts exist | Keep the Account page at launch, or hide it? Sign-in provider (later) | Important |
| 5.2 | FAQ “Do I need an account?” | “Customer accounts are planned but not available yet.” | Same as 5.1 | Follow 5.1; if hidden: “No. You can browse, save designs and enquire without signing in.” | (5.1) | Important |
| 5.3 | Naming: “Saved designs” (header, Saved page, Account) vs “favourites” (Privacy, Cookies, toggle “Save favourites on this device”, notices “Favourites deleted…”) | Two names for one feature | Inconsistent | Use “saved designs” everywhere (e.g. “Save designs on this device”, “Saved designs deleted from this device.”) | Approve the single name | Important |

## 6. Policies, privacy and data handling

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 6.1 | All policy pages (`src/views/policies.ts`) | Box “**Draft for review.** … It has not been legally reviewed, and some business details still need to be supplied” | Draft policies are public | Supply details, obtain review, then remove the box | Legal review (or the owner’s decision on review), business details | Blocks release |
| 6.2 | Terms → Orders | “Final customer terms are being prepared.” | Missing order/payment/delivery terms | Write once decided | Order, payment, delivery and revision terms | Blocks release |
| 6.3 | Refunds page | “Standard cancellation and refund terms have not been published yet…” | Missing terms | Write once decided | Deposit, cancellation and refund terms | Blocks release |
| 6.4 | Privacy → retention (`POLICY_MISSING`) | “How long enquiry details are kept” | Missing | Add retention period | How long enquiry messages/forms are kept | Blocks release |
| 6.5 | Terms → Designs and images | “Designs shown as **Available** … **Concept** …” | Contradicts the site’s labels “Ready to personalise” / “Design concept” | “Designs marked **Ready to personalise** exist and can be personalised. Designs marked **Design concept** are ideas illustrated for discussion…” | — | Important |
| 6.6 | Privacy → “What this website collects” | “This website has no accounts, contact forms, analytics or advertising trackers.” | True now; must change if hosting logs, analytics or accounts are added | Add the hosting provider’s logging once hosting is chosen | Hosting provider; any analytics plans | Important |
| 6.7 | Cookies page | “Legal review of this notice” | Draft | (6.1) | (6.1) | Blocks release |

## 7. Logo, artwork, video rights and attribution

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 7.1 | Logo and favicon (`src/ui/brand.ts`, favicon) | Provisional stacked emblem derived from concept 09/20 references | Not final brand artwork | Replace with supplied final files | Final logo files (SVG) and favicon | Blocks release |
| 7.2 | Share image (`public/images/share/enveloped-share.png`) | Generated from provisional logo and stills | Provisional | Regenerate after 7.1 | (7.1) | Important |
| 7.3 | Letter-video playlist (`public/media/hero-letter/*`, `src/hero-v7/letter-playlist.ts`) | Four owner-supplied clips (file names suggest AI generation); illustrative, not template previews | Rights/terms of the generating service and permission to use publicly not recorded | Record source and permission in the README | Confirm you may use these four clips publicly (and any attribution the service requires) | Important |
| 7.4 | Old hero video (`public/media/hero/`) | Decorative “N” monogram on flap, “M” on seal | Superseded by approved prototype | Retire during integration | (2.1) | Important |
| 7.5 | Concept illustrations (`public/images/concepts/`) | Original simple SVGs, labelled “Concept illustration” | Temporary art | (3.6) | (3.6) | Important |
| 7.6 | Christmas Magic stills (`public/images/templates/`) | Project renders, frame and controls hidden | Fine; depends on 3.1/3.4 | Keep | — | — |
| 7.7 | Fraunces font | SIL OFL 1.1, licence shipped | Fine | Keep | — | — |

## 8. Technical configuration and release readiness

| # | Location | Current content | Problem | Proposed resolution | Needed from owner | Priority |
| --- | --- | --- | --- | --- | --- | --- |
| 8.1 | `index.html` `<meta name="robots" content="noindex">`, `public/robots.txt` “Review version: not for indexing” | Blocks search engines | Required for review; must change at launch | Remove noindex and replace robots.txt at launch | Launch decision | Blocks release |
| 8.2 | Hosting, domain, single-page rewrites | Not chosen | Static host must rewrite all paths to `/index.html` | Configure with chosen host | Hosting provider and domain | Blocks release |
| 8.3 | Physical-phone and Safari testing | Only desktop Chromium with emulated viewports; the hero H.264 path and the cascade untested on phones/Safari | Untested compatibility (explicitly not approved) | Test on at least one recent iPhone (Safari) and one Android phone before launch | Access to test phones, or accept remote testing | Blocks release |
| 8.4 | Hero integration into the homepage | Approved prototype isolated on `/prototype/hero-opening.html` | Not integrated | Separate integration task, re-run checks on `/` | Go-ahead | Blocks release |
| 8.5 | Media weight | ~1.1 MB first clip + ~1.4 MB next clip per visit; all clips copied into the build | Acceptable for prototype; mobile data cost | Keep (only current + next load); consider smaller encodes after phone tests | — | Polish |
| 8.6 | Development-only items (not public) | Phone-frame preview and Mobile/Desktop toggle (`src/dev/`, excluded from build); “· review build” in footer (DEV only); `/prototype/*` pages; `?reset`/`?static` flags | Must not ship as public pages | Keep it so: `vite.config` has no extra inputs, so `npm run build` outputs only `index.html` (the prototype pages are not built). Note: `public/media/hero-letter/` is copied into the build even though the live homepage does not use it yet | — | Important |
| 8.7 | Merge and deployment | Branch unmerged, nothing deployed | Requires owner stage decision | — | Merge/deploy decision (separate task) | Blocks release |

## Owner information needed (one list)

1. WhatsApp Business number (1.1).
2. Google Form link; optional template-question `entry.N`; one form or a separate custom form (4.1–4.3); the final form questions (4.4).
3. Public business email, or “none” (1.2).
4. Registered business name, address and any registration number; confirm “Enveloped” as trading name (1.3, 1.4).
5. Domain and hosting provider (1.5, 8.2, 6.6).
6. Is Christmas Magic approved for sale at launch? Which reply options and music behaviour does its release build have? May its decorative frame ship? (3.1–3.4).
7. Launch occasion list and spellings (2.7); approve, rename or hide each of the five concepts (3.6).
8. Order, payment, delivery, deposit, cancellation and refund terms; enquiry retention period; legal review approach (6.1–6.4).
9. Keep or hide the Account page until sign-in exists (5.1); approve “saved designs” as the single name (5.3).
10. Approve or edit the three WhatsApp prepared messages and their language(s) (4.5).
11. Final logo and favicon files (7.1).
12. Confirmation that the four letter-video clips may be used publicly, with any required attribution (7.3).
13. Keep or remove the footer brand line (2.3).
14. Test phones (iPhone/Safari and Android) or how physical testing should be done (8.3).
15. Go-ahead, as separate tasks, for homepage integration, merge and deployment (8.4, 8.7).
