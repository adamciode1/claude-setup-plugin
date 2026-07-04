---
name: remember
description: Capture a durable fact into the project memory bank — a decision (choice + why), a gotcha (non-obvious constraint), or a project-brief update. Use when a decision lands or a surprising constraint is discovered.
argument-hint: "[the fact to remember]"
---

# elevate remember

Format contract: `${CLAUDE_SKILL_DIR}/../../templates/memory-format.md`.

1. Locate the bank via `.claude/elevate.json` → `memory.bank` (default `.claude/memory`). If the bank directory is missing entirely, offer to create it from `${CLAUDE_SKILL_DIR}/../../templates/memory/` seeds (or suggest `/elevate:setup` for the full bootstrap).
2. Take the fact from `$ARGUMENTS`; if empty, use the most recent decision/discovery in the conversation and confirm your reading with the user in one line.
3. Classify and write per the contract:
   - **Decision** (a choice between alternatives, with a why) → append entry to `decisions.md`.
   - **Gotcha** (non-obvious constraint, trap, environment quirk) → one line in `gotchas.md`.
   - **Brief change** (what/why/state/stack shifted) → edit `context.md` in place, keep ≤60 lines.
4. Never rewrite existing `decisions.md` entries. Show the user the exact lines you wrote.
5. Cap check: decisions >150 / gotchas >80 / context >60 lines → tell the user consolidation is due (`/elevate:consolidate` arrives in M2; until then suggest a manual prune).
