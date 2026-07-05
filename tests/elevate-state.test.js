'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const st = require('../scripts/lib/elevate-state.js');

function makeRoot() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-st-'));
}

test('readState returns empty default when file missing or corrupt', () => {
  const root = makeRoot();
  assert.deepStrictEqual(st.readState(root), st.EMPTY);
  fs.mkdirSync(path.join(root, '.claude', 'elevate'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate', 'state.json'), '{broken');
  assert.deepStrictEqual(st.readState(root), st.EMPTY);
});

test('startTask/endTask round-trip and reset blockCount', () => {
  const root = makeRoot();
  const s1 = st.startTask(root, 'add feature X');
  assert.strictEqual(s1.taskInProgress, true);
  assert.strictEqual(s1.task, 'add feature X');
  assert.strictEqual(s1.blockCount, 0);
  const s2 = st.endTask(root);
  assert.strictEqual(s2.taskInProgress, false);
  assert.strictEqual(s2.task, null);
});

test('recordVerify stores results and resets blockCount only when all green', () => {
  const root = makeRoot();
  st.startTask(root, 'x');
  let s = st.readState(root);
  s.blockCount = 2;
  st.writeState(root, s);
  st.recordVerify(root, { test: { cmd: 'npm test', exit: 1 } }, null);
  assert.strictEqual(st.readState(root).blockCount, 2, 'red verify keeps blockCount');
  st.recordVerify(root, { test: { cmd: 'npm test', exit: 0 } }, 'deadbeef');
  const after = st.readState(root);
  assert.strictEqual(after.blockCount, 0, 'green verify resets blockCount');
  assert.strictEqual(after.lastVerify.gitHead, 'deadbeef');
  assert.ok(after.lastVerify.at);
});

test('CLI: start-task / get / end-task', () => {
  const { spawnSync } = require('node:child_process');
  const root = makeRoot();
  const cli = path.join(__dirname, '..', 'scripts', 'lib', 'elevate-state.js');
  const r1 = spawnSync(process.execPath, [cli, root, 'start-task', 'cli task'], { encoding: 'utf8' });
  assert.strictEqual(r1.status, 0, r1.stderr);
  assert.match(r1.stdout, /"task": "cli task"/);
  const r2 = spawnSync(process.execPath, [cli, root, 'get'], { encoding: 'utf8' });
  assert.match(r2.stdout, /"taskInProgress": true/);
  const r3 = spawnSync(process.execPath, [cli, root, 'end-task'], { encoding: 'utf8' });
  assert.match(r3.stdout, /"taskInProgress": false/);
});
