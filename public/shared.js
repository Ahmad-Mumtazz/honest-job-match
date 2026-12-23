// Shared by the front page and the app: small helpers, job data, job cards and the job window.
import { rank, person, verdict, groupOf, GROUPS, partOf } from './match.js';
export { rank, person, verdict, groupOf, GROUPS };
export const $ = id => document.getElementById(id);
// h('div.row', { onclick }, 'text', child) builds an element. Text is always added as text, never as HTML.
export function h(tag, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  const p = kids[0] && typeof kids[0] === 'object' && !(kids[0] instanceof Node) && !Array.isArray(kids[0]) ? kids.shift() : {};
  for (const [k, v] of Object.entries(p)) if (v != null) { if (k.startsWith('on')) e[k] = v; else if (k in e && !k.includes('-') && !['list', 'form'].includes(k)) e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat(9).filter(x => x != null && x !== false && x !== '')); return e;
}
export const field = (label, input, hint) => h('label.field', h('span', label), input, hint && h('small', hint));
export async function api(path, body) {
  let r; try { r = await fetch('/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new Error('No connection. Check your internet and try again.'); }
  const d = await r.json().catch(() => ({ error: 'Something went wrong. Please try again.' })); if (!r.ok) throw Object.assign(new Error(d.error), { status: r.status, accounts: d.accounts }); return d;
}
// The password never leaves the browser as typed: it is stretched here first, and again on the server.
export async function stretch(email, pass) { const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('hjm:' + email.trim().toLowerCase()), iterations: 600000 }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
let tt; export function toast(text, bad) { let t = $('toast'); if (!t) document.body.append(t = h('div', { id: 'toast', role: 'status' })); (document.querySelector('dialog[open]') ?? document.body).append(t); t.textContent = text; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(() => { t.className = ''; }, 4200); }
export const ago = d => { const n = Math.floor((Date.now() - new Date(d)) / 864e5); return n < 1 ? 'Today' : n === 1 ? 'Yesterday' : n < 45 ? `${n} days ago` : new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
const SRC = { rm: 'Remotive', ro: 'Remote OK', jc: 'Jobicy', hm: 'Himalayas' }; export const sourceOf = j => j.source || SRC[j.id?.split('-')[0]] || '';
export const placeOf = l => { const a = l.split(',').map(s => s.trim()); return a.length > 3 ? `${a.slice(0, 2).join(', ')} and ${a.length - 2} more` : l; };

let data; export const loadJobs = () => data ??= fetch('/jobs.json').then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => { data = null; throw new Error('The job list could not be loaded. Please refresh the page.'); });
const texts = {}; export async function descOf(j) { if (j.desc) return j.desc; const { parts } = await loadJobs(), n = partOf(j.id, parts); return (await (texts[n] ??= fetch(`/d/${n}.json`).then(r => r.json()).catch(() => { delete texts[n]; return {}; })))[j.id] ?? ''; }

export async function readCv(file, say) { // PDF or text, read on this device
  if (!file) return ''; if (file.size > 10e6) { say('That file is over 10 MB. Try a smaller one, or paste the text.'); return ''; } say('Reading your file…');
  try {
    let text; if (/\.txt$/i.test(file.name)) text = await file.text(); else {
      const base = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/', pdf = await import(`${base}pdf.min.mjs`); pdf.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.mjs`;
      const doc = await pdf.getDocument({ data: await file.arrayBuffer() }).promise, pages = []; for (let i = 1; i <= Math.min(doc.numPages, 10); i++) pages.push((await (await doc.getPage(i)).getTextContent()).items.map(t => t.str + (t.hasEOL ? '\n' : '')).join('')); text = pages.join('\n');
    }
    text = text.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').trim(); if (text.length < 40) { say('No text found. If it is a scanned image, paste the text instead.'); return ''; } say('CV read. Check the text below.'); return text.slice(0, 20000);
  } catch { say('That file could not be read. Please paste the text instead.'); return ''; }
}
export const COUNTRIES = 'Pakistan,India,Bangladesh,Sri Lanka,Nepal,Philippines,Indonesia,Malaysia,Singapore,Vietnam,Thailand,UAE,Saudi Arabia,Qatar,Kuwait,Egypt,Turkey,Jordan,Nigeria,Kenya,Ghana,South Africa,Morocco,Ethiopia,UK,Ireland,Germany,France,Spain,Portugal,Italy,Netherlands,Belgium,Poland,Romania,Ukraine,Greece,Sweden,Norway,Denmark,Finland,Switzerland,Austria,Czechia,Hungary,USA,Canada,Mexico,Brazil,Argentina,Colombia,Chile,Peru,Australia,New Zealand,Japan,South Korea,China,Hong Kong,Taiwan'.split(',').sort();
export function cvFields(v = {}) { // the same three questions on the front page and in the profile
  const role = h('input', { value: v.role ?? '', required: true, maxLength: 100, placeholder: 'Such as Accountant or React developer' }), place = h('input', { value: v.place ?? '', maxLength: 60, placeholder: 'Such as Pakistan', autocomplete: 'country-name' }), list = h('datalist', { id: 'countries' }, COUNTRIES.map(c => h('option', { value: c }))); place.setAttribute('list', 'countries');
  const cv = h('textarea', { value: v.cv ?? '', required: true, minLength: 40, maxLength: 20000, rows: 8, placeholder: 'Paste your CV, or list your skills and years of experience' }), msg = h('span.small.dim', { role: 'status' }, 'PDF or text. It is read on your device.'), pick = h('input', { type: 'file', accept: '.pdf,.txt,application/pdf,text/plain', hidden: true });
  const take = async f => { const t = await readCv(f, s => { msg.textContent = s; }); if (t) { cv.value = t; if (!role.value) role.focus(); } }; pick.onchange = () => { take(pick.files[0]); pick.value = ''; };
  const drop = h('div.drop', h('button.ghost', { type: 'button', onclick: () => pick.click() }, 'Upload your CV'), msg, pick); cv.ondragover = drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); cv.ondrop = drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); };
  return { nodes: [h('div.two', field('Job you want', role), field('Country you live in', place, 'Used to hide jobs you cannot apply for')), drop, field('Your CV', cv), list], get value() { return { role: role.value.trim(), place: place.value.trim(), cv: cv.value.trim() }; }, set(x) { role.value = x.role; place.value = x.place; cv.value = x.cv; } };
}

export const fitTag = j => h('span.fit' + (j.fit >= .72 ? '.hot' : j.fit >= .56 ? '.ok' : ''), verdict(j.fit));
export function card(j, open, extra) {
  return h('article.job', h('button.cover', { type: 'button', onclick: () => open(j), 'aria-label': `Open ${j.title} at ${j.company}` }), h('div.top', j.fit != null && fitTag(j), extra), h('h3', j.title), h('p.dim', j.company),
    h('p.meta', h('span', placeOf(j.location)), j.salary && h('span', j.salary), h('span', ago(j.date))), j.have?.length ? h('p.skills', j.have.slice(0, 5).map(s => h('span', s))) : null, j.warn?.[0] && h('p.warn', j.warn[0]));
}
export const reviewView = r => h('div.review', h('div.score', h('b', r.score + '%'), h('span.dim', 'AI estimate of fit')), h('div.bar', h('i', { style: `width:${r.score}%` })),
  r.have.length > 0 && [h('h4', 'What your CV supports'), h('ul.yes', r.have.map(x => h('li', x)))], r.reject.length > 0 && [h('h4', 'Why they may say no'), h('ul.no', r.reject.map(x => h('li', x)))], h('h4', 'Do this first'), h('p', r.fix));

export function windowOf(...kids) { // one dialog, closed by Escape, the cross or a click outside
  const d = h('dialog.win', { onclose: () => d.remove() }, h('button.x', { type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, '×'), ...kids); d.addEventListener('mousedown', e => { if (e.target === d) d.close(); }); document.body.append(d); d.showModal(); return d;
}
// The job window. ctx: { profile(), buttons(job, dialog) } decide what the page can do with a job.
export function openJob(j, ctx) {
  const text = h('p.desc', 'Loading the description…'), ai = h('div'), run = h('button.ghost', { type: 'button', onclick: async () => {
    const p = ctx.profile(); if (!p?.cv) return toast('Add your CV first.', true); run.disabled = true; run.textContent = 'Reading the job…';
    try { const { results } = await api('analyze', { ...p, jobs: [{ title: j.title, company: j.company, location: j.location, desc: await descOf(j) }] }); ai.replaceChildren(reviewView(results[0])); run.remove(); note.remove(); } catch (e) { toast(e.message, true); run.disabled = false; run.textContent = 'Get honest AI feedback'; }
  } }, 'Get honest AI feedback'), note = h('p.small.dim', 'This sends your CV to Google Gemini, without emails, links and phone numbers. Its free version may use the text to improve Google\'s products.');
  descOf(j).then(t => { text.textContent = t ? t + (t.length >= 1790 ? '…' : '') : 'Read the full description on the original page.'; });
  const chips = (title, l, c) => l?.length ? h('div', h('h4', title), h('p.skills' + c, l.slice(0, 12).map(s => h('span', s)))) : null;
  const d = windowOf(h('div.top', j.fit != null && fitTag(j), h('span.small.dim', ago(j.date))), h('h2', j.title), h('p.dim', [j.company, placeOf(j.location), j.salary].filter(Boolean).join(' · ')), h('div.acts', h('a.go', { href: j.url, target: '_blank', rel: 'noopener' }, `Apply on ${sourceOf(j) || 'the job site'}`), ctx.buttons?.(j, () => d)),
    j.warn?.length ? h('ul.no', j.warn.map(w => h('li', w))) : null, chips('In your CV', j.have, ''), chips('In the job, not in your CV', j.miss, '.off'), ctx.profile()?.cv ? h('div.ai', run, note, ai) : null, h('h4', 'About the job'), text); return d;
}
