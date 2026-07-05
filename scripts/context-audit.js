'use strict';
// Deterministic context-footprint counter for /elevate:context-audit.
// Usage: node context-audit.js [projectRoot] — prints one JSON object, always exits 0.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || process.cwd());

function lineCount(file) {
  try { return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n').length; }
  catch { return 0; }
}

function dirEntries(dir) {
  try { return fs.readdirSync(dir); } catch { return []; }
}

const claudeMdLines = lineCount(path.join(root, 'CLAUDE.md'));
const bank = path.join(root, '.claude', 'memory');
const memory = {};
for (const f of dirEntries(bank)) memory[f] = lineCount(path.join(bank, f));

let mcpServers = 0;
try {
  const mcp = JSON.parse(fs.readFileSync(path.join(root, '.mcp.json'), 'utf8'));
  mcpServers = Object.keys(mcp.mcpServers || {}).length;
} catch { /* none */ }

const report = {
  root,
  claudeMd: { lines: claudeMdLines, overBudget: claudeMdLines > 100 },
  memory,
  projectSkills: dirEntries(path.join(root, '.claude', 'skills')).length,
  rulesFiles: dirEntries(path.join(root, '.claude', 'rules')).length,
  mcpServers,
  settingsBytes: (() => { try { return fs.statSync(path.join(root, '.claude', 'settings.json')).size; } catch { return 0; } })()
};

console.log(JSON.stringify(report, null, 2));
