# Phase-specific intake and working prompts

Read only the current section. The detailed docs/workflow guides remain the construction/quality standard. This file defines what to ask, when to work and what to present.

## Phase 1 — Initial environment

**Ask the owner**
“Please send the main reference image and describe what you want to create: an invitation or wish, the occasion, setting, visual style and what matters most. You can include any special instructions in the same prompt.”

Required: inspectable main reference and sufficient description of the environment/style. An existing approved reference can be explicitly reused. A missing image can be replaced by an owner-authorised description-led brief; record that exception rather than pretending a reference was supplied.

Optional now: initial sketch, approximate dimensions, palette, desired entrance and important objects. Do not demand camera videos, frame artwork, full invitation wording or deployment details in this phase.

**Work after inputs arrive**
Use the image and brief to build the initial coherent 3D environment, reusing suitable assets. Establish scale, architecture, major props, materials, lighting and an initial portrait view. Record inferred hidden areas. Keep working demo separate from existing guests/production. Do not invent the eventual main action.

**Checks/result**
Provide a working initial environment, representative portrait views, actual relevant type/build checks, assumptions and recoverable revision. State that hidden construction and consistent extra views belong to Phase 2. Ask for Phase 1 approval/progression; wait.

Standard: docs/workflow/01-INITIAL-ENVIRONMENT.md.

## Phase 2 — Complete and explore

**Ask after Phase 1 acceptance/progression**
“Please provide the floor plan and the consistent additional views of this setting. Normally we need four walls, ceiling, floor and both entrance/porch directions. Tell me which layout details must stay and any changes to the first result.”

Required: sufficient spatial plan/constraints and consistent additional reference coverage, adapted to the environment. Reuse available approved views. If something is missing/conflicting, identify the specific gap and ask for that view or permission to infer it; do not silently call a one-image build an eight-reference result.

Optional: measurements, collision notes, marker position and exploration preferences. If the future action location is unknown, ask only for the location or defer the placeholder marker with an explicit note; do not invent the action.

**Work**
Complete sides/backs/joins and floor contact, doorway/porch geometry and consistent materials. Add collision-safe exploration, simultaneous movement/look and planning controls: speed, look sensitivity, eye height, FOV, bob zero/default off, reset, ordered pose capture and settings/pose JSON import/export. Handle storage/input loss. Prepare an entry-based one-shot trigger/quiet marker when its location is supplied.

**Checks/result**
Show completed space, navigation, boundaries, camera-planning instructions, poses/config export and marker/trigger if included. Check input cancellation, resize, settings and reduced motion. Explain how the owner can now explore and record the route for Phase 3. Ask for review/progression; wait.

Standard: docs/workflow/02-COMPLETE-AND-EXPLORE.md.

## Phase 3 — Directed camera journey

**Ask**
“Please show the route and the views you want: an annotated floor plan, captured camera poses or an exploration recording, with notes on turns, pauses and pace. Tell me where the journey should finish and whether guests may switch to free exploration.”

Required: owner-defined route/order, viewing intentions and ending/action location. Any combination of sufficiently clear plan, poses, recording and written directions can supply these. Do not require a video when a precise plan/pose set is enough. If the owner wants exact movement matching, request the relevant recording.

Optional: doorway beat, eye height/FOV, timing, bob and transition preferences. Retain approved values unless changed.

**Work**
Build continuous position/look choreography, door clearance and gentle acceleration/deceleration. Refit to colliders. If selected, implement smooth guided/manual switching with one camera controller at a time and safe forward rejoin. Reuse the same action-start mechanism without double activation. Add reduced-motion equivalent. Do not implement an unspecified main scenario.

**Checks/result**
Present a journey recording, review route and editable camera settings; validate movement/turn continuity, clearance, mode switching, replay/pause/tab handling and trigger-once. Note exact-reference deviations. Ask for review/progression; wait.

Standard: docs/workflow/03-DIRECTED-JOURNEY.md.

## Phase 4 — Main scenario

**Ask**
“Describe what happens from arrival to the ending, in order. Please include the hand/object actions, where the camera looks, how the invitation or wish appears, how it closes and what happens afterward. Send prop/envelope/letter references and any movement videos you want me to follow.”

Required: coherent owner-authored action sequence, visible-body/framing rules, prop appearance/scale, reveal/reading/close behaviour and ending. Reuse already accepted references; videos are optional unless exact motion depends on them. Ask about genuinely unspecified creative beats instead of copying Christmas automatically.

Optional: beat timings, grip examples, animation studies, letter artwork and invitation text. If final text is unavailable, use clearly labelled generic samples rather than private recovered content.

**Work**
Break the action into explicit states/timeline beats. Use object-specific hand/contact targets and physically readable support; preserve world transforms during ownership changes. Keep neutral shared rig defaults, template styling separate and hands framed as directed. Prevent intersections, implausible wrist twisting and unrequested upper-body geometry. Implement the specified reveal, whole-letter scrolling when used, close and ending. Distinguish first reveal, Eye re-open and full Replay.

**Checks/result**
Provide a full action recording and critical contact/reveal views. Check actual visible contact, camera continuity, readable transitions, scroll bounds, pause/replay/repeated input and reduced motion. Document approximations and remaining flaws plainly. Never treat authored motion as general physics or video reconstruction. Ask for review/progression; wait.

Standard: docs/workflow/04-MAIN-SCENARIO.md; its Christmas choreography is an example, not a mandatory new-template script.

## Phase 5 — Presentation and functions

**Ask**
“Please provide the frame and button style, and a screen placement plan for opening, interaction, reading and finale. Also send your branding, final wording, music choice and response preference—WhatsApp, wishes/messages, no response, or a separately developed stored form.”

Required: enough style/placement direction for the selected controls, intended UI visibility by state, content/preset and enabled functions. A written placement brief can replace a drawn screen plan if the owner authorises it. Existing approved UI can be reused explicitly.

For enabled music: accessible track or approved procedural/silent fallback, start/mute/level/fade behaviour and source/use notes. For WhatsApp: configured host destination, response fields/options, party/deadline rules where relevant. For sharing: intended public destination or an explicitly labelled review-only fallback. Missing optional assets can be disabled visibly/honestly; never invent a real number, event fact, logo or rights claim.

Optional: ornament details, icon variants, extra supported client configuration. Do not expand this phase into a general form builder, accounts or stored backend without explicit scope.

**Work**
Add a separate responsive nonblocking frame, state-specific controls, safe areas/touch targets, matching close, visible focus and modal behaviour. Apply approved branding and content. Integrate audio lifecycle/fades, share/copy behaviour and the selected response adapter. Use invitation/wish presets rather than forcing attendance fields into wishes. WhatsApp only prepares a message; the guest sends it.

**Checks/result**
Show opening, active, reading and finale layouts, enabled/disabled/failure states, Eye vs Replay, keyboard/touch focus, music/pause/tab/replay and exact share/response payloads. Do not claim storage/delivery without it. Ask for Phase 5 approval and Phase 6 preparation; wait.

Standard: docs/workflow/05-PRESENTATION-AND-FUNCTIONS.md. Christmas sizes/art are examples unless reused.

## Phase 6 — Final validation and deployment

**Ask**
“I'll prepare the latest reviewed candidate unless you choose another. Where should it be released? Please confirm the final client content, public/share URL, host response details, music/media permissions and available phone-test results or device access. I will prepare the release for your review before deploying.”

Required for preparation: candidate scope/version and intended release purpose. Required before deployment: concrete destination/configuration, access through existing authorised tools, resolved or explicitly reviewed release blockers, exact candidate review and explicit deploy instruction. Do not request pasted credentials in chat; use secure configured access.

Reuse decisions/reference notes from earlier phases. Do not ask for the same event details six times. For paid client orders, verify the applicable preview-version/payment/owner-release rules; do not invent a backend proof when the platform is not implemented.

**Prepare**
Integrate selected work deliberately, resolve/test regressions, review public-build inputs/privacy/rights and fallback/accessibility. Run appropriate final checks on stable code. Obtain actual phone checks or report pending/waived checks honestly. Prepare rollback and a final motion review. No publication during preparation.

**First handoff — deployment decision**
Present exact revision/build, destination, configuration, evidence, limitations and rollback. Ask: “Do you approve deploying this candidate to this destination?” Save ready-for-release and wait. Generic phase progression is not deploy permission.

**After explicit approval**
Deploy the authorised version, check the actual public page/assets/music/share/response flow, record URL/commit/date/results/rollback and report completion. Do not stop at a deployment plan after receiving authorisation. If access is blocked, explain precisely and save blocked status instead of claiming release.

Standard: docs/workflow/06-DEPLOYMENT.md.
