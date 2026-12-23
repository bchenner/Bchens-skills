// Static scan: what the source says exists. Finds controls, dialogs, menus, routes and motion that a
// crawl may never reach (states, roles, error paths), plus raw values and motion that is off the standard.
//   node uxa.mjs scan <audit-dir>
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, walk, writeJson } from './lib/files.mjs';
import { lintMotion } from './motion-lint.mjs';

const UI = /\.(tsx|jsx|vue|svelte|astro|html?|erb|blade\.php|twig|hbs)$/;
const CSS = /\.(css|scss|less)$/;
const CTRL = /<(button|a|input|select|textarea|summary|Button|IconButton|Link|NextLink|NavLink|Checkbox|Switch|Radio\w*|Slider|Select\w*|Toggle\w*|Tabs?Trigger|\w*Trigger|\w*MenuItem|\w*Button)\b/g;
const SURF = /<((?:Alert)?Dialog(?:Content)?|Drawer(?:Content)?|Sheet(?:Content)?|Popover(?:Content)?|DropdownMenu(?:Content)?|ContextMenu\w*|Tooltip(?:Content)?|Modal|Menu|dialog)\b|role=["'](dialog|alertdialog|menu|listbox|tooltip)["']|\btoast(?:\.\w+)?\(/g;
const ATTR = /(?:aria-label|label|title|placeholder)=["'{`]+([^"'}`]+)/;
const COLOR = /#[0-9a-fA-F]{3,8}\b(?![\w-])|\brgba?\(\s*\d|\bhsla?\(\s*\d|oklch\(\s*[\d.]/;
const lineOf = (s, i) => s.slice(0, i).split('\n').length;

export function scan(dir) {
  const cfg = loadConfig(dir);
  const roots = [].concat(cfg.src || []).map((r) => path.resolve(dir, r));
  const rows = [], surfaces = [], motion = [], raw = [], strings = [], routes = [];
  for (const root of roots) {
    for (const f of walk(root, (n) => UI.test(n) || CSS.test(n) || /\.(m?js|ts)$/.test(n))) {
      const rel = path.relative(root, f).replace(/\\/g, '/');
      if (/\.(test|spec|stories)\./.test(rel)) continue;
      const src = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
      motion.push(...lintMotion(rel, src, cfg.motion));
      if (UI.test(f)) {
        for (const m of src.matchAll(CTRL)) {
          const tail = src.slice(m.index, m.index + 400);
          const text = ATTR.exec(tail)?.[1] || /^[^>]*>\s*([^<{}\n]{2,60})/.exec(tail)?.[1] || '';
          rows.push({ file: rel, line: lineOf(src, m.index), tag: m[1], text: text.trim().slice(0, 60) });
        }
        for (const m of src.matchAll(SURF)) surfaces.push({ file: rel, line: lineOf(src, m.index), what: m[0].slice(0, 40) });
        for (const m of src.matchAll(/>\s*([A-Z][^<>{}\n]{3,160})\s*</g)) strings.push({ file: rel, line: lineOf(src, m.index), text: m[1].trim() });
      }
      const tokenFile = /(tokens?|theme|globals?|variables|tailwind\.config)/i.test(path.basename(f));
      if (!tokenFile && (CSS.test(f) || UI.test(f))) {
        src.split('\n').forEach((l, i) => {
          if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;
          if (COLOR.test(l) && !/href=|id=|url\(#|fill="#|stroke="#/.test(l)) raw.push({ file: rel, line: i + 1, kind: 'color', text: l.trim().slice(0, 100) });
          const p = l.match(/\b(?:text|p|m|w|h|gap|rounded|z|duration)[a-z]*-\[[^\]]+\]/g);
          if (p) raw.push({ file: rel, line: i + 1, kind: 'arbitrary', text: p.join(' ').slice(0, 100) });
        });
      }
      const r = /(?:^|\/)(?:app|pages|routes)\/(.*?)\.(tsx|jsx|vue|svelte|astro|html)$/.exec(rel);
      if (r && (/(^|\/)\+?page$/.test(r[1]) || /(^|\/)pages\//.test(rel))) routes.push('/' + r[1].replace(/\([^)]*\)\//g, '').replace(/\/?\+?page$/, '').replace(/\/?index$/, ''));
    }
  }
  const counts = { files: new Set(rows.map((x) => x.file)).size, controls: rows.length, surfaces: surfaces.length, motion: motion.length, rawColors: raw.filter((x) => x.kind === 'color').length, arbitrary: raw.filter((x) => x.kind === 'arbitrary').length };
  const res = { scannedAt: new Date().toISOString(), roots, controls: rows, surfaces, routes: [...new Set(routes)].sort(), motion, raw, strings, counts };
  writeJson(path.join(dir, 'scan.json'), res);
  console.log(`${counts.controls} controls in ${counts.files} files, ${counts.surfaces} menus/dialogs/messages, ${res.routes.length} routes, ${counts.motion} motion spots off the standard, ${counts.rawColors} raw colors, ${counts.arbitrary} one-off values`);
  return res;
}
