'use strict';
// Always-on PreToolUse[Bash] net (spec §10): denies catastrophic commands, asks on risky ones.
// Fail-open on anything unexpected; only rule hits produce output.
const { readStdinJson, writeOutput, log } = require('./lib/io');

const ROOTISH = /^["']?(\/|~[\/\\]?|[A-Za-z]:[\/\\]?)["']?$/;

function rmTargetsRoot(cmd) {
  // Every rm segment in a chain is inspected — a benign delete must not mask a catastrophic one.
  for (const m of cmd.matchAll(/(?:^|[;&|])\s*(?:sudo\s+)?rm\s+([^;&|]+)/g)) {
    const args = m[1].trim().split(/\s+/);
    const flagStr = args.filter((a) => a.startsWith('-')).join(' ');
    const recursive = /(?:^|\s)-[a-zA-Z]*r|--recursive/.test(flagStr);
    const force = /(?:^|\s)-[a-zA-Z]*f|--force/.test(flagStr);
    if (recursive && force
      && args.filter((a) => !a.startsWith('-')).some((t) => ROOTISH.test(t) || t === '/*')) {
      return true;
    }
  }
  return false;
}

function winDeleteTargetsRoot(cmd) {
  for (const m of cmd.matchAll(/\b(?:rd|rmdir)\s+([^;&|]+)/gi)) {
    if (!/\/s\b/i.test(m[1])) continue;
    const targets = m[1].trim().split(/\s+/).filter((t) => !/^\/[sq]$/i.test(t));
    if (targets.some((t) => ROOTISH.test(t))) return true;
  }
  for (const m of cmd.matchAll(/\bRemove-Item\s+([^;&|]+)/gi)) {
    if (!/-Recurse\b/i.test(m[1]) || !/-Force\b/i.test(m[1])) continue;
    const targets = m[1].trim().split(/\s+/).filter((t) => !t.startsWith('-'));
    if (targets.some((t) => ROOTISH.test(t))) return true;
  }
  return false;
}

const RULES = [
  {
    id: 'recursive-delete-root',
    test: (cmd) => rmTargetsRoot(cmd) || winDeleteTargetsRoot(cmd),
    decision: 'deny',
    reason: 'Recursive force-delete targets a filesystem, home, or drive root.'
  },
  {
    id: 'force-push-protected',
    // Conservative: \b also matches hyphenated branches (main-backup) — acceptable for a safety net.
    test: (cmd) => /\bgit\s+push\b/.test(cmd)
      && /(?:\s--force\b(?!-with-lease)|\s-f\b)/.test(cmd)
      && /\b(main|master)\b/.test(cmd),
    decision: 'deny',
    reason: 'Force-push touching main/master is blocked (use --force-with-lease on a feature branch).'
  },
  {
    id: 'hard-reset',
    test: (cmd) => /\bgit\s+reset\s+--hard\b/.test(cmd),
    decision: 'ask',
    reason: 'git reset --hard discards uncommitted work — confirm this is intended.'
  }
];

function evaluate(cmd) {
  for (const rule of RULES) {
    let hit = false;
    try { hit = rule.test(cmd); } catch (e) { log(`safety-net rule ${rule.id}: ${e}`); }
    if (hit) return rule;
  }
  return null;
}

function main() {
  const input = readStdinJson();
  const cmd = input && input.tool_input && typeof input.tool_input.command === 'string'
    ? input.tool_input.command
    : null;
  if (!cmd) return; // fail-open
  const rule = evaluate(cmd);
  if (rule) {
    writeOutput({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: rule.decision,
        permissionDecisionReason: `[elevate:${rule.id}] ${rule.reason}`
      }
    });
  }
}

function selfTest() {
  const cases = [
    ['rm -rf /', 'deny'],
    ['sudo rm -rf ~', 'deny'],
    ['rd /s /q C:\\', 'deny'],
    ['rm -rf ./build', null],
    ['rm -rf ./build && rm -rf /', 'deny'],
    ['  rm -rf /', 'deny'],
    ['rd /s /q build & rd /s /q C:\\', 'deny'],
    ['rm -rf ./build && npm test', null],
    ['git push --force origin main', 'deny'],
    ['git push --force-with-lease origin main', null],
    ['git reset --hard HEAD~1', 'ask'],
    ['npm test', null]
  ];
  let failed = 0;
  for (const [cmd, expected] of cases) {
    const rule = evaluate(cmd);
    const got = rule ? rule.decision : null;
    if (got !== expected) {
      failed += 1;
      console.log(`FAIL ${cmd} -> ${got} (want ${expected})`);
    }
  }
  console.log(failed ? `safety-net self-test: FAIL (${failed})` : 'safety-net self-test: OK');
  process.exit(failed ? 1 : 0);
}

if (process.argv.includes('--self-test')) {
  selfTest();
} else if (require.main === module) {
  try { main(); } catch (e) { log(`safety-net fatal: ${e}`); }
  process.exit(0);
} else {
  module.exports = { evaluate, RULES };
}
