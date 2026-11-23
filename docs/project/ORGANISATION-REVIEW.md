# Repository organisation review — 23 November 2026

## Findings

The main-branch files were safely separated from the Christmas runtime, but discovery had avoidable friction:
- Current status, product rules and engineering planning were mixed in one flat docs folder.
- No top-level documentation or reference-library index explained where to start.
- Divali art repeated the source's src/assets and review/v3 nesting, reaching nine folder levels.
- Source versions were named implicitly and “later”, making comparisons harder.
- Several filenames described their history rather than their purpose.

## Changes

Current records now live in project/, business requirements in product/, platform planning/lessons in engineering/ and working production forms in briefs/. The six-phase workflow remains in workflow/. Superseded task briefs live in archive/.

The Divali and platform reference libraries retain separate original collection folders. Divali assets now have reference-sheets, sprites, models, model-previews and scene-previews categories. Source snapshots use initial-implementation and refined-implementation labels while retaining source-relative paths inside each.

Folder READMEs provide task-based navigation, asset lists and common module entry points. The root handbook links every collection. PATH-CHANGES.json records 312 moved files so older paths can be found.

## Verification

- Relative Markdown file/directory links checked across every current Markdown document.
- Divali source manifest destinations updated and checked against the proposed file tree.
- Every moved inactive source snapshot and PNG retains its original pre-reorganisation Git blob SHA.
- The existing cleaned arm model and old platform reference snapshots retain their blob SHAs.
- No snapshots, images or models edited; no application/build/dependency code changed.
- New folder/file names and documentation checked against the recovery's private-identity restriction.
- JSON navigation and manifest records parsed successfully.

No runtime tests are necessary for this documentation/path-only change. Old app test results are not rerun or claimed as new results. Human usability is improved through indexes and clearer names; this does not claim that nobody could ever need help.

## Branch scope

This review changes main-branch documentation/reference organisation only. It does not reorganise unmerged experiment branches or merge the Christmas app. Their existing route/setup records remain linked from the root README.

Existing mutable-main links to moved paths must use the new location; pinned historical commit links remain historical. Use [the move map](../PATH-CHANGES.json) to locate any former path.

The proposed changes are committed for review. Merge and deployment remain separate owner decisions.
