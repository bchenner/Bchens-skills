// Browser helpers: launch, safe mode, settle, and the tools that probes use.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
export const AUDIT_JS = fs.readFileSync(path.join(here, 'page-audit.js'), 'utf8');
export const AXE_JS = () => fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

export async function launch(opts = {}) {
  const { chromium } = await import('playwright');
  return chromium.launch({ headless: opts.headed ? false : true, ...(process.env.UXA_CHANNEL ? { channel: process.env.UXA_CHANNEL } : {}) });
}

/** A fresh context for one view and role. Safe mode lets only reads leave the browser. */
export async function context(browser, { view = {}, storage, safe = true, reduced = false, scheme, allow = [], webgl = true, origin } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: view.width || 1440, height: view.height || 900 }, hasTouch: !!view.touch, isMobile: !!view.touch, deviceScaleFactor: view.scale || 1,
    ...(storage && fs.existsSync(storage) ? { storageState: storage } : {}), reducedMotion: reduced ? 'reduce' : 'no-preference', colorScheme: scheme || undefined, acceptDownloads: false, locale: 'en-US',
  });
  ctx.blocked = [];
  // Headers for the app's own address only (a preview's protection bypass, for example), read from the
  // environment variable UXA_HEADERS as JSON, so a secret is never written to a file or sent to another host.
  let extra = null; try { extra = process.env.UXA_HEADERS ? JSON.parse(process.env.UXA_HEADERS) : null; } catch { extra = null; }
  const own = (u) => { try { return !!origin && new URL(u).origin === new URL(origin).origin; } catch { return false; } };
  if (safe || extra) await ctx.route('**/*', (r) => {
    const q = r.request(), m = q.method();
    const go = () => (extra && own(q.url()) ? r.continue({ headers: { ...q.headers(), ...extra } }) : r.continue());
    if (!safe || m === 'GET' || m === 'HEAD' || m === 'OPTIONS' || allow.some((a) => new RegExp(a).test(`${m} ${q.url()}`))) return go();
    ctx.blocked.push(`${m} ${q.url()}`); return r.abort('blockedbyclient');
  });
  if (webgl === false) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await ctx.addInitScript(AUDIT_JS);
  await ctx.addInitScript(() => {
    window.__shift = 0; window.__long = 0;
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch { /* not supported */ }
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long = Math.max(window.__long, e.duration); }).observe({ type: 'longtask', buffered: true }); } catch { /* not supported */ }
  });
  return ctx;
}

/** Wait until the page is quiet: no DOM change for `quiet` ms, at most `max` ms. */
export async function settle(page, quiet = 250, max = 4000) {
  await page.evaluate(([q, m]) => new Promise((done) => {
    let t = setTimeout(end, q); const stop = setTimeout(end, m);
    const o = new MutationObserver(() => { clearTimeout(t); t = setTimeout(end, q); });
    o.observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-expanded', 'data-state'] });
    function end() { o.disconnect(); clearTimeout(t); clearTimeout(stop); done(); }
  }), [quiet, max]).catch(() => {});
}
export async function open(page, url, { settleMs = 4000 } = {}) {
  const errors = []; const onErr = (e) => errors.push(String(e.message || e).slice(0, 200));
  page.on('pageerror', onErr);
  const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch((e) => ({ status: () => 0, error: e.message }));
  await page.waitForLoadState('load', { timeout: 15000 }).catch(() => {});
  await settle(page, 300, settleMs);
  page.off('pageerror', onErr);
  return { status: res?.status?.() ?? 0, url: page.url(), errors };
}
export const ensureAudit = (page) => page.evaluate(`if(!window.__uxa){${AUDIT_JS}}`);

/** Everything a click started, sampled for `ms`. */
export async function sampleMotion(page, ms = 500) {
  return page.evaluate((ms) => new Promise((done) => {
    const seen = new Map(), t0 = performance.now();
    const tick = () => {
      for (const a of document.getAnimations()) {
        const e = a.effect, el = e?.target; if (!el) continue;
        const t = e.getComputedTiming(), k = e.getKeyframes ? e.getKeyframes() : [];
        const props = [...new Set(k.flatMap((f) => Object.keys(f).filter((p) => !/^(offset|easing|composite|computedOffset)$/.test(p))))];
        const id = window.__uxa.cssPath(el) + '|' + props.join() + '|' + (a.animationName || a.transitionProperty || '');
        if (!seen.has(id)) seen.set(id, { el: window.__uxa.cssPath(el), name: a.animationName || a.transitionProperty || 'script', props, ms: Math.round(t.duration), easing: t.easing === 'linear' && k[0] ? k[0].easing : t.easing, endless: t.iterations === Infinity, at: Math.round(performance.now() - t0) });
      }
      if (performance.now() - t0 < ms) requestAnimationFrame(tick); else done([...seen.values()].slice(0, 60));
    };
    tick();
  }), ms).catch(() => []);
}

/** Tools for probes: each returns plain data. */
export function tools(page, base) {
  return {
    page, base,
    goto: (p) => open(page, new URL(p, base).href),
    settle: (q, m) => settle(page, q, m),
    motion: (ms) => sampleMotion(page, ms),
    audit: async (sel) => { await ensureAudit(page); return page.evaluate((s) => window.__uxa.collect(s), sel || null); },
    contrast: async (sel) => { await ensureAudit(page); return page.locator(sel).first().evaluate((el) => { const bg = window.__uxa.behind(el); if (!bg) return null; return window.__uxa.ratio(window.__uxa.over(window.__uxa.rgba(getComputedStyle(el).color), bg), bg); }); },
    box: (sel) => page.locator(sel).first().boundingBox(),
    count: (sel) => page.locator(sel).filter({ visible: true }).count(),
    text: (sel) => page.locator(sel).first().innerText(),
    attr: (sel, a) => page.locator(sel).first().getAttribute(a),
    focused: () => page.evaluate(() => { const e = document.activeElement; return e && e !== document.body ? { tag: e.localName, text: (e.innerText || e.getAttribute('aria-label') || e.name || '').slice(0, 60), id: e.id } : null; }),
    tab: async (n = 1) => { for (let i = 0; i < n; i++) await page.keyboard.press('Tab'); },
    /** Did the page shift while fn ran? */
    shift: async (fn) => { await page.evaluate(() => { window.__shift = 0; }); await fn(); await settle(page, 400, 3000); return page.evaluate(() => window.__shift); },
    /** Time from the press to the first change people can see. */
    ack: async (sel) => { const loc = page.locator(sel).first(); await page.evaluate(() => { window.__ack = null; addEventListener('click', () => { const t = performance.now(); const o = new MutationObserver(() => { if (window.__ack == null) { window.__ack = performance.now() - t; o.disconnect(); } }); o.observe(document, { subtree: true, childList: true, attributes: true, characterData: true }); }, { capture: true, once: true }); }); await loc.click(); await page.waitForTimeout(1500); return page.evaluate(() => window.__ack); },
    /** Frames of a movement, slowed down. Returns file paths. */
    frames: async (fn, dir, n = 8, rate = 0.1) => { fs.mkdirSync(dir, { recursive: true }); await page.evaluate((r) => { window.__slow = setInterval(() => document.getAnimations().forEach((a) => { a.playbackRate = r; }), 4); }, rate); await fn(); const out = []; for (let i = 0; i < n; i++) { const f = path.join(dir, `f${String(i).padStart(2, '0')}.png`); await page.screenshot({ path: f }); out.push(f); await page.waitForTimeout(120); } await page.evaluate(() => { clearInterval(window.__slow); document.getAnimations().forEach((a) => { a.playbackRate = 1; }); }); return out; },
  };
}
