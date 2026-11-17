# Big-Project-2026 — 3DWII Invitations

A mobile-first invitation service built around owner-designed interactive 3D experiences.

**Current milestone — Stage 2 pass 4: the owner's "Merry Christmas" template, reference-led art and interaction pass (review proposal, awaiting owner visual review).** The room upgraded from the owner's "Christmas magic" references (wood walls, layered garlands with lights, a dressed tree, bookshelf, nutcrackers, rocking horse, bunting, a dressed table) within the approved floor plan; one continuous entrance (the left hand opens the knob door while the guest keeps moving) into the continuous walk; natural side-grip gift handling; ribbon that stays flexible until it falls out of view; a redesigned envelope; the 3D letter coming to rest on the reading paper, which fades in over it; pixel-art buttons after the owner's icon sheet; Replay that waits for a fresh tap; a Christmas ending frame; a local attendance demonstration (nothing is sent). Checked on emulated phone screens; physical phone testing pending; Stage 2 not complete. Branch `feature/merry-christmas-art-pass`. See [the Merry Christmas review](docs/reviews/MERRY-CHRISTMAS.md). Review route: http://127.0.0.1:5173/merry-christmas.html (dev server) — `node e2e/merry-journey.mjs` runs the journey checks.

Previous milestone — Stage 2: Christmas invitation reveal components (review proposal). The owner has approved the Christmas environment and the Crisp Pixel visual direction as a selling-template design (design approval only: not deployed, not fully performance-validated, not approved on a physical phone). Detailed 3D stays available as another treatment. New, awaiting owner visual review: a palm-supported gift hold, an animated card reveal that hands over to a readable, scrollable HTML invitation (about 80 % of the portrait), and a configurable room-arrival look-around. Physical phone testing is deferred by the owner and still pending. Branch `feature/christmas-invitation-reveal` (from `feature/christmas-crisp-pixel` @ `41e0437`). See [the invitation reveal review](docs/reviews/INVITATION-REVEAL.md), [the Crisp Pixel review](docs/reviews/CRISP-PIXEL.md) and [the Christmas journey review](docs/reviews/CHRISTMAS-JOURNEY.md).

Previous milestone — Stage 2 pass 1 (hands and objects), approved. Art directions: detailed stylised 3D (accepted) and crisp Diva-style pixel art (to be built). Pass 1 makes the desktop review a phone portrait, re-frames the arms to show hands, wrists and forearms, replaces the blue test palette, and proves the shared hand mechanism on a second prop (a handled lantern) next to the invitation box. Branch `feature/stage2-hands-objects`. See [the Stage 2 review](docs/reviews/STAGE-2-HANDS-OBJECTS.md) and [the graphics review](docs/reviews/GRAPHICS-COMPARISON.md). Catalogue, accounts, payments, survey and RSVP are not built. Nothing is deployed.

## Product

Customers browse prepared designs, play sample previews, add event details, select an approved colour palette and choose or upload music. The owner prepares their invitation after verifying a deposit. Customers inspect private previews in **My invitations**, comment and approve. The owner verifies the remaining payment and explicitly releases the guest links. RSVP responses belong to the customer's invitation dashboard.

**3DWII** is our working shorthand for an interactive 3D invitation webpage. The experience uses owner-directed camera movement and guest taps. First-person hands lead the interaction.

The browser application is designed around mobile use, with later app packaging planned. The initial physical test device is the owner's Samsung S24 Ultra.

## Start here

1. Read [CLAUDE.md](CLAUDE.md).
2. Read [the approved product decisions](docs/PRODUCT.md).
3. Read [the open decisions](docs/OPEN-DECISIONS.md).
4. Execute [the graphics-comparison brief](docs/stages/01-GRAPHICS-COMPARISON.md) and stop for owner review.

## Run the review build (Stages 1–2)

Requirements: Node.js 20 or newer (developed on Node 24.20) and npm. No accounts, services or paid assets. Dependencies are pinned in `package.json` and `package-lock.json`.

```bash
npm ci
npm run dev          # http://127.0.0.1:5173/          comparison page
                     # http://127.0.0.1:5173/dev.html  development route (diagnostics)
npm run typecheck
npm test             # unit tests (vitest)
npm run build        # dist/: comparison page only
npm run build:review # dist-review/: comparison page + development route, for measurement
npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review
node e2e/review.mjs  # matched captures, measurements and lifecycle checks against :4173
node e2e/motion.mjs  # hand/camera/prop motion probe (deterministic 120 Hz samples + real-time pacing)
node e2e/perf.mjs    # Detailed 3D cost probe per prop: main vs shadow passes, unique geometry, resolution
node e2e/record.mjs  # deterministic WebM recordings per prop (normal speed + 0.25x contact/release)
```

`e2e/motion.mjs` takes `PROP=box|lantern`; all probes default to the review build on port 4173 (`BASE=` to change).

`e2e/hitch-strip.mjs` renders consecutive frames of the reach from two builds side by side (used for the Stage 1 before/after evidence; see the script header).

`e2e/review.mjs` drives the Chromium that `playwright-core` manages (`npx playwright-core install chromium` if missing, or set `CHROMIUM_PATH`). It writes screenshots and `results.json` to `docs/reviews/graphics-comparison/`.

### Christmas kit review links (development route)

| Link (dev server) | Shows |
|---|---|
| http://127.0.0.1:5173/kit.html?view=vignette | Assembled Christmas vignette (review proposal) |
| http://127.0.0.1:5173/kit.html?view=component&c=tree | Individual component review (pick any component in the panel; `c=` id, `&v=` variant) |
| http://127.0.0.1:5173/kit.html?view=top | Top-down layout with component names and placement markers |
| http://127.0.0.1:5173/kit.html?view=door&state=0.5 | Door states (`state=0`, `0.5`, `1`) |
| http://127.0.0.1:5173/kit.html?view=close&c=foliage | Close views: `entrance`, `focal`, `foliage`, `gifts`, `wood`, `fabric`, `trim`, `invitation` |
| http://127.0.0.1:5173/christmas.html?style=crisp | Christmas journey with the invitation reveal (Crisp Pixel, the approved direction); `?view=` opens paused at a beat: `opening`, `arrival`, `lookaround`, `approach`, `reach`, `contact`, `hold`, `emerging`, `midflip`, `settled`, `reading`, `placement`, `closing`; `&content=long` long-content check; `&look=short|0` look-around variants |
| http://127.0.0.1:5173/christmas.html | The same journey in Detailed 3D |
| `&px=216\|270\|360` | Crisp Pixel internal width; the top-bar switch changes treatment at the same moment |

Add `&light=evening|neutral|night` (lighting comparison), `&glow=halo|bloom|none` (light-source glow), `&palette=christmas-luminous|christmas-evergreen|marigold-dusk|ivory-walnut`, `&orbit=1` (orbit inspection), `&frame=wide` (fill the desktop window). `e2e/kit.mjs` captures, checks and measures the kit; `e2e/kit-compare.mjs` makes matched before/after captures and measurements; `e2e/kit-audit.mjs` lists triangles per mesh; `e2e/kit-plan.mjs` captures the labelled top-down plan; `e2e/christmas.mjs` captures, measures and checks the demonstration journey; `ROUTE=christmas node e2e/record.mjs` records it at normal speed; `e2e/crisp.mjs` captures, compares, measures and checks the Crisp Pixel treatment (`EXTRA=style=crisp node e2e/christmas.mjs` runs the shared journey checks on it).

### Portrait review links

Opening the page on a desktop shows the phone portrait (384 × 832 CSS px, the Stage 1 S24 Ultra emulation) centred in the window and scaled to fit; on a phone the page fills the screen.

| Link (dev server `npm run dev`) | Shows |
|---|---|
| http://127.0.0.1:5173/?t=detailed | Normal portrait journey, invitation box |
| http://127.0.0.1:5173/?t=detailed&prop=lantern | Normal portrait journey, lantern |
| http://127.0.0.1:5173/dev.html?t=detailed | Diagnostics beside the portrait (prop, speed, resolution, inspection, framing figures) |
| http://127.0.0.1:5173/dev.html?t=detailed&frame=wide | Development only: the scene filling the desktop window for wider inspection |

The same paths work on the review build (`http://127.0.0.1:4173/...` after `npm run build:review` and `npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review`).

### Review views

| URL (append to the server address) | Shows |
|---|---|
| `/?t=pixel`, `/?t=soft`, `/?t=detailed` | The comparison page with the chosen treatment |
| `&view=opening` / `reach` / `contact` / `lift` / `hold` / `place` / `release` | Repeatable presets: the journey is replayed to that exact moment and paused (`interaction` and `reveal` still work) |
| `&prop=lantern` | Second test prop (development comparison choice, not a customer option; default the box) |
| `&palette=ivory-walnut` | Second warm test palette (default `marigold-dusk`) |
| `&music=warm-pad` | Second generated track (default `bells-loop`) |
| `&reduced=1` | Force reduced motion (otherwise follows the system setting) |
| `/dev.html?...` | Same scene plus frame timing, draw calls, triangles, contact/reach probes, orbit inspection, prop selector, **Slow pickup** (playback speed 0.25×), playback-speed, pixel-width and render-resolution selectors. `&speed=0.25` slows the journey, `&pr=1.5` caps the pixel ratio (Soft/Detailed), `&frame=wide` fills the desktop window, `&hud=0` hides the panel, `&chrome=0` hides page controls |

On the page: the treatment buttons and palette swatches sit at the top, **Views** opens the presets and music choice, and **Pause/Mute/Restart** sit at the bottom right. While the revealed card is held, **Details** (bottom left) opens the same invitation text as an accessible sheet. Switching treatment keeps the current journey moment.

### Open the review build on the Samsung S24 Ultra

Shortest route: USB with Chrome's port forwarding (no network setup, works under WSL2).

1. Phone: enable Developer options → USB debugging; connect it to the PC by USB and accept the prompt.
2. PC: `npm run build:review && npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review` (keep it running).
3. PC, desktop Chrome: open `chrome://inspect/#devices` → **Port forwarding…** → add `4173` → `localhost:4173`, tick **Enable port forwarding**.
4. Phone, Chrome: open `http://localhost:4173/?t=detailed` (box) or `http://localhost:4173/?t=detailed&prop=lantern` (lantern), or `http://localhost:4173/dev.html?t=detailed` (diagnostics).

Alternatives: `adb reverse tcp:4173 tcp:4173` does the same from a terminal; on the same Wi-Fi, run the preview with `--host 0.0.0.0` and open `http://<PC-address>:4173/` (under WSL2 this also needs mirrored networking or a Windows port proxy). Step-by-step review list: [the Stage 2 review](docs/reviews/STAGE-2-HANDS-OBJECTS.md#s24-ultra-test-pending).

### Source map

| Concern | Location |
|---|---|
| Template ID/version, palettes, music list, sample text, config validation | `src/config/template.ts`, sample `src/config/sample-invitation.json` |
| All timings and all guest-facing text | `src/config/timing.ts`, `src/config/copy.ts` |
| Room floor plan and prop dimensions | `src/scene/plan.ts` |
| Camera keyframes (owner-directed route) | `src/scene/route.ts` |
| Journey state machine (beats, ownership, counters) | `src/scene/journey.ts` |
| Choreography: camera, carrier, lid/card, hand targets, idle-sway springs, reveal presentation | `src/scene/director.ts` |
| Room construction (shared layout) | `src/scene/room.ts`, `src/scene/kit.ts` |
| Props: contract, box, lantern (grip anchors, contact geometry, staging) | `src/props/types.ts`, `src/props/box.ts`, `src/props/lantern.ts` |
| Viewport framing (desktop portrait / phone fill) | `src/app/frame.ts` |
| Arm framing measurement | `src/hands/framing.ts` |
| Treatments (materials, lights, renderer settings, geometry detail) | `src/treatments/pixel.ts`, `soft.ts`, `detailed.ts` |
| Pixel pass, palette registry/disposal, procedural textures, card face | `src/render/` |
| First-person arm rig and placeholder hand mesh | `src/hands/rig.ts` (ported from Diva-2026), `src/hands/arms.ts`, `public/models/reference-hands/` |
| Page, lifecycle, audio, loading/errors | `src/app/` |
| Development route | `src/dev/dev.ts`, `dev.html` |
| Christmas kit: component contract, architecture, furniture, tree, greenery, decor, materials, lighting, glow, static batching, vignette | `src/christmas/` |
| Christmas kit review route | `src/kit/kit.ts`, `kit.html` |
| Christmas journey: set, arrival look-around, palm hold, reveal preset, stops and timings (data) | `src/christmas/journey.ts`; review route `src/dev/christmas.ts`, `christmas.html` |
| Invitation reveal mechanisms (shared): room-arrival camera, palm-supported carry, card reveal, reading view, structured content | `src/scene/arrival.ts`, `src/props/palm-hold.ts`, `src/props/reveal.ts`, `src/app/reader.ts`, `src/config/invitation-content.ts` |
| Crisp Pixel treatment: pixel passes, material ramp, full-resolution lettering, styling controls | `src/render/crisp.ts`, `src/treatments/crisp.ts`, `CRISP_KIT_STYLE` in `src/christmas/style.ts` |
| Merry Christmas template (owner design): plan and object manifest, set and decoration, fire, gift and flexible ribbon, envelope and folded letter, reveal, camera route, timeline, letter, attendance demonstration, pixel icons, page, audio | `src/templates/merry-christmas/`; review route `src/dev/merry-christmas.ts`, `merry-christmas.html`; checks `e2e/merry-journey.mjs`, captures `e2e/merry-beats.mjs`, `e2e/merry-stops.mjs`, before/after costs `e2e/merry-compare.mjs`, recordings `e2e/merry-record.mjs`, plan diagram `e2e/merry-plan.mjs`; tests `tests/merry-christmas.test.ts` |
| Probes and checks | `e2e/kit.mjs` (Christmas kit), `e2e/christmas.mjs` (Christmas journey), `e2e/crisp.mjs` (Crisp Pixel), `e2e/review.mjs` (captures + lifecycle checks), `e2e/motion.mjs`, `e2e/perf.mjs`, `e2e/record.mjs`, `e2e/hitch-strip.mjs`, `tests/` |

Asset provenance is recorded in [docs/ASSETS.md](docs/ASSETS.md).

## Documentation

| Document | Purpose |
|---|---|
| [Product](docs/PRODUCT.md) | Customer journey, catalogue, survey, mobile interface and accounts |
| [Pricing and payments](docs/PRICING-PAYMENTS.md) | Provisional packages, manual verification, quote protection and release |
| [Production and review](docs/PRODUCTION-REVIEW.md) | Visible checklist, edits, comments, version approval and delivery |
| [Development plan](docs/DEVELOPMENT.md) | Stage dependencies, component boundaries and engineering rules |
| [Graphics comparison](docs/stages/01-GRAPHICS-COMPARISON.md) | Claude's first implementation task and review gate |
| [Graphics comparison review](docs/reviews/GRAPHICS-COMPARISON.md) | Stage 1 evidence, measurements, limitations and the final Stage 1 adjustments |
| [Christmas kit review](docs/reviews/CHRISTMAS-KIT.md) | Stage 2 pass 2: component inventory, conventions, anchors, evidence, measurements and limitations |
| [Invitation reveal review](docs/reviews/INVITATION-REVEAL.md) | Palm hold, card reveal, reading view and room-arrival look-around: interfaces, settings, checks, cost and limitations |
| [Merry Christmas review](docs/reviews/MERRY-CHRISTMAS.md) | The owner's Christmas design: refinement checklist, conflicts and resolutions, layout and route, evidence, checks, measurements, limitations, remaining Stage 2 work and completion criteria |
| [Template workflow](docs/templates/TEMPLATE-WORKFLOW.md) | The reusable method for building the next catalogue template: brief, plan and object manifest, camera route, interactions, reveal, internal visual checks, regression validation, owner review |
| [Crisp Pixel review](docs/reviews/CRISP-PIXEL.md) | Christmas styling comparison: Crisp Pixel against Detailed 3D, resolution choice, controls, checks, cost and limitations |
| [Christmas journey review](docs/reviews/CHRISTMAS-JOURNEY.md) | Stage 2 camera/reveal demonstration: top-down plan, camera stops, beats, checks, measurements and limitations |
| [Stage 2 hands-and-objects review](docs/reviews/STAGE-2-HANDS-OBJECTS.md) | Component boundaries, checks, evidence, measurements and limitations of Stage 2 pass 1 |
| [Assets](docs/ASSETS.md) | Source and licence notes for every shipped asset |
| [Open decisions](docs/OPEN-DECISIONS.md) | Questions that must stay visible until resolved |
| [Diva lessons](docs/DIVA-LESSONS.md) | Prior project outcomes and reusable production method |
| [Reusable design brief](docs/templates/3DWII-DESIGN-BRIEF.md) | Structure for designing an occasion-specific experience |
| [Decision history](docs/DECISIONS.md) | Authority, approved rules, provisional choices and next milestone |

## Repositories and reference

- Development and progress for this product belong in this private repository.
- [Diva-2026](https://github.com/sarva-uttam/Diva-2026) is the completed reference project.
- [The deployed Diwali experience](https://diva-2026.vercel.app/) demonstrates the intended kind of experience.
- Its [working invitation URL](https://diva-2026.vercel.app/?preview=diwali3) was confirmed by the owner to display an image in WhatsApp.

Diva-2026 demonstrates Three.js environments, pixel-styled rendering, rigged hands, sprite altar artwork and a keyed couple video. Those assets and code require inspection before reuse. Source packs and some recordings are outside Git.

## Ownership and licensing

Uttam Torry is the sole owner-admin at launch and approves catalogue designs and production stages. The repository currently carries an MIT licence. Asset licences and any third-party media require their own records. The business's intended code and asset licensing remains an owner decision.
