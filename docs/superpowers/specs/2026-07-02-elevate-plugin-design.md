# Elevate — Universal Claude Code Bootstrap Plugin & Harness

**Design document — 2026-07-02**
Status: Draft for review (no implementation until approved)
Working name: `elevate` (trivially renameable; alternatives considered: `launchpad`, `harness`, `ascend`)

---

## 1. Vision

One plugin, installed once at user scope, that turns any directory into a fully-tooled Claude Code project. It uses Claude Code itself — subagents analyzing the repo — to select, generate, install, and **verify** the best-fit skills, hooks, agents, permissions, memory system, and working loops for that specific project. After running it, a project has everything that normally takes hours of manual `.claude/` curation, and the harness keeps maintaining that setup as the project evolves.

**One-line pitch:** `/init` writes a CLAUDE.md; `elevate` builds the whole operating system around it — and proves it works.

## 2. Goals & non-goals

### Goals
1. **Zero re-setup.** Install once, run `/elevate:setup` in any project, get a complete, tailored environment.
2. **Day-zero memory.** Every elevated project gets a layered memory system with session continuity and garbage collection — before the first task is ever run.
3. **Working loops as installed artifacts.** Guided (plan → TDD → review → verify) and autonomous (capped, gated) loops wired to the project's *actual* test/lint/build commands.
4. **Evidence-based, token-budget-aware discovery.** Recommendations scored by real value *and* context cost; few, high-confidence picks — never a kitchen sink.
5. **Verified install.** Setup ends with proof: each hook fired once, each command ran, each generated file parses. No fire-and-forget.
6. **Self-maintaining config.** Post-setup feedback loop: drift detection, correction mining, pruning of unused automations.
7. **Windows-first portability.** All hook scripts cross-platform (Node.js entrypoints, forward-slash paths), self-tested at install; must also work on macOS/Linux.

### Non-goals (v1)
- Multi-agent swarm orchestration (claude-flow style) — deliberately monolithic loops with subagent delegation, per Ralph/GSD evidence.
- Vector/graph memory infrastructure or background daemons — file-based memory only; vectors are a possible later overlay.
- Replacing official plugins that already do one job well (code-review, frontend-design, LSP plugins) — elevate *recommends and installs* them instead of reimplementing.
- Team policy management (managed settings) — this is a personal-productivity harness first; team-shareability is a property of its output, not a product feature.

## 3. Requirements & assumptions

Derived from the commissioning request; assumptions marked (A) were decided without user input and are listed again in §15 Open Questions.

| # | Requirement |
|---|---|
| R1 | Usable across all of the user's projects; installed once (user scope, via personal marketplace repo) |
| R2 | Designed to be "the first thing to run" in a fresh project — discoverable at session start, single entry command |
| R3 | Uses AI subagents to fetch/select best skills, hooks, agents, MCP servers per project |
| R4 | Ships a memory system out of the box |
| R5 | Ships working loop(s) out of the box |
| R6 | Goes beyond the named features: includes every lever that measurably improves Claude Code output quality |
| R7 | No external services or daemons required; Claude Code itself is the engine |
| R8 | Primary dev machine is Windows 11 (PowerShell primary shell) — everything must work there first |

Assumptions: (A1) Solo developer is the default persona; generated project config is still committable for teams. (A2) Generated files that are project-appropriate get committed to the project's git repo; personal-only bits go to `settings.local.json`. (A3) Setup is *suggested* at session start but never auto-runs. (A4) English-language config output.

## 4. Research digest — what exists, and the gap

Three research passes (official docs on plugins; official docs on the full capability surface; ecosystem/web survey) produced these load-bearing findings:

**What the platform allows.** Plugins can ship skills, agents, hooks (all ~15 events), MCP servers, LSP configs, background monitors, `bin/` executables, and limited default settings. Hooks support command/prompt/agent handler types — an LLM can be a gate. `SessionStart` hooks can inject `additionalContext` (this is how superpowers boots). Skills support path-scoped loading, `context: fork`, invocation control, and dynamic `!`cmd`` injection. Plugins get a persistent data dir (`$CLAUDE_PLUGIN_DATA`). Auto-memory (MEMORY.md index + topic files) is native.

**Hard platform constraints that shape the architecture:**
- Plugin-shipped **agents ignore `hooks`, `mcpServers`, `permissionMode`** frontmatter (security) → agents needing those must be *generated into* the project.
- Plugins **cannot ship permissions**, env, or CLAUDE.md content → must be generated per project.
- Plugin-delivered **Stop hooks have had continuation bugs** (anthropics/claude-code#10412) → loop gates are generated into project settings, not shipped in plugin `hooks.json`.
- Skill descriptions share a **~25k-token budget**; CLAUDE.md effectiveness degrades past **~80–150 lines**; MCP tools cost **~550–1,400 tokens each** → everything must be token-frugal by design.
- **Windows hook breakage is the largest issue cluster in the ecosystem** (backslash paths, Git Bash assumptions, `Program Files` spaces) → Node-based hooks, exec form, self-test at install.

**What the ecosystem already has** (and elevate should reuse, not rebuild): superpowers (process skills; mandatory entry hook), official marketplace (~55 plugins: feature-dev, code-review, hookify, ralph-wiggum, remember, claude-md-management, claude-code-setup), claude-code-templates (1000+ component catalog), GSD (fresh-context-per-task architecture), spec-kit (phase-gated markdown pipeline), cc-sessions (hard tool-gating).

**The gap (why elevate should exist):** every existing tool covers one slice. `/init` writes docs; claude-code-setup *recommends* but doesn't install; templates CLI installs but doesn't analyze; claude-md-management maintains one file. **Nothing (1) closes the analyze→select→install→verify loop, (2) provisions memory on day zero with a garbage collector, (3) ships project-tuned, safety-capped working loops, (4) does token-cost-aware curation, or (5) maintains the config after setup.** Those five are elevate's reason to exist.

## 5. Approaches considered

**A. Pure generator.** The plugin is a wizard that writes everything into the project, then gets out of the way.
✅ Zero ongoing context cost; maximal tailoring. ❌ No central updates — every project drifts; fixes to hook scripts must be re-run everywhere; "re-setup from scratch" partially returns as maintenance burden.

**B. Pure runtime.** Everything lives in the plugin; projects get only a marker file.
✅ Central updates; tiny project footprint. ❌ Impossible in practice: permissions, Stop-hook gates, stack-specific commands, and full-featured agents *cannot* be shipped by plugins (§4 constraints); generic runtime hooks would have to re-detect the toolchain on every event (slow, fragile); context tax lands on every project including ones that never opted in.

**C. Hybrid factory + runtime — RECOMMENDED.**
Universal, project-agnostic machinery lives in the plugin (setup/loop/memory skills, analysis agents, universal hooks, templates). Project-specific artifacts are *generated* into the repo (CLAUDE.md, permission allowlist, stack hooks, project agents, memory bank, the `elevate.json` contract). Universal hooks are per-hook gated on `elevate.json` (§10): fully featured when elevated, minimal suggestion/safety behavior otherwise — so central updates flow through the plugin while per-project behavior stays local, explicit, and committable.

This is partly forced by platform constraints and matches how the strongest ecosystem players behave (superpowers = runtime; GSD = files-as-state; claude-code-setup = analysis). Approach C is the design below.

## 6. Architecture overview

### 6.1 The plugin repo (this repository — also its own single-plugin marketplace)

```
claude-setup-plugin/
├── .claude-plugin/
│   ├── plugin.json                 # name: elevate
│   └── marketplace.json            # so it installs via /plugin marketplace add <user>/claude-setup-plugin
├── skills/                         # user-facing commands + internal knowledge (see §12 inventory)
│   ├── setup/                      #   SKILL.md + references/ (stack recipes, templates) + scripts/
│   ├── update/  health/  work/  verify/  handoff/  resume/
│   ├── remember/  consolidate/  retro/  context-audit/  autopilot/
├── agents/
│   ├── analyst.md                  # read-only repo scanner
│   ├── curator.md                  # recommendation engine w/ token scoring
│   ├── reviewer.md                 # fresh-context self-review
│   └── verifier.md                 # evidence checker for gates/loops
├── hooks/
│   └── hooks.json                  # universal hooks — per-hook gating semantics in §10
├── scripts/                        # Node.js hook entrypoints (cross-platform)
│   ├── session-start.js  pre-compact.js  safety-net.js  session-end.js  lib/
├── templates/                      # generation templates: CLAUDE.md, rules, hooks, agents, memory bank
│   └── stacks/                     # per-toolchain recipes (node, python, go, rust, dotnet, generic…)
└── docs/
```

### 6.2 What setup generates inside a target project

```
project/
├── CLAUDE.md                       # lean constitution (≤ ~100 lines) + pointers, provenance-marked
├── .claude/
│   ├── settings.json               # permissions allowlist, stack hooks, done-gate (committable)
│   ├── settings.local.json         # personal overrides (gitignored)
│   ├── elevate.json                # the harness contract (§13): stack, commands, gates, loops, provenance
│   ├── rules/                      # path-scoped rules (only when project is large enough)
│   ├── skills/                     # project-specific generated skills (e.g. run-app, new-component)
│   ├── agents/                     # project-tuned agents (ones needing fields plugins can't ship)
│   ├── hooks/                      # generated Node hook scripts for this project
│   ├── elevate/state.json          # session-scoped loop/gate state — gitignored (§9.1)
│   └── memory/                     # git-committed project memory bank (§8)
│       ├── context.md  decisions.md  gotchas.md  handoff.md
└── BACKLOG.md                      # optional, only if autopilot enabled
```

### 6.3 Runtime data flow (an elevated session)

1. **SessionStart** (plugin hook, Node): reads `elevate.json` → injects ≤ ~400 tokens: harness protocol reminder, latest `handoff.md` digest, drift ping ("package.json changed since last `/elevate:update`"). If `elevate.json` is absent and the directory looks like a real project: inject a one-line suggestion to run `/elevate:setup`. Never auto-runs.
2. **During work**: project hooks enforce gates (format/lint on edit, safety blocks); harness skills (`work`, `verify`, `remember`) are available; agents delegate on demand.
3. **PreCompact** (plugin hook): snapshots working state into `handoff.md` so compaction never loses the thread.
4. **Stop** (generated project hook; on by default for `standard`+ presets, confirmed at Phase 3): done-gate — blocks completion claims until the project's verify commands have evidence of passing (with loop protection, §9.2).
5. **Session end / `/elevate:handoff`**: done / next / non-obvious-context written to the memory bank.

## 7. Pillar 1 — Bootstrap engine (`/elevate:setup`, `update`, `health`)

### `/elevate:setup` — five phases, checkpointed

**Phase 0 — Preflight.** Detect: git repo? existing `.claude/`? existing CLAUDE.md (merge, never clobber)? platform/shell; package managers; monorepo? Output: scale classification — `minimal` (script/tiny), `standard` (an app), `max` (large/monorepo) — presets size all later ceremony (BMAD's scale-adaptive idea without the ceremony).

**Phase 1 — Analysis (parallel read-only subagents).** `analyst` agents fan out: (a) stack & toolchain (languages, frameworks, formatters, linters, test runners, build/run commands — *extracted from lockfiles/scripts/CI, then executed to confirm*); (b) workflow (CI configs, scripts, git conventions, docs); (c) risk surface (secret files, env handling, migrations, deploy scripts, dangerous scripts).

**Phase 2 — Curation.** `curator` agent maps analysis → candidate automations using the plugin's bundled recipe tables (extended from Anthropic's claude-automation-recommender) plus optional live signals (official marketplace listing, adoption metrics). Every candidate gets: value rationale, **estimated context cost**, and a confidence score. Output: shortlist, default 1–2 per category, MCP servers only on strong signal (CLI-first, deferred loading preferred).

**Phase 3 — Confirmation.** Present the plan as a checklist with per-item rationale + cost, in three bundles: *Core* (CLAUDE.md, permissions, safety hooks, memory — recommended always), *Quality gates* (format/lint/test hooks, done-gate), *Extras* (MCP servers, external plugins, CI review). User approves bundles or cherry-picks. `--yes` flag accepts defaults; `--dry-run` writes nothing and emits the plan as a report.

**Phase 4 — Generation.** Write project artifacts from templates: CLAUDE.md (constitution style, ≤ ~100 lines: commands verified in Phase 1, conventions, architecture pointers, memory-bank pointers); `.claude/settings.json` permissions allowlist derived from detected scripts — directly attacking permission fatigue (Anthropic measured that ~93% of permission prompts get approved, i.e., rubber-stamped rather than reviewed); stack hooks (Node scripts); project skills/agents; memory bank scaffold; `elevate.json`. Markdown artifacts carry provenance markers (`<!-- elevate:managed:start/end -->`) so regeneration preserves user edits outside the markers; JSON artifacts (where comments are invalid) use an **owned-keys** strategy instead — `elevate.json` records the exact key paths elevate manages (e.g., the specific `hooks` entries and `permissions.allow` items it added to `settings.json`), and regeneration only ever rewrites those paths, leaving all other keys untouched (`elevate.json` itself is wholly owned). Recommended external plugins are installed via their marketplaces rather than reimplemented.

**Phase 5 — Verification (the differentiator).** Prove it: run each recorded command (test/lint/format/build) and record exit codes; fire each installed hook once with sample stdin and confirm expected output; parse all generated frontmatter/JSON; confirm marketplace installs registered. Emit a scorecard (✅/❌ per item with evidence). Failures in *elevate's own artifacts* are fixed or rolled back before setup reports success. A *pre-existing red project baseline* (tests/lint already failing before elevate touched anything) never blocks setup: the command is still recorded, `elevate.json` marks that baseline red, the done-gate is generated but left disabled with a scorecard warning, and `/elevate:health` re-checks the baseline and offers to enable the gate once green. If not yet a git repo: offer `git init` + initial commit of generated config.

### `/elevate:update` — drift sync
Re-runs Phases 0–2 in diff mode against `elevate.json` provenance: new deps/scripts → propose new gates/skills; removed tools → propose pruning. Accepted changes flow through the same Phase 4–5 generate-and-verify path (including a baseline re-probe for changed commands), and only managed regions are touched. SessionStart drift ping (cheap hash of manifest files) tells the user when running it is worthwhile.

### `/elevate:health` — audit
Checks: CLAUDE.md length/staleness (against the ~100-line target), skill-description budget pressure, hooks still executing (re-fires self-tests), memory-bank staleness (entries referencing files changed since written — git cross-check), unused generated automations (candidates to prune), permission gaps observed this session. Output: graded report + one-command fixes.

## 8. Pillar 2 — Memory system

Layered, file-based, no daemons; native auto-memory is *complemented*, never fought.

| Layer | Location | Sync | Written by | Loaded |
|---|---|---|---|---|
| L0 Native auto-memory | `~/.claude/projects/<p>/memory/` | machine-local | Claude (native) | index at start (native) |
| L1 Project memory bank | `.claude/memory/` | **git-committed** | skills + hooks | selectively (see below) |
| L2 Session continuity | `handoff.md` + PreCompact snapshots | git | `/handoff`, hooks | digest injected at SessionStart |

**L1 bank files** (all with hard size caps enforced by `/consolidate`):
- `context.md` — project brief: what/why/state, ≤60 lines. Referenced from CLAUDE.md; read on demand.
- `decisions.md` — append-only ADR-lite: date, decision, why, alternatives rejected. The answer to "why is it like this?" surviving across sessions and machines. Append-only applies to entries; when the size cap trips, `/consolidate` rolls the oldest entries into `decisions-archive.md` (summarized — never silently deleted).
- `gotchas.md` — non-obvious constraints discovered the hard way ("tests need DB container first").
- `handoff.md` — latest only: **done / next / non-obvious context / open questions**. ≤40 lines. Digest (≤ ~200 tokens) injected every SessionStart; previous handoffs append to `.claude/memory/handoff-log.md` (rotating, ~200-line cap, oldest trimmed by `/consolidate`).

**Rituals (the part that makes memory real):**
- `/elevate:handoff` — write handoff before ending; also invoked by Claude when it senses session end. PreCompact hook auto-snapshots so compaction can't destroy the thread.
- `/elevate:remember <fact>` — one-liner capture routed to the right file (decision vs gotcha vs context).
- `/elevate:consolidate` — the garbage collector (runs in a forked context): merge duplicates, resolve contradictions, prune entries whose referenced files changed since capture (git-diff staleness check), enforce size caps, refresh `context.md`. `/health` nags when bloat thresholds trip. This is the countermeasure to the documented #1 memory failure mode (bloat/staleness rot).

**Division of labor:** CLAUDE.md = stable instructions (how to work here). Bank = accumulated knowledge (what we know/decided). Auto-memory = Claude's private scratch learnings. Skills = procedures. The setup phase seeds all four with the correct genre so they don't converge into one bloated file.

## 9. Pillar 3 — Working loops

### 9.1 `/elevate:work <task>` — the default guided loop
Scale-adaptive pipeline; small tasks (one-sentence diff) skip ceremony automatically:
1. **Orient** — load context.md/handoff, restate the task, surface relevant gotchas/decisions.
2. **Plan** — for non-trivial tasks: explore (read-only subagents), write a short plan, get approval (plan-mode or inline).
3. **Implement** — TDD by default when a test runner exists (red → green → refactor, using `elevate.json` commands).
4. **Self-review** — dispatch `reviewer` agent (fresh context = unbiased; writer/reviewer pattern) on the diff; apply high-confidence findings only.
5. **Verify** — `/elevate:verify`: run test + lint + build; *evidence required* (command, exit code, output digest) before any "done" claim.
6. **Capture & commit** — decisions/gotchas to the bank; commit checkpoint with a descriptive message.

State for long tasks persists in `.claude/elevate/state.json` (files as state — survives compaction; GSD/Ralph pattern). It is session-scoped and **gitignored** (setup adds the entry): it holds the in-progress-task flag, done-gate block counters, and pointers to the latest verify evidence — written by `work`/`autopilot`/`verify`, read by the done-gate and statusline. Single-writer assumption: one interactive session per checkout; parallel sessions should use git worktrees, each carrying its own state.

### 9.2 Done-gate (Stop hook, generated per project; on by default in the Quality-gates bundle for `standard`+ presets, off for `minimal` — confirmed at setup Phase 3)
When enabled, the baseline is green (§7 Phase 5), and a "task in progress" flag is set, the Stop hook checks: verify evidence recorded this session? uncommitted tree? plan items unfinished? If unmet → `{"decision":"block","reason":"…run /elevate:verify…"}`. **Loop protections (all mandatory):** respect `stop_hook_active`; max 3 consecutive blocks per session (counter in state.json); global disable flag in `elevate.json`; malformed-output = fail-open. Generated into project settings (not plugin hooks.json) to dodge the plugin-Stop-hook continuation bug and to embed project commands.

### 9.3 `/elevate:autopilot` — autonomous loop (opt-in, M4)
Ralph-style, but in-session and guarded: drives `BACKLOG.md` top-to-bottom; **one item per iteration** in a fresh subagent context; deterministic merge gate (tests must pass → commit; else revert and record failure note); caps: `--max-iterations` (primary safety), max wall-clock, optional cost ceiling; `/elevate:autopilot cancel` kill switch; explicit anti-reward-hacking instructions (no placeholders, search-before-assuming-missing). Failure notes feed back into the backlog rather than retrying blindly.

## 10. Pillar 4 — Guardrails & quality gates (hooks)

**Shipped in plugin (universal, Node.js). Gating is per-hook:** SessionStart always runs but *branches* on `elevate.json` presence (full injection when elevated; a one-line setup suggestion otherwise); the PreToolUse safety net is always-on by design (catastrophe prevention shouldn't require opt-in; the `gates.safetyNet` toggle in `elevate.json` governs only the *generated project* guards — the plugin's own net is silenced only by disabling the plugin); PreCompact and SessionEnd are fully gated — they no-op without `elevate.json`. The non-elevated footprint budget in §12 accounts for exactly this behavior.
| Event | Behavior |
|---|---|
| SessionStart | Context injection / setup suggestion (§6.3); `watchPaths` on elevate.json |
| PreCompact | Handoff snapshot |
| PreToolUse [Bash] | Catastrophic-command net: `rm -rf` on root-ish paths, force-push to default branch, `git reset --hard` w/o confirmation context — deny with reason (always-on, tiny) |
| SessionEnd | Handoff reminder if meaningful work uncommitted/uncaptured |

**Generated into project settings (stack-aware):** PostToolUse format+lint on Edit/Write (project's own formatter/linter, warn-don't-fail); optional targeted-test-on-edit (standard/max presets); PreToolUse guards for `.env`/secrets (block read+edit), lockfiles, migrations; the done-gate (§9.2); optional PermissionRequest auto-allow for the curated safe list.

**Engineering standards for every hook** (this is where the ecosystem bleeds, per the Windows issue cluster): Node entrypoint, exec form with `args`, forward-slash `${CLAUDE_PLUGIN_ROOT}`/`${CLAUDE_PROJECT_DIR}` paths, explicit timeouts, fail-open on errors (except security denials which fail-closed), JSON-schema-validated output, and a self-test mode (`node hook.js --self-test`) exercised by setup Phase 5 and `/health`.

## 11. Pillars 5–8 — Discovery, context, self-maintenance, session UX

**P5 Discovery & recommendation (the `curator`).** Signal→automation recipe tables bundled as skill references (curated from claude-automation-recommender + ecosystem research; updatable via plugin updates); optional live enrichment (marketplace search, adoption metrics); **hard token-cost accounting** — each candidate carries an estimated always-on cost, and the curator must keep total added overhead within a per-preset budget (below). Prefers: CLI over MCP, deferred tool loading, path-scoped skills, existing official plugins over generated clones.

**P6 Context optimization.** Generated CLAUDE.md stays ≤ ~100 lines with on-demand pointers instead of `@`-imports of large files; rules split into `.claude/rules/` with `paths:` scoping (standard/max only); `/elevate:context-audit` reads `/context`-style breakdown and recommends trims; compaction protocol = PreCompact snapshot + guidance to `/compact` with instructions; heavy work delegated to subagents to keep the main window clean (documented in the injected protocol).

**P7 Self-maintenance.** `/elevate:retro` mines the session transcript hookify-style: repeated corrections → proposed hooks/rules; ignored instructions → CLAUDE.md rewording; unused automations → prune list. Usage telemetry (local JSONL in `$CLAUDE_PLUGIN_DATA`, no network) records which generated automations actually fire, feeding `/health` pruning. Cross-project preference profile (e.g., "user always wants conventional commits") accumulates in `$CLAUDE_PLUGIN_DATA/profile.json` and pre-seeds future setups.

**P8 Session UX.** Statusline generator (opt-in): model · context% · cost · branch · current task from state.json. Permission ergonomics: the curated allowlist plus an optional transcript scan on `/health` that proposes additional allowlist entries from this project's actual prompt history. Optional CI: generate a GitHub Actions Claude review workflow (M4, opt-in).

## 12. Component inventory & invocation control

**Skills (12 — descriptions budgeted ≤ ~90 tokens each):**

| Skill | Invocation | Notes |
|---|---|---|
| `setup` | user-only (`disable-model-invocation`) | big side effects; `--dry-run`, `--yes` |
| `update` | user-only | drift sync |
| `health` | both | Claude may suggest when drift ping fires |
| `work` | both | default loop |
| `verify` | both | evidence runner; used inside loops |
| `handoff` | both | Claude invokes at natural session end |
| `resume` | user-only | orient from handoff |
| `remember` | both | quick capture |
| `consolidate` | user-only | memory GC; `context: fork` |
| `retro` | user-only | corrections mining |
| `context-audit` | user-only | trims |
| `autopilot` | user-only | M4; caps required |

Knowledge content (stack recipes, templates, protocol text) lives in `setup/references/` — zero standing description cost.

**Agents (4):** `analyst` (read-only, haiku/sonnet, fast scans), `curator` (sonnet, recommendation + costing), `reviewer` (sonnet/opus, fresh-context diff review), `verifier` (haiku — checks that verification evidence *exists and is current*; pass/fail itself is always decided by command exit codes per §14, never by LLM judgment). Project-generated agents (e.g., a stack-tuned reviewer with `permissionMode` or project MCP access) are written to `.claude/agents/` because plugins can't ship those fields.

**Context budget targets:** the budget closes because the 7 user-only skills use `disable-model-invocation`, whose descriptions are *hidden from the model* — only the 5 dual-invocable skills (~450 tokens of descriptions) plus the near-zero-cost universal hooks (§10) are active by default. Non-elevated project: < ~500 tokens standing. Elevated project: < ~3k tokens total standing overhead (descriptions + SessionStart injection + agent listings). `/health` reports actuals against these numbers.

## 13. The `elevate.json` contract (generated, committed)

```jsonc
{
  "version": 1,
  "preset": "standard",                  // minimal | standard | max
  "stack": { "languages": ["ts"], "frameworks": ["nextjs"], "packageManager": "pnpm" },
  "commands": {                           // verified in setup Phase 5 — loops/gates only ever use these
    "test": "pnpm test", "lint": "pnpm lint", "format": "pnpm format",
    "build": "pnpm build", "run": "pnpm dev", "typecheck": "pnpm typecheck"
  },
  "baselines": { "test": "passing", "lint": "passing" },  // observed at setup, re-probed by /update (changed commands) and /health — red keeps the done-gate disabled (§7 Phase 5)
  "gates": { "formatOnEdit": true, "testOnEdit": false, "doneGate": true, "safetyNet": true },
  "loops": { "autopilot": { "enabled": false, "maxIterations": 10, "maxMinutes": 120 } },
  "memory": { "bank": ".claude/memory", "injectHandoff": true, "capsLines": { "handoff": 40, "context": 60 } },
  "provenance": {
    "elevateVersion": "0.1.0", "setupAt": "2026-07-02", "manifestHash": "…",
    "ownedPaths": { ".claude/settings.json": ["permissions.allow[elevate-added]", "hooks.PostToolUse[elevate-added]"] }  // exact JSON key paths elevate manages (§7 Phase 4)
  }
}
```
Single source of truth read by every plugin hook and skill; hand-editable; schema-validated by `/health`.

## 14. Safety, error handling, verification

- **Generation safety:** confirmation checkpoints by default; `--dry-run`; provenance markers; never overwrite un-marked user content; git-committed output = everything reversible; setup offers an initial commit *before* modifying an existing `.claude/`.
- **Hook safety:** fail-open on runtime errors (log to `$CLAUDE_PLUGIN_DATA/logs`), fail-closed only for the security net; timeouts on everything; self-tests.
- **Loop safety:** dual kill-switches (iteration caps + cancel command), `stop_hook_active` respected, consecutive-block ceiling, deterministic gates (test exit codes decide, never model judgment).
- **Recommendation safety:** curator may only propose MCP servers/plugins from its verified registry list (hallucination guard); everything installed must pass Phase 5 verification.
- **Testing the plugin itself:** unit tests for Node hook scripts (sample-stdin fixtures per event); a fixture-project matrix (node/python/go/empty/monorepo) exercised in CI via `claude -p` headless runs asserting generated artifacts; `claude plugin validate` in CI; dogfooding on this very repo from M1.

## 15. Open questions (defaults chosen; flag to change)

1. **Name** — proceeding as `elevate`. Rename is a find/replace before M0 finishes.
2. **Team vs solo default (A1/A2)** — generated `.claude/` + memory bank are committed by default. Prefer local-only?
3. **Memory bank location** — `.claude/memory/` (near config) vs `docs/memory/` (more visible). Default: `.claude/memory/`.
4. **Session-start behavior (A3)** — suggest-only. Want anything stronger (e.g., block until setup) or quieter?
5. **Done-gate default** — enabled for `standard`+ presets, off for `minimal`. Comfortable?
6. **CI/GitHub Actions review generation** — scheduled M4. Pull earlier?

## 16. Build roadmap

| Milestone | Contents | Exit criterion |
|---|---|---|
| **M0 Skeleton** | plugin.json, marketplace.json, repo layout, Node script harness + shared lib, CI (`claude plugin validate` + hook unit tests), dev loop via `--plugin-dir` | plugin installs from GitHub; `/elevate:health` stub answers |
| **M1 MVP bootstrap + memory** | `setup` Phases 0–5 for core bundle (CLAUDE.md, permissions, safety hooks, memory bank, elevate.json), `analyst` agent, SessionStart/PreCompact/SessionEnd hooks, `handoff`/`resume`/`remember`, basic `health` | fresh project → elevated + verified scorecard; handoff survives a session boundary; dogfooded on 2 real projects |
| **M2 Loops + gates** | `work`, `verify`, `reviewer` + `verifier` agents, done-gate, stack quality-gate library (node/python/go/rust/dotnet/generic), `update` drift sync, `consolidate` GC | `/elevate:work` completes a real feature TDD-style with evidence; gates fire on all fixture stacks incl. Windows |
| **M3 Discovery + self-maintenance** | full `curator` (token costing, marketplace/live signals), MCP/plugin recommendations, `retro` mining, `context-audit`, telemetry + pruning, statusline | setup on a Supabase/Next.js fixture recommends sensible externals within budget; retro converts a seeded correction into a hook |
| **M4 Autonomy + polish** | `autopilot` with caps, optional CI review generation, preference profile, docs site/readme, marketplace publish + version discipline | overnight autopilot clears a 5-item backlog on a fixture repo without human input, all gates green |

Each milestone: build → dogfood on a real project → `/retro` the experience → adjust. The plugin is built *with* the process it sells.

## 17. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Context bloat from the harness itself | Hard budgets (§12), knowledge in references/, path-scoped rules, `/health` regression numbers |
| Windows hook breakage (ecosystem's top failure) | Node-only scripts, exec form, self-tests, fixture CI on Windows runner |
| Stop-hook runaway loops | §9.2 protections; done-gate off by default for `minimal`; documented disable |
| Generated config is wrong | Phase 5 verification is non-optional; commands executed before being written down |
| Over-generation / YAGNI creep | Scale presets; 1–2 recs per category; confirmation checklist; `/health` pruning |
| Claude Code platform churn | Pin minimum CC version in plugin.json; `/health` runs a compat probe; hooks degrade gracefully on unknown events |
| Curator hallucinates externals | Closed registry list, verified at install |
| User trust on first run | `--dry-run` default offer, full plan preview, provenance + git reversibility |

## 18. Sources

Research reports (this session): plugin mechanics, capability surface, ecosystem survey — grounded in code.claude.com/docs (plugins, plugins-reference, hooks, sub-agents, skills, memory, settings, permissions, headless, best-practices), anthropics/claude-plugins-official, obra/superpowers, ghuntley.com/ralph, GSD, spec-kit, cc-sessions, hookify/ralph-wiggum/remember plugin READMEs, and the GitHub issue clusters cited inline (#10412, #21878, #18527, #18610, #37634, #4507, #16602, #55754).
