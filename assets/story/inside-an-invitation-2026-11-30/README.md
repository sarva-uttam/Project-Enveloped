# "Inside an invitation" display artwork (owner-approved 30 November 2026)

Four screen illustrations supplied by the owner in "Artwork website.zip" and approved for the homepage section
"Inside an invitation". They are illustrations of the Christmas Magic experience, not captured gameplay.

| Step | File | Original file name | Size |
| --- | --- | --- | --- |
| 1 Enter | `1-enter.png` | Edge-to-edge doorway artwork-1.png | 1024 × 1536 (2 : 3) |
| 2 Explore | `2-explore.png` | Low-poly Christmas room by the fire-2.png | 941 × 1672 |
| 3 Discover | `3-discover.png` | Lifted Christmas Box by the Fireplace-3.png | 852 × 1846 (phone screen) |
| 4 Read | `4-read.png` | Warmly Invited Christmas Parchment Invitation-4.png | 852 × 1846 (phone screen) |

The originals stay untouched here. Web copies (WebP, 420 and 840 px wide) are made with
`website/tools/story-art/build.mjs` into `website/public/images/story/`. Steps 1 and 2 are wider than the phone
screen, so the website fills the screen and crops their sides around a focal point (`focusX` in
`website/src/views/story.ts`): the doorway in step 1, the tree and fireplace in step 2. Nothing is stretched.
