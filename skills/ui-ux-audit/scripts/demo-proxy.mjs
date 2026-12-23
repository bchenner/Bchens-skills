// The working demo, rung 1: one address that serves the REAL app, today's version or the improved one,
// on the same path and the same session, with a small switch and a list of what changed.
//   node uxa.mjs demo <audit-dir> [--port 3300]
// audit.json: targets.today, targets.improved. findings.json: each finding may have
//   demo: { path: "/orders", steps: [{ click: "Add order" }, { fill: ["Item name", "x"] }, { press: "Enter" }], point: "text or css" }
import http from 'node:http';
import path from 'node:path';
import { loadConfig, readJson, esc } from './lib/files.mjs';

export function demo(dir, flags = {}) {
  const cfg = loadConfig(dir), port = +(flags.port ?? 3300);
  const T = { today: new URL(cfg.targets?.today || cfg.base), improved: new URL(cfg.targets?.improved || cfg.base) };
  const list = () => readJson(path.join(dir, 'findings.json'), { findings: [] }).findings.filter((f) => f.demo && f.status === 'fixed').sort((a, b) => a.sev.localeCompare(b.sev));
  const server = http.createServer((req, res) => {
    const v = /(?:^|;\s*)uxa_v=improved/.test(req.headers.cookie || '') ? 'improved' : 'today', up = T[v];
    if (req.url === '/__uxa/list') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(list().map((f) => ({ id: f.id, sev: f.sev, title: f.title, today: f.today, fix: f.fix, demo: f.demo })))); }
    const headers = { ...req.headers, host: up.host }; delete headers['accept-encoding'];
    if (headers.origin) headers.origin = up.origin; if (headers.referer) headers.referer = headers.referer.replace(`localhost:${port}`, up.host);
    const p = http.request({ host: up.hostname, port: up.port, path: up.pathname.replace(/\/$/, '') + req.url, method: req.method, headers }, (r) => {
      const h = { ...r.headers }; delete h['content-security-policy']; delete h['content-length']; delete h['x-frame-options'];
      if (h.location) h.location = h.location.replace(up.origin, `http://localhost:${port}`);
      const html = /text\/html/.test(h['content-type'] || '');
      res.writeHead(r.statusCode, h);
      if (!html) return r.pipe(res);
      let body = ''; r.setEncoding('utf8'); r.on('data', (c) => { body += c; });
      r.on('end', () => res.end(body.includes('</body>') ? body.replace('</body>', BAR(v, cfg.name) + '</body>') : body + BAR(v, cfg.name)));
    });
    p.on('error', (e) => { res.writeHead(502, { 'content-type': 'text/plain' }); res.end(`${v} (${up.origin}) is not running: ${e.message}`); });
    req.pipe(p);
  });
  server.listen(port, () => console.log(`demo: http://localhost:${port}  (today ${T.today.origin}, improved ${T.improved.origin})`));
  return server;
}

const BAR = (v, name) => `<div id="uxa-bar" data-v="${v}"></div><script>(${bar.toString()})(${JSON.stringify(v)}, ${JSON.stringify(esc(name))})</script>`;

function bar(v, name) {
  if (window.__uxaBar) return; window.__uxaBar = 1;
  const host = document.getElementById('uxa-bar'), root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{all:initial} .b{position:fixed;z-index:2147483647;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px;border-radius:12px;background:#111317ee;color:#eceef2;font:13px/1.2 system-ui,sans-serif;box-shadow:0 8px 30px #0008;border:1px solid #ffffff22;max-width:calc(100vw - 24px)}
    button{font:inherit;color:inherit;background:transparent;border:0;border-radius:8px;padding:8px 12px;cursor:pointer;min-height:36px;white-space:nowrap}
    button:hover{background:#ffffff14} button[aria-pressed=true]{background:#eceef2;color:#111317;font-weight:600} button:focus-visible{outline:2px solid #8fb0ff;outline-offset:1px}
    .sep{width:1px;align-self:stretch;background:#ffffff22;margin:0 2px}
    .p{position:fixed;z-index:2147483647;right:16px;bottom:72px;width:min(400px,calc(100vw - 32px));max-height:min(70vh,640px);overflow:auto;background:#111317f5;color:#eceef2;border:1px solid #ffffff22;border-radius:12px;padding:8px;font:13px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px #000a}
    .p[hidden]{display:none} .i{display:block;width:100%;text-align:left;padding:10px;border-radius:8px;white-space:normal} .i b{display:block;margin-bottom:2px} .i small{color:#a3aab8} .tag{font-size:11px;font-weight:700;border:1px solid #ffffff33;border-radius:5px;padding:0 5px;margin-right:6px}
    .note{position:fixed;z-index:2147483647;left:50%;top:16px;transform:translateX(-50%);max-width:min(560px,calc(100vw - 32px));background:#111317f5;color:#eceef2;border-radius:10px;padding:10px 14px;font:13px/1.45 system-ui,sans-serif;border:1px solid #ffffff22}
    @media (max-width:520px){.lbl{display:none}}
  </style>
  <div class="b" role="toolbar" aria-label="Demo"><span class="lbl" style="padding:0 8px;color:#a3aab8">${name} demo</span>
    <button data-v="today" aria-pressed="${v === 'today'}">Today</button><button data-v="improved" aria-pressed="${v === 'improved'}">Improved</button><span class="sep"></span><button id="ch" aria-expanded="false" aria-controls="pl">What changed</button></div>
  <div class="p" id="pl" hidden role="region" aria-label="What changed"></div>`;
  const go = (to) => { document.cookie = 'uxa_v=' + to + ';path=/;max-age=86400'; sessionStorage.setItem('uxa_scroll', String(scrollY)); location.reload(); };
  root.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.v !== v) go(b.dataset.v); }));
  const pl = root.getElementById('pl'), ch = root.getElementById('ch');
  const toggle = (open) => { pl.hidden = !open; ch.setAttribute('aria-expanded', String(open)); if (open) (pl.querySelector('button') || pl).focus(); };
  ch.addEventListener('click', () => toggle(pl.hidden));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pl.hidden) { toggle(false); ch.focus(); } });
  fetch('/__uxa/list').then((r) => r.json()).then((l) => {
    pl.innerHTML = l.length ? '' : '<p style="padding:10px">Nothing listed yet.</p>';
    for (const f of l) { const b = document.createElement('button'); b.className = 'i'; b.innerHTML = `<b><span class="tag"></span></b><small></small>`; b.querySelector('.tag').textContent = f.sev; b.querySelector('b').append(f.title); b.querySelector('small').textContent = (v === 'today' ? 'Today: ' + f.today : 'Improved: ' + f.fix); b.addEventListener('click', () => { sessionStorage.setItem('uxa_show', JSON.stringify(f)); location.href = f.demo.path; }); pl.append(b); }
  });
  const s = sessionStorage.getItem('uxa_scroll'); if (s) { sessionStorage.removeItem('uxa_scroll'); addEventListener('load', () => scrollTo(0, +s)); }
  const show = sessionStorage.getItem('uxa_show');
  if (show) {
    sessionStorage.removeItem('uxa_show'); const f = JSON.parse(show);
    const note = document.createElement('div'); note.className = 'note'; note.setAttribute('role', 'status'); note.textContent = `${f.id} · ${f.title}. ${v === 'today' ? 'Today' : 'Improved'}. Press the switch below to compare.`; root.append(note); setTimeout(() => note.remove(), 9000);
    const find = (t) => { try { const e = document.querySelector(t); if (e) return e; } catch { /* not css */ } const byLabel = [...document.querySelectorAll('button,a,[role=button],[role=tab],[role=menuitem]')].find((x) => (x.getAttribute('aria-label') || '').startsWith(t)); if (byLabel) return byLabel; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT); for (let n; (n = w.nextNode());) if ((n.getAttribute('aria-label') || '') === t || (n.children.length === 0 && n.textContent.trim() === t)) return n.closest('button,a,[role],label') || n; return null; };
    const wait = (t) => new Promise((ok) => { let k = 0; const i = setInterval(() => { const e = find(t); if (e || ++k > 40) { clearInterval(i); ok(e); } }, 150); });
    (async () => { await new Promise((r) => (document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true }))); await new Promise((r) => setTimeout(r, 1200)); for (const st of f.demo.steps || []) { if (st.click) (await wait(st.click))?.click(); if (st.fill) { const e = await wait(st.fill[0]); const inp = e && (e.matches('input,textarea') ? e : document.getElementById(e.getAttribute('for')) || e.querySelector('input,textarea')); if (inp) { const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(inp), 'value').set; set.call(inp, st.fill[1]); inp.dispatchEvent(new Event('input', { bubbles: true })); } } if (st.press) document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: st.press, bubbles: true })); await new Promise((r) => setTimeout(r, 400)); }
      if (f.demo.point) { const e = await wait(f.demo.point); if (e) { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); const r = () => { const b = e.getBoundingClientRect(); ring.style.cssText = `position:fixed;z-index:2147483646;pointer-events:none;left:${b.left - 6}px;top:${b.top - 6}px;width:${b.width + 12}px;height:${b.height + 12}px;border:2px solid #8fb0ff;border-radius:10px;transition:opacity .4s`; }; const ring = document.createElement('div'); root.append(ring); r(); addEventListener('scroll', r, { passive: true }); setTimeout(() => { ring.style.opacity = '0'; setTimeout(() => ring.remove(), 500); }, 6000); } } })();
  }
}
