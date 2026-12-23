// Inventory: one row for every page, surface and control, from the crawl, plus the source controls nobody
// reached. Verdicts and findings are checked against it, so "audited everything" is a fact.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { listJson, loadConfig, readJson, writeJson, slug } from './lib/files.mjs';

const sha = (s) => createHash('sha1').update(s).digest('hex').slice(0, 6);
const norm = (s) => String(s || '').replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 60);

export function build(dir) {
  loadConfig(dir);
  const recs = listJson(path.join(dir, 'crawl')), rows = new Map();
  const put = (id, row, rec) => {
    const r = rows.get(id) || { id, ...row, seen: [], count: 0 };
    r.count++;
    const k = `${rec.role}/${rec.routeName || rec.route}/${rec.view}`;
    if (!r.seen.includes(k)) r.seen.push(k);
    rows.set(id, r);
  };
  // a control in the same place on most pages of a role belongs to the shell
  const shell = new Map(), pagesOf = new Map();
  const shellKey = (rec, u) => [rec.role, u.role, norm(u.name), u.href || ''].join('|');
  for (const rec of recs) {
    pagesOf.set(rec.role, (pagesOf.get(rec.role) || new Set()).add(rec.route));
    for (const u of rec.units) if (u.surface === 'page') shell.set(shellKey(rec, u), (shell.get(shellKey(rec, u)) || new Set()).add(rec.route));
  }
  const inShell = (rec, u) => { const n = (shell.get(shellKey(rec, u)) || new Set()).size, all = pagesOf.get(rec.role).size; return all > 2 && n >= Math.max(3, all * 0.6); };
  for (const rec of recs) {
    const page = slug(rec.routeName || rec.route), here = `${rec.role}: ${rec.routeName || rec.route}`;
    put('P-' + sha(rec.role + page), { type: 'page', where: here, name: rec.facts?.title || rec.route, failed: rec.failed, shot: rec.shots?.[0] }, rec);
    for (const s of rec.surfaces) put('S-' + sha(rec.role + page + norm(s.opener) + s.role), { type: 'surface', where: here, name: `${s.role} "${s.heading || s.name || s.opener}"`, opener: s.opener, shot: s.shot }, rec);
    const shapes = new Map();
    for (const u of rec.units) { const k = u.surface + u.role + u.shape; shapes.set(k, (shapes.get(k) || 0) + 1); }
    for (const u of rec.units) {
      const where = u.surface !== 'page' ? `${here} › ${u.surface.replace(/-[0-9a-f]{8}$/, '')}` : inShell(rec, u) ? `${rec.role}: shell` : here;
      const many = shapes.get(u.surface + u.role + u.shape);
      const key = many > 5 ? `${where}|${u.role}|${u.shape}` : `${where}|${u.role}|${norm(u.name)}`;
      put('C-' + sha(key), { type: 'control', where, role: u.role, name: many > 5 ? `${many} × ${u.role}, e.g. ${norm(u.name)}` : u.name, disabled: u.disabled }, rec);
    }
  }
  const sc = readJson(path.join(dir, 'scan.json'), null);
  const extra = readJson(path.join(dir, 'extra-inventory.json'), []);
  for (const e of extra) rows.set(e.id, { type: 'state', count: 1, seen: [], ...e });
  const all = [...rows.values()].map((r) => String(r.name).toLowerCase()).join('\n');
  const unseen = sc ? sc.controls.filter((c) => c.text && c.text.length > 2 && !all.includes(c.text.toLowerCase().slice(0, 25))) : [];
  const inv = { builtAt: new Date().toISOString(), how: `crawl: ${recs.length} page views; scan: ${sc ? sc.counts.controls : 0} controls in source; extra: ${extra.length}`, rows: [...rows.values()], notReached: unseen };
  writeJson(path.join(dir, 'inventory.json'), inv);
  const by = (t) => inv.rows.filter((r) => r.type === t).length;
  console.log(`${inv.rows.length} rows: ${by('page')} pages, ${by('surface')} menus and dialogs, ${by('control')} controls, ${by('state')} states.`);
  console.log(`${unseen.length} source controls not seen by name: reach them with a scenario, or add rows to extra-inventory.json.`);
  return inv;
}

/** Every candidate the crawl found, with equal ones joined. */
export function candidates(dir) {
  const out = new Map();
  for (const rec of listJson(path.join(dir, 'crawl'))) {
    for (const i of rec.issues) {
      const k = [i.rule, i.det, i.text || '', String(i.detail).replace(/\d+(\.\d+)?/g, '#')].join('|');
      const c = out.get(k) || { rule: i.rule, det: i.det, text: i.text, detail: i.detail, sel: i.sel, n: 0, at: [] };
      c.n++;
      const w = rec.name + (i.where && i.where !== 'page' ? ' › ' + i.where : '');
      if (c.at.length < 6 && !c.at.includes(w)) c.at.push(w);
      out.set(k, c);
    }
  }
  return [...out.values()].sort((a, b) => a.rule.localeCompare(b.rule) || b.n - a.n);
}

/** Everything needed to judge one page, small. */
export function sheet(dir, like) {
  for (const rec of listJson(path.join(dir, 'crawl')).filter((r) => r.name.includes(like))) {
    console.log(`\n## ${rec.name}  ${rec.route} -> ${rec.landed}  HTTP ${rec.status}`);
    if (rec.failed) { console.log('FAILED ' + rec.failed); continue; }
    console.log(`shots: ${rec.shots.join(', ')}`);
    for (const s of rec.surfaces) console.log(`surface ${s.key} (${s.role} "${s.heading || s.name}" from "${s.opener}", ${s.units} controls, Escape ${s.escape}, focus back ${s.focusReturn}) ${s.shot}`);
    console.log(`title "${rec.facts.title}" · h1 ${JSON.stringify(rec.facts.h1)} · ${rec.facts.words} words · ${rec.facts.units} controls · sizes ${Object.keys(rec.facts.sizes || {}).join(' ')} · heights ${Object.keys(rec.facts.heights || {}).join(' ')}`);
    if (rec.keyboard) console.log('Tab: ' + rec.keyboard.order.slice(0, 18).join(' > '));
    for (const p of rec.presses) console.log(`- [${p.role || ''}] ${p.name} -> ${p.skipped ? 'skipped: ' + p.skipped : p.error || p.effect}${p.opened ? ' => ' + p.opened : ''}${p.ms != null ? ` ${p.ms} ms` : ''}${p.motion?.length ? ` · ${p.motion.slice(0, 2).join(', ')}` : ''}`);
    const g = new Map();
    for (const i of rec.issues) g.set(i.rule + ' ' + i.det, [...(g.get(i.rule + ' ' + i.det) || []), i]);
    for (const [k, l] of g) console.log(`! ${k} x${l.length}: ${l.slice(0, 4).map((i) => (i.text ? i.text.slice(0, 30) + ': ' : '') + i.detail).join(' | ')}`);
  }
}

export function check(dir) {
  const inv = readJson(path.join(dir, 'inventory.json')), rules = readJson(path.join(dir, 'rules.json'), null), bad = [];
  const ruleIds = new Set((rules?.rules || []).map((r) => r.id));
  const findings = readJson(path.join(dir, 'findings.json'), { findings: [] }).findings, ids = new Set(findings.map((f) => f.id));
  const verdicts = listJson(path.join(dir, 'verdicts')).flat(), judged = new Map(verdicts.map((v) => [v.id, v]));
  const open = inv.rows.filter((r) => !judged.has(r.id));
  for (const v of verdicts) {
    if (!/^(ok|fix|na)$/.test(v.v)) bad.push(`${v.id}: verdict "${v.v}"`);
    if (v.v === 'fix' && !(v.f || []).length) bad.push(`${v.id}: fix without a finding`);
    if (v.v === 'na' && !v.note) bad.push(`${v.id}: na without a reason`);
    for (const f of v.f || []) if (!ids.has(f)) bad.push(`${v.id}: unknown finding ${f}`);
  }
  for (const f of findings) {
    for (const k of ['id', 'title', 'rules', 'sev', 'where', 'today', 'why', 'fix', 'evidence', 'status']) if (!f[k] || (Array.isArray(f[k]) && !f[k].length)) bad.push(`${f.id}: no ${k}`);
    for (const r of f.rules || []) if (ruleIds.size && !ruleIds.has(r)) bad.push(`${f.id}: unknown rule ${r}`);
    if (f.status === 'fixed' && !f.probe) bad.push(`${f.id}: fixed without a probe`);
    if (f.probe && !fs.existsSync(path.join(dir, 'probes', f.probe))) bad.push(`${f.id}: no file probes/${f.probe}`);
    if (!/^(open|proposed|fixed|blocked)$/.test(f.status)) bad.push(`${f.id}: status "${f.status}"`);
    if (f.status === 'blocked' && !f.note) bad.push(`${f.id}: blocked without a note`);
  }
  const results = readJson(path.join(dir, 'probe-results.json'), null), fixed = findings.filter((f) => f.status === 'fixed');
  for (const f of fixed) {
    const t = results?.today?.[f.id], d = results?.improved?.[f.id];
    if (!t) bad.push(`${f.id}: probe not run on today's version`); else if (t.pass) bad.push(`${f.id}: probe passes on today's version, so it proves nothing (${t.note})`);
    if (!d) bad.push(`${f.id}: probe not run on the improved version`); else if (!d.pass) bad.push(`${f.id}: probe fails on the improved version (${d.note})`);
  }
  const done = inv.rows.length - open.length, sum = (v) => verdicts.filter((x) => x.v === v).length, sev = (p) => findings.filter((f) => f.sev === p).length;
  console.log(`inventory ${inv.rows.length}, judged ${done} (${inv.rows.length ? Math.round((100 * done) / inv.rows.length) : 0} %): ${sum('ok')} ok, ${sum('fix')} fix, ${sum('na')} na`);
  console.log(`findings ${findings.length}: ${['P0', 'P1', 'P2', 'P3'].map((p) => `${sev(p)} ${p}`).join(', ')}; ${fixed.length} fixed and proven, ${findings.filter((f) => f.status !== 'fixed').length} not`);
  if (open.length) { console.log('not judged:'); for (const r of open.slice(0, 25)) console.log(`  ${r.id} ${r.type} ${r.where} - ${r.name}`); if (open.length > 25) console.log(`  ... and ${open.length - 25} more`); }
  for (const b of bad.slice(0, 60)) console.log('x ' + b);
  const ok = !open.length && !bad.length;
  console.log(ok ? 'PASS' : `FAIL: ${open.length} not judged, ${bad.length} faults`);
  return ok;
}
