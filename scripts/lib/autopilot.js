'use strict';
// Autopilot run-state + deterministic cap enforcement (spec §9.3, §14). Run info lives in
// state.json under `autopilot`; reuses elevate-state.js as the single writer. No LLM judgment.
const st = require('./elevate-state.js');

function readRun(root) {
  return st.readState(root).autopilot || null;
}

function startRun(root, maxIterations, maxMinutes) {
  const s = st.readState(root);
  s.autopilot = {
    running: true,
    startedAt: new Date().toISOString(),
    iteration: 0,
    maxIterations: Number(maxIterations) || 10,
    maxMinutes: Number(maxMinutes) || 120,
    cancelRequested: false
  };
  st.writeState(root, s);
  return s.autopilot;
}

function tick(root) {
  const s = st.readState(root);
  if (!s.autopilot) return null;
  s.autopilot.iteration += 1;
  st.writeState(root, s);
  return s.autopilot;
}

function requestCancel(root) {
  const s = st.readState(root);
  if (!s.autopilot) return null;
  s.autopilot.cancelRequested = true;
  st.writeState(root, s);
  return s.autopilot;
}

function endRun(root) {
  const s = st.readState(root);
  if (s.autopilot) s.autopilot.running = false;
  st.writeState(root, s);
  return s.autopilot || null;
}

function shouldContinue(auto, now = Date.now()) {
  if (!auto || !auto.running) return { go: false, reason: 'not running' };
  if (auto.cancelRequested) return { go: false, reason: 'cancel requested' };
  if ((auto.iteration || 0) >= auto.maxIterations) {
    return { go: false, reason: `max iterations (${auto.maxIterations}) reached` };
  }
  const elapsedMin = (now - Date.parse(auto.startedAt)) / 60000;
  if (elapsedMin >= auto.maxMinutes) return { go: false, reason: `time cap (${auto.maxMinutes}m) reached` };
  return { go: true, reason: 'ok' };
}

if (require.main === module) {
  const [root, cmd, ...rest] = process.argv.slice(2);
  const cmds = {
    start: () => startRun(root, rest[0], rest[1]),
    tick: () => tick(root),
    cancel: () => requestCancel(root),
    end: () => endRun(root),
    status: () => readRun(root),
    check: () => shouldContinue(readRun(root))
  };
  if (!root || !cmds[cmd]) {
    console.error('usage: node autopilot.js <root> start <maxIter> <maxMin>|tick|cancel|end|status|check');
    process.exit(1);
  }
  console.log(JSON.stringify(cmds[cmd](), null, 2));
} else {
  module.exports = { startRun, tick, requestCancel, endRun, readRun, shouldContinue };
}
