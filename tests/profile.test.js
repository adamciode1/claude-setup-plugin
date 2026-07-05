'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const pf = require('../scripts/lib/profile.js');

function dir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-pf-')); }

test('addPreference persists and read returns it', () => {
  const d = dir();
  pf.addPreference(d, 'commits', 'conventional');
  assert.strictEqual(pf.read(d).preferences.commits, 'conventional');
});

test('missing profile reads as the empty default', () => {
  assert.deepStrictEqual(pf.read(dir()), { version: 1, preferences: {}, updatedAt: null });
});

test('corrupt profile degrades to the empty default', () => {
  const d = dir();
  fs.writeFileSync(path.join(d, 'profile.json'), '{broken');
  assert.deepStrictEqual(pf.read(d), { version: 1, preferences: {}, updatedAt: null });
});
