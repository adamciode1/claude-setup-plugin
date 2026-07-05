# Phase 2 — Curation (M1: Core bundle)

Map merged findings to concrete items. M1 emits ONE bundle; M2/M3 add Quality-gates and
Extras bundles here without restructuring.

This phase now emits THREE bundles. Items only, no writes.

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

**Quality-gates bundle (M2 — offer for `standard`/`max`; skip for `minimal`):**

| Item | Condition | Cost note |
|---|---|---|
| format-on-edit hook (`.claude/hooks/quality-gate.js`) | formatter detected per `stack-recipes.md` | zero context; ~30s worst-case per edit |
| done-gate (`.claude/hooks/done-gate.js` + Stop hook entry) | preset standard/max AND test baseline expected green | zero context; blocks unverified "done" claims, triple runaway protection |
| `commands.lint` / `commands.formatFile` in elevate.json | per recipe row | enables /elevate:verify lint evidence |

Read `stack-recipes.md` for the exact values. The done-gate item must state plainly:
"blocks completion claims until /elevate:verify is green; auto-disables after 3 blocks;
opt out anytime via gates.doneGate=false".

**Extras bundle (M3 — externals; skip entirely for `minimal`):**

Dispatch the `elevate-curator` agent with: the merged Phase-1 findings, the preset, and the
path `${CLAUDE_SKILL_DIR}/references/catalog.md`. Present its shortlist verbatim as the
Extras bundle, each item with cost + evidence. The user cherry-picks in Phase 3 like any
other bundle. Never add items the curator didn't return.

**Statusline (optional, zero context cost — offer with the Extras bundle):** copy
`templates/statusline.js` → `.claude/hooks/statusline.js`, then tell the user to add to
`.claude/settings.local.json` (personal, not committed):
`{ "statusLine": { "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/statusline.js"] } }`
Do not write settings.local.json yourself — print the snippet.
