---
name: verify
description: Run this project's verify commands (test/lint/build from elevate.json), record evidence for the done-gate, and report results. Use before claiming any task is complete.
---

# elevate verify

1. Locate the project root (walk up from cwd for `.claude/elevate.json`). Not elevated → say so, suggest `/elevate:setup`, stop.
2. Run: `node ${CLAUDE_SKILL_DIR}/../../scripts/verify.js <project-root>` and paste its table verbatim.
3. Exit 0 → state "verification green, evidence recorded" (the done-gate now trusts this for 30 minutes).
4. Exit 1 → list each failing check with its exit code, then propose the single most likely fix. NEVER describe the task as done while verification is red.
5. Exit 2 → the project isn't elevated; suggest `/elevate:setup`.
