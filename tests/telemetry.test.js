'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const tm = require('../scripts/lib/telemetry.js');

test('record appends JSONL and readCounts aggregates within window', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-tm-'));
  tm.record(root, 'session');
  tm.record(root, 'session');
  tm.record(root, 'verify-green');
  const counts = tm.readCounts(root, 14);
  assert.strictEqual(counts.session, 2);
  assert.strictEqual(counts['verify-green'], 1);
});

test('old events fall outside the window; corrupt lines skipped; missing file = {}', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-tm2-'));
  const file = path.join(root, '.claude', 'elevate', 'usage.jsonl');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const old = new Date(Date.now() - 30 * 864e5).toISOString();
  fs.writeFileSync(file, `${JSON.stringify({ at: old, event: 'session' })}\n{broken\n`);
  assert.deepStrictEqual(tm.readCounts(root, 14), {});
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-tm3-'));
  assert.deepStrictEqual(tm.readCounts(empty, 14), {});
});

test('record self-caps the file', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-tm4-'));
  for (let i = 0; i < 2200; i += 1) tm.record(root, 'e');
  const lines = fs.readFileSync(path.join(root, '.claude', 'elevate', 'usage.jsonl'), 'utf8')
    .split('\n').filter(Boolean);
  assert.ok(lines.length <= 1100, `capped (got ${lines.length})`);
});
