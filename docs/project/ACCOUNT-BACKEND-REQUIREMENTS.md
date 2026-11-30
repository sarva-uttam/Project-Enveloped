# Account studio: backend and integration requirements

Prepared 29 November 2026 alongside the account studio review interface (branch `review/account-studio`).

> **Update 30 November 2026:** the first account milestone is built and tested locally on
> `review/account-infrastructure` (see [ACCOUNT-SETUP.md](ACCOUNT-SETUP.md)). No hosted provider is created and
> no money is committed: the provider, plan, region, email sender and sign-in method still need owner approval.

## Provider comparison (30 November 2026, from official documentation)

| | Supabase (recommended) | Firebase | Self-hosted (e.g. PocketBase on a small server) |
| --- | --- | --- | --- |
| Fit with this static Vite site | Browser library plus database rules; no server of our own | Browser library plus security rules | Needs a server we run and patch |
| Private data rules | Postgres row-level security, testable in SQL (done: 18 checks) | Firestore/Storage security rules | Per-collection rules |
| Sign-in and email | Email code / link, authenticator app; production needs our own email sender (built-in sender reaches only the team) | Email link, Google; similar sender setup | We configure everything |
| Image storage | Private buckets, signed addresses, server functions | Cloud Storage now requires the paid Blaze plan, even for the default bucket | Local disk on our server |
| Cost to start | Free plan for development; paid plan advisable in production (free pauses after 7 idle days and has no backups) | Pay-as-you-go card required for storage | Server rental plus our time |
| Backup and leaving | Standard Postgres: daily backups on paid plan; full export with standard tools | Export tools; proprietary data model | Our own backups |

Recommendation: **Supabase**. It needs the least new code, its access rules are plain SQL that we already test, and
the data can be moved out as standard Postgres. Sources: supabase.com/pricing, supabase.com/docs/guides/auth/auth-smtp,
firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024.

## What exists today (reusable)

| Piece | Where | Reuse |
| --- | --- | --- |
| Static Vite single-page site, History API router | `website/src/lib/router.ts` | Studio routes already exist (`/account`, `/account/saved`, `/account/settings`, `/account/profile`, `/account/invitations/:id`) |
| Studio data shapes and rules | `website/src/account/model.ts` | `StudioProfile`, `StudioProject`, `StudioSettings`, stages, next actions, username/name/picture validation; unit-tested |
| Device saved designs | `website/src/lib/favourites.ts` (`enveloped.favourites.v1`) | Unchanged; shown in the studio |
| Merge rule for device and account saves | `mergeFavourites` in `website/src/lib/account.ts` | Unchanged; account order first, device-only designs added, nothing dropped, device copy kept until the account copy is confirmed |
| Honest "not available" status | `ACCOUNT` in `website/src/lib/account.ts` | Switch when a provider is configured |
| Review demonstration seam | `website/src/account/source.ts` | Replace `activeDemo()` with a real data source; the screens stay the same |

There is no server, database, file storage, email sending or sign-in in the repository. Payments stay outside the
website.

## What genuine accounts need

| Capability | What it needs | Owner decision or service | Blocks |
| --- | --- | --- | --- |
| Sign-in and recovery | An authentication service: email link or one-time code, or Google sign-in; account recovery by email; owner account with two-factor | **Choice of authentication provider and sign-in method** (OPEN-DECISIONS: "Final authentication provider…") | Later implementation only |
| Private profiles | A database table per customer (name, optional username, picture/cover references, settings), readable only by that customer and the owner (row-level access rules) | **Backend/database provider** and its region; privacy notice wording | Later implementation only |
| Profile and cover uploads | Private file storage with size/type limits (the 5 MB JPEG/PNG/WebP check already exists on the device), image resizing, deletion when replaced or the account is deleted. The device-side editor (30 Nov 2026) already produces a 512 × 512 picture and a 1500 × 500 cover and keeps the original plus its framing; decide whether to store the original (allows re-cropping later) or only the cropped result (less data) | **File storage provider** (often the same as the backend); retention rule | Later implementation only |
| Saved-design sync | A per-account list of design slugs; on first sign-in on a device, run `mergeFavourites` and keep the device copy until the server confirms | Same backend; privacy notice must mention it | Later implementation only |
| Customer projects and admin-managed progress | Project records (stage, waiting-on, revision use, hosting dates, guest link), owner-only edit screens, dated change history, customer sees only their own projects; private preview files | Backend + owner admin (roadmap item 3); **customer step names approval** (CLIENT-REVIEW-AND-DELIVERY.md); preview/approval rules | Later implementation only |
| Email notifications (settings toggles) | Transactional email sending for progress, preview ready, hosting ending | **Email sending service** and sender address/domain | Later implementation only |
| Settings: language, platform | Stored with the profile; values already match the approved survey options | None beyond the backend | Later implementation only |
| Delete account / download my data | Server-side deletion and export covering profile, uploads and saved designs; defined retention for project records needed for business/legal reasons | **Retention and deletion policy**; privacy notice | Later implementation only |

Typical ways to provide this are an all-in-one hosted backend (authentication, database with row-level access rules,
file storage and server functions in one service) or separate authentication, database and storage services. Each has
a free starting tier and paid usage tiers; the operating budget is an owner decision (OPEN-DECISIONS: "Backend,
hosting and notification provider and operating budget"). No option is recommended here without that budget and a
hosting decision.

## Decisions needed (none block the current review milestone)

1. Backend approach and provider, including data region and budget.
2. Customer sign-in method (email link/code, Google, or both) and the owner's two-factor method.
3. Email sending service and sender address (needs the domain decision in Package 7).
4. Retention and deletion rules for profiles, uploads and project records; privacy notice text.
5. Customer step names and how they map to the five studio stages and the internal six-phase workflow.

## Smallest first build after those decisions

Sign in and out, a private profile (name, optional username) and synced saved designs using `mergeFavourites`. No
uploads, projects or notifications in that first slice. Verification: two browser contexts, a design saved signed-out
appears after sign-in on the second context, signing out leaves the device list intact, another account cannot read
the profile, and no secret keys are in the built files.
