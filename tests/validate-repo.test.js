'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function runValidator(rootOverride) {
  return spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'validate-repo.js')], {
    encoding: 'utf8',
    env: rootOverride
      ? { ...process.env, ELEVATE_VALIDATE_ROOT: rootOverride }
      : { ...process.env }
  });
}

test('validator passes on this repo', () => {
  const res = runValidator();
  assert.strictEqual(res.status, 0, res.stdout + res.stderr);
  assert.match(res.stdout, /validate-repo: OK/);
});

test('validator fails on a repo with a broken plugin.json', () => {
  const bad = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-bad-'));
  fs.mkdirSync(path.join(bad, '.claude-plugin'));
  fs.writeFileSync(path.join(bad, '.claude-plugin', 'plugin.json'), '{"description":"no name"}');
  const res = runValidator(bad);
  assert.strictEqual(res.status, 1);
  assert.match(res.stdout, /"name" is required/);
  assert.match(res.stdout, /marketplace\.json missing/);
});

test('validator handles CRLF line endings (Windows autocrlf checkouts)', () => {
  const crlf = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-crlf-'));
  fs.mkdirSync(path.join(crlf, '.claude-plugin'));
  fs.writeFileSync(path.join(crlf, '.claude-plugin', 'plugin.json'),
    JSON.stringify({ name: 'elevate', description: 'x', version: '0.0.1' }));
  fs.writeFileSync(path.join(crlf, '.claude-plugin', 'marketplace.json'),
    JSON.stringify({ name: 'm', owner: { name: 'x' }, plugins: [{ name: 'elevate', source: './' }] }));
  const skillDir = path.join(crlf, 'skills', 'windowsy');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'),
    '---\r\nname: windowsy\r\ndescription: short and valid\r\ndisable-model-invocation: true\r\n---\r\nbody\r\n');
  const res = runValidator(crlf);
  assert.strictEqual(res.status, 0, res.stdout);
  assert.match(res.stdout, /validate-repo: OK/);
});

test('validator rejects model-visible skill descriptions over 400 chars', () => {
  const bad = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-desc-'));
  fs.mkdirSync(path.join(bad, '.claude-plugin'));
  fs.writeFileSync(path.join(bad, '.claude-plugin', 'plugin.json'),
    JSON.stringify({ name: 'elevate', description: 'x', version: '0.0.1' }));
  fs.writeFileSync(path.join(bad, '.claude-plugin', 'marketplace.json'),
    JSON.stringify({ name: 'm', owner: { name: 'x' }, plugins: [{ name: 'elevate', source: './' }] }));
  const skillDir = path.join(bad, 'skills', 'chatty');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'),
    `---\nname: chatty\ndescription: ${'very long '.repeat(50)}\n---\nbody`);
  const res = runValidator(bad);
  assert.strictEqual(res.status, 1);
  assert.match(res.stdout, /description over 400 chars/);
});
