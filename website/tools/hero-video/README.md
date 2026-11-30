# Hero animation pipeline

Rebuilds `public/media/hero/*` from the supplied clip kept in `media-source/hero-envelope/` (the recoverable original,
SHA-256 `a5b1e3d2…ae3f`, 1280×720, 24 fps, 240 frames, 10.03 s, with an AAC track that is discarded). Development
tool only: no dependencies beyond Node and an ffmpeg build with libx264, libvpx-vp9 and libwebp.

```bash
cd website
FF=/path/to/ffmpeg node tools/hero-video/bake.mjs media-source/hero-envelope/gemini_generated_video_fd68397e.mp4 public/media/hero
```

What it does, in order:

1. **Uses only frames 0–57** (the envelope opening and the letter rising). Frames 58–69, 75–79 and 225–232 contain
   coloured glitch bars or block corruption. Frames 80–143 show a third-party game screenshot (game interface:
   hearts, hunger bar, level number, crosshair, a blocky arm) that misrepresents Christmas Magic, so the scene reveal
   is not used. Frames 144–239 are the letter flying away and the source's own glitchy close.
2. **Removes the incidental lettering** (made-up couple names and body text on the letter, visible from frame 26)
   with `clean.mjs`: a per-frame mask over the letter's text area, bounded by the opening flap, the pocket edges
   and the wax seal, filled with the surrounding paper. The tables in `clean.mjs` were measured on this clip only;
   the script refuses any other file (hash check).
3. **Keys the green** with a green-excess matte, softened by ~1 px against 4:2:0 chroma steps, edge colours
   un-mixed from the green and despilled. There is no green inside the used frames, so nothing legitimate is
   removed.
4. **Keeps the original shadow** as a measured darkening of the green screen and re-applies it as a warm-neutral
   shadow on the hero paper colour `#faf6f1`.
5. **Crops** to the envelope (692×676) and fades the outer band to exact paper.
6. **Builds the loop** (8.9 s, 214 frames): pause on the closed envelope → eased opening and letter rise → rest on
   the open letter → eased reverse return → pause. It is a palindrome, so the join is the identical frame.
7. **Encodes** `hero-envelope.webm` (VP9) and `hero-envelope.mp4` (H.264 High, BT.709, faststart), both without
   audio, plus `hero-envelope-closed.webp` (the loop's first frame, normal placeholder) and
   `hero-envelope-open.webp` (settled image for reduced motion).

`--debug <dir>` also writes matte checks on dark and grey backgrounds.

