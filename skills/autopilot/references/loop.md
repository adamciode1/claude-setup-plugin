# The autopilot loop — details

## Preflight (refuse loudly if any fails)
- `.claude/elevate.json` exists and parses; `loops.autopilot` object present.
- `baselines.test === "passing"` — a red baseline means the gate can't distinguish new breakage
  from old; refuse and tell the user to fix the baseline (or run `/elevate:work` manually).
- Working tree clean (`git status --short` empty). Dirty → ask the user to commit/stash first;
  autopilot must start from a known-good commit so reverts are safe.
- Resolve caps; echo them back. Caps are the ONLY thing standing between this and a runaway —
  treat a missing/zero cap as maxIterations 10 / maxMinutes 120, never "unlimited".

## Per-iteration contract
1. `tick`, then snapshot `BASE=$(git rev-parse HEAD)`.
2. Pick the top open item. Treat its text as the task for `/elevate:work`.
3. Fresh context: dispatching a subagent per item keeps writer bias and context bloat out of the
   loop (spec §9.1). If the platform can't run subagents reliably, run `/elevate:work` inline and
   note that isolation was reduced.
4. Gate is `/elevate:verify` ONLY (exit code, not vibes):
   - green → `git add -A && git commit -m "autopilot: <item text>"`; `backlog done <i>`.
   - red → `git reset --hard $BASE` (discard the failed attempt); `backlog fail <i> "<why>"`.
5. Never carry a red state into the next iteration. Never `--no-verify`. Never edit a test to
   pass unless the item explicitly IS "fix the test".

## Stopping
`check` returns `go:false` on: cancel flag, iteration cap, wall-clock cap. Also stop when the
backlog has no open items. Always `end` the run (flips `running:false`) and print the scorecard.
Failed items remain in `BACKLOG.md` as `- [!] … — reason` for a human to triage.
