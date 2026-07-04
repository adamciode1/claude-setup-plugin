'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test('make-fixture scaffolds a green node project', () => {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-fx-')), 'app');
  const res = spawnSync(process.execPath,
    [path.join(__dirname, '..', 'scripts', 'make-fixture.js'), dir], { encoding: 'utf8' });
  assert.strictEqual(res.status, 0, res.stderr);
  assert.ok(fs.existsSync(path.join(dir, 'package.json')));
  const tests = spawnSync('npm', ['test'], { cwd: dir, encoding: 'utf8', shell: true });
  assert.strictEqual(tests.status, 0, 'fixture test suite must be green');
});
