'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ap = require('../scripts/lib/autopilot.js');

function root() { return fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-ap-')); }

test('start/tick/status round-trip through state.json', () => {
  const r = root();
  const a = ap.startRun(r, 3, 60);
  assert.strictEqual(a.running, true);
  assert.strictEqual(a.iteration, 0);
  assert.strictEqual(a.maxIterations, 3);
  assert.strictEqual(ap.tick(r).iteration, 1);
  assert.strictEqual(ap.readRun(r).iteration, 1);
});

test('shouldContinue stops at the iteration cap', () => {
  const now = Date.now();
  const auto = { running: true, startedAt: new Date(now).toISOString(), iteration: 3, maxIterations: 3, maxMinutes: 120, cancelRequested: false };
  assert.strictEqual(ap.shouldContinue(auto, now).go, false);
  assert.match(ap.shouldContinue(auto, now).reason, /max iterations/);
});

test('shouldContinue stops at the wall-clock cap', () => {
  const start = Date.now() - 3 * 3600 * 1000; // 3h ago
  const auto = { running: true, startedAt: new Date(start).toISOString(), iteration: 0, maxIterations: 10, maxMinutes: 120, cancelRequested: false };
  const res = ap.shouldContinue(auto, Date.now());
  assert.strictEqual(res.go, false);
  assert.match(res.reason, /time cap/);
});

test('cancel and not-running both stop the loop', () => {
  const r = root();
  ap.startRun(r, 10, 120);
  ap.requestCancel(r);
  assert.strictEqual(ap.shouldContinue(ap.readRun(r)).go, false);
  ap.endRun(r);
  assert.strictEqual(ap.shouldContinue(ap.readRun(r)).go, false);
  assert.match(ap.shouldContinue(ap.readRun(r)).reason, /not running/);
});
