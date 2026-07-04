'use strict';
// CI gate: validates plugin manifests, hooks wiring, and skill/agent frontmatter.
// Enforces spec §12 description budgets and §10 Windows-portability rules.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.env.ELEVATE_VALIDATE_ROOT
  ? path.resolve(process.env.ELEVATE_VALIDATE_ROOT)
  : path.resolve(__dirname, '..');

const errors = [];
const warnings = [];
const fail = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

function readJson(rel) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    fail(`${rel}: invalid JSON — ${e.message}`);
    return null;
  }
}

function parseFrontmatter(file) {
  // Normalize CRLF: Windows autocrlf checkouts hand us \r\n, which would break the line regex.
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (!text.startsWith('---')) return null;
  const end = text.indexOf('\n---', 3);
  if (end === -1) return null;
  const fm = {};
  for (const line of text.slice(3, end).split('\n')) {
    const m = line.match(/^([A-Za-z][A-Za-z-]*):\s*(.*)$/);
    if (m) fm[m[1]] = m[2].trim();
  }
  return fm;
}

function checkPluginManifest() {
  const m = readJson('.claude-plugin/plugin.json');
  if (!m) return fail('.claude-plugin/plugin.json missing or invalid');
  for (const key of ['name', 'description', 'version']) {
    if (!m[key]) fail(`plugin.json: "${key}" is required`);
  }
}

function checkMarketplace() {
  const m = readJson('.claude-plugin/marketplace.json');
  if (!m) return fail('.claude-plugin/marketplace.json missing or invalid');
  if (!Array.isArray(m.plugins) || m.plugins.length === 0) fail('marketplace.json: non-empty plugins[] required');
}

function checkHooks() {
  if (!fs.existsSync(path.join(ROOT, 'hooks', 'hooks.json'))) return; // hooks land in Chunk 2
  const cfg = readJson('hooks/hooks.json');
  if (!cfg || typeof cfg.hooks !== 'object') return fail('hooks.json: top-level "hooks" object required');
  for (const [event, entries] of Object.entries(cfg.hooks)) {
    if (!Array.isArray(entries)) { fail(`hooks.json ${event}: must be an array`); continue; }
    for (const entry of entries) {
      for (const hook of entry.hooks || []) {
        if (hook.type !== 'command' || hook.command !== 'node' || !Array.isArray(hook.args)) {
          fail(`hooks.json ${event}: hooks must be exec-form node+args (Windows portability, spec §10)`);
          continue;
        }
        const first = String(hook.args[0] || '');
        if (first.includes('\\')) fail(`hooks.json ${event}: backslash in script path — use forward slashes`);
        const rel = first.replace('${CLAUDE_PLUGIN_ROOT}/', '');
        if (!fs.existsSync(path.join(ROOT, rel))) fail(`hooks.json ${event}: script not found — ${rel}`);
        if (typeof hook.timeout !== 'number') warn(`hooks.json ${event}: set an explicit timeout`);
      }
    }
  }
}

function checkSkills() {
  const dir = path.join(ROOT, 'skills');
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const skillFile = path.join(dir, name, 'SKILL.md');
    if (!fs.statSync(path.join(dir, name)).isDirectory()) continue;
    if (!fs.existsSync(skillFile)) { fail(`skills/${name}: SKILL.md missing`); continue; }
    const fm = parseFrontmatter(skillFile);
    if (!fm) { fail(`skills/${name}: missing or unparseable frontmatter`); continue; }
    if (!fm.description) { fail(`skills/${name}: description required`); continue; }
    const hidden = fm['disable-model-invocation'] === 'true';
    if (!hidden && fm.description.length > 400) {
      fail(`skills/${name}: model-visible description over 400 chars (spec §12 budget)`);
    }
  }
}

function checkAgents() {
  const dir = path.join(ROOT, 'agents');
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const fm = parseFrontmatter(path.join(dir, name));
    if (!fm || !fm.name || !fm.description) fail(`agents/${name}: frontmatter needs name + description`);
  }
}

checkPluginManifest();
checkMarketplace();
checkHooks();
checkSkills();
checkAgents();

for (const w of warnings) console.log(`WARN  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
console.log(errors.length ? `validate-repo: FAIL (${errors.length} errors)` : 'validate-repo: OK');
process.exit(errors.length ? 1 : 0);
