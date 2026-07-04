# Permission generation rules (Phase 4)

Target file: `.claude/settings.json` in the project. elevate owns ONLY the key paths listed in
`elevate.json → provenance.ownedPaths` — merge, never replace, everything else.

Syntax reference (Claude Code permission rules):
- `Bash(npm test:*)` — prefix match (colon-star form — the universally documented syntax).
- `Read(.env)` / `Read(**/.env)` — path rules use gitignore-style globs.
- Deny beats allow across all layers.

Rules:
1. For each VERIFIED command `X Y` add BOTH `Bash(X Y)` (exact) and `Bash(X Y:*)` (prefix) to
   `permissions.allow` (dedupe; keep the list sorted). The pair is robust regardless of how
   the runtime treats a bare command against the prefix form.
2. For each risk-flagged secret path P add `Read(P)` and `Edit(P)` to `permissions.deny`.
   Always include `Read(**/.env*)` and `Edit(**/.env*)` unless the user opted out in Phase 3.
3. Lockfiles present → add `Edit(<lockfile>)` to `permissions.ask`.
4. Preserve every pre-existing entry; if an existing entry conflicts with a deny we generate,
   keep BOTH and flag the conflict in the scorecard (deny wins at runtime anyway).
5. Valid strict JSON, 2-space indent, trailing-comma-free. Parse it back before moving on.
