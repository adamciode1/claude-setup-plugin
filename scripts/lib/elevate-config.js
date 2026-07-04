'use strict';
// Locates and validates the per-project harness contract (.claude/elevate.json, spec §13).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const MANIFEST_FILES = ['package.json', 'pyproject.toml', 'go.mod', 'Cargo.toml',
  'pom.xml', 'build.gradle', 'Gemfile', 'composer.json'];

function findConfigDir(startDir) {
  let dir = path.resolve(startDir);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.claude', 'elevate.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function validate(config) {
  const errors = [];
  if (config.version !== 1) errors.push('version must be 1');
  if (!config.commands || typeof config.commands !== 'object') errors.push('commands object required');
  if (!config.gates || typeof config.gates !== 'object') errors.push('gates object required');
  if (!config.memory || typeof config.memory.bank !== 'string') errors.push('memory.bank (string) required');
  return errors;
}

function loadConfig(startDir) {
  const root = findConfigDir(startDir);
  if (!root) return { root: null, config: null, errors: [] };
  try {
    const raw = fs.readFileSync(path.join(root, '.claude', 'elevate.json'), 'utf8');
    const config = JSON.parse(raw);
    const errors = validate(config);
    if (errors.length) return { root, config: null, errors };
    return { root, config, errors: [] };
  } catch (e) {
    // Root is preserved so callers can report "config invalid" rather than "not elevated".
    return { root, config: null, errors: [String(e && e.message ? e.message : e)] };
  }
}

function hashManifests(rootDir) {
  const h = crypto.createHash('sha256');
  for (const name of MANIFEST_FILES) {
    const p = path.join(rootDir, name);
    if (fs.existsSync(p)) {
      h.update(name);
      h.update(fs.readFileSync(p));
    }
  }
  return h.digest('hex');
}

function looksLikeProject(dir) {
  return fs.existsSync(path.join(dir, '.git')) ||
    MANIFEST_FILES.some((f) => fs.existsSync(path.join(dir, f)));
}

module.exports = { findConfigDir, loadConfig, validate, hashManifests, looksLikeProject, MANIFEST_FILES };
