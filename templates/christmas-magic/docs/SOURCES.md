# Sources, integration decisions and rights

## Source revision

| Item | Value |
| --- | --- |
| Source branch | `experiment/christmas-main-action` (Project-Enveloped, formerly Big-Project-2026) |
| Source commit | `28854e2` — tag `checkpoint/christmas-main-action-28854e2` |
| Copied | exactly the files imported by `src/experiments/christmas-action/main.ts` (found with `tsc --listFilesOnly`), their CSS and image imports, `src/config/sample-invitation.json`, the music file, the unit tests that import only these files, `package.json`/`package-lock.json`, `tsconfig.json`, `vitest.config.ts`, and `e2e/christmas-action-step5b-checks.mjs` (now `e2e/step5-checks.mjs`) |
| Entry | `christmas-action.html` → `index.html` |

## Reusable components (copied, not shared)

| Component | Path here | Origin |
| --- | --- | --- |
| Hands (forearm, pose, clips, contact) | `src/components/hands/` | `feature/hand-forearm-component` @ 7ec7b9e, taken into the main-action branch as 9e1602f |
| Action trigger | `src/components/action-trigger/` | `experiment/christmas-room-8ref` @ 9c72ff9 |
| Hinged door | `src/components/hinged-door/` | `experiment/christmas-room-pixel-01` @ 299ccc4 |
| Room 08 environment, room 01 kit | `src/experiments/christmas-room-08/`, `src/experiments/christmas-room-01/` | the same two experiment branches |
| Crisp Pixel pipeline, Christmas kit, props, journey | `src/render/`, `src/treatments/`, `src/christmas/`, `src/props/`, `src/scene/` | `feature/christmas-crisp-pixel`, `feature/christmas-kit`, `feature/christmas-invitation-reveal`, `feature/christmas-journey` (all contained in 28854e2) |

If a component is improved later, update this copy deliberately; there is no shared package yet.

## Branch comparison (23 November 2026)

All remote Christmas branches are ancestors of 28854e2 except `feature/merry-christmas-visual-refinement` (fc88fde, one
WIP commit, "awaiting owner review"). It changes `src/templates/merry-christmas/*`, its tests, review images and a
template workflow note — the separate Merry Christmas route, not imported by this template. Decision: keep it as an
alternative experiment (tag `checkpoint/merry-christmas-visual-refinement-fc88fde`); the main-action version is canonical.

## Rights and assets

| Asset | File | Source | Status |
| --- | --- | --- | --- |
| Music "Christmas magic" (2,885,900 bytes) | `public/audio/christmas-magic/christmas-magic.mp3` | Supplied by the owner; generated with Suno (usesuno.com) | **Commercial licence unconfirmed** — depends on the Suno plan used. Do not treat as cleared |
| Decorative frame (base, star, holly) | `src/experiments/christmas-action/ui/assets/` | Cleaned from the owner's supplied Christmas stationery frame image | **Source and commercial rights to be confirmed** by the owner |
| Enveloped emblem and wordmark | `ui/brand.ts` | Redrawn as vectors from the owner's concept board (concepts 09 and 20) | Owner's brand concepts; final artwork not supplied |
| Room, props, hands, medallions, ornaments | source code | Procedural three.js geometry and canvas/SVG drawn in code; owner reference images guided appearance only and are not included | Project code |
| three.js 0.187.0 | npm | MIT | Library |

Owner reference images, recordings and private references are not in Git; they remain on the development computer
alongside the source experiment worktrees.
