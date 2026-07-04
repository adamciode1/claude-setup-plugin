---
name: resume
description: Orient at session start from the last handoff — memory bank + git state, then propose the next action.
disable-model-invocation: true
---

# elevate resume

1. Locate the bank via `.claude/elevate.json` → `memory.bank` (default `.claude/memory`). No `elevate.json` → suggest `/elevate:setup`, stop.
2. Read `handoff.md` and `context.md`. If handoff is the untouched seed, say there's no handoff yet and summarize `context.md` instead.
3. Orient against reality (read-only): `git status --short` and `git log --oneline -5`.
4. Cross-check: does the handoff's "Next" still make sense given the git state? Call out contradictions explicitly (e.g., the next step appears already committed).
5. Report in ≤10 lines: last session's outcome · current repo state · recommended next action · open questions. Then STOP and wait for the user's go-ahead — do not start the work unprompted.
