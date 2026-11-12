# Big-Project-2026 — 3DWII Invitations

A mobile-first invitation service built around owner-designed interactive 3D experiences.

**Current milestone — Stage 1 refinement awaiting owner review.** Detailed 3D was selected as the visual direction; its approval as the reusable graphics base is pending this refinement review and a physical-phone evaluation. The comparison (Pixel and Soft 3D kept as options) is on the `feature/graphics-comparison` branch. See [the review report](docs/reviews/GRAPHICS-COMPARISON.md). Catalogue, accounts, payments, survey and RSVP are not built. Nothing is deployed.

## Product

Customers browse prepared designs, play sample previews, add event details, select an approved colour palette and choose or upload music. The owner prepares their invitation after verifying a deposit. Customers inspect private previews in **My invitations**, comment and approve. The owner verifies the remaining payment and explicitly releases the guest links. RSVP responses belong to the customer's invitation dashboard.

**3DWII** is our working shorthand for an interactive 3D invitation webpage. The experience uses owner-directed camera movement and guest taps. First-person hands lead the interaction.

The browser application is designed around mobile use, with later app packaging planned. The initial physical test device is the owner's Samsung S24 Ultra.

## Start here

1. Read [CLAUDE.md](CLAUDE.md).
2. Read [the approved product decisions](docs/PRODUCT.md).
3. Read [the open decisions](docs/OPEN-DECISIONS.md).
4. Execute [the graphics-comparison brief](docs/stages/01-GRAPHICS-COMPARISON.md) and stop for owner review.

## Run the graphics comparison (Stage 1)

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
node e2e/perf.mjs    # Detailed 3D cost probe: main vs shadow passes, resolution comparison
```

`e2e/hitch-strip.mjs` renders consecutive frames of the reach from two builds side by side (used for the Stage 1 before/after evidence; see the script header).

`e2e/review.mjs` drives the Chromium that `playwright-core` manages (`npx playwright-core install chromium` if missing, or set `CHROMIUM_PATH`). It writes screenshots and `results.json` to `docs/reviews/graphics-comparison/`.

### Review views

| URL (append to the server address) | Shows |
|---|---|
| `/?t=pixel`, `/?t=soft`, `/?t=detailed` | The comparison page with the chosen treatment |
| `&view=opening` / `interaction` / `reveal` | Repeatable presets: the journey is replayed to that exact moment and paused |
| `&palette=lagoon-evening` | Second comparison palette (default `marigold-dusk`) |
| `&music=warm-pad` | Second generated track (default `bells-loop`) |
| `&reduced=1` | Force reduced motion (otherwise follows the system setting) |
| `/dev.html?...` | Same scene plus frame timing, draw calls, triangles, contact/reach probes, orbit inspection, **Slow pickup** (playback speed 0.25×), playback-speed, pixel-width and render-resolution selectors. `&speed=0.25` slows the journey, `&pr=1.5` caps the pixel ratio (Soft/Detailed), `&hud=0` hides the panel, `&chrome=0` hides page controls |

On the page: the treatment buttons and palette swatches sit at the top, **Views** opens the presets and music choice, and **Pause/Mute/Restart** sit at the bottom right. While the revealed card is held, **Details** (bottom left) opens the same invitation text as an accessible sheet. Switching treatment keeps the current journey moment.

### Open the review build on the Samsung S24 Ultra

Shortest route: USB with Chrome's port forwarding (no network setup, works under WSL2).

1. Phone: enable Developer options → USB debugging; connect it to the PC by USB and accept the prompt.
2. PC: `npm run build:review && npx vite preview --host 127.0.0.1 --port 4173 --outDir dist-review` (keep it running).
3. PC, desktop Chrome: open `chrome://inspect/#devices` → **Port forwarding…** → add `4173` → `localhost:4173`, tick **Enable port forwarding**.
4. Phone, Chrome: open `http://localhost:4173/?t=detailed` (comparison page) or `http://localhost:4173/dev.html?t=detailed` (with diagnostics).

Alternatives: `adb reverse tcp:4173 tcp:4173` does the same from a terminal; on the same Wi-Fi, run the preview with `--host 0.0.0.0` and open `http://<PC-address>:4173/` (under WSL2 this also needs mirrored networking or a Windows port proxy). Step-by-step review list: [the review report](docs/reviews/GRAPHICS-COMPARISON.md#phone-review-s24-ultra-pending).

### Source map

| Concern | Location |
|---|---|
| Template ID/version, palettes, music list, sample text, config validation | `src/config/template.ts`, sample `src/config/sample-invitation.json` |
| All timings and all guest-facing text | `src/config/timing.ts`, `src/config/copy.ts` |
| Room floor plan and prop dimensions | `src/scene/plan.ts` |
| Camera keyframes (owner-directed route) | `src/scene/route.ts` |
| Journey state machine (beats, ownership, counters) | `src/scene/journey.ts` |
| Choreography: camera, carrier, lid/card, hand targets, idle-sway springs, reveal presentation | `src/scene/director.ts` |
| Room and prop construction (shared layout) | `src/scene/room.ts`, `src/scene/prop.ts`, `src/scene/kit.ts` |
| Treatments (materials, lights, renderer settings, geometry detail) | `src/treatments/pixel.ts`, `soft.ts`, `detailed.ts` |
| Pixel pass, palette registry/disposal, procedural textures, card face | `src/render/` |
| First-person arm rig and placeholder hand mesh | `src/hands/rig.ts` (ported from Diva-2026), `src/hands/arms.ts`, `public/models/reference-hands/` |
| Page, lifecycle, audio, loading/errors | `src/app/` |
| Development route | `src/dev/dev.ts`, `dev.html` |
| Probes and checks | `e2e/review.mjs` (captures + lifecycle checks), `e2e/motion.mjs`, `e2e/perf.mjs`, `e2e/hitch-strip.mjs`, `tests/` |

Asset provenance is recorded in [docs/ASSETS.md](docs/ASSETS.md).

## Documentation

| Document | Purpose |
|---|---|
| [Product](docs/PRODUCT.md) | Customer journey, catalogue, survey, mobile interface and accounts |
| [Pricing and payments](docs/PRICING-PAYMENTS.md) | Provisional packages, manual verification, quote protection and release |
| [Production and review](docs/PRODUCTION-REVIEW.md) | Visible checklist, edits, comments, version approval and delivery |
| [Development plan](docs/DEVELOPMENT.md) | Stage dependencies, component boundaries and engineering rules |
| [Graphics comparison](docs/stages/01-GRAPHICS-COMPARISON.md) | Claude's first implementation task and review gate |
| [Graphics comparison review](docs/reviews/GRAPHICS-COMPARISON.md) | Stage 1 evidence, measurements, limitations and owner decisions requested |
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
