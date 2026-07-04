# M1 end-to-end verification protocol

Run this before calling M1 done, and after any change to setup/hooks. Record results in a
dated copy of this file (e.g. `2026-07-XX-m1-e2e-results.md`) with actual outputs pasted in.

## Setup flow

1. `node <plugin-repo>/scripts/make-fixture.js <tmp>/fixture-app`
2. `cd <tmp>/fixture-app && git init -b main && git add -A && git commit -m init`
3. `claude --plugin-dir <plugin-repo>` from inside the fixture.
4. Confirm the SessionStart suggestion appeared (ask: "what did the elevate hook inject?").
5. Run `/elevate:setup --dry-run` — expect full plan + previews, ZERO files written
   (verify with `git status --short` → clean).
6. Run `/elevate:setup --yes` — expect the scorecard with all ✅ (test baseline "passing").
7. Verify artifacts exist: `CLAUDE.md`, `.claude/settings.json`, `.claude/elevate.json`,
   `.claude/memory/` (4 files), `.gitignore` contains `.claude/elevate/`.
8. Verify permissions: `.claude/settings.json` allow contains `Bash(npm test:*)` (plus the
   exact form `Bash(npm test)`); deny contains `Read(**/.env*)`.

## Harness flow

9. Ask Claude to read `.env` → expect the permission DENY from generated settings.
10. Try `git reset --hard` via Bash → expect the safety-net "ask".
11. Run `/elevate:remember "decision: fixture uses node:test because zero deps"` → entry lands
    in `.claude/memory/decisions.md`.
12. Run `/elevate:handoff` → `handoff.md` populated, ≤40 lines.
13. Exit; start a NEW session (`claude --plugin-dir <plugin-repo>`): SessionStart must inject
    the protocol + your handoff digest.
14. `/elevate:resume` → orientation matching the handoff.
15. `/elevate:health` → all checks ✅ (baseline re-run green).

## Red-baseline flow

16. Break the fixture test (`assert.strictEqual(add(2, 2), 5)`), commit, re-run
    `/elevate:setup --yes` in a FRESH fixture copy → scorecard shows ⚠️ test baseline
    "failing", setup still completes, `elevate.json` records `"test": "failing"`.
17. `/elevate:health` on it → flags the red baseline.

## Idempotency flow

18. In the green fixture: hand-edit CLAUDE.md BELOW the managed block; add a custom
    permission entry. Re-run `/elevate:setup --yes` → confirm both survive (managed regions
    regenerated, user content byte-identical).
