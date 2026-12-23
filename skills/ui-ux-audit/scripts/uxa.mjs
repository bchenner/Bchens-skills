#!/usr/bin/env node
// ui-ux-audit: one entry for every script.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson, writeJson, loadConfig, slug } from './lib/files.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const [cmd, ...rest] = process.argv.slice(2);
const flags = {}, args = [];
for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (a.startsWith('--')) { const [k, v] = a.slice(2).split('='); if (v !== undefined) flags[k] = v; else if (rest[i + 1] && !rest[i + 1].startsWith('--')) flags[k] = rest[++i]; else flags[k] = true; } else args.push(a); }
const dir = args[0] ? path.resolve(args[0]) : null;
const HELP = `ui-ux-audit
  init <audit-dir> --name "App" --base http://localhost:3000 [--src ../src] [--mode safe|full]
  login <audit-dir>                 run each role's login script, save its session
  scan <audit-dir>                  controls, menus, routes and motion in the source
  crawl <audit-dir> [--route x] [--role x] [--view x] [--resume] [--no-press]
  inventory <audit-dir>             one row for every page, menu, dialog and control
  candidates <audit-dir> [--rule UX-21]   what the crawl flagged (candidates, not verdicts)
  sheet <audit-dir> <name>          all facts of one page, for judging it
  todo <audit-dir> [where]          inventory rows without a verdict
  verdict <audit-dir> <where> ok    mark every open row whose place contains <where> (after you looked)
  probe <audit-dir> [--target today|improved] [--only F01]
  standards <audit-dir> [--to <docs-dir>]  write UX-STANDARD.md, UI-STANDARD.md (motion inside), CARD.md
  check <audit-dir>                 is the audit complete and proven?
  demo <audit-dir> [--port 3300]    one address: the real app, Today or Improved, same path and session
  demo-check <file-or-url>          is the demo self-contained, working and phone-safe?
  report <audit-dir>                one HTML page: findings, pictures, coverage
  hooks <project> --standards <dir> [--remove]   make agents read and follow the standards
  lint <files...>                   motion off the standard
  selftest`;
const need = () => { if (!dir || !fs.existsSync(path.join(dir, 'audit.json'))) { console.error(`no audit.json in ${dir || '(no folder given)'}; run init first`); process.exit(2); } };
const load = (f) => import('./' + f);

switch (cmd) {
  case 'init': {
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'audit.json');
    if (fs.existsSync(file) && !flags.force) { console.log(`${file} exists; kept`); break; }
    writeJson(file, { name: flags.name || slug(path.basename(dir)), base: flags.base || 'http://localhost:3000', src: flags.src || '', mode: flags.mode || 'safe',
      views: [{ id: 'desktop', width: 1440, height: 900 }, { id: 'phone', width: 390, height: 844, touch: true }],
      roles: [{ id: 'visitor' }], routes: [{ path: '/', name: 'home' }], tasks: [], deny: [], allow: [], hide: [], targets: { today: flags.base || 'http://localhost:3000' },
      preserve: [], verdicts_from_user: [] });
    fs.copyFileSync(path.join(here, '..', 'standards', 'rules.json'), path.join(dir, 'rules.json'));
    writeJson(path.join(dir, 'findings.json'), { findings: [] });
    for (const d of ['verdicts', 'probes', 'shots', 'demo', 'auth']) fs.mkdirSync(path.join(dir, d), { recursive: true });
    fs.writeFileSync(path.join(dir, '.gitignore'), 'auth/\nshots/\ncrawl/\n');
    console.log(`made ${dir}. Fill audit.json: roles, routes (all of them), tasks, preserve.`);
    break;
  }
  case 'login': {
    need(); const cfg = loadConfig(dir); const { launch, context } = await load('lib/browser.mjs'); const b = await launch(flags);
    for (const role of cfg.roles.filter((r) => r.login)) { const ctx = await context(b, { view: cfg.views[0], safe: false }); const page = await ctx.newPage(); const m = await import('file:///' + path.resolve(dir, role.login).replace(/\\/g, '/')); await m.default({ page, base: cfg.base, role }); const f = path.resolve(dir, role.storage || `auth/${role.id}.json`); fs.mkdirSync(path.dirname(f), { recursive: true }); await ctx.storageState({ path: f }); console.log(`${role.id}: ${page.url()} -> ${f}`); await ctx.close(); }
    await b.close(); break;
  }
  case 'scan': need(); (await load('scan.mjs')).scan(dir); break;
  case 'crawl': need(); await (await load('crawl.mjs')).crawl(dir, flags); break;
  case 'inventory': need(); (await load('inventory.mjs')).build(dir); break;
  case 'candidates': { need(); const l = (await load('inventory.mjs')).candidates(dir).filter((c) => !flags.rule || c.rule === flags.rule || c.det === flags.rule); for (const c of l) console.log(`${c.rule} ${c.det} x${c.n} ${c.text ? `"${c.text.slice(0, 40)}" ` : ''}${c.detail}  [${c.at.slice(0, 3).join('; ')}${c.at.length > 3 ? '; …' : ''}]`); console.log(`${l.length} kinds of candidates`); break; }
  case 'sheet': need(); (await load('inventory.mjs')).sheet(dir, args[1] || ''); break;
  case 'todo': case 'verdict': {
    need(); const inv = readJson(path.join(dir, 'inventory.json')), vd = path.join(dir, 'verdicts'); fs.mkdirSync(vd, { recursive: true });
    const have = new Set(fs.readdirSync(vd).filter((f) => f.endsWith('.json')).flatMap((f) => readJson(path.join(vd, f))).map((v) => v.id));
    const like = (args[1] || '').toLowerCase(), open = inv.rows.filter((r) => !have.has(r.id) && (!like || (r.where + ' ' + r.type + ' ' + r.name).toLowerCase().includes(like)));
    if (cmd === 'todo') { for (const r of open) console.log(`${r.id}\t${r.type}\t${r.where}\t${r.role || ''}\t${r.name}`); console.log(`${open.length} open`); break; }
    const v = args[2]; if (!/^(ok|na)$/.test(v)) { console.error('verdict ok or na; a fix names its finding, so write it into verdicts/*.json'); process.exit(2); }
    if (v === 'na' && !flags.note) { console.error('na needs --note'); process.exit(2); }
    if (!like) { console.error('say where; a whole audit is not marked in one go'); process.exit(2); }
    const f = path.join(vd, 'bulk.json'), l = readJson(f, []); l.push(...open.map((r) => ({ id: r.id, v, note: flags.note || `looked: ${flags.looked || args[1]}` }))); writeJson(f, l); console.log(`${open.length} marked ${v}`); break;
  }
  case 'probe': need(); process.exitCode = (await (await load('probe.mjs')).probe(dir, flags)) ? 0 : 1; break;
  case 'standards': need(); (await load('standards.mjs')).standards(dir, flags); break;
  case 'check': need(); process.exitCode = (await load('inventory.mjs')).check(dir) ? 0 : 1; break;
  case 'demo-check': process.exitCode = (await (await load('demo-check.mjs')).demoCheck(args[0], flags)) ? 0 : 1; break;
  case 'demo': need(); (await load('demo-proxy.mjs')).demo(dir, flags); break;
  case 'report': need(); (await load('report.mjs')).report(dir, flags); break;
  case 'hooks': process.exitCode = (await (await load('hooks.mjs')).hooks(args[0], flags)) ? 0 : 1; break;
  case 'lint': { const { lintMotion, describe } = await load('motion-lint.mjs'); let n = 0; for (const f of args) { const h = lintMotion(f.replace(/\\/g, '/'), fs.readFileSync(f, 'utf8')); n += h.length; if (h.length) console.log(describe(h)); } console.log(`${n} off the standard`); process.exitCode = n ? 1 : 0; break; }
  case 'selftest': await import('./selftest.mjs'); break;
  default: console.log(HELP); process.exitCode = cmd ? 2 : 0;
}
