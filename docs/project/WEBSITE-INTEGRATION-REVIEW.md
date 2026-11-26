# Website integration review — 27 November 2026

Owner authorized merging all existing PRs and starting local website integration. PRs #20, #12, #13 and #6 are merged. Main at c0b168d incorporates those approvals.

This review integrates showroom f8ac4d22ba6fce2aae69f657a33a78007e98e44d with approved preparation decisions. See ../../website/docs/INTEGRATED-LOCAL-REVIEW.md for implementation scope, local commands, verification and remaining release work. The standalone Christmas runtime is unchanged.

Typecheck, 30 unit tests and production build passed. Integration browser checks could not run in the execution environment; visual acceptance and device compatibility remain pending. No deployment or publication was performed. The integration branch is for local owner review.
