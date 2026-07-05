# Phase 1 — Analysis (parallel read-only subagents)

Dispatch the `elevate-analyst` agent three times IN PARALLEL (one Agent call block), then merge.

**Dispatch 1 — stack.** Prompt: "Focus: stack. Analyze the project at <abs path>. Identify
languages, frameworks, package manager, and extract toolchain commands (test, lint, format,
build, run, typecheck) with file evidence. Follow your report format."

**Dispatch 2 — workflow.** Prompt: "Focus: workflow. Analyze the project at <abs path>. CI
configs and what they run, test layout, scripts, docs conventions, commit/branch conventions
visible in git config or CONTRIBUTING. Follow your report format."

**Dispatch 3 — risk.** Prompt: "Focus: risk. Analyze the project at <abs path>. Find secret
files (.env*, key files), credential patterns, deploy/migration scripts, anything a coding
agent could damage. List paths that should be read-protected or edit-protected. Follow your
report format."

**Merge rules:**
- Build one findings table; keep evidence citations.
- Command conflicts (e.g., CI runs `pnpm test`, package.json says `npm test`): prefer the
  manifest, note the conflict for Phase 5 to verify.
- Risk findings become permission DENY candidates in Phase 2 — they are not optional extras.

## Preference pre-seed (M4)
Before proposing bundles, read the cross-project profile:
`node ${CLAUDE_SKILL_DIR}/../../scripts/lib/profile.js get` (fails silent → `{}` when unset).
Treat its `preferences` as soft defaults the user has expressed elsewhere (e.g. commit style,
comment policy) — fold them into the CLAUDE.md/permission proposals in Phase 2, each still shown
for approval in Phase 3. Never apply a preference silently; always surface "pre-seeded from your
elevate profile" so the user can decline.
