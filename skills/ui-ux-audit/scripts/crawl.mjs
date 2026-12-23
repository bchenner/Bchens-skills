// Live crawl: opens every route for every role and view, lists and measures every control, presses it,
// opens every menu and dialog, walks the keyboard, and takes pictures.
//   node uxa.mjs crawl <audit-dir> [--route <substring>] [--role id] [--view id] [--no-press] [--headed]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { launch, context, open, settle, ensureAudit, sampleMotion, AXE_JS } from './lib/browser.mjs';
import { loadConfig, slug, writeJson } from './lib/files.mjs';

const DENY = /\b(sign ?out|log ?out|deactivate|close account|delete account)\b/i;
const RISKY = /\b(delete|remove|discard|erase|disconnect|revoke|pay|buy|purchase|checkout|send|publish|deploy|invite|unsubscribe|sync|test link|create|save|submit|apply|confirm|connect|join|add)\b/i;
const id = (s) => createHash('sha1').update(s).digest('hex').slice(0, 8);

export async function crawl(dir, flags = {}) {
  const cfg = loadConfig(dir), out = path.join(dir, 'crawl'), shots = path.join(dir, 'shots');
  fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(shots, { recursive: true });
  const safe = cfg.mode !== 'full';
  const browser = await launch(flags), done = [];
  for (const role of cfg.roles) {
    if (flags.role && role.id !== flags.role) continue;
    for (const view of cfg.views) {
      if (flags.view && view.id !== flags.view) continue;
      const routes = cfg.routes.filter((r) => (!r.roles || r.roles.includes(role.id)) && (!r.views || r.views.includes(view.id)) && (!flags.route || r.path.includes(flags.route) || (r.name || '').includes(flags.route)));
      if (!routes.length) continue;
      const storage = role.storage ? path.resolve(dir, role.storage) : undefined;
      for (const route of routes) {
        const name = slug(`${role.id}-${route.name || route.path}-${view.id}`);
        if (flags.resume && fs.existsSync(path.join(out, name + '.json'))) continue;
        if (role.login) await signIn(browser, cfg, role, storage);
        const ctx = await context(browser, { view, storage, safe, allow: cfg.allow || [], scheme: view.scheme, webgl: cfg.webgl, origin: cfg.base });
        const page = await ctx.newPage(); page.setDefaultTimeout(5000);
        const consoleErrors = []; page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
        page.on('dialog', (d) => { page.__native = `${d.type()}: ${d.message().slice(0, 120)}`; d.dismiss().catch(() => {}); });
        page.on('popup', (p) => { page.__popup = p.url(); p.close().catch(() => {}); });
        const t0 = Date.now();
        try {
          const rec = await auditRoute({ page, cfg, route, role, view, name, shots, flags, ctx });
          rec.consoleErrors = [...new Set(consoleErrors)].slice(0, 20); rec.seconds = Math.round((Date.now() - t0) / 1000);
          writeJson(path.join(out, name + '.json'), rec); done.push(name);
          console.log(`${name}: ${rec.units.length} controls, ${rec.surfaces.length} surfaces, ${rec.presses.length} presses, ${rec.issues.length} candidates, ${rec.seconds} s${rec.status >= 400 ? ' (HTTP ' + rec.status + ')' : ''}`);
        } catch (e) { console.log(`${name}: FAILED ${e.message.split('\n')[0]}`); writeJson(path.join(out, name + '.json'), { name, role: role.id, view: view.id, route: route.path, failed: e.message.slice(0, 400), units: [], surfaces: [], presses: [], issues: [] }); }
        await ctx.close();
      }
    }
  }
  await browser.close();
  return done;
}

/** Sign the role in again when its session is missing or older than 25 minutes. */
export async function signIn(browser, cfg, role, storage) {
  if (fs.existsSync(storage) && Date.now() - fs.statSync(storage).mtimeMs < 25 * 60000) return;
  const ctx = await context(browser, { view: cfg.views[0], safe: false }), page = await ctx.newPage();
  const m = await import('file:///' + path.resolve(cfg.dir, role.login).replaceAll('\\', '/'));
  await m.default({ page, base: cfg.base, role }); fs.mkdirSync(path.dirname(storage), { recursive: true }); await ctx.storageState({ path: storage }); await ctx.close();
}

async function auditRoute({ page, cfg, route, role, view, name, shots, flags, ctx }) {
  const url = new URL(route.path, cfg.base).href;
  const go = async () => {
    const r = await open(page, url, { settleMs: cfg.settleMs });
    await ensureAudit(page);
    if (route.wait) await page.waitForSelector(route.wait, { timeout: 8000 }).catch(() => {});
    if (route.setup) { const m = await import('file:///' + path.resolve(cfg.dir, route.setup).replace(/\\/g, '/')); await m.default({ page, route, role, view }); await settle(page); }
    for (const s of cfg.hide || []) await page.addStyleTag({ content: `${s}{display:none!important}` }).catch(() => {});
    return r;
  };
  const first = await go();
  const shot = (n, o = {}) => { const f = `${name}${n ? '--' + n : ''}.png`; return page.screenshot({ path: path.join(shots, f), fullPage: !!o.full, animations: 'allow' }).then(() => f).catch(() => null); };
  const rec = { name, role: role.id, view: view.id, route: route.path, routeName: route.name || route.path, landed: page.url(), status: first.status, pageErrors: first.errors, shots: [], units: [], surfaces: [], presses: [], issues: [], keyboard: null, facts: {} };
  rec.shots.push(await shot('', { full: false }));
  if ((await page.evaluate(() => document.documentElement.scrollHeight)) > view.height + 40) rec.shots.push(await shot('full', { full: true }));
  const got = await page.evaluate((t) => window.__uxa.collect(null, { touch: t }), !!view.touch);
  rec.facts = got.facts; rec.issues.push(...got.issues.map((i) => ({ ...i, where: 'page' })));
  rec.units = got.units.map((u) => ({ ...u, surface: 'page' }));
  rec.facts.shift = await page.evaluate(() => window.__shift); rec.facts.longTask = Math.round(await page.evaluate(() => window.__long));
  // Content that arrives late can widen the page after the first look: measure again once it settled.
  await page.waitForTimeout(1500);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth).catch(() => 0);
  if (wide > 1 && !rec.issues.some((i) => i.det === 'overflow')) rec.issues.push({ rule: 'UX-53', det: 'overflow', where: 'page', sel: '', text: '', detail: `page is ${wide} px wider than the window after it loaded` });
  if (rec.facts.shift > 0.05) rec.issues.push({ rule: 'UI-17', det: 'layout-shift', where: 'page', sel: '', text: '', detail: `layout shift ${rec.facts.shift.toFixed(3)} while loading` });
  // axe
  await page.evaluate(AXE_JS()).catch(() => {});
  rec.axe = await page.evaluate(() => (window.axe ? window.axe.run(document, { resultTypes: ['violations'] }).then((r) => r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, n: v.nodes.length, nodes: v.nodes.slice(0, 4).map((x) => ({ t: String(x.target), s: (x.failureSummary || '').slice(0, 160) })) }))) : [])).catch(() => []);
  for (const v of rec.axe) if (!/region|color-contrast/.test(v.id)) rec.issues.push({ rule: 'UX-47', det: 'axe', where: 'page', sel: v.nodes[0]?.t || '', text: v.id, detail: `${v.help} (${v.impact}, ${v.n})` });
  // reduced motion
  if (view.id === cfg.views[0].id) {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await go();
    const still = (await sampleMotion(page, 500)).filter((m) => m.ms > 50 && (m.endless || /transform|translate|scale|rotate|left|top|width|height/.test(m.props.join())));
    for (const m of still.slice(0, 6)) rec.issues.push({ rule: 'MO-13', det: 'reduced-motion', where: 'page', sel: m.el, text: m.name, detail: `still moves with reduced motion: ${m.props.join(', ')} ${m.ms} ms${m.endless ? ', endless' : ''}` });
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await go();
  }
  rec.keyboard = view.touch ? null : await walkKeyboard(page, rec);
  if (!view.touch) await hoverStates(page, rec);
  if (flags['no-press'] || route.press === false) return rec;

  // press every control (one of each kind)
  await go();
  const groups = new Map();
  for (const u of rec.units) { const key = `${u.role}|${u.shape}|${/(tab|menuitem|radio|switch|checkbox)/.test(u.role) ? u.name : u.name.replace(/\d+/g, '#').slice(0, 40)}`; const loose = `${u.role}|${u.shape}`; u.group = id(loose); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(u); }
  const perShape = new Map(), queue = [];
  for (const l of groups.values()) { const u = l[0]; const n = perShape.get(u.group) || 0; if (n >= (cfg.perGroup || 3) && rec.units.filter((x) => x.group === u.group).length > 8) continue; perShape.set(u.group, n + 1); queue.push(u); }
  let dirty = false;
  for (const u of queue.slice(0, cfg.maxPresses || 120)) {
    if (DENY.test(u.name) || (cfg.deny || []).some((d) => new RegExp(d, 'i').test(u.name))) { rec.presses.push({ name: u.name, path: u.path, skipped: 'deny list' }); continue; }
    if (u.disabled) { rec.presses.push({ name: u.name, path: u.path, skipped: 'disabled' }); continue; }
    if (/^(textbox|searchbox|number|date|file|color|slider|select)$/.test(u.role)) { rec.presses.push({ name: u.name, path: u.path, skipped: 'field' }); continue; }
    if (u.href && /^(mailto:|tel:|https?:)/.test(u.href) && !u.href.startsWith(new URL(cfg.base).origin)) { rec.presses.push({ name: u.name, path: u.path, skipped: 'leaves the site', href: u.href }); continue; }
    if (safeSkip(cfg, u)) { rec.presses.push({ name: u.name, path: u.path, skipped: 'risky in safe mode' }); continue; }
    if (dirty) { await go(); dirty = false; }
    const p = await press(page, u, { rec, shot, cfg, view, ctx, go, depth: 1 }).catch((e) => ({ name: u.name, path: u.path, error: e.message.split('\n')[0] }));
    rec.presses.push(p); dirty = p.dirty !== false;
  }
  return rec;
}
const safeSkip = (cfg, u) => cfg.mode !== 'full' && u.tag !== 'a' && RISKY.test(u.name) && !u.haspopup && u.expanded === undefined && u.type === 'submit';

async function press(page, u, { rec, shot, cfg, view, ctx, go, depth, reopen }) {
  const loc = page.locator(u.path).first();
  if (!(await loc.count())) return { name: u.name, path: u.path, error: 'gone', dirty: true };
  const before = await page.evaluate(() => { window.__shift = 0; return window.__uxa.print(); });
  page.__native = null; page.__popup = null; const blockedAt = ctx.blocked.length;
  await page.evaluate(() => { window.__t = null; window.__first = null; addEventListener('pointerdown', () => { window.__t = performance.now(); window.__first = null; const o = new MutationObserver(() => { if (window.__first == null) { window.__first = performance.now() - window.__t; o.disconnect(); } }); o.observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); setTimeout(() => o.disconnect(), 3000); }, { capture: true, once: true }); });
  const nav = page.waitForEvent('framenavigated', { timeout: 900 }).catch(() => null);
  try { await pressIt(page, loc, u, view); } catch (e) {
    const cover = await loc.evaluate((el) => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return 'outside of the window'; const top = document.elementFromPoint(x, y); return top && top !== el && !el.contains(top) && !top.contains(el) ? 'covered by ' + window.__uxa.cssPath(top).split('>').slice(-2).join('>') : null; }).catch(() => 'gone');
    if (cover) { rec.issues.push({ rule: 'UI-16', det: 'overlap', where: u.surface, sel: u.path, text: u.name, detail: 'cannot be pressed: ' + cover }); return { name: u.name, path: u.path, error: cover, dirty: true }; }
    try { await loc.click({ force: true, timeout: 2500 }); } catch (e2) { return { name: u.name, path: u.path, error: 'the browser could not press it (' + e2.message.split('\n')[0].slice(0, 80) + ')', dirty: true }; }
  }
  const motion = await sampleMotion(page, 380);
  const moved = await nav;
  if (moved && moved.url() !== before.url) await page.waitForLoadState('domcontentloaded').catch(() => {});
  await settle(page, 180, 1800); await ensureAudit(page);
  const after = await page.evaluate(() => window.__uxa.print()).catch(() => null);
  const first = await page.evaluate(() => window.__first).catch(() => null);
  const res = { name: u.name, role: u.role, path: u.path, surface: u.surface, motion: motion.map((m) => `${m.name}:${m.props.join('+')} ${m.ms}ms ${m.easing}${m.endless ? ' endless' : ''}`).slice(0, 8), native: page.__native || undefined, popup: page.__popup || undefined, blocked: ctx.blocked.slice(blockedAt) };
  if (!after) return { ...res, effect: 'navigation', dirty: true };
  const effects = [];
  if (after.url !== before.url) effects.push('url ' + after.url.replace(new URL(cfg.base).origin, ''));
  if (after.surf > before.surf) effects.push('opens'); if (after.surf < before.surf) effects.push('closes');
  if (after.text !== before.text) effects.push('text'); if (after.state !== before.state) effects.push('state'); if (after.vals !== before.vals) effects.push('value');
  if (after.theme !== before.theme) effects.push('theme'); if (Math.abs(after.scroll - before.scroll) > 40) effects.push('scroll');
  if (page.__native) { effects.push('native dialog'); rec.issues.push({ rule: 'UX-40', det: 'destructive', where: u.surface, sel: u.path, text: u.name, detail: 'native browser dialog: ' + page.__native }); }
  if (page.__popup) effects.push('new window'); if (res.blocked.length) effects.push('sends ' + res.blocked[0]);
  if (!effects.length && after.focus !== before.focus && /^(textbox|generic)$/.test(u.role)) effects.push('focus');
  if (!effects.length && Math.abs(after.nodes - before.nodes) > 2) effects.push('dom');
  res.effect = effects.join(', ') || 'NOTHING'; res.ms = first == null ? null : Math.round(first);
  res.shift = await page.evaluate(() => window.__shift).catch(() => 0);
  if (!effects.length && !u.current && !/^#/.test(u.href || '')) rec.issues.push({ rule: 'UX-21', det: 'dead-click', where: u.surface, sel: u.path, text: u.name, detail: 'a press changes nothing on the screen' });
  if (first != null && first > 150 && !effects.some((e) => e.startsWith('url'))) rec.issues.push({ rule: 'UX-31', det: 'slow-ack', where: u.surface, sel: u.path, text: u.name, detail: `first change after ${Math.round(first)} ms` });
  if (first == null && effects.some((e) => e.startsWith('url')) === false && effects.length) { /* changed later than the observer: fine */ }
  if (res.shift > 0.05 && !effects.some((e) => e.startsWith('url'))) rec.issues.push({ rule: 'UI-17', det: 'layout-shift', where: u.surface, sel: u.path, text: u.name, detail: `shift ${res.shift.toFixed(3)} after the press` });
  for (const m of motion) {
    if (m.ms > 700 && !m.endless && !/opacity|color/.test(m.props.join())) rec.issues.push({ rule: 'MO-03', det: 'motion-time', where: u.surface, sel: m.el, text: u.name, detail: `${m.name} ${m.ms} ms` });
    if (/(^|,)(width|height|top|left|margin|padding|maxHeight)/.test(m.props.join(','))) rec.issues.push({ rule: 'MO-06', det: 'motion-layout', where: u.surface, sel: m.el, text: u.name, detail: `animates ${m.props.join(', ')}` });
    const c = /cubic-bezier\(([^)]*)\)/.exec(m.easing || ''); if (c) { const p = c[1].split(',').map(Number); if (p[1] < 0 || p[1] > 1 || p[3] < 0 || p[3] > 1) rec.issues.push({ rule: 'MO-02', det: 'motion-curve', where: u.surface, sel: m.el, text: u.name, detail: 'overshoot ' + m.easing }); }
  }
  if (after.url === before.url && after.surf > before.surf && depth <= 2) {
    const list = await page.evaluate(() => window.__uxa.surfaces());
    const s = list.filter((x) => !/^(alert|status|tooltip)$/.test(x.role)).pop() || list.pop();
    if (s) await surface(page, u, s, { rec, shot, cfg, view, ctx, go, depth, res });
  }
  res.dirty = !(effects.length === 0);
  return res;
}

async function surface(page, opener, s, { rec, shot, cfg, view, ctx, go, depth, res }) {
  const sid = id(opener.path + s.role), key = `${slug(opener.name || opener.role).slice(0, 30)}-${sid}`;
  const got = await page.evaluate(([sel, t]) => window.__uxa.collect(sel, { touch: t }), [s.sel, !!view.touch]);
  const pic = await shot(key);
  const sur = { id: sid, key, role: s.role, opener: opener.name, openerPath: opener.path, name: s.name, heading: s.heading, named: s.named, modal: s.modal, box: s.box, shot: pic, units: got.units.length, depth };
  res.opened = sur.key;
  rec.units.push(...got.units.map((u) => ({ ...u, surface: key, via: opener.path })));
  rec.issues.push(...got.issues.filter((i) => !/^(motion-endless)$/.test(i.det)).map((i) => ({ ...i, where: key })));
  const add = (rule, det, detail) => rec.issues.push({ rule, det, where: key, sel: s.sel, text: s.name || opener.name, detail });
  if (/dialog/.test(s.role)) {
    if (!s.named) add('UX-51', 'dialog', 'dialog without a name');
    if (!s.hasFocus) add('UX-51', 'dialog', 'focus does not go into the dialog');
    const head = (s.heading || s.name || '').toLowerCase(), from = (opener.name || '').toLowerCase();
    if (head && from && from.length < 40 && !head.split(/\s+/).some((w) => w.length > 3 && from.includes(w))) add('UX-06', 'title-mismatch', `"${opener.name}" opens "${s.heading || s.name}"`);
    if (!view.touch) { let out = 0; for (let i = 0; i < Math.min(14, got.units.length + 3); i++) { await page.keyboard.press('Tab'); const inside = await page.evaluate((sel) => { const e = document.querySelector(sel); return !e || e.contains(document.activeElement) || document.activeElement === document.body; }, s.sel); if (!inside) out++; } if (out) add('UX-51', 'dialog', 'Tab leaves the dialog'); }
  }
  if (view.height && s.box[3] > view.height + 2) { const scrolls = await page.evaluate((sel) => { const e = document.querySelector(sel); return e && [e, ...e.querySelectorAll('*')].some((x) => x.scrollHeight > x.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(x).overflowY)); }, s.sel); if (!scrolls) add('UI-16', 'clipped', 'higher than the window and does not scroll'); }
  if (s.box[0] < -2 || s.box[0] + s.box[2] > view.width + 2) add('UI-16', 'clipped', 'goes out of the window');
  // controls inside that open more, one level down
  if (depth < 2) for (const u of got.units.filter((x) => (x.haspopup && x.haspopup !== 'false') || x.expanded === 'false').slice(0, 4)) {
    const inner = { ...u, surface: key };
    const r = await press(page, inner, { rec, shot, cfg, view, ctx, go, depth: depth + 1 }).catch(() => null);
    if (r) rec.presses.push({ ...r, via: key });
    await page.keyboard.press('Escape'); await settle(page, 150, 800);
    if (!(await page.locator(s.sel).count())) { sur.innerEscape = 'closed everything'; break; }
  }
  // Escape and focus return
  const there = await page.locator(s.sel).count();
  if (there) {
    const before = await page.evaluate(() => window.__uxa.surfaces().length);
    await page.keyboard.press('Escape');
    const exit = await sampleMotion(page, 250); await settle(page, 150, 900);
    const left = await page.evaluate(() => window.__uxa.surfaces().length);
    sur.escape = left < before; sur.exitMotion = exit.length; sur.enterMotion = (res.motion || []).length;
    if (!sur.escape && !/status|alert|tooltip/.test(s.role)) add(/dialog/.test(s.role) ? 'UX-51' : 'UX-46', /dialog/.test(s.role) ? 'dialog' : 'keyboard', 'Escape does not close it');
    else if (sur.escape) {
      const back = await page.evaluate((p) => { const o = document.querySelector(p); const a = document.activeElement; return !!o && (o === a || o.contains(a)); }, opener.path);
      sur.focusReturn = back; if (!back && !view.touch) add(/dialog/.test(s.role) ? 'UX-51' : 'UX-46', /dialog/.test(s.role) ? 'dialog' : 'keyboard', 'focus does not return to the opener');
      if (sur.enterMotion && !exit.length) add('MO-12', 'motion-exit', 'it moves in and vanishes at once');
    }
  }
  rec.surfaces.push(sur);
}

/** Tab through the page: order, visibility of focus, traps. */
async function walkKeyboard(page, rec) {
  await page.evaluate(() => { document.activeElement?.blur?.(); scrollTo(0, 0); });
  const seen = [], max = Math.min(60, rec.units.length + 6); let lost = 0;
  for (let i = 0; i < max; i++) {
    const rest = await page.evaluate(() => { window.__rest = window.__rest || new Map(); return null; }); void rest;
    await page.keyboard.press('Tab'); await page.waitForTimeout(70);
    const f = await page.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const cs = getComputedStyle(e), r = e.getBoundingClientRect(), get = (x) => { const c = getComputedStyle(x); return [c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 ? c.outlineWidth + c.outlineColor : '', c.boxShadow, c.backgroundColor, c.borderTopColor, c.textDecorationLine, c.color, c.opacity].join('|'); };
      const on = get(e) + (e.parentElement ? get(e.parentElement) : ''); const path = window.__uxa.cssPath(e);
      const tr = e.style.transition; e.style.transition = 'none'; e.blur(); const off = get(e) + (e.parentElement ? get(e.parentElement) : ''); e.focus({ preventScroll: true }); e.style.transition = tr;
      const mid = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
      return { path, name: window.__uxa.labelText(e).slice(0, 60), top: Math.round(r.top + scrollY), left: Math.round(r.left), visible: on !== off || cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0, covered: !!mid && mid !== e && !e.contains(mid) && !mid.contains(e) && r.width > 2, small: r.width < 2 };
    });
    if (!f) { lost++; if (lost > 2) break; seen.push({ path: 'body' }); continue; }
    if (seen.length && seen[0].path === f.path && seen.length > 2) break;
    if (seen.length > 1 && seen[seen.length - 1].path === f.path) { rec.issues.push({ rule: 'UX-46', det: 'keyboard', where: 'page', sel: f.path, text: f.name, detail: 'focus does not move on (trap)' }); break; }
    seen.push(f);
    if (!f.visible && !f.small) rec.issues.push({ rule: 'UI-20', det: 'focus-visible', where: 'page', sel: f.path, text: f.name, detail: 'nothing changes on focus' });
    if (f.covered && !f.small) rec.issues.push({ rule: 'UI-20', det: 'focus-visible', where: 'page', sel: f.path, text: f.name, detail: 'focused, but covered by another element' });
  }
  const jumps = []; const real = seen.filter((s) => s.top !== undefined && !s.small); for (let i = 1; i < real.length; i++) if (real[i].top < real[i - 1].top - 400) jumps.push(`${real[i - 1].name} â†’ ${real[i].name}`);
  if (jumps.length > 1) rec.issues.push({ rule: 'UX-46', det: 'keyboard', where: 'page', sel: '', text: '', detail: 'focus order jumps up: ' + jumps.slice(0, 3).join('; ') });
  const reached = new Set(seen.map((s) => s.path)); const not = rec.units.filter((u) => u.surface === 'page' && u.role !== 'fake' && !reached.has(u.path) && !/(menuitem|option|tab|radio)/.test(u.role));
  return { steps: seen.length, order: seen.slice(0, 40).map((s) => s.name || s.path), notReached: seen.length >= max ? undefined : not.slice(0, 10).map((u) => u.name) };
}

/** Does anything answer the pointer? */
async function hoverStates(page, rec) {
  const seen = new Set(); let n = 0;
  for (const u of rec.units.filter((x) => x.surface === 'page' && /^(button|link|tab|switch)$/.test(x.role) && !x.disabled)) {
    if (seen.has(u.shape) || n++ > 25) continue; seen.add(u.shape);
    const loc = page.locator(u.path).first();
    const get = () => loc.evaluate((e) => { const f = (x) => { const c = getComputedStyle(x); return [c.backgroundColor, c.color, c.borderTopColor, c.boxShadow, c.opacity, c.transform, c.textDecorationLine, c.backgroundImage, c.filter].join('|'); }; return f(e) + [...e.children].slice(0, 4).map(f).join('') + (e.parentElement ? f(e.parentElement) : ''); }).catch(() => '');
    await page.mouse.move(2, 2); const a = await get();
    try { await loc.hover({ timeout: 900 }); } catch { continue; }
    await page.waitForTimeout(170); const b = await get();
    if (a && a === b && !u.current) rec.issues.push({ rule: 'UI-19', det: 'no-hover', where: 'page', sel: u.path, text: u.name, detail: 'does not answer the pointer' });
  }
  await page.mouse.move(2, 2);
}

/** Press like a person: keyboard for things off screen, tap on touch, click otherwise. */
async function pressIt(page, loc, u, view) {
  if (u.box && (u.box[1] + u.box[3] <= 0 || u.box[0] + u.box[2] <= 0)) { await loc.focus(); await page.keyboard.press('Enter'); return; }
  if (view.touch) await loc.tap({ timeout: 2500 }); else await loc.click({ timeout: 2500 });
}
