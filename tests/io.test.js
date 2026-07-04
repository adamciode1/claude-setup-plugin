'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const io = require('../scripts/lib/io.js');

test('log writes under CLAUDE_PLUGIN_DATA/logs and never throws', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-io-'));
  process.env.CLAUDE_PLUGIN_DATA = tmp;
  io.log('hello-from-test');
  const logFile = path.join(tmp, 'logs', 'elevate.log');
  assert.ok(fs.existsSync(logFile), 'log file exists');
  assert.match(fs.readFileSync(logFile, 'utf8'), /hello-from-test/);
  delete process.env.CLAUDE_PLUGIN_DATA;
});

test('logDir falls back to os tmpdir when CLAUDE_PLUGIN_DATA unset', () => {
  delete process.env.CLAUDE_PLUGIN_DATA;
  assert.ok(io.logDir().startsWith(os.tmpdir()));
});
