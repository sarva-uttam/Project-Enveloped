---
description: Start or resume owner-reviewed 3DWII production, one phase at a time
disable-model-invocation: true
---

Start or resume the Project Enveloped six-phase workflow in this conversation.

Read the root CLAUDE.md and .claude/workflows/3dwii/CONTROLLER.md. Inspect the active run pointer if it exists; read only the current phase's instructions and relevant existing evidence. Do not build, install packages, launch servers or deploy merely because this command was invoked.

Owner's optional context: $ARGUMENTS

For a new run:
1. Start Phase 1 intake.
2. Ask for the main visual reference image and the owner's description/prompt. Briefly include occasion or wish, setting, style and what matters most; let one description answer these naturally.
3. Stop and wait for the owner's inputs. Do not request the other five phases' materials now.
4. After receiving sufficient inputs, perform the authorised Phase 1 work without a redundant start-confirmation.
5. Present the result and ask whether the owner approves it and wants Phase 2, or wants changes. Stop at this boundary.

For an existing run:
- Resume its actual intake/development/revision/review/release state, not Phase 1 by default.
- Awaiting inputs: ask only for missing current-phase items.
- Awaiting review: show the saved result and ask for the pending owner decision; do not rebuild or advance.
- In progress: check the last checkpoint and continue already authorised work.
- Approved and asked to advance: start the next phase's intake and wait for its missing inputs.
- Conflicting/multiple runs or unclear owner intent: ask which run; do not select one arbitrarily.

Remain in the main conversation so the owner can answer and review. Do not start background automation, a six-phase loop or a subagent team.
