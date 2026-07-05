---
name: health
description: Audit the elevate harness in this project — config validity, memory freshness, CLAUDE.md size, hook logs, verify-command baselines. Use when the drift ping fires or the setup seems misconfigured.
---

# elevate health

Run every check; collect ✅/⚠️/❌ with one evidence line each. Read-only except where the user
approves a fix.

1. **Installed** — read `${CLAUDE_SKILL_DIR}/../../.claude-plugin/plugin.json`; report version.
2. **Elevated** — find `.claude/elevate.json` walking up from cwd. Absent → report "not
   elevated — /elevate:setup" and STOP (that's the whole report).
3. **Contract valid** — parse it; check `version === 1`, `commands`, `gates`, `memory.bank`.
   If `loops.autopilot.enabled` is true, assert BOTH caps are present and positive
   (`maxIterations > 0`, `maxMinutes > 0`) — enabled autopilot without caps is a ❌ (fix now).
4. **Hook self-tests** — plugin: `node ${CLAUDE_SKILL_DIR}/../../scripts/<s>.js --self-test` for
   session-start, pre-compact, session-end, safety-net; expect `OK` ×4. Generated (when
   present): `node .claude/hooks/done-gate.js --self-test` and
   `node .claude/hooks/quality-gate.js --self-test`; version drift between
   `.claude/hooks/*.js` and the plugin's `templates/hooks/*.js` (compare the
   `template-version` line) → ⚠️ suggest `/elevate:update`.
5. **Baselines fresh** — run `node ${CLAUDE_SKILL_DIR}/../../scripts/verify.js <root>`
   (records evidence as a bonus). Compare its results with
   `baselines`: green→green ✅ · red→green: offer to update `baselines` to "passing" ·
   green→red ⚠️ regression — say so bluntly · red→red ⚠️ still failing (gates stay off).
6. **Drift** — recompute the manifest hash (`hashManifests` via node one-liner against the
   plugin's `scripts/lib/elevate-config.js`) vs `provenance.manifestHash`; mismatch → ⚠️
   "/elevate:update pending (M2)" note.
7. **Memory caps** — line counts vs `memory.capsLines` + contract caps (decisions 150 /
   gotchas 80 / context 60 / handoff 40); overruns → ⚠️ consolidation due.
8. **CLAUDE.md** — exists, managed markers intact, ≤100 lines managed block; total file length
   reported.
9. **Hook errors** — read the tail of `$CLAUDE_PLUGIN_DATA/logs/elevate.log` if present; any
   `fatal` lines in the last 50 → ❌ with the line.
10. **Usage pruning** — read counts:
    `node -e "console.log(JSON.stringify(require('${CLAUDE_SKILL_DIR}/../../scripts/lib/telemetry.js').readCounts(process.cwd(), 14)))"`
    (from the project root). With ≥10 `session` events in the window:
    - `format` = 0 while `gates.formatOnEdit` is true → suggest disabling it (unused cost).
    - `verify-green` = 0 → the verify ritual isn't landing; recommend /elevate:work usage.
    - `done-gate-block` > `session` count → the gate is fighting the workflow; coach on
      running /elevate:verify earlier, or offer the toggle.
    Fewer than 10 sessions → skip this check (insufficient data), say so.
11. **Report** — grade table + one-line overall verdict + the single most useful next action.
