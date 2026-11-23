# Reference for the deferred built-in response form

The current template uses a WhatsApp handoff. Saving this material does not activate stored responses, create a database or change that working path.

## What the old project offers

The old response row links an invitation, optional named guest, response name, yes/no status and creation time. The form starts with no attendance selection, requests a name and offers friendly accept/decline wording. Writes use a public response path while response reads stay owner-only.

This is a useful minimum model, not the completed product. The old schema does not implement the new client-configurable wish/message preset, party limits, arbitrary approved fields, edit recovery, deduplication, closing dates or host export/retention policy.

## Do not copy the success behaviour

`submitRsvp()` returns a boolean. The inspected `RsvpForm` awaits it but does not check the result, then displays “recorded.” It also displays that success when there is no invite ID. A thrown failure has no local try/finally recovery in that handler.

The new stored mode must only say saved after durable success. Keep entered content on failure, show an actionable error and prevent duplicate submits while pending. For WhatsApp, state only that the guest can continue and send; opening another app is not delivery or storage.

## Contract to design before implementation

| Area | Required decision |
|---|---|
| Mode | WhatsApp or built-in storage; one explicit adapter selected per invite |
| Preset | Invitation attendance or wish/message, with approved configurable fields |
| Identity | Public shared response vs named/household link and editing/recovery |
| Party | Host allowance, conditional count and guest/name rules |
| Validation | Required fields, response options, lengths and server validation |
| Lifecycle | Released invitation, deadline, expiry and correction rules |
| Repetition | Duplicate policy, idempotent retries and edit history |
| Abuse | Rate/volume controls and protection without needless friction |
| Privacy | Purpose, minimal collection, host access, export, retention and deletion |
| Reporting | Accurate host totals and distinctions between attendance and wishes |

Use a backend-issued identifier where needed. Linking an arbitrary guest ID to the right invite is not identity verification. Avoid exposing response lists to anonymous callers.

## Compatibility with the current template

The response card can share heading, intro, labels and enabled-field configuration across modes. The submit adapter differs. Keep WhatsApp mode free of a database dependency and honest about its behaviour.

Implement the survey choice and stored backend only in separately authorised platform work. Preserve the current response card and six-phase template workflow.
