# The work loop — station details

## 1 Orient (2 min, read-only)
Read `<bank>/context.md`, `gotchas.md`, latest `handoff.md`; `git status --short` +
`git log --oneline -5`. Surface anything that changes the task's shape BEFORE planning.

## 2 Plan
- Restate the task in one sentence; list concrete files to create/modify.
- Multi-file or ambiguous work: present the mini-plan and wait for user approval.
  Single-file obvious work: state the plan and proceed.
- `start-task` exactly when implementation begins — not during planning (the done-gate
  arms from this moment).

## 3 Implement (TDD)
- Test runner exists (`commands.test`): write the failing test FIRST, run it, confirm it
  fails for the expected reason, then implement, then green. Paste both runs' key lines.
- No test runner: implement, then demonstrate behavior another way (run the script, show
  output) — and say explicitly that no test suite exists.
- Commit checkpoints after each green micro-step for multi-step tasks.

## 4 Review (fresh context — writer bias is real)
Dispatch `elevate-reviewer` with: the diff command (`git diff <base>` — pick the base that
covers this task's changes), the task statement, and the project root. Apply FIX FIRST
findings, re-run tests, then re-dispatch ONCE if findings were applied. APPROVE → proceed.

## 5 Verify (evidence, not vibes)
Run `/elevate:verify`. Green → proceed. Red → fix and repeat; NEVER proceed red without
explicit user acceptance.

## 6 Wrap
- `/elevate:remember` any decision (choice+why) or gotcha discovered.
- Commit: imperative summary + what/why body. Include verify evidence line
  (`verify: OK — test/lint green`).
- `end-task`. If the session is ending too: `/elevate:handoff`.

## Failure handling
- Loop stuck (same error 3 attempts): stop, summarize what was tried, ask the user.
- Done-gate blocks you: that means station 5 was skipped or is stale — run it; don't
  argue with the gate and don't end-task to silence it.
