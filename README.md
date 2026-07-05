# elevate

A Claude Code plugin + harness that bootstraps any project: analyzed setup, day-zero
memory, guardrails, and working loops — generated and **verified** by Claude Code itself.

`/init` writes a CLAUDE.md; **elevate builds the whole operating system around it — and
proves it works.**

## What `/elevate:setup` generates (M1 Core bundle)

- **`CLAUDE.md`** — lean constitution (≤100 lines), commands *executed before being written down*.
- **`.claude/settings.json`** — permission allowlist derived from your real scripts + deny rules
  for secrets (`.env*`), attacking permission-prompt fatigue.
- **`.claude/memory/`** — git-committed memory bank: `context.md` (brief), `decisions.md`
  (ADR-lite log), `gotchas.md`, `handoff.md` (session continuity).
- **`.claude/elevate.json`** — the harness contract: verified commands, baselines, gates.
- A **scorecard**: every generated artifact verified (commands run, hooks self-tested, JSON
  parsed) before setup reports success. Pre-existing red test suites are recorded, never block.

Always-on runtime (ships with the plugin): SessionStart context injection (protocol + latest
handoff + drift ping), PreCompact handoff snapshots, a PreToolUse safety net (root-deletes,
force-push to main, hard resets), SessionEnd housekeeping.

## Rituals

- `/elevate:handoff` — write done / next / non-obvious context before ending a session.
- `/elevate:resume` — orient from the last handoff at session start.
- `/elevate:remember <fact>` — capture a decision/gotcha into the bank as it happens.
- `/elevate:health` — audit config, baselines, hooks, memory caps anytime.
- `/elevate:work <task>` — guided loop: plan → TDD → fresh review → verify → commit.
- `/elevate:verify` — run the project's checks and record done-gate evidence.
- `/elevate:update` — sync config after dependency/toolchain drift.
- `/elevate:consolidate` — garbage-collect the memory bank.
- `/elevate:retro` — turn this session's corrections into enforced config.
- `/elevate:context-audit` — measure and trim your standing context footprint.
- `/elevate:autopilot [--max-iterations N]` — capped autonomous loop over BACKLOG.md (reverts failed items; `cancel` to stop).

## Install

```
/plugin marketplace add adamciode1/claude-setup-plugin
/plugin install elevate@elevate-marketplace
```

Then in any project: `/elevate:setup` (flags: `--dry-run`, `--yes`).

## Develop

```bash
npm test              # 72 unit tests (node --test, zero deps; Node 20 + 24)
npm run validate      # manifest/frontmatter/hooks lint
claude plugin validate .
claude --plugin-dir . # live session for manual testing (/reload-plugins after edits)
```

E2E: `docs/superpowers/verification/m1-e2e-protocol.md` (latest results: `2026-07-03-m1-e2e-results.md`).

## Roadmap

| Milestone | Contents | Status |
|---|---|---|
| M0 | Plugin skeleton, shared libs, validator, CI (ubuntu+windows × node 20+24) | ✅ shipped |
| M1 | Bootstrap engine (setup phases 0–5), memory system, universal hooks, health | ✅ shipped (v0.1.0) |
| M2 | `/work` loop, `/verify`, done-gate, stack quality-gate library, `/update`, `/consolidate` | ✅ shipped (v0.2.0) |
| M3 | Discovery engine (token-cost-aware MCP/plugin curation), `/retro`, statusline | ✅ shipped (v0.3.0) |
| M4 | `/autopilot` (capped autonomous loop), CI review generation, preference profile | ✅ shipped (v0.4.0) |

## Design docs

- Spec: `docs/superpowers/specs/2026-07-02-elevate-plugin-design.md`
- M0+M1 plan: `docs/superpowers/plans/2026-07-02-elevate-m0-m1.md`
