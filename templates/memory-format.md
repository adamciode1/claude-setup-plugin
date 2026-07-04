# elevate memory bank — format contract

Bank location: `memory.bank` in `.claude/elevate.json` (default `.claude/memory/`). All files
are git-committed. Caps are enforced socially in M1 (skills flag overruns) and by
`/elevate:consolidate` from M2.

| File | Purpose | Written by | Cap |
|---|---|---|---|
| `context.md` | Project brief: what/why/state/stack | setup, remember | 60 lines |
| `decisions.md` | Append-only decision log (ADR-lite) | remember, handoff | 150 lines (then archive) |
| `gotchas.md` | Non-obvious constraints, one per line | remember | 80 lines |
| `handoff.md` | Latest session handoff ONLY | handoff skill, hooks read | 40 lines |
| `handoff-log.md` | Rotating history of prior handoffs | hooks + handoff skill | 200 lines |

## Entry formats

**decisions.md** — append under the header, newest last:

```
## 2026-07-02 — Use zero-dep Node for hooks
**Decision:** All hook scripts use Node built-ins only.
**Why:** Windows portability; no install step; fast startup.
**Rejected:** bash (Windows breakage), Python (not guaranteed present).
```

**gotchas.md** — single lines: `- 2026-07-02 Tests require the DB container: docker compose up -d db first.`

**handoff.md** — overwrite whole file each time:

```
# Handoff — 2026-07-02T18:30Z
## Done
- <concrete outcomes, with file paths; include verify evidence: command + result>
## Next
- <the single most useful next action first>
## Non-obvious context
- <things the next session cannot infer from the repo>
## Open questions
- <decisions awaiting the human>
```

## Rules
- ISO dates. Concrete file paths. No narration ("I then proceeded to…" is banned).
- A "Done" claim with no verify evidence must say `UNVERIFIED`.
- `context.md` is rewritten in place (keep it current, not chronological).
