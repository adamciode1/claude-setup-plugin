'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'templates', 'hooks', 'quality-gate.js');

function makeRoot(gates, commands) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-qg-'));
  fs.mkdirSync(path.join(root, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), JSON.stringify({
    version: 1, commands, gates, memory: { bank: '.claude/memory' }
  }));
  return root;
}

// Deterministic cross-platform "formatter": appends a marker to the file.
const MARKER_FORMATTER =
  `${JSON.stringify(process.execPath)} -e "require('fs').appendFileSync(process.argv[1],'/*FMT*/')" {file}`;

function run(root, filePath) {
  return spawnSync(process.execPath, [SCRIPT], {
    input: JSON.stringify({ cwd: root, tool_input: { file_path: filePath } }),
    encoding: 'utf8', timeout: 15000
  });
}

test('formats a matching file on edit', () => {
  const root = makeRoot(
    { formatOnEdit: true, formatExtensions: ['.js'] },
    { formatFile: MARKER_FORMATTER }
  );
  const f = path.join(root, 'a.js');
  fs.writeFileSync(f, 'x');
  const r = run(root, f);
  assert.strictEqual(r.status, 0);
  assert.match(fs.readFileSync(f, 'utf8'), /FMT/);
});

test('skips: extension mismatch, gate disabled, missing template', () => {
  const cases = [
    makeRoot({ formatOnEdit: true, formatExtensions: ['.js'] }, { formatFile: MARKER_FORMATTER }),
    makeRoot({ formatOnEdit: false, formatExtensions: ['.py'] }, { formatFile: MARKER_FORMATTER }),
    makeRoot({ formatOnEdit: true }, {})
  ];
  const exts = ['.py', '.py', '.py'];
  cases.forEach((root, i) => {
    const f = path.join(root, `a${exts[i]}`);
    fs.writeFileSync(f, 'x');
    const r = run(root, f);
    assert.strictEqual(r.status, 0);
    assert.strictEqual(fs.readFileSync(f, 'utf8'), 'x', `case ${i} must not be touched`);
  });
});

test('fail-open: malformed stdin and nonexistent file exit 0 silently', () => {
  const r1 = spawnSync(process.execPath, [SCRIPT], { input: '', encoding: 'utf8' });
  assert.strictEqual(r1.status, 0);
  assert.strictEqual(r1.stdout, '');
  const root = makeRoot({ formatOnEdit: true }, { formatFile: MARKER_FORMATTER });
  const r2 = run(root, path.join(root, 'missing.js'));
  assert.strictEqual(r2.status, 0);
});

test('--self-test passes', () => {
  const r = spawnSync(process.execPath, [SCRIPT, '--self-test'], { encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stdout);
});
