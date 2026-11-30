# Homepage and contact refinements — review note (30 November 2026, PR #21, draft)

**Status: implemented and checked automatically; awaiting the owner's visual review.** Not merged, not deployed, not
approved. The approved hero choreography (entrance, impact, sparks, cascade, video playlist, placement) and the
Christmas Magic application are unchanged.

## Update — 30 Nov 2026 (later the same day)

- **Inside an invitation** now shows the four owner-approved illustrations (Enter, Explore, Discover, Read) inside
  the existing phone, with short stage text and a restrained crossfade. Enter and Explore are wider than the phone
  screen, so they are shown whole over a soft blurred copy of themselves; Discover and Read fill the screen. The
  credit reads "Illustrations of Christmas Magic". The gameplay recording, its stills, timeline and capture script
  were removed, so the section downloads no video (the hero playlist is untouched). Originals:
  `assets/story/inside-an-invitation-2026-11-30/`; web copies: `tools/story-art/build.mjs`.
- **Surveys connected:** "Quick enquiry" opens the short survey (`forms.gle/yhWxfbwxGxMbo9Lv8`) and "Detailed
  brief" opens the detailed one (`forms.gle/8JgB2FGb8UYp9Fqn7`), each with a one-line explanation; WhatsApp stays
  as the alternative; custom requests offer the Detailed brief. No prefill field id is verified, so the design name
  is not carried and the panel asks visitors to mention it. Opening a form never claims it was submitted.
- Checks: `e2e/home-refinements.mjs` 66/66. The "Footage" section below is superseded.

## Update — 30 Nov 2026 (later the same day)

- **Inside an invitation** now shows the four owner-approved illustrations (Enter, Explore, Discover, Read) inside
  the existing phone, with short stage text and a restrained crossfade. Enter and Explore are wider than the phone
  screen, so they are shown whole over a soft blurred copy of themselves; Discover and Read fill the screen. The
  credit reads "Illustrations of Christmas Magic". The gameplay recording, its stills, timeline and capture script
  were removed, so the section downloads no video (the hero playlist is untouched). Originals:
  `assets/story/inside-an-invitation-2026-11-30/`; web copies: `tools/story-art/build.mjs`.
- **Surveys connected:** "Quick enquiry" opens the short survey (`forms.gle/yhWxfbwxGxMbo9Lv8`) and "Detailed
  brief" opens the detailed one (`forms.gle/8JgB2FGb8UYp9Fqn7`), each with a one-line explanation; WhatsApp stays
  as the alternative; custom requests offer the Detailed brief. No prefill field id is verified, so the design name
  is not carried and the panel asks visitors to mention it. Opening a form never claims it was submitted.
- Checks: `e2e/home-refinements.mjs` 66/66. The "Footage" section below is superseded.

## What changed

| Area | Change |
| --- | --- |
| Occasion marquee | No visible Pause button and no "Ready / Concept / Custom" labels on the chips (concept labels stay on cards, detail pages and enquiries). One chip style for every occasion, each with a symbol. Speed 26 → 34 px/s. Hover, keyboard focus and touch/drag still pause it. A small icon-only stop/start control (accessible name, tooltip, 44 px target) stops the movement for the tab. Reduced motion: a still, manually scrollable row. The row keeps its 44 px height, so nothing below moves. |
| "Coming up" | Removed. The collection now follows the marquee directly. `upcomingOccasions()` stays because the collection rail uses it. |
| Inside an invitation | The still-image slideshow is replaced by a silent recording of the saved Christmas Magic template (see "Footage" below). Five steps; a later step fast-forwards through the footage in between (1.5–4× on top of the recording's own 2× between moments, about 2.5 s at most) and settles on its moment; an earlier step fades and jumps back, and a long multi-step move skips ahead under the same short fade, so the picture never cuts. Rapid taps: the last choice wins. The text follows the moment on screen. The video loads only near the section, pauses off screen and in hidden tabs, and falls back to the matching still (with "showing still images") if it fails or cannot play. Reduced motion: stills only, no video download. The "Still images from…" development narration is gone; the credit reads "Silent recording of Christmas Magic". |
| Made personal | One example invitation letter. Three parts (Message & details, Music, Replies), two choices each. Choosing one visibly changes the example: wording and which detail lines appear; music from our collection or a checked track of the client's own (visual only, no sound); reply on WhatsApp (available) or a built-in reply form (labelled "Planned" in place). The section-wide "not an editor" disclaimer is replaced by one closing line. |
| For your guests | A compact panel of four short benefits with symbols (open through a link; step into the celebration; read your message; reply easily) and one honest line that real-phone checks are still to come. Every claim matches the checked guest behaviour in `content/site.ts`. |
| WhatsApp Business | Connected: +230 5803 7538 → `https://wa.me/23058037538` from the committed `website/.env`. The template, concept or custom context stays in the prepared message. WhatsApp symbol on every WhatsApp action; in the enquiry sheet WhatsApp comes first while the forms are not connected. Forms and email keep their accurate "not connected / not published" states. The site never says a message was sent. The Christmas Magic host RSVP number is untouched. |
| Shared tooltip | The icon tooltip style moved to `components.css` so public pages can use it. |
| Router | A view transition interrupted by a newer navigation no longer leaves an unhandled error. |

## Footage

- Source: `templates/christmas-magic/dist-review` (the saved review build from 24 Nov 2026, not rebuilt), served by
  `npm run preview:review` and driven frame by frame with the template's own review hooks (`window.__ca.step`).
  Capture tool: `website/e2e/story-capture.mjs`. Timings: `website/src/content/story-timeline.json`.
- Moments (template seconds after Play): doorway 1.0, fireplace 8.5, hands at the ribbon 27, gift open 33, letter 44.
  The file plays at real speed around each moment and at 2× in between.
- File: `website/public/media/story/christmas-journey.webm`, VP9, 320 px wide, 15 fps, no audio track, 1.4 MB,
  25 s; stills `chapter-1…5.jpg` (poster, reduced motion and failure fallback).
- Content: the room, the guided camera, the procedural hands and gift, the medallion controls and the **sample**
  letter with placeholder wording. The opening screen with the decorative stationery frame (rights still to be
  confirmed in `templates/christmas-magic/docs/SOURCES.md`) is **not** in the footage. The music (licence unconfirmed)
  is not included: the recording is silent. No host RSVP number is in the review build.
- Format limit: Playwright's encoder can only write VP9 WebM. Browsers that cannot play it (some older iPhones)
  get the stills. An H.264 copy would need an encoder that was not available in this session.

## Checks (30 Nov 2026, desktop Chromium headless, emulated 360/384/412 px and 1280 px)

- `e2e/home-refinements.mjs`: 59/59 (after review fixes: no cut on a multi-step move, hidden-tab pause) — marquee, reduced motion, story (load on approach, fast-forward and settle, text
  sync, back, rapid selection, off-screen pause, link during a move, Back, media failure), Made personal, guests,
  WhatsApp destinations and prepared messages on five routes, overflow on four pages at four widths.
  Evidence: `website/docs/evidence/home-refinements-2026-11-30/`.
- Hero checks updated with recorded reasons (Pause wording and chip labels superseded by the owner on 30 Nov):
  `e2e/hero-opening.mjs` 88/88, `e2e/home-hero.mjs` 37/37, tap and press 20/20.
- `e2e/review.mjs` (older check) is stale: it still targets the pre-v7 hero and the unconfigured WhatsApp state. Its
  story and personalisation steps were updated, but it was not run.
- Not covered: real phones, Safari, real WhatsApp delivery, slow networks on the story video.
