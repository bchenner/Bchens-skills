import fs from 'node:fs';
import path from 'node:path';

export const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch (e) { if (d !== undefined && e.code === 'ENOENT') return d; throw new Error(`${f}: ${e.message}`); } };
export const writeJson = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); };
export const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'root';
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function listJson(dir) { return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => readJson(path.join(dir, f))) : []; }
export function walk(dir, test, skip = /(^|[\\/])(node_modules|\.git|\.next|dist|build|out|coverage|vendor|\.turbo|\.svelte-kit)([\\/]|$)/) {
  const out = []; if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (skip.test(p.slice(dir.length))) continue; if (e.isDirectory()) out.push(...walk(p, test, skip)); else if (test(e.name)) out.push(p); }
  return out;
}
export function loadConfig(dir) {
  const c = readJson(path.join(dir, 'audit.json'));
  c.dir = path.resolve(dir);
  c.views ||= [{ id: 'desktop', width: 1440, height: 900 }, { id: 'phone', width: 390, height: 844, touch: true }];
  c.roles ||= [{ id: 'visitor' }]; c.routes ||= []; c.mode ||= 'safe';
  return c;
}
