# Phase 3 — Confirmation

- `--dry-run`: print the Phase 2 output plus full previews of every file to be written, then
  STOP. Nothing is written on a dry run — say so explicitly.
- `--yes`: accept the Core bundle exactly as curated; proceed.
- Otherwise: present ONE checklist message — Core bundle items with rationale — and ask for:
  approve all / cherry-pick (list numbers) / abort. Also confirm two defaults inline:
  memory bank location (`.claude/memory`) and committing generated config to git (yes).

Record the user's choices; Phase 4 generates ONLY approved items.
