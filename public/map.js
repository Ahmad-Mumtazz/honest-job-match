// Interactive 3D map of jobs on a plain canvas, no library.
// Before a CV: a globe grouped by field. After: "You" at the centre, and each job's distance shows how closely it fits.
const FIELDS = [
  ['Data and AI', /\b(data|machine learning|ml|ai|analytics|scientist|llm)\b/i],
  ['Support', /\b(support|customer|success|service desk|help ?desk|onboarding)\b/i],
  ['Sales', /\b(sales|account (executive|manager|director)|business development|partner(ship)?s?|revenue|sdr|bdr|territory)\b/i],
  ['Marketing', /\b(marketing|seo|content|growth|brand|communications|social|copy\w*|writer|editor|events?)\b/i],
  ['Design', /\b(design\w*|ux|ui|creative|video|artist|animator)\b/i],
  ['Engineering', /\b(engineer\w*|developer|software|devops|sre|architect|full.?stack|back.?end|front.?end|programmer|qa|security|infrastructure|platform)\b/i],
  ['Product and projects', /\b(product|project|program|scrum|delivery)\b/i],
];
export const fieldOf = title => FIELDS.find(f => f[1].test(title))?.[0] ?? 'Business and other';
export const FIELD_NAMES = [...FIELDS.map(f => f[0]), 'Business and other'];

const TAU = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const spot = (i, n) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
const noise = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createMap(canvas, { onHover, onPick }) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, nodes = [], centres = {}, matched = false, focus = null, hover = null, picked = null;
  let yaw = .4, pitch = -.25, spinX = 0, spinY = 0, aim = null, blend = 0, visible = false, running = false, drag = null, lastScroll = scrollY, zoom = 1;

  const turn = ([x, y, z]) => {
    const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), X = x * a + z * b, Z = z * a - x * b;
    return [X, y * c - Z * d, y * d + Z * c];
  };
  const project = p => { const [x, y, z] = turn(p), k = 2.7 / (2.7 - z * zoom), R = Math.min(W * .46, H * .43) * zoom; return [W / 2 + x * R * k, H / 2 + y * R * k, z, k]; };

  function label(text, x, y, taken, strong, anchor) {
    ctx.font = `${strong ? 600 : 500} ${strong ? 14 : 13}px Onest, "Segoe UI", sans-serif`;
    const t = text.length > 34 ? `${text.slice(0, 32).trim()}…` : text, w = ctx.measureText(t).width + 14, left = clamp(anchor === 'mid' ? x - w / 2 : x + 10, 4, Math.max(4, W - w - 4)), top = clamp(y - 12, 2, H - 26);
    if (taken.some(r => left < r[0] + r[2] && left + w > r[0] && top < r[1] + 26 && top + 26 > r[1])) return;
    taken.push([left, top, w]);
    ctx.fillStyle = strong ? '#f7f4fc' : '#54427be8'; ctx.beginPath(); ctx.roundRect(left, top, w, 24, 6); ctx.fill();
    ctx.fillStyle = strong ? '#20162f' : '#f7f4fc'; ctx.fillText(t, left + 7, top + 16.5);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const taken = [], t = blend * blend * (3 - 2 * blend);
    for (const n of nodes) {
      n.p = [0, 1, 2].map(i => n.from[i] + (n.to[i] - n.from[i]) * t);
      [n.x, n.y, n.z, n.k] = project(n.p);
    }
    if (matched) for (const r of [.38, .72]) { // distance rings
      ctx.beginPath(); for (let i = 0; i <= 64; i++) { const [x, y] = project([Math.cos(i / 64 * TAU) * r, 0, Math.sin(i / 64 * TAU) * r]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.strokeStyle = '#9a89be55'; ctx.lineWidth = 1; ctx.stroke();
    }
    const [cx, cy] = project([0, 0, 0]);
    let centreDone = !matched;
    const you = () => { ctx.globalAlpha = 1; ctx.fillStyle = '#f7f4fc'; ctx.beginPath(); ctx.arc(cx, cy, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#f7f4fc88'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 15, 0, TAU); ctx.stroke(); centreDone = true; };
    for (const n of [...nodes].sort((a, b) => a.z - b.z)) {
      if (!centreDone && n.z > 0) you();
      const top = matched && n.order < 20, off = focus && n.field !== focus, on = n === hover || n === picked;
      if (matched && n.order < 8) { ctx.globalAlpha = .5 * t; ctx.strokeStyle = '#cdb8f2'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(n.x, n.y); ctx.stroke(); }
      ctx.globalAlpha = on ? 1 : off ? .1 : matched && !top ? .2 + .2 * (n.z + 1) / 2 : .3 + .7 * clamp((n.z + 1) / 2, 0, 1);
      ctx.fillStyle = on ? '#ffc0b0' : top ? '#f7f4fc' : '#cdb8f2';
      ctx.beginPath(); ctx.arc(n.x, n.y, (on ? 7 : top ? 5.5 : matched ? 2.2 : 3.1) * n.k, 0, TAU); ctx.fill();
    }
    if (!centreDone) you();
    ctx.globalAlpha = 1;
    if (matched) {
      label('You', cx, cy + 32, taken, true, 'mid');
      if (t > .8) nodes.filter(n => n.order < (W < 560 ? 4 : 9)).sort((a, b) => a.order - b.order).forEach(n => label(n.job.title, n.x, n.y, taken));
    } else for (const f in centres) { const [x, y, z] = project(centres[f]); if (z > .1 && (!focus || focus === f)) label(f, x, y, taken, focus === f, 'mid'); }
  }

  function step() {
    if (!visible) { running = false; return; }
    if (aim) { // turn the chosen field to the front
      const dy = Math.atan2(Math.sin(aim[0] - yaw), Math.cos(aim[0] - yaw)), dp = aim[1] - pitch; yaw += dy * .12; pitch += dp * .12;
      if (Math.abs(dy) + Math.abs(dp) < .004) aim = null;
    } else if (!drag) { yaw += spinX + (calm || hover || picked || focus ? 0 : .0016); pitch = clamp(pitch + spinY, -1.2, 1.2); spinX *= .94; spinY *= .94; }
    if (blend < 1) blend = calm ? 1 : Math.min(1, blend + .018);
    draw();
    const still = calm && !drag && !aim && blend >= 1 && Math.abs(spinX) + Math.abs(spinY) < .0004;
    running = !still; if (running) requestAnimationFrame(step);
  }
  const wake = () => { if (visible && !running) { running = true; requestAnimationFrame(step); } };

  function size() {
    const b = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !b) return;
    canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(); wake();
  }
  const near = e => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, bd = e.pointerType === 'touch' ? 28 : 16;
    for (const n of nodes) { if ((focus && n.field !== focus) || (!matched && n.z < -.2)) continue; const d = Math.hypot(n.x - x, n.y - y) - (matched && n.order < 20 ? 6 : 0); if (d < bd) { bd = d; best = n; } }
    return best;
  };
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, far: 0 }; aim = null; spinX = spinY = 0; canvas.setPointerCapture(e.pointerId); wake(); });
  canvas.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.abs(dx) + Math.abs(dy); spinX = dx * .0055; spinY = dy * .0045; yaw += spinX; pitch = clamp(pitch + spinY, -1.2, 1.2); }
    else { hover = near(e); canvas.style.cursor = hover ? 'pointer' : 'grab'; onHover?.(hover?.job ?? null, hover?.x, hover?.y); }
    wake();
  });
  const drop = e => { if (!drag) return; const tap = drag.far < 6 && e.type === 'pointerup'; drag = null; if (tap) { picked = near(e); onPick?.(picked?.job ?? null); } wake(); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('pointerleave', () => { hover = null; onHover?.(null); });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.04], ArrowDown: [0, .04] }[e.key]; if (k) { e.preventDefault(); aim = null; [spinX, spinY] = k; wake(); } });
  addEventListener('scroll', () => { // scrolling flies the camera in and spins the map
    if (!visible || calm) { lastScroll = scrollY; return; }
    const b = canvas.getBoundingClientRect(), away = Math.abs(b.top + b.height / 2 - innerHeight / 2) / innerHeight;
    yaw += (scrollY - lastScroll) * .0028; lastScroll = scrollY; zoom = 1 + clamp(away - .12, 0, .8) * .7; wake();
  }, { passive: true });
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);

  return {
    setJobs(jobs) {
      const groups = {}; jobs.forEach(j => (groups[fieldOf(j.title)] ??= []).push(j));
      FIELD_NAMES.forEach((f, i) => { if (groups[f]) centres[f] = spot(i, FIELD_NAMES.length); });
      nodes = Object.entries(groups).flatMap(([field, list], g) => list.map((job, i) => {
        const c = centres[field], spread = .5 + .3 * Math.sqrt(list.length / jobs.length), v = c.map((x, a) => x + (noise(g * 997 + i * 3 + a) - .5) * 2 * spread), len = Math.hypot(...v) || 1, r = .86 + .14 * noise(i + g * 31);
        const home = v.map(x => x / len * r); return { job, field, home, from: home, to: home, order: 1e9 };
      }));
      blend = 1; draw(); wake();
    },
    // order: Map of job id -> { place (0 = best), fit (0 to 1) }
    setMatches(order) {
      matched = true; focus = picked = null; blend = 0; yaw = .5; pitch = -.35;
      nodes.forEach(n => { const o = order.get(n.job.id), dir = o.place < 20 ? spot(o.place, 20) : n.home.map(x => x / Math.hypot(...n.home)), r = .2 + .85 * (1 - o.fit) ** .85; n.order = o.place; n.from = n.home; n.to = dir.map(x => x * r); });
      wake();
    },
    focus(f) { focus = f; picked = hover = null; if (f) { const [x, y, z] = centres[f]; aim = [Math.atan2(-x, z), Math.atan2(y, Math.hypot(x, z))]; } wake(); },
    clearPick() { picked = null; wake(); },
  };
}
