'use strict';
// Cross-project preference profile (spec §11 P7): $CLAUDE_PLUGIN_DATA/profile.json.
// Accumulates durable prefs (e.g. conventional-commits) to pre-seed future setups. Fail-silent.
// Lib when required; CLI: node profile.js get | set <key> <value...>
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const EMPTY = { version: 1, preferences: {}, updatedAt: null };

function profileDir(explicit) {
  return explicit || process.env.CLAUDE_PLUGIN_DATA || path.join(os.homedir(), '.elevate');
}

function profileFile(dir) {
  return path.join(profileDir(dir), 'profile.json');
}

function read(dir) {
  try {
    return { ...EMPTY, ...JSON.parse(fs.readFileSync(profileFile(dir), 'utf8')) };
  } catch {
    return { ...EMPTY };
  }
}

function addPreference(dir, key, value) {
  const p = read(dir);
  p.preferences = { ...p.preferences, [key]: value };
  p.updatedAt = new Date().toISOString();
  try {
    fs.mkdirSync(profileDir(dir), { recursive: true });
    fs.writeFileSync(profileFile(dir), JSON.stringify(p, null, 2));
  } catch { /* fail-silent */ }
  return p;
}

if (require.main === module) {
  const [cmd, key, ...rest] = process.argv.slice(2);
  if (cmd === 'get') {
    console.log(JSON.stringify(read(), null, 2));
  } else if (cmd === 'set' && key) {
    console.log(JSON.stringify(addPreference(undefined, key, rest.join(' ')), null, 2));
  } else {
    console.error('usage: node profile.js get | set <key> <value>');
    process.exit(1);
  }
} else {
  module.exports = { read, addPreference, profileFile, profileDir };
}
