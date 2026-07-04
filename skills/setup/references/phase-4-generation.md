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
5. **`.gitignore`** — ensure a line `.claude/elevate/` (session state is never committed,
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
