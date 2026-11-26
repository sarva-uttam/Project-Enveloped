# Start the six-phase assistant in Claude Code

## What is installed

- Root CLAUDE.md: concise always-loaded operating rules.
- .claude/commands/start-3DWII.md: owner-invoked launch/resume command.
- .claude/workflows/3dwii/CONTROLLER.md: intake, work, review, progression and resume rules.
- .claude/workflows/3dwii/PHASES.md: requirements and working instructions for each phase.
- .claude/workflows/3dwii/ENGINEERING.md: preserved project guardrails.
- .claude/workflows/3dwii/STATE-TEMPLATE.json: progress-record shape.
- docs/production-runs/: one saved record per template/run, created when needed.

The command uses the supported project-local command format so the exact requested spelling is /start-3DWII. It has disable-model-invocation: true and no tool auto-approval or background-agent configuration. No global install or extra subscription is required by these files.

## Apply safely

1. Review and merge this workflow PR when ready, or try its branch first in a clean separate checkout.
2. Save/commit/stash existing local changes deliberately. Do not run checkout/reset over ongoing Christmas work.
3. For a fresh trial checkout:
   ```sh
   git clone --branch docs/owner-reviewed-3dwii-agent --single-branch https://github.com/sarva-uttam/Project-Enveloped.git project-enveloped-agent
   cd project-enveloped-agent
   claude
   ```
   After merge, a normal main checkout is suitable. Open the same folder with Claude Code in VS Code if you prefer the extension.
4. Start a fresh Claude Code conversation in that project root. Check /memory to confirm the project's CLAUDE.md is loaded. Type / and verify start-3DWII appears; then invoke /start-3DWII.
5. Claude should ask for the Phase 1 image and description and wait. Attach the image in the chat or provide an accessible local path, then send your prompt. Do not upload secrets or private guest data into a general project brief.
6. Supplying enough inputs starts current-phase work. Claude presents a result with review instructions and asks about changes or approval/progression.
7. Request corrections to remain in the phase, or reply “Approved, move to Phase 2.” Claude asks for Phase 2's requirements. Repeat through Phase 5.
8. In Phase 6, Claude prepares the candidate first. Deploy only after you explicitly approve the named candidate/destination; then inspect the live result.

For an existing local checkout after merge, fetch and merge/pull the documentation using your normal safe Git workflow. If you are on an experiment branch, do not switch away blindly: bring the reviewed workflow commit into that worktree with conflicts reviewed, or use a separate checkout first.

## Example conversation

Owner: /start-3DWII

Claude: “Let's start Phase 1. Please send the main reference image and describe the invitation or wish, setting and style you want.”

Owner: attaches image and describes a warm Divali courtyard.

Claude: builds Phase 1, supplies review evidence, then asks whether to approve and proceed or revise.

Owner: “The lighting needs to be softer.”

Claude: corrects Phase 1 and presents it again. It does not start Phase 2.

Owner: “Approved, move to Phase 2.”

Claude: asks for the consistent extra views and floor plan. It does not invent them or ask for all remaining phases.

## Resume in a new chat

Open the same checkout and run /start-3DWII again. Claude checks ACTIVE.json and the run state. Awaiting-review means show the saved review, not rebuild. Awaiting-inputs means ask only for the missing current-phase items.

If you never saved an attached image locally, a new chat may require it again. The assistant should explain exactly what is missing. A saved state file does not preserve a chat attachment by itself.

To create another design, say “Start a new template” and provide its context. Keep old run records. With multiple runs, specify the run identifier.

## Smoke test before relying on it

In a clean trial checkout, run the command without any image. Confirm that it asks for Phase 1 inputs and does not start coding, installing or launching servers.

Then provide an actual small brief/reference and verify that implementation begins without an extra start-approval. At handoff, confirm it stops at awaiting-review. Request a correction, then approve/proceed and verify only next-phase intake starts. Open a fresh chat and test resuming awaiting-inputs/review.

Do not use a dummy approval to test a real production deployment. Review Phase 6's candidate/deployment gate by inspection or in a clearly disposable non-production target.

These checks require your Claude Code session and have not been performed by merely writing the Markdown package.

## Troubleshooting and scope

- Missing command: confirm the exact filename/case and that this checkout contains .claude/commands/start-3DWII.md. Reopen the session in the repo root, inspect /memory and check whether your managed Claude settings disable project commands.
- Wrong behaviour: stop, check the loaded root/nested instructions and current run state, then correct the record. Do not enable permission bypass to make the workflow work.
- Existing commands/agents: this adds one command. It does not invoke any pre-existing /dev team or replace global configuration.
- This is an instruction-driven lead assistant, not a persistent background process. Markdown is not an enforced security boundary.
- Phase approval, merge approval and deployment approval are distinct. Ordinary Claude tool permissions still apply.

## Official references checked

- [Claude Code commands and skills](https://code.claude.com/docs/en/skills): project commands remain supported; disable-model-invocation prevents automatic invocation.
- [Claude Code project memory](https://code.claude.com/docs/en/memory): root CLAUDE.md supplies project instructions; instructions are context rather than enforced permissions.

Checked 23 November 2026. Recheck documentation if installed Claude Code behaviour differs.
