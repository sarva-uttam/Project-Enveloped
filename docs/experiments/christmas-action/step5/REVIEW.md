# Step 5, frame and functional screen controls: review record

**Status: for owner review. Not approved, not merged, not deployed.** Production, the guest view and other experiments are untouched. The verbatim brief is in [PROMPT.md](PROMPT.md).

- **Branch:** `experiment/christmas-main-action`. Checkpoint before this work: tag `checkpoint/step5-before-controls` (50d5108, pushed). The unpushed Merry Christmas visual-refinement work in the main checkout was committed and pushed first as `fc88fde` on `feature/merry-christmas-visual-refinement`.
- **Run:** `npm run dev -- --port 5186`, then open `http://127.0.0.1:5186/christmas-action.html`.
  - Restart: reload the page, or use Replay in the finale.
  - `?dev=1` adds stage jumps, a scrub bar and a development pause. `?motion=reduce` forces reduced motion.
- **Review build:** `npm run build:review` includes the route and the frame assets.

## Step 4 defects: still unresolved

Recorded as given by the owner (22 November 2026). Step 5 does not change them, and Step 4 is not visually approved.
- The wrists are excessively thin and pinched.
- The hands visibly pass through some objects.
- The gift's current brown appearance does not communicate Christmas.

The Step 4 sequence is unchanged:
- no visible legs;
- no reading thumb;
- whole-letter scrolling;
- the diagonal exit;
- the deeper settle;
- the endless fireplace/tree cycle.

## Supplied assets

- **The three sheets** in `Interactive buttons.zip` were identified as:
  - "02 — Before play": Eye grey, Play larger, RSVP grey, in a lower-middle row inside the frame.
  - "01 — During interaction": Pause top left, then Sound and Share side by side top right.
  - "03 — Finale": Eye, Replay larger and RSVP in the row, with Sound and Share kept at top right.
- **Palette:** taken from the sheets: evergreen `#0B3D1C`, cranberry `#B30D2E`, antique gold `#D4A552`, ivory `#F8F1E3`.
- **Not reproduced:** the sheets' labels, numbering, guides, placement annotations and explanatory text.
- **Frame:** the supplied PNG is 885 × 1778 and RGBA.
  - Its border was saved at about 253/255 alpha. The opening held about 40,000 stray pixels: near-zero-alpha black noise, plus red and green fringes along the inner gold edge.
  - Cleaning (scratch script, not in the repository):
    - everything inside the measured inner gold edge (x 85–800, y 128–1632) is now alpha 0;
    - non-gold anti-alias specks on the rim were dropped;
    - the border was made fully opaque.
  - The design is otherwise untouched.

## What was built (`src/experiments/christmas-action/ui/`)

| Module | Responsibility |
| --- | --- |
| `frame.ts` + `assets/` | **Decorative frame, separate component.** It is drawn as a nine-slice border image at one uniform scale `u = min(width/885, height/1778)`. The corner slices hold the corner arrangements unchanged. The edge slices are plain strips (felt, gold edging, red line) that tile (`round`). The top-centre star and bottom-centre holly were lifted out into their own images and are centred at the same scale, so no ornament is ever stretched. It never takes input (`pointer-events: none`), and the 3D canvas stays full size underneath. |
| `button.ts`, `icons.ts` | **Reusable button presentation.** Each button is one inline pixel SVG: dark outline, stepped gold rim with a lighter top edge, a cranberry line, an evergreen face and an ivory symbol. One icon family uses two-unit strokes. Disabled, pressed, toggled, hover and focus states are palette swaps and outlines in CSS. Symbols only, with the accessible name on the `<button>`. |
| `controls.ts` | **State-based placement and visibility:** `opening`, `interaction`, `reading`, `finale`. A group outside the current mode is made `inert` at once, so a fading row can't be tapped. Opacity follows the page's scene-clock fades. |
| `share.ts` | Native share where offered, else copy the link (clipboard API, then the legacy copy path). Cancelling is quiet, and a failure is reported with the link to copy by hand. The shared address is the configured URL, or this page with its query and hash removed. |
| `rsvp.ts` | Configured link: opens in a new tab. None configured: the labelled development sample (below). |
| `ui.css` | Christmas styling, plus layout anchored to screen regions (no screenshot coordinates). |
| `../config.ts` | `CHRISTMAS_UI`: fade times, `shareUrl` (null), `shareTitle`, `rsvp` (`none`). |
| `../main.ts` | **Button actions,** wired into the existing state machine, frame loop, fades and walker. There is no second controller and no new global listener. Begin is removed. |

### Behaviour

- **Before Play.** The frame, the mild 30% dimming and the row: Eye (grey, disabled), Play (74 px, active), RSVP (grey, disabled).
  - Disabled Eye and RSVP use native `disabled`: they ignore taps and keys, are not focusable, are announced as disabled and open nothing.
  - Play replaces Begin. It fades the frame and row in 0.35 s and the dimming in 0.9 s (the existing value), shows Pause/Sound/Share and starts the existing exploration unchanged.
- **During interaction.** Pause sits at the top left, 14 px plus the safe-area inset. Sound then Share sit side by side at the top right.
  - The existing joystick toggle keeps its behaviour and moves below Pause, clear of both zones.
- **Pause.** It freezes every scene timeline: the action, closing and ending clocks, fades and ambient animation. It also disables the walker, which clears held keys, the joystick and look drags.
  - While paused, the symbol changes to Play and the label to Resume (`aria-pressed`).
  - Resuming continues from the same state: the frame loop drops the paused time.
  - It combines with the existing hidden-tab stop. A tab hidden while paused stays paused when it returns.
- **Sound.** This demo has no audio system, so Sound is an honest disabled control: a grey muted symbol labelled "Sound unavailable: this demo has no audio".
  - No audio was added. `ScreenControls` accepts a `SoundBinding` for a later audio system.
- **Reading.** Pause, Sound and Share fade out as soon as the letter arrives, so they never sit over it.
  - The letter keeps its whole-letter scrolling and its close control.
  - After closing, the controls stay away while the letter flies off, because Share would otherwise overlap the letter's ×. They return once it has gone, Pause included, until the finale.
  - This came from the first recording: in the 9–13 s frames the controls overlapped the arriving letter and the exit.
- **Finale.** When the deeper settle ends, the frame fades back in with the dimming. The row appears (Eye, Replay at 74 px, RSVP), Sound and Share stay, and Pause goes.
  - In the finale, Sound and Share sit inside the frame's opening, clear of the ornament.
  - The frame and controls stay fixed while the fireplace/tree cycle continues.
- **Eye.** A 0.25 s veil reopens the approved reading view at the top of the letter. It does not replay the gift action.
  - The finale's cycle position is saved. Closing returns to it behind the same veil without re-settling, and focus returns to Eye.
- **Replay.** A 0.25 s veil, then the existing complete reset: props, hands, camera, trigger, scroll and clocks. Exploration starts again without a reload.
  - The row is inert from the first tap, so repeated taps start one run.
- **RSVP.** No RSVP configuration exists (the invitation's RSVP section is placeholder text). An in-page dialog opens, labelled "Development sample", which says nothing is sent or saved.
  - A choice is kept on the page only ("… selected on this page only. It was not sent.").
  - Escape, ×, or a tap outside closes it, and focus returns to RSVP. The controls are inert while it is open.
- **Input isolation.** The controls are siblings of the canvas, and pointer and wheel events on them are stopped. A drag starting on a control never moves the camera.
- **Reduced motion.** The interface fades are capped at 0.15 s. The scene's own reduced-motion behaviour is unchanged.

## Screenshots (384 × 832, Chromium headless, SwiftShader)

Matching the three placement sheets: [01-before-play.png](01-before-play.png), [02-during-interaction.png](02-during-interaction.png), [03-finale.png](03-finale.png). The RSVP sample is [04-rsvp-sample.png](04-rsvp-sample.png).

Responsive set: `layout-<viewport>-<opening|interaction|finale>.png`. The viewports are 384 × 832, 360 × 740 (narrower), 412 × 915 (taller) and 1440 × 900 (desktop, which shows the phone stage scaled as a whole).

## Validation

- **Step 5 checks:** `node e2e/christmas-action-ui-checks.mjs` (with `URL=` set for the port in use). **35/35 entries pass (34 checks and the page-error check);** results in [results-ui.json](results-ui.json). They cover:
  - frame alpha 0 throughout the opening, a solid border, one exact corner scale, star and holly at natural aspect, no input taken, and the canvas at full size;
  - the opening layout, order, sizes and words-free buttons, with only Play focusable;
  - disabled Eye/RSVP under touch and keyboard;
  - a visible focus ring;
  - Play pressed twice starting once, with the fades and the controls shown;
  - interaction placement and the joystick toggle clear of the controls;
  - Sound's honest disabled state;
  - Pause during exploration: held input cleared and a frozen camera and clock;
  - Resume with no accumulated time;
  - Pause during the action across a hidden tab: stays paused and resumes with no jump;
  - a drag starting on a control leaving the camera still;
  - Share: native, cancelled (quiet), copy fallback and copy failure (reported), with no development parameters in the link;
  - the arriving letter and reading with the controls hidden;
  - closing: the controls stay away during the exit, then the interaction controls return;
  - the finale layout, with Sound and Share inside the opening, everything fixed while the view cycles;
  - Eye: reopening at the top with no gift action, returning without re-settling, reopening at the top again;
  - RSVP: the sample opening, modal, saying not sent, and Escape returning to the finale;
  - Replay tapped three times: one run and a full reset;
  - the four viewports: on screen, no overlaps, at least 44 px, inside the frame opening whenever it shows;
  - resizing to landscape and back during the finale;
  - reduced motion;
  - no page errors.
- **Step 4 regression:** `node e2e/christmas-action-checks.mjs`. **45/45 pass** on the final code (a full run, then sections 4–5 rerun after the last change to the closing controls). Results in [regression-step4.json](regression-step4.json). Superseded checks were replaced, not loosened:

  | Old check | Replaced by |
  | --- | --- |
  | no decorative frame (owner direction, 19 November) | frame shown at the opening, absent during exploration, action and reading, back at the finale |
  | Begin shown / pressed | Play shown / pressed (`[data-control="play"]`) |
  | dimming returns at the ending | dimming and frame return together (the frame's opacity tracks the dimming's eased curve) |

  The Step 4 evidence images and `results.json` in the parent folder are left as they were.
- **Unit tests:** 145/145 (`npx vitest run`). Typecheck (`tsc --noEmit`) and `npm run build:review` pass. The build's existing chunk-size warning is unchanged.
- **Recording:** one short run on the final code, recorded with `node e2e/christmas-action-ui-record.mjs`. It steps the real page at 1/30 s with real clicks, and a white ring marks each tap (a recording aid only).
  - **Where:** kept outside Git at `Big-Project-2026-experiments/recordings/christmas-step5-controls.webm`, with its `.json` (tap times and states).
  - **Format:** 28.5 s, 480×1040 at 30 fps, VP9, 11 MB, SHA-256 `c939efab6da2803b9dee8a8aa96f0b65d95e07afc6c45fefd627f6ea7b32ea23`; no page errors.
  - **Contents:**
    - Before Play, then Play (0–1.5 s);
    - walking, then Pause/Resume (3–6 s);
    - Share with the copy fallback (6.1 s);
    - a development jump to the letter's arrival, then reading (7.9–13 s);
    - close, exit and settle into the finale (13.3–16.7 s);
    - Eye re-read and return (19.3–22.5 s);
    - the RSVP sample (23.3–26 s);
    - Replay (26.5 s).
  - **Frame sheet:** [recording-frames-every-1.5s.png](recording-frames-every-1.5s.png).

## Limitations and open items

- **Sound is disabled because there is no audio.** Mute behaviour and browser autoplay restrictions could not be exercised.
- **RSVP needs production configuration:** a real destination (a link, or an owner-approved in-page form with its storage), the invitation's RSVP contact and date, and confirmation and privacy wording.
  - The sample must not ship as a working RSVP.
- **The share address is not configured.** `shareUrl` is null, so the demo shares its own page address without the query.
  - A production invitation URL, plus the release-permission checks from CLAUDE.md, are needed before guests share real links.
- **Native sharing was exercised with a stubbed `navigator.share`.** Headless Chromium has no share sheet. Real share sheets (iOS Safari, Android Chrome) are still to be checked on a phone.
- **On desktop the frame is clipped slightly at the corners.** The desktop review frame scales the 384 × 832 phone stage and rounds its corners (22 px), which trims the frame's outermost gold lines there. This doesn't happen on a phone.
- **Edge tiling on wide screens.** The edge strips tile with `round`. On very wide windows (`?frame=wide` only), the felt texture repeats and the red lines lengthen. The ornaments themselves never stretch.
- **Overlap with the finale view.** In the settled fireplace view, the finale row sits over the fire guard. The camera was not changed, as the brief instructs.
- **The icons are recreations** of the sheets' symbols on a pixel grid, not crops of the sheets, so their proportions differ slightly from the sheet drawings.
- **Physical phone testing is still pending.** All checks ran on desktop headless Chromium with software WebGL.
- **Visual acceptance belongs to the owner.**
