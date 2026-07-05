'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const st = require('../scripts/lib/elevate-state.js');

function makeElevated(commands) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-vf-'));
  fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), JSON.stringify({
    version: 1, commands, gates: {}, memory: { bank: '.claude/memory' }
  }));
  return root;
}

function runVerify(root) {
  return spawnSync(process.execPath,
    [path.join(__dirname, '..', 'scripts', 'verify.js'), root], { encoding: 'utf8', timeout: 60000 });
}

test('green commands: exit 0, evidence recorded, blockCount reset', () => {
  const root = makeElevated({ test: 'node -e "process.exit(0)"' });
  const s = st.startTask(root, 'x');
  s.blockCount = 2;
  st.writeState(root, s);
  const r = runVerify(root);
  assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /verify: OK/);
  const after = st.readState(root);
  assert.strictEqual(after.lastVerify.results.test.exit, 0);
  assert.strictEqual(after.blockCount, 0);
});

test('failing command: exit 1, red evidence recorded', () => {
  const root = makeElevated({ test: 'node -e "process.exit(3)"' });
  const r = runVerify(root);
  assert.strictEqual(r.status, 1);
  assert.match(r.stdout, /verify: FAIL/);
  assert.strictEqual(st.readState(root).lastVerify.results.test.exit, 3);
});

test('not elevated: exit 2, no state written', () => {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-vf-plain-'));
  const r = runVerify(plain);
  assert.strictEqual(r.status, 2);
  assert.match(r.stdout, /not elevated/);
});
