# 3DWII production runs

Created per template/order after the owner supplies an initial brief. There is no active run seeded by installing the workflow.

Start/resume with `/start-3DWII` in Claude Code. [Setup and usage](../engineering/CLAUDE-WORKFLOW-SETUP.md).

A run uses state.json, BRIEF.md, REVIEWS.md and optional evidence/ under its own stable identifier. ACTIVE.json selects a run in this checkout. The agent starts from [.claude/workflows/3dwii/STATE-TEMPLATE.json](../../.claude/workflows/3dwii/STATE-TEMPLATE.json).

Statuses: awaiting-inputs, developing, revising, awaiting-review, approved, approved-with-open-items, ready-for-release, deploying, released, blocked or paused. A state's status and next_action should tell a fresh chat exactly what to do.

Keep phase decisions tied to a revision/evidence. Track deploy approval separately. Updating a run must never reset another run or upgrade historical experiments into approvals.

Store only safe summaries and file pointers. Keep private guest/client details, secrets and large source media out of Git. No background agent/automation is started by this folder.
