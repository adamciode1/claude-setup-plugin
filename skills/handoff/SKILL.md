---
name: handoff
description: Write the session handoff (done / next / non-obvious context / open questions) to the project memory bank. Use proactively when the user wraps up a session or a significant piece of work completes.
---

# elevate handoff

Format contract: `${CLAUDE_SKILL_DIR}/../../templates/memory-format.md` — read it if you have not this session.

1. Locate the bank: read `.claude/elevate.json` (walk up from cwd) → `memory.bank`, default `.claude/memory`. If there is no `elevate.json`, say the project isn't elevated (suggest `/elevate:setup`) and stop.
2. Rotate: if `handoff.md` has real content (not the seed), append it to `handoff-log.md` under `## snapshot <ISO datetime> (handoff)`, then trim the log to its last 200 lines.
3. Overwrite `handoff.md` (≤40 lines) using the contract's handoff format. Content rules:
   - "Done" items carry verify evidence (`npm test → pass (42 tests)`) or the tag `UNVERIFIED`.
   - "Next" is ordered — single most useful action first.
   - "Non-obvious context" is only what the next session cannot infer from the repo.
4. If this session made decisions or hit gotchas that are not yet in the bank, capture them now in `decisions.md` / `gotchas.md` per the contract (tell the user what you added).
5. Confirm: print the handoff file path and the "Next" section verbatim.
