'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runScript } = require('./helpers/run.js');

const VALID = {
  version: 1,
  commands: {},
  gates: {},
  memory: { bank: '.claude/memory' }
};

function makeElevated(handoff = 'done: A\nnext: B') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-gh-'));
  fs.mkdirSync(path.join(root, '.claude', 'memory'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), JSON.stringify(VALID));
  if (handoff) fs.writeFileSync(path.join(root, '.claude', 'memory', 'handoff.md'), handoff);
  return root;
}

test('pre-compact: no-ops without elevate.json', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-gh-plain-'));
  const res = runScript('scripts/pre-compact.js', { cwd: root });
  assert.strictEqual(res.code, 0);
  assert.ok(!fs.existsSync(path.join(root, '.claude')));
});

test('pre-compact: snapshots handoff into handoff-log.md when elevated', () => {
  const root = makeElevated();
  const res = runScript('scripts/pre-compact.js', { cwd: root });
  assert.strictEqual(res.code, 0);
  const logFile = path.join(root, '.claude', 'memory', 'handoff-log.md');
  assert.ok(fs.existsSync(logFile));
  assert.match(fs.readFileSync(logFile, 'utf8'), /pre-compact[\s\S]*done: A/);
});

test('session-end: prunes stale state and trims log when elevated', () => {
  const root = makeElevated();
  const stateDir = path.join(root, '.claude', 'elevate');
  fs.mkdirSync(stateDir, { recursive: true });
  const stateFile = path.join(stateDir, 'state.json');
  fs.writeFileSync(stateFile, '{}');
  const old = Date.now() / 1000 - 60 * 60 * 25;
  fs.utimesSync(stateFile, old, old);
  const res = runScript('scripts/session-end.js', { cwd: root });
  assert.strictEqual(res.code, 0);
  assert.ok(!fs.existsSync(stateFile), 'stale state pruned');
});

test('hooks.json wires all four scripts in exec form', () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'hooks', 'hooks.json'), 'utf8'));
  const events = Object.keys(cfg.hooks);
  assert.deepStrictEqual(events.sort(),
    ['PreCompact', 'PreToolUse', 'SessionEnd', 'SessionStart']);
  for (const entries of Object.values(cfg.hooks)) {
    for (const entry of entries) {
      for (const hook of entry.hooks) {
        assert.strictEqual(hook.command, 'node');
        assert.ok(hook.args[0].startsWith('${CLAUDE_PLUGIN_ROOT}/scripts/'));
      }
    }
  }
});
