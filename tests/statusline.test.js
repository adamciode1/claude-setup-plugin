'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'templates', 'statusline.js');

function run(input) {
  return spawnSync(process.execPath, [SCRIPT], {
    input: input == null ? '' : JSON.stringify(input), encoding: 'utf8', timeout: 8000
  });
}

test('renders model, context %, cost, and active task', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-sl-'));
  fs.mkdirSync(path.join(root, '.claude', 'elevate'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'),
    JSON.stringify({ version: 1, commands: {}, gates: {}, memory: { bank: '.claude/memory' } }));
  fs.writeFileSync(path.join(root, '.claude', 'elevate', 'state.json'),
    JSON.stringify({ taskInProgress: true, task: 'ship it' }));
  const r = run({ model: 'sonnet-5', tokens_used: 50000, tokens_limit: 200000, cost_usd: 1.234, cwd: root });
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /sonnet-5/);
  assert.match(r.stdout, /25%/);
  assert.match(r.stdout, /1\.23/);
  assert.match(r.stdout, /ship it/);
});

test('fail-open: empty stdin still prints something, exit 0', () => {
  const r = run(null);
  assert.strictEqual(r.status, 0);
  assert.match(r.stdout, /elevate/);
});
