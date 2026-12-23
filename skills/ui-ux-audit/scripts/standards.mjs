// Writes the project's standards from rules.json + standard.json (what this product decided).
//   UX-STANDARD.md   how it behaves
//   UI-STANDARD.md   how it looks and moves (motion is a part of it)
//   CARD.md          the one page agents must read before they change the interface
import fs from 'node:fs';
import path from 'node:path';
import { readJson, loadConfig, writeJson } from './lib/files.mjs';

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const list = (a) => (a || []).map((x) => `- ${x}`).join('\n');

export const EMPTY = {
  version: '1.0', product: '', audience: '', authority: ['what the user says now', 'this standard', 'older guides'],
  preserve: [], // { what, source } looks, mechanics and tone that must not change
  glossary: [], // { use, not, means }
  tasks: [], // { name, who, steps_today, steps_goal }
  places: [], // { name, kind: "place|tool|dialog", job }
  states: [], // { where, loading, empty, error, many }
  volume: [], // { what, where, ceiling, answer } each collection: its real ceiling and what it shows at volume
  tensions: [], // { tension, answer }
  surfaces: [], text: [], colors: [], type: [], space: [], radii: [], heights: [], layers: [], // { token, value, use }
  components: [], // { name, use, not }
  motion: { tokens: [], moments: [], still: [] }, // { token, value, use } / { moment, answer } / "what stays still: why"
  checks: [], // commands to run before showing work
};

export function standards(dir, flags = {}) {
  const cfg = loadConfig(dir), rules = readJson(path.join(dir, 'rules.json')), file = path.join(dir, 'standard.json');
  if (!fs.existsSync(file)) { writeJson(file, { ...EMPTY, product: cfg.name }); console.log(`made ${file}: fill it from the audit, then run again`); return; }
  const s = { ...EMPTY, ...readJson(file) }, out = flags.to ? path.resolve(flags.to) : path.join(dir, 'standards'); fs.mkdirSync(out, { recursive: true });
  const live = rules.rules.filter((r) => r.status !== 'dropped'), dropped = rules.rules.filter((r) => r.status === 'dropped');
  const problems = [];
  for (const r of rules.rules) { if (r.status === 'dropped' && !r.reason) problems.push(`${r.id} is dropped without a reason`); if (r.status === 'changed' && !r.reason) problems.push(`${r.id} is changed without a reason`); if (!r.test) problems.push(`${r.id} has no test`); }
  for (const k of ['preserve', 'glossary', 'tasks', 'places', 'volume', 'surfaces', 'text', 'colors', 'type', 'components', 'checks']) if (!s[k].length) problems.push(`standard.json: ${k} is empty`);
  for (const k of ['tokens', 'moments', 'still']) if (!s.motion[k]?.length) problems.push(`standard.json: motion.${k} is empty`);
  if (problems.length) { for (const p of problems) console.log('x ' + p); if (!flags.draft) { console.log('not written (use --draft to write anyway)'); process.exitCode = 1; return; } }
  const head = (t, w) => `# ${s.product} ${t} (v${s.version})\n\n> **Read this whole file before you design, build or change ${w}.**\n>\n> Order of authority: ${s.authority.join(' → ')}.\n`;
  const table = (cols, rows) => rows.length ? `| ${cols.map((c) => c[0]).join(' | ')} |\n|${cols.map(() => '---').join('|')}|\n${rows.map((r) => `| ${cols.map((c) => cell(typeof c[1] === 'function' ? c[1](r) : r[c[1]])).join(' | ')} |`).join('\n')}\n` : '_None yet._\n';
  const ruleTable = (std, areas) => areas.map((a) => { const l = live.filter((r) => r.std === std && r.area === a); return l.length ? `### ${rules.areas[a] || a}\n\n${table([['', 'id'], ['Rule', (r) => `${r.rule}${r.status === 'changed' ? ` _(ours: ${r.reason})_` : ''}`], ['Test', 'test']], l)}` : ''; }).filter(Boolean).join('\n');
  const uxAreas = [...new Set(live.filter((r) => r.std === 'ux').map((r) => r.area))], uiAreas = [...new Set(live.filter((r) => r.std === 'ui' && r.area !== 'motion').map((r) => r.area))];
  const notAdopted = (std) => { const l = dropped.filter((r) => r.std === std); return l.length ? `\n## Not adopted\n\n${table([['', 'id'], ['Rule', 'rule'], ['Why not', 'reason']], l)}` : ''; };

  const ux = [head('UX Standard', 'any screen, menu, dialog, message or word'),
    `How ${s.product} behaves. How it looks and moves is in [UI-STANDARD.md](UI-STANDARD.md).${s.audience ? `\n\n**Who it is for.** ${s.audience}` : ''}`,
    `## 1. What must not change\n\nBetter UX is clearer, faster and safer. It never replaces these.\n\n${table([['Keep', 'what'], ['Where it is decided', 'source']], s.preserve)}`,
    `## 2. Words\n\n${table([['Say', 'use'], ['Never', 'not'], ['It means', 'means']], s.glossary)}`,
    `## 3. The top tasks\n\n${table([['Task', 'name'], ['Who', 'who'], ['Steps today', 'steps_today'], ['Goal', 'steps_goal']], s.tasks)}`,
    `## 4. The places\n\n${table([['Place', 'name'], ['Kind', 'kind'], ['Its one job', 'job']], s.places)}`,
    s.states.length ? `## 5. States\n\n${table([['Where', 'where'], ['Loading', 'loading'], ['Empty', 'empty'], ['Error', 'error'], ['Many', 'many']], s.states)}` : '',
    `## 5b. At volume

What if there were 100? Each collection, the most it can really hold, and what it shows then. A new screen names its collections and their ceilings before it is built.

${table([['Collection', 'what'], ['Where', 'where'], ['Ceiling', 'ceiling'], ['At volume', 'answer']], s.volume)}`,
    s.tensions.length ? `## 6. Decisions where good rules disagree\n\n${table([['The two sides', 'tension'], ['Our answer', 'answer']], s.tensions)}` : '',
    `## 7. Rules\n\n${ruleTable('ux', uxAreas)}`,
    `## 8. Before you show UX work\n\n**Before you build:** look at the screen today in every state · name each collection and its ceiling: what if there were 100? · is this already somewhere (one home)? · count the controls before and after · write the words first.\n\n**On the screen:** never color only · every state drawn · keyboard in, through and back · nothing moves by itself · errors have a next step · drafts survive.\n\n**Check:**\n${list(s.checks)}\n\nThen say which rules the work does not meet.`,
    notAdopted('ux')].filter(Boolean).join('\n\n');
  const tok = [['Token', 'token'], ['Value', 'value'], ['For', 'use']];
  const ui = [head('UI Standard', 'anything that is seen: layout, color, type, components, motion'),
    `How ${s.product} looks and moves. How it behaves is in [UX-STANDARD.md](UX-STANDARD.md).`,
    `## 1. What must not change\n\n${table([['Keep', 'what'], ['Where it is decided', 'source']], s.preserve)}`,
    `## 2. Tokens\n\n### Surfaces\n\n${table(tok, s.surfaces)}\n### Text\n\n${table(tok, s.text)}\n### Colors\n\n${table(tok, s.colors)}\n### Type\n\n${table(tok, s.type)}\n### Space\n\n${table(tok, s.space)}\n### Radii, heights, layers\n\n${table(tok, [...s.radii, ...s.heights, ...s.layers])}`,
    `## 3. Components\n\n${table([['Component', 'name'], ['Use it for', 'use'], ['Not for', 'not']], s.components)}`,
    `## 4. Rules\n\n${ruleTable('ui', uiAreas)}`,
    `## 5. Motion\n\nThe feel: **things have weight** (start from rest, settle, never pass their place) and **quiet** (one thing, a short way, mostly a fade). If people notice the animation and not the result, it is too much.\n\n### May it move?\n\nOnly to show the cause, keep your place, say it worked, or show that work goes on.\n\n### Tokens\n\n${table(tok, s.motion.tokens)}\n### What each moment does\n\n${table([['Moment', 'moment'], ['Answer', 'answer']], s.motion.moments)}\n### What stays still\n\n${list(s.motion.still)}\n\n### Motion rules\n\n${ruleTable('ui', ['motion'])}\n### Before you show motion\n\n1. Say its job in one sentence.\n2. Tokens only; the lint passes.\n3. Look at it as frames, at real speed, and 4 times slower.\n4. Press twice fast, press again half way, Escape half way.\n5. Reduced motion: the same screen, at once.\n6. Refresh the data during it: it does not play again.\n7. A real exception says why on its line: \`/* motion-ok: the reason */\`.`,
    `## 6. Before you show UI work\n\n${list(s.checks)}\n- Screenshots of every state, every theme, at 390 and 1440 px, and look at them. A passing test is not a look.\n- Say which rules the work does not meet.`,
    notAdopted('ui')].join('\n\n');
  const card = `# ${s.product} interface card (v${s.version})\n\nThe short form of UX-STANDARD.md and UI-STANDARD.md. Read it whole before you change the interface. When the user says otherwise, the user wins.\n\n**Keep:** ${s.preserve.map((p) => p.what).join(' · ')}\n\n**Words:** ${s.glossary.map((g) => `${g.use}${g.not ? ` (not ${g.not})` : ''}`).join(' · ')}\n\n**P0 and P1 rules**\n\n${live.filter((r) => /P0|P1/.test(r.sev)).map((r) => `- **${r.id}** ${r.rule}`).join('\n')}\n\n**Motion:** ${s.motion.tokens.map((t) => `${t.token} ${t.value}`).join(' · ')}. Stays still: ${s.motion.still.join('; ')}\n\n**At volume:** ${s.volume.map((v) => `${v.what} (${v.ceiling}): ${v.answer}`).join(' · ')}

**Before you show it:** ${s.checks.join(' · ')} · look at screenshots of every state, and of each collection at its ceiling, at 390 and 1440 px · name the rules it does not meet.\n`;
  fs.writeFileSync(path.join(out, 'UX-STANDARD.md'), ux + '\n'); fs.writeFileSync(path.join(out, 'UI-STANDARD.md'), ui + '\n'); fs.writeFileSync(path.join(out, 'CARD.md'), card);
  console.log(`wrote UX-STANDARD.md (${live.filter((r) => r.std === 'ux').length} rules), UI-STANDARD.md (${live.filter((r) => r.std === 'ui' && r.area !== 'motion').length} + ${live.filter((r) => r.area === 'motion').length} motion rules) and CARD.md to ${out}; ${dropped.length} rules not adopted`);
}
