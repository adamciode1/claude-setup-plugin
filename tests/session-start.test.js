'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runScript } = require('./helpers/run.js');
const cfg = require('../scripts/lib/elevate-config.js');

const VALID = {
  version: 1,
  preset: 'standard',
  commands: { test: 'npm test' },
  gates: { safetyNet: true },
  memory: { bank: '.claude/memory' }
};

function makeDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-ss-'));
}

function elevate(root, overrides = {}, handoff = 'done: things\nnext: more things') {
  fs.mkdirSync(path.join(root, '.claude', 'memory'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), JSON.stringify({ ...VALID, ...overrides }));
  if (handoff != null) fs.writeFileSync(path.join(root, '.claude', 'memory', 'handoff.md'), handoff);
}

function ctx(res) {
  return res.json ? res.json.hookSpecificOutput.additionalContext : null;
}

test('empty non-project dir: silent, exit 0', () => {
  const res = runScript('scripts/session-start.js', { cwd: makeDir() });
  assert.strictEqual(res.code, 0);
  assert.strictEqual(res.stdout, '');
});

test('project without elevate.json: one-line setup suggestion', () => {
  const root = makeDir();
  fs.writeFileSync(path.join(root, 'package.json'), '{}');
  const res = runScript('scripts/session-start.js', { cwd: root });
  assert.match(ctx(res), /\/elevate:setup/);
});

test('elevated project: protocol + handoff digest injected', () => {
  const root = makeDir();
  elevate(root);
  const res = runScript('scripts/session-start.js', { cwd: root });
  const c = ctx(res);
  assert.match(c, /Session protocol/);
  assert.match(c, /done: things/);
});

test('injectHandoff false: protocol without handoff', () => {
  const root = makeDir();
  elevate(root, { memory: { bank: '.claude/memory', injectHandoff: false } });
  const c = ctx(runScript('scripts/session-start.js', { cwd: root }));
  assert.match(c, /Session protocol/);
  assert.ok(!/done: things/.test(c));
});

test('manifest drift triggers the update ping', () => {
  const root = makeDir();
  fs.writeFileSync(path.join(root, 'package.json'), '{"a":1}');
  elevate(root, { provenance: { manifestHash: cfg.hashManifests(root) } });
  fs.writeFileSync(path.join(root, 'package.json'), '{"a":2}');
  assert.match(ctx(runScript('scripts/session-start.js', { cwd: root })), /Drift/);
});

test('invalid elevate.json: health suggestion, not crash', () => {
  const root = makeDir();
  fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), '{not json');
  const res = runScript('scripts/session-start.js', { cwd: root });
  assert.strictEqual(res.code, 0);
  assert.match(ctx(res), /\/elevate:health/);
});
