'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const WF = path.join(__dirname, '..', 'templates', 'ci', 'claude-review.yml');

test('workflow references the official action and PR trigger', () => {
  const y = fs.readFileSync(WF, 'utf8');
  assert.match(y, /anthropics\/claude-code-action/);
  assert.match(y, /pull_request/);
  assert.match(y, /ANTHROPIC_API_KEY/);
});

test('workflow uses spaces, not tabs (YAML forbids tabs)', () => {
  const y = fs.readFileSync(WF, 'utf8');
  assert.ok(!y.includes('\t'), 'no tab characters allowed in YAML');
});
