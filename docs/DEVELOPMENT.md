# Development sequence and engineering baseline

## Stage plan

| Stage | Deliverable and review gate |
|---|---|
| 0 — Planning baseline | Product decisions, owner rules, open questions and first task in Git |
| 1 — Graphics comparison | Same small room and hand interaction in three treatments. Owner selects visual direction |
| 2 — Component foundation | Refine accepted hands, contact, camera, text, audio, configuration and lifecycle together. Passes: (1) final Stage 1 adjustments + hands-and-objects (box and lantern) — approved; (2) Christmas environment/decor kit — implemented; colour, lighting and decoration refinement and the reference-image pass in review; (3) camera/reveal components — Christmas demonstration journey implemented, in review (physical phone testing deferred by the owner, pending); styling comparison — the Christmas environment and Crisp Pixel direction approved by the owner as a selling-template design (Detailed 3D kept as another treatment); invitation reveal components (palm hold, card reveal, HTML reading view, room-arrival look-around) implemented, awaiting owner visual review; (4) combined sample: the owner's "Merry Christmas" design implemented (16 Nov 2026, `feature/merry-christmas-template`) and refined to the owner's approved direction (17 Nov 2026, `feature/merry-christmas-refinement`), then given the reference-led art and interaction pass (17 Nov 2026, `feature/merry-christmas-art-pass`), awaiting owner visual review; method recorded in [the template workflow](templates/TEMPLATE-WORKFLOW.md); completion criteria in [the Merry Christmas review](reviews/MERRY-CHRISTMAS.md#remaining-stage-2-work-and-completion-criteria) |
| 3 — First design and mobile catalogue | Owner selects a design after component review. Public full sample preview and supported choices |
| 4 — Order foundations | Agree data and status model, then accounts, saved survey, owner admin, quote and deposit verification |
| 5 — Review and delivery loop | Versioned preview/comments, change requests, approval, balance verification and owner release |
| 6 — RSVP | Discovery before schema commitment, then approved shared/personalised link flows and host dashboard |
| 7 — Reuse and release readiness | Second design, real-device validation, media permissions, operational checks and tested notification/sharing |
| 8 — Hosting and keepsake | Approved expiry/renewal/retention behaviour and invitation recording requirements before selling those deliverables |
| 9 — App packaging | Packaging decision after the mobile browser product is stable |

Dependencies are sequential where required. Discovery for RSVP, privacy and lifecycle occurs early enough to inform the account/order schema. Release protection is designed with orders and demonstrated in Stage 5. Any hosting or recording promise must be implementable before it is sold.

The smallest complete product test includes one customer order, verified deposit, preparation, private review, accepted changes, version approval, verified balance, explicit release and an RSVP. Earlier prototypes can use seeded data with clear labels.

## First reusable mechanisms

- Mobile viewer and loading/error lifecycle.
- Environment primitives and owner-approved material/palette slots.
- First-person hand rig and explicit action state.
- Prop grip/contact anchors and object ownership.
- Directed camera path and interaction markers.
- Readable invitation/event overlay.
- Audio start, mute/pause, soundtrack and sound-effect controls.
- Template identifier/version plus customer configuration.

Keep actual prop shapes, decorative compositions, camera paths and artistic choices specific where needed. Validate reuse with a second compatible prop and later a second design.

Object ownership must preserve the world transform at transfer. Pausing, backgrounding and replay must consistently control camera, hands, effects, audio and any video. Prevent repeated taps from duplicating an action.

## Stack status

Three.js is the proven reference technology. A browser-based TypeScript implementation is the starting direction.

DeepSeek proposed Supabase, Vercel or Cloudflare, a PWA and possible Capacitor packaging. These services and frameworks are candidates. The owner has not selected the backend, frontend framework, hosting subscription, analytics or packaging tool.

Stage 1 may choose a small reversible scaffold after checking current supported tooling. Explain the choice and add accurate setup instructions. Avoid committing to a paid service.

Inspect Diva reference source where accessible. Its existence does not prove code is already reusable, nor that a rewrite is necessary. Keep attribution and asset-source constraints visible.

## Mobile and quality

Samsung S24 Ultra is available for initial physical testing. Record browser and settings. Emulation and software-rendered measurements do not replace a real-device report. Access to iPhone and lower-powered Android devices remains open.

Match viewport and scene conditions across graphics variants. Tune logical resolution, antialiasing, textures, lights and effects based on measured output and cost. Test supported palette readability and handling of long multilingual text.

Design loading, retry, WebGL failure, audio failure, slow network and an accessible route to event details and RSVP. Native packaging requires separate tooling and platform checks.

## Later platform controls

Use trusted owner identity, customer resource ownership and restricted fields/actions. Keep private assets private even when a URL is guessed. Protect guest configuration and RSVP behind release and expiry rules.

Record template, customer configuration, preview and released versions separately. Prefer one tested template runtime per design with customer data, subject to validation, rather than modifying source independently for every order.

Prevent caches or a service worker from mixing customers, leaking private previews or keeping obsolete approved releases. Decide actual cache behaviour with the chosen architecture.

## Checklists raised in research

Apply relevant quality checks at the stage where the surface is built:

- Mobile loading, errors, meaningful empty states and saved form progress.
- Readable contrast, useful image descriptions, keyboard access and visible focus.
- Public page metadata, favicon, sitemap, sharing image and meaningful 404.
- Private page authorisation. robots.txt and noindex affect indexing, not access control.
- Accurate business details, clear total/deposit/balance and terms shown before payment.
- Data inventory, necessary collection, retention, deletion/access process and private uploads.
- Inventory external services, assets and applicable licences.
- Choose lawful processing grounds and any tracking consent after source verification.
- Decide whether analytics are needed before adding tracking or a banner.
- Honest customer copy and actual review/test claims.

DeepSeek referred to 40 rules, but the original complete owner-authored list has not been supplied here. Its legal summaries and platform pricing are unverified input. Obtain authoritative sources for the relevant decision before implementation and final publication.
