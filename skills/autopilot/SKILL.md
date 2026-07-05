---
name: autopilot
description: Run elevate's capped autonomous loop over BACKLOG.md — one item per iteration, each verified by real test exit codes then committed or reverted, until the backlog clears or a cap is hit. User-invoked only; caps mandatory.
disable-model-invocation: true
argument-hint: "[--max-iterations N] [--max-minutes M] | cancel"
---

# elevate autopilot

Autonomous, GATED, reversible (spec §9.3). It NEVER runs without caps. Refuse and say why if:
not elevated (no `.claude/elevate.json`), `loops.autopilot` absent, or `baselines.test` is not
`passing` (never autopilot on a red baseline).

**Kill switch — `/elevate:autopilot cancel`:** run
`node ${CLAUDE_SKILL_DIR}/../../scripts/lib/autopilot.js <root> cancel` and stop. The running
loop reads this flag every iteration.

Full procedure: `${CLAUDE_SKILL_DIR}/references/loop.md` — read it now. Summary:

1. **Preflight** — confirm elevated + `loops.autopilot` + green test baseline. Resolve caps:
   CLI flags override `elevate.json → loops.autopilot` (defaults maxIterations 10, maxMinutes 120).
   Show the user the backlog + caps and get a go-ahead (skip only with `--yes`).
2. **Start** — `node .../autopilot.js <root> start <maxIter> <maxMin>`.
3. **Iterate** while `node .../autopilot.js <root> check` prints `"go": true`:
   a. `node .../autopilot.js <root> tick`. Record the current HEAD (`git rev-parse HEAD`).
   b. `node .../backlog.js <root> next` → the top `- [ ]` item. None → stop (backlog clear).
   c. Implement that ONE item via **/elevate:work** — in a fresh subagent context if subagents
      are available (per-iteration isolation, spec §9.3); otherwise inline, and say so.
   d. **Deterministic gate** — `/elevate:verify`. Exit 0 → `git commit` the work, then
      `node .../backlog.js <root> done <i>`. Non-zero → `git reset --hard <recorded HEAD>` and
      `node .../backlog.js <root> fail <i> "<one-line reason>"`.
4. **Stop** — `node .../autopilot.js <root> end`. Report the scorecard: done / failed (with
   notes) / iterations used / wall-clock / `git log --oneline` of the run.

**Anti-reward-hacking (mandatory, spec §9.3/§14):** no placeholder or stub "solutions"; search
before assuming something is missing; NEVER weaken a test to make it pass; never `--no-verify`.
A failed item is an honest recorded outcome — the note stays in the backlog; do not retry blindly.
