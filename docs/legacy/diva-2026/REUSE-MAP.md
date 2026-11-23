# Reuse map

## Source generations

The main version combines a Three.js journey under src/v3 with a previous Canvas renderer. The later feature revision changes the entrance interaction from a character handover to picking up a diya at an offering table, adds environment detail, replaces some modelling with sprite compositions and improves smoke/audio/control behaviour.

Prefer the later offering-table interaction for a non-personal starting proposal. The original handover mechanics remain useful for a future anonymous host/guest action if explicitly chosen. Do not restore a private character or romance scene to make an old test pass.

## Mechanism inventory

| Mechanism | Main snapshot location | Later material |
|---|---|---|
| Crisp Pixel WebGL renderer | src/v3/render/pixel.ts | Compare final materials/textures; retain integer nearest-neighbour enlargement |
| Software rasteriser | src/engine/raster3d.ts | Alternative/reference rather than a mandate to replace Three.js |
| House/room construction | src/v3/world/interior.ts, kit.ts, exterior.ts | foyerArch, foyerProps, hallArch, hallDressing, hallProps, merge |
| Procedural textures | src/v3/render/textures.ts | texturesFoyer and revised texture generation |
| Diya and live wick/flame | src/v3/chars/diya.ts | Revised diya and offeringTable construction |
| First-person arm mechanics | src/v3/chars/rig.ts, fpArms.ts | Articulated imported-arm control/carry code and model-building scripts |
| Shrine/rangoli | src/v3/world/shrine.ts, textures.ts | spriteAltar plus 52 separate altar/decorative sprites |
| Interaction state | src/v3/story/machine.ts | Revised pickup states and message timing |
| Camera/action direction | src/v3/story/director.ts | Revised pickup, room route and outside transition |
| Smoke messages | src/v3/ui/smoke.ts | wishSmoke: rise, formation, readable hold and dissipation |
| Audio | src/v3/audio.ts | Crossfade/ducking/gain buses, pause and replay; recorded files excluded |
| Pause | Entry-point lifecycle | Dedicated pause helper |
| Share | Entry-point UI | Pure share URL rules, local-address rejection and WhatsApp link encoding |
| Sky greeting | src/v3/world/greeting.ts | Projection-based ascent, letter mask/voxel geometry |
| Fireworks | src/v3/world/fireworks.ts | Bounded effects, revised visuals and sound scheduling |
| QA/development | tests, e2e, dev/lab/review entry points | Contact, smoke, pacing, performance, review presets and source extraction tools |

All paths in this table refer to .txt snapshots beneath reference-snapshots/initial-implementation or reference-snapshots/refined-implementation, not active src files in Big-Project-2026.

## Design invariants worth retaining

One portable diya persists through table/hand/floor ownership. Its world transform must remain continuous at transfer. The flame belongs at the wick in the lip channel, not the bowl's centre. Target-lamp wicks are approached in their actual orientation.

Input is phase-specific. Stale, held or repeated taps cannot skip actions or ignite several lamps at once. The three lamps progress in order and can reopen already-read messages without duplicating ignition.

The rangoli already exists on the floor, but doors, view direction, distance and the carried lamp conceal it until the kneeling reveal. Use visibility masks to verify the intended reveal rather than spawning it late to hide geometry problems.

Keep motion and viewing direction independently authored. Door clearance, curve direction and prayer-room placement all follow one spatial plan.

A height-only ascent uses projection bounds to clear the house, allow a sky-only interval and reveal the greeting. If letter count/size changes, solve the framing again.

## Integration gaps

These are reference snapshots, not a runnable anonymised clone. Removing portraits/full-body builders and private media deliberately leaves old imports/asset lookups unresolved. The character helper files retain generic arm/geometry excerpts; the old portrait builders are absent.

The extraction tool no longer includes private character crops/gaze variants. A new generic hand source sheet is needed if re-running its hand extraction. The dependency-lock snapshot is version-reference data with integrity fields omitted, not an npm-ci lockfile.

Historical romance-stage labels and generic pose/transition algorithms may remain as technical references, but the future template brief uses a non-personal garden/house ending. Replace that wiring explicitly.

Use the newer universal hand component when it is suitable. The archived Divali arm model supplies an additional styled reference; its proportions, clothing and joint interface are not the universal default.

Do not transplant the old state machine into Christmas. Port small mechanisms behind the new runtime's lifecycle and configuration, and run the adapted tests.
