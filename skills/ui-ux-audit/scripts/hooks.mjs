// Installs the UI gate in a project's .claude (existing hooks stay) and tests it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson } from './lib/files.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const CMD = 'node "$CLAUDE_PROJECT_DIR/.claude/hooks/ui-gate.mjs"';
const PLAN = [['PreToolUse', 'Edit|Write|MultiEdit|Bash|PowerShell'], ['PostToolUse', 'Read'], ['SessionStart', 'clear|compact']];

export async function hooks(project, flags = {}) {
  if (!project || !fs.existsSync(project)) { console.log('no such project folder'); return false; }
  const root = path.resolve(project), file = path.join(root, '.claude', 'settings.json'), set = readJson(file, {}), hd = path.join(root, '.claude', 'hooks');
  set.hooks ||= {};
  const strip = () => { for (const e of Object.keys(set.hooks)) { set.hooks[e] = set.hooks[e].map((g) => ({ ...g, hooks: g.hooks.filter((h) => !/ui-gate\.mjs/.test(h.command || '')) })).filter((g) => g.hooks.length); if (!set.hooks[e].length) delete set.hooks[e]; } };
  strip();
  if (flags.remove) { writeJson(file, set); for (const f of ['ui-gate.mjs', 'ui-gate.json', 'motion-lint.mjs']) fs.rmSync(path.join(hd, f), { force: true }); console.log('gate removed'); return true; }
  const sdir = flags.standards && path.resolve(flags.standards); if (!sdir || !fs.existsSync(path.join(sdir, 'CARD.md'))) { console.log('--standards must be a folder with CARD.md (run: uxa standards)'); return false; }
  const card = path.relative(root, path.join(sdir, 'CARD.md')).replace(/\\/g, '/'); if (card.startsWith('..')) { console.log('the card must be inside the project, so that every agent can read it'); return false; }
  fs.mkdirSync(hd, { recursive: true });
  fs.copyFileSync(path.join(here, '..', 'hooks', 'ui-gate.mjs'), path.join(hd, 'ui-gate.mjs'));
  fs.copyFileSync(path.join(here, 'motion-lint.mjs'), path.join(hd, 'motion-lint.mjs'));
  const version = /\(v([\d.]+)\)/.exec(fs.readFileSync(path.join(sdir, 'CARD.md'), 'utf8'))?.[1] || '1.0', old = readJson(path.join(hd, 'ui-gate.json'), {});
  writeJson(path.join(hd, 'ui-gate.json'), { root: '../..', watch: ['\\.(tsx|jsx|vue|svelte|astro|css|scss|less|html)$'], skip: ['(^|/)(node_modules|dist|build|tests?|docs|email)/', '\\.(test|spec|stories)\\.'], motion: {}, motionBlock: true, ...old, card, version });
  for (const [ev, matcher] of PLAN) (set.hooks[ev] ||= []).push({ matcher, hooks: [{ type: 'command', command: CMD, timeout: 20 }] });
  writeJson(file, set);
  const ok = await testGate(root); console.log(ok ? `gate on: ${card} must be read before interface edits` : 'gate test FAILED'); return ok;
}

export async function testGate(root) {
  const state = fs.mkdtempSync(path.join(os.tmpdir(), 'ui-gate-test-')); process.env.UI_GATE_STATE = state;
  const hd = path.join(root, '.claude', 'hooks'), { decide } = await import('file:///' + path.join(hd, 'ui-gate.mjs').replace(/\\/g, '/') + '?t=' + Date.now()), c = readJson(path.join(hd, 'ui-gate.json'));
  const pre = (f, extra = {}, who = 'a') => decide({ hook_event_name: 'PreToolUse', session_id: 's', agent_id: who, cwd: root, tool_name: 'Edit', tool_input: { file_path: path.join(root, f), old_string: 'a', new_string: 'b', ...extra } }, c);
  const card = path.resolve(root, c.card), readCard = (who = 'a', extra = {}) => decide({ hook_event_name: 'PostToolUse', session_id: 's', agent_id: who, tool_name: 'Read', tool_input: { file_path: card, ...extra } }, c);
  const no = (r) => r?.hookSpecificOutput?.permissionDecision === 'deny', res = [];
  const t = async (name, f) => { let ok = false; try { ok = !!(await f()); } catch (e) { name += ' ' + e.message; } res.push(ok); if (!ok) console.log('x ' + name); };
  await t('refuses before the card is read', async () => no(await pre('src/x.tsx')));
  await t('lets other files through', async () => !(await pre('src/x.sql')));
  await t('a part of the card does not count', async () => { await readCard('a', { limit: 5 }); return no(await pre('src/x.tsx')); });
  await t('lets it through after the card', async () => { await readCard(); return !(await pre('src/x.tsx')); });
  await t('a subagent reads for itself', async () => no(await pre('src/x.tsx', {}, 'b')));
  await t('refuses motion off the standard', async () => no(await pre('src/x.css', { new_string: '.a{transition: all 333ms cubic-bezier(.2,1.6,.4,1)}' })));
  await t('allows a stated exception', async () => !(await pre('src/x.css', { new_string: '.a{transition: width .2s} /* motion-ok: meter fill */' })));
  await t('old lines are not held against an edit', async () => !(await pre('src/x.css', { old_string: '.a{transition: all 1s}', new_string: '.a{transition: all 1s}\n.b{color:red}' })));
  await t('asks again after a compact', async () => { await decide({ hook_event_name: 'SessionStart', session_id: 's', agent_id: 'a', source: 'compact' }, c); return no(await pre('src/x.tsx')); });
  await t('asks again when the version rises', async () => { await readCard(); return no(await decide({ hook_event_name: 'PreToolUse', session_id: 's', agent_id: 'a', cwd: root, tool_name: 'Edit', tool_input: { file_path: path.join(root, 'src/x.tsx'), old_string: 'a', new_string: 'b' } }, { ...c, version: '99' })); });
  await t('never breaks on bad input', async () => { await decide({ hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: {} }, c); return true; });
  fs.rmSync(state, { recursive: true, force: true }); delete process.env.UI_GATE_STATE;
  console.log(`gate test: ${res.filter(Boolean).length} of ${res.length}`);
  return res.every(Boolean);
}
