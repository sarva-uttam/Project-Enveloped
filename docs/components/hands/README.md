# Hands component (first version, for owner review)

This component provides articulated first-person hands and forearms in the Crisp Pixel style, with named clips and a box interaction. The code is in `src/components/hands/`; it has no demo code and no dependency on any scene.

**Status:** first version for owner review. Not approved, not merged, not deployed, and not used by any guest view. The existing journeys still use their Diva-derived placeholder arms (`src/hands/`), which are unchanged.

## Usage

```ts
import { Hands, buildClipSet, playerFor, INTERACTION_DEFAULT } from './components/hands';
import { crispMaterialUniforms } from './render/crisp';

const hands = new Hands({ crisp: pipeline.crisp ? crispMaterialUniforms(pipeline.crisp.settings) : null });
bodyFrame.add(hands.group);              // body frame: the eye at its origin, -Z forward, metres
const set = buildClipSet(hands, INTERACTION_DEFAULT);   // solves the grips for this box (~0.3 s)
const player = playerFor(set, 'rest');

player.play('fullSequence');             // or any name in CLIP_ORDER
// every frame:
const f = player.update(dt);             // { L, R: ArmTarget, box: { pos, quat } }
hands.apply(f);                          // IK, forearm twist and finger poses
giftMesh.position.copy(f.box.pos); giftMesh.quaternion.copy(f.box.quat);
```

Other calls:
- **Styling:** the default is universal: a plain, neutral slate sleeve. `hands.setStyle({ skin: SKIN_TONES.medium, sleeve: plainSleeve('#3f5a73', 'rolled') })` changes skin tone, sleeve colour and sleeve length at runtime. Event styling (a template's patterned sleeve, such as the Christmas gingham) is passed in by the template, never built into the component: `sleeve: { length, pattern: 'gingham', base, a, b }`.
- **Shape:** `new Hands({ anatomy: scaleAnatomy(ADULT_MALE, 0.94) })` gives a smaller adult.
- **Placement:** `new Hands({ body: { shoulder, pole } })` moves the shoulders and elbows.
- **Direct posing:** `hands.apply({ L, R })` takes any `ArmTarget`s without a clip. An `ArmTarget` is the wrist position, the direction the fingers point, the direction the back of the hand faces, and a `HandPose` (every finger and thumb joint in degrees). `shape({...})` and `SHAPES` build poses.

## Modules

| Module | Contents |
|---|---|
| `anatomy.ts` | Adult male proportions in one bind space (hand ~0.20 m long, 0.087 m across the knuckles; forearm 0.265 m). Joint limits in degrees. |
| `skeleton.ts` | 19 bones per arm: upper arm; elbow hinge; mid-forearm twist (half the forearm rotation); wrist (the other half, plus flexion and deviation); three joints per finger; thumb base (CMC), MCP and IP. Two-bone IK with the elbow towards a pole. Forearm rotation, wrist flexion and deviation are clamped to the limits; the amount clamped is reported. |
| `mesh.ts` | One continuous skin surface per arm, built from a signed-distance description: a lofted forearm and palm, thenar and hypothenar pads, tapered phalanges, smooth unions at the palm and thumb web, and a hard union between fingers. Extracted with surface nets. Chain-based skin weights. Per-vertex nail, crease and palm fields. A lofted sleeve with UVs. The left arm is the right mirrored. About 31k triangles per arm plus a 1.7k-vertex sleeve; built in about 0.3 s, once per anatomy. |
| `style.ts` | The only styling: five-colour skin palettes chosen per pixel from the mark fields (crisp nail and crease edges at any mesh density); a plain neutral sleeve by default (`plainSleeve(colour)` for any colour); 16 x 16 nearest-filtered patterns (plaid, knit, gingham) remain for event styling passed in by a template; the project's Crisp Pixel material ramp (`src/render/crisp.ts`). Skin under the sleeve is discarded, so it can never poke through. |
| `pose.ts` | Explicit joint poses, limits, interpolation and authoring shapes. |
| `clips.ts` | Clips (time to `SceneFrame`); monotone cubic keyframe interpolation, which never overshoots a key into a surface; the player with crossfades and safe switching. |
| `contact.ts` | Box and grip configuration, box and table contact fields, the grip solve on the skinned vertices, and the box timeline. |
| `library.ts` | The named clips and `buildClipSet`. |
| `validate.ts` | Per-frame measurements: box, table and hand-to-hand overlap; digit gaps; the hand pose relative to the box; snap and clamp audits. Shared by the tests and the demo overlay. |

## Named animation inventory

Durations are configurable: `CLIP_TIMING` in `library.ts` and `InteractionConfig.timing` (with a global `scale`) for the box phases.

| Clip | Duration | Movement | Source |
|---|---|---|---|
| `rest` | 1.2 s | Hands resting on the table beside the box, fingertips touching it | Reference B 0.04-0.75 s (placed automatically: settled onto the table, then moved clear of the box) |
| `openSpread` | 1.6 s | Loose claw, opening, spread wide, held | Reference A 0.04-1.60 s |
| `curlReopen` | 1.25 s | Spread, fist (thumb over the middle phalanges), spread | Reference A 1.60-2.75 s |
| `wristRotation` | 2.6 s | Backs to the camera, wrists flex forward, palms down with fingers inward, turning, palms to the camera, back | Reference A 3.75-5.25 s; the return is **inferred** (the reference cuts to a thumbs-up) |
| `reach` | 1.1 s | From rest, up off the table and round the box's front corner, to 5 cm from each side face | Reference B 0.90-2.00 s; the corner path is **added** (it keeps fingers out of the box) |
| `grip` | 1.0 s | Palms move in along the face normals and touch (0.35 s), then fingers and thumbs close to contact (0.65 s) | Reference B 2.00-3.00 s |
| `liftHold` | 2.9 s | Lift 17 cm up and 5 cm towards the viewer, then hold with a slight sway | Reference B 3.00-5.90 s (the reference camera also tilts up; this camera stays fixed) |
| `lowerRelease` | 2.1 s | Lower with a settling ease, keep gripping 0.5 s, open the fingers with palms still touching, then withdraw | Reference B 5.90-8.00 s |
| `returnRest` | 1.2 s | Back to rest, round the box if just released, otherwise by crossfade | **Inferred** (reference B rests the hands on the box top, 8.25-9.75 s) |
| `fullSequence` | 9.2 s | `rest` to `returnRest` as one timeline (the box clips are windows of it) | Reference B 0.00-8.00 s, plus the inferred return |

Anatomy corrections:
- The hands never pass through each other (checked), and different digits of one hand overlap by at most 2 mm, which happens where the fist's thumb rests on the fingers (checked with capsules at 85 % of the joint radii).
- Where the reference does this (A 3.25, 5.75, 7.25-7.5 and 8.75 s), those moments were left out.
- Thumbs-up, pointing and pinching appear in reference A but were not requested, so none was built.

**How the free clips were made.** Keys were written by hand from the timestamped frames. Each clip is then resampled at 20 Hz and every sample is solved on the rig, so it only asks the wrist and forearm for what they can reach. The rig decides the exact angles within the authored intent.

**Switching clips.** A switch crossfades over at least 0.5 s, longer for long moves (0.45 m/s). The player never drops a held box and never sweeps a hand through it:
- **Request while the hands are at or on the box** (from the pre-contact pose to the end of the return): the timeline carries on into a requested segment that lies ahead, or else through the release and back to rest first.
- **Clip that starts at or on the box:** the timeline's own reach from rest (and the grip) plays first.
- **Crossfade to or from a low pose** (on the table or beside the box), or a pose with the fingers pointing across at the other hand: it passes through a raised transit pose, and the requested clip starts once the hands arrive.
- **Replay after Reset:** restarts cleanly from the clip's start pose.

Every pair of clips, switched mid-clip, is audited in the tests for box, table and hand-to-hand contact.

## Object-contact configuration (`InteractionConfig`, `contact.ts`)

| Field | Default | Meaning |
|---|---|---|
| `box.size` | 0.22 x 0.16 x 0.18 m | Width, height, depth (the production gift's scale) |
| `box.position`, `box.yaw` | (0, -0.43), 0 deg | Base centre on the table (body frame) and turn |
| `table` | y -0.46, front -0.2, back -0.95, half-width 0.6 | The support surface (rest, release and clearance) |
| `grip.left` / `grip.right` | height 0.45, depth 0.05, fingerTilt 58 deg | Palm centre on the side face (fraction of height; fraction from the front edge: the web of the thumb straddles the front vertical edge) and finger lean |
| `grip.*.fingerOffsets`, `thumbOffset` | 0 | Per-finger contact offsets in metres: + lighter touch, - presses harder |
| `standoff` | 0.05 m | Pre-contact distance from each face |
| `squeeze` | 0.001 m | Skin overlap at contact (reads as touching, never visibly sinking) |
| `lift`, `liftToward` | 0.17 m, 0.05 m | Lift height and draw towards the viewer |
| `timing` | B's phases, `scale` 1 | Rest, reach, contact, grip, lift, hold, lower, settle, release and back durations |

**The grip solve** (`solveGrip`) runs once per configuration on the real skinned vertices:
1. Each hand is placed on its face: back of the hand outward, fingers leaning back by `fingerTilt`, palm centre just behind the front edge.
2. The finger lean is nudged by up to ±16° if a wrist or forearm limit would clamp on the face, while hovering (half weight) or with the box lifted and swaying. If no lean is enough, the palm also moves back along the face by 4 or 8 cm. The used values are reported (`report.tilt`, `report.depth`).
3. The wrist moves along the face normal until the palm's deepest vertex overlaps by `squeeze`. On a low box the hand is raised until its heel and its sleeve clear the table by 2 mm (`report.raised`).
4. The thumb is opened, further if needed, until it is 3 mm clear of the faces; the palm is settled again (the thumb's base is palm flesh), and this repeats once.
5. Each finger closes along an arched path (`gripFinger`: knuckle slightly hyperextended, middle and end joints gently bent, then curling) until its deepest vertex reaches the same overlap plus its offset. On a flat face the pad touches while the finger arches; a finger that overhangs an edge curls round it.
6. The thumb sweeps from its opening round the front vertical edge towards the front face until it touches, stopping early if its thenar pad would sink more than 0.3 mm past the palm's own contact. On the default box it ends about 1.4 mm short of the face, a natural gap.

While gripping, both hands are placed relative to the box every frame, so the box and the hands cannot slide against each other.

**Arms and elbows.** `BODY_DEFAULT` places the shoulders 0.2 m out, 0.27 m below and 0.1 m behind the eyes. The elbow direction is part of each target:
- **Raised gestures:** elbows point down (`pole`); free clips take this, blended by wrist height (`poleLow`, `lowY`).
- **Working at a table:** elbows out and only slightly down (`poleLow`), so forearms stay above the table edge. The box timeline uses it throughout.
- **Lifting:** while the box rises, the elbows lower 30 % of the way towards the raised direction (`poleLift`); the hands stay locked to the box.

Measured in the demo's first-person view: upper arms and elbows never enter the 384 x 832 frame. At 16:9 the elbows show in some frames, mostly while the box is held.

**Where manual adjustment remains necessary:**
- **Thumbs on the front face:** the thumb wraps round the front vertical edge towards the front face. On the default and turned boxes it touches or nearly touches; on the small and tall boxes it stops a few millimetres short (reported as not touching). A thumb pressed firmly onto the front face needs a manually tuned `depth` and `thumbOffset`.
- **Low boxes:** at 14 cm tall or less (tested: 20 x 14 x 16 cm, and 19 x 13 x 15 cm moved left), the hands must rise 3-5 cm to keep the cuffs off the table. One digit of the right hand (the thumb, or the index finger) then stops 3-8 mm short of contact and the grip solve reports it as not touching. Raise the elbows (`body.pole`), lower the palm `height`, or use a shorter sleeve.
- **Box size:** sizes outside roughly 0.20-0.26 m wide, 0.15-0.22 m tall and 0.16-0.21 m deep are untested. Beyond reach, the wrist limits clamp and the tests fail. Larger boxes need a new `body.pole` or a `fingerTilt`, and should be checked with the contact overlay.
- **Other shapes:** objects that are not boxes need their own contact field (`ContactField`, the same signature as `src/hands/rig.ts`) and placement rules. The finger and thumb solve is reusable; the placement is box-specific.
- **Turned boxes:** above about 10° the approach waypoints (`WAY` in `contact.ts`) may need widening.

## Reusing the rig, clips and contact targets for future actions

- **New free gesture:** write `Key[]` (wrist, fingers, back, `HandPose`) and pass them through `reachableClip` (in `library.ts`) so the rig resolves them, then add the clip to the set. `shape()` and `SHAPES` give finger poses.
- **Another object** (envelope, lid, ribbon end, lantern handle):
  1. Write its contact field.
  2. Write a placement, like `gripPlacement`, saying where each palm goes in the object's frame.
  3. Reuse the bisection pattern in `solveGrip` for finger and thumb closure.
  4. Build a timeline like `BoxTimeline`: an object pose over time, attached hand targets while gripping, and free tracks with waypoints elsewhere.
  5. Audit it with `Measurer` and `auditClip` exactly as the tests do.
- **One-handed holds:** attach one side and keep the other on a free track.
- **A template:** adds `hands.group` to its camera's body frame and drives it from its own director; it does not need the demo.

## Validation summary

The full record is in [review/README.md](review/README.md); visual inspection is reported separately from the automated checks.
