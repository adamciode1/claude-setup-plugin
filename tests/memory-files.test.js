'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const mem = require('../scripts/lib/memory-files.js');

function makeBank(handoffText) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-mem-'));
  const bank = path.join(root, '.claude', 'memory');
  fs.mkdirSync(bank, { recursive: true });
  if (handoffText != null) fs.writeFileSync(path.join(bank, 'handoff.md'), handoffText);
  return { root, bank };
}

test('digestHandoff caps at 40 lines / 800 chars; null when absent or empty', () => {
  const { bank } = makeBank(Array.from({ length: 100 }, (_, i) => `line ${i}`).join('\n'));
  const digest = mem.digestHandoff(bank);
  assert.strictEqual(digest.split('\n').length, 40);
  const { bank: empty } = makeBank('');
  assert.strictEqual(mem.digestHandoff(empty), null);
  const { bank: none } = makeBank(null);
  assert.strictEqual(mem.digestHandoff(none), null);
});

test('appendSnapshot writes handoff into handoff-log.md and respects the line cap', () => {
  const { bank } = makeBank('done: X\nnext: Y');
  assert.strictEqual(mem.appendSnapshot(bank, 'pre-compact'), true);
  const log = fs.readFileSync(path.join(bank, 'handoff-log.md'), 'utf8');
  assert.match(log, /pre-compact/);
  assert.match(log, /done: X/);
  for (let i = 0; i < 60; i += 1) mem.appendSnapshot(bank, 'pre-compact');
  const lines = fs.readFileSync(path.join(bank, 'handoff-log.md'), 'utf8').split('\n');
  assert.ok(lines.length <= mem.LOG_CAP_LINES, `log capped (got ${lines.length})`);
});

test('appendSnapshot returns false when there is no handoff', () => {
  const { bank } = makeBank(null);
  assert.strictEqual(mem.appendSnapshot(bank, 'x'), false);
});

test('pruneStaleState removes only old state files', () => {
  const { root } = makeBank(null);
  const stateDir = path.join(root, '.claude', 'elevate');
  fs.mkdirSync(stateDir, { recursive: true });
  const stateFile = path.join(stateDir, 'state.json');
  fs.writeFileSync(stateFile, '{}');
  assert.strictEqual(mem.pruneStaleState(root), false, 'fresh state kept');
  const old = Date.now() / 1000 - 60 * 60 * 25;
  fs.utimesSync(stateFile, old, old);
  assert.strictEqual(mem.pruneStaleState(root), true, 'stale state pruned');
  assert.ok(!fs.existsSync(stateFile));
});
