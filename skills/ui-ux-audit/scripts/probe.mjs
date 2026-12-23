// Probes: one small test for each finding. It must FAIL on today's version and PASS on the improved one.
//   node uxa.mjs probe <audit-dir> [--target today|improved] [--only F01,F02] [--headed]
// probes/F01.mjs:
//   export const view = 'desktop', role = 'visitor';               // optional
//   export default async ({ page, goto, tools }) => ({ pass: true, note: 'measured 4.8:1' });
import path from 'node:path';
import { launch, context, tools } from './lib/browser.mjs';
import { signIn } from './crawl.mjs';
import { loadConfig, readJson, writeJson } from './lib/files.mjs';

export async function probe(dir, flags = {}) {
  const cfg = loadConfig(dir), file = path.join(dir, 'probe-results.json'), res = readJson(file, { today: {}, improved: {} });
  const list = readJson(path.join(dir, 'findings.json')).findings.filter((f) => f.probe && (!flags.only || flags.only.split(',').includes(f.id)));
  const targets = flags.target ? [flags.target] : ['today', 'improved'];
  const browser = await launch(flags); let wrong = 0;
  for (const target of targets) {
    const base = cfg.targets?.[target] || (target === 'today' ? cfg.base : null);
    if (!base) { console.log(`no address for "${target}" in audit.json targets`); continue; }
    for (const f of list) {
      const mod = await import('file:///' + path.resolve(dir, 'probes', f.probe).replace(/\\/g, '/') + '?t=' + Date.now());
      const view = cfg.views.find((v) => v.id === (mod.view || cfg.views[0].id)) || mod.view, role = cfg.roles.find((r) => r.id === mod.role);
      // A failed sign-in is this probe's error, not the end of the run.
      if (role?.login) try { await signIn(browser, { ...cfg, base }, role, path.resolve(dir, role.storage || `auth/${role.id}.json`) + '.' + target); } catch (e) {
        (res[target] ||= {})[f.id] = { pass: false, note: 'error: sign-in failed: ' + e.message.split('\n')[0].slice(0, 120), error: true, at: new Date().toISOString() };
        wrong++; console.log(`X   ${target.padEnd(8)} ${f.id} error  sign-in failed as ${role.id}`); writeJson(file, res); continue;
      }
      const ctx = await context(browser, { view, origin: base, webgl: cfg.webgl, storage: role?.login ? path.resolve(dir, role.storage || `auth/${role.id}.json`) + '.' + target : undefined, safe: cfg.mode !== 'full', allow: cfg.allow || [], reduced: !!mod.reduced, scheme: mod.scheme });
      const page = await ctx.newPage(); page.setDefaultTimeout(6000);
      page.on('dialog', (d) => { page.__native = d.message(); d.dismiss().catch(() => {}); });
      let r;
      try { const t = tools(page, base); r = await Promise.race([mod.default({ page, goto: t.goto, tools: t, target, base, config: cfg, context: ctx }), new Promise((_, no) => setTimeout(() => no(new Error('over 90 s')), 90000))]); } catch (e) { r = { pass: false, note: 'error: ' + e.message.split('\n')[0].slice(0, 160), error: true }; }
      (res[target] ||= {})[f.id] = { pass: !!r.pass, note: r.note || '', error: r.error || undefined, at: new Date().toISOString() };
      const good = target === 'today' ? !r.pass && !r.error : r.pass; if (!good) wrong++;
      console.log(`${good ? 'ok ' : 'X  '} ${target.padEnd(8)} ${f.id} ${r.pass ? 'pass' : 'fail'}  ${r.note || ''}`);
      await ctx.close();
      writeJson(file, res);
    }
  }
  await browser.close();
  console.log(wrong ? `${wrong} probes are not as they must be (red on today, green on improved)` : 'all probes red on today and green on improved');
  return !wrong;
}
