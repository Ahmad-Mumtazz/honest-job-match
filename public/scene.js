// The 3D stage where the jobs that fit stand around you. Used for results on the front page and in the app.
import { Valley } from './crystal.js'; import { h, groupOf, GROUPS, verdict } from './shared.js';
export const key = j => j.roles?.length ? groupOf(j.roles[0]) : 'other';
export function stage(box, jobs, open) {
  const canvas = h('canvas', { role: 'img', 'aria-label': 'Jobs as crystals. The same jobs are listed below.' }), tip = h('div.tip', { hidden: true }), zones = h('div.zones'), hint = h('p.hint'), byId = new Map(jobs.map(j => [String(j.id), j])); box.replaceChildren(canvas, zones, hint, tip);
  let shown = byId; const v = Valley.make(canvas, { orbit: true, turn: .035, touch: 'pan-y', labels: zones, lost: () => { box.hidden = true; }, hover: (t, e) => { const j = t && shown.get(String(t.id)); tip.hidden = !j; if (j) { const b = box.getBoundingClientRect(); tip.replaceChildren(h('b', j.title), j.company, j.fit != null && j.show ? ` · ${verdict(j.fit)}` : ''); tip.style.left = Math.min(e.clientX - b.left + 14, b.width - 270) + 'px'; tip.style.top = Math.max(8, e.clientY - b.top - 64) + 'px'; } }, pick: t => { const j = t && shown.get(String(t.id ?? t)); if (j) { tip.hidden = true; open(j); } } });
  if (!v) { box.hidden = true; return { show() {} }; } const base = Valley.field(jobs, key, GROUPS); base.zones.forEach(z => { z.label = h('span', `${z.name} ${z.n}`); }); let first = true;
  return { show(ranked) { // ranked: jobs with a fit, best first; empty shows every job by profession
    shown = new Map([...byId, ...(ranked ?? []).map(j => [String(j.id), j])]); const some = ranked?.length; v.set(some ? Valley.around(base, ranked.slice(0, 36)) : base); v.aim(some ? { far: 18, pitch: .3, t: [0, 1.4, 0] } : { far: 32, pitch: .34, t: [0, 1, 0] }, first); first = false; hint.textContent = some ? 'Closer and brighter means a better fit. Drag to look around.' : 'Every crystal is a job. Taller means newer.';
  } };
}
