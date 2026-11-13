# Asset record

Every file or generated asset that ships in the comparison build, with its source. Update this before adding any asset.

| Asset | Where | Source | Status |
|---|---|---|---|
| First-person arms mesh and rig, "Bloo arms v1" (1,289,148 bytes GLB, 2 × 20 bones, 13,000 skin triangles per arm) | `public/models/reference-hands/bloo-arms-v1.glb`, rig data `src/hands/rig-stats.json` | Copied unchanged from the owner's Diva-2026 repository (`models/bloo_hands/v1/`, branch `feature/couple-music-hud-fireworks` @ 8e03b51). Generated there by the repository's own Blender script `tools/bloo_hands/build_arms.py` (signed-distance anatomy meshed in code, no third-party mesh). SHA-256 `448c8dcdb1df3a78b40f8979badf879f0225f95b679a944fe940f5e4c1bc4e8b` | **Placeholder** to prove the hand mechanism. Its embedded sleeve/cuff textures and the six bangles per wrist are not used. Production hands need an owner decision |
| Arm IK, finger pose and contact solver | `src/hands/rig.ts` | Ported from Diva-2026 `src/v3/chars/bloo/arms.ts` (same commit); bangles removed, materials supplied per treatment. Stage 1 refinement: fixed elbow-hinge sign (no per-frame branch switch) and a one-off grip solve (`settleGrip`) | Reused code, owner's project, modified |
| Pixel upscale pass | `src/render/pipeline.ts` | Adapted from Diva-2026 `src/v3/render/pixel.ts` | Reused code |
| Pause-reason controller | `src/app/pause.ts` | Adapted from Diva-2026 `src/v3/pause.ts` | Reused code |
| Room, table, box prop, card, textures, contact shadows | `src/scene/`, `src/render/textures.ts`, `src/render/card.ts` | Procedural geometry and canvas patterns written for this stage (wood grain, plain weave, paper, plaster, planks, rug) | **Placeholder** comparison room and prop |
| Test prop 2: table lantern (base, posts, glass panes, cap, roof, lugs, arched handle, candle, flame) and its contact geometry | `src/props/lantern.ts` | Procedural geometry written for Stage 2 (three.js boxes, cylinders, a half torus and planes); colours from palette slots, flame colour fixed in code | **Placeholder** prop for the hands-and-objects component |
| Christmas kit components (floor, walls, corner, trim, doorway with hinged door, window, ceiling, console table, pedestal, mantel shelf, tree, wreath, garland, garland corner cluster, garland end drop, baubles, string lights, gifts, candlestick, rug, bowl of baubles) | `src/christmas/` | Procedural three.js geometry written for Stage 2 pass 2 and its refinement (boxes, cylinders, lathe, torus, tube, extruded star, instanced fronds, pine-cone lathe); no downloaded or purchased assets | **Development kit**, pending owner review |
| Christmas wrapping-paper and rug patterns (candy stripe, polka dot, tartan, stars, harlequin, medallion rug), light-source halo sprite, evening reflection environment | `src/render/textures.ts` (masks), `src/christmas/glow.ts`, `src/christmas/lighting.ts` | Drawn in code at load time (no image files); bloom option uses three.js `UnrealBloomPass` from the existing dependency | **Development kit**, pending owner review |
| Needle and brushed-metal patterns | `src/render/textures.ts` (`needles`, `brushed`) | Generated in code | Kit textures |
| Kit lighting environment | three.js `RoomEnvironment` via PMREM | Generated at runtime by three.js (MIT) | Library |
| Review recordings (WebM, VP9) | `docs/reviews/stage-2/media/` | Rendered from this repository's scene by `e2e/record.mjs` and encoded with the ffmpeg build that playwright-core installs. No third-party footage | Review evidence |
| Hand skin, nail, sleeve and cuff materials | `src/treatments/*.ts` (`skin`, `nail`), `src/hands/arms.ts` | Written for this stage; the GLB's own materials and embedded textures are replaced. Detailed 3D skin is a `MeshPhysicalMaterial` with a soft sheen (no subsurface scattering); sleeve and cuff use the procedural weave | **Placeholder** materials on placeholder hands |
| Music tracks "Soft bells" and "Warm pad", reveal chime | `src/app/audio.ts` | Synthesised in the browser with Web Audio (`OfflineAudioContext`) from code in this repository. No recordings or samples | Comparison sample |
| Room environment lighting (detailed treatment) | three.js `RoomEnvironment` | Generated at runtime by three.js (MIT) | Library |
| three.js 0.187.0 | npm dependency | MIT licence | Library |

The card typeface is the browser's Georgia/Times serif and the page uses the system UI font. No web fonts are bundled.
