# Experiment 01: reference-led Christmas room (Crisp Pixel)

**Status: first delivery, then owner-directed revisions: [refinement pass 2](revision-2/README.md) (lighting, rug, seating, hanging lantern) and [pass 3](pass-3/README.md) (complete room from the annotated floor plan, directed journey from the porch to the fireplace), awaiting owner review. Not approved, and not part of any production template.** The first result is recoverable at tag `christmas-room-01-first-result`; this README describes the first delivery.

Workstream B (one-prompt, reference-led 3D environment experiment). Branch `experiment/christmas-room-pixel-01`, in a separate
worktree, based on `7a23214` (the last committed Merry Christmas art-pass checkpoint, which is not on `main`). No code in
`src/templates/merry-christmas/` was touched. The running Christmas refinement session (`feature/merry-christmas-visual-refinement`,
uncommitted work in the main checkout, dev server on 5173) was not touched either.

- Input: [PROMPT.md](PROMPT.md), the owner's prompt verbatim, plus the reference's filename and hash. The reference image is
  kept out of Git (see below).
- First delivered result: [first-delivery/](first-delivery/), stills and `results.json` from the scripted check run.
- [internal-runs/](internal-runs/): one earlier check run, kept because it recorded an intermittent error. The cause was found and
  fixed after delivery (see Limitations).

## Standing brief (summary)

The owner's workstream brief, as it applies here:
- Build an isolated, runnable, genuinely 3D environment in one implementation pass.
- Interpret the reference directly. Do not paste the reference or a room image onto a plane.
- Add no hands, journey, RSVP or business features.
- Provide a fixed representative portrait view, with inspection controls on the development route only.
- Record assumptions, asset sources and dependencies.
- Keep the first delivered result separate from later owner-directed revisions.
- Report fidelity, composition, materials and lighting, style consistency, geometry problems, rendering cost and gaps separately.

## How to open it

```bash
cd ~/projects/Big-Project-2026-experiments/christmas-room-pixel-01   # this worktree
npm ci                                                               # once (own node_modules)
npx vite --host 127.0.0.1 --port 5181 --strictPort                   # never 5173 (Christmas session)
```

- Guest view (centred phone portrait on desktop): <http://127.0.0.1:5181/christmas-room-01.html?panel=0>
- **The pixel scale depends on the screen.** On a desktop, the portrait is scaled to fit the window, and the shared pipeline always
  enlarges art pixels at least ×2. Measured at a 1440 × 900 window:
  - **DPR 1 monitor:** 197 × 426 art pixels (coarser than the evidence).
  - **DPR 2 display:** 393 × 852 (slightly finer).

  To see the delivered 360-px look, use Chrome DevTools device emulation at 384 × 832, DPR 2.8125, with `?frame=fill`. That is
  exactly the setup the stills were captured with. The development panel sits beside the portrait and does not overlap it at
  either DPR.
- With the development panel (shots, slow motion, the move at 25/50/75 %, orbit inspection, internal width, live costs):
  <http://127.0.0.1:5181/christmas-room-01.html>
- Options: `?w=270` coarser art pixels (default 360) · `?reduced=1` reduced motion · `?frame=fill` fill the window.
- Review build: `npm run build:review` produces `dist-review/christmas-room-01.html`. The route is built only in review mode,
  never by `npm run build`.
- Scripted check and captures: `node e2e/christmas-room-01.mjs` (server on 5181; `OUT=` selects another folder; `QUICK=1` captures
  only the start and end stills).

## Files

| File | Role |
|---|---|
| `christmas-room-01.html`, `vite.config.ts` (one review-mode input added) | Review route |
| `src/experiments/christmas-room-01/layout.ts` | Every position, size and shot, the camera path and the furniture footprints for the clearance check |
| `core.ts` | Build context: cached geometry, materials and textures; instanced batches; material kinds that steer the Crisp Pixel adaptation |
| `pixel.ts`, `textures.ts` | Pixel-art texture toolkit and the room's textures, drawn texel by texel at load time and magnified with nearest filtering |
| `decor.ts` | Garland runs, bows, baubles, bells, candles, lanterns, poinsettias, stars, nutcrackers, teddy bears, little houses, snow globes |
| `shell.ts` | Floor, boarded walls, gabled boarded ceiling, trusses, doorway and hall, window with curtains, night view and snow |
| `fireplace.ts` | Stone chimney breast, firebox and fire, mantel dressing, stockings, wreath, fire tools |
| `tree.ts` | Tree, ornaments, ribbons, presents, toy train, teddy, rocking horse |
| `seating.ts` | Sofa, armchair, cushions, throws, decorated shelving, sconce |
| `table.ts` | Long rug; coffee table with runner, centrepiece candles, lantern, cocoa, biscuits, baubles |
| `overhead.ts` | Doorway garland and bells, truss and wall-plate swags, hanging stars and snowflakes, bunting, hanging lantern |
| `foreground.ts` | Side table with gingerbread house and snow globe, Santa figure, sleigh with reindeer, floor lanterns, poinsettias |
| `merge.ts` | Static batching at load time (merges static meshes by material) |
| `camera.ts` | Two shots, the eased first-person move, the path-clearance check |
| `scene.ts` | Renderer (shared Crisp Pixel pipeline), lighting, shared halos, ambient motion |
| `main.ts`, `page.css` | Page, the "Enter room" control, pause on hidden tab, reduced motion, development panel, capture hooks |
| `e2e/christmas-room-01.mjs` | Scripted captures and checks |
| `tests/christmas-room-01.test.ts` | Regression test: eased progress stays in range, finite poses along the move, path clearance |

Shared code reused unchanged: `src/render/pipeline.ts` and `crisp.ts` (Crisp Pixel passes and material ramp),
`src/treatments/crisp.ts`, `src/render/registry.ts`, `src/christmas/glow.ts` (stepped light halos), `frondGeometry` and `seeded`
from `src/christmas/greenery.ts`, and `src/app/frame.ts` (portrait frame). No shared file was modified apart from the one line in
`vite.config.ts`.

## Assets and dependencies

- **No new dependencies.** It uses three.js 0.187.0 (already present), including the bundled `RoomEnvironment`, `OrbitControls`
  and `BufferGeometryUtils` examples.
- **No image, model or audio files.** All geometry is procedural three.js, and every texture is drawn in code with canvas 2D at
  load time. Estimated texture memory is 0.56 MB (44 textures).
- **The reference** (`3.png`, 941 × 1672 px, SHA-256 `541f6adc…254fc`) guided composition, colour and decoration only. It does not
  appear in the scene, and it is **not committed** (brief: "do not commit reference uploads automatically"). A local copy, plus a
  side-by-side of the reference and this delivery, is kept outside the repository in
  `~/projects/Big-Project-2026-experiments/references/christmas-room-01/`.

## Assumptions (depth and unseen areas)

- **Viewpoint.** The reference is read as an illustration framed by a timber doorway. The guest starts in a short hall 2.4 m in
  front of a 2.36 m wide timber opening, eyes at 1.52 m, looking slightly down. The horizontal field is kept at 54° on any portrait;
  on the S24 Ultra portrait that is about 96° vertical.
- **Room.** 5.0 m wide and 5.75 m deep (doorway to back wall), with 2.6 m walls and a gabled boarded ceiling rising to 3.8 m on three
  trusses. The reference's arched beams are interpreted as a gable with trusses.
- **Anchors** (left to right, front to back):
  - Rocking horse 1.45 m in; tree 3.3 m in with the window behind it on the left wall.
  - Stone chimney breast 2.4 m wide on the back wall.
  - Shelving right of the chimney; armchair in the back-right corner; sofa along the right wall facing the rug.
  - Coffee table on the rug's right half; rug 2.2 m wide, from the hall to the hearth.
- **Foreground.** The side table, Santa, poinsettias, floor lanterns and sleigh sit just inside and in front of the doorway, framing
  the bottom corners as in the reference.
- **Unseen areas.** The walls behind the viewer and the hall are plain boarding. Nothing is visible behind the camera.
- **Window.** The outside is a lit village backdrop 1.9 m beyond the window, with falling snow between, so it shifts with the camera
  rather than being painted on the glass.
- **Move and end view.** 4.2 s, eased in and out, through the doorway's centre, ending 1.7 m short of the coffee table. The gaze
  settles slightly before the body. The end view centres the fireplace with the tree on the left and the seating on the right; the
  field widens from 54° to 60° on the way in. Minimum measured clearance between the sampled path and any furniture footprint is
  0.46 m (the sleigh).

## Implementation choices

- **Crisp Pixel through the existing pipeline.** The scene renders at 360 art pixels across: an exact ÷3 of the 1080 px buffer, giving
  360 × 780 px. It uses the existing post pass: neutral tone mapping, saturation, 1-pixel depth outlines on opaque single meshes, and
  15-bit colour. Lighting is quantised by the existing material ramp.
  - 360 was chosen over the approved template's 270 because the reference is dense; `?w=270` is offered for comparison.
- **Pixel-art textures.** Textures are drawn as pixel art at about the art-pixel scale (boards, fieldstone, rug, velvet, tartan,
  knits, stockings, wrapping papers, books, the night view). They use nearest magnification and keep their full detail: the crisp
  pass's procedural-texture flattening is set to keep all of it.
- **Real geometry for every anchor.** Small decoration repeats are instanced: 4,623 instances (needles, berries, baubles, cones,
  lights and so on). Instanced pieces are not outlined, so foliage does not sparkle. Bunting, snowflakes, gingerbread men and the
  biscuit plate are textured cards, as the brief allows for small decoration.
- **Light.**
  - The hanging lantern's downward spot is the single shadow map, 1024².
  - The fire has a flickering point light; there are also warm fills, a cool window light, a dim hemisphere light, and a weak
    reflection environment so the brass reads.
  - 756 fairy lights and flames get the shared stepped halos.
- **Static batching.** At load, 929 of 1,010 meshes are merged into 83 by material. Draw calls fell from about 1,500 to 256 per frame
  at the start view.
- **Ambient life.** Fire and candle flicker, halo twinkle, swaying hangings, snow outside.

## Evaluation of the first delivery (my assessment; visual acceptance is the owner's)

Inspected visually on the delivered build: all five stills in `first-delivery/` (start, 25 %, 50 %, 75 %, end), a side-by-side of
the reference with the delivered start and end, and the desktop portrait view at DPR 1 (screenshot). During development I also
inspected the start and end of every iteration. I did not watch a real-time recording of the move. Its smoothness is shown by the eased path, the
three intermediate stills and a real-time scripted run, not by video.

**Reference fidelity.**
- Every key anchor is present and placed as in the reference: stone fireplace with wreath at the back; decorated tree and snowy
  window on the left; red seating and decorated shelving on the right; wooden coffee table with refreshments and lanterns; long
  patterned red rug; timber architecture, overhead garlands, hanging lantern.
- Most secondary items are there as well: stockings, nutcrackers, mantel village, bunting, hanging stars and snowflakes, presents,
  train, teddy, rocking horse, Santa, gingerbread house, snow globe, sleigh and reindeer, poinsettias, bells, cocoa, biscuits, bowl
  of baubles, throws, tartan and snowflake cushions.
- The overall composition reads as the same room. However, the reference is a flattened illustration in which every object is near
  and large; in a true perspective view the far half of the room is smaller and the rug occupies more of the frame.

**Composition and decorative density.**
- The top band (garland and big bow), the central fireplace and the left and right anchors follow the reference.
- Density is good in the middle distance but lower than the reference in the near corners. The reference has garland, bows,
  poinsettias and bells crowding both side edges; here the door posts carry a spiral garland, but the corners show more plain
  floor and rug.
- The timber lintel and the first truss form two plain brown bands across the upper third. The reference fills that area with the
  lantern, stars and bunting.

**Material and lighting quality.**
- The warm palette, red velvet, rug, fieldstone, timber and evergreen read well, and the halos give the fairy-light glow.
- Lighting is flatter and more even than the reference's glowing contrast.
- The fire is smaller and less luminous than the reference's.
- The tree's red ribbons read pinkish under the warm fills.
- The hanging lantern's glass is a flat amber at close range in the end view.

**Consistency of the art style.**
- Pixel scale is consistent within a frame. On the S24 Ultra target (and in the stills), one art pixel is 3 × 3 device pixels
  everywhere. On desktop monitors the art-pixel count changes with DPR (see "How to open it").
- The textures are drawn at about that scale, and nothing is smoothed.
- Near the camera, texels get large: the rug's big snowflake, and the reindeer and floor lantern at the bottom edge are chunky
  compared with the far detail. This is inherent to a perspective room with a fixed texture resolution.

**Geometry problems.**
- No clipping or floating parts were found in the inspected views.
- Simplified silhouettes:
  - The reindeer, Santa and rocking horse are blocky.
  - Bows are torus loops.
  - Poinsettia leaves are flat.
  - The stockings are extruded outlines, slightly pink at a distance.
- The bunting is partly hidden behind the last truss in the end view.

**Rendering costs** (desktop software renderer: see Performance; not phone evidence). About 318 k triangles, 256 draw calls at the
start (226 at the end), 29 shader programs and about 0.56 MB of textures. The route is 27.3 kB gzipped JS on top of the shared
three.js chunk, and building the scene at load takes about 2 s in software rendering. The triangle count is high for a phone.
Instanced decoration accounts for about 173 k of it: 2,960 evergreen fronds are 118 k on their own, and bulbs and baubles add
most of the rest. The remainder is static geometry, and the part of it that casts shadows is drawn twice (main pass and shadow
map).

**Assumptions and remaining gaps.** See the assumptions above and the limitations below.

## Interaction behaviour

Results are from `node e2e/christmas-room-01.mjs`, recorded in `first-delivery/results.json`. Every check passed with no runtime
errors in that run:
- **The control.** "Enter room" is visible, and a real tap starts the move.
- **Repeated taps.** A second tap while moving is ignored, and the button is hidden and inert during the move.
- **Completion.** The move completes and stops at the composed end view.
- **Hidden tab.** The loop stops; the ambient clock and the move freeze; both resume on return.
- **Reset.** The development reset returns to the start view.
- **Resize.** Changing from 384 × 832 to a 412 × 915 portrait re-fits it (387 × 858 art pixels, ×3).
- **Reduced motion** (`?reduced=1`, or the OS setting). A 0.25 s dip to dark and a cut to the end view, with no travel.

A self-review after the delivered run found one gap. Under reduced motion, repeated programmatic `enter()` calls inside the 0.25 s
dip could schedule more than one cut (the button itself was already disabled). A one-line guard fixed it: three rapid calls now
give exactly one cut, checked in a separate scripted run. The guard does not change any delivered still.

**Not provided.** There is no guest-facing replay or "back" control, only the one requested control plus the development reset.
There is no audio.

## Performance (measured, comparative only)

- **Environment.** Headless Chromium 156.0.8078.4 with SwiftShader (software WebGL) on a desktop under WSL2. Viewport 384 × 832 CSS px
  at DPR 2.8125 (the S24 Ultra's 1080 × 2340 px buffer); internal render 360 × 780 px, ×3.
- **Method.** Frame intervals from `requestAnimationFrame` over 6 s at each view, then the median and 95th percentile. Only 23–24
  frames were sampled per view (software rendering is slow), so p95 rests on one or two frames.

| View | Frames sampled | Frame p50 | Frame p95 | Draw calls | Triangles |
|---|---|---|---|---|---|
| Start | 23 | 266.7 ms | 350 ms | 256 | 318,491 |
| End | 24 | 266.6 ms | 316.7 ms | 226 | 314,525 |

Before static batching (an internal run on the earlier, deeper layout), the start view took about 1,500 draw calls, with a p50 of
267–333 ms in the same environment.

**These software-renderer timings do not establish phone performance.** Physical testing on the S24 Ultra is pending. On a GPU,
the likely costs to watch are:
- the ~320 k triangles (about half instanced foliage and bulbs);
- 756 halo sprites;
- one 1024² shadow map;
- a full-screen post pass at 360 × 780.

## Limitations and candid notes

- **Intermittent runtime error: found and fixed after delivery.** `TypeError: Cannot read properties of undefined (reading 'x')`
  was recorded once in a full check run on the pre-composition-pass build
  ([internal-runs](internal-runs/2026-11-17-2018-pre-composition-pass.json)). It did not recur in the three runs that followed,
  including the delivered one.
  - **Cause.** The Vite dev server's log held its stack: `poseAt` → `CatmullRomCurve3.getPointAt` at the end of the move. Just below
    1, the quintic ease can round to 1 + 7e-16; three.js then reads past the curve's arc-length table and throws. Whether it happens
    depends on the timing of the last frame, which is why it was intermittent.
  - **Fix.** `ease()` now clamps its result.
  - **Test.** `tests/christmas-room-01.test.ts` fails without the fix and passes with it. It also checks finite poses along the
    move and the path clearance.
  - The delivered stills and timings come from the run before this one-line fix. The fix changes no pixel except on the affected
    final frame.
- **Corrections before delivery.** These were my own, inside the one implementation pass; none was owner-directed.
  - Fixed a camera aspect bug that squeezed the first build.
  - Moved the camera closer and raised the doorway.
  - Shortened the room to 82 % of its depth and widened the chimney after comparing with the reference.
  - Reworked the hanging lantern.
  - Removed a point light that burnt the lantern's glass white.
  - Added static batching.
- Visual acceptance, the art-pixel width (360 or 270) and whether this approach suits a template are owner decisions.
- No hands, interactions, invitation content, audio or story sequence, as instructed.
- Physical phone verification is pending.
