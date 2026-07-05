---
name: retro
description: Mine this session for repeated corrections and ignored instructions, then convert them into enforced config — permission rules, CLAUDE.md lines, gotchas, or gate toggles. User-invoked only.
disable-model-invocation: true
---

# elevate retro

Corrections that stay in chat evaporate; config persists. Review THIS session's
conversation (you have it in context — no transcript files needed) and harvest it.

1. **Scan for signals**, oldest→newest:
   - Direct corrections ("no, use X", "don't do Y", "I told you...").
   - The user manually redoing/reverting something you did.
   - Instructions you demonstrably ignored or forgot mid-session.
   - Permission prompts the user approved repeatedly for the same command family.
2. **Classify each signal into exactly one proposal type:**
   - Repeated safe command approvals → `permissions.allow` entry (colon-star + exact pair,
     per the plugin's `templates/settings-rules.md`).
   - A rule you broke → one imperative line in CLAUDE.md's managed block (only if it fits
     the ≤100-line budget; otherwise a gotcha).
   - A discovered constraint → `gotchas.md` entry via the remember format.
   - Gate friction (done-gate blocked legitimately-done work twice+) → propose the specific
     gate toggle with the tradeoff stated.
3. **Propose at most 3 changes** — highest-frequency signals first, exact diff/content for
   each, one-line why. Fewer, sharper proposals beat a laundry list.
4. **Cross-project preference?** If a correction is a durable *personal* preference that will
   recur in OTHER projects (e.g. "always conventional commits", "never add code comments"),
   offer to store it globally:
   `node ${CLAUDE_SKILL_DIR}/../../scripts/lib/profile.js set <key> "<value>"`
   (writes `$CLAUDE_PLUGIN_DATA/profile.json`; future `/elevate:setup` runs pre-seed from it).
   Project-specific rules still go to CLAUDE.md/gotchas, not the profile.
5. Apply ONLY what the user approves; show exactly what was written where. Nothing
   approved → say "no changes" and stop. Never edit outside managed regions/owned keys.
