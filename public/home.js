import { Valley } from './crystal.js'; import { $, h, loadJobs, rank, person, cvFields, card, openJob, toast, api, ago, GROUPS } from './shared.js'; import { key } from './scene.js';
const root = document.documentElement, { mix, ease, clamp } = Valley, still = matchMedia('(prefers-reduced-motion: reduce)').matches, flat = () => root.classList.add('flat');
const SAMPLE = { role: 'Frontend developer', place: 'Pakistan', cv: 'Frontend developer with 3 years of experience. JavaScript, React, HTML, CSS, Tailwind, Git, REST APIs and Node.js. Built online shops and dashboards for clients. Shopify, Figma, Google Analytics.' };
addEventListener('scroll', () => $('head').classList.toggle('on', scrollY > 40), { passive: true });
const get = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, keep = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} };
api('me').then(() => { $('login').textContent = 'My jobs'; }).catch(() => {});

// ---------- scrolling flies the camera through the valley, from the first line to the last ----------
let light = () => {}; // lights up the jobs that fit, once a CV has been checked
function tour(jobs) {
  const says = [...document.querySelectorAll('.say')], dots = [...$('dots').children], wide = () => innerWidth > 900; let side = .3;
  const v = still ? null : Valley.make($('sky'), { tall: true, shift: () => wide() ? side : 0, glide: 2.6, lost: flat }); if (!v) return flat();
  const base = Valley.field(jobs, key, GROUPS), Z = base.zones, z = i => Z[i % Z.length], [a, b, c, d] = [z(1), z(3), z(2), z(5)]; let near = Valley.around(base, rank(person(SAMPLE), jobs).filter(j => j.show).slice(0, 34)), checked = false; v.set(base);
  // a free place to look at one island from: the direction with the most open water
  const stand = (g, y, far) => { let best, room = -1; for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, x = g.x + Math.cos(t) * (g.w + far), q = g.z + Math.sin(t) * (g.d + far), r = Math.min(26 - Math.hypot(x, q), ...Z.filter(o => o !== g).map(o => Math.hypot(o.x - x, o.z - q) - o.w)); if (r > room) { room = r; best = [x, y, q]; } } return best; };
  const over = (x, q) => front ? 0 : Math.max(0, ...Z.map(o => ease((o.w + 2.6 - Math.hypot(o.x - x, o.z - q)) / 2.6))); // rises over islands instead of flying through them
  // where the camera stands, where it looks and which side stays free for text: 5 stops in the opening, 2 for the CV check, then how it works, questions and the end
  const CAM = [[1, 2.5, 25], [a.x + 3.4, 1.7, a.z + a.d + 3.2], [-1, 5.4, 15.5], [5.9, 1.9, 6.6], [0, 9.5, 23], [0, 6.6, 17.5], [-9, 4.6, 14], stand(c, 1.9, 4.4), stand(d, 2.6, 5), [0, 11, 33]];
  const AT = [[1, 3.6, 0], [mix(a.x, b.x, .25), 1.5, mix(a.z, b.z, .25)], [0, 1.6, 0], [2.3, 2.6, 1.2], [0, 1.2, 0], [0, -1.6, 0], [0, .4, 0], [c.x, 1.6, c.z], [d.x, 1.7, d.z], [0, 1.5, 0]], SIDE = [.3, .3, .3, .3, .3, .36, .3, .34, -.34, 0], last = CAM.length - 1, n = says.length - 1;
  const curve = (K, s) => { const i = Math.min(K.length - 2, Math.floor(s)), t = s - i, q = k => K[clamp(k, 0, K.length - 1)]; return K[0].map((_, j) => { const [a, b, c, d] = [q(i - 1)[j], q(i)[j], q(i + 1)[j], q(i + 2)[j]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }); };
  let want = 0, at = 0, seen = 0, born = 0, lift = 0, front = false, marks = []; const m = { x: 0, y: 0, sx: 0, sy: 0 };
  const lights = () => at > 1.45 && at < (checked ? 6.5 : 4.5), show = () => v.set(front ? near : base);
  light = r => { near = Valley.around(base, r.slice(0, 36)); checked = true; $('hint').textContent = r.length ? 'These are your matches. Closer and brighter means a better fit.' : 'Nothing close enough today.'; front = lights(); show(); v.wake(); };
  v.path((dt, t) => {
    born ||= performance.now(); at += (want - at) * (1 - Math.exp(-dt * 9)); m.sx += (m.x - m.sx) * Math.min(1, dt * 3); m.sy += (m.y - m.sy) * Math.min(1, dt * 3); if (lights() !== front) { front = !front; show(); }
    const p = clamp(at, 0, last - .0001), i = Math.floor(p), e = ease(p - i), s = i + mix(p - i, e, .45), pos = curve(CAM, s), look = curve(AT, s); side = mix(SIDE[i], SIDE[i + 1], e);
    pos[0] += m.sx * .9 + Math.sin(t * .21) * .4; pos[1] = Math.max(.8, pos[1] - m.sy * .5 + Math.sin(t * .29) * .14); const up = over(pos[0], pos[2]) * 4.4; lift += (up - lift) * Math.min(1, dt * 5); pos[1] = Math.max(pos[1], lift); if (!wide()) look[1] -= 2.9 * (1 - ease(at - 4)); return { pos, at: look, fov: wide() ? .92 : 1.15, bright: ease((performance.now() - born) / 700) };
  });
  const measure = () => { // which scroll position belongs to which stop
    const top = e => e.getBoundingClientRect().top + scrollY, T = $('tour'), h = innerHeight, mid = e => top(e) + e.offsetHeight / 2 - h / 2 - 32, C = $('check'), from = top(C) + h * .12; marks = Array.from({ length: n + 1 }, (_, k) => [top(T) + (T.offsetHeight - h) * k / n, k]);
    marks.push([from, 5], [Math.max(from + 1, top(C) + C.offsetHeight - h), 6], [mid($('how')), 7], [mid($('questions')), 8], [document.documentElement.scrollHeight - h, 9]); marks.forEach((x, i) => { if (i) x[0] = Math.max(x[0], marks[i - 1][0] + 1); }); scroll();
  };
  const scroll = () => { let i = marks.findIndex(x => x[0] > scrollY); if (i < 0) i = marks.length; const p = marks[Math.max(0, i - 1)], q = marks[Math.min(marks.length - 1, i)]; want = p === q ? p[1] : mix(p[1], q[1], clamp((scrollY - p[0]) / (q[0] - p[0]))); const k = Math.min(n, Math.round(want)); if (k !== seen) { seen = k; says.forEach((e, i) => e.classList.toggle('on', i === k)); dots.forEach((e, i) => e.classList.toggle('on', i === k)); } v.wake(); };
  addEventListener('scroll', scroll, { passive: true }); new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { m.x = e.clientX / innerWidth * 2 - 1; m.y = e.clientY / innerHeight * 2 - 1; v.wake(); } }, { passive: true }); measure(); at = want; window.flight = { v, marks: () => marks, jump: s => { want = at = s; } };
}

// ---------- the CV check ----------
const fields = cvFields(get('cv') ?? {}); let mine = get('cv'), limit = 9;
const go = h('button.go', 'Find my matches'); $('form').append(...fields.nodes, h('div.acts', { style: 'margin:0' }, go, h('button.ghost', { type: 'button', onclick: () => { fields.set(SAMPLE); check(); } }, 'Try a sample CV')));
$('form').onsubmit = e => { e.preventDefault(); check(); };
const ctx = { profile: () => mine, buttons: j => h('a.ghost', { href: '/app#signup', onclick: () => keep('save', j) }, 'Save this job') };
const open = j => openJob(j, ctx);
async function check(jump = true) {
  try { const { jobs } = await loadJobs(); mine = fields.value; keep('cv', mine); const r = rank(person(mine), jobs).filter(j => j.show); limit = 9; results(r); light(r); if (jump && innerWidth < 900) $('results').scrollIntoView(); } catch (e) { toast(e.message, true); }
}
function results(r) {
  const strong = r.filter(j => j.fit >= .56).length;
  $('list').replaceChildren(r.length ? h('div.title', h('div', h('h3', { style: 'font-size:1.35rem' }, `${r.length} ${r.length > 1 ? 'jobs' : 'job'} worth a look`), h('p.dim', strong ? `${strong} of them ${strong > 1 ? 'are good matches' : 'is a good match'} for you.` : 'None is a close match today, but these come nearest.')), h('a.ghost', { href: '/app#signup' }, 'Email me new ones'))
    : h('div.none', h('h3', { style: 'font-size:1.35rem' }, 'No good match today'), h('p.dim', `We checked every job in the list, and none fits ${mine.role || 'this role'} well enough${mine.place ? ' and hires in ' + mine.place : ''}. We would rather tell you than show you the wrong ones.`), h('a.go', { href: '/app#signup' }, 'Email me when one appears')),
    h('div.jobs', r.slice(0, limit).map(j => card(j, open))), r.length > limit ? h('div.acts', h('button.ghost', { type: 'button', onclick: () => { limit += 12; results(r); } }, `Show more (${r.length - limit})`)) : '');
}
loadJobs().then(d => {
  $('count').textContent = d.jobs.length.toLocaleString('en'); $('updated').textContent = `Last updated: ${ago(d.updated).toLowerCase()}, with ${d.added.toLocaleString('en')} new jobs.`; tour(d.jobs);
  if (mine) check(false); else $('list').replaceChildren(h('p.dim', 'Your matches will appear here, and light up in the valley behind.'));
}).catch(e => { flat(); toast(e.message, true); });
