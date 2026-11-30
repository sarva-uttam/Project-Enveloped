# Open decisions

Updated 23 November 2026. See [current state](CURRENT-STATE.md) for implementation evidence and [the six-phase workflow](../workflow/README.md) for template production.

These entries are intentionally unresolved. Discuss them at the relevant stage and record the owner's answer before treating it as a requirement.

## Needed for graphics and component review

- Visual approval of the integrated Christmas release candidate. Crisp Pixel and the eight-reference environment direction are established for this template; the latter's success is experiment-specific.
- Remaining wrist/contact quality, final Christmas gift artwork and customer-selectable hand/sleeve/jewellery limits. A neutral articulated component and authored clips already exist.
- Final release/catalogue approval for the developed Christmas template.
- Real-device performance acceptance after measuring on Samsung S24 Ultra.
- Additional Android and iPhone test access.

## Needed for survey and orders

- Exact survey fields and conditional questions by occasion.
- Approved floor-plan drawing tools, supported shapes and sizing information.
- Which prebuilt plans each design supports and how plan choices affect its scope.
- Scope review and quoting of custom layouts before a deposit.
- One-hour edit window if production begins early. Proposed interpretation ends direct editing when production starts, but owner confirmation is pending.
- Whether/how the older seven-item customer counter maps to the six internal template phases; exact customer labels and standard descriptions.
- Included revision allowances versus chargeable rework.
- Interface versus invitation-content coverage for English, French, Hindi, Sanskrit, Mauritian Creole and Russian.
- Whether and how customer-selected music is trimmed, looped, checked and stored.
- File type/size limits, accepted audio/image handling and asset-use confirmation.
- Final authentication provider, sign-in method, owner two-factor setup and recovery. **30 Nov 2026:** built and tested locally with Supabase (recommended), email 6-digit code sign-in (recovery = a new code) and an authenticator app for the owner; approval of all three is still needed before any hosted project is created (`docs/project/ACCOUNT-SETUP.md`).
- Account retention and deletion: how long profiles, pictures and saved designs are kept after inactivity or a deletion request; whether customers get self-service download/delete (today: "message us"). Pictures keep only the cropped version by default (originals never leave the device), which means a saved picture cannot be re-positioned later without choosing it again; confirm or change.
- Sign-in email sender (custom SMTP) and sender address: production sign-in codes cannot be emailed to customers without it (Supabase's built-in sender only reaches the project team). Depends on the domain email decision.
- Business identity/contact details and final customer terms.
- Final launch prices, package publication, turnaround capacity, payment methods/instructions.
- Currency rounding, partial/overpayments, duplicate receipts, refunds, cancellations, extra-work collection, taxes and invoices. **2 Dec 2026 (local implementation, for owner confirmation):** amounts in cents; upfront = 40% rounded half up to the cent, balance = total − upfront; currencies MUR/EUR/USD/GBP with one agreed currency per project; overpayments shown, not auto-refunded; duplicate submissions ignored; mistakes reversed with a reason. Refunds, taxes and invoices remain open.
- Backend, hosting and notification provider and operating budget. **30 Nov 2026 recommendation:** Supabase; a paid plan (about US$25/month at the time of checking) is advisable for production because the free plan pauses after a week of inactivity and has no backups. Region to choose.

## Needed for private review and release

- Comment-to-revision submission details and owner response process.
- What happens to an already-approved version when another version is uploaded.
- Explicit approval wording and supported post-release corrections.
- Source/configuration workflow in owner admin versus Claude production.
- Notification templates, email delivery and manual-contact recording.

## Needed for RSVP and hosting

- Shared-link identity and response-edit recovery.
- Named attendees versus headcount per household and host-set party limits.
- Optional questions, closing dates, duplicate handling and exports.
- Forwarded personalised-link access and verification.
- RSVP capacity limits. The research's proposed 150 cap has not been adopted.
- Mapping of 3/6/12-month hosting options to packages.
- Hosting start, renewal price, expiry page and post-expiry access to host records.
- Guest/customer retention, export and deletion policies.
- Recording format, duration, audio, generation, delivery and storage/retention.

## Business and tooling

- Intended licence. The repository was created private with an MIT LICENSE. Confirm whether this matches the business's intended code/asset rights.
- The original full 40-rule list for reconciliation if the owner wants it binding.
- Current verified legal requirements and platform limits at their implementation stage.
- Native-store distribution and packaging after browser validation.

## Closed points to preserve

Directed camera plus taps, mobile interfaces, sole owner-admin, owner-created catalogue, approved palettes/music, customer music upload, fixed objects/scene details, optional floor-plan references, one event per order, private preview/comments, consolidated change requests, separate status groups, manual payment verification, explicit owner release and a recording requirement.

## Immediate Christmas release work

- Implement/verify the latest music fade-in and lower reading/finale level.
- Implement/verify configurable invitation/wish response-card wording, enabled fields and presets.
- Record the final selected logo assets, discreet stacked placements and named ornament selections from the annotated reference.
- Confirm commercial rights for the supplied soundtrack.
- Confirm final host contact, public share URL, hosting provider/domain and production build entry points.
- Update older tests expecting disabled Sound and the obsolete RSVP development sample.
- Confirm close-button visible focus and paper-border clearance.
- Review brown gift artwork, residual wrist narrowing, lid overlap and non-colliding ribbon approximation.
- Complete actual-device testing and obtain the deployment decision.

WhatsApp handoff is implemented; response storage, response-edit recovery, duplication controls and host reporting are not implied by it.
