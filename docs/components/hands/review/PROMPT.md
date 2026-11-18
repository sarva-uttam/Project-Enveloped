# Hands component: input (verbatim) and reference inventory

The owner's brief for the reusable hand-and-forearm component, preserved exactly as supplied on 18 November 2026
(two pasted blocks), followed by the inventory of the two reference videos. The videos and every frame taken
from them stay outside the repository, in `~/projects/Big-Project-2026-experiments/references/hand-forearm-01/`.

## Reference inventory

| | File | Size | Format | Duration | SHA-256 |
|---|---|---|---|---|---|
| A | `gemini_generated_video_a05a9db7.mp4` | 3,467,405 bytes | H.264, 1280 x 720 | 10.03 s | `d62e6592819c668a3b1c0c589ce899c352192fea3d084f9a0d9a63c2dd14e406` |
| B | `gemini_generated_video_62d5a376.mp4` | 2,817,992 bytes | H.264, 1280 x 720 | 10.03 s | `b336ea21b31c852008a23e38dbc51dbb2afd49537006bd0c63f6204ba37321b0` |

Source paths as supplied: `c:/Users/uttam/Downloads/gemini_generated_video_a05a9db7.mp4` and
`c:/Users/uttam/Downloads/gemini_generated_video_62d5a376.mp4`.

**Frame extraction.** Frames were captured during playback in headless Chromium (0.25x speed,
`requestVideoFrameCallback`, stamped with the frame's media time), one every 0.25 s: 40 per video, in
`frames/A/` and `frames/B/` with contact sheets `frames/A-sheet.jpg` and `frames/B-sheet.jpg`. A first attempt
that seeked the video returned the first frame every time (measured: zero difference between all frames); its
output is kept only as `frames/*-seekbad/` and is not cited anywhere. No ffmpeg, OpenCV or MediaPipe was
available, so **no tracking was done**: poses were read by eye from the frames.

**What each video shows** (playback-frame timestamps):

- **A**: first-person forearms raised against a green screen, backs of the hands to the camera.
  - 0.04-0.40 s: loose claw.
  - 0.50-0.75 s: opening.
  - 1.00-1.60 s: spread wide.
  - 1.75-2.00 s: curling into a fist.
  - 2.25-2.75 s: spread again.
  - 3.00-3.50 s: single fingers fold.
  - 4.00-4.50 s: wrists flex forward and pronate to palms down, fingers inward.
  - 4.75-5.25 s: turning to palms facing the camera.
  - 5.50-6.00 s: thumbs-up and fist.
  - 6.25-7.00 s: spread, curl, index point and pinch.
  - 7.25-8.50 s: cupping and claws.
  - 8.75-9.75 s: spread, then a relaxed claw.
- **B**: first-person at a table with a cardboard box.
  - 0.04-0.75 s: hands rest beside its lower front corners.
  - 1.00-1.75 s: they rise and open.
  - 2.00-2.50 s: palms meet the side faces; fingers on the sides, thumbs over the front corners.
  - 3.00-3.50 s: lift.
  - 3.75-5.75 s: held up towards the viewer, with the camera tilting up.
  - 6.00-6.75 s: lowered back onto the table.
  - 7.00-7.25 s: still gripping.
  - 7.50-8.00 s: fingers open and hands withdraw.
  - 8.25-9.75 s: hands rest on the box's top edges.

**Defects found in the generated footage** (not copied):

- **A 3.25-3.50 s:** a finger folds across its neighbours with markers jumping between fingers.
- **A 5.75 s:** one hand gives a thumbs-up while the other makes a fist, with ambiguous hand anatomy.
- **A 7.25-7.50 s:** the hands pass through each other and the fingers merge.
- **A 8.75 s:** the left hand's fingers blur together and a marker floats off a fingertip.
- **Markers:** they drift and change in number in both videos.
- **B, box proportions:** the front face's width-to-height ratio measures about 1.60 at 0.04 s, 1.49 at 4.50 s and 1.44 at 7.00 s. Perspective changes as the box and camera move, so this neither proves nor rules out drift; no dimensions were taken from the footage.
- **B 8.25-9.75 s:** the hands rest on the box top. That is not a requested clip, so the return to rest is inferred.

---

We are working on Big-Project-2026.

Build a REUSABLE 3D HAND-AND-FOREARM ANIMATION COMPONENT with a separate development demo, using the two attached videos as movement references.

Inspect repository instructions and the current working state first. Keep this work isolated from the Christmas production work, existing guest view and environment experiments. Preserve a recoverable checkpoint.

PURPOSE

Create actual articulated 3D hands that can later perform the Christmas gift interaction and support other invitation scenarios.

Build and demonstrate the component now. Do not stop at a proposal or require additional recordings before attempting this first version.

REFERENCES

Inspect both complete videos and extract timestamped reference frames.

1. gemini_generated_video_a05a9db7.mp4
   Reference for first-person forearm framing, spread fingers, finger curling, wrist rotations and transitions between poses.

2. gemini_generated_video_62d5a376.mp4
   Reference for approaching a box with both hands, making contact, gripping its sides, lifting, holding, lowering and releasing.

These are generated visual references, not calibrated motion-capture recordings. Check for changing anatomy, drifting markers, implausible contact or inconsistent box dimensions. Correct those issues rather than copying them.

The visible dots do not provide known 3D coordinates. Do not claim exact motion capture or faithful reconstruction unless an actual extraction method supports that claim.

IMPLEMENTATION

Create or adapt a suitable articulated hand-and-forearm model with:
- Separate left and right hands.
- Five anatomically plausible fingers per hand.
- Finger joints, thumb opposition and wrist articulation.
- Sensible joint limits.
- Continuous, convincing surfaces at knuckles and wrists.
- Adjustable skin appearance and sleeve configuration.
- A rendering style compatible with the project’s Crisp Pixel environment.

Keep the underlying rig reusable independently of scene styling.

Use the videos to author movement and timing. Tracking may assist if practical, but manually corrected keyframes are acceptable. Clearly report the method actually used.

Do not use video planes or flat hand cutouts as the finished component.

REUSABLE ANIMATIONS

Implement named, independently replayable clips:
- Relaxed/rest pose.
- Open and spread fingers.
- Curl and reopen fingers.
- Wrist rotation.
- Reach toward the reference box.
- Establish a two-handed grip.
- Lift and hold.
- Lower and release.
- Return to rest.

Reproduce movements supported by the footage. Record any added transitions or inferred hidden poses.

Keep animation timing configurable and transitions smooth. Avoid snapping wrists or fingers when switching clips.

OBJECT INTERACTION

Provide a simple 3D test box.

Separate hand motion from object-specific configuration:
- Box dimensions and position.
- Left and right grip targets.
- Finger contact offsets.
- Lift height.
- Movement duration.

Use adjustable contact poses and inverse kinematics where appropriate. Prioritise convincing contact over unnecessary physics simulation.

During the grip:
- Fingers must visibly contact the box.
- Hands must not slide through its surfaces.
- The box must move consistently with both hands.
- Grip establishment must precede lifting.
- Release must happen after the box is supported again.
- Avoid abrupt attachment or detachment jumps.

Demonstrate modest changes to box dimensions and placement. State where manual grip adjustment remains necessary. Do not claim universal interaction support.

SEPARATE HAND DEMO

Create a dedicated review route in the same project.

Provide:
- First-person view.
- Orbit inspection from the side and front.
- Play, pause, replay and timeline scrubbing.
- Playback speed adjustment.
- Individual animation selection.
- Optional skeleton and contact-target overlays.
- Adjustable box dimensions and grip targets.
- A full reach–grip–lift–hold–lower–release sequence.

Keep demo controls separate from reusable component code.

Include timestamp-labelled reference comparisons for important poses. If local video playback is included, keep the original footage outside the shipped guest bundle.

VALIDATION

Inspect:
- Finger count and anatomy.
- Thumb orientation and joint bending.
- Wrist and forearm continuity.
- Contact from several viewing angles.
- Intersections between hands, fingers and box.
- Smooth transitions and stable holding.
- Full reset of hands, box and animation state.
- Pause/resume, resizing and tab visibility.

Review the first-person presentation at 384 × 832 as well as an inspection viewport wide enough to see both arms.

Run relevant project checks. Record visual inspection separately from automated checks. Report actual browser, renderer and performance conditions; physical-phone testing remains deferred.

DELIVERY

Deliver a working first version for owner review with:
- Review route and launch instructions.
- Short demo recording.
- Reference-versus-model pose comparisons.
- Reusable component location and usage example.
- Named animation inventory.
- Object-contact configuration.
- Validation results and remaining limitations.
- Branch/commit and changed files.
- This exact prompt and reference inventory.

Document how future actions can reuse the rig, clips and contact targets.

Do not implement ribbon removal, lid opening or the Christmas main scenario yet: these videos do not demonstrate those actions.

Do not integrate into the guest view, merge, deploy or mark the component approved.

---

HAND VISUAL STYLE — REQUIRED

The finished hands and forearms must be animated, stylised Crisp Pixel art that matches our 3D environment. They must not look photorealistic or like live-action hands.

Use the videos only as references for movement, proportions, timing and object contact. Do not copy their photographic skin textures or tracking dots.

Use deliberate pixel textures, a restrained colour palette, crisp edges and simplified shading. Keep five readable fingers, believable joints and natural grips while maintaining the game-like appearance.

The hands must remain articulated 3D models so they can interact with objects and be inspected from different angles.
