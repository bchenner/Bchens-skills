// Finds motion that is off the standard (the MO rules), in CSS, in scripts and in utility classes.
// A line that must be different says why:  /* motion-ok: the reason */
const blank = (s) => s.replace(/[^\n]/g, ' ');
const TIME = /(?<![\w.-])(?:\d+\.?\d*|\.\d+)m?s\b/g;
const LAYOUT = /(?<![\w-])(?:(?:max|min)-(?:width|height)|width|height|top|left|right|bottom|inset|margin(?:-\w+)?|padding(?:-\w+)?|font-size|flex-basis|grid-template-\w+)(?![\w-])/;
const DURATIONS = ['0', '70', '75', '100', '120', '130', '150', '180', '200', '260', '300', '320', '400'];
const overshoots = (args) => { const p = args.split(',').map(Number); return p.length === 4 && (p[1] < 0 || p[1] > 1 || p[3] < 0 || p[3] > 1); };

/** → [{ file, line, rule, why, text }]. `only`: a Set of 1-based lines to report. */
export function lintMotion(rel, source, cfg = {}, only) {
  const src = String(source || '').replace(/\r\n/g, '\n');
  const js = /\.(m?[jt]sx?|vue|svelte|astro)$/.test(rel), css = /\.(css|scss|less|html?|vue|svelte|astro)$/.test(rel), out = [];
  if (!js && !css) return out;
  const raw = src.split('\n');
  let code = src.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/<!--[\s\S]*?-->/g, blank);
  if (js) code = code.replace(/(^|[\s;{}(,])\/\/[^\n]*/g, (m, a) => a + blank(m.slice(a.length)));
  const starts = [0]; for (let i = 0; i < code.length; i++) if (code.charCodeAt(i) === 10) starts.push(i + 1);
  const lineAt = (i) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= i) lo = mid; else hi = mid - 1; } return lo + 1; };
  const tokens = cfg.tokens ? new RegExp(cfg.tokens) : null, allowed = (cfg.durations || []).map(String).concat(DURATIONS);
  const hit = (i, rule, why) => {
    const n = lineAt(i); if (only && !only.has(n)) return;
    const near = (raw[n - 1] || '') + (/^\s*(\/\*|\/\/|<!--|\{\/\*)/.test(raw[n - 2] || '') ? raw[n - 2] : '');
    if (/motion-ok:\s*(?!\*\/)\S{2,}/.test(near)) return;
    if (!out.some((o) => o.line === n && o.rule === rule)) out.push({ file: rel, line: n, rule, why, text: (raw[n - 1] || '').trim().slice(0, 120) });
  };
  if (css || /<style|styled|css`/.test(code)) {
    for (const m of code.matchAll(/(?<![\w-])(transition|animation)((?:-(?:duration|timing-function|property))?)\s*:\s*([^;}\n]{2,200})/g)) {
      const isT = m[1] === 'transition', v = m[3], plain = v.replace(/var\([^()]*(?:\([^()]*\))?[^()]*\)/g, ' '), endless = /\binfinite\b/.test(plain);
      const times = (plain.match(TIME) || []).filter((t) => !/^0*\.?0*m?s$/.test(t) && t !== '0.01ms' && t !== '.01ms');
      if (times.length && !endless && !(tokens && tokens.test(v))) hit(m.index, 'MO-03', 'a time of its own: ' + times.join(' '));
      for (const c of plain.matchAll(/cubic-bezier\(([^)]*)\)/g)) if (overshoots(c[1])) hit(m.index, 'MO-02', 'overshoot ' + c[0]);
      if (isT && m[2] !== '-duration' && m[2] !== '-timing-function') { if (/(?<![\w-])all(?![\w-])/.test(plain)) hit(m.index, 'MO-06', 'transition: all'); else if (LAYOUT.test(plain)) hit(m.index, 'MO-06', 'moves layout: ' + plain.trim().slice(0, 60)); }
      if (endless && !/spin|progress|sweep|load|busy|skeleton|dots?\b/i.test(v)) hit(m.index, 'MO-08', 'endless: ' + v.trim().slice(0, 60));
    }
    for (const m of code.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)) {
      let i = m.index + m[0].length, d = 1; const a = i;
      while (i < code.length && d) { if (code[i] === '{') d++; else if (code[i] === '}') d--; i++; }
      const b = code.slice(a, i); if (/spin|loader/i.test(m[1])) continue;
      const far = [...b.matchAll(/translate\w*\(([^)]*)\)/g)].some((t) => (t[1].match(/-?\d+(?:\.\d+)?px/g) || []).some((p) => Math.abs(parseFloat(p)) > 40));
      if (/blur\(/.test(b) || /rotate\(/.test(b) || far) hit(m.index, 'MO-07', 'blur, tilt or far travel in ' + m[1]);
    }
  }
  if (js) {
    for (const m of code.matchAll(/(?<![\w-])transition-all\b/g)) hit(m.index, 'MO-06', 'transition-all');
    for (const m of code.matchAll(/(?<![\w-])transition-\[([^\]]*)\]/g)) if (/\b(width|height|top|left|margin|padding)\b/.test(m[1])) hit(m.index, 'MO-06', m[0]);
    for (const m of code.matchAll(/(?<![\w-])duration-(?:\[[^\]]+\]|\d+)/g)) if (!allowed.includes(m[0].slice(9))) hit(m.index, 'MO-03', m[0]);
    for (const m of code.matchAll(/(?<![\w-])animate-(?:bounce|ping|pulse)\b/g)) { const n = lineAt(m.index); if (!/skeleton|loading|busy|pending/i.test((raw[n - 1] || '') + (raw[n - 2] || '') + rel)) hit(m.index, 'MO-08', m[0]); }
    for (const m of code.matchAll(/type:\s*["']spring["'][^}]*\bbounce:\s*(0?\.\d+|[1-9])/g)) if (parseFloat(m[1]) > 0) hit(m.index, 'MO-02', 'a spring with bounce');
    for (const m of code.matchAll(/\brepeat:\s*Infinity\b/g)) hit(m.index, 'MO-08', 'repeat: Infinity');
    for (const m of code.matchAll(/(?:animate|initial|exit)=\{\{[^}]*\b(height|width|top|left)\s*:/g)) hit(m.index, 'MO-06', 'moves layout: ' + m[1]);
    for (const m of code.matchAll(/(?:initial|exit)=\{\{[^}]*\b[xy]:\s*-?(\d+)/g)) if (+m[1] > 40) hit(m.index, 'MO-07', `travels ${m[1]} px`);
    for (const m of code.matchAll(/(?:initial|exit|animate)=\{\{[^}]*(?:filter:\s*["']blur|rotate:\s*-?[1-9])/g)) hit(m.index, 'MO-07', 'blur or tilt');
    for (const m of code.matchAll(/transition=\{\{[^}]*duration:\s*([\d.]+)/g)) if (+m[1] > 0.6) hit(m.index, 'MO-03', `${m[1]} s`);
    for (const m of code.matchAll(/["'](?:linear|ease-out|ease-in|ease-in-out)["']\s*,\s*["']?(?:infinite)/g)) hit(m.index, 'MO-08', m[0]);
  }
  return out.sort((a, b) => a.line - b.line);
}
export const describe = (hits) => hits.map((h) => `${h.file}:${h.line} ${h.rule} ${h.why}\n    ${h.text}`).join('\n');
