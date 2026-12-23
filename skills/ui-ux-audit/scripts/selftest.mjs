// Proves the tools on one bad and one good page: every planted fault is found, and the good page is clean.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { crawl } from './crawl.mjs';
import { build, check, candidates } from './inventory.mjs';
import { probe } from './probe.mjs';
import { standards, EMPTY } from './standards.mjs';
import { lintMotion } from './motion-lint.mjs';
import { hooks } from './hooks.mjs';
import { demoCheck } from './demo-check.mjs';
import { demo as demoServer } from './demo-proxy.mjs';
import { readJson, writeJson } from './lib/files.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uxa-test-'));
const res = []; const t = (name, ok, more = '') => { res.push(!!ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + more}`); };
const quiet = async (fn) => { const l = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = l; } };
const server = http.createServer((q, r) => { const f = path.join(root, 'fixtures', decodeURIComponent(new URL(q.url, 'http://x').pathname)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'text/plain' }); r.end(e ? 'no' : d); }); });
await new Promise((d) => server.listen(0, '127.0.0.1', d));
const at = `http://127.0.0.1:${server.address().port}`;
try {
  const mk = (n) => { const d = path.join(tmp, n); writeJson(path.join(d, 'audit.json'), { name: n, base: `${at}/${n}/`, src: path.join(root, 'fixtures', n), mode: 'safe', routes: [{ path: 'index.html', name: 'home' }] }); fs.copyFileSync(path.join(root, 'standards', 'rules.json'), path.join(d, 'rules.json')); return d; };
  const bad = mk('bad'), good = mk('good');
  await quiet(() => crawl(bad)); await quiet(() => crawl(good));
  const found = new Set(candidates(bad).map((c) => c.det));
  for (const d of ['no-name', 'icon-only', 'generic-label', 'disabled-reason', 'wrong-widget', 'fake-control', 'dead-click', 'contrast', 'small-text', 'clipped', 'raw-error', 'raw-words', 'explainer', 'emoji-icon', 'nested-boxes', 'row-height', 'table', 'tabular', 'img', 'motion-endless', 'motion-layout', 'motion-curve', 'page-head', 'landmark', 'zoom', 'overflow', 'current-nav', 'primary-count', 'target-size', 'field-label', 'input-attrs', 'dialog', 'title-mismatch', 'destructive', 'destructive-near', 'focus-visible', 'layout-shift', 'reduced-motion']) t(`finds ${d}`, found.has(d));
  const g = candidates(good).filter((c) => !/no-hover|case-mix/.test(c.det)); t('the good page is clean', !g.length, g.map((c) => `${c.det}: ${c.detail}`).join(' | '));
  const rec = readJson(path.join(good, 'crawl', 'visitor-home-desktop.json')); t('opens the dialog', rec.surfaces.some((s) => s.role === 'dialog' && s.escape && s.focusReturn));

  const inv = await quiet(() => build(good)); t('inventory has pages, dialogs and controls', ['page', 'surface', 'control'].every((x) => inv.rows.some((r) => r.type === x)));
  writeJson(path.join(good, 'findings.json'), { findings: [] }); t('check fails with open rows', !(await quiet(() => check(good))));
  writeJson(path.join(good, 'verdicts', 'a.json'), inv.rows.map((r) => ({ id: r.id, v: 'ok' }))); t('check passes when all are judged', await quiet(() => check(good)));
  const F = { id: 'F01', title: 'x', rules: ['UI-03'], sev: 'P1', where: 'home', today: 'x', why: 'x', fix: 'x', evidence: ['x'], status: 'fixed', probe: 'F01.mjs' };
  fs.mkdirSync(path.join(good, 'probes'), { recursive: true });
  fs.writeFileSync(path.join(good, 'probes', 'F01.mjs'), 'export default async ({ goto, tools }) => { await goto("index.html"); const c = await tools.contrast("p.faint, h1"); return { pass: c >= 4.5, note: c.toFixed(2) + ":1" }; };');
  writeJson(path.join(good, 'findings.json'), { findings: [F] }); t('check fails without probe results', !(await quiet(() => check(good))));
  const cfg = readJson(path.join(good, 'audit.json')); cfg.targets = { today: `${at}/bad/`, improved: `${at}/good/` }; writeJson(path.join(good, 'audit.json'), cfg);
  t('probe is red on the old and green on the new', await quiet(() => probe(good))); t('check passes with the proof', await quiet(() => check(good)));
  cfg.targets.today = cfg.targets.improved; writeJson(path.join(good, 'audit.json'), cfg); t('a probe that passes on the old proves nothing', !(await quiet(() => probe(good))));

  t('lint: overshoot, all, layout, endless, blur', ['MO-02', 'MO-06', 'MO-08', 'MO-07', 'MO-03'].every((r) => lintMotion('a.css', '.a{transition:all .3s cubic-bezier(.2,1.6,.4,1)}\n.b{transition:width .2s}\n.c{animation:x 1s infinite}\n@keyframes x{to{filter:blur(4px)}}').some((h) => h.rule === r)));
  t('lint: tsx classes and props', lintMotion('a.tsx', '<a className="transition-all duration-700" />\n<b initial={{ x: 200 }} animate={{ height: 0 }} transition={{ duration: 2 }}/>').length >= 5);
  t('lint: tokens, comments and reasons are fine', !lintMotion('a.css', '.a{transition:opacity var(--fade-in) var(--ease)}\n/* transition: all 9s */\n.b{transition:width .2s} /* motion-ok: meter fill */').length);

  const proj = path.join(tmp, 'proj'); fs.mkdirSync(path.join(proj, 'docs'), { recursive: true });
  writeJson(path.join(good, 'standard.json'), { ...EMPTY, product: 'Test' }); await quiet(() => standards(good)); t('standards refuse to be empty', !fs.existsSync(path.join(good, 'standards', 'UX-STANDARD.md'))); process.exitCode = 0;
  const one = [{ what: 'a', source: 'b', use: 'a', not: 'b', means: 'c', name: 'n', token: 't', value: 'v' }];
  writeJson(path.join(good, 'standard.json'), { ...EMPTY, product: 'Test', preserve: one, glossary: one, tasks: one, places: one, surfaces: one, text: one, colors: one, type: one, components: one, volume: [{ what: 'handles', where: 'new link', ceiling: '50', answer: 'a select with type to filter' }], checks: ['npm test'], motion: { tokens: one, moments: [{ moment: 'm', answer: 'a' }], still: ['x'] } });
  await quiet(() => standards(good, { to: path.join(proj, 'docs') })); const ui = fs.readFileSync(path.join(proj, 'docs', 'UI-STANDARD.md'), 'utf8'); t('standards are written, motion is inside UI', /## 5\. Motion/.test(ui) && /MO-17/.test(ui) && fs.existsSync(path.join(proj, 'docs', 'UX-STANDARD.md')));
  t('standards print each collection at volume', /## 5b\. At volume[\s\S]*\| handles \| new link \| 50 \|/.test(fs.readFileSync(path.join(proj, 'docs', 'UX-STANDARD.md'), 'utf8')) && /\*\*At volume:\*\* handles \(50\)/.test(fs.readFileSync(path.join(proj, 'docs', 'CARD.md'), 'utf8')));
  t('the gate installs and passes its tests', await quiet(() => hooks(proj, { standards: path.join(proj, 'docs') })));
  t('the gate is removed cleanly', (await quiet(() => hooks(proj, { remove: true }))) && !fs.existsSync(path.join(proj, '.claude', 'hooks', 'ui-gate.mjs')));
  const demo = path.join(tmp, 'demo.html'); fs.writeFileSync(demo, '<!doctype html><html lang="en"><head><title>Demo</title><meta name="viewport" content="width=device-width"></head><body><h1>Demo</h1><button aria-pressed="true" onclick="p.textContent=\'Today shown \'+Date.now()">Today</button><button onclick="p.textContent=\'Improved shown \'+Date.now()">Improved</button><p id="p">Today</p></body></html>'); t('demo-check passes a working demo', await quiet(() => demoCheck(demo)));
  fs.writeFileSync(demo, fs.readFileSync(demo, 'utf8').replace('</body>', '<button>Dead</button></body>')); t('demo-check fails a dead button', !(await quiet(() => demoCheck(demo))));
  { const srv = await quiet(() => demoServer(good, { port: 0 })); await new Promise((d) => srv.listening ? d() : srv.on('listening', d)); const u = `http://127.0.0.1:${srv.address().port}/index.html`;
    const a = await (await fetch(u)).text(), b = await (await fetch(u, { headers: { cookie: 'uxa_v=improved' } })).text();
    t('demo serves both versions with the switch', /uxa-bar/.test(a) && /data-v="today"/.test(a) && /data-v="improved"/.test(b) && /<h1>Orders<\/h1>/.test(b)); srv.close(); }
  const rules = readJson(path.join(root, 'standards', 'rules.json')).rules; t('every rule has a test and a source', rules.every((r) => r.test && r.src?.length && r.why && r.rule) && new Set(rules.map((r) => r.id)).size === rules.length);
} finally { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(`${res.filter(Boolean).length} of ${res.length}`);
process.exitCode = res.every(Boolean) ? 0 : 1;
