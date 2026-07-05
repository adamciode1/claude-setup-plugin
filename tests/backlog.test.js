'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const bl = require('../scripts/lib/backlog.js');

function makeBacklog(body) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-bl-'));
  fs.writeFileSync(path.join(root, 'BACKLOG.md'), body);
  return root;
}

test('parse classifies open/done/failed and is CRLF-safe', () => {
  const root = makeBacklog('# Backlog\r\n\r\n- [ ] one\r\n- [x] two\r\n- [!] three — nope\r\n');
  const items = bl.parse(root);
  assert.strictEqual(items.length, 3);
  assert.deepStrictEqual(items.map((i) => i.status), ['open', 'done', 'failed']);
  assert.strictEqual(items[0].text, 'one');
});

test('parse on missing file returns []', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'elevate-bl0-'));
  assert.deepStrictEqual(bl.parse(root), []);
});

test('nextOpen returns the first open item, null when none', () => {
  const root = makeBacklog('- [x] done\n- [ ] do me\n- [ ] later\n');
  assert.strictEqual(bl.nextOpen(root).text, 'do me');
  const cleared = makeBacklog('- [x] a\n- [!] b\n');
  assert.strictEqual(bl.nextOpen(cleared), null);
});

test('markDone and markFailed rewrite the right item and preserve others', () => {
  const root = makeBacklog('- [ ] alpha\n- [ ] beta\n');
  assert.strictEqual(bl.markDone(root, 0), true);
  assert.strictEqual(bl.markFailed(root, 1, 'broke  the\nbuild'), true);
  const items = bl.parse(root);
  assert.strictEqual(items[0].status, 'done');
  assert.strictEqual(items[1].status, 'failed');
  assert.match(fs.readFileSync(path.join(root, 'BACKLOG.md'), 'utf8'), /beta — broke the build/);
});
