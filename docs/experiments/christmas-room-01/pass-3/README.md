# Experiment 01, pass 3: complete room and directed journey

**Status: owner-directed revision, delivered for owner review. Not approved, not merged, not deployed, and not part of any
template.** The prompt is preserved verbatim, with the reference identifiers, in [PROMPT.md](PROMPT.md).

Earlier results remain recoverable at tags:
- `christmas-room-01-first-result` (`1992fab`)
- `christmas-room-01-pass2` (`c90ecb5`, the checkpoint made before this pass)

## Evidence

| What | Where |
|---|---|
| Recording of the complete journey (13 s: 1 s start hold, 10.5 s journey, 1.5 s end hold; 720 × 1560 VP9 WebM, 26.9 MB) | `~/projects/Big-Project-2026-experiments/recordings/christmas-room-01-pass3-journey.webm`, SHA-256 `a2650202d89ff6873e39ca8f1933ba36d632bfe5b4ac6652a681d302d98ac19f`, with `…journey.json` alongside. Kept out of Git (large recording). Regenerate with `node e2e/christmas-room-01-record.mjs`. |
| Frames from that recording, every 0.5 s | [journey-frames-every-0.5s.png](journey-frames-every-0.5s.png) |
| Start, intermediate (15, 30, 45, 60, 75 and 90 %) and end screenshots | [captures/01-start.png](captures/01-start.png) … [captures/05-end.png](captures/05-end.png) |
| Review images of every side (development-only views) | `captures/review-1-entrance-wall`, `-2-window-wall-left`, `-3-seating-wall-right`, `-4-fireplace-wall`, `-5-ceiling`, `-6-floor` (top-down), `-7-porch-outside` |
| Validation and measurements | [captures/results.json](captures/results.json) |

## How the plan was read

**Placement.** The plan is not to scale. Its inner rectangle (plan px 150–830 across, 180–1055 deep) was mapped to a room
5.0 m wide and 6.2 m deep (`layout.plan()`), and every placement was taken from the plan through that mapping:
- the door, left of centre in the entrance wall, with a porch outside it;
- the curtained window on the left wall, in its upper half;
- the display area, with the tree, gifts, toy train and rocking horse, in the far-left corner beside that window;
- the fireplace on the far wall;
- shelving right of the fireplace, and the armchair angled out of the far-right corner;
- the sofa along the right wall;
- the rug and coffee table at the centre;
- the round display table near the entrance on the left.

**Route.** The red route was traced point by point (plan pixels are given in `layout.ROUTE_XZ`) and smoothed into a walking curve.

**Viewing directions.** The green arrows follow the walking direction:
- straight in through the door;
- turning gently left along the bow;
- turning right (to about +50°) as the route passes beyond the table's far end, as the arrows there point up and right;
- settling square on the fireplace for the stop.

### Deviations from a literal mapping, and why

These are minor inconsistencies, resolved with the plan for placement and the picture for appearance:
- **Chimney:** kept on the room's centre line. The plan draws it about 0.3 m right of centre; keeping it centred holds the tree,
  breast and shelving symmetric in the final view. It is 0.4 m deep; the plan's ~1.4 m is not to scale.
- **Shelving:** a 0.34 m deep bookcase on the back wall. The plan's tall rectangle would be 1.35 m deep if taken literally.
- **Porch start:** 0.75 m out from the door, so the jambs frame the portrait's edges. The door is 0.9 m wide; the plan's is
  ~0.6 m.
- **Rug and table:** 0.15 m nearer the entrance, and the table 1.3 m long. This lets the route pass the table's far end with
  0.45 m of clearance and still finish with the plan's straight approach.
- **The stop ("2"):** 2.2 m from the chimney breast. The plan draws it almost on the hearth; at that distance a portrait shows
  only stonework, while 2.2 m holds the wreath, mantel, stockings and fire.
- **Wall markings:** the rectangles on the plan's back and entrance walls are read as windows (see inferred areas). The back-right
  marking falls where the shelving stands, so no window was put there.

## The room: preserved, adapted, inferred

**Preserved from pass 2:**
- the upholstered sofa and armchair, pillows and throws;
- the brass-and-glass lantern;
- the fireplace, tree corner, shelving, decorations, textures and halos;
- contact shadows, static batching and the Crisp Pixel pipeline.

**Adapted to the plan:**
- **Room:** 6.2 m deep, with the three trusses re-spaced.
- **Rug:** a 2.1 × 2.7 m room rug with one large central medallion and two smaller ones, replacing the long runner of passes 1–2.
- **Lantern:** now hangs over the coffee table.
- **Side table:** became the plan's larger round display table (gingerbread house, snow globe, pine cones), with Santa and a
  poinsettia beside it.
- **Hangings:** no star or snowflake hangs below 1.95 m above the walk.

**Inferred areas** (no reference shows them; designed in the same restrained style, not taken from the image):
- **Entrance wall:** the open plank door (hinged on the left as the plan's swing symbol, open 105°, iron straps, ring handle),
  two small windows, door garland on both faces, and bows.
- **Porch:** two posts, a beam with a lit garland, a sloping boarded roof, a step, and lantern pairs on both sides of the door.
- **Back-wall window** behind the tree.
- **Night views:** lit village backdrops outside the left, back and entrance walls, plus snow on the ground.
- **Corners and edges:** corner posts, entrance-wall plate and skirting all round.
- **Right wall above the sofa:** left as plain boarding with the wall-plate garland and a sconce.
- **Sleigh:** placed under the right entrance window.

## The journey

- **One tap, one walk.** One "Enter room" tap starts one continuous walk: porch, then through the open door, then round the left
  side of the coffee table, then a stop in front of the fireplace. There is no intermediate stop and no guest navigation.
- **Position.** A centripetal Catmull-Rom curve through the traced points, at a constant 1.52 m eye height with no head bob, so
  nothing rolls.
- **Speed.** A trapezoid with cosine ramps: 2.2 s to set off, 2.8 s to stop, 10.5 s in all. The route is 5.17 m long and the top
  speed 0.65 m/s. Speed stays above zero everywhere except at the very start and the final stop.
- **Viewing direction,** controlled separately from position:
  - **Heading** follows the walking direction, smoothed with a Gaussian window; over the last 30 % of the path it hands over to
    the fireplace.
  - **Pitch** eases from −3° to −8° to −3°.
  - **Field:** 57° across, the most the 100° vertical cap allows on this portrait.
- **Measured** (`tests/christmas-room-01.test.ts` plus a metrics script): peak turn rate 47°/s, minimum clearance 0.48 m (to
  the left poinsettia). Door parts get a 0.3 m shoulder allowance; all other requirements are 0.45 m.

| Journey time | 0–2 s | 3 s | 4.5 s | 6 s | 7.5 s | 9 s | 10.5 s |
|---|---|---|---|---|---|---|---|
| Heading (0 = towards the fireplace wall) | 0° (through the door) | −6° | −27° | +6° | +50° | +2° | 0° |

## Visual finish

- **Gentle fill.** Pass 2 was too dark, so this pass adds a soft neutral sky term and two broad, slightly desaturated cream fills
  high in the room. Exposure is up slightly (1.06).
- **Local light kept:** the fire (its spot slightly softer, to reduce orange floor glare), the lantern spot, table candles, tree
  glow, cool window light and a porch light.
- **Unchanged:** one shadow map, contact decals, halos and the Crisp Pixel post pass.

## What was inspected and tested

- **Browser:** headless Chromium 156 with SwiftShader (software WebGL), at 384 × 832 CSS px, DPR 2.8125, art width 360.
- **The motion.** I inspected the recording through its frames:
  - 26 frames 0.5 s apart (the contact sheet);
  - three consecutive 1/30 s frames at two moments, to look for shimmer on the rug border, motifs and floor grain (they moved
    coherently with no sparkle);
  - the heading table above.

  I cannot play video, so judgements of smoothness rest on those frames and the measured curves, not on watching it. Texture
  shimmer outside the sampled moments is not verified.
- **Stills inspected:** all eight journey stills and all seven review views. During development I also inspected several
  iterations, which led to fixes (see below).
- **Scripted checks**, in `captures/results.json`, all passed with no runtime errors:
  - entry control visible; a tap starts the journey; a repeated tap is ignored; the button is hidden while moving;
  - hidden tab: the loop stops, the clock and journey freeze, and both resume;
  - the journey completes; a development reset returns to the start, and a fresh tap replays the journey;
  - resize to 412 × 915; reduced motion gives a cut to the end view.
- **Other checks:** typecheck, the review build (route 31.9 kB gzipped JS) and all 88 unit tests pass.

### Fixed during the pass

- **End view too close.** The vertical cap had silently limited the field, and the stop was 1.7 m from the breast. The breast now
  sits further back and the stop is 2.2 m away.
- **Start view.** It was dominated by the porch roof and floor; the start moved 0.75 m from the door and the pitch rose.
- **Clearances.** The toy train, the tree, the display table and the door leaf were each too close to the curve; each was moved,
  and the door was narrowed with its leaf opened to 105°.
- **The guest button** showed in scripted seek stills; it is now hidden once the journey is under way.
- **Orange floor glare** near the hearth was softened.
- **Top-down floor review** was blocked by the lantern; the view was moved.
- **Firebox:** made shallower to fit the 0.4 m breast.

## Performance (comparative, same conditions as pass 2; software renderer only; physical phone testing deferred)

Frame intervals were sampled from `requestAnimationFrame` over 5–6 s; only 16–28 frames were collected per sample, so each p95
rests on one or two frames.

| View | Pass 2 p50 / p95 | Pass 3 p50 / p95 | Pass 2 calls / triangles | Pass 3 calls / triangles |
|---|---|---|---|---|
| Start | 299.9 / 400.1 ms | 300 / 333.4 ms | 254 / 336 k | 248 / 327 k |
| End | 283.3 / 333.4 ms | 233.3 / 250.1 ms | 226 / 330 k | 177 / 313 k |
| Moving (new) | – | 300.1 / 383.4 ms | – | 247 / 326 k |

- The start and end views are different viewpoints in the two passes, because the journey changed. The comparison shows no
  regression rather than a like-for-like scene cost.
- Texture memory is estimated at 0.65 MB (0.85 MB in pass 2; the new rug texture is smaller).
- Static batching merges 1,052 of 1,144 meshes.
- No lighting or geometry was added without a visible purpose. The two fills are cheap point lights; the porch and walls are
  simple quads.

## Remaining limitations

- **Fireplace dominates the end view.** The breast fills most of the portrait's width; the tree and shelving show only at the
  edges.
- **Warm floor near the hearth,** though softer than before.
- **Mid-journey heading swing.** The turn to +50° past the table follows the plan's arrows; it may feel like a strong look to the
  right before settling on the fireplace.
- **Plain right wall.** Its upper part is plain boarding (restrained, inferred).
- **Simplified pieces.** The porch, back window and entrance windows are simple. The rocking horse, Santa and reindeer remain
  blocky.
- **Desktop pixel scale** depends on the monitor's DPR, as in earlier passes.
- **Real-time playback in software** is slower than the true pace, because each frame's time step is capped at 50 ms. The
  recording renders exact times, so it shows the true pace.

## How to open it for review

From `~/projects/Big-Project-2026-experiments/christmas-room-pixel-01`:

```bash
npx vite --host 127.0.0.1 --port 5181 --strictPort
```

- Guest view: <http://127.0.0.1:5181/christmas-room-01.html?panel=0>. Tap "Enter room" for the whole journey.
- Development panel (positions along the journey, replay, the room review views, orbit inspection, live costs):
  <http://127.0.0.1:5181/christmas-room-01.html>
- For the evidence's pixel scale, use DevTools device emulation at 384 × 832, DPR 2.8125, with `?frame=fill`.
