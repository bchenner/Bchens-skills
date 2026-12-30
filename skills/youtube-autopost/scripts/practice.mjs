#!/usr/bin/env node
// Serves the practice upload page on this computer only, and stops by itself after 30 minutes.
import fs from 'node:fs';
import http from 'node:http';

const html = fs.readFileSync(new URL('../fixtures/practice.html', import.meta.url));
const port = Number(process.argv[2] || 4173);
const server = http.createServer((req, res) => {
  const ok = req.url === '/' || req.url.startsWith('/?');
  res.writeHead(ok ? 200 : 404, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(ok ? html : 'Not found');
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: node practice.mjs ${port + 1}` : e.message); process.exit(1); });
server.listen(port, '127.0.0.1', () => console.log(`Practice page: http://127.0.0.1:${port}/`));
setTimeout(() => process.exit(0), 30 * 60e3);
