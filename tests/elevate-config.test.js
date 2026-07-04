'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const cfg = require('../scripts/lib/elevate-config.js');

const VALID = {
  version: 1,
  preset: 'standard',
  commands: { test: 'npm test' },
  gates: { safetyNet: true },
  memory: { bank: '.claude/memory' }
};

function makeProject(extra = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-cfg-'));
  fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
  fs.mkdirSync(path.join(root, 'src', 'deep'), { recursive: true });
  fs.writeFileSync(
    path.join(root, '.claude', 'elevate.json'),
    JSON.stringify({ ...VALID, ...extra })
  );
  return root;
}

test('loadConfig finds nearest .claude/elevate.json walking up from a subdir', () => {
  const root = makeProject();
  const { root: found, config } = cfg.loadConfig(path.join(root, 'src', 'deep'));
  assert.strictEqual(found, root);
  assert.strictEqual(config.version, 1);
});

test('loadConfig returns nulls (no throw) when no config anywhere', () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-empty-'));
  const { root, config } = cfg.loadConfig(empty);
  assert.strictEqual(root, null);
  assert.strictEqual(config, null);
});

test('invalid config yields errors and null config', () => {
  const root = makeProject({ version: 2 });
  const res = cfg.loadConfig(root);
  assert.strictEqual(res.config, null);
  assert.ok(res.errors.some((e) => /version/.test(e)));
});

test('malformed JSON preserves root and reports a parse error', () => {
  const root = makeProject();
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), '{not json');
  const res = cfg.loadConfig(root);
  assert.strictEqual(res.root, root);
  assert.strictEqual(res.config, null);
  assert.ok(res.errors.length > 0);
});

test('hashManifests changes when package.json content changes', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-hash-'));
  fs.writeFileSync(path.join(root, 'package.json'), '{"a":1}');
  const h1 = cfg.hashManifests(root);
  fs.writeFileSync(path.join(root, 'package.json'), '{"a":2}');
  const h2 = cfg.hashManifests(root);
  assert.notStrictEqual(h1, h2);
});

test('looksLikeProject: true with a manifest, false for empty dir', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-look-'));
  assert.strictEqual(cfg.looksLikeProject(root), false);
  fs.writeFileSync(path.join(root, 'go.mod'), 'module x');
  assert.strictEqual(cfg.looksLikeProject(root), true);
});
