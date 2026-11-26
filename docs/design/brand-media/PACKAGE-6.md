# Package 6 — Brand and media preparation

Prepared 26 November 2026. Inventory and proposed deliverables; not final asset approval or rights clearance.

## Confirmed direction

- Business-facing brand: Enveloped.
- Emblem: opposing E forms with a central star.
- Primary logo arrangement: emblem above wordmark, not on the same line.
- Placement: discreet signature rather than a dominant watermark.
- Current Christmas implementation uses a redrawn inline SVG emblem and serif HTML wordmark: templates/christmas-magic/src/experiments/christmas-action/ui/brand.ts. It is an implementation reference, not a supplied final vector master.
- Approved catalogue artwork treatment: [Thumbnail art direction](../thumbnails/ART-DIRECTION.md). Use that exact selected pixel-art reference, not the later flat organic/pastel studies.
- Christmas cover/catalogue approval does not approve other concept artwork or deployment.

## Asset preparation plan

| Deliverable | Preparation / acceptance |
| --- | --- |
| Logo master | One approved vector emblem and outlined wordmark; confirm letterforms and star; retain editable master |
| Primary lockup | Emblem above wordmark; transparent SVG and high-resolution transparent PNG |
| Emblem only | For small spaces; remove wordmark at favicon size |
| Colour variants | Brand-colour, dark single-colour, light single-colour; test contrast on intended backgrounds |
| Favicons | Proposed exports: SVG, multi-size ICO, 180px Apple touch icon and 192/512px icons if required by manifest; do not imply PWA support |
| Social preview | Proposed 1200x630 export showing brand/service; preview crop and readability |
| Catalogue covers | Portrait artwork, optimised responsive derivatives with dimensions, descriptive alt text and explicit approval status |
| Hero media | Original clips, encoded webm/mp4, posters and first-frame images; preserve per-clip crop and silent decorative treatment |
| Source/permission record | Provider/creator, creation or acquisition date, applicable terms, permission evidence, allowed uses, attribution, restrictions and reviewer decision |

Export sizes above are working production targets, not owner-approved new branding or features.

## Inspected media register

| Item | Location/source | Current status / next evidence |
| --- | --- | --- |
| Enveloped implementation logo | Main: templates/christmas-magic/src/experiments/christmas-action/ui/brand.ts | Opposing Es and four-point star with stacked serif HTML wordmark. Final artwork and exact brand colours still to be confirmed |
| Approved Christmas cover/style | docs/design/thumbnails/ART-DIRECTION.md links selected owner image | Visually approved. Original PNG is not stored by that record; obtain approved binary for repo delivery, optimisation and hash |
| Christmas music | Main: templates/christmas-magic/public/audio/christmas-magic/christmas-magic.mp3 | Owner-supplied Suno / usesuno track. Commercial-use basis and applicable creation-time account/terms evidence pending |
| Christmas decorative frame | Main: templates/christmas-magic/src/experiments/christmas-action/ui/assets/ | Cleaned owner-supplied image. Original source and use permission pending |
| Hero: lantern passage | feat/public-website-showroom: website/src/hero-v7/letter-playlist.ts; clip ID letter | Illustrative footage, not template preview; provider/creation/use evidence pending |
| Hero: blossom garden | Same playlist; clip ID garden | Same |
| Hero: ballroom | Same playlist; clip ID ballroom | Same |
| Hero: floating castle | Same playlist; clip ID skyland | Same |
| Website fonts/icons | Showroom branch assets | Complete specific font licence/source and icon provenance inventory when packaging actual website; no blanket clearance inferred |
| Future concept covers | To be generated | Each needs owner review and recorded source/tool terms; avoid personal identities and misleading availability claims |
| Procedural scene/hands/controls | Christmas source; docs/SOURCES.md | Recorded as project code. Preserve software dependency licences; this is not a trademark/asset originality opinion |

Source inspection: [Christmas source record](../../../templates/christmas-magic/docs/SOURCES.md). Showroom inspected separately on its feature branch; it is not merged by this preparation.

A visual approval is not permission evidence. AI generation alone is not a commercial-rights or exclusivity guarantee.

## What to request from owner

### Useful for creative work now

1. Confirm the exact final logo reference: send the selected image or identify the current website emblem as the starting point. Opposing Es and central star are known; exact shapes/font are not.
2. Confirm whether Enveloped should keep the website's vermilion/red identity or use another brand colour. Christmas thumbnail colours are seasonal, not automatically the business palette.
3. Confirm whether a tagline belongs in any brand exports; no tagline is assumed part of the logo.

### Can wait until publication preparation

- Creation/source details and permission evidence for music, frame and four hero clips.
- Actual available editable logo master, if any; no requirement to buy one.
- Final concept cover selections and any relevant licence/attribution records.
- Permission to show customer examples separately from basic order acceptance.

Do not ask for passwords, billing cards or complete private account records. Redacted permission/account-plan evidence is sufficient where it establishes allowed use.

## Deferred publication checklist — cumulative handling

Owner requested deferring missing publication inputs and surfacing them when publication or completion gaps are discussed. Do not repeatedly block creative preparation on these items.

- Packages 1/2: business identity/contact, public survey URLs, privacy notice, form settings/access/routing/submission tests.
- Package 3: communication channels and actual send configuration; templates are manual.
- Package 4: individual remaining concept titles/artwork and honest catalogue availability.
- Package 5: policy identity, payment/currency/quote specifics, refund timing/valuation basis, actual retention/provider details and appropriate policy review.
- Package 6: final approved logo/export set, media permission records, font/icon inventory.
- Package 7: domain/hosting, real-device/Safari checks, production integration and explicit deployment decision.

Package 5 drafts remain in PR #12; do not treat them as published policies or erase their unresolved fields.

## Scope and current status

Preparation document complete; final brand assets and media permissions remain pending. No replacement logo was invented, no images/videos regenerated, no runtime assets changed and no deployment performed. Original bytes are not imported by this document. No new artwork is claimed approved.
