# Christmas room 08: input (verbatim) and reference inventory

This is the owner's prompt for the eight-reference environment demo, preserved exactly as supplied on 18 November 2026,
followed by the inventory of the eight references. The references are not committed. They are extracted, unchanged, to
`~/projects/Big-Project-2026-experiments/references/christmas-room-08/extracted/`, outside the repository.

## Reference inventory

The source archive is `c:/Users/uttam/Downloads/reference images 8.zip` (23,992,125 bytes, SHA-256
`694025150862fb4470d8f0780532558978b396623ed5cde337592f69763ac651`). No annotated floor plan was supplied with this brief.

| # | File | Pixels, bytes | Depicts (assigned role) |
|---|---|---|---|
| 1 | `Festive pixel-art Christmas room, north view-1.png` | 1536 × 1024, 3,461,813 | **Fireplace wall** (north): tapered stone chimney, wreath, stockings, mantel village and nutcrackers; tree and window left; shelving, armchair and sofa right; coffee table on the snowflake rug |
| 2 | `Pixel-art Christmas room, west view-2.png` | 1672 × 941, 3,187,871 | **Window and tree wall** (west): curtained window with swag and bows, the snowy village outside; tree with presents and train; rocking horse; side table with gingerbread house; the door at the left edge |
| 3 | `Festive Christmas room, eastward view-3.png` | 1672 × 941, 3,008,810 | **Seating and shelving wall** (east): sofa with pillows and throws, armchair with teddy and Santa hat, plain board wall with garland and bows; fireplace and shelving left; door at the right edge |
| 4 | `Southward Christmas Room with Open Door-4.png` | 1536 × 1024, 3,142,592 | **Entrance wall from inside** (south): the door open inward, wreath on its inside face, garland and bows round the frame; side table and poinsettia; window at the right edge |
| 5 | `Christmas vaulted ceiling with lantern and garlands-5.png` | 1536 × 1024, 2,822,782 | **Ceiling**: barrel vault of planks on curved ribs with a crown beam; brass lantern on a chain; garlands with lights, berries and cones; hanging stars, snowflakes and bows |
| 6 | `Overhead Christmas room in pixel art-6.png` | 1199 × 1312, 2,943,926 | **Floor and overhead layout**: the whole plan, with the porch below. Used as the spatial authority |
| 7 | `Snowy Porch Facing a Closed Wreathed Door-7.png` | 1536 × 1024, 2,559,261 | **Porch facing the decorated door**: closed panelled door with wreath, garland and three bows, wall lanterns, timber posts on stone pillars, braces, snowy pines |
| 8 | `Lantern-lit porch overlooking a snowy village-8.png` | 1536 × 1024, 3,028,758 | **Porch looking outward**: pillars and posts with hanging lanterns, steps down, a winding path through snowy pines and berry bushes to a village with a church on a hill, starry sky |

SHA-256 of each file:
- 1: `9c4bbf602a42ca20bf85789a70aaad0a5ca650a2bc54449f5a8cdb35dc954f56`
- 2: `86517b32d5e0783711d4bf89a815dd791ba68698380d0906b841a64780b9e275`
- 3: `51ec825cfca757d910ffa88f06f87c18c511df93ef83b0ea1cf836cbf1d0596d`
- 4: `dfcca5347d8fdb819d08a30c7941a7e333ca09568523e46a165a29b6255de12e`
- 5: `6f5f879148b91876637806943806bf174ed425f8d229a35f024dbe6c447856a2`
- 6: `672b46f4774b82fda9e8b09465b105fdee822031b9d0ab4ab6b947535cb21c10`
- 7: `887cd45973c13c2e7ed13bfb5315e48e7372252e150f8ba4ec3cc8011a786ac9`
- 8: `44de10f26edb43101047e1cbef9dddd4ca475fc863f3633252b403a318177f59`

---

We are working on Big-Project-2026.

Create a SEPARATE DEMO to test building a coherent 3D Christmas environment from the eight supplied reference images.

Do not merge this demo with the existing guest view, replace the one-image experiment, or modify the Christmas production work. Inspect repository instructions and working state first; use an isolated experiment directory and review route.

GOAL

Use all eight images as the primary visual direction for one complete, attractive Crisp Pixel 3D environment.

This is one implementation brief followed by your own inspection and fixes before delivery. Do not use the old questionnaire or wait for feedback between implementation sections.

REFERENCES

Extract and inspect every image before building. Identify which depicts:
- Fireplace wall.
- Window and tree wall.
- Seating and shelving wall.
- Entrance wall from inside.
- Ceiling.
- Floor / overhead layout.
- Porch facing the decorated door.
- Porch looking outward.

Use the annotated floor plan, if supplied, for spatial relationships. Use the images for appearance, materials, decoration and atmosphere.

These are visual references, not guaranteed geometrically consistent photographs. Reconcile minor contradictions into one sensible room. Do not duplicate furniture, doors or windows simply because they appear in multiple images. Briefly record material conflicts and your chosen interpretation.

BUILD

Create actual 3D architecture, furniture and major props with convincing depth, including exposed sides and backs. Do not substitute a panorama, skybox or full-room image planes for the environment.

Small decorative details may use textured planes where appropriate.

Preserve the references’ rich Christmas atmosphere:
- Vibrant cranberry reds, deep greens and warm gold.
- Deliberate, crisp pixel detail.
- Layered foliage and recognisable decorations.
- Distinct wood, stone, fabric, brass and glass.
- Warm local lighting with enough gentle fill to keep the room readable.
- A coherent snowy exterior visible from the porch and windows.

Prioritise composition, major silhouettes and material quality before tiny details. Avoid plain placeholder furniture, excessive orange lighting, blurry textures and indiscriminate pixelation.

EXPLORATION FOR REVIEW

Make the demo freely explorable so the owner can inspect all sides.

Reuse existing navigation mechanics if available without changing their existing consumers. Otherwise provide minimal demo-only controls:
- Touch joystick for walking and drag-to-look.
- WASD/arrow keys and mouse-drag looking on desktop.
- Comfortable standing height and walking speed.
- Solid boundaries at porch edges, walls and substantial furniture.
- No flying, jumping or walking through objects.

Use a temporary icon-only joystick toggle at the top-left, with an accessible name and no visible wording.

Make the entrance traversable. If existing door mechanics can be reused cleanly, use them; otherwise keep the door open and explain that limitation. Do not develop new door or hand actions for this environment trial.

SCOPE

Do not build a directed cinematic journey, main action scene, invitation content, hands or ending.

Keep this demo accessible only through its separate review route. Do not add it to the existing guest interface or make it the default experience.

VALIDATION

Review in desktop mobile portrait presentation at 384 × 832. Physical-phone testing is deferred.

Inspect reference-matched views of all four walls, ceiling, floor and both porch directions. Explore between them to check that the room connects coherently.

Fix runtime errors, missing assets, clipping, broken navigation and obvious visual defects before delivery. Run relevant checks.

Report visual quality, navigation behaviour and performance separately. State browser, renderer and viewport for measurements; do not infer phone performance from desktop software rendering.

DELIVERY

Retain:
- This exact prompt and an inventory of the eight references.
- Assumptions and reference conflicts resolved.
- Eight labelled reference-matched screenshots.
- A short exploration recording.
- Validation results and remaining limitations.
- The demo’s directory, branch/commit and review URL or launch instructions.

Compare the result candidly with the existing one-image experiment, using comparable views where possible. Distinguish improvements from additional references from improvements inherited through reused code. State whether this was a fresh environment build or an adaptation.

Deliver the first result for owner review. Do not merge, deploy, integrate into the guest view or mark it approved.
