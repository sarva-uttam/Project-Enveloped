# Account studio — review note (29 November 2026)

Branch `review/account-studio`, stacked on draft PR #21 (`review/integrated-public-website`). For owner visual review.
**Not approved, not merged, not deployed.**

## What you can see

Open http://127.0.0.1:5190/account (development server, 384 × 832 phone frame on a PC).

- **Production view** (what a real visitor gets today): "Your invitation studio", "Signing in is not available yet",
  tabs for My invitations, Saved and Settings.
  - **My invitations:** a useful empty state with Browse templates and Request a design.
  - **Saved:** the real designs saved in this browser, with the existing heart to remove them.
  - **Settings:** the real device controls (saving designs, Clear saved designs) and a dashed list of the account
    settings that will come with sign-in. No forms pretend to save.
- **Review demonstration**: tap "open the review demonstration" at the bottom of /account, or go to /account?demo=1.
  A yellow banner says "Review demonstration · Sample person, projects and statuses. Nothing is saved, uploaded or
  sent." "Exit demo" returns to the production view.
  - **Profile strip:** cover band with a pencil to edit it, a profile picture (initials by default), a pencil to edit
    the profile, a gear for settings, the name, an optional private @username, and a one-line summary such as
    "2 need you · 2 with us · 1 completed".
  - **My invitations:** cards with thumbnail, project name, occasion, a five-step stage bar (Brief, Quote, Creation,
    Preview review, Ready to share) and a clear next step. Projects that need the customer come first, marked in
    vermilion. Completed projects are grouped separately.
  - **One invitation:** a back arrow, next step, preview approval ("Approve this preview" / "Request changes", kept as
    words because they are consequential), and the guest link with copy and share icons when a link exists.
    Below that: quote, revision and hosting facts, then the stage list. The Creation stage shows "Production: 6 of 7
    steps completed".
  - **Settings:** email, preferred discussion platform (the survey's options), language (English, French, Mauritian
    Creole), notification switches, Download my data and Delete account (in words).
  - **Edit profile:** × to cancel, a camera button on the cover and on the picture (see "Photo editor" below),
    display name and an optional username with validation.

Quote amounts are never invented: the studio says the exact upfront payment and balance come from the accepted
quote. The demo guest link uses the reserved example.com address and does not open.

## Update — 30 November 2026: tabs and photo editor

Owner instructions of 30 Nov 2026, for review (not approved).

**Tabs (My invitations, Saved, Settings) now behave as tabs within one studio.**
- **One studio:** the header, cover, picture and profile stay in place (the same elements, not rebuilt); only the
  panel under the tabs changes.
- **Underline and transition:** one underline slides to the selected tab, and the panel fades in subtly. There is no
  whole-page exit or entrance animation, no flash and no jump to the top. If the tabs had scrolled out of view, they
  come back just under the site header.
- **Panel state:** each panel is kept once opened, so a half-typed settings field is still there when you come back.
- **Addresses:** each tab keeps its own address, so browser Back and Forward move between tabs in place, and a direct
  link opens the right tab. The Settings gear switches the tab in place too.
- **Keyboard:** arrow keys move between tabs, Enter opens one, and focus stays on the tab.
- **Reduced motion:** no slide and no fade.
- **Labels:** the tab names stay as visible words.
- **How it works:** a small router addition, `family` / `update` in `src/lib/router.ts`, used only by the studio.

**Photo editor (review demonstration only; no uploads exist).** The camera button on the picture or the cover opens a
sheet with:
- **Choose from gallery or files:** the browser's own picker. On phones this usually offers the photo library and the
  camera; the exact choices depend on the browser and device.
- **Take a photo:** offered only where the browser provides camera access. The camera is requested only after this is
  chosen, and switched off on capture, Back, close and leaving the page. If access is refused, no camera is found or
  the camera is busy, a plain message explains it and the gallery/files choice stays available.
- **Adjust position** (when a photo is set): drag, the zoom slider or the arrow keys. The circle shows the picture; a
  wide 3 : 1 band shows the cover. Adjusting again always starts from the untouched original, so quality is not lost.
- **Remove photo:** restores the default (initials, or the plain cover band).
- **Cancel** returns to the choices; **Use photo** shows the cropped result in the form.
- **Problems explained:** unsupported formats (anything but JPEG, PNG or WebP) and images over 5 MB are explained; a
  cancelled selection leaves the sheet as it was.
- **Local only:** every screen says the photo is a local preview and that nothing is uploaded or saved permanently.
  Saving the profile keeps it in memory until reload.

Evidence: `website/docs/evidence/account-studio-2026-11-30/` (screens, results) and the walkthrough recording in
`website/docs/evidence/walkthrough-2026-11-30/` (re-recorded after the illustrations replaced the video; normal
speed, 384 × 832; homepage and studio; marks.json lists what happens when).

Checks on this branch (30 Nov 2026, desktop Chromium headless, emulated phone sizes, Chromium's fake camera):

| Check | Result |
| --- | --- |
| `e2e/account-review.mjs` (now also tabs in place, panel state, Back/Forward, keyboard, reduced motion; photo editor: add, oversized, unsupported, cancelled selection, circle and 3 : 1 crop, drag/zoom/keys, cancel, use, adjust from original, remove, camera granted/denied/none/unsupported, camera released; production tabs without the demo on the dev server and the 1280 px production build; photo sheet at 360/412/1280) | 142/142 |
| Layout sweep, 130 pages × 3 widths + 12 open states | 0 faults |
| `e2e/home-refinements.mjs` (merged homepage work) | 59/59 |
| Site-wide 86/86 · homepage hero 37/37 · approved hero 88/88 · tap and press 20/20 | all pass |
| Unit tests | 64/64 |
| Font share on the production build at 360/384/412 | 0 (cascade 0.1135 / 0.0961 / 0.0855, unchanged) |
| Christmas Magic template | unchanged (0 diff lines) |

Not covered: real phones, Safari, real camera hardware and permission prompts (Chromium's fake camera and stubbed
errors were used), and real uploads (none exist).

## Icon-button rule

- **Icons used:** pencil (edit cover, edit profile), camera (add or change the picture and cover), gear (settings),
  × (close and cancel), back arrow, copy, share and heart. The marquee's stop/start control is icon-only as well.
- **Accessibility:** every icon-only control has an accessible name, a 44 × 44 px target, the existing 3 px keyboard
  focus outline, and a small tooltip on mouse hover and keyboard focus.
- **Tooltips elsewhere:** also added to the existing header menu, account and close buttons and to the filter and
  enquiry close buttons.
- **Kept as words:** approving a preview, requesting changes, deleting an account, clearing saved designs, removing
  a photo, Use photo / Cancel, Take photo, and the section tabs (navigation).

## Kept out of production

- The sample data (`website/src/account/demo-data.ts`) is loaded only by the development server.
- The production build was checked for the sample names and contains none of them.
- On the production build, /account?demo=1 shows the normal honest view.

## Results (headless desktop Chromium; not a phone)

| Check | Result |
| --- | --- |
| Studio browser check (`e2e/account-review.mjs`): 360/384/412 px for every demo screen and the production view; desktop 1280 px on the production build; keyboard order, focus outline and tooltip on focus; icon names and 44 px targets; Back arrow and browser Back with scroll position; copy link; saved designs add/remove/empty; unknown invitation; profile and settings validation; picture type error and local preview; reduced motion; no sample data in `dist/` | 106/106 |
| Layout sweep: 130 pages × 360/384/412 px + 12 open states, including 6 studio states | 0 faults |

## Visual judgement (mine, for your review; automated checks do not approve looks)

- The profile decoration stays in a 92 px band, so the first invitation card starts about halfway down a 384 × 832
  screen in the demo.
- The stage bar and the vermilion "needs you" edge make the order of work readable at a glance.
- Possible changes for you to decide:
  - whether the cover band should carry a default illustration instead of the warm gradient;
  - whether completed projects should collapse;
  - whether the tab should read "Saved designs" (it is shortened to "Saved" so all three tabs fit on 360 px).

## Not done or not possible here

- No real sign-in, storage, uploads, notifications or project management. See
  docs/project/ACCOUNT-BACKEND-REQUIREMENTS.md.
- Nothing has been tested on a real phone or in Safari.
- The stage names come from your brief, and the seven production steps are still pending approval.

## Evidence

website/docs/evidence/account-studio-2026-11-29/:
- `screens/` (360/384/412 demo and production screens, keyboard focus, 1280 desktop production);
- `recording/384x832-account-studio.webm` (28 s, normal speed) with `marks.json`;
- `results.json`;
- `layout-sweep/`.
