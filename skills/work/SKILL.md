---
name: work
description: Run a task through elevate's guided loop — orient, plan, TDD implement, fresh-context review, verify with evidence, capture memory, commit. Use for any non-trivial feature or bugfix in an elevated project.
argument-hint: "[task description]"
---

# elevate work

Full loop procedure: `${CLAUDE_SKILL_DIR}/references/loop.md` — read it now if you haven't
this session. Not elevated (no `.claude/elevate.json`)? Suggest `/elevate:setup`, stop.

**Scale check first:** if the task is a one-sentence diff (typo, rename, one-line fix),
skip the ceremony — implement, run `/elevate:verify`, commit. The loop below is for
everything bigger.

The six stations (details in loop.md — do them IN ORDER):
1. **Orient** — bank (context/gotchas/decisions) + `git status` + handoff.
2. **Plan** — restate task, list files to touch, get user approval for multi-file work.
   Then mark the task started: `node ${CLAUDE_SKILL_DIR}/../../scripts/lib/elevate-state.js <root> start-task "<task>"` (arms the done-gate).
3. **Implement** — TDD when a test runner exists: failing test → confirm red → code → green.
4. **Review** — dispatch the `elevate-reviewer` agent on the diff; apply FIX FIRST findings, rerun.
5. **Verify** — `/elevate:verify` (records evidence; the done-gate trusts it 30 min).
   Optionally cross-check with `elevate-verifier` before big claims.
6. **Wrap** — capture decisions/gotchas (`/elevate:remember`), commit with a descriptive
   message, then `node .../elevate-state.js <root> end-task` (disarms the gate).

Never skip station 5. Never end-task with red verification unless the user explicitly
accepts the red state (then say UNVERIFIED in the commit body).
