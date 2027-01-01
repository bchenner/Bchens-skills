#!/usr/bin/env node
// Serves the practice upload pages on this computer only, and stops by itself after 30 minutes.
import fs from 'node:fs';
import http from 'node:http';

const read = (name) => fs.readFileSync(new URL(`../fixtures/${name}`, import.meta.url));
const youtube = read('practice.html'), social = read('practice-social.html');
const pages = { '/': youtube, '/youtube': youtube, '/tiktok': social, '/meta': social };
const port = Number(process.argv[2] || 4173);
const server = http.createServer((req, res) => {
  const page = Object.hasOwn(pages, req.url.split('?')[0]) ? pages[req.url.split('?')[0]] : null;
  res.writeHead(page ? 200 : 404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(page || 'Not found');
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: node practice.mjs ${port + 1}` : e.message); process.exit(1); });
server.listen(port, '127.0.0.1', () => console.log(`Practice pages: ${['youtube', 'tiktok', 'meta'].map((x) => `http://127.0.0.1:${port}/${x}`).join('  ')}`));
setTimeout(() => process.exit(0), 30 * 60e3);
