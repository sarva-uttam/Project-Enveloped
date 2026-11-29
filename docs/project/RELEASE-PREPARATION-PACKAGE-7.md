# Package 7 — Website release preparation

Prepared 27 November 2026 (Mauritius). Planning only; not permission to deploy or a declaration of launch readiness.

## Inspection baseline

- Public showroom is on `feat/public-website-showroom` at `f8ac4d22ba6fce2aae69f657a33a78007e98e44d`, inspected through README and branch metadata. Its runtime was not run during this preparation.
- Website README states approved hero prototype at f7ebc16 is still separate from the homepage. Verify actual code before integration; documentation alone is not proof of behaviour.
- Main contains approved preparation records and packaged brand assets, including originals, logo/icon exports and image derivatives from PR #19.
- Christmas runtime stays separate under templates/christmas-magic/. Static catalogue artwork does not connect its playable route.
- Package 5 policy drafts (PR #12) and Package 6 inventory (PR #13) require status reconciliation before integration. Do not merge unrelated drafts merely to clear the list.
- Historical tests apply to their source revision, not a future integrated candidate.

## Release boundary

The next concrete implementation is a **local integrated website review**, not a public launch. Missing publication inputs may stay deferred while doing reversible preparation. Record them clearly; do not fabricate values or expose working enquiry links publicly before privacy/access checks.

Accounts, stored RSVP, customer editing, checkout and admin systems are not implicitly authorised. Showroom remains consultation-led with static template artwork. One-week guest hosting is a separate invitation-delivery requirement; do not promise automated expiry merely because service terms describe it.

## Integration order

1. Inspect worktree/branch changes, repository instructions and current remote head. Preserve a checkpoint and unrelated work.
2. Create an integration branch combining current website source with approved preparation/assets deliberately; do not overwrite website source from older main.
3. Integrate approved homepage hero/cascade/playlist and marquee without redesign. Preserve interruption handling, reduced motion, hidden-tab/off-screen pause and returning-visit behaviour.
4. Replace provisional double-E branding with selected envelope/wordmark, add approved tagline where appropriate, icons and general sharing art.
5. Replace Christmas screenshot thumbnail with approved cover. Use honest Ready to personalise status and approved short wording.
6. Add approved occasion grouping/filter coverage and a concise Coming up section; verify year/location-specific dates before publishing date-driven claims.
7. Provide quick and detailed enquiry routes and their approved explanatory copy. Configure actual public respondent URLs only when supplied; no invented contact values or edit URLs.
8. Reconcile customer copy with 40%/60% payments, one included revision and seven-day hosting. Keep unresolved prices and legal drafts out of public claims.
9. Keep all concepts clearly labelled; no fake playable designs, fake sign-in or invented testimonials.
10. Produce local mobile/desktop review evidence, run relevant checks, then seek approval for the integrated result. Owner approval authorises commit/push/merge of that scope; deployment remains a separate decision.

## Consolidated deferred publication checklist

| Area | Needed before public release |
| --- | --- |
| Business identity | Confirm provider/trading identity, address/registration where applicable, official email and actual monitored contact channels |
| Enquiries | WhatsApp Business **connected 30 Nov 2026** (+230 5803 7538, `website/.env`; public value visible to every visitor). Survey questions are prepared and complete (owner, 29 Nov 2026); do not rewrite them. Checked 29 Nov 2026: neither respondent URL is recorded in the repository, `.env.example` or a local `.env.local`, so the forms stay "Not connected yet". Still needed: both respondent URLs; optional prefill entry IDs; verified email/sign-in/access settings; all long-form branch exits; required fields; synthetic submission/receipt test; confirmation wording |
| Privacy | Published notice replacing literal survey placeholder; actual processor/recipient and transfer inventory; retention/deletion process; access permissions |
| Cookies/analytics | Inventory actual cookies/local storage/SDKs; choose analytics, if any; implement appropriate controls based on actual use rather than blanket banner claims |
| Service policies | Review PR #12 wording; fill identities, quote/payment specifics, refund timeline/valuation and support details; reconcile historical conflicts; appropriate legal review |
| Media | Commercial-use evidence for music, decorative frame and four hero clips; font/icon licence inventory; attribution where needed |
| Brand | Existing-use/trademark assessment for name/tagline; website use/crop review of packaged logo, cover and OG art |
| Catalogue | No unsupported personalisation or device promises; review any future concept images/names; occasion list does not equal built templates |
| Accounts | Not needed for first publication. The account studio shows only device-saved designs and honest empty states until a backend is chosen; see [ACCOUNT-BACKEND-REQUIREMENTS.md](ACCOUNT-BACKEND-REQUIREMENTS.md). The review demonstration exists only on the development server |
| Domain/hosting | Owner-selected domain and hosting, account ownership, DNS/HTTPS, recurring costs and renewal responsibilities |
| Website delivery | Production routing/404 behaviour, metadata visible to crawlers, correct canonical/OG URLs, assets and compression, caching, access and secret checks |
| Device validation | Real Android and iPhone/Safari; touch, menu, animations, enquiry handoff, image/video fallbacks, safe areas, portrait/landscape |
| Accessibility/performance | Keyboard/focus/contrast, reduced motion, real-network loading, frame performance and no overflow; report methods and limitations |
| Operations | Support contact, rollback and deployment record; invitation activation/expiry process separately verified if sold |
| Release authority | Approved integrated candidate and explicit public deployment decision |

Owner requested stacking these inputs rather than repeatedly asking for them before creative preparation is possible. Surface the checklist when discussing publication or outstanding completion.

## Local review and test plan

- Primary mobile view 384x832; also 360x740 and 412x915.
- Desktop 1280x720 and 1920x1080. Dev portrait preview may stay; production contains no preview shell or prototype tools.
- Verify home/catalogue/detail/custom/enquiry/saved/account-status/policy/404 routes and Back/scroll restoration.
- Hero: first visit, later visit, interruption by touch/keyboard/scroll, rapid taps, pauses, video failure and reduced motion.
- Catalogue: filters, empty categories and concept honesty; correct quick/detailed enquiry mapping.
- Asset requests, metadata and favicon paths; no private config, debug routes or broken imports in production output.
- Use website scripts as inspected: npm ci, npm run typecheck, npm test, npm run build; inspect e2e script requirements before executing. Add focused checks only for meaningful integration risks.
- Test configured/unconfigured handoffs with synthetic data; distinguish browser emulation from physical-device proof.
- Host direct/deep URLs and actual HTTP 404 status need verification, not just an SPA error screen.
- Confirm whether the chosen host provides crawler-readable route-specific OG metadata; a single SPA shell does not prove template-specific sharing previews work.

## Deployment sequence — after a separate owner release decision

1. Freeze approved commit/build and record environment/config without secrets.
2. Confirm provider-specific setup from current official documentation once a host is chosen.
3. Deploy the approved build with correct routing and metadata behaviour; retain rollback candidate.
4. Verify public HTTPS, direct routes, asset/video loading, forms/contact links, favicon and real sharing previews.
5. Keep indexing blocked on review/staging; remove blocks only on intended public production after explicit launch approval. Verify robots/sitemap/canonical configuration.
6. Record actual URL, deployed SHA, checks, limitations and rollback instructions.

No provider was selected, purchase made, account changed, DNS edited, policy published, runtime modified, device test run or deployment performed by this preparation.
