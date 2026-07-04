'use strict';
// SessionEnd hook (spec §10): gated housekeeping — trim the handoff log, prune stale
// loop/gate state (>24h). Intentionally does NOT write handoffs (that is Claude's job
// via /elevate:handoff; a script cannot know what happened in the session).
const path = require('node:path');
const { readStdinJson, log } = require('./lib/io');
const { loadConfig } = require('./lib/elevate-config');
const { trimLog, pruneStaleState } = require('./lib/memory-files');

function main() {
  const input = readStdinJson() || {};
  const { root, config } = loadConfig(input.cwd || process.cwd());
  if (!config) return; // gated
  const bank = path.join(root, (config.memory && config.memory.bank) || '.claude/memory');
  trimLog(bank);
  if (pruneStaleState(root)) log('session-end: pruned stale state.json');
}

if (process.argv.includes('--self-test')) {
  const fs = require('node:fs');
  const os = require('node:os');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-se-self-'));
  const ok = require('./lib/memory-files').pruneStaleState(root) === false;
  console.log(ok ? 'session-end self-test: OK' : 'session-end self-test: FAIL');
  process.exit(ok ? 0 : 1);
} else if (require.main === module) {
  try { main(); } catch (e) { log(`session-end fatal: ${e}`); }
  process.exit(0);
} else {
  module.exports = { main };
}
