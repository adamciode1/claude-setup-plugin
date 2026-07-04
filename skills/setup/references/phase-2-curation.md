# Phase 2 — Curation (M1: Core bundle)

Map merged findings to concrete items. M1 emits ONE bundle; M2/M3 add Quality-gates and
Extras bundles here without restructuring.

**Core bundle (recommended always):**

| Item | Source signals | Cost note |
|---|---|---|
| `CLAUDE.md` (managed block, ≤100 lines) | stack + workflow findings | loaded every session — keep lean |
| `.claude/settings.json` permissions | verified commands + risk denials | zero context cost, kills prompt fatigue |
| Memory bank (4 seed files) | always | ~0 until read; handoff digest ≤200 tokens/session |
| `.claude/elevate.json` | everything above | ~0; enables gated hooks + drift ping |

**Permission derivation rules** (see `templates/settings-rules.md` for exact syntax):
- ALLOW: each verified command family, narrowest useful prefix (`Bash(npm test:*)`, not `Bash(npm:*)`).
- DENY: every risk-flagged path for Read AND Edit (`.env*`, key files, credentials).
- ASK: lockfile edits if the stack has them.

**Output of this phase:** the item list with a one-line rationale each (cite evidence) and the
exact permission entries proposed. No file writes yet.
