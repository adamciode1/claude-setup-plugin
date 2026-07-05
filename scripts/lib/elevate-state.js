'use strict';
// Read/write the per-project loop/gate state (.claude/elevate/state.json — spec §9.1).
// Lib when required; CLI when executed: node elevate-state.js <projectRoot> <cmd> [args]
const fs = require('node:fs');
const path = require('node:path');

const EMPTY = { version: 1, taskInProgress: false, task: null, blockCount: 0, lastVerify: null };

function stateFile(root) {
  return path.join(root, '.claude', 'elevate', 'state.json');
}

function readState(root) {
  try {
    return { ...EMPTY, ...JSON.parse(fs.readFileSync(stateFile(root), 'utf8')) };
  } catch {
    return { ...EMPTY };
  }
}

function writeState(root, state) {
  const file = stateFile(root);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, file);
  return state;
}

function startTask(root, desc) {
  const s = readState(root);
  s.taskInProgress = true;
  s.task = String(desc || 'task');
  s.blockCount = 0;
  return writeState(root, s);
}

function endTask(root) {
  const s = readState(root);
  s.taskInProgress = false;
  s.task = null;
  s.blockCount = 0;
  return writeState(root, s);
}

function recordVerify(root, results, gitHead) {
  const s = readState(root);
  s.lastVerify = { at: new Date().toISOString(), gitHead: gitHead || null, results };
  if (Object.values(results).length && Object.values(results).every((r) => r.exit === 0)) {
    s.blockCount = 0;
  }
  return writeState(root, s);
}

if (require.main === module) {
  const [root, cmd, ...rest] = process.argv.slice(2);
  const commands = {
    'start-task': () => startTask(root, rest.join(' ')),
    'end-task': () => endTask(root),
    get: () => readState(root)
  };
  if (!root || !commands[cmd]) {
    console.error('usage: node elevate-state.js <projectRoot> start-task <desc> | end-task | get');
    process.exit(1);
  }
  console.log(JSON.stringify(commands[cmd](), null, 2));
} else {
  module.exports = { readState, writeState, startTask, endTask, recordVerify, EMPTY, stateFile };
}
