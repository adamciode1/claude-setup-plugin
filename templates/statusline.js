'use strict';
// elevate statusline — optional, GENERATED copy to <project>/.claude/hooks/statusline.js.
// Reads Claude Code's statusline JSON on stdin, prints one line. Never throws.
// elevate:template-version 0.3.0
const fs = require('node:fs');
const path = require('node:path');

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function findRoot(startDir) {
  let dir = path.resolve(startDir);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.claude', 'elevate.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function render(input) {
  const parts = [];
  const model = input.model && (input.model.display_name || input.model);
  if (model) parts.push(String(model));
  if (input.tokens_used != null && input.tokens_limit) {
    parts.push(`ctx ${Math.round((input.tokens_used / input.tokens_limit) * 100)}%`);
  }
  if (input.cost_usd != null) parts.push(`$${Number(input.cost_usd).toFixed(2)}`);
  const root = input.cwd ? findRoot(input.cwd) : null;
  if (root) {
    const state = readJson(path.join(root, '.claude', 'elevate', 'state.json'));
    if (state && state.taskInProgress && state.task) parts.push(`task: ${state.task}`);
  }
  return parts.length ? `[elevate] ${parts.join(' | ')}` : '[elevate]';
}

let input = {};
try { input = JSON.parse(fs.readFileSync(0, 'utf8')) || {}; } catch { /* fail-open */ }
try { process.stdout.write(render(input)); } catch { process.stdout.write('[elevate]'); }
process.exit(0);
