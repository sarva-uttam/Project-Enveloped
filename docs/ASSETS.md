# Asset record

Every file or generated asset that ships in the comparison build, with its source. Update this before adding any asset.

| Asset | Where | Source | Status |
|---|---|---|---|
| First-person arms mesh and rig, "Bloo arms v1" (1,289,148 bytes GLB, 2 × 20 bones, 13,000 skin triangles per arm) | `public/models/reference-hands/bloo-arms-v1.glb`, rig data `src/hands/rig-stats.json` | Copied unchanged from the owner's Diva-2026 repository (`models/bloo_hands/v1/`, branch `feature/couple-music-hud-fireworks` @ 8e03b51). Generated there by the repository's own Blender script `tools/bloo_hands/build_arms.py` (signed-distance anatomy meshed in code, no third-party mesh). SHA-256 `448c8dcdb1df3a78b40f8979badf879f0225f95b679a944fe940f5e4c1bc4e8b` | **Placeholder** to prove the hand mechanism. Its embedded sleeve/cuff textures and the six bangles per wrist are not used. Production hands need an owner decision |
| Arm IK, finger pose and contact solver | `src/hands/rig.ts` | Ported from Diva-2026 `src/v3/chars/bloo/arms.ts` (same commit); bangles removed, materials supplied per treatment | Reused code, owner's project |
| Pixel upscale pass | `src/render/pipeline.ts` | Adapted from Diva-2026 `src/v3/render/pixel.ts` | Reused code |
| Pause-reason controller | `src/app/pause.ts` | Adapted from Diva-2026 `src/v3/pause.ts` | Reused code |
| Room, table, prop, card, textures, contact shadows | `src/scene/`, `src/render/textures.ts`, `src/render/card.ts` | Procedural geometry and canvas patterns written for this stage | **Placeholder** comparison room and prop |
| Music tracks "Soft bells" and "Warm pad", reveal chime | `src/app/audio.ts` | Synthesised in the browser with Web Audio (`OfflineAudioContext`) from code in this repository. No recordings or samples | Comparison sample |
| Room environment lighting (detailed treatment) | three.js `RoomEnvironment` | Generated at runtime by three.js (MIT) | Library |
| three.js 0.187.0 | npm dependency | MIT licence | Library |

The card typeface is the browser's Georgia/Times serif and the page uses the system UI font. No web fonts are bundled.
