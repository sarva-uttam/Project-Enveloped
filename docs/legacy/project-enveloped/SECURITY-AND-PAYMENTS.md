# Security and payment references

These are source-inspection findings and adaptation requirements, not a certification. No live backend, wallet or database was contacted during recovery.

## Useful boundaries to retain

- Derive ownership from authenticated identity and persisted ownership, never from whether a URL contains a guest parameter.
- Keep raw surveys, guest lists, payment details and private previews private.
- Return a deliberately minimal guest payload, rather than allowing a whole private row to become readable.
- Separate browser, session-aware server and privileged service clients; callers enforce authorisation before privileged operations.
- Keep payment writes server-controlled. Bind the provider order to the internal order/invitation, payer/owner, expected amount and currency.
- Claim processing atomically before capture and reuse provider idempotency keys.
- Validate actual capture identity, status, amount, currency and configured merchant identity.
- Treat a captured payment and a failed downstream update as a recovery case, not a reason to capture again.
- Validate untrusted post-login redirects before using them.

## Gaps and conflicts to fix before adaptation

### Payment is not publication

The old public RPCs and viewer roles use `paid` as publication authority. The new product separates payment, production, preview approval and delivery. Guest access must require the appropriate released version, owner release and expiry rules. Paying a balance alone must not publish a draft.

### Insert-time payment-field protection needs review

The saved ownership migration allows insertion when `auth.uid() = owner_id`. The payment migration's protective trigger runs **before UPDATE**, not INSERT. In the inspected schema, this combination appears to permit an owner to supply payment-related values when creating their own row unless other database privileges prevent it.

This is a code-level finding, not a reproduced exploit against the old live database. A new backend must explicitly prevent client-supplied payment/release/price fields on both INSERT and UPDATE, then test direct database/API requests. A frontend omitting those fields is not enforcement.

### Monetary verification is a pattern, not a finished money library

The old verifier normalises with `Number(value).toFixed(2)`, assumes two decimals and reads the first purchase unit/capture. Reassess strict numeric syntax, finite/positive values, precision, currency scale, unit/capture count and provider response shape before use. Test malformed amounts and unexpected arrays. Configure merchant verification deliberately.

### Recovery must cover interrupted processing

The conditional created-to-processing claim is useful. However, an interrupted processing state needs reconciliation. The capture handler itself returns “already processing” for that state, so a later comment suggesting a normal retry re-runs a failed persistence step is not sufficient. Plan durable reconciliation/operator recovery without duplicate charging.

Pending-order reuse is documented as best effort, not a uniqueness guarantee. Test concurrent creation as well as concurrent capture. Do not inherit every non-2xx response as a permanently failed payment without considering uncertain provider outcomes.

### Private cache fallback must not bypass access

The browser storage module caches the complete invite and can return that cache when a remote fetch returns no row. Do not carry this across accounts or treat it as evidence of permission. Use account/version-scoped caching only if required, with logout/invalidation and denied-access behaviour. Never cache receipts or sensitive surveys casually.

### Public database functions remain narrow privileged interfaces

The old SQL uses SECURITY DEFINER, explicit grants and an empty search path with qualified tables. Preserve deliberate exposure and review grants/ownership, input bounds and returned columns. The old anonymous response policy checks that a guest ID belongs to the invitation; it does not prove the submitter owns that guest identity.

### Redirect helper scope

The saved helper rejects absolute, protocol-relative, backslash and host-confusion inputs. Re-test with the chosen routing/URL construction path. Its fallback argument is trusted, its allowlist excludes some legitimate international/hash routes, and encoded/normalised values need integration tests. It is not an authorisation mechanism.

## Current commercial rules win

Do not adopt the old USD tier prices, payment-unlocks-invite model or self-service flow. Big-Project-2026 retains manual deposit/balance verification and explicit owner release. PayPal remains an optional future provider reference, not a selected integration from this recovery.

## Test approach

Use the recovered test fixtures as a starting inventory. Add direct database tests as anonymous, correct owner, other owner and privileged service roles. Source-text SQL checks and mocked Supabase calls cannot establish actual database enforcement. Test release/version/expiry access, protected INSERT/UPDATE fields, payment concurrency, interrupted recovery and private-cache behaviour.
