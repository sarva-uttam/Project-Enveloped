# Adaptation plan

This is a future-work sequence, not authorisation to start a backend rewrite.

## Now — preserved references

Keep the new Christmas template and experiment branches untouched. Use this package when planning client ordering, account/private preview boundaries and stored responses. Current template visual defects and latest Phase 5 refinements remain in [current state](../../project/CURRENT-STATE.md).

## First future use — survey and content

Start with supported content/configuration fields and invitation/wish presets. Adapt the recovered survey vocabulary, not the old visual wizard or tier gates. Add draft recovery, conditional validation, language handling and a final review against the chosen template version.

Decide persistence and sign-in behaviour before implementing accounts. Do not lose the brief during authentication.

## Account and release foundation

Select architecture/providers explicitly. Define orders, configuration, template version, preview version, approval, payment and release separately. Adopt the identity-based owner comparison and minimal public payload pattern.

Write new migrations against that model. Do not place historical SQL snapshots in an active migration directory. Test ownership, private/public views, protected fields on creation and editing, expiry and version approval using real database roles in a disposable environment.

## Payments if/when selected

Keep manual verification working as required. If a provider is authorised, adapt server expectations, order binding, atomic capture claims and recovery. Use strict amounts and the current commercial rules. Test an actual approved sandbox checkout as well as failure paths and reconciliation.

A payment event updates payment state; only the separate release process publishes the approved version.

## Stored responses if/when selected

Use [the response plan](STORED-RESPONSES.md). Implement server validation, privacy/access rules, retry/duplicate behaviour and truthful saved/error feedback before connecting it to the response card. Do not replace WhatsApp mode.

## Required adaptation evidence

For any adopted module, record original source/commit, destination, changes, tests actually run and remaining limits. Remove the .txt suffix only when deliberately porting into an appropriate runtime module with its dependencies and tests reviewed. Historical tests count as reference cases until rerun on the adapted implementation.

No old UI, vendor or pricing decision becomes approved merely because its source is archived.
