# Letter video for hero prototype v7

Source: `media-source/hero-letter-video/gemini_generated_video_5f6b6db0.mp4` (owner-supplied, 720 × 1280, 24 fps,
10 s, with an audio track). The website copy is silent and keeps the whole portrait frame; the visible part on the
letter is chosen in CSS (`.e7__video { object-fit: cover; object-position: 50% 30% }` in `src/hero-v7/envelope.css`),
so the crop can be tuned without re-encoding. Nothing is stretched.

From `website/`, with `FF` pointing at ffmpeg (relative paths with forward slashes work for a Windows ffmpeg.exe in WSL):

```sh
SRC=media-source/hero-letter-video/gemini_generated_video_5f6b6db0.mp4
VF="scale=432:768:flags=lanczos"
$FF -y -i $SRC -an -vf "$VF" -c:v libvpx-vp9 -b:v 0 -crf 36 -row-mt 1 -deadline good -cpu-used 2 public/media/hero-letter/letter.webm
$FF -y -i $SRC -an -vf "$VF,format=yuv420p" -c:v libx264 -preset slow -crf 25 -movflags +faststart public/media/hero-letter/letter.mp4
$FF -y -ss 4.5 -i $SRC -frames:v 1 -vf "$VF" -c:v libwebp -quality 80 public/media/hero-letter/letter-poster.webp   # still: the invitation sign
$FF -y -i $SRC -frames:v 1 -vf "$VF" -c:v libwebp -quality 80 public/media/hero-letter/letter-first.webp             # first frame (used while the cycle runs)
```

`-an` removes the audio. Sizes: about 1.1 MB (WebM) and 1.2 MB (MP4); the stills are about 45 KB each.
