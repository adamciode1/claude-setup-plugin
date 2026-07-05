'use strict';
// Runs every command in elevate.json -> commands, records machine-readable evidence into
// state.json (consumed by the done-gate), prints a result table.
// Exit: 0 all green · 1 any failure · 2 not elevated. Usage: node verify.js [startDir]
const { spawnSync, execSync } = require('node:child_process');
const { loadConfig } = require('./lib/elevate-config');
const st = require('./lib/elevate-state.js');

function gitHead(root) {
  try {
    return execSync('git rev-parse HEAD', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function main() {
  const startDir = process.argv[2] || process.cwd();
  const { root, config, errors } = loadConfig(startDir);
  if (!config) {
    console.log(`verify: not elevated${errors.length ? ` (${errors[0]})` : ''}`);
    process.exit(2);
  }
  const results = {};
  let failed = 0;
  console.log('| check | command | exit |');
  console.log('|---|---|---|');
  for (const [name, cmd] of Object.entries(config.commands)) {
    if (typeof cmd !== 'string' || !cmd) continue;
    const r = spawnSync(cmd, { cwd: root, shell: true, encoding: 'utf8', timeout: 300000 });
    const exit = r.status == null ? 124 : r.status; // null = timeout/kill -> treat as failure
    results[name] = { cmd, exit };
    if (exit !== 0) failed += 1;
    console.log(`| ${name} | \`${cmd}\` | ${exit} |`);
  }
  st.recordVerify(root, results, gitHead(root));
  require('./lib/telemetry').record(root, failed ? 'verify-red' : 'verify-green');
  console.log(failed ? `verify: FAIL (${failed} failing) — evidence recorded` : 'verify: OK — evidence recorded');
  process.exit(failed ? 1 : 0);
}

main();
