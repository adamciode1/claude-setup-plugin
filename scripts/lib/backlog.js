'use strict';
// BACKLOG.md parser/mutator for /elevate:autopilot (spec §9.3). Zero-dep, CRLF-safe.
// Lib when required; CLI: node backlog.js <projectRoot> list|next|done <i>|fail <i> <note...>
const fs = require('node:fs');
const path = require('node:path');

const STATUS = { ' ': 'open', x: 'done', X: 'done', '!': 'failed' };
const MARK = { open: ' ', done: 'x', failed: '!' };
const LINE_RE = /^(\s*[-*] )\[([ xX!])\] (.*)$/;

function backlogFile(root) {
  return path.join(root, 'BACKLOG.md');
}

function readLines(root) {
  try {
    return fs.readFileSync(backlogFile(root), 'utf8').replace(/\r\n/g, '\n').split('\n');
  } catch {
    return null;
  }
}

function parse(root) {
  const lines = readLines(root);
  if (!lines) return [];
  const items = [];
  lines.forEach((line, lineNo) => {
    const m = line.match(LINE_RE);
    if (m) items.push({ index: items.length, lineNo, status: STATUS[m[2]] || 'open', text: m[3].trim() });
  });
  return items;
}

function nextOpen(root) {
  return parse(root).find((it) => it.status === 'open') || null;
}

function setStatus(root, index, status, note) {
  const lines = readLines(root);
  if (!lines) return false;
  const item = parse(root)[index];
  if (!item) return false;
  const m = lines[item.lineNo].match(LINE_RE);
  let rebuilt = `${m[1]}[${MARK[status]}] ${m[3].trim()}`;
  if (status === 'failed' && note) rebuilt += ` — ${String(note).replace(/\s+/g, ' ').trim()}`;
  lines[item.lineNo] = rebuilt;
  fs.writeFileSync(backlogFile(root), lines.join('\n'));
  return true;
}

function markDone(root, index) { return setStatus(root, index, 'done'); }
function markFailed(root, index, note) { return setStatus(root, index, 'failed', note); }

if (require.main === module) {
  const [root, cmd, ...rest] = process.argv.slice(2);
  const cmds = {
    list: () => JSON.stringify(parse(root), null, 2),
    next: () => JSON.stringify(nextOpen(root)),
    done: () => String(markDone(root, Number(rest[0]))),
    fail: () => String(markFailed(root, Number(rest[0]), rest.slice(1).join(' ')))
  };
  if (!root || !cmds[cmd]) {
    console.error('usage: node backlog.js <root> list|next|done <i>|fail <i> <note>');
    process.exit(1);
  }
  console.log(cmds[cmd]());
} else {
  module.exports = { parse, nextOpen, markDone, markFailed, backlogFile };
}
