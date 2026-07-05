'use strict';
// elevate done-gate (Stop hook) — GENERATED into <project>/.claude/hooks/ by /elevate:setup.
// Blocks completion claims while a task is in progress without fresh green verification
// (spec §9.2). Standalone by design: node built-ins only — projects cannot resolve plugin
// paths. Fail-open everywhere: this file must never be able to trap a session.
// elevate:template-version 0.3.0
const fs = require('node:fs');
const path = require('node:path');

const FRESH_MS = 30 * 60 * 1000;
const MAX_BLOCKS = 3;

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

function decide(input, now = Date.now()) {
  if (!input || input.stop_hook_active) return null;
  const root = findRoot(input.cwd || process.cwd());
  if (!root) return null;
  const cfg = readJson(path.join(root, '.claude', 'elevate.json'));
  if (!cfg || !cfg.gates || cfg.gates.doneGate !== true) return null;
  if (cfg.baselines && Object.values(cfg.baselines).some((b) => b === 'failing')) return null; // red baseline: gate stays off (spec §9.2)
  const stateFile = path.join(root, '.claude', 'elevate', 'state.json');
  const state = readJson(stateFile) || {};
  if (!state.taskInProgress) return null;
  const v = state.lastVerify;
  const green = v && v.results && Object.values(v.results).length > 0
    && Object.values(v.results).every((r) => r.exit === 0);
  const fresh = green && (now - Date.parse(v.at)) < FRESH_MS;
  if (fresh) return null;
  const blocks = state.blockCount || 0;
  if (blocks >= MAX_BLOCKS) return null; // ceiling: fail-open after 3 consecutive blocks
  try {
    state.blockCount = blocks + 1;
    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
    fs.appendFileSync(path.join(root, '.claude', 'elevate', 'usage.jsonl'),
      `${JSON.stringify({ at: new Date().toISOString(), event: 'done-gate-block' })}\n`);
  } catch { /* fail-open */ }
  return {
    decision: 'block',
    reason: `[elevate:done-gate] Task "${state.task || 'in progress'}" has no fresh green verification `
      + `(block ${blocks + 1}/${MAX_BLOCKS}). Run /elevate:verify and show the results before finishing, `
      + `or wrap up via /elevate:work. Opt out: set gates.doneGate=false in .claude/elevate.json.`
  };
}

function main() {
  let input = null;
  try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { /* fail-open */ }
  const out = decide(input);
  if (out) process.stdout.write(JSON.stringify(out));
}

function selfTest() {
  const os = require('node:os');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dg-self-'));
  fs.mkdirSync(path.join(root, '.claude', 'elevate'), { recursive: true });
  fs.writeFileSync(path.join(root, '.claude', 'elevate.json'), JSON.stringify({
    version: 1, commands: {}, gates: { doneGate: true }, memory: { bank: '.claude/memory' }
  }));
  const sf = path.join(root, '.claude', 'elevate', 'state.json');
  const cases = [];
  fs.writeFileSync(sf, JSON.stringify({ taskInProgress: false }));
  cases.push(['no task allows', decide({ cwd: root }) === null]);
  fs.writeFileSync(sf, JSON.stringify({ taskInProgress: true, task: 'x', blockCount: 0 }));
  cases.push(['stale blocks', (decide({ cwd: root }) || {}).decision === 'block']);
  fs.writeFileSync(sf, JSON.stringify({
    taskInProgress: true, task: 'x', blockCount: 0,
    lastVerify: { at: new Date().toISOString(), results: { test: { cmd: 'x', exit: 0 } } }
  }));
  cases.push(['fresh green allows', decide({ cwd: root }) === null]);
  fs.writeFileSync(sf, JSON.stringify({ taskInProgress: true, task: 'x', blockCount: 3 }));
  cases.push(['ceiling fail-open', decide({ cwd: root }) === null]);
  cases.push(['stop_hook_active allows', decide({ cwd: root, stop_hook_active: true }) === null]);
  const failed = cases.filter(([, ok]) => !ok).length;
  for (const [name, ok] of cases) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  console.log(failed ? 'done-gate self-test: FAIL' : 'done-gate self-test: OK');
  process.exit(failed ? 1 : 0);
}

if (process.argv.includes('--self-test')) selfTest();
else if (require.main === module) {
  try { main(); } catch { /* fail-open */ }
  process.exit(0);
} else {
  module.exports = { decide };
}
