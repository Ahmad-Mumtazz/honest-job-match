// Collects remote jobs from free public feeds. No dependencies. Writes:
//   public/jobs.json  the list the website loads      public/new.json  jobs first seen in the last two days, for the email alerts
//   public/d/N.json   the job texts, in small parts, loaded only when a job is opened or sent to the AI
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { findSkills, rolesOf, levelOf, partOf } from '../public/match.js';

const at = f => new URL('../public/' + f, import.meta.url);
const KEEP_DAYS = 21, MAX_JOBS = 1800, DESC_CHARS = 1800, PARTS = 60, MIN_HOURS = 18;
const old = await readFile(at('jobs.json'), 'utf8').then(JSON.parse).catch(() => ({ jobs: [] })), started = new Date();
// The schedule tries a few times a day in case GitHub skips one. Only the first try of the day does the work.
if (!process.argv.includes('--now') && started - Date.parse(old.updated ?? 0) < MIN_HOURS * 36e5) { console.log('Already updated today.'); process.exit(); }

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
  { name: 'Jobicy', urls: ['admin-support', 'business', 'copywriting', 'design-multimedia', 'supporting', 'cybersecurity', 'data-science', 'education', 'accounting-finance', 'healthcare', 'hr', 'legal', 'marketing', 'management', 'project-management', 'qa-testing', 'seller', 'seo', 'engineering', 'technical-support', 'web-app-design'].map(i => `https://jobicy.com/api/v2/remote-jobs?count=60&industry=${i}`), pick: d => d.jobs, map: j => ({
    id: `jc-${j.id}`, title: j.jobTitle, company: j.companyName, location: j.jobGeo, salary: j.salaryPeriod === 'yearly' ? money(j.salaryMin, j.salaryMax, j.salaryCurrency) : '', url: j.url, date: j.pubDate, html: j.jobDescription }) },
  { name: 'Himalayas', urls: [...Array.from({ length: 35 }, (_, i) => `https://himalayas.app/jobs/api/search?worldwide=true&sort=recent&page=${i + 1}`), ...['PK', 'IN', 'PH', 'NG', 'GB'].flatMap(c => [1, 2, 3].map(p => `https://himalayas.app/jobs/api/search?country=${c}&exclude_worldwide=true&sort=recent&page=${p}`))], pause: 350, pick: d => d.jobs, map: j => ({
    id: `hm-${j.guid?.split('/').pop() ?? j.applicationLink.split('/').pop()}`, title: j.title, company: j.companyName, location: j.locationRestrictions?.length ? j.locationRestrictions.join(', ') : 'Worldwide', salary: /annual|year/i.test(j.salaryPeriod ?? 'annual') ? money(j.minSalary, j.maxSalary, j.currency ?? 'USD') : '', url: j.applicationLink, date: new Date(j.pubDate * (j.pubDate < 1e11 ? 1000 : 1)).toISOString(), html: j.description }) },
];

async function load(src) {
  const raw = new Map();
  let error;
  for (const url of src.urls ?? [src.url]) { // one at a time, to stay polite to each free API
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'honest-job-match/2.0' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      for (const j of src.pick(await r.json())) raw.set(j.id ?? j.applicationLink, j);
    } catch (e) { error = e; if (/429|403/.test(e.message)) break; }
    if (src.pause) await new Promise(r => setTimeout(r, src.pause));
  }
  if (!raw.size) throw error ?? new Error('no jobs');
  return [...raw.values()].map(src.map).flatMap(j => {
    const when = new Date(j.date);
    if (!j.title || !/^https:\/\//.test(j.url) || isNaN(when) || /\b18\+|onlyfans|adult content|monthly allowance|start your own|be your own boss|fan chat/i.test(`${j.title} ${j.company}`)) return [];
    const body = text(j.html), title = text(j.title);
    return [{ id: j.id, title, company: text(j.company), location: (text(j.location) || 'Not stated').slice(0, 400), salary: text(j.salary), url: j.url,
      date: when.toISOString(), source: src.name, roles: rolesOf(title), level: levelOf(title), skills: findSkills(`${title}. ${body}`), desc: body.slice(0, DESC_CHARS) }];
  });
}

const results = await Promise.allSettled(SOURCES.map(load));
const fresh = [], log = [];
results.forEach((r, i) => {
  const ok = r.status === 'fulfilled';
  if (ok) fresh.push(...r.value);
  log.push({ source: SOURCES[i].name, ok, found: ok ? r.value.length : 0 });
  console.log(SOURCES[i].name, ok ? `${r.value.length} jobs` : `FAILED: ${r.reason.message}`);
});
if (!fresh.length) { console.error('No source returned jobs; keeping the old file.'); process.exit(1); }

const part = id => partOf(id, PARTS);
const texts = Object.assign({}, ...await Promise.all(Array.from({ length: PARTS }, (_, i) => readFile(at(`d/${i}.json`), 'utf8').then(JSON.parse).catch(() => ({})))));
const cutoff = Date.now() - KEEP_DAYS * 864e5, seen = new Set(), had = new Map(old.jobs.map(j => [j.id, j.added ?? old.updated])), upgraded = old.jobs.some(j => j.added);
const jobs = [...fresh, ...(upgraded ? old.jobs : [])]
  .filter(j => Date.parse(j.date) > cutoff)
  .sort((a, b) => b.date.localeCompare(a.date))
  .filter(j => { const k = `${j.title}|${j.company}`.toLowerCase(); return !seen.has(k) && !seen.has(j.id) && seen.add(k) && seen.add(j.id); })
  .slice(0, MAX_JOBS).map(j => ({ ...j, added: had.get(j.id) ?? started.toISOString() }));
const parts = Array.from({ length: PARTS }, () => ({})), list = jobs.map(({ desc, ...j }) => { parts[part(j.id)][j.id] = desc ?? texts[j.id] ?? ''; return j; });
const added = list.filter(j => !had.has(j.id)).length;
await mkdir(at('d/'), { recursive: true });
await Promise.all(parts.map((p, i) => writeFile(at(`d/${i}.json`), JSON.stringify(p))));
await writeFile(at('new.json'), JSON.stringify({ updated: started.toISOString(), jobs: upgraded ? list.filter(j => started - Date.parse(j.added) < 48 * 36e5).sort((a, b) => b.added.localeCompare(a.added)).slice(0, 500) : [] }));
await writeFile(at('jobs.json'), JSON.stringify({ updated: started.toISOString(), added, parts: PARTS, log, jobs: list }));
console.log(`Saved ${jobs.length} jobs, ${added} new`);
