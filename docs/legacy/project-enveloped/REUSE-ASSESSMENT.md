# Reuse assessment

Source revision: `95cee61fe09fa2f5d388b043ed44ebc3390a40d8`. Inspection covered the full default-branch file inventory and selected source/documentation. This was a targeted recovery, not an exhaustive security audit or inspection of every historical branch.

## Useful material

| Material | Evidence | Reuse decision | Destination |
|---|---|---|---|
| Structured survey/content types | `src/lib/types.ts` | Retain as field vocabulary; remove legacy tier coupling and wedding-only naming | Future client survey and template configuration |
| Category catalogue and teaser copy | `src/lib/categories.ts` | Retain optional editorial inspiration; taxonomy/cultural copy need owner review | Future catalogue/content library |
| Deterministic wording fallback | `src/lib/fallback-content.ts` | Retain pattern so content is possible without AI; rewrite for wishes and supported fields | Client content preparation |
| Locale-key dictionaries | `src/lib/i18n/translations.ts` | Retain structure and limited starter copy; translations are not approved | Future app interface |
| Safe internal redirect helper/tests | `src/lib/safe-redirect*` | Strong small adaptation candidate; re-test against chosen router | Future account flow |
| Authenticated ownership resolution/tests | `src/lib/ownership*` | Retain identity-based comparison; replace paid-as-published role model | Future private previews |
| Browser/server query separation | `src/lib/storage-queries*`, storage modules | Retain injected-client and minimal-public-payload patterns | Future backend |
| Payment verification and persistence/tests | `src/lib/paypal-verify*`, `payments.server*` | Retain as conditional payment-provider reference; do not activate PayPal | Future server payment adapter if selected |
| Ownership/payment SQL and policy tests | Two migrations and `rls-policy.test.ts` | Retain inactive references; new schema and real database tests required | Future backend security design |
| Response model | `RsvpForm.tsx`, `storage.ts`, SQL | Retain lessons and minimum fields; do not copy UI/save flow unchanged | Deferred built-in stored response |
| Status/review history | `PROJECT_STATUS.md`, `REVIEW_BRIEF.md` | Summarise historical evidence and its limitations, not current proof | Validation planning |
| Survey progression and generated preview metadata | SurveyFlow and invite page | Retain flow ideas; rebuild for current client brief and private/public boundaries | Future ordering/sharing |

## What stays behind

- Landing-page composition, old invite canvas, opening effects, marketing styling and pricing UI: the owner scrapped the design; the new Christmas scene/frame/control system remains authoritative.
- Bronze/Silver/Gold/Platinum pricing and feature gates: they do not replace this project's provisional commercial rules.
- Automatically publishing after a PayPal capture: contradicts explicit owner release and approved-version rules.
- Full Next.js/Supabase/PayPal/AI dependency scaffold: the current 3D demo is a separate runtime; backend/provider choices remain open.
- Existing Supabase project identifiers, environment files, account records and operational credentials: no live account or dataset migration is authorised or needed here.
- AI-generated geometry/layout: the old code generates structured copy and palette suggestions, not the owner-directed 3D scenario.
- Default scaffold SVGs and favicon: no useful bespoke design assets were found in the default-branch public-file inventory.
- Old repository-wide agent instructions: they describe its Next.js installation, not this project.

## Inspected references retained by link

- [Survey flow](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/components/survey/SurveyFlow.tsx)
- [Browser persistence](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/lib/storage.ts)
- [Server persistence](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/lib/storage.server.ts)
- [Response form](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/components/invite/RsvpForm.tsx)
- [Generation endpoint](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/app/api/generate/route.ts)
- [Order creation](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/app/api/paypal/orders/route.ts)
- [Capture handler](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/app/api/paypal/orders/%5BorderId%5D/capture/route.ts)
- [Session callback](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/app/auth/callback/route.ts)
- [Route proxy](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/src/proxy.ts)
- [Historical status](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/PROJECT_STATUS.md)
- [Historical review](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/REVIEW_BRIEF.md)
- [Schema snapshot](https://github.com/sarva-uttam/Project-enveloped/blob/95cee61fe09fa2f5d388b043ed44ebc3390a40d8/supabase/schema.sql)

The old README/status sometimes use the earlier repository name `enveloped`. This recovery's provenance is the actual Project-enveloped repository and pinned commit above.
