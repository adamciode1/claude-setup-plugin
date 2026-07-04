---
name: setup
description: Analyze this project and generate verified Claude Code config — CLAUDE.md, permissions, memory bank, elevate.json. User-invoked only.
disable-model-invocation: true
argument-hint: "[--dry-run | --yes]"
---

# /elevate:setup — bootstrap this project

You are running elevate's bootstrap. Follow the five phases IN ORDER; each phase has a
reference file in `${CLAUDE_SKILL_DIR}/references/` — read each phase's file when you reach it,
not before. Never skip Phase 5 (verification): unverified setup is worse than no setup.

**Flags** (from `$ARGUMENTS`):
- `--dry-run`: run phases 0–3, print the full plan and generated-file previews, write NOTHING.
- `--yes`: skip the Phase 3 confirmation, accept Core bundle defaults; also auto-confirms
  the "already elevated" re-run gate below (needed for headless idempotency re-runs).
- (no flag): confirm at Phase 3 checkpoints.

**Already elevated?** If `.claude/elevate.json` exists: say so, and ask whether to re-run
generation (managed regions only — user content outside markers/owned keys is preserved).
Abort unless confirmed.

**Phases:**
0. Preflight — `references/phase-0-preflight.md`. Classify scale preset; ensure git safety
   commit. Output: preflight summary.
1. Analysis — `references/phase-1-analysis.md`. Dispatch `elevate-analyst` THREE times in
   parallel (stack / workflow / risk). Output: merged findings with evidence.
2. Curation — `references/phase-2-curation.md`. Map findings → the M1 Core bundle items with
   rationale + context-cost note per item.
3. Confirmation — `references/phase-3-confirmation.md`. Present the checklist; honor flags.
4. Generation — `references/phase-4-generation.md`. Write files from
   `${CLAUDE_SKILL_DIR}/../../templates/` with provenance markers / owned keys.
5. Verification — `references/phase-5-verification.md`. Run every recorded command, self-test
   the plugin hooks, validate JSON, record baselines, emit the scorecard, offer a commit.

Hard rules:
- Never overwrite user content outside elevate-managed regions (markers / owned keys).
- Every command written into `elevate.json` MUST have been executed in Phase 5 (or be marked
  `"unverified"` in the scorecard AND removed from `commands`).
- Total generated CLAUDE.md ≤ 100 lines (spec §7).
