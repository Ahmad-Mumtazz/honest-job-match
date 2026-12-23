// Runs the whole site on this computer: node scripts/dev.mjs [port] [database file]
// Emails are written to the console and the AI is a stand-in, unless .dev.vars holds GEMINI_API_KEY, MAILER_URL and MAILER_KEY.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite'; import { fileURLToPath } from 'node:url';
import { onRequest } from '../functions/api/[[path]].js';
const site = fileURLToPath(new URL('../public/', import.meta.url)), port = Number(process.argv[2] ?? 8788), sql = new DatabaseSync(process.argv[3] ?? ':memory:');
const vars = fs.existsSync(new URL('../.dev.vars', import.meta.url)) ? Object.fromEntries([...fs.readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').matchAll(/^(\w+)\s*=\s*"?([^"\r\n]*)"?/gm)].map(m => [m[1], m[2]])) : {};
const stmt = (text, args = []) => ({ bind: (...a) => stmt(text, a), do() { const named = /\?\d/.test(text), s = sql.prepare(text); return { results: /^\s*(SELECT|.*RETURNING)/is.test(text) ? s.all(...(named ? [Object.fromEntries(args.map((v, i) => ['?' + (i + 1), v]).filter(([k]) => text.includes(k)))] : args)).map(r => ({ ...r })) : (s.run(...(named ? [Object.fromEntries(args.map((v, i) => ['?' + (i + 1), v]).filter(([k]) => text.includes(k)))] : args)), []) }; }, async all() { return this.do(); }, async run() { return this.do(); }, async first() { return this.do().results[0] ?? null; } });
const DB = { prepare: t => stmt(t), async batch(l) { sql.exec('BEGIN'); try { const r = l.map(s => s.do()); sql.exec('COMMIT'); return r; } catch (e) { sql.exec('ROLLBACK'); throw e; } } };
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
export const outbox = [], state = { files: {}, age: (email, hours) => sql.prepare('UPDATE users SET mailed = ? WHERE email = ?').run(new Date(Date.now() - hours * 36e5).toISOString(), email) }, real = globalThis.fetch;
const ASSETS = { async fetch(req) { let p = decodeURIComponent(new URL(req.url).pathname); if (state.files[p]) return new Response(JSON.stringify(state.files[p])); if (p.endsWith('/')) p += 'index.html'; let f = path.join(site, p); if (!f.startsWith(site)) return new Response('Not found', { status: 404 }); if (!path.extname(f)) f += '.html'; return fs.existsSync(f) ? new Response(fs.readFileSync(f), { headers: { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-cache' } }) : new Response('Not found', { status: 404 }); } };
globalThis.fetch = async (url, o) => {
  const u = String(url?.url ?? url), J = (x, s = 200) => new Response(JSON.stringify(x), { status: s });
  if (!vars.MAILER_URL && u.startsWith('https://script.google.com/')) { const b = JSON.parse(o.body); outbox.push(b); console.log(`[email to ${b.to ?? 'owner'}] ${b.subject}: ${b.text}`); return J({ ok: true }); }
  if (!vars.GEMINI_API_KEY && u.includes('generativelanguage')) { const b = JSON.parse(o.body), n = (b.contents[0].parts[0].text.match(/^JOB \d/gm) ?? []).length; state.lastAi = o.body; if (state.aiDown) return J({}, 503); return J({ candidates: [{ content: { parts: [{ text: JSON.stringify(b.generationConfig.responseSchema.type === 'ARRAY' ? Array.from({ length: n }, (_, i) => ({ n: i + 1, score: 82 - i * 9, have: ['Stand-in: a point your CV supports'], reject: ['Stand-in: a likely objection'], fix: 'Stand-in: one thing to improve' })) : { letter: 'Stand-in cover letter from the test AI.\n\nIt would normally be about 150 words.', changes: ['Move your strongest project to the top', 'Name the tools you used'] }) }] } }] }); }
  return real(url, o);
};
const env = { DB, ASSETS, GEMINI_API_KEY: 'dev', MAILER_URL: 'https://script.google.com/macros/s/dev/exec', MAILER_KEY: 'dev-mail-key', ...vars };
export const server = http.createServer(async (q, r) => {
  const parts = []; for await (const c of q) parts.push(c); const url = `http://${q.headers.host}${q.url}`, req = new Request(url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(parts) });
  const res = new URL(url).pathname.startsWith('/api/') ? await onRequest({ request: req, env, waitUntil: p => p }) : await ASSETS.fetch(req);
  r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(Buffer.from(await res.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.log('Open http://localhost:' + port));
