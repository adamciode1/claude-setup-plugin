# External catalog — the closed registry for curator recommendations

Rules: the curator recommends ONLY rows from these tables (hallucination guard, spec §14).
Every recommendation carries its standing context cost; the total added cost must fit the
preset budget: `minimal` +0 (recommend nothing) · `standard` ≤1,500 tokens · `max` ≤3,000.
Prefer CLI over MCP wherever a row says so. Max 2 recommendations per category (spec).

## MCP servers (cost = tool definitions loaded per session, deferred-search mitigates)

| Id | Signal | Install | Est. standing cost | CLI alternative? |
|---|---|---|---|---|
| context7 | any framework-heavy stack (react/next/vue/django/rails...) | `claude mcp add context7` or context7 plugin | ~600–1,200 | no — docs lookup |
| playwright | frontend with UI code + tests | playwright plugin (bundles MCP) | ~2,000+ (many tools; rely on deferred loading) | partially (`npx playwright test`) |
| github | .github/ workflows, heavy PR flow | github plugin/MCP | ~1,500+ | YES — prefer `gh` CLI; recommend MCP only if `gh` absent |
| supabase | @supabase deps or supabase/ dir | supabase plugin | ~1,500+ | partially (`supabase` CLI) — prefer CLI |
| postgres | raw SQL/migrations, pg deps, no ORM studio | postgres MCP | ~800 | YES — `psql` if available |
| sentry | @sentry deps | sentry MCP | ~700 | no |

## Plugins (cost = skill descriptions, ~100–300 each)

| Id | Signal | Install | Est. standing cost |
|---|---|---|---|
| frontend-design | react/vue/svelte UI code | `/plugin install frontend-design@claude-plugins-official` | ~200 |
| code-review | repo with PR workflow | `/plugin install code-review@claude-plugins-official` | ~250 |
| commit-commands | any git repo without its own commit tooling | `/plugin install commit-commands@claude-plugins-official` | ~250 |
| LSP plugin for primary language | large codebase (`max` preset) in ts/py/go/rust | official LSP plugin for that language | ~150 + memory (note: language server RAM) |

## Never recommend
Anything not in the tables above; memory/vector MCPs (elevate's bank covers it, spec §8);
more than one MCP server for `standard` preset; anything whose signal is absent from the
Phase-1 analysis evidence.
