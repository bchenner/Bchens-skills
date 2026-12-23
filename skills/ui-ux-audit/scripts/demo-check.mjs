// Is the demo a working demo? Self-contained, no errors, both versions there, every control alive, phone-safe.
import fs from 'node:fs';
import path from 'node:path';
import { launch, context, open, settle, ensureAudit } from './lib/browser.mjs';

export async function demoCheck(target, flags = {}) {
  const url = /^https?:/.test(target) ? target : 'file:///' + path.resolve(target).replace(/\\/g, '/');
  const bad = [], b = await launch(flags), origin = /^https?:/.test(target) ? new URL(target).origin : 'file:';
  if (origin === 'file:') { const kb = Math.round(fs.statSync(path.resolve(target)).size / 1024); if (kb > 16000) bad.push(`${kb} KB is over 16 MB`); const html = fs.readFileSync(path.resolve(target), 'utf8'); if (!/<title>/.test(html)) bad.push('no title'); }
  for (const view of [{ id: 'desktop', width: 1440, height: 900 }, { id: 'phone', width: 390, height: 844, touch: true }]) {
    const ctx = await context(b, { view, safe: true }); const page = await ctx.newPage(); page.setDefaultTimeout(4000);
    const errs = [], out = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
    page.on('request', (r) => { const u = r.url(); if (/^https?:/.test(u) && !u.startsWith(origin) && !/fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com/.test(u)) out.push(u); });
    const r = await open(page, url); await ensureAudit(page);
    errs.push(...r.errors);
    const t = await page.evaluate(() => document.body.innerText);
    for (const w of [/today/i, /improved|after/i]) if (!w.test(t)) bad.push(`${view.id}: nothing on the page says ${w.source}`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) bad.push(`${view.id}: scrolls sideways`);
    const units = await page.evaluate(() => window.__uxa.collect().units.filter((u) => /^(button|tab|switch|checkbox|radio)$/.test(u.role) && !u.disabled));
    let dead = 0, n = 0;
    for (const u of units.slice(0, +flags.max || 60)) {
      const before = await page.evaluate(() => window.__uxa.print()).catch(() => null); if (!before) break;
      const loc = page.locator(u.path).first(); if (!(await loc.count())) continue;
      try { if (view.touch) await loc.tap({ timeout: 1200 }); else await loc.click({ timeout: 1200 }); } catch { continue; }
      await settle(page, 120, 900); await ensureAudit(page).catch(() => {});
      const after = await page.evaluate(() => window.__uxa.print()).catch(() => null); n++;
      if (after && !u.current && u.pressed !== 'true' && ['url', 'text', 'state', 'vals', 'nodes', 'surf', 'theme', 'scroll'].every((k) => before[k] === after[k])) { dead++; if (dead < 6) console.log(`  ${view.id}: "${u.name}" does nothing`); }
      await page.keyboard.press('Escape').catch(() => {});
    }
    if (dead) bad.push(`${view.id}: ${dead} of ${n} controls do nothing`);
    if (errs.length) bad.push(`${view.id}: ${errs.length} errors, first: ${errs[0]}`);
    if (out.length) bad.push(`${view.id}: asks other sites: ${[...new Set(out)].slice(0, 3).join(', ')}`);
    console.log(`${view.id}: ${n} controls pressed, ${dead} dead, ${errs.length} errors`);
    await ctx.close();
  }
  await b.close();
  for (const x of bad) console.log('x ' + x);
  console.log(bad.length ? 'FAIL' : 'PASS');
  return !bad.length;
}
