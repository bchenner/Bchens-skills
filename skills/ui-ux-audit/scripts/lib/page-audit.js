// Runs inside the page. Lists every control and measures what a script can measure.
// window.__uxa.collect(rootSelector?, opts) → { units, issues, facts }
// Each issue is a CANDIDATE: { rule, det, sel, text, detail }. A person or agent decides.
(() => {
  if (window.__uxa) return;
  const CONTROL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=option],[role=switch],[role=checkbox],[role=radio],[role=slider],[role=combobox],[role=spinbutton],[role=treeitem],[contenteditable=true],[tabindex]:not([tabindex="-1"])';
  const SURFACE = '[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[role=tooltip],dialog[open],[popover]:popover-open,[data-radix-popper-content-wrapper],[data-state=open][data-slot*=content],[role=alert],[role=status],[data-sonner-toast]';
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const round = Math.round;

  function visible(el) {
    if (!el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(el);
    if (cs.clipPath === 'inset(50%)' || (r.width <= 1.5 && r.height <= 1.5) || (cs.clip && cs.clip.startsWith('rect(0'))) return false;
    return true;
  }
  const srOnly = (el) => { const r = el.getBoundingClientRect(); return r.width <= 1.5 || r.height <= 1.5; };

  function cssPath(el) {
    const out = [];
    for (let e = el; e && e.nodeType === 1 && e !== document.documentElement; e = e.parentElement) {
      if (e.id && !/^(radix|:r|react-|headlessui|_R_|«)/.test(e.id) && document.querySelectorAll('#' + CSS.escape(e.id)).length === 1) { out.unshift('#' + CSS.escape(e.id)); break; }
      let s = e.localName;
      const sib = e.parentElement ? [...e.parentElement.children].filter((x) => x.localName === e.localName) : [];
      if (sib.length > 1) s += `:nth-of-type(${sib.indexOf(e) + 1})`;
      out.unshift(s);
    }
    return out.join('>');
  }
  const shape = (p) => p.replace(/:nth-of-type\(\d+\)/g, '').replace(/#[\w\\-]*\d[\w\\-]*/g, '#*');

  function labelText(el) {
    const ids = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
    if (ids.length) return clean(ids.map((i) => document.getElementById(i)?.textContent).join(' '));
    if (el.getAttribute('aria-label')) return clean(el.getAttribute('aria-label'));
    if (el.labels && el.labels.length) return clean([...el.labels].map((l) => l.textContent).join(' '));
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      if (/^(submit|button|reset)$/.test(el.type)) return clean(el.value || el.type);
      return clean(el.title || el.placeholder);
    }
    let t = '';
    const walk = (n) => { if (n.nodeType === 3) t += n.data; else if (n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true') { if (n.localName === 'img') t += ' ' + (n.alt || ''); else if (n.localName === 'svg') t += ' ' + (n.getAttribute('aria-label') || n.querySelector('title')?.textContent || ''); else if (n.getAttribute('aria-label') && n !== el) t += ' ' + n.getAttribute('aria-label'); else for (const c of n.childNodes) walk(c); if (/^(div|p|li|br|span)$/.test(n.localName)) t += ' '; } };
    walk(el);
    return clean(t) || clean(el.title);
  }
  function visibleText(el) { return clean(el.innerText); }
  function roleOf(el) {
    const r = el.getAttribute('role'); if (r) return r;
    const t = el.localName;
    if (t === 'a') return 'link'; if (t === 'button' || t === 'summary') return 'button'; if (t === 'select') return 'select'; if (t === 'textarea') return 'textbox';
    if (t === 'input') return { checkbox: 'checkbox', radio: 'radio', range: 'slider', submit: 'button', button: 'button', reset: 'button', image: 'button', number: 'number', search: 'searchbox', file: 'file', date: 'date', color: 'color' }[el.type] || 'textbox';
    return el.isContentEditable ? 'textbox' : 'generic';
  }

  // ---- color ----
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  function rgba(c) {
    if (cache.has(c)) return cache.get(c);
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data; const v = [d[0], d[1], d[2], d[3] / 255]; cache.set(c, v); return v;
  }
  const over = (a, b) => { const al = a[3] + b[3] * (1 - a[3]); return al ? [0, 1, 2].map((i) => (a[i] * a[3] + b[i] * b[3] * (1 - a[3])) / al).concat(al) : [0, 0, 0, 0]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /** The color behind an element, or null when a picture, gradient or canvas is behind it. */
  function behind(el) {
    const layers = []; let op = 1;
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== 'none' && !/^linear-gradient\((?:[^()]*,)?\s*(rgba?\([^)]*\)|transparent)\s*,\s*\1\)/.test(cs.backgroundImage)) return null;
      const c = rgba(cs.backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] > 0.995) break; }
      if (cs.position === 'fixed' && c[3] < 0.995 && e !== document.body) { /* may float over anything */ }
    }
    let base = [255, 255, 255, 1];
    if (!layers.length || layers[layers.length - 1][3] < 0.995) { const b = rgba(getComputedStyle(document.body).backgroundColor), h = rgba(getComputedStyle(document.documentElement).backgroundColor); base = b[3] > 0.99 ? b : h[3] > 0.99 ? h : (matchMedia('(prefers-color-scheme: dark)').matches && /dark/.test(getComputedStyle(document.documentElement).colorScheme) ? [18, 18, 18, 1] : base); }
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    void op; return base;
  }
  function opacityOf(el) { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; }

  // ---- text nodes ----
  function texts(root) {
    const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const t = clean(n.data); if (!t) continue;
      const el = n.parentElement; if (!el || /^(script|style|noscript|option|title)$/.test(el.localName) || el.closest('svg')) continue;
      if (!visible(el) || srOnly(el)) continue;
      out.push({ n, el, t });
    }
    return out;
  }

  function collect(rootSel, opts = {}) {
    const root = rootSel ? document.querySelector(rootSel) : document.body;
    if (!root) return { units: [], issues: [], facts: {} };
    const touch = matchMedia('(hover: none)').matches || opts.touch;
    const issues = [], units = [];
    const add = (rule, det, el, detail) => { if (issues.filter((i) => i.det === det).length < 60) issues.push({ rule, det, sel: el ? cssPath(el) : '', text: el ? (labelText(el) || visibleText(el)).slice(0, 80) : '', detail }); };

    // ---- controls ----
    const els = $$(CONTROL, root).filter((e) => visible(e) && !e.closest('[aria-hidden=true],[inert]'));
    const hidden = $$(CONTROL, root).filter((e) => !visible(e)).length;
    const rects = new Map();
    for (const el of els) {
      const r = el.getBoundingClientRect(), cs = getComputedStyle(el), name = labelText(el), role = roleOf(el), path = cssPath(el);
      rects.set(el, r);
      const vis = visibleText(el);
      const u = { role, name: name.slice(0, 120), visible: vis.slice(0, 120), path, shape: shape(path), box: [round(r.left + scrollX), round(r.top + scrollY), round(r.width), round(r.height)], tag: el.localName,
        type: (el.localName === 'button' && !el.form ? 'button' : el.type) || undefined, href: el.getAttribute('href') || undefined, disabled: el.disabled || el.getAttribute('aria-disabled') === 'true' || undefined,
        expanded: el.getAttribute('aria-expanded') ?? undefined, haspopup: el.getAttribute('aria-haspopup') ?? undefined, pressed: el.getAttribute('aria-pressed') ?? el.getAttribute('aria-checked') ?? undefined,
        current: el.getAttribute('aria-current') ?? (el.getAttribute('aria-selected') === 'true' ? 'selected' : undefined), title: el.title || undefined, cursor: cs.cursor, primary: undefined, danger: undefined };
      const bg = rgba(cs.backgroundColor);
      u.fill = bg[3] > 0.5 ? cs.backgroundColor : undefined; u.color = cs.color; u.radius = cs.borderRadius; u.height = round(r.height); u.font = cs.fontSize + '/' + cs.fontWeight;
      if (/\b(delete|remove|discard|erase|disconnect|revoke|clear all|reset|deactivate|close account|unlink|archive)\b/i.test(name)) u.danger = true;
      units.push(u);

      if (!name && role !== 'generic') add('UX-47', 'no-name', el, `${role} has no accessible name`);
      if (!vis && name && /^(button|link|tab|switch)$/.test(role) && el.querySelector('svg,img,i') && !el.title && !el.getAttribute('aria-describedby') && !el.closest('[data-state]') ) add('UX-24', 'icon-only', el, 'icon alone, no visible word and no tip attribute (check for a hover tip and a touch way)');
      if (vis && el.getAttribute('aria-label') && !clean(el.getAttribute('aria-label')).toLowerCase().includes(vis.toLowerCase().slice(0, 30))) add('UX-47', 'label-in-name', el, `name "${name}" does not contain the visible "${vis.slice(0, 40)}"`);
      if (/^(ok|okay|yes|no|submit|click here|here|more|go|continue|next|learn more|read more|details|view)$/i.test(vis)) add('UX-03', 'generic-label', el, `"${vis}" does not say what happens`);
      if (/\.\.\.$/.test(vis)) add('UX-05', 'ellipsis', el, 'three dots, not …');
      if (u.disabled && /^(button|link|switch|checkbox|tab)$/.test(role) && !el.title && !el.getAttribute('aria-describedby')) add('UX-25', 'disabled-reason', el, 'disabled, and no reason tied to it');
      if (el.matches('input,textarea') && el.readOnly) add('UX-26', 'readonly-field', el, 'a field that cannot be typed in');
      if (el.localName === 'select' && el.options.length < 2) add('UX-22', 'wrong-widget', el, 'a choice with one option');
      if (/^(switch|checkbox)$/.test(role) && /\b(don'?t|do not|disable|hide|skip|no |without|never)\b/i.test(name)) add('UX-22', 'wrong-widget', el, 'negative wording on a toggle');
      if (role === 'generic' && el.matches('[tabindex]') && !el.getAttribute('role') && el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) add('UX-47', 'focusable-no-role', el, 'takes focus, has no role');
      // target size
      const min = Math.min(r.width, r.height), inline = role === 'link' && cs.display === 'inline' && el.closest('p,li,dd,td');
      if (!inline && !/^(checkbox|radio|slider)$/.test(role)) {
        if (touch && min < 44) add('UX-52', 'target-size', el, `${round(r.width)}x${round(r.height)} px on touch`);
        else if (!touch && min < 24) add('UX-52', 'target-size', el, `${round(r.width)}x${round(r.height)} px`);
      }
      // fields
      if (el.matches('input,textarea,select') && !/^(checkbox|radio|range|submit|button|reset|file|color|hidden)$/.test(el.type)) {
        const hasVisibleLabel = (el.labels && [...el.labels].some((l) => visible(l) && !srOnly(l))) || (el.getAttribute('aria-labelledby') || '').split(/\s+/).some((i) => { const x = document.getElementById(i); return x && visible(x) && !srOnly(x); });
        const search = el.type === 'search' || /search|filter/i.test(name) || role === 'combobox';
        if (!hasVisibleLabel && !search) add('UI-26', 'field-label', el, el.placeholder ? `placeholder "${el.placeholder}" stands in for a label` : 'no visible label');
        if (touch && parseFloat(cs.fontSize) < 16) add('UX-54', 'input-attrs', el, `text ${cs.fontSize} on touch: phones zoom in`);
        if (/e-?mail/i.test(name + el.name) && el.type !== 'email' && el.inputMode !== 'email') add('UX-54', 'input-attrs', el, 'email without the email keyboard');
        if ((/password|e-?mail|^name$|first name|phone|address|zip/i.test(name)) && !el.autocomplete) add('UX-54', 'input-attrs', el, 'no autocomplete');
      }
    }
    // neighbors: destructive beside frequent
    for (const u of units.filter((x) => x.danger && /^(button|link|menuitem)$/.test(x.role))) {
      const near = units.find((v) => v !== u && !v.danger && /^(button|link)$/.test(v.role) && (() => { const a = u.box, b = v.box; const dx = Math.max(0, Math.max(a[0], b[0]) - Math.min(a[0] + a[2], b[0] + b[2])), dy = Math.max(0, Math.max(a[1], b[1]) - Math.min(a[1] + a[3], b[1] + b[3])); return Math.hypot(dx, dy) < 12; })());
      const el = document.querySelector(u.path);
      if (near) add('UX-41', 'destructive-near', el, `${u.name} is under 12 px from "${near.name}"${near.fill === u.fill && near.color === u.color ? ', same look' : ''}`);
    }
    // fake controls: pointer cursor, or onclick, with no role and no focus
    for (const el of $$('*', root)) {
      if (el.closest('a,button,label,summary,select,input,[role],[tabindex],[contenteditable]')) continue;
      const cs = getComputedStyle(el);
      if ((cs.cursor === 'pointer' && (!el.parentElement || getComputedStyle(el.parentElement).cursor !== 'pointer') || el.hasAttribute('onclick')) && visible(el)) { add('UX-21', 'fake-control', el, 'looks clickable (pointer), but has no role and no keyboard'); units.push({ role: 'fake', name: visibleText(el).slice(0, 80), visible: visibleText(el).slice(0, 80), path: cssPath(el), shape: shape(cssPath(el)), box: (({ left, top, width, height }) => [round(left + scrollX), round(top + scrollY), round(width), round(height)])(el.getBoundingClientRect()), tag: el.localName }); }
    }
    // duplicate commands on one screen
    const same = new Map();
    for (const u of units) if (/^(button|link)$/.test(u.role) && u.name && u.name.length < 40) { const k = u.role + '|' + u.name.toLowerCase() + '|' + (u.href || ''); same.set(k, [...(same.get(k) || []), u]); }
    for (const [, l] of same) if (l.length > 1 && new Set(l.map((u) => u.shape)).size > 1) add('UX-12', 'duplicate-command', document.querySelector(l[0].path), `"${l[0].name}" is in ${l.length} places on this screen`);

    // ---- text ----
    const T = texts(root), sizes = {}, weights = {}, colors = {};
    for (const { n, el, t } of T) {
      const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize), fw = +cs.fontWeight || 400;
      sizes[cs.fontSize] = (sizes[cs.fontSize] || 0) + 1; weights[fw] = (weights[fw] || 0) + 1;
      if (fs < 12) add('UI-05', 'small-text', el, `${cs.fontSize}`);
      const bg = behind(el);
      const disabled = el.closest('[disabled],[aria-disabled=true]');
      if (bg && !disabled) {
        const fg = over([...rgba(cs.color).slice(0, 3), rgba(cs.color)[3] * opacityOf(el)], bg); const c = ratio(fg, bg); const need = fs >= 24 || (fs >= 18.66 && fw >= 700) ? 3 : 4.5;
        colors[cs.color] = (colors[cs.color] || 0) + 1;
        if (c < need - 0.02) add('UI-03', 'contrast', el, `${c.toFixed(2)}:1, needs ${need}:1 (${cs.fontSize})`);
      } else if (!bg && !disabled) { const key = 'text-on-image'; if (issues.filter((i) => i.det === key).length < 8) add('UI-25', key, el, 'text over a picture or gradient: measure the worst point'); }
      // clipped
      const rg = document.createRange(); rg.selectNodeContents(n); const tr = rg.getBoundingClientRect();
      for (let e = el, k = 0; e && e !== document.body && k < 4; e = e.parentElement, k++) {
        const s = getComputedStyle(e);
        if (/hidden|clip/.test(s.overflowX + s.overflowY)) { const er = e.getBoundingClientRect(); if (tr.right > er.right + 1.5 || tr.bottom > er.bottom + 2 || tr.left < er.left - 1.5) { if (er.width > 2 && er.height > 2) add('UI-16', 'clipped', el, `"${t.slice(0, 40)}" is cut${s.textOverflow === 'ellipsis' ? ' with an ellipsis' : ''}${/\d/.test(t) && t.length < 16 ? ' (data!)' : ''}${e.title || el.title ? ', title attribute present' : ', no way to read it all'}`); break; } }
        if (/auto|scroll/.test(s.overflowX + s.overflowY)) break;
      }
      if (/\b(undefined|NaN|null|\[object|Error:|Exception|stack trace|ECONN|500|404)\b/.test(t) && !/^\$?\d/.test(t)) add('UX-38', 'raw-error', el, `"${t.slice(0, 60)}"`);
      if (/\b(API|JSON|URL|UUID|token|webhook|endpoint|payload|boolean|cron|RLS|SQL|env|localhost|OAuth|callback|config)\b/.test(t) && !el.closest('pre,code')) add('UX-02', 'raw-words', el, `"${t.slice(0, 80)}"`);
      if (/\p{Extended_Pictographic}/u.test(t) && !/[©®™]/.test(t)) add('UI-10', 'emoji-icon', el, t.slice(0, 20));
    }
    // explainer sentences in chrome
    for (const p of $$('p,[data-slot=card-description],[data-slot=dialog-description]', root)) { const t = visibleText(p); if (visible(p) && t.length > 90 && !p.closest('article,[data-prose],.prose')) add('UX-04', 'explainer', p, `${t.split(/\s+/).length} words: "${t.slice(0, 90)}"`); }
    // case mix
    const labels = units.filter((u) => /^(button|tab|menuitem)$/.test(u.role) && /^[A-Za-z][A-Za-z' ]+$/.test(u.visible) && u.visible.includes(' ')).map((u) => u.visible);
    const title = labels.filter((l) => l.split(' ').filter((w) => w.length > 3).slice(0).every((w, i) => /^[A-Z]/.test(w)) && l.split(' ').filter((w) => w.length > 3).length > 1);
    if (title.length && title.length < labels.length) issues.push({ rule: 'UX-05', det: 'case-mix', sel: '', text: title.slice(0, 5).join(' | '), detail: `${title.length} of ${labels.length} labels use Title Case` });

    // ---- surfaces, boxes ----
    const bgs = {}, radii = {}, heights = {};
    for (const el of $$('*', root)) {
      if (el.closest('svg') || !visible(el)) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      const c = rgba(cs.backgroundColor); if (c[3] > 0.02 && r.width > 60 && r.height > 24) bgs[cs.backgroundColor] = (bgs[cs.backgroundColor] || 0) + 1;
      if (cs.borderTopLeftRadius !== '0px' && r.width > 12) radii[cs.borderTopLeftRadius] = (radii[cs.borderTopLeftRadius] || 0) + 1;
      if (el.matches('button,input:not([type=checkbox]):not([type=radio]),select,[role=button]')) heights[round(r.height)] = (heights[round(r.height)] || 0) + 1;
    }
    const boxed = (el) => { const cs = getComputedStyle(el); return parseFloat(cs.borderTopWidth) > 0 && parseFloat(cs.borderLeftWidth) > 0 && rgba(cs.borderTopColor)[3] > 0.03 && el.getBoundingClientRect().width > 120 && el.getBoundingClientRect().height > 40 && !el.matches('button,input,select,textarea,a,table'); };
    for (const el of $$('div,section,article,li,form,fieldset,ul,dl', root)) if (visible(el) && boxed(el)) { let d = 1; for (let p = el.parentElement; p && p !== root; p = p.parentElement) if (boxed(p)) d++; if (d >= 3) add('UI-15', 'nested-boxes', el, `${d} boxes inside each other`); }
    // controls in a row with different heights
    const rows = new Map(); for (const u of units) if (/^(button|textbox|select|searchbox|combobox|number)$/.test(u.role) && u.tag !== 'textarea' && u.box[3] < 60) { const pe = document.querySelector(u.path)?.parentElement; if (pe) rows.set(pe, [...(rows.get(pe) || []), u]); }
    for (const [p, l] of rows) { const hs = [...new Set(l.map((u) => u.box[3]))]; const line = Math.max(...l.map((u) => u.box[1] + u.box[3] / 2)) - Math.min(...l.map((u) => u.box[1] + u.box[3] / 2)) < 10; if (l.length > 1 && line && hs.length > 1 && Math.max(...hs) - Math.min(...hs) >= 1 && l.every((u) => u.fill || parseFloat(getComputedStyle(document.querySelector(u.path)).borderTopWidth) > 0)) add('UI-08', 'row-height', p, `controls in one row are ${hs.join(', ')} px high`); }
    // near-aligned left edges among siblings
    for (const p of $$('div,section,ul,form,main', root)) { if (p.children.length < 3 || p.children.length > 30) continue; const ls = [...p.children].filter((c) => visible(c) && getComputedStyle(c).position === 'static').map((c) => c.getBoundingClientRect().left); for (let i = 1; i < ls.length; i++) { const d = Math.abs(ls[i] - ls[0]); if (d >= 1 && d <= 3) { add('UI-12', 'near-align', p, `left edges differ by ${d.toFixed(1)} px`); break; } } }
    // tabular numbers
    const numCells = $$('td,[role=cell]', root).filter((e) => visible(e) && /^[\s$€£+\-]?[\d.,]+%?$/.test(clean(e.textContent)) && clean(e.textContent).length > 1);
    for (const c of numCells.slice(0, 200)) { const cs = getComputedStyle(c); if (!/tabular/.test(cs.fontVariantNumeric) && !/mono/i.test(cs.fontFamily)) { add('UI-11', 'tabular', c, 'numbers in a table without tabular figures'); break; } }
    for (const c of numCells.slice(0, 200)) { const cs = getComputedStyle(c); if (!/right|end/.test(cs.textAlign) && !/flex-end|end/.test(cs.justifyContent)) { add('UX-55', 'table', c, 'number column is not on the right'); break; } }
    for (const t of $$('table', root)) if (visible(t) && t.tBodies[0] && t.tBodies[0].rows.length > 1 && !t.querySelector('th')) add('UX-55', 'table', t, 'a table without header cells');
    // images
    for (const im of $$('img', root)) if (visible(im)) { if (!im.hasAttribute('alt')) add('UI-27', 'img', im, 'no alt'); if (im.complete && im.naturalWidth === 0) add('UI-27', 'img', im, 'broken picture'); if (!im.getAttribute('width') && !im.style.aspectRatio && getComputedStyle(im).aspectRatio === 'auto' && im.loading === 'lazy') add('UI-17', 'layout-shift', im, 'lazy picture with no room kept'); }
    // endless motion at rest
    for (const a of document.getAnimations()) { const tm = a.effect?.getComputedTiming?.(); const el = a.effect?.target; if (!el || !root.contains(el)) continue; if (tm && tm.iterations === Infinity && a.playState === 'running') add('MO-08', 'motion-endless', el, `${a.animationName || 'animation'} never ends (${round(tm.duration)} ms)${el.closest('[aria-busy=true],[role=progressbar],[role=status]') ? ', in a busy area' : ''}`); }
    // transition: all / layout
    const seenT = new Set();
    for (const el of els) { const cs = getComputedStyle(el); const ps = cs.transitionProperty.split(',').map(clean), ds = cs.transitionDuration.split(',').map((x) => parseFloat(x) * (x.includes('ms') ? 1 : 1000)); if (ds.every((d) => !d)) continue; const k = cs.transitionProperty + cs.transitionDuration + el.localName; if (seenT.has(k)) continue; seenT.add(k); if (ps.includes('all')) add('MO-06', 'motion-layout', el, 'transition: all'); if (ps.some((p) => /^(width|height|top|left|right|bottom|margin|padding|max-height)/.test(p))) add('MO-06', 'motion-layout', el, 'transition on ' + cs.transitionProperty.slice(0, 60)); if (/cubic-bezier\([^)]*\)/.test(cs.transitionTimingFunction)) for (const m of cs.transitionTimingFunction.matchAll(/cubic-bezier\(([^)]*)\)/g)) { const p = m[1].split(',').map(Number); if (p[1] < 0 || p[1] > 1 || p[3] < 0 || p[3] > 1) add('MO-02', 'motion-curve', el, 'overshoot curve ' + m[0]); } if (Math.max(...ds) > 600) add('MO-03', 'motion-time', el, `${Math.max(...ds)} ms transition on a control`); }

    // ---- page level ----
    if (!rootSel) {
      const h1 = $$('h1').filter((h) => h.isConnected && (visible(h) || srOnly(h)));
      if (h1.length !== 1) add('UX-07', 'page-head', h1[0] || null, `${h1.length} h1 on the page`);
      if (!$$('main,[role=main]').length) add('UX-47', 'landmark', null, 'no main landmark');
      if (!document.documentElement.lang) add('UX-47', 'landmark', null, 'no lang');
      const first = els[0]; if (els.length > 12 && !$$('a[href^="#"]').some((a) => /skip/i.test(a.textContent))) add('UX-46', 'skip-link', first, 'no "skip to content" link');
      const vp = document.querySelector('meta[name=viewport]')?.content || ''; if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/.test(vp)) add('UX-50', 'zoom', null, 'zoom is off: ' + vp);
      const de = document.documentElement; if (de.scrollWidth > innerWidth + 1) { const wide = $$('body *').filter((e) => visible(e) && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('[style*=overflow],.overflow-x-auto')).slice(0, 3); add('UX-53', 'overflow', wide[0] || null, `page is ${de.scrollWidth} px wide in ${innerWidth}`); }
      const navs = $$('nav').filter(visible); for (const nv of navs) { const ls = $$('a[href]', nv).filter(visible); const here = ls.filter((a) => a.pathname === location.pathname && !a.hash); if (ls.length > 1 && here.length && !here.some((a) => a.getAttribute('aria-current')) && !/footer|legal/i.test(nv.className + (nv.getAttribute('aria-label') || '')) && !nv.closest('footer')) add('UX-08', 'current-nav', here[0], 'the current place has no aria-current'); }
      const prim = new Map(); for (const u of units) if (/^(button|link)$/.test(u.role) && u.fill && u.box[3] >= 28) { const k = u.fill; prim.set(k, [...(prim.get(k) || []), u]); }
      let best = null; for (const [k, l] of prim) { const c = rgba(k); const mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); if (mx - mn > 50 || (best === null && ratio(c, rgba(getComputedStyle(document.body).backgroundColor)) > 6)) { if (!best || l.length > best.length) best = l; } }
      if (best) { const inView = best.filter((u) => u.box[1] < innerHeight && u.box[0] >= 0); if (inView.length > 1) add('UX-14', 'primary-count', document.querySelector(inView[0].path), `${inView.length} strong buttons in the first view: ${inView.slice(0, 4).map((u) => u.name).join(' | ')}`); }
      const outs = els.filter((e) => e.matches('a[href],button')).length; if (outs === 0) add('UX-09', 'dead-end', null, 'nothing to press on this page');
    }
    const facts = { title: document.title, h1: $$('h1').map((h) => clean(h.textContent)).slice(0, 3), units: units.length, hiddenControls: hidden, sizes, weights, surfaces: Object.keys(bgs).length, surfaceColors: bgs, radii, heights, textColors: Object.keys(colors).length, words: T.reduce((s, x) => s + x.t.split(/\s+/).length, 0), scrollHeight: document.documentElement.scrollHeight };
    if (!rootSel) {
      if (Object.keys(sizes).length > 7) issues.push({ rule: 'UI-05', det: 'type-scale', sel: '', text: '', detail: `${Object.keys(sizes).length} text sizes: ${Object.keys(sizes).join(' ')}` });
      if (Object.keys(weights).length > 3) issues.push({ rule: 'UI-05', det: 'type-scale', sel: '', text: '', detail: `${Object.keys(weights).length} weights: ${Object.keys(weights).join(' ')}` });
      if (Object.keys(heights).length > 4) issues.push({ rule: 'UI-08', det: 'row-height', sel: '', text: '', detail: `${Object.keys(heights).length} control heights: ${Object.keys(heights).join(' ')}` });
      if (Object.keys(radii).length > 6) issues.push({ rule: 'UI-07', det: 'radius-count', sel: '', text: '', detail: `${Object.keys(radii).length} radii: ${Object.keys(radii).join(' ')}` });
      if (Object.keys(bgs).length > 9) issues.push({ rule: 'UI-02', det: 'surface-count', sel: '', text: '', detail: `${Object.keys(bgs).length} background colors` });
    }
    return { units, issues, facts };
  }

  function surfaces() {
    return $$(SURFACE).filter((e) => visible(e) && clean(e.textContent).length + e.querySelectorAll('*').length > 0)
      .filter((e, _, a) => !a.some((o) => o !== e && o.contains(e) && !/alert|status/.test(e.getAttribute('role') || '')))
      .map((e) => { const inner = e.matches('[role]') ? e : e.querySelector('[role=dialog],[role=menu],[role=listbox],[role=tooltip]') || e; const r = e.getBoundingClientRect(); return { sel: cssPath(e), role: inner.getAttribute('role') || e.localName, name: labelText(inner).slice(0, 80) || '', heading: clean(inner.querySelector('h1,h2,h3')?.textContent), named: !!(inner.getAttribute('aria-label') || inner.getAttribute('aria-labelledby')), modal: inner.getAttribute('aria-modal') === 'true' || e.matches('dialog:modal'), hasFocus: e.contains(document.activeElement), box: [round(r.left), round(r.top), round(r.width), round(r.height)] }; });
  }
  /** A cheap fingerprint of what is on the screen. */
  function print() {
    const t = document.body.innerText; let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
    let st = 0; for (const e of $$('[aria-expanded],[aria-pressed],[aria-checked],[aria-selected],[data-state],[open],[aria-current],[aria-sort]')) { const s = e.getAttribute('aria-expanded') + e.getAttribute('aria-pressed') + e.getAttribute('aria-checked') + e.getAttribute('aria-selected') + e.getAttribute('data-state') + e.getAttribute('aria-sort') + e.hasAttribute('open'); for (let i = 0; i < s.length; i++) st = (st * 31 + s.charCodeAt(i)) | 0; }
    let vals = ''; for (const e of $$('input,select,textarea')) vals += e.type === 'password' ? e.value.length : (e.checked ?? '') + e.value;
    return { url: location.href, text: h, state: st, vals, nodes: document.querySelectorAll('*').length, scroll: scrollY, focus: document.activeElement && document.activeElement !== document.body ? cssPath(document.activeElement) : '', surf: surfaces().length, theme: document.documentElement.className + document.documentElement.dataset.theme };
  }
  window.__uxa = { collect, surfaces, print, cssPath, labelText, visible, behind, ratio, rgba, over };
})();
