// UI gate: a Claude Code hook. An agent may not change the interface before it has read the card, and
// may not add motion that is off the standard. A rule in a Markdown file was not enough: agents skipped it.
//
//   PreToolUse  Edit|Write|MultiEdit  a UI file: refused until the card was read in this session (or this
//                                     subagent); then refused for each added line of motion off the standard
//   PreToolUse  Bash|PowerShell       git commit with UI changes: the same; once read, the checklist, one time
//   PostToolUse Read                  of the card: remembered
//   SessionStart clear|compact        forgotten
//
// Config: ui-gate.json beside this file. Anything that goes wrong here lets the tool run.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const slash = (p) => String(p || '').replace(/\\/g, '/');
const native = (p) => { const s = slash(p).replace(/^["']|["']$/g, ''); return process.platform === 'win32' ? s.replace(/^\/([a-z])(?=\/|$)/i, (_, d) => d.toUpperCase() + ':') : s; };
const conf = () => JSON.parse(fs.readFileSync(path.join(HERE, 'ui-gate.json'), 'utf8'));
const stateDir = () => process.env.UI_GATE_STATE || path.join(os.tmpdir(), 'ui-gate');
const stateFile = (i) => path.join(stateDir(), (String(i.session_id || 'none') + (i.agent_id ? '-' + i.agent_id : '')).replace(/[^\w-]/g, '') + '.json');
const read = (i) => { try { return JSON.parse(fs.readFileSync(stateFile(i), 'utf8')); } catch { return {}; } };
const write = (i, s) => { fs.mkdirSync(stateDir(), { recursive: true }); fs.writeFileSync(stateFile(i), JSON.stringify(s)); };
const deny = (reason) => ({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } });
const say = (text) => ({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: text } });
const git = (cwd, a) => execFileSync('git', a, { cwd, encoding: 'utf8', timeout: 15000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 << 20 });

export function isUi(rel, c) {
  const f = slash(rel);
  if ((c.skip || []).some((s) => new RegExp(s).test(f))) return false;
  return (c.watch || []).some((s) => new RegExp(s).test(f));
}
const lines = (s) => String(s || '').replace(/\r\n/g, '\n').split('\n');
export function added(prev, next) {
  const have = new Map(); for (const l of lines(prev)) have.set(l.trim(), (have.get(l.trim()) || 0) + 1);
  const out = new Set(); lines(next).forEach((l, i) => { const k = l.trim(), n = have.get(k) || 0; if (n) have.set(k, n - 1); else if (k) out.add(i + 1); });
  return out;
}

export async function decide(inp, c = conf()) {
  const root = path.resolve(HERE, c.root || '../..'), card = path.resolve(root, c.card), tool = inp.tool_name, ti = inp.tool_input || {}, s = read(inp);
  const fresh = s.read === c.version;
  if (inp.hook_event_name === 'SessionStart') { if (/^(clear|compact)$/.test(inp.source || '')) write(inp, {}); return null; }
  if (inp.hook_event_name === 'PostToolUse') { if (tool === 'Read' && path.resolve(native(ti.file_path)) === card && !(ti.offset > 1) && !ti.limit) write(inp, { ...s, read: c.version }); return null; }
  if (inp.hook_event_name !== 'PreToolUse') return null;
  const first = (what) => deny(`${what} is part of the interface, and the interface card has not been read in this session. Read ${slash(card)} with the Read tool (the whole file), make the work follow it, then do this again.`);
  if (/^(Edit|Write|MultiEdit)$/.test(tool)) {
    const full = path.resolve(inp.cwd || '.', native(ti.file_path)), rel = slash(path.relative(root, full));
    if (rel.startsWith('..') || !isUi(rel, c)) return null;
    if (!fresh) return first(rel);
    let lint; try { ({ lintMotion: lint } = await import('./motion-lint.mjs')); } catch { return null; }
    const edits = tool === 'Write' ? [{ old: fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '', next: ti.content }] : (ti.edits || [ti]).map((e) => ({ old: e.old_string, next: e.new_string }));
    const bad = edits.flatMap((e) => lint(rel, e.next, c.motion || {}, added(e.old, e.next)));
    if (bad.length && c.motionBlock !== false) return deny('This motion is off the standard:\n' + bad.slice(0, 8).map((h) => `${h.rule} ${h.why}: ${h.text}`).join('\n') + '\nFix each line. If one must be different, say why on it (/* motion-ok: the reason */) and tell the user.');
    return null;
  }
  if (/^(Bash|PowerShell)$/.test(tool) && /\bgit\b[^\n;&|]*\bcommit\b/.test(ti.command || '')) {
    if (fresh && s.checklist) return null;
    try { git(root, ['rev-parse', '-q', '--verify', 'MERGE_HEAD']); return null; } catch { /* not a merge */ }
    const hit = (git(root, ['diff', 'HEAD', '--name-only']) + git(root, ['ls-files', '--others', '--exclude-standard'])).split('\n').filter(Boolean).find((f) => isUi(f, c));
    if (!hit) return null;
    if (!fresh) return first('This commit changes ' + hit + ', which');
    write(inp, { ...s, checklist: true });
    return say(`Before you report this interface work: go through "Before you show it" at the end of ${slash(card)}; look at screenshots of every state at 390 and 1440 px; tell the user each rule the work does not meet.`);
  }
  return null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { const out = await decide(JSON.parse(fs.readFileSync(0, 'utf8'))); if (out) process.stdout.write(JSON.stringify(out)); } catch { /* never blocks work by its own fault */ }
  process.exit(0);
}
