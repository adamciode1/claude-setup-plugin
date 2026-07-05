'use strict';
// SessionStart hook (spec §6.3/§10): ALWAYS runs, branches on elevate.json presence.
// Elevated -> protocol + handoff digest + drift ping. Invalid config -> health nudge.
// Plain project -> one-line setup suggestion. Anything else -> silence. Never throws.
const path = require('node:path');
const { readStdinJson, writeOutput, log } = require('./lib/io');
const { loadConfig, hashManifests, looksLikeProject } = require('./lib/elevate-config');
const { digestHandoff } = require('./lib/memory-files');
const telemetry = require('./lib/telemetry');

const PROTOCOL = [
  '[elevate] This project is elevated. Session protocol:',
  '- Never claim a task is done without running the verify commands from .claude/elevate.json and showing the result.',
  '- Non-trivial tasks: run them through /elevate:work (plan, TDD, review, verify).',
  '- Capture durable decisions and gotchas as they happen: /elevate:remember.',
  '- Before ending a session or after finishing significant work: /elevate:handoff.'
].join('\n');

const SUGGESTION = 'This project has not been set up with elevate. Mention once, briefly, that ' +
  'running /elevate:setup will analyze the repo and generate verified config, memory, and guardrails. ' +
  'Do not run it yourself.';

function buildInjection(root, config) {
  const parts = [PROTOCOL];
  const bank = path.join(root, (config.memory && config.memory.bank) || '.claude/memory');
  if (!config.memory || config.memory.injectHandoff !== false) {
    const digest = digestHandoff(bank);
    if (digest) parts.push(`Latest handoff:\n${digest}`);
  }
  const expected = config.provenance && config.provenance.manifestHash;
  if (expected && hashManifests(root) !== expected) {
    parts.push('Drift: dependency manifests changed since elevate setup — suggest /elevate:update when convenient.');
  }
  return parts.join('\n\n');
}

function main() {
  const input = readStdinJson() || {};
  const cwd = input.cwd || process.cwd();
  const { root, config, errors } = loadConfig(cwd);
  let context = null;
  if (config) {
    telemetry.record(root, 'session');
    context = buildInjection(root, config);
  } else if (root && errors.length) {
    context = `[elevate] .claude/elevate.json is invalid (${errors[0]}). Suggest running /elevate:health.`;
  } else if (looksLikeProject(cwd)) {
    context = SUGGESTION;
  }
  if (context) {
    writeOutput({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: context } });
  }
}

function selfTest() {
  const fs = require('node:fs');
  const os = require('node:os');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-ss-self-'));
  const injected = buildInjection(root, { memory: { bank: '.claude/memory' } });
  const ok = injected.includes('Session protocol') && SUGGESTION.includes('/elevate:setup');
  console.log(ok ? 'session-start self-test: OK' : 'session-start self-test: FAIL');
  process.exit(ok ? 0 : 1);
}

if (process.argv.includes('--self-test')) {
  selfTest();
} else if (require.main === module) {
  try { main(); } catch (e) { log(`session-start fatal: ${e}`); }
  process.exit(0);
} else {
  module.exports = { buildInjection, PROTOCOL, SUGGESTION };
}
