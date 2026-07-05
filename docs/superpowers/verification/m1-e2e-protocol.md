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

## M2 flows (gates + loop)

19. In the green elevated fixture, re-run `/elevate:setup --yes` (or `/elevate:update`) so
    the Quality-gates bundle generates: verify `.claude/hooks/done-gate.js` and
    `.claude/hooks/quality-gate.js` exist and `gates.doneGate` is `true`.
20. Mechanical gate check (no session needed), from the fixture root:
    `node <plugin>/scripts/lib/elevate-state.js . start-task "e2e"` then
    `echo {"cwd":"."} | node .claude/hooks/done-gate.js` → block JSON;
    `node <plugin>/scripts/verify.js .` → OK; the same echo again → empty (allow);
    `node <plugin>/scripts/lib/elevate-state.js . end-task`.
21. Live: `/elevate:work add a subtract function with tests` → observe all six stations,
    including the reviewer dispatch and verify evidence; try to end the session mid-task →
    done-gate blocks with the /elevate:verify reason.
22. Edit `src/add.js` in-session → quality-gate formats it (if a formatter was configured).
23. Bloat `decisions.md` past 150 lines → `/elevate:consolidate` → archive created, caps green.
24. Bump a dependency in package.json → new session shows the drift ping → `/elevate:update`
    proposes the change, re-verifies, scorecard green.

## M3 flows (discovery + self-maintenance)

25. Enrich a fixture: add `"react"` and `"@supabase/supabase-js"` to its package.json
    dependencies. Run `/elevate:setup --dry-run` → Extras bundle appears, curator shortlist
    is within the standard budget (≤1,500 tokens), every item exists in catalog.md, evidence
    cited. Nothing outside the catalog may appear in the shortlist.
26. Seed a correction: tell Claude "stop using npx for tests, always npm test" twice, then
    `/elevate:retro` → it proposes a CLAUDE.md line or gotcha capturing exactly that; approve
    one; verify it was written inside a managed region.
27. `/elevate:context-audit` on a fixture with a 120-line CLAUDE.md → overBudget true, ≤3
    trim proposals with estimated savings.
28. Mechanical: after several `node <plugin>/scripts/verify.js .` runs in the fixture,
    `usage.jsonl` contains verify events; `readCounts` one-liner (health step 10) returns
    them; statusline renders task + ctx% from sample stdin (see tests/statusline.test.js
    input shape).

## M4 flows (autonomy + polish)

29. Mechanical autopilot caps (no session): in a fixture with a `BACKLOG.md` of three `- [ ]`
    items, `node <plugin>/scripts/lib/autopilot.js . start 2 120` → `node .../autopilot.js . tick`
    twice → `node .../autopilot.js . check` returns `"go": false` with "max iterations". `cancel`
    then `check` → false "cancel requested".
30. Backlog mutation: `node <plugin>/scripts/lib/backlog.js . next` returns the top item;
    `... done 0` flips it to `- [x]`; `... fail 1 "reason"` flips to `- [!] … — reason`.
31. Live autopilot (interactive, capped): seed a 5-item BACKLOG.md of small, real tasks in the
    fixture; `/elevate:autopilot --max-iterations 5` → each item goes through work→verify→commit
    or revert+note; ends with a scorecard; `git log` shows one commit per green item;
    `/elevate:autopilot cancel` mid-run stops it. (Spec §16 M4 acceptance.)
32. CI + profile: confirm `.github/workflows/claude-review.yml` exists after setup with Autonomy
    approved; `node <plugin>/scripts/lib/profile.js set commits conventional` then `... get`
    shows it; a fresh `/elevate:setup --dry-run` mentions the pre-seeded preference.
