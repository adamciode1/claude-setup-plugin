---
name: context-audit
description: Measure this project's standing context footprint (CLAUDE.md, memory, skills, MCP) and recommend specific trims. User-invoked only.
disable-model-invocation: true
---

# elevate context-audit

1. Run `node ${CLAUDE_SKILL_DIR}/../../scripts/context-audit.js <project-root>`; paste the JSON.
2. Interpret against budgets (spec §12 discipline):
   - CLAUDE.md > 100 lines → identify the 5 least-load-bearing lines ("would removing this
     cause mistakes?") and propose moving them to memory-bank files or deletion.
   - Memory caps (handoff 40 / context 60 / decisions 150 / gotchas 80 / log 200) exceeded
     → recommend `/elevate:consolidate`.
   - mcpServers > 2 on a `standard` project → list them and ask which earn their token cost
     (each MCP tool ≈ 600–1,400 standing tokens); propose removals.
   - projectSkills: any skill that duplicates a plugin skill or hasn't been used in memory
     → candidate to delete.
3. Propose at most 3 trims, each with the exact edit and estimated tokens saved. Apply only
   what the user approves.
