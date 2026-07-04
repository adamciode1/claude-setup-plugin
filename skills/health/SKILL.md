---
name: health
description: Audit the elevate harness in this project — config validity, memory freshness, CLAUDE.md size, hook logs, verify-command baselines. Use when the drift ping fires or the setup seems misconfigured.
---

# elevate health

M0 stub — full audit lands with the M1 bootstrap (plan Task 18 replaces this body).

1. Read `${CLAUDE_SKILL_DIR}/../../.claude-plugin/plugin.json` and report the installed elevate version.
2. Look for `.claude/elevate.json` in the current project (walk up from cwd).
   - If absent: report "Not elevated — run /elevate:setup to bootstrap this project." and stop.
   - If present: parse it and check the required keys (`version: 1`, `commands`, `gates`, `memory.bank`). Report each check as ✅/❌ with one line of detail.
3. End with a one-line summary: `elevate <version> — <n> checks passed, <m> failed`.
