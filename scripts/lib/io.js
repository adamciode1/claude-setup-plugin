'use strict';
// Shared I/O for elevate hook scripts. Contract: nothing in this file may throw.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, 'utf8');
    if (!raw.trim()) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeOutput(obj) {
  try {
    process.stdout.write(JSON.stringify(obj));
  } catch { /* ignore */ }
}

function logDir() {
  const base = process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), 'elevate');
  return path.join(base, 'logs');
}

function log(message) {
  try {
    const dir = logDir();
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'elevate.log'), `${new Date().toISOString()} ${message}\n`);
  } catch { /* logging must never throw */ }
}

module.exports = { readStdinJson, writeOutput, log, logDir };
