# Christmas Magic — preserved development template

**Status: preserved development template. Not production-approved, not deployed.** Saving and merging this package
does not approve its visual quality or authorise a public release (see the six-phase workflow, Phase 6).

One self-contained, runnable copy of the complete Christmas interactive invitation: the Crisp Pixel room, guided or
manual navigation to the fireplace trigger, first-person hands opening the gift (ribbon, lid, envelope, letter), the
whole-letter reader with close and finale, the decorative frame and medallion controls (Play, Pause, Sound, Share, Eye,
Replay, response card), music with fades, stacked Enveloped branding, and the WhatsApp response card.

Technology unchanged from the experiment: TypeScript, three.js 0.187, Vite, Vitest, Playwright (checks only).
Node 20 or newer.

## Run it

All commands run from this folder (`templates/christmas-magic/`).

```sh
npm ci                     # install exactly from package-lock.json
cp .env.example .env.local # then fill in the host's WhatsApp number (optional; see Configuration)
npm run dev                # http://127.0.0.1:5185/
```

| What | Command / address |
| --- | --- |
| Guest entry point | `index.html` → `http://127.0.0.1:5185/` |
| Development controls | add `?dev=1` (stage jump, scrub, pause, jump to the letter, replay) — dev server and review build only |
| Reduced motion | `?motion=reduce`, or the operating-system setting |
| Typecheck | `npm run typecheck` |
| Unit tests | `npm test` (11 files) |
| Production build | `npm run build` → `dist/` (no development controls, no check hooks) |
| Review build | `npm run build:review` → `dist-review/` (adds `?dev=1` and the `window.__ca` hooks) |
| Browser smoke check | `npm run build:review`, then `npm run preview:review` in one terminal and `npm run smoke` in another (port 4174) |
| Step 5 focused checks | set any valid test number in `.env.local` before the review build, then `node e2e/step5-checks.mjs` |

Check output (screenshots, JSON) goes to `e2e/out/`, which Git ignores.

**Open in VS Code:** `code ~/projects/Project-Enveloped/templates/christmas-magic` (or File → Open Folder… on that folder).

## Configuration

| To change | Where |
| --- | --- |
| Invitation wording, hosts, occasion, date/time, venue, sections shown | `src/config/invitation-content.ts` (`SAMPLE_CONTENT` is **labelled sample content**; `CHRISTMAS_READER_SECTIONS` picks sections) |
| Event title used in Share and the WhatsApp message | `src/experiments/christmas-action/config.ts` → `CHRISTMAS_UI.shareTitle` and `rsvp.title` |
| Host WhatsApp destination (private) | `.env.local` → `VITE_RSVP_WHATSAPP` (ignored by Git; template in `.env.example`). Empty: the card says replies are not set up |
| Public share URL | `.env.local` → `VITE_SHARE_URL`. Empty: Share uses the current page address without its query |
| Response preset | `CHRISTMAS_UI.rsvp.card`: `INVITATION_CARD` (attendance + number attending) or `WISH_CARD` (name + message); both in `src/experiments/christmas-action/ui/rsvp.ts` |
| Card heading, intro, labels, fields, optional message, deadline | copy a preset and edit `heading`, `intro`, `labels`, `fields`, `deadline` (absent deadline is not shown) |
| Guest allowance | preset `guestAllowance` — **20 is an unconfirmed demo setting**, not an approved business limit |
| Music track | put the file under `public/audio/…` and set `CHRISTMAS_UI.music.src` |
| Music levels and fades | `CHRISTMAS_UI.music`: `volume` (0.25), `fadeIn` (2 s), `reading.level` (0.5 → 12.5%), `reading.fade` (1.5 s) |
| Control and ornament sizes, UI fade times | `CHRISTMAS_UI.sizes`, `CHRISTMAS_UI.fade` |
| Opening dimming, scene fades, hand style | `CHRISTMAS_SCENE` in the same file (hands keep the neutral default style) |
| Branding | `src/experiments/christmas-action/ui/brand.ts`: one stacked logo, tones `light` (evergreen on ivory) and `dark` (ivory/muted gold over the scene); colours in `ui/ui.css` (`.enBrand`) |
| Palette, frame, medallions | `ui/ui.css`, `ui/frame.ts` (+ `ui/assets/`), `ui/button.ts` |
| Action positions and timings | `CHRISTMAS_ACTION` in `src/experiments/christmas-action/action.ts` |

`VITE_*` values are built into the page. Put only details there that the invitation is meant to show its guests.
Real recipient names or private details must not be committed; keep them in `.env.local` or out of the repository.

Clients will choose wording, fields and response mode in a future survey. There is no survey, form builder, stored
RSVP, account or backend in this package. WhatsApp opens with a prepared message; the guest must press Send.

## Layout

```
index.html                     guest entry (the former christmas-action.html)
src/experiments/christmas-action/  the template: sequence, props, reader, config, ui/
src/experiments/christmas-room-08/ the room environment (and the room-01 kit it builds on)
src/components/hands|action-trigger|hinged-door/   reusable components (copied, see docs/SOURCES.md)
src/christmas, src/props, src/render, src/scene, src/treatments, src/hands, src/config, src/app   shared support
public/audio/christmas-magic/  music
tests/                         unit tests for the files above
e2e/                           smoke.mjs and step5-checks.mjs (browser checks)
docs/                          SOURCES.md (origins, integration decisions, rights) and evidence/
```

The source folders keep their original relative paths so the copied code runs unchanged; only the files the guest route
actually imports were copied (plus their tests and CSS/image/audio assets).

## Origin and integration decisions

Full detail: [docs/SOURCES.md](docs/SOURCES.md).

- Copied from `experiment/christmas-main-action` at **28854e2** (tag `checkpoint/christmas-main-action-28854e2`), which already contains every earlier Christmas branch (room 01, room 08, kit, journey, crisp pixel, reveal, Merry Christmas template/art/refinement) and the hand component.
- `feature/merry-christmas-visual-refinement` (fc88fde, tag `checkpoint/merry-christmas-visual-refinement-fc88fde`) changes only the separate *Merry Christmas* route (`src/templates/merry-christmas/`), which this template does not use. It stays an **alternative experiment** for later review; nothing from it is merged here.
- Packaging changes only: single `index.html` entry; development controls and check hooks excluded from `npm run build`; the WhatsApp number and share URL moved to ignored `.env.local`; music moved to `public/audio/christmas-magic/` and loaded relative to the page; Step 5 check paths updated. No scene, animation or design changes.

## Evidence

- Checks run on this package (23 November 2026, Chromium headless with SwiftShader software WebGL, 384×832 and 320×568): `npm ci`, typecheck, 11 unit test files (82 tests), production and review builds, `npm run smoke` (11/11: Play → guided journey → action → whole-letter scroll → close → finale, Eye, Sound, response card, Replay, music file served, no failed requests, no page errors) and `e2e/step5-checks.mjs` (12/12).
- [docs/evidence/step5-brand-28854e2/](docs/evidence/step5-brand-28854e2/) — screenshots and results from the **source branch at 28854e2**, not from this package.
- Older review records, screenshots and results stay on the source branch under `docs/experiments/christmas-action/` (tag above). Recordings were kept outside Git on the development computer and are not part of this package.

## Known defects and pending checks

- Gift is still a plain brown box; warming-wrist narrowing (about 81% of rest cross-section) remains; up to about 6 mm off-screen overlap at lid set-down; loose ribbon has no collision. Not fixed during packaging.
- Logo redrawn as small vectors from a raster concept board; final brand assets not supplied.
- Guest allowance 20 unconfirmed; no reply deadline configured; the public share URL and production host contact are not set.
- **Pending:** physical-phone testing, audio listening (levels were read from the player's volume), native share and WhatsApp on real devices, music and artwork commercial rights.
