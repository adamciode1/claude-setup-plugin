# elevate

A Claude Code plugin + harness that bootstraps any project: analyzed setup, day-zero
memory, guardrails, and working loops — generated and **verified** by Claude Code itself.

Design spec: `docs/superpowers/specs/2026-07-02-elevate-plugin-design.md`.

## Status

M0/M1 in progress. Current milestone plan: `docs/superpowers/plans/2026-07-02-elevate-m0-m1.md`.

## Develop

```bash
npm test            # unit tests (node --test, zero deps; Node 20 and 24 supported)
npm run validate    # manifest/frontmatter/hooks lint
claude --plugin-dir .   # load the plugin into a live session for manual testing
```

Inside the dev session: `/elevate:health` to smoke-test; `/reload-plugins` after edits.
Optional deeper check: `claude plugin validate .`

## Install (once pushed to GitHub)

```
/plugin marketplace add adamciode1/claude-setup-plugin
/plugin install elevate@elevate-marketplace
```
