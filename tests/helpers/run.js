'use strict';
// Spawns a hook script exactly as Claude Code would: JSON on stdin, JSON (or nothing) on stdout.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

function runScript(scriptRelToRepoRoot, stdinObj, env = {}) {
  const script = path.join(__dirname, '..', '..', scriptRelToRepoRoot);
  const res = spawnSync(process.execPath, [script], {
    input: stdinObj == null ? '' : JSON.stringify(stdinObj),
    encoding: 'utf8',
    env: { ...process.env, ...env },
    timeout: 8000
  });
  let json = null;
  try { json = JSON.parse(res.stdout); } catch { /* hooks may output nothing */ }
  return { code: res.status, stdout: res.stdout, stderr: res.stderr, json };
}

module.exports = { runScript };
