# Christmas room 08: eight-reference environment demo (first result)

**Status: separate demo, first result for owner review. Not approved, not merged, not deployed, and not integrated into the
guest view or any template.** It is reachable only through its own review route, `christmas-room-08.html` (review build).

- **Inputs:** the prompt and the inventory of the eight references are preserved in [PROMPT.md](PROMPT.md). The references are
  not committed.
- **Type of build:** an **adaptation**. The architecture, porch, exterior, navigation and textures were built new for this
  demo. Experiment 01's build kit, decorations and furniture were reused (see "What was reused").

## Evidence

| What | Where |
|---|---|
| Eight labelled reference-matched screenshots (384 × 832) | `captures/ref-1-fireplace-wall.png`, `ref-2-window-and-tree-wall`, `ref-3-seating-and-shelving-wall`, `ref-4-entrance-wall-inside`, `ref-5-ceiling`, `ref-6-floor-and-layout`, `ref-7-porch-facing-door`, `ref-8-porch-looking-outward` |
| Exploration stills between those views | `captures/explore-a-doorway-threshold`, `-b-tree-corner`, `-c-shelving-armchair`, `-d-sofa-to-door`, `-e-house-corner-west`, `-f-house-corner-east` |
| Exploration recording (17.2 s, 720 × 1560 VP9 WebM, 26.6 MB) | `~/projects/Big-Project-2026-experiments/recordings/christmas-room-08-exploration.webm`, SHA-256 `6bccd7f94381b48935472af2e104d1bb346be2ee6b3a7dc1fe6000be0a4bd894`, with its `.json` (input timeline, poses). Kept out of Git. Regenerate with `node e2e/christmas-room-08-record.mjs`. |
| Frames from the recording, every 0.5 s | [exploration-frames-every-0.5s.png](exploration-frames-every-0.5s.png) |
| Comparison with experiment 01 | [compare-with-experiment-01.png](compare-with-experiment-01.png) |
| Side-by-sides with the references | Outside Git, because they embed the references: `~/projects/Big-Project-2026-experiments/references/christmas-room-08/side-by-side/view-1.png` … `view-8.png` |
| Validation and measurements | [captures/results.json](captures/results.json), [captures/perf-matched-exp01-room08.json](captures/perf-matched-exp01-room08.json) |

## How the references were read

- **Spatial authority:** reference 6, the overhead view. No annotated floor plan was supplied, so reference 6 serves as the plan.
  It is not to scale; it is read as a 5.2 m × 5.8 m room (`layout.plan()`).
- **The room** (x east, z south):
  - the fireplace centred on the north wall;
  - the tree corner north-west, with presents, the toy train and the rocking horse;
  - the window on the west wall;
  - shelving in the north-east corner, the armchair angled out of it, and the sofa along the east wall;
  - the long coffee table, north–south, on the gold-snowflake rug;
  - the round side table and poinsettia in the south-west;
  - the door in the south wall, left of centre, opening inward on its west hinges;
  - the covered porch outside the door.
- **The other seven images** supply appearance, materials and atmosphere, each for the part of the room it shows. Each object is
  built once, even where several images show it.

### Conflicts between the references, and the choices made

| Topic | What the references show | Choice |
|---|---|---|
| Door position | Near the south-west corner (2), at the south-east edge (3), left of centre (6) | Reference 6: left of centre. |
| Door open or closed | Closed (7), open inward (4) | **Held open.** The brief asks for a traversable entrance without new door actions. The existing hinged-door development component (not approved) holds the leaf at its full angle. |
| Wreath on the door | Inside face (2, 3, 4), outside face (7) | One on each face. |
| Handle | Round knob (2), brass lever (4, 7) | Brass lever with a plate. |
| Window | Centred on the west wall (2), in the wall's north half (6) | One window, centred between the tree corner and the side table. |
| Ceiling | Barrel vault with curved ribs and a crown beam (1, 3, 4, 5); experiment 01 has a gable | **Barrel vault**, five ribs, crown beam, wall plates. |
| Chimney | Tapers upwards (1, 6); drawn very deep (6) | Tapers above the mantel; 0.42 m deep. |
| Porch lanterns | On wall brackets beside the door (7), hanging from the braces by the posts (8), at the front posts (6) | Both pairs: four lanterns, lit by one light. |
| Porch depth | Shallow (6), deep (7, 8) | 2.7 m, so the portrait can frame the doorway as reference 7 does. |
| Village and church | Church on a hill beyond the path (8), a church through the west window (2) | A south village with a church on a hill, and a smaller west cluster with its own steeple for the window view. |
| Walls | Warm honey vertical boards (1–4); experiment 01's are darker | A new, warmer wall texture. |
| Experiment 01 props | Santa, sleigh and floor lanterns appear in none of the eight | Removed. |
| Format | The references are landscape; the review is 384 × 832 portrait | Views are matched in content and direction. A portrait cannot show their full width, so outer details fall at the edges (see the limitations). |

## The build

### Architecture
- **Room:** plank floor, warm honey vertical-board walls, and a segmental barrel vault of planks on five curved ribs, with a crown
  beam, wall plates, corner posts and skirting.
- **Window:** framed, glazed, with velvet curtains, gold tiebacks and tassels, a fringed swag, a brass rod and bows.
- **Doorway:** timber jambs and head, a threshold, and a panelled plank door with brass hinges, lever and plate.
- **Outside:** weathered siding on every wall, corner posts, and a snow-covered vault roof whose eaves meet the walls without gaps.
  The house reads as a finished building from the porch.

### Porch
- A raised plank deck with a fascia, and three steps with snow on the nosings.
- Snow-capped stone pillars carrying timber posts, with braces, a front beam and side beams.
- A gabled roof with a planked underside, exposed rafters and a king post.
- Lanterns hanging from the braces and on brackets beside the door, and snow drifted along the edges.

### Exterior (all 3D, no panorama or backdrop images)
- A snow field with mounds, rising to two hills.
- About 150 snow-laden pines and red-berry bushes under snow.
- A winding cobbled path with snow banks.
- Timber village houses with lit windows and snowy roofs, and a church with a steeple.
- A gradient sky dome with star points, and falling snow kept out of the house.

### Interior dressing
- **Fireplace:** tapered fieldstone breast, wreath, mantel village, nutcrackers and candles, six knitted stockings, the fire behind
  a brass fender, tools.
- **Tree corner:** dense instanced tree with ribbons, baubles, lights and figures; presents; train; rocking horse.
- **Seating and shelving:** shelving with books, carousel, globes and village; armchair with teddy and Santa hat; sofa with pillows
  and draped throws.
- **Centre:** coffee table with runner, candles, mugs, cookies and bowl; a new gold-snowflake rug.
- **Side table:** gingerbread house, snow globe and cones, beside a poinsettia.
- **Overhead:** garlands with lights, berries and cones along the ribs, the wall plates and the end walls; big bows at the rib ends
  and the crown; hanging stars, snowflakes and bows; the brass lantern on its chain.
- **Doorway:** garland with fairy lights fixed to the frame on both faces, three bows outside and one inside.

### Lighting
- A gentle fill: a neutral sky term and two cream fills under the vault.
- Local warm sources:
  - the fire (point light plus the one shadow-casting spot);
  - the lantern's downward spot;
  - table candles;
  - the tree's glow;
  - one warm light for the porch's four lanterns.
- Cool window light.
- The snow carries a faint blue self-light instead of a moon light, which avoids an extra light's cost.
- The shared stepped halos mark every light source.

## What was reused, and what is new

| Status | Code |
|---|---|
| **Imported unchanged** (no edits) | The shared Crisp Pixel pipeline, material adaptation, stepped halos and greenery (`src/render`, `src/treatments`, `src/christmas`). Experiment 01's build context, static batching, pixel-texture kit, textures and decoration kit (`core`, `merge`, `pixel`, `textures`, `decor`: garlands, bows, lanterns, candles, nutcrackers, teddy, poinsettia, snow globe, village houses). The hinged-door component, used only to hold the leaf open. |
| **Copied and adapted** (positions from this demo's layout) | The fireplace (taper added), tree corner, seating and upholstery, coffee table (new rug texture), foreground (trimmed to the side table and poinsettia), contact shadows. The overhead dressing (rewritten for the vault; experiment 01's hanging-lantern model and swaying mechanism kept). The scene (re-lit for this room). The window (from experiment 01's wall window). |
| **Written new** | `layout.ts`; `shell.ts` (vault, ribs, walls, exterior siding and roof, door); `porch.ts`; `exterior.ts`; `textures8.ts`; `nav.ts` (collision); `controls.ts` (keys, mouse, touch, joystick); `main.ts`; `page.css`; the unit tests and both e2e scripts. |

## Exploration controls (demo only)

The repository had no free-navigation code to reuse; guest experiences are directed. These controls exist only on this route.
The owner decision that allows them here is recorded in `docs/DECISIONS.md`, scoped to this demo.

- **Desktop:** W A S D or the arrow keys walk and strafe, Q and E turn, and dragging with the mouse looks. Keys 1–8 jump to the
  eight reference-matched views (a review aid).
- **Touch:** the joystick (bottom left) walks, and dragging anywhere else looks. Each pointer takes one role when it goes down,
  so two fingers never fight.
- **Joystick toggle:** a temporary icon-only button at the top left. It has an accessible name ("Show/Hide walking joystick"),
  `aria-pressed`, no visible wording and a 44 px target. The joystick shows by default on touch screens.
- **Walking:** standing eye height 1.6 m, walking speed 1.3 m/s, a walker radius of 0.24 m, pitch limited to ±69°, and no roll.
- **Collision:** walls, the door jambs and the open leaf, substantial furniture, the porch's open sides and its front edge (no
  stepping down), and the pillars are solid. There is no flying or jumping; the eye height never changes. Movement is in
  sub-steps with sliding, so a slow frame cannot carry the walker through anything.
- **Keys and focus:** held keys and the joystick are released when the window loses focus or the tab is hidden, and the arrow
  keys never scroll the page.

## What was inspected, and how

- **Browser:** headless Chromium 156 with SwiftShader (software WebGL), at 384 × 832 CSS px, DPR 2.8125 (the S24 Ultra's 1080 px
  buffer), art width 360.
- **Stills:** the eight reference-matched views, six exploration stills between them, and the side-by-sides with the references.
- **Recording:** I can't play video, so I inspected it through 35 frames 0.5 s apart. They show:
  - porch to doorway;
  - the window and tree;
  - the fireplace;
  - the shelving and seating;
  - the entrance wall and the vault;
  - back out to the porch, the pillars and the village.

  Shimmer between frames was not examined frame by frame.
- **Fixed before delivery:**
  - Camera clipping at eye-height props. The walker could press the camera into a porch wall lantern, the east-wall sconce or the
    door-frame garland, and the open leaf's collider ignored its wreath. All now have colliders, and a unit test keeps every
    reachable spot at least 0.2 m from them (`captures/explore-g-closest-porch-lantern`, `-h-closest-sconce`).
  - The vault's faces pointed outward, so the snowy roof showed from inside.
  - The rug still used experiment 01's texture.
  - The snow read grey-lavender; it is brighter and bluer now.
  - The straight-down overhead view was cramped in portrait; it is now an oblique layout view.
  - Several review poses sat inside furniture clearance.
  - The porch-facing view was too close to frame the doorway; the porch was deepened.
  - The pointer-capture call could throw on a pointer the browser no longer tracks.
  - A gap under the eaves between the walls and the roof was closed.

## Validation

All checks in [captures/results.json](captures/results.json) passed, with no runtime errors, failed requests or missing assets.

- **Joystick toggle:** at the top left, 44 × 44 px, with an accessible name and pressed state, no visible text, and it toggles
  the joystick.
- **Start:** on the porch, facing the door, at eye height 1.6 m.
- **Real input, one smoke test each:**
  - W walks forward (−0.35 m in 2.5 s of software-rendered real time);
  - the left arrow strafes (−0.26 m), and the page does not scroll;
  - a mouse drag changes yaw and pitch;
  - a touch joystick drag walks forward (−0.24 m);
  - a touch drag looks.

  Touch was simulated with in-page pointer events, not a real touchscreen.
- **Collision,** using the real controller with scripted input. It stops at the east wall, the coffee table, the hearth, the
  porch front edge and the porch side edge. The doorway lets the walker in, and the eye height stays at 1.6 m throughout.
- **Pause and resume:** a hidden tab stops the loop and freezes the clock, and both resume.
- **Resize:** 412 × 915 adapts.
- **Unit tests (`tests/christmas-room-08.test.ts`):**
  - every reference view stands in free space;
  - no reachable spot is within 0.2 m of an eye-height prop, so the camera cannot clip into one;
  - walls, table and porch edges stop the walker, which slides along walls;
  - the doorway works both ways;
  - one enormous step cannot tunnel through a wall;
  - a grid search from the porch reaches all eight views through the doorway, so the room connects.
- **Other checks:** typecheck, the review build and all 98 unit tests pass.

## Visual quality (my assessment; acceptance is the owner's)

**Strong:**
- **Interior:** the fireplace wall, window wall and seating wall closely follow references 1–3 in content and colour.
- **Ceiling:** the vault with garlanded ribs, hangings and the lantern reads as reference 5.
- **Outward porch view:** framed by the porch gable, braces and lanterns, with the path, pines, village and church, as reference 8.
- **Exterior:** visible through the window and from the porch, and consistent between them.

**Weaker:**
- **The snow** reads blue-lavender rather than the references' bright white with blue shading.
- **The porch-facing view** shows the door open, not closed as in reference 7, and its wall lanterns fall at the portrait's edges.
- **The village** houses are simple boxes, and the pines are stacked cones: recognisable, but plainer than the references' painted
  detail.
- **Inherited props:** many interior props are experiment 01's, so the interior looks much like experiment 01's in detail.

## Performance (software renderer only; physical phone testing deferred)

These figures come from headless Chromium 156 with SwiftShader, at 384 × 832 CSS px and DPR 2.8125, rendering at 360 × 780 art
pixels (×3). Each sample ran 5 s at a fixed view; only 9–22 frames were collected, so the p95 figures are unstable.

| View | p50 frame | Draw calls | Triangles |
|---|---|---|---|
| 1 Fireplace wall | 367 ms | 244 | 417 k |
| 2 Window and tree wall | 350 ms | 184 | 408 k |
| 3 Seating and shelving wall | 317 ms | 187 | 412 k |
| 4 Entrance wall inside | 383 ms | 234 | 437 k |
| 5 Ceiling | 300 ms | 213 | 413 k |
| 6 Floor and layout | 367 ms | 250 | 419 k |
| 7 Porch facing the door (porch, interior and exterior together) | 450 ms | 286 | 446 k |
| 8 Porch looking outward (exterior) | 233 ms | 152 | 389 k |

- **Against experiment 01:** measured back to back in the same browser, experiment 01's fireplace-wall review view ran at
  367 / 383 ms and this demo's at 400 / 400 ms. The views are comparable, not identical. The cost rose about 5–9 %, with about
  90 k more triangles from the exterior.
- **Build and load:** the scene builds in 1.7 s and loads in 7.1 s.
- **Batching:** static batching merges 1,076 of 1,187 meshes; there are 6,963 instances and 960 halos.
- **Not phone figures:** these are desktop software-renderer timings, comparative only. They say nothing about phone performance.

## Compared with the existing experiment 01

Matched views are in [compare-with-experiment-01.png](compare-with-experiment-01.png). The first image there is experiment 01's
true one-image state (tag `christmas-room-01-first-result`). The others are its pass-4 review views, beside this demo's.
Experiment 01 is no longer a one-image build: pass 3 added the owner's floor plan, and pass 4 the door.

**Improvements due to the additional references:**
- The barrel vault and its decoration, in place of a gable.
- The tapered chimney.
- The window keeps experiment 01's curtains, swag and rod. It is centred on the wall, slightly narrower (1.9 m against 2.3 m), and
  adds fringe beads and two bows (references 1 and 2).
- The warmer walls.
- The rug: an all-over grid of gold snowflakes with a zig-zag border, in place of experiment 01's medallions. Experiment 01's
  pass-3/4 rug was already red with gold snowflakes, so this is a change of pattern, not of palette.
- The stone-pillar porch with steps, braces and two pairs of lanterns.
- A coherent 3D snowy exterior with a village and church. Experiment 01 shows painted backdrop planes through its windows.
- The exterior of the house itself.
- A layout taken from a plan-like image of the same room.

**Improvements due to reused code, not the references:**
- The furniture, tree, fireplace dressing, stockings, shelving contents, upholstery, decorations, lighting balance, halos and the
  Crisp Pixel treatment, all inherited from experiment 01.

**Where experiment 01 has something this demo lacks:**
- The directed journey and the door-opening action.
- Its review views of the porch from outside.

**Free exploration** is new here: experiment 01 is directed only.

## Remaining limitations

- **Door held open:** the door does not open or close. This is by the brief; reference 7's closed door is therefore not
  reproduced.
- **Portrait framing:** the references are landscape. Their outer details (the wall lanterns in reference 7, the pillars in
  reference 8) fall at or beyond the portrait's edges unless the viewer turns.
- **Snow colour:** the snow is bluer than the references.
- **No moonlight:** there are no exterior shadows.
- **Exterior not walkable:** by design, the porch edges are solid. The back and sides of the house are seen only from the porch
  corners.
- **Simple village and pines:** primitive shapes.
- **Approximate collision:** boxes and circles stand in for the furniture outlines, so the walker may stop a few centimetres short
  of a visible edge.
- **Controls not tested on hardware:** touch was tested with simulated pointer events, not a touchscreen. There is no gamepad
  support. The joystick's default depends on the browser's pointer type.
- **No halos on door lights:** the lights on the door's wreaths have no halo (the shared halo collector reads positions once).
- **Performance:** the software-rendered figures above; phone testing is deferred.

## Repository notes

- **Branch base:** the branch starts from `299ccc4`, so it also carries experiment 01 pass 4 (unchanged).
- **Local Git setting:** this worktree's `node_modules` is a symlink to experiment 01's worktree, ignored by one line in the
  repository's shared local exclude file (`.git/info/exclude`). It affects no committed file, and the production checkout's
  status is unchanged.
- **Pull request:** none was opened.

## How to open it for review

From `~/projects/Big-Project-2026-experiments/christmas-room-8ref` (branch `experiment/christmas-room-8ref`):

```bash
npx vite --host 127.0.0.1 --port 5183 --strictPort
```

- Demo: <http://127.0.0.1:5183/christmas-room-08.html>
- With the development panel (view buttons, live costs): <http://127.0.0.1:5183/christmas-room-08.html?panel=1>
- For the evidence's pixel scale, use DevTools device emulation at 384 × 832, DPR 2.8125, with `?frame=fill`.
