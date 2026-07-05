'use strict';
// Local usage telemetry (spec §11 P7): project-local JSONL, no network, fail-silent.
// Sink: <project>/.claude/elevate/usage.jsonl (gitignored with the rest of elevate/).
const fs = require('node:fs');
const path = require('node:path');

const CAP_LINES = 1000;

function usageFile(root) {
  return path.join(root, '.claude', 'elevate', 'usage.jsonl');
}

function record(root, event) {
  try {
    const file = usageFile(root);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), event })}\n`);
    const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
    if (lines.length > CAP_LINES) {
      fs.writeFileSync(file, `${lines.slice(lines.length - CAP_LINES).join('\n')}\n`);
    }
  } catch { /* telemetry must never throw */ }
}

function readCounts(root, days = 14) {
  try {
    const cutoff = Date.now() - days * 864e5;
    const counts = {};
    for (const line of fs.readFileSync(usageFile(root), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        const e = JSON.parse(line);
        if (Date.parse(e.at) >= cutoff) counts[e.event] = (counts[e.event] || 0) + 1;
      } catch { /* skip corrupt line */ }
    }
    return counts;
  } catch {
    return {};
  }
}

module.exports = { record, readCounts, usageFile, CAP_LINES };
