'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function run(root) {
  const r = spawnSync(process.execPath,
    [path.join(__dirname, '..', 'scripts', 'context-audit.js'), root], { encoding: 'utf8' });
  return { code: r.status, json: JSON.parse(r.stdout) };
}

test('reports line counts, sizes, and budget flags', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-ca-'));
  fs.mkdirSync(path.join(root, '.claude', 'memory'), { recursive: true });
  fs.mkdirSync(path.join(root, '.claude', 'skills', 's1'), { recursive: true });
  fs.writeFileSync(path.join(root, 'CLAUDE.md'), Array(120).fill('line').join('\n'));
  fs.writeFileSync(path.join(root, '.claude', 'memory', 'handoff.md'), 'a\nb');
  fs.writeFileSync(path.join(root, '.claude', 'skills', 's1', 'SKILL.md'), '---\nname: s1\ndescription: d\n---\nx');
  fs.writeFileSync(path.join(root, '.mcp.json'), JSON.stringify({ mcpServers: { a: {}, b: {} } }));
  const { code, json } = run(root);
  assert.strictEqual(code, 0);
  assert.strictEqual(json.claudeMd.lines, 120);
  assert.strictEqual(json.claudeMd.overBudget, true);
  assert.strictEqual(json.memory['handoff.md'], 2);
  assert.strictEqual(json.projectSkills, 1);
  assert.strictEqual(json.mcpServers, 2);
});

test('empty project: zeros, no crash', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-ca0-'));
  const { code, json } = run(root);
  assert.strictEqual(code, 0);
  assert.strictEqual(json.claudeMd.lines, 0);
  assert.strictEqual(json.mcpServers, 0);
});
