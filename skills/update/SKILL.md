---
name: update
description: Sync elevate config with project drift — re-analyze changed manifests, re-verify commands, refresh managed regions and copied hooks. User-invoked only.
disable-model-invocation: true
---

# elevate update

Not elevated → suggest `/elevate:setup`, stop. This skill only touches elevate-managed
regions (markers / `provenance.ownedPaths`) — user content is byte-preserved.

1. **Detect drift.** Recompute the manifest hash:
   `node -e "console.log(require('${CLAUDE_SKILL_DIR}/../../scripts/lib/elevate-config.js').hashManifests(process.cwd()))"`
   (run from the project root). Compare with `provenance.manifestHash` in `.claude/elevate.json`.
   Also check copied hook versions: `grep template-version .claude/hooks/*.js` vs the same
   line in `${CLAUDE_SKILL_DIR}/../../templates/hooks/*.js`.
2. **No drift, hooks current** → report "up to date", stop.
3. **Manifest drift** → dispatch `elevate-analyst` once (focus: stack) on the project;
   diff its extracted commands against `elevate.json → commands`. Propose: added commands,
   removed commands, changed commands. Wait for user approval of the change list.
4. **Apply** approved changes through the setup Phase 4–5 path
   (`${CLAUDE_SKILL_DIR}/../setup/references/phase-4-generation.md` and
   `phase-5-verification.md`): regenerate managed regions, re-verify EVERY changed command
   (baseline re-probe), update `baselines` and `provenance.manifestHash`.
5. **Hook refresh**: if template versions differ, re-copy `templates/hooks/*.js` over
   `.claude/hooks/*.js` (they are wholly elevate-owned) and re-run their `--self-test`.
6. Report a mini-scorecard: what changed, verification evidence, anything skipped.
