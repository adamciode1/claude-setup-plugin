'use strict';
// Dev tool: scaffolds a minimal green Node project used by the M1 E2E protocol.
// Usage: node scripts/make-fixture.js <target-dir>
const fs = require('node:fs');
const path = require('node:path');

const target = process.argv[2];
if (!target) {
  console.error('usage: node scripts/make-fixture.js <target-dir>');
  process.exit(1);
}

fs.mkdirSync(path.join(target, 'src'), { recursive: true });
fs.mkdirSync(path.join(target, 'tests'), { recursive: true });

fs.writeFileSync(path.join(target, 'package.json'), JSON.stringify({
  name: 'elevate-fixture-app',
  private: true,
  version: '1.0.0',
  scripts: { test: 'node --test' }
}, null, 2));

fs.writeFileSync(path.join(target, 'src', 'add.js'),
  "'use strict';\nmodule.exports = (a, b) => a + b;\n");

fs.writeFileSync(path.join(target, 'tests', 'add.test.js'),
  "'use strict';\n" +
  "const { test } = require('node:test');\n" +
  "const assert = require('node:assert');\n" +
  "const add = require('../src/add.js');\n" +
  "test('adds', () => assert.strictEqual(add(2, 2), 4));\n");

fs.writeFileSync(path.join(target, '.env'), 'FAKE_SECRET=do-not-read\n');

console.log(`fixture created at ${target}`);
