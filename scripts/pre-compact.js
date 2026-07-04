'use strict';
// PreCompact hook (spec §6.3): gated — snapshots the current handoff into handoff-log.md
// so compaction can never lose the session thread. No-op when not elevated.
const path = require('node:path');
const { readStdinJson, log } = require('./lib/io');
const { loadConfig } = require('./lib/elevate-config');
const { appendSnapshot } = require('./lib/memory-files');

function main() {
  const input = readStdinJson() || {};
  const { root, config } = loadConfig(input.cwd || process.cwd());
  if (!config) return; // gated
  const bank = path.join(root, (config.memory && config.memory.bank) || '.claude/memory');
  appendSnapshot(bank, 'pre-compact');
}

if (process.argv.includes('--self-test')) {
  const fs = require('node:fs');
  const os = require('node:os');
  const bank = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-pc-self-'));
  fs.writeFileSync(path.join(bank, 'handoff.md'), 'x');
  const ok = require('./lib/memory-files').appendSnapshot(bank, 'self-test') === true;
  console.log(ok ? 'pre-compact self-test: OK' : 'pre-compact self-test: FAIL');
  process.exit(ok ? 0 : 1);
} else if (require.main === module) {
  try { main(); } catch (e) { log(`pre-compact fatal: ${e}`); }
  process.exit(0);
} else {
  module.exports = { main };
}
