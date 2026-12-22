// Local preview: node scripts/dev.mjs  (reads GEMINI_API_KEY from .dev.vars if present)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { onRequestPost } from '../functions/api/analyze.js';

const vars = await readFile(new URL('../.dev.vars', import.meta.url), 'utf8').catch(() => '');
const env = { ...process.env, ...Object.fromEntries([...vars.matchAll(/^(\w+)\s*=\s*"?([^"\r\n]*)"?/gm)].map(m => [m[1], m[2]])) };
const FILES = { '/': ['index.html', 'text/html'], '/skills.js': ['skills.js', 'text/javascript'], '/map.js': ['map.js', 'text/javascript'], '/jobs.json': ['jobs.json', 'application/json'] };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/analyze' && req.method === 'POST') {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await onRequestPost({ env, waitUntil() {}, request: new Request(url, { method: 'POST', headers: { origin: req.headers.origin ?? '' }, body: Buffer.concat(chunks) }) });
    res.writeHead(r.status, { 'Content-Type': 'application/json' }).end(await r.text());
  } else if (FILES[url.pathname]) {
    const [f, type] = FILES[url.pathname];
    res.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` }).end(await readFile(new URL(`../public/${f}`, import.meta.url)));
  } else res.writeHead(404).end();
}).listen(8788, '127.0.0.1', () => console.log('http://localhost:8788'));
