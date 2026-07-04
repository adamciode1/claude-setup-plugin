# Phase 0 — Preflight

Collect, without modifying anything:

1. **Git**: is this a git repo (`git rev-parse --git-dir`)? If yes and the working tree is
   dirty, STOP and ask the user to commit/stash first (setup must be trivially revertible).
   If not a git repo: offer `git init` + an initial commit before generation (recommended;
   proceed without only if the user declines).
2. **Existing config**: note `.claude/` contents, `CLAUDE.md`, `.mcp.json` if present — these
   are MERGE targets, never clobber targets.
3. **Platform**: OS + shell (matters only for reporting; all elevate machinery is Node).
4. **Scale preset** (spec §7): count tracked files (`git ls-files | wc -l` or directory scan):
   - `minimal`: < 30 files or no manifest — Core bundle without rules/ or project agents.
   - `standard`: everything else single-package.
   - `max`: monorepo markers (workspaces, multiple manifests) — note it; M1 still generates
     the standard Core bundle and records `"preset": "max"` for M2+ to act on.
5. Print a 6-line preflight summary (repo? · dirty? · existing config? · preset · manifest
   files found · anything odd).
