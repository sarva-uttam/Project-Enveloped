# Experiment 01, refinement pass 2: lighting, rug, seating, hanging lantern

**Status: owner-directed revision, delivered for owner review. Not approved and not part of any template.** The prompt is
preserved verbatim in [PROMPT.md](PROMPT.md).

The one-prompt result can still be recovered at tag `christmas-room-01-first-result` (commit `1992fab`). Its stills are in
[../first-delivery/](../first-delivery/).

This revision deliberately leaves the following unchanged:
- the room layout and every position in `layout.ts`;
- the camera shots, the path, the move and its timing;
- the "Enter room" control and the interaction behaviour.

No decorations were added outside the four areas, and the Merry Christmas production template was not touched.

## Matched before and after

The captures use the same viewport, script and frozen time (`e2e/christmas-room-01.mjs`, 2.0 s).

| | Before (unchanged first-result code) | After |
|---|---|---|
| Start | [before/01-start.png](before/01-start.png) | [after/01-start.png](after/01-start.png) |
| Move at 25 / 50 / 75 % | `before/02…04` | `after/02…04` |
| End | [before/05-end.png](before/05-end.png) | [after/05-end.png](after/05-end.png) |

Side-by-side images: [compare-start.png](compare-start.png) and [compare-end.png](compare-end.png). The close-ups in `after/` are
inspection angles only, not guest views: [sofa](after/close-sofa.png), [throw](after/close-throw.png),
[armchair](after/close-armchair.png) and [lantern](after/close-lantern.png).

## What changed

**Lighting** (`scene.ts`, new `contact.ts`)
- The broad warm fills are gone. A dim, cool sky term keeps the recesses dark rather than uniformly orange.
- Local sources: a fire point light; a fire spot facing out into the room that casts the scene's one shadow map; the hanging
  lantern's downward spot; and lights for the table candles, floor lanterns and tree. The cool window light stays, as does a weak
  front fill for readability.
- Contact shadows are stepped, dithered decals under the furniture and the table-top pieces, all in one instanced draw.
- Brass and gold get their own, moderate reflection strength, so metal reads as metal while cloth, wood and stone stay matte.
- Halo strength is lowered slightly to reduce bloom.

**Rug** (`textures.ts`)
- New 192 × 640 texture, still one texture with no tiling. A deep cranberry field carries a low-contrast 2 × 2 weave, with no
  single-texel noise.
- A wide dark border carries a gold scroll vine and holly sprigs between gold and cream rules.
- Three two-tone gold snowflake medallions run down the centre, with gold sprigs beside them and sparse doubled snowflakes.
- Every motif stroke is at least 2 texels wide, to avoid shimmer.

**Seating** (new `upholstery.ts`, replacing the pass-1 sofa and armchair in `seating.ts`)
- Rounded, crowned seat and back cushions with piping, a button-tufted back frame, and rolled arms with piped scroll faces and gold
  buttons.
- A velvet base with a gold piping line, on turned bun feet.
- Layered puffy pillows: two tartans, a snowflake and a holly pillow against the back, plus a tartan leaning on the near arm.
- Two knitted throws built along drape paths, folding more as they hang, with fringe. The cream cable knit lies across the near
  seat and falls over its front edge; the red knit lies over the near arm and falls to the floor.

**Hanging lantern** (`overhead.ts`)
- 0.5 m tall and 0.3 m across, down from 0.62 × 0.42 m, at the same hanging point.
- **Frame:** a hexagonal brass frame (posts on the glass corners, hollow rings, arched pane heads), a crown with a ball gallery
  and finial, and a drop finial.
- **Glass:** clear with a faint warm tint, plus thin glints.
- **Light:** three candles with flames inside; the light leaves through the base as the downward spot.
- **Suspension:** three scroll arms to a ring, then a chain to a ceiling canopy.

## Problems found and fixed during the pass

These were found by inspecting stills and close-ups, and are recorded honestly:
- **Lights burning out their own fixtures.** Point lights inside the hanging and floor lanterns burnt the glass, base and candles
  white. The hanging lantern no longer has an internal point light; its visible source is the candles, and its light is the
  downward spot. The floor-lantern light now sits beside the glass.
- **Orange plates inside the hanging lantern** (in pass 1 too). The middle and top "rings" were solid discs, lit from below by the
  fire spot. They are now hollow hexagonal rings. The fire spot's cone was narrowed so it no longer reaches the ceiling, and the
  base and crown use a darker aged brass.
- **Posts off the glass.** The lantern's posts sat 30° off the glass prism's corners; this was found by checking the
  `CylinderGeometry` corner angles, and corrected.
- **Cream throw poke-through.** The seat cushions' crowns came through the throw (red flecks); the throw was raised.
- **Brass and the floor lantern read as flat yellow and white.** The reflection strength was lowered and the floor-lantern light
  moved.

## What was inspected and tested

- **Browser inspection was available.** Headless Chromium 156 with SwiftShader (software WebGL), using the same viewport as the
  first experiment: 384 × 832 CSS px at DPR 2.8125, internal render 360 × 780.
- **Inspected visually:**
  - all five "before" and five "after" stills;
  - both side-by-side comparisons;
  - the four close-ups, plus several intermediate iterations in the scratchpad.
- **The move** was checked through the stills at 25, 50 and 75 % and by a real-time scripted run to completion. I did not watch a
  video of it.
- **Texture flicker** was judged from the stills and from how the rug is designed (2-texel strokes, low-contrast weave,
  mipmapped minification). No frame-by-frame recording was examined, so motion shimmer is not verified.
- **Scripted checks**, in `after/results.json`, all passed with no runtime errors:
  - the control is visible, a tap starts the move, and a repeated tap is ignored;
  - the button is hidden during the move, and the move completes;
  - hidden tab: the loop stops, the clock and move freeze, and both resume;
  - reset, resize to 412 × 915, and the reduced-motion cut;
  - path clearance 0.46 m.
- **Other checks:** typecheck, the review build, and all 87 unit tests (including the move regression test) pass.

## Performance (comparative, software renderer only; physical phone testing remains deferred)

Same conditions as the first experiment: SwiftShader, 384 × 832 at DPR 2.8125, art width 360. Frame intervals were sampled from
`requestAnimationFrame` over 6 s; only 18–25 frames were collected per view, so each p95 rests on one or two frames.

| View | | Frames | p50 | p95 | Draw calls | Triangles |
|---|---|---|---|---|---|---|
| Start | before | 24 | 266.6 ms | 350 ms | 256 | 318,491 |
| Start | after | 21 | 299.9 ms | 400.1 ms | 254 | 336,269 |
| End | before | 25 | 250 ms | 316.7 ms | 226 | 314,525 |
| End | after | 23 | 283.3 ms | 333.4 ms | 226 | 330,103 |

- **The cost is about 12–13 % slower per frame in software rendering,** with the same draw calls and 6 % more triangles. The
  likely causes are the extra per-pixel lighting and the rounded upholstery geometry.
- **Rejected along the way:** an earlier version with a second shadow map (on the lantern spot) measured 367 ms at the start view,
  with 465 k triangles. It was dropped in favour of contact decals. Two further point lights (mantel, sconce) were removed for
  little visible loss.
- **Memory:** estimated texture memory rose from 0.56 to 0.85 MB, mostly the larger rug texture.

## Remaining limitations

- **Rug highlights.** Under the lantern and fire light the rug still reads as a brighter red in the middle distance. The 2 × 2
  weave shows as a fine checker close to the camera.
- **Sofa visibility.** Most of the sofa sits at the right edge, or outside the frame, in the end view. The upholstery work is most
  visible in the start view and the move.
- **Lantern seen from below.** The camera never rises to the fixture, so its base and drop finial are its most visible parts. The
  candles inside are small.
- **Lighting versus the reference.** The room is darker overall than the reference illustration, which is brighter and more
  saturated. The aim here was believable local light with readable detail; the overall brightness is easy to raise if preferred.
- **Out of scope:** stockings (still pinkish), figures and other decor were not revisited.
- **Pixel scale on desktop.** As before, the pixel scale on a desktop monitor depends on its DPR; see the experiment README.

## How to open it for review

From the worktree `~/projects/Big-Project-2026-experiments/christmas-room-pixel-01`:

```bash
npx vite --host 127.0.0.1 --port 5181 --strictPort
```

- Guest view: <http://127.0.0.1:5181/christmas-room-01.html?panel=0>
- With the development panel: <http://127.0.0.1:5181/christmas-room-01.html>
- For the pixel scale used in the evidence, use DevTools device emulation at 384 × 832, DPR 2.8125, with `?frame=fill`.
- To compare with the first result, check out the tag `christmas-room-01-first-result` in another worktree.
