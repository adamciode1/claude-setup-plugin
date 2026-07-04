'use strict';
// File operations on the project memory bank (spec §8). Callers handle gating; these throw
// only on truly unexpected fs errors (hook entrypoints catch).
const fs = require('node:fs');
const path = require('node:path');

const LOG_CAP_LINES = 200;

function digestHandoff(bankDir, maxLines = 40, maxChars = 800) {
  try {
    const p = path.join(bankDir, 'handoff.md');
    if (!fs.existsSync(p)) return null;
    const text = fs.readFileSync(p, 'utf8').trim();
    if (!text) return null;
    return text.split('\n').slice(0, maxLines).join('\n').slice(0, maxChars);
  } catch {
    return null;
  }
}

function appendWithCap(file, text, capLines) {
  let lines = [];
  if (fs.existsSync(file)) lines = fs.readFileSync(file, 'utf8').split('\n');
  lines = lines.concat(text.split('\n'));
  if (lines.length > capLines) lines = lines.slice(lines.length - capLines); // oldest trimmed (may cut mid-entry; acceptable v1)
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lines.join('\n'));
}

function appendSnapshot(bankDir, label) {
  const handoff = path.join(bankDir, 'handoff.md');
  if (!fs.existsSync(handoff)) return false;
  const content = fs.readFileSync(handoff, 'utf8').trim();
  if (!content) return false;
  const entry = `\n---\n## snapshot ${new Date().toISOString()} (${label})\n\n${content}\n`;
  appendWithCap(path.join(bankDir, 'handoff-log.md'), entry, LOG_CAP_LINES);
  return true;
}

function trimLog(bankDir, capLines = LOG_CAP_LINES) {
  const file = path.join(bankDir, 'handoff-log.md');
  if (!fs.existsSync(file)) return;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  if (lines.length > capLines) fs.writeFileSync(file, lines.slice(lines.length - capLines).join('\n'));
}

function pruneStaleState(projectRoot, maxAgeMs = 24 * 60 * 60 * 1000) {
  try {
    const file = path.join(projectRoot, '.claude', 'elevate', 'state.json');
    if (!fs.existsSync(file)) return false;
    if (Date.now() - fs.statSync(file).mtimeMs > maxAgeMs) {
      fs.unlinkSync(file);
      return true;
    }
  } catch { /* fail-open */ }
  return false;
}

module.exports = { digestHandoff, appendWithCap, appendSnapshot, trimLog, pruneStaleState, LOG_CAP_LINES };
