'use strict';
// elevate quality-gate (PostToolUse Edit|Write) — GENERATED into <project>/.claude/hooks/.
// Formats the edited file with the project's formatter (commands.formatFile, "{file}"
// placeholder). Warn-only by design: always exits 0; failures are silent (the formatter is
// a convenience, never a blocker). Standalone: node built-ins only.
// elevate:template-version 0.3.0
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function findRoot(startDir) {
  let dir = path.resolve(startDir);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.claude', 'elevate.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function formatCommandFor(cfg, filePath) {
  if (!cfg || !cfg.gates || cfg.gates.formatOnEdit !== true) return null;
  const tpl = cfg.commands && cfg.commands.formatFile;
  if (!tpl || !tpl.includes('{file}')) return null;
  const exts = (cfg.gates.formatExtensions || []).map((e) => e.toLowerCase());
  if (exts.length && !exts.includes(path.extname(filePath).toLowerCase())) return null;
  return tpl.replace('{file}', JSON.stringify(filePath)); // JSON-quoted: safe for spaces/backslashes
}

function main() {
  let input = null;
  try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { return; }
  const filePath = input && input.tool_input
    && (input.tool_input.file_path || input.tool_input.filePath);
  if (!filePath || !fs.existsSync(filePath)) return;
  const root = findRoot(input.cwd || path.dirname(filePath));
  if (!root) return;
  const cmd = formatCommandFor(readJson(path.join(root, '.claude', 'elevate.json')), filePath);
  if (!cmd) return;
  spawnSync(cmd, { cwd: root, shell: true, timeout: 30000 });
  try {
    fs.appendFileSync(path.join(root, '.claude', 'elevate', 'usage.jsonl'),
      `${JSON.stringify({ at: new Date().toISOString(), event: 'format' })}\n`);
  } catch { /* fail-open */ }
}

function selfTest() {
  const cfg = {
    gates: { formatOnEdit: true, formatExtensions: ['.js'] },
    commands: { formatFile: 'fmt {file}' }
  };
  const cases = [
    ['matching ext builds command', formatCommandFor(cfg, '/a/b.js') === 'fmt "/a/b.js"'],
    ['ext mismatch null', formatCommandFor(cfg, '/a/b.py') === null],
    ['disabled null', formatCommandFor({ ...cfg, gates: { formatOnEdit: false } }, '/a/b.js') === null],
    ['no {file} null', formatCommandFor({ gates: { formatOnEdit: true }, commands: { formatFile: 'fmt' } }, '/a/b.js') === null],
    ['no ext list matches any', formatCommandFor({ gates: { formatOnEdit: true }, commands: { formatFile: 'f {file}' } }, 'a.xyz') === 'f "a.xyz"']
  ];
  const failed = cases.filter(([, ok]) => !ok).length;
  for (const [name, ok] of cases) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  console.log(failed ? 'quality-gate self-test: FAIL' : 'quality-gate self-test: OK');
  process.exit(failed ? 1 : 0);
}

if (process.argv.includes('--self-test')) selfTest();
else if (require.main === module) {
  try { main(); } catch { /* fail-open */ }
  process.exit(0);
} else {
  module.exports = { formatCommandFor, findRoot };
}
