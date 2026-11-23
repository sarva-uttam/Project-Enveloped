# Useful material recovered from Project-enveloped

Recovered on 23 November 2026 from [Project-enveloped](https://github.com/sarva-uttam/Project-enveloped), `master` at `95cee61fe09fa2f5d388b043ed44ebc3390a40d8`.

The owner retired that project's design and asked to retain useful work in Big-Project-2026. This package preserves engineering references and lessons without replacing the new 3D template, selecting a backend or importing the old commercial model.

## Start here

| Document | Purpose |
|---|---|
| [Reuse assessment](REUSE-ASSESSMENT.md) | What is worth adapting, where it fits and what stays behind |
| [Survey and content](SURVEY-AND-CONTENT.md) | Recovered fields, wording fallback, category and language foundations |
| [Security and payments](SECURITY-AND-PAYMENTS.md) | Useful boundaries, implementation gaps and current product conflicts |
| [Stored response planning](STORED-RESPONSES.md) | Foundation for the deferred built-in form, without activating it |
| [Adaptation plan](ADAPTATION-PLAN.md) | Safe implementation order and validation cases |
| [Source manifest](SOURCE-MANIFEST.json) | Pinned source paths, Git blob IDs and recovery decisions |
| [Validation record](VALIDATION.md) | What this recovery checked and what it did not |

## What is actually stored

Selected source files and associated tests are saved under `reference-snapshots/` with an added **.txt** suffix. They preserve original source text as historical evidence. They are not installed, compiled, imported, run as tests or registered as database migrations.

The manifest records the original source blob SHA so the copied text can be checked against the pinned repository. Snapshots intentionally retain original comments; comments about pending/live migrations, old routes, package tiers and database assumptions are historical, not instructions for this project.

Other inspected files are linked from the assessment rather than duplicated. We did not copy the old visual pages, dependency lockfile, credentials, deployment settings, live database records, personal guest lists or old prices into the active product.

## Authority and limits

Current owner decisions, [the six-phase workflow](../../workflow/README.md), [product rules](../../product/PRODUCT-OVERVIEW.md) and [payment/release rules](../../product/PRICING-AND-PAYMENTS.md) take precedence. Saving an old implementation does not approve it for production.

The old project conflates paid and published, assumes self-service generation and uses a different tier structure. Big-Project-2026 requires managed production, version review, verified payments and explicit release. Adapt the mechanisms; do not restore those obsolete assumptions.

No runtime integration, database access, credential use, merge or deployment was performed by this recovery. The original repository is unchanged.
