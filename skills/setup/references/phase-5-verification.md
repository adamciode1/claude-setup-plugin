# Phase 5 — Verification (never skip; spec §7 makes this the differentiator)

Run each check, capture real output, build the scorecard:

1. **JSON validity** — parse `.claude/elevate.json` and `.claude/settings.json` with
   `node -e "JSON.parse(...)"`. Failure = fix now, re-verify.
2. **Command baselines** — run EVERY command recorded in `elevate.json → commands` (test,
   lint, build, ... as present), each with a sensible timeout. Record exit codes verbatim.
   - exit 0 → `baselines.<cmd> = "passing"`.
   - non-zero → `baselines.<cmd> = "failing"` — NOT a setup failure (spec §7: pre-existing red
     baselines never block setup). Note it prominently in the scorecard.
   - command not found / won't start → remove it from `commands`, list under scorecard ❌ with
     the error (a command we cannot run must not be recorded as usable).
3. **Hook self-tests** — plugin hooks: `node <plugin>/scripts/<hook>.js --self-test` for all four
   (session-start, pre-compact, session-end, safety-net). Generated hooks (if the
   Quality-gates bundle was approved): `node .claude/hooks/done-gate.js --self-test` and
   `node .claude/hooks/quality-gate.js --self-test` — all must print `OK`. Also `JSON.parse`
   the settings.json hooks entries you wired.
3b. **Gate arming** — if the done-gate item was approved AND `baselines.test` came back
   "passing" in step 2: set `gates.doneGate = true` in `.claude/elevate.json` now. Red or
   missing baseline → leave `false` and add a scorecard ⚠️ row explaining why.
4. **Memory bank** — all four files exist and `context.md` has no `{{` placeholders left.
5. **CLAUDE.md** — managed block present, total length ≤100 lines, no `{{` left.
6. **Scorecard** — print:

   ## elevate setup scorecard
   | Check | Result | Evidence |
   (one row per check above, ✅/⚠️/❌ + the actual command/exit-code/message)

   ⚠️ rows (red baselines) get one follow-up line each ("re-check with /elevate:health").
   ❌ rows: fix and re-run Phase 5, or revert that item and say so. Setup may only report
   success when zero ❌ remain.
7. **Commit** — if the user approved committing in Phase 3:
   `git add CLAUDE.md .claude/settings.json .claude/elevate.json .claude/memory/ .gitignore`
   then commit: `chore: elevate bootstrap (core bundle)`.
8. Finish with: what was installed · where · the rituals to start using now
   (`/elevate:handoff`, `/elevate:remember`, `/elevate:verify` before claiming done,
   `/elevate:work` for non-trivial tasks) · "run /elevate:health anytime".

**Extras verification:** for each installed plugin, confirm it appears in `/plugin list`
output (or note "restart required to confirm" — that is a ⚠️, not a ❌). For `.mcp.json`
writes: re-parse the file and confirm the server entry shape. Full MCP connect checks are
only possible next session — say so in the scorecard rather than guessing.
