'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'templates', 'hooks', 'done-gate.js');

function makeRoot(gates = { doneGate: true }, extraCfg = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-dg-'));
  fs.mkdirSync(path.join(root, '.claude', 'elevate'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), JSON.stringify({
    version: 1, commands: {}, gates, memory: { bank: '.claude/memory' }, ...extraCfg
  }));
  return root;
}

function setState(root, state) {
  fs.writeFileSync(path.join(root, '.claude', 'elevate', 'state.json'), JSON.stringify(state));
}

function run(input) {
  const r = spawnSync(process.execPath, [SCRIPT], {
    input: input == null ? '' : JSON.stringify(input), encoding: 'utf8', timeout: 8000
  });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch { /* allow = empty */ }
  return { code: r.status, json, stdout: r.stdout };
}

test('blocks when task in progress without fresh verification, and increments blockCount', () => {
  const root = makeRoot();
  setState(root, { taskInProgress: true, task: 'feature X', blockCount: 0 });
  const r = run({ cwd: root, stop_hook_active: false });
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.json.decision, 'block');
  assert.match(r.json.reason, /elevate:done-gate/);
  const st = JSON.parse(fs.readFileSync(path.join(root, '.claude', 'elevate', 'state.json'), 'utf8'));
  assert.strictEqual(st.blockCount, 1);
});

test('allows: fresh green verification', () => {
  const root = makeRoot();
  setState(root, {
    taskInProgress: true, task: 'x', blockCount: 0,
    lastVerify: { at: new Date().toISOString(), results: { test: { cmd: 'npm test', exit: 0 } } }
  });
  assert.strictEqual(run({ cwd: root }).stdout, '');
});

test('blocks: stale green (31 min) and fresh red', () => {
  const root = makeRoot();
  setState(root, {
    taskInProgress: true, task: 'x', blockCount: 0,
    lastVerify: { at: new Date(Date.now() - 31 * 60000).toISOString(), results: { test: { cmd: 'c', exit: 0 } } }
  });
  assert.strictEqual(run({ cwd: root }).json.decision, 'block');
  setState(root, {
    taskInProgress: true, task: 'x', blockCount: 0,
    lastVerify: { at: new Date().toISOString(), results: { test: { cmd: 'c', exit: 1 } } }
  });
  assert.strictEqual(run({ cwd: root }).json.decision, 'block');
});

test('fail-open paths: no task, ceiling, stop_hook_active, red baseline, gate off, malformed stdin', () => {
  const root = makeRoot();
  setState(root, { taskInProgress: false });
  assert.strictEqual(run({ cwd: root }).stdout, '', 'no task');
  setState(root, { taskInProgress: true, task: 'x', blockCount: 3 });
  assert.strictEqual(run({ cwd: root }).stdout, '', 'ceiling 3 fail-open');
  assert.strictEqual(run({ cwd: root, stop_hook_active: true }).stdout, '', 'stop_hook_active');
  const redBase = makeRoot({ doneGate: true }, { baselines: { test: 'failing' } });
  setState(redBase, { taskInProgress: true, task: 'x', blockCount: 0 });
  assert.strictEqual(run({ cwd: redBase }).stdout, '', 'red baseline keeps gate off');
  const off = makeRoot({ doneGate: false });
  setState(off, { taskInProgress: true, task: 'x', blockCount: 0 });
  assert.strictEqual(run({ cwd: off }).stdout, '', 'doneGate false');
  const bad = run(null);
  assert.strictEqual(bad.code, 0);
  assert.strictEqual(bad.stdout, '', 'malformed stdin');
});

test('--self-test passes', () => {
  const r = spawnSync(process.execPath, [SCRIPT, '--self-test'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout);
});
