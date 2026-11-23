# Sprite extraction (development stage — not wired into the game)

Source art: `../source/sprites-2026-11-03/original/` — the unchanged contents of `2D sprites.zip`
(31 PNGs, read-only, SHA-256 in `../source/sprites-2026-11-03/SHA256SUMS.txt`, verified on every run).

```
../.venv/bin/python tools/sprites/extract.py    # regenerate sprites/ (≈2 min, byte-for-byte reproducible)
../.venv/bin/python tools/sprites/validate.py   # manifest integrity + genuine RGBA outputs
../.venv/bin/python tools/sprites/propose.py <sheet.png> <annotated.png> 0 40   # crop-rectangle proposals (review aid)
../.venv/bin/python tools/sprites/contact.py <outdir> 255,0,255 [category…]     # contact sheets on a diagnostic colour
```
Gallery (dev server only): `http://127.0.0.1:5173/sprites.html` — not part of the production build.

* `manifest.json` (this folder) is the explicit extraction manifest: per sheet, per sprite: id, source
  rectangle, category, intended use, anchor kind, tolerance, hole rectangles / reviewed enclosed areas,
  derivatives, limitations; sequences (directional, couple, flame, smoke).
* `sprites/manifest.json` is generated: source + checksum, padded source rect, output size, trim offset,
  sheet offset, padding, anchor point, method parameters, diagnostics (background / fringe / halo / hole /
  foreign-fragment pixels, enclosed pale regions kept), notes, warnings, sequence frame placement and
  position corrections, inventory of all 31 source files.
* Outputs: `png/` masters (native resolution, RGBA, binary alpha, 4 px transparent padding), `crop/`
  untouched source rectangles, `deriv/` separately named derivatives, `seq/` equal-size sequence frames.
