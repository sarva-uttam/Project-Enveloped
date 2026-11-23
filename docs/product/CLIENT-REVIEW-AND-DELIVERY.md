# Production tracking, changes and approval

**Numbering note — 23 November 2026:** the owner’s current six phases describe how we build a template; see [the workflow](../workflow/README.md). The older seven-item customer-facing counter below is a separate platform proposal. Its exact labels and mapping to the six internal phases remain unresolved. Do not silently change an existing order’s checklist.

## Customer-visible checklist

The owner marks production steps and the customer sees a count such as **2 of 7 steps completed**. Tapping a step reveals a brief standard explanation. Supported labels are Not started, In progress, Completed and Reworking.

The count reports completed milestones. It is not an estimate of percentage effort or remaining time. Returning a completed step to Reworking reduces the completed count and records the reason.

Exact step names are pending approval. The proposed seven are:

| Step | Proposed customer explanation |
|---|---|
| Brief and layout | We check event details, selections and the approved plan |
| Space and camera | We prepare the setting and the camera route |
| Hands and interactions | We prepare the actions in the experience |
| Styling and music | We apply the selected colours, music and details |
| Invitation details | We add wording, event information and personalisation |
| Preview and revisions | The customer inspects the invitation and requests included changes |
| Final checks and delivery | We check the approved version and prepare release |

Use a defined checklist version per order so later changes to the standard process do not silently alter active orders. Customer-visible standard descriptions and internal owner notes have distinct visibility.

## Editing and change requests

The owner approved a one-hour fresh-order edit window and later recorded change requests. The cutoff if production starts during that hour remains unresolved.

During production, the owner evaluates which steps a change affects. Work yet to be performed can be incorporated without a rework fee. A request that requires repeating work may incur an agreed charge and move relevant steps to Reworking.

Do not charge automatically for mentioning a step. Record the actual additional work, interaction with included revisions, quote, customer acceptance and delivery impact. Corrections to production mistakes are free.

When a submitted order is edited or amended, preserve the previous brief and record the new accepted version. Internal payment, price and release fields remain protected.

## Private review

Public catalogue samples are available before ordering. A ready personalised preview appears within the customer's My invitations screen, with comments directly below.

- Associate comments, requested changes and approval with a specific preview version.
- Let the customer consolidate comments with Submit changes.
- Show which preview is latest and which was approved.
- Record approval identity, version and timestamp.
- Keep prior versions and approvals as history.
- A new delivered version needs approval before it is released.
- Resolve whether the original approved version remains available while a new version is being reviewed.
- Use authenticated access to the preview and underlying private data/assets.
- Do not promise that an observable preview can be made impossible to record.

## Independent status groups

| Group | Illustrative states |
|---|---|
| Payment | Deposit due, Submission under review, Deposit verified, Balance due, Balance under review, Fully paid |
| Production | Awaiting details, Ready to start, In production, Customer review, Changes requested, Approved |
| Delivery | Locked, Ready for release, Released, Expired |

These are a draft vocabulary for the approved separation. Final transitions need implementation design. The step checklist provides detail within production rather than replacing financial or delivery records.

Owner-only actions include quote acceptance handling, payment confirmation, checklist updates, marking preview ready and explicit release. Record these actions with time and identity.

## RSVP discovery

The Christmas experiment now implements guest-initiated WhatsApp replies without storage. Built-in form storage and the host dashboard remain deferred platform work. Clients will choose the supported response mode in the survey. Before stored RSVP, resolve:

- Shared-link response identification and returning to edit.
- Person/household invitations, allowed party size and accompanying guests.
- Named attendees versus counts. Household attendance was approved in principle.
- Optional meal/dietary or other approved questions.
- Forwarded personalised links and who can view or respond.
- Duplicate submissions and retry behaviour.
- Acceptance/decline, changes, closing dates and expiry.
- Host reporting, export, retention and guest data handling.

Build only the approved subset at its authorised stage. Plan both package link types before committing to the database model.

## Recording and expiry

The owner requested a recording retained by the host after hosting. Decide one complete playthrough versus another format, soundtrack treatment, resolution, generation method, delivery and download retention.

A recording was intentionally removed from the earlier Diva release scope. It is a new requirement here and still needs a working prototype.
