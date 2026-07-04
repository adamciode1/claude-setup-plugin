'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { runScript } = require('./helpers/run.js');

function decide(command) {
  const res = runScript('scripts/safety-net.js', { tool_input: { command } });
  assert.strictEqual(res.code, 0, 'safety-net must always exit 0');
  return res.json ? res.json.hookSpecificOutput.permissionDecision : null;
}

test('denies recursive force-delete of roots', () => {
  assert.strictEqual(decide('rm -rf /'), 'deny');
  assert.strictEqual(decide('sudo rm -rf ~'), 'deny');
  assert.strictEqual(decide('rm -rf /*'), 'deny');
  assert.strictEqual(decide('rd /s /q C:\\'), 'deny');
  assert.strictEqual(decide('Remove-Item -Recurse -Force C:\\'), 'deny');
});

test('allows ordinary deletes and commands', () => {
  assert.strictEqual(decide('rm -rf ./build'), null);
  assert.strictEqual(decide('rm -rf node_modules'), null);
  assert.strictEqual(decide('npm test'), null);
});

test('denies force-push touching main/master, allows lease and feature branches', () => {
  assert.strictEqual(decide('git push --force origin main'), 'deny');
  assert.strictEqual(decide('git push -f origin master'), 'deny');
  assert.strictEqual(decide('git push --force-with-lease origin main'), null);
  assert.strictEqual(decide('git push --force origin feature-x'), null);
});

test('denies catastrophic deletes hidden in command chains or behind whitespace', () => {
  assert.strictEqual(decide('rm -rf ./build && rm -rf /'), 'deny');
  assert.strictEqual(decide('  rm -rf /'), 'deny');
  assert.strictEqual(decide('rd /s /q build & rd /s /q C:\\'), 'deny');
  assert.strictEqual(decide('Remove-Item -Recurse -Force ./build; Remove-Item -Recurse -Force C:\\'), 'deny');
  assert.strictEqual(decide('rm -rf ./build && npm test'), null);
});

test('asks on git reset --hard', () => {
  assert.strictEqual(decide('git reset --hard HEAD~1'), 'ask');
});

test('fail-open: malformed stdin and missing command produce no output, exit 0', () => {
  const bad = runScript('scripts/safety-net.js', null);
  assert.strictEqual(bad.code, 0);
  assert.strictEqual(bad.stdout, '');
  const noCmd = runScript('scripts/safety-net.js', { tool_input: {} });
  assert.strictEqual(noCmd.code, 0);
  assert.strictEqual(noCmd.stdout, '');
});

test('--self-test passes', () => {
  const { spawnSync } = require('node:child_process');
  const path = require('node:path');
  const res = spawnSync(process.execPath,
    [path.join(__dirname, '..', 'scripts', 'safety-net.js'), '--self-test'], { encoding: 'utf8' });
  assert.strictEqual(res.status, 0, res.stdout);
});
