# Phase 4 — Generation

Write ONLY items approved in Phase 3, in this order (later files reference earlier ones):

1. **Memory bank** — copy the four seeds from `templates/memory/` into `<bank>/` (default
   `.claude/memory/`). Fill `context.md` placeholders from analysis findings. Do not overwrite
   an existing bank file that has real content — skip it and note "kept existing".
2. **`.claude/settings.json`** — apply `templates/settings-rules.md`. Merge into any existing
   file; touch only owned key paths.
3. **`CLAUDE.md`** — from `templates/claude-md.template.md`. New file, or managed block
   inserted at top of the existing one. ≤100 lines total managed block.
4. **`.claude/elevate.json`** — from `templates/elevate.template.json` per its generation
   notes. `baselines` values are written as `"pending"` here; Phase 5 replaces them with
   `"passing"`/`"failing"`.
5. **Generated hooks (Quality-gates bundle only)** — copy approved templates from
   `${CLAUDE_SKILL_DIR}/../../templates/hooks/` into `<project>/.claude/hooks/` (byte-exact;
   they are wholly elevate-owned, overwrite freely). Then wire `.claude/settings.json`
   (merge, never clobber — these entries join `provenance.ownedPaths` under
   `".claude/settings.json": [..., "hooks.Stop[elevate]", "hooks.PostToolUse[elevate]"]`):

   "hooks": {
     "Stop": [ { "hooks": [ { "type": "command", "command": "node",
       "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/done-gate.js"], "timeout": 15 } ] } ],
     "PostToolUse": [ { "matcher": "Edit|Write", "hooks": [ { "type": "command", "command": "node",
       "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/quality-gate.js"], "timeout": 30 } ] } ]
   }

   Only wire entries whose gate was approved (done-gate entry only if doneGate item approved;
   PostToolUse entry only if format-on-edit approved). Set `gates.formatOnEdit`,
   `gates.formatExtensions`, `commands.formatFile`, `commands.lint` from `stack-recipes.md`.
   `gates.doneGate` is written `false` here — Phase 5 flips it to `true` only after the test
   baseline verifies green (never enable a gate against an unproven baseline).
6. **`.gitignore`** — ensure a line `.claude/elevate/` (session state is never committed,
   spec §9.1) and `.claude/settings.local.json`.

Template generation notes (elevate.template.json): include in `commands`/`baselines` ONLY
commands that exist and will be verified in Phase 5 (add lint/format/build/typecheck keys as
found); drop `stack` keys you could not determine rather than writing empty strings; compute
`manifestHash` with:
`node -e "console.log(require('<plugin>/scripts/lib/elevate-config.js').hashManifests(process.cwd()))"`
(resolve `<plugin>` as `${CLAUDE_SKILL_DIR}/../..`).

CLAUDE.md generation notes: total file ≤100 lines; bullets are 1 line each, only facts Claude
could NOT infer in seconds from the repo (spec §4: effectiveness degrades past ~80–150 lines);
if a CLAUDE.md already exists, insert the managed block at the TOP and leave all existing
content below it untouched.

Provenance discipline (spec §7):
- Markdown: everything elevate writes sits between `<!-- elevate:managed:start -->` and
  `<!-- elevate:managed:end -->`.
- JSON: only the key paths recorded in `provenance.ownedPaths`.
- Re-runs: regenerate managed regions/keys, byte-preserve everything else.

**Extras installation (approved Extras items only):**
- Plugin rows: run the catalog's install command (`/plugin install <id>@<marketplace>`).
- MCP rows: prefer the plugin form when the catalog names one; a raw server goes into the
  project's `.mcp.json` (create or merge — strict JSON, preserve existing servers).
- CLI rows: nothing to install; record the advice line in the scorecard.
- Record every installed external under `elevate.json → externals`
  (`{"externals": {"mcp": ["<id>"], "plugins": ["<id>"], "cli": ["<id>"]}}` — additive key,
  schema v1 tolerates it) so /elevate:health and /elevate:update can audit them later.

**Autonomy installation (approved Autonomy items only):**
- Autopilot: ensure `elevate.json → loops.autopilot` = `{ "enabled": true, "maxIterations": 10,
  "maxMinutes": 120 }` (caps are mandatory — never write "enabled" without both caps). Copy
  `${CLAUDE_SKILL_DIR}/../../templates/BACKLOG.md` → `<project>/BACKLOG.md` only if absent
  (never clobber an existing backlog). `BACKLOG.md` is committed; the run-state in
  `.claude/elevate/state.json` is not.
- CI review: copy `${CLAUDE_SKILL_DIR}/../../templates/ci/claude-review.yml` →
  `<project>/.github/workflows/claude-review.yml` (create dirs; never overwrite an existing
  workflow — if one exists, print the template and let the user merge). Tell the user to add an
  `ANTHROPIC_API_KEY` repo secret. Record both under `elevate.json → externals`/provenance.
