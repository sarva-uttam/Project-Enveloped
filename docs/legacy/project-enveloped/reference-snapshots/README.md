# Platform source references

These inactive .txt files preserve selected old code/test patterns. They do not implement a backend in Big-Project-2026.

| Need | Starting reference |
|---|---|
| Survey/content fields | [types.ts](src/lib/types.ts.txt) |
| Generic wording fallback | [fallback-content.ts](src/lib/fallback-content.ts.txt) |
| Redirect safety | [safe-redirect.ts](src/lib/safe-redirect.ts.txt) |
| Owner/guest roles | [ownership.ts](src/lib/ownership.ts.txt) |
| Public/private data queries | [storage-queries.ts](src/lib/storage-queries.ts.txt) |
| Capture verification | [paypal-verify.ts](src/lib/paypal-verify.ts.txt) |
| Payment processing records | [payments.server.ts](src/lib/payments.server.ts.txt) |
| SQL ownership policies | [Ownership migration](supabase/migrations/20260828000000_auth_ownership.sql.txt) |
| SQL payment controls | [Payment migration](supabase/migrations/20260829000000_payment_integrity.sql.txt) |

Associated test references sit beside their source modules. Read [security/adaptation limitations](../SECURITY-AND-PAYMENTS.md) before reuse. Historical SQL is never an active migration.
