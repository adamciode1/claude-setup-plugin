'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function jsFilesUnder(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...jsFilesUnder(p));
    else if (entry.name.endsWith('.js')) out.push(p);
  }
  return out;
}

test('every shipped script parses (node --check)', () => {
  const roots = ['scripts', 'templates/hooks'].map((d) => path.join(__dirname, '..', d));
  const files = roots.flatMap(jsFilesUnder);
  assert.ok(files.length >= 8, `expected >=8 scripts, found ${files.length}`);
  for (const f of files) {
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `${f}: ${r.stderr}`);
  }
});
