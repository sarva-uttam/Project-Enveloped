# Lessons from Diva-2026

## Evidence and limits

This summary combines the owner's reviews, reported development outcomes in the conversation, and repository reports read while preparing the project plan. It is a retrospective rather than a complete verbatim prompt archive.

Diva-2026 source and history live in a separate repository. Some original prompts, art packs and local recordings are outside Git. Exact prompt wording should be quoted only from an available original.

## Production turning points

| Work | Outcome and lesson |
|---|---|
| Initial playable journey | Established actions, route and replay before final polish |
| Palette/lighting, foyer architecture, foyer dressing, hallway architecture and hallway dressing | Small scope and matched review views made defects easier to isolate |
| Sprite extraction and altar integration | Layered art worked for the controlled prayer-room camera |
| Voxel, sprite handover and procedural full-body experiments | Passing checks did not establish visual acceptance. Close views exposed style and source continuity problems |
| Reference-driven hands and offering-table pickup | First-person hands focused the interaction and preserved one prop through table, hands and floor ownership |
| Smoke lifecycle repair | Rise, formation, readable hold and dissipation needed explicit states and visible unpaused elapsed time |
| Couple video | A fixed camera-facing placement worked with planned views. Frame clipping required a better source clip. Scale had to follow subject bounds and shoe line |
| Geometry optimisation | Fewer calls could mean more visible triangles. Software-rendered timings were not phone measurements |
| Music, fireworks, pause and share | Whole-journey lifecycle and restart behaviour mattered |
| Deployment and WhatsApp preview | Correct branch/build and actual client preview required verification beyond localhost |

## Documented milestones

- Stage 3 entrance draw calls were reported as 1,078 to 172, with higher triangle cost.
- The smoke fix at 241b870 reported 91/91 journey checks and corrected earlier slow-frame timing failures.
- The later couple/fireworks work at 4b8dbba reported 119/120 journey checks, with one documented timing failure.
- rc2 at 86514c4 removed download and passed its reported build/typecheck and 41 unit checks.
- f2d178c added the landscape preview and matching versioned share URL. The owner subsequently supplied a WhatsApp screenshot showing the image.
- 8e03b51 hid initial HUD controls and revealed them after two seconds. Deployment and focused checks were recorded, with visual browser verification blocked in that environment.

These results belong to their commits. They are not tests of Big-Project-2026 or proof of current device coverage.

## Current six-phase production workflow

1. Build the initial environment from a main reference.
2. Complete it with consistent additional views, boundaries and exploration/planning tools.
3. Author the owner's directed camera journey.
4. Develop the main action, reveal, reading and ending.
5. Add framing, controls, branding, music and response functions.
6. Validate, obtain the release decision, deploy and verify the public experience.

The earlier eight-item retrospective is superseded by the owner's current six-phase template workflow. See [the detailed workflow](../workflow/README.md).

A [privacy-clean Divali foundation](../legacy/diva-2026/README.md) now preserves source mechanisms, generic artwork, a cleaned hand model, floor-plan data and phase-by-phase reuse guidance. It excludes the original private dedication and personal media. Historical source outcomes above remain retrospective, not acceptance of a new template.

The new product adds accounts, quoting, managed production, payment verification, privacy, releases and RSVPs around that experience.

## Prompt structure that helped

Useful instructions specified the scene's starting state, guest input, action beats, timing, final state and invariants. Small art stages provided exact review views and a clear approval boundary.

Use wording such as:

- Build this specified stage and provide a working review route.
- Preserve a recoverable baseline and compare matched viewpoints.
- Keep exactly one carried object and preserve its transform through ownership changes.
- Tie the effect to the live world anchor.
- Report checks actually run, skipped checks and unresolved defects.
- Record branch, commit and push/deployment status.

These examples are reconstructed reusable instructions. The success came from implementation, references, review and iteration together.

## Avoid repeating the expensive mistakes

Inspect the source before committing to a new character method. Use generous safe framing in generated animation references. Test close-up source consistency before assembling a sprite sequence. Preserve guest-readable text time under slow rendering. Avoid treating an initial localhost success as production/device acceptance.
