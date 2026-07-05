---
name: consolidate
description: Garbage-collect the project memory bank — merge duplicates, resolve contradictions, prune stale entries, enforce caps with archives. User-invoked only.
disable-model-invocation: true
context: fork
---

# elevate consolidate

Memory rots without GC (spec §8). Bank path: `.claude/elevate.json → memory.bank`
(default `.claude/memory`). Format contract: the plugin's `templates/memory-format.md`.
Work file-by-file; show a before/after line-count table at the end.

1. **decisions.md** — merge duplicate entries (same decision restated); where two entries
   contradict, keep the newer and note "supersedes <date>" in it. Over 150 lines → move the
   OLDEST entries into `decisions-archive.md` (create if absent), each compressed to
   `## <date> — <title>` + one Decision line. Never delete a decision outright.
2. **gotchas.md** — for each line, staleness-check against git: if it names a file, does
   the file still exist (`git ls-files <path>`)? Prune gotchas whose subject is gone or
   demonstrably fixed; merge near-duplicates. Cap 80 lines.
3. **context.md** — rewrite to CURRENT truth (state, stack) in ≤60 lines; it is a brief,
   not a history.
4. **handoff-log.md** — trim to the newest 200 lines (oldest first out).
5. **Verify**: line counts within caps (handoff 40 / context 60 / decisions 150 /
   gotchas 80 / log 200); every file still parses as sane markdown; nothing outside the
   bank was touched.
6. Report the table: file · before → after lines · actions taken. Recommend a git commit
   of the bank (`chore: consolidate memory bank`).
