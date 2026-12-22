// Collects remote jobs from free public APIs into public/jobs.json. No dependencies.
import { readFile, writeFile } from 'node:fs/promises';
import { findSkills } from '../public/skills.js';

const OUT = new URL('../public/jobs.json', import.meta.url);
const KEEP_DAYS = 14, MAX_JOBS = 700, DESC_CHARS = 1200;

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', bull: '•', hellip: '…' };
const decode = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => {
  if (e[0] !== '#') return NAMED[e.toLowerCase()] ?? m;
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : ' ';
});
const text = h => decode(decode(String(h ?? '').replace(/<[^>]*>/g, ' '))).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const money = (a, b, cur = 'USD') => (a > 0 ? `${cur} ${Math.round(a / 1000)}k${b > a ? `–${Math.round(b / 1000)}k` : ''}` : '');

const SOURCES = [
  { name: 'Remotive', url: 'https://remotive.com/api/remote-jobs', pick: d => d.jobs, map: j => ({
    id: `rv-${j.id}`, title: j.title, company: j.company_name, location: j.candidate_required_location, salary: j.salary, url: j.url, date: j.publication_date + 'Z', html: j.description, tags: j.tags }) },
  { name: 'Remote OK', url: 'https://remoteok.com/api', pick: d => d.filter(j => j.id), map: j => ({
    id: `ro-${j.id}`, title: j.position, company: j.company, location: j.location, salary: money(j.salary_min, j.salary_max), url: j.url, date: j.date, html: j.description }) },
  { name: 'Jobicy', urls: ['dev', 'design-multimedia', 'marketing', 'supporting', 'data-science', 'copywriting', 'admin'].map(i => `https://jobicy.com/api/v2/remote-jobs?count=100&industry=${i}`), pick: d => d.jobs, map: j => ({
    id: `jc-${j.id}`, title: j.jobTitle, company: j.companyName, location: j.jobGeo, salary: j.salaryPeriod === 'yearly' ? money(j.salaryMin, j.salaryMax, j.salaryCurrency) : '', url: j.url, date: j.pubDate, html: j.jobDescription }) },
];

async function load(src) {
  const raw = new Map();
  let error;
  for (const url of src.urls ?? [src.url]) { // one at a time, to stay polite to each free API
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'honest-job-match/1.0' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      for (const j of src.pick(await r.json())) raw.set(j.id, j);
    } catch (e) { error = e; }
  }
  if (!raw.size) throw error ?? new Error('no jobs');
  return [...raw.values()].map(src.map).flatMap(j => {
    const when = new Date(j.date);
    if (!j.title || !/^https:\/\//.test(j.url) || isNaN(when)) return [];
    const body = text(j.html), title = text(j.title);
    return [{ id: j.id, title, company: text(j.company), location: text(j.location) || 'Not stated', salary: text(j.salary), url: j.url,
      date: when.toISOString(), source: src.name, skills: findSkills(`${title}. ${body}`), desc: body.slice(0, DESC_CHARS) }];
  });
}

const old = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => ({ jobs: [] }));
const results = await Promise.allSettled(SOURCES.map(load));
const fresh = [], log = [];
results.forEach((r, i) => {
  const ok = r.status === 'fulfilled';
  if (ok) fresh.push(...r.value);
  log.push({ source: SOURCES[i].name, ok, found: ok ? r.value.length : 0 });
  console.log(SOURCES[i].name, ok ? `${r.value.length} jobs` : `FAILED: ${r.reason.message}`);
});
if (!fresh.length) { console.error('No source returned jobs; keeping the old file.'); process.exit(1); }

const cutoff = Date.now() - KEEP_DAYS * 864e5, seen = new Set();
const jobs = [...fresh, ...old.jobs]
  .filter(j => Date.parse(j.date) > cutoff)
  .sort((a, b) => b.date.localeCompare(a.date))
  .filter(j => { const k = `${j.title}|${j.company}`.toLowerCase(); return !seen.has(k) && !seen.has(j.id) && seen.add(k) && seen.add(j.id); })
  .slice(0, MAX_JOBS);
const had = new Set(old.jobs.map(j => j.id));
await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), added: jobs.filter(j => !had.has(j.id)).length, log, jobs }));
console.log(`Saved ${jobs.length} jobs`);
