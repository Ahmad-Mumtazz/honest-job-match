// The 3D crystal valley: every crystal is a real job. Plain WebGL2, no libraries.
// const v = Valley.make(canvas, { labels: element }); v.set(Valley.field(jobs)) or v.set(Valley.around(ranked, places)).
export const Valley = (() => {
  const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform vec3 E;uniform float T;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 haze(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.150,.085,.215),vec3(.020,.012,.045),pow(min(y*2.1,1.),.5));return c+vec3(.36,.13,.24)*exp(-y*9.)*(.45+.4*d.x)+vec3(.08,.05,.22)*exp(-y*4.);}
vec3 fog(vec3 c,vec3 w){vec3 d=w-E;float l=length(d);return mix(haze(normalize(vec3(d.x,abs(d.y)*.3,d.z))),c,exp(-pow(l*FOG*min(1.,22./max(E.y,1.)),1.7)));}
`.replace('FOG', '.0130');
  // m: seed, inner light, edge light, kind (0 crystal, 1 floating light)
  const BOX_V = HEAD + `layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 o;layout(location=3) in vec3 s;layout(location=4) in vec3 c;layout(location=5) in vec4 m;
uniform mat4 V;uniform float F;out vec3 w;out vec3 e;flat out vec3 C;flat out vec4 M;
void main(){float a=m.x*6.283,ca=cos(a),sa=sin(a);vec3 q=p;q.xz=mat2(ca,sa,-sa,ca)*q.xz;q*=s;vec2 lean=vec2(hash(vec2(m.x,1.7))-.5,hash(vec2(m.x,5.1))-.5)*(s.y>5.?.18:.34);q.xz+=lean*q.y;q+=o;w=q;e=vec3(n.x,n.y,p.y);C=c;M=m;gl_Position=V*vec4(q.x,q.y*F,q.z,1);}`;
  const BOX_F = HEAD + `in vec3 w;in vec3 e;flat in vec3 C;flat in vec4 M;out vec4 O;
uniform float F;void main(){if(F<0.&&M.w<.5){vec3 v=normalize(E-w);float h=e.z;vec3 q=C*(.07+M.y*(.20+.34*exp(-h*2.6)+.12*h*h))*(.72+.28*sin(w.y*5.+w.x*3.));float a=1.-abs(e.x);q+=C*(1.-smoothstep(.02,.09,a))*M.z*.6+haze(vec3(-v.x,.25,-v.z))*.3;O=vec4(fog(q,w),1);return;}if(M.w>.5){O=vec4(fog(C*(.55+.45*sin(T*1.3+M.x*40.)),w),1);return;}
vec3 v=normalize(E-w),N=normalize(cross(dFdx(w),dFdy(w)));if(dot(N,v)<0.)N=-N;vec3 L=normalize(vec3(-.45,.6,.4)),Q=reflect(-v,N),B=refract(-v,N,.68);
float fres=pow(1.-max(dot(v,N),0.),3.2),h=e.z,vein=noise(w.xy*1.9+B.xy*2.2+M.x*31.)*.6+noise(w.zy*3.7+B.zx*2.6+M.x*17.)*.4,deep=smoothstep(.38,.72,vein);
vec3 col=C*(.055+.17*max(dot(N,L),0.))+mix(C,vec3(1.),.12)*M.y*(.10+.86*deep)*(.24+.62*exp(-h*2.6)+.34*h*h);
col+=haze(Q)*(.20+1.1*fres)+mix(C,vec3(1.),.35)*fres*(.10+.28*M.y);col+=vec3(1.,.93,1.)*pow(max(dot(Q,L),0.),42.)*(.25+.55*M.y);
float a=1.-abs(e.x),lw=max(fwidth(e.x)*1.1,.018);col+=mix(C,vec3(1.),.4)*(1.-smoothstep(lw*.4,lw*1.9,a))*(.10+M.z*.72);
col+=C*exp(-w.y*2.4)*M.y*.16;O=vec4(fog(col,w),1);}`;
  const FLAT_V = HEAD + `layout(location=0) in vec3 p;out vec3 w;uniform mat4 V;void main(){w=vec3(p.x*260.,0,p.z*260.);gl_Position=V*vec4(w,1);}`;
  const FLAT_F = HEAD + `in vec3 w;out vec4 O;uniform vec4 R[12];uniform vec4 K[12];uniform float G;uniform vec4 S;
void main(){vec2 p=w.xz;float l=length(w-E),near=exp(-l*.03);vec3 v=normalize(E-w);float fr=pow(1.-max(v.y,0.),3.);
float r1=noise(p*vec2(.9,2.6)+vec2(T*.35,T*.12)),r2=noise(p*vec2(2.3,6.1)-vec2(T*.5,T*.2)),wave=(r1*.62+r2*.38);vec3 c=vec3(.030,.018,.056)*(.7+wave*.7);
float a=.60+(wave-.5)*.55-fr*.26;c+=vec3(.55,.42,.85)*smoothstep(.80,.96,wave)*near*.22;
for(int i=0;i<12;i++){vec4 r=R[i],k=K[i];if(r.z<=0.)continue;float d=length((p-r.xy)/r.zw);if(d<2.2){c+=k.rgb*exp(-d*d*1.9)*(.17+.26*k.a);float f=max(fwidth(d),.004);c+=k.rgb*(1.-smoothstep(f*.6,f*2.2,abs(d-1.)))*(.20+.75*k.a);}}
if(G>.01){float d=length(p),f=fwidth(d);for(int i=1;i<4;i++){float q=abs(d-float(i)*S.x);c+=vec3(.75,.58,1.)*G*(1.-smoothstep(f*.7,f*2.4,q))*.42/float(i);}float z=fract(T*.16)*S.x*3.2;c+=vec3(1.,.72,.82)*G*exp(-abs(d-z)*3.)*(1.-fract(T*.16))*.34;c+=vec3(.95,.78,1.)*G*exp(-d*.55)*.42;}
O=vec4(fog(c,w),clamp(a+(1.-exp(-l*.011))*.35,0.,1.));}`;
  const FULL_V = `#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,.99999,1);}`;
  const SKY_F = HEAD + `in vec2 u;out vec4 O;uniform mat4 I;void main(){vec4 q=I*vec4(u*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w-E);vec3 c=haze(d);float az=atan(d.z,d.x);
vec2 s=vec2(az*150.,d.y*200.),i=floor(s);float h=hash(i);vec2 f=fract(s)-.5;c+=vec3(.92,.85,1.)*step(.985,h)*smoothstep(.24,.0,length(f))*(.4+.4*sin(T*1.4+h*900.))*smoothstep(.06,.3,d.y);
for(int k=0;k<2;k++){float z=float(k),n=noise(vec2(az*(2.2+z)+z*9.+T*.018,T*.03+z*4.)),n2=noise(vec2(az*13.+n*6.+T*.05,z*7.)),b=.16+z*.13+n*.22,y=d.y-b;c+=mix(vec3(.55,.30,1.),vec3(1.,.42,.66),n)*smoothstep(-.015,.02,y)*exp(-max(y,0.)*(7.+4.*n))*(.25+.75*n2)*smoothstep(.25,.7,n)*(.42-z*.12);}
for(int k=0;k<2;k++){float z=float(k),m=noise(vec2(az*(5.+z*4.)+z*31.,3.))*.13+noise(vec2(az*(17.+z*9.),z+8.))*.035+.012-z*.045;if(d.y<m&&d.y>-.3)c=mix(vec3(.085,.052,.135)*(1.-z*.35),haze(d),smoothstep(.10,0.,d.y)*.72);}O=vec4(c,1);}`;
  const RAY_V = HEAD + `layout(location=0) in vec3 p;layout(location=2) in vec3 o;layout(location=3) in vec3 s;layout(location=4) in vec3 c;uniform mat4 V;uniform vec3 A;out vec2 u;out vec3 C;void main(){u=vec2(p.x*2.,p.y);C=c;vec3 q=o+A*p.x*s.x+vec3(0,p.y*s.y,0);gl_Position=V*vec4(q,1);}`;
  const RAY_F = HEAD + `in vec2 u;in vec3 C;out vec4 O;void main(){float x=1.-abs(u.x),b=x*x*x*.55+smoothstep(.86,1.,x)*.6;O=vec4(C*b*pow(1.-u.y,1.5)*smoothstep(0.,.02,u.y)*(.9+.1*sin(u.y*40.-T*3.)),0);}`;
  const DOWN_F = `#version 300 es
precision highp float;in vec2 u;out vec4 O;uniform sampler2D X;uniform vec2 D;uniform float Q;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=texture(X,u+D*(vec2(i&1,i>>1)*2.-1.)).rgb*.25;if(Q>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(Q,Q+.4,m);}O=vec4(c,1);}`;
  const BLUR_F = `#version 300 es
precision highp float;in vec2 u;out vec4 O;uniform sampler2D X;uniform vec2 D;void main(){vec3 c=texture(X,u).rgb*.227;c+=(texture(X,u+D*1.385).rgb+texture(X,u-D*1.385).rgb)*.316;c+=(texture(X,u+D*3.231).rgb+texture(X,u-D*3.231).rgb)*.0703;O=vec4(c,1);}`;
  const LAST_F = `#version 300 es
precision highp float;in vec2 u;out vec4 O;uniform sampler2D X,B1,B2;uniform float Z;void main(){vec3 c=texture(X,u).rgb+texture(B1,u).rgb*.85+texture(B2,u).rgb*1.15;c=c*1.36/(1.+c*.36);c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,1.12);vec2 q=u-.5;c*=1.-dot(q,q)*.75;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)/255.;O=vec4(c*Z,1);}`;

  const { sin, cos, tan, min, max, abs, hypot, PI, pow, exp, floor, ceil, sqrt } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, rnd = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - floor(x); };
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; return o; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(...a) || 1; return a.map(x => x / l); };

  // ---------- where every job stands ----------
  const LILAC = [.68, .50, 1], ROSE = [1, .50, .62], PALE = [.78, .64, 1], DUSK = [.40, .29, .66], TINTS = [LILAC, [.80, .52, .98], [.56, .54, 1], [.93, .55, .86]];
  const num = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
  // Groups of jobs become islands of crystals. Newer jobs are taller.
  function field(jobs, groupOf, names = {}) {
    const by = {}; for (const j of jobs) (by[groupOf(j)] ??= []).push(j); const spots = [], crystals = [], zones = [];
    Object.entries(by).sort((a, b) => b[1].length - a[1].length).forEach(([key, all], g) => {
      const l = all.slice(0, 170), R = max(1.5, .40 * sqrt(l.length) + .5); let x = 0, z = 0; for (let k = 0; k < 4000; k++) { const a = k * .21 + g, q = 4 + k * .012; x = cos(a) * q * 1.32; z = sin(a) * q * .86; if (spots.every(o => hypot(o.x - x, o.z - z) > o.R + R + .7)) break; } spots.push({ x, z, R });
      const c = key === 'other' ? DUSK : TINTS[g % 4]; l.forEach((j, i) => { const s = num(j.id), a = i * 2.39996 + g, q = .40 * sqrt(i + .4), age = clamp((Date.now() - Date.parse(j.date)) / 18144e5), big = i % 9 === 0 ? 1.5 : 1; crystals.push({ id: j.id, zone: key, x: x + cos(a) * q, z: z + sin(a) * q, w: mix(.34, .56, rnd(s)) * big, d: mix(.34, .56, rnd(s + 3)) * big, h: (.35 + 2.1 * pow(rnd(s + 9), 2.2) + 1.5 * (1 - age) * rnd(s + 4)) * big * mix(1.15, .75, q / R), c, lit: .20 + .5 * rnd(s + 6), edge: .10 + .25 * rnd(s + 2), s: rnd(s) }); });
      zones.push({ id: key, name: names[key] ?? key, x, z, w: R + .35, d: R + .35, c, n: all.length });
    }); return { towers: crystals, zones, rings: 0 };
  }
  // The jobs that fit gather around you; the closer, the better the fit. All others step back into the dark.
  const RING = 4.6;
  function around(base, best) {
    const top = new Map(best.map((j, i) => [String(j.id), [j, i]])); return { rings: 1, zones: [], towers: base.towers.map(t => {
      const m = top.get(String(t.id)); if (!m) { const l = hypot(t.x, t.z) || 1, k = (l * .75 + 17) / l; return { ...t, x: t.x * k, z: t.z * k, h: t.h * .8, lit: .05, edge: .03, zone: '', far: true }; }
      const [j, i] = m, a = i * 2.39996 + .6, q = RING * (.62 + 2.1 * sqrt(i / 40)), hot = j.fit >= .72, ok = j.fit >= .56; return { ...t, x: cos(a) * q * 1.12, z: sin(a) * q, w: hot ? 1.0 : .78, d: hot ? 1.0 : .78, h: 1.2 + 4.4 * pow(j.fit, 1.6), c: hot ? ROSE : ok ? PALE : LILAC, lit: hot ? 1 : ok ? .7 : .42, edge: hot ? .95 : .5, zone: 'you', beam: hot && i < 6, reach: .7, match: true };
    }) };
  }

  function make(canvas, opt = {}) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
    let P; try { P = { box: prog(BOX_V, BOX_F), flat: prog(FLAT_V, FLAT_F), sky: prog(FULL_V, SKY_F), ray: prog(RAY_V, RAY_F), down: prog(FULL_V, DOWN_F), blur: prog(FULL_V, BLUR_F), last: prog(FULL_V, LAST_F) }; } catch (e) { console.error(e); return null; }
    // shapes
    const cube = [], put = (p, side, up) => cube.push(...p, side, up, 0), rim = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * 2 * PI, k = [.5, .43, .5, .46, .5, .41][i]; return { low: [cos(a) * k, 0, sin(a) * k], high: [cos(a) * k * .9, [.70, .78, .66, .74, .80, .69][i], sin(a) * k * .9] }; }), tip = [.05, 1, -.04];
    for (let i = 0; i < 6; i++) { const a = rim[i], b = rim[(i + 1) % 6]; put(a.low, -1, 0); put(b.low, 1, 0); put(b.high, 1, 1); put(a.low, -1, 0); put(b.high, 1, 1); put(a.high, -1, 1); } for (let i = 0; i < 6; i++) { put(rim[i].high, -1, 0); put(rim[(i + 1) % 6].high, 1, 0); put(tip, 0, 1); }
    for (const [x, y] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 0], [.5, 1], [-.5, 1]]) put([x, y, 0], 0, 0); // the last six corners are the flat strip used for light beams
    const shape = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, shape); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube), gl.STATIC_DRAW);
    const batch = use => { const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, shape); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[2, 3, 0], [3, 3, 12], [4, 3, 24], [5, 4, 36]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 52, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null); return { n: 0, fill(a) { this.n = a.length / 13; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), use); }, draw(first = 0, count = 54) { if (this.n) { gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, first, count, this.n); } } }; };
    const town = batch(gl.STATIC_DRAW), live = batch(gl.DYNAMIC_DRAW), cars = batch(gl.DYNAMIC_DRAW), rays = batch(gl.DYNAMIC_DRAW), none = gl.createVertexArray();
    const box = (a, x, y, z, w, h, d, c, seed, lit, edge, kind = 0) => a.push(x, y, z, w, h, d, c[0], c[1], c[2], seed, lit, edge, kind);
    { // the dark hills of crystal around the lake
      const a = []; for (let k = 0; k < 420; k++) { const q = k < 150 ? mix(27, 40, rnd(k)) : mix(40, 92, sqrt(rnd(k))), t = rnd(k + .5) * 2 * PI, h = (k < 150 ? mix(.8, 4, rnd(k + 7) ** 2) : mix(3, 15, rnd(k + 7) ** 1.7)), w = h * mix(.22, .4, rnd(k + 3)) + .5; box(a, cos(t) * q * 1.15, -.1, sin(t) * q, w, h, w, rnd(k + 2) < .7 ? DUSK : [.55, .30, .55], rnd(k + 4), .10 + .32 * rnd(k + 8), .06 + .12 * rnd(k + 5)); } town.fill(a);
    }
    const motes = Array.from({ length: opt.tall ? 130 : 80 }, (_, i) => ({ x: (rnd(i + 1) - .5) * 52, z: (rnd(i + 2) - .5) * 40, y: rnd(i + 3) * 9, v: mix(.12, .5, rnd(i + 4)), s: mix(.03, .085, rnd(i + 5)), c: rnd(i + 6) < .6 ? [.8, .66, 1] : [1, .66, .74] }));

    // ---------- state ----------
    let zones = [], goal = new Map(), now = new Map(), rings = 0, ringGoal = 0, moving = true, extra = null, W = 1, H = 1, over = null, lifted = null, target = null, hot = null;
    const cam = { t: [0, .6, 0], yaw: .38, pitch: .47, far: 37 }, want = { t: [0, .6, 0], yaw: .38, pitch: .47, far: 37 }; let path = null, view = {}, zoomFit = 1, spin = 0, bright = 1;
    function set(s) {
      zones = s.zones ?? []; ringGoal = s.rings ?? 0; if (still) rings = ringGoal; goal = new Map((s.towers ?? []).map(t => [String(t.id), t]));
      for (const [k, t] of goal) if (!now.has(k)) now.set(k, { ...t, h: still ? t.h : .05, wait: still ? 0 : min(.5, hypot(t.x, t.z) * .016) }); if (s.fresh) for (const k of [...now.keys()]) if (!goal.has(k)) now.delete(k);
      gl.useProgram(P.flat.p); moving = true; labels(); wake();
    }
    function build(dt) { // eases every tower towards where it should be
      const a = [], b = []; let busy = false;
      for (const [k, t] of now) {
        const g = goal.get(k), up = k === lifted; if (!g && t.h < .06) { now.delete(k); continue; } if (t.wait > 0) { t.wait -= dt; busy = true; }
        const e = still ? 1 : t.wait > 0 ? 0 : 1 - exp(-dt * (up ? 24 : opt.glide ?? 3.6)), aim = g ?? { ...t, h: 0, lit: 0 }, gx = up && target ? target[0] : aim.x, gz = up && target ? target[1] : aim.z, away = hypot(gx - t.x, gz - t.z), gy = up ? 1.1 : min(1.6, away * .16);
        if (away > .01 || abs(aim.h - t.h) > .01 || abs((t.y ?? 0) - gy) > .01 || abs(aim.lit - t.lit) > .005 || abs(aim.w - t.w) > .005 || t.c.some((x, i) => abs(x - aim.c[i]) > .01)) busy = true;
        t.x = mix(t.x, gx, e); t.z = mix(t.z, gz, e); t.y = mix(t.y ?? 0, gy, e); t.h = mix(t.h, aim.h, e); t.lit = mix(t.lit, aim.lit, e); t.edge = mix(t.edge, aim.edge ?? .3, e); t.w = mix(t.w, aim.w, e); t.d = mix(t.d, aim.d, e); t.c = t.c.map((x, i) => mix(x, aim.c[i], e)); t.beam = aim.beam && !up; t.plain = aim.plain;
        tower(a, b, t, k === over || up ? 1.3 : 0);
      }
      extra?.(a, b, { tower, box }); live.fill(a); rays.fill(b); moving = busy || Boolean(extra);
    }
    function tower(a, b, t, glow = 0) {
      const { x, z, w, d, h, c } = t, y = t.y ?? 0, s = t.s ?? .5, e = t.edge + glow, l = min(1.25, t.lit + glow * .35); if (h < .02) return;
      box(a, x, y - .04, z, w, h, d, c, s, l, e);
      if (h > 1.5 && !t.far) for (let k = 0; k < (h > 3 ? 3 : 2); k++) { const q = (k * 2.2 + s * 6.3), m = .34 + .22 * rnd(s * 99 + k); box(a, x + cos(q) * w * .52, y - .04, z + sin(q) * d * .52, w * .52, h * m, d * .52, c, rnd(s * 50 + k), l * .85, e * .8); }
      if (t.beam) b.push(x, y + h * .4, z, w * 1.7, 13 * (t.reach ?? 1), 1, c[0] * .34, c[1] * .34, c[2] * .34, 0, 0, 0, 0);
    }
    function drive(t) { const a = []; motes.forEach((m, i) => { const y = (m.y + t * m.v) % 9, q = m.s * sin(y / 9 * PI); if (q > .004) box(a, m.x + sin(t * .3 + i) * .6, y + .15, m.z + cos(t * .23 + i * 2) * .6, q, q * 1.6, q, m.c, rnd(i), 1, 0, 1); }); cars.fill(a); }

    // ---------- pictures: full size, then two small blurred copies for the glow ----------
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const pic = () => { const t = tex(), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w: 1, h: 1, size(w, h) { this.w = max(1, w | 0); this.h = max(1, h | 0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.w, this.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); } }; };
    const full = pic(), s1 = pic(), s2 = pic(), s3 = pic(), s4 = pic(), ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer(), many = min(2, gl.getParameter(gl.MAX_SAMPLES));
    const chip = gl.getExtension('WEBGL_debug_renderer_info'), budget = opt.tall && /intel/i.test(chip ? gl.getParameter(chip.UNMASKED_RENDERER_WEBGL) : '') ? 3.5e5 : 5.6e5;
    let scale = min(devicePixelRatio || 1, 1.5), floorScale = .5;
    function size() {
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; scale = min(scale, max(floorScale, sqrt(budget / (W * H)))); // never more pixels than a small laptop can draw
      const w = max(2, W * scale | 0), h = max(2, H * scale | 0); canvas.width = w; canvas.height = h; full.size(w, h); s1.size(w / 4, h / 4); s2.size(w / 4, h / 4); s3.size(w / 12, h / 12); s4.size(w / 12, h / 12);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.RGBA8, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
      zoomFit = max(1, (opt.fit ?? 1.9) * (W < H && opt.long ? .5 : 1) / (W / H));
    }
    function look(pos, at, fov) {
      const f = norm(sub(at, pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), n = .15, g = 420, k = 1 / tan(fov / 2), as = W / H, sx = opt.shift?.(W) ?? 0;
      const L = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, pos), -dot(u, pos), dot(f, pos), 1], M = [k / as, 0, 0, 0, 0, k, 0, 0, -sx, 0, (g + n) / (n - g), -1, 0, 0, 2 * g * n / (n - g), 0];
      const far = 1, wx = as / k, wy = 1 / k; // the inverse, worked out directly
      const I = new Float32Array(16), dir = (x, y) => [0, 1, 2].map(i => f[i] * far + r[i] * (x - sx) * wx + u[i] * y * wy); const o = dir(0, 0), px = r.map(v => v * wx), py = u.map(v => v * wy); I.set([...px, 0, ...py, 0, 0, 0, 0, 0, ...o.map((v, i) => v + pos[i]), 1]);
      view = { V: mul(M, L), I, pos, r, dir };
    }
    const project = (x, y, z) => { const V = view.V, q = [0, 1, 3].map(i => V[i] * x + V[4 + i] * y + V[8 + i] * z + V[12 + i]); return q[2] > .2 ? [(q[0] / q[2] * .5 + .5) * W, (.5 - q[1] / q[2] * .5) * H, q[2]] : null; };

    // ---------- labels ----------
    let tags = [];
    function labels() { if (!opt.labels) return; opt.labels.replaceChildren(); tags = zones.filter(z => z.label).map(z => { opt.labels.append(z.label); return { el: z.label, p: [z.lx ?? z.x, z.ly ?? 0, z.lz ?? z.z + (z.d + .3)] }; }); }
    function lay() { for (const { el, p } of tags) { const q = project(...p); if (!q) { el.style.visibility = 'hidden'; continue; } el.style.visibility = ''; el.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-10%)`; } }

    // ---------- drawing ----------
    let seen = true, id = 0, last = 0, clock = 20, slow = 0, count = 0, spent = 0, active = 0, dead = false;
    function wake() { active = performance.now(); if (!id && seen && !dead && !document.hidden && canvas.isConnected) { last = 0; id = requestAnimationFrame(frame); } }
    function quad(p, to, from, d, q) { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(p.u.X, 0); if (d) gl.uniform2f(p.u.D, d[0], d[1]); if (q != null) gl.uniform1f(p.u.Q, q); if (!to) { [[s1, 1, 'B1'], [s3, 2, 'B2']].forEach(([x, i, n]) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(p.u[n], i); }); gl.uniform1f(p.u.Z, bright); } gl.drawArrays(gl.TRIANGLES, 0, 3); }
    function frame(t) {
      id = 0; if (dead || !seen || document.hidden || !canvas.isConnected) return; if (W !== canvas.clientWidth || H !== canvas.clientHeight) size();
      if (t - active > 25000 && t - last < 30) { id = requestAnimationFrame(frame); return; } // calm after a while without use
      const dt = last ? min(.05, (t - last) / 1000) : .016; if (last && t - active < 25000 && clock > 21.5) { count++; if (t - last > 20 && t - last < 90) slow++; if (count === 40) { if (slow > 3 && scale > floorScale) { scale = max(floorScale, scale * .9); size(); } slow = count = 0; } } last = t; if (!still) clock += dt;
      if (path) { const c = path(dt, clock); look(c.pos, c.at, c.fov ?? .95); bright = c.bright ?? 1; } else {
        const e = still ? 1 : 1 - exp(-dt * 14); if (opt.turn && !still && t - active > 1500) want.yaw += dt * opt.turn; for (const k of ['yaw', 'pitch', 'far']) cam[k] = mix(cam[k], want[k], e); cam.t = cam.t.map((x, i) => mix(x, want.t[i], e));
        const d = cam.far * zoomFit, cp = cos(cam.pitch); look([cam.t[0] + sin(cam.yaw) * cp * d, cam.t[1] + sin(cam.pitch) * d, cam.t[2] + cos(cam.yaw) * cp * d], cam.t, .62);
      }
      if (abs(ringGoal - rings) > .002) rings = mix(rings, ringGoal, still ? 1 : 1 - exp(-dt * 3)); if (moving) build(dt); drive(clock); const V = view.V, common = p => { gl.useProgram(p.p); gl.uniformMatrix4fv(p.u.V, false, V); gl.uniform3fv(p.u.E, view.pos); if (p.u.T) gl.uniform1f(p.u.T, clock); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      const solid = () => { live.draw(); cars.draw(); town.draw(); };
      common(P.box); gl.uniform1f(P.box.u.F, -1); live.draw(); cars.draw(); town.draw(); // the lake mirrors the crystals
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); common(P.flat); gl.uniform1f(P.flat.u.G, rings); gl.uniform4f(P.flat.u.S, RING, 0, 0, 0); if (P.flat.u.T) gl.uniform1f(P.flat.u.T, clock); const R = new Float32Array(48), K = new Float32Array(48); zones.filter(z => z.w > 0).slice(0, 12).forEach((z, i) => { R.set([z.x, z.z, z.w, z.d], i * 4); K.set([...z.c, z.id === hot ? 1 : 0], i * 4); }); gl.uniform4fv(P.flat.u.R, R); gl.uniform4fv(P.flat.u.K, K); gl.bindVertexArray(floorShape); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disable(gl.BLEND);
      common(P.box); gl.uniform1f(P.box.u.F, 1); solid();
      gl.useProgram(P.sky.p); gl.uniformMatrix4fv(P.sky.u.I, false, view.I); gl.uniform3fv(P.sky.u.E, view.pos); gl.uniform1f(P.sky.u.T, clock); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (rays.n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); common(P.ray); gl.uniform3fv(P.ray.u.A, view.r); rays.draw(54, 6); gl.depthMask(true); gl.disable(gl.BLEND); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, full.f); gl.blitFramebuffer(0, 0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(none); quad(P.down, s1, full, [1 / full.w, 1 / full.h], .42); quad(P.blur, s2, s1, [1 / s1.w, 0]); quad(P.blur, s1, s2, [0, 1 / s1.h]); quad(P.down, s3, s1, [1 / s1.w, 1 / s1.h], 0); for (let i = 0; i < 2; i++) { quad(P.blur, s4, s3, [(1 + i) / s3.w, 0]); quad(P.blur, s3, s4, [0, (1 + i) / s3.h]); } quad(P.last, null, full);
      lay(); opt.frame?.(clock, dt); if (!(still && !moving && !path)) id = requestAnimationFrame(frame);
    }
    const floorShape = gl.createVertexArray(), fb = gl.createBuffer(); gl.bindVertexArray(floorShape); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, -1, 1, 0, 1, -1, 0, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);

    // ---------- pointing, turning and dragging ----------
    const ray = e => { const b = canvas.getBoundingClientRect(); return view.dir((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
    const ground = d => d[1] < -.001 ? [view.pos[0] - d[0] * view.pos[1] / d[1], view.pos[2] - d[2] * view.pos[1] / d[1]] : null;
    const zoneAt = p => p && zones.find(z => z.w > 0 && !z.quiet && abs(p[0] - z.x) <= z.w + .4 && abs(p[1] - z.z) <= z.d + .4)?.id;
    function pick(e) { const d = ray(e), o = view.pos; let best = null, at = 1e9; for (const [k, t] of now) { if (!goal.has(k)) continue; const lo = [t.x - t.w / 2 - .06, 0, t.z - t.d / 2 - .06], hi = [t.x + t.w / 2 + .06, t.h * (t.h > 3 && !t.plain ? 1.1 : 1) + .1, t.z + t.d / 2 + .06]; let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { const p = (lo[i] - o[i]) / d[i], q = (hi[i] - o[i]) / d[i]; a = max(a, min(p, q)); b = min(b, max(p, q)); } if (a < b && a < at) { at = a; best = k; } } return best; }
    const points = new Map(); let press = null, gap = 0;
    const point = (k, e) => { if (k !== over) { over = k; moving = true; } canvas.style.cursor = k ? 'pointer' : 'grab'; opt.hover?.(k ? goal.get(k) : null, e); };
    if (opt.orbit) {
      canvas.style.touchAction = opt.touch ?? 'none'; canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', e => { if (e.button) return; wake(); points.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); press = { x: e.clientX, y: e.clientY, k: pick(e), yaw: want.yaw, pitch: want.pitch, t: [...want.t], moved: false }; if (points.size === 2) { const [a, b] = [...points.values()]; gap = hypot(a.clientX - b.clientX, a.clientY - b.clientY) * want.far; lifted = target = hot = null; } });
      canvas.addEventListener('pointermove', e => {
        wake(); if (points.has(e.pointerId)) points.set(e.pointerId, e); if (!press) return point(pick(e), e);
        if (points.size === 2) { const [a, b] = [...points.values()]; zoom(gap / max(20, hypot(a.clientX - b.clientX, a.clientY - b.clientY)) / want.far); press.moved = true; return; }
        const dx = e.clientX - press.x, dy = e.clientY - press.y; if (!press.moved && hypot(dx, dy) < 6) return; if (!press.moved) { press.moved = true; point(null, e); if (press.k && opt.drop) lifted = press.k; canvas.style.cursor = 'grabbing'; }
        if (lifted) { target = ground(ray(e)); hot = zoneAt(target); moving = true; opt.dragging?.(goal.get(lifted), hot, e); }
        else if (e.shiftKey) { const k = want.far * zoomFit / H * .62; want.t = [press.t[0] - (dx * cos(cam.yaw) + dy * sin(cam.yaw)) * k, press.t[1], press.t[2] + (dx * sin(cam.yaw) - dy * cos(cam.yaw)) * k].map((v, i) => i === 1 ? v : clamp(v, -22, 22)); }
        else { want.yaw = press.yaw - dx * .006; want.pitch = clamp(press.pitch + dy * .005, .12, 1.35); }
      });
      const end = e => { points.delete(e.pointerId); if (!press) return; const p = press; if (points.size) return; press = null; canvas.style.cursor = 'grab'; if (lifted) { const t = goal.get(lifted), z = hot; lifted = target = hot = null; moving = true; opt.dragging?.(null); if (z && t && z !== t.zone && e.type === 'pointerup') opt.drop(t, z); } else if (!p.moved && e.type === 'pointerup') { if (p.k) opt.pick?.(goal.get(p.k)); else { const z = zoneAt(ground(ray(e))); if (z) opt.zone?.(z); } } };
      canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('pointerleave', e => { if (!press) point(null, e); });
      canvas.addEventListener('wheel', e => { if (!opt.wheel?.() && !e.ctrlKey) return; e.preventDefault(); wake(); zoom(exp(e.deltaY * .0012)); }, { passive: false });
    }
    const zoom = k => { want.far = clamp(want.far * k, 9, 62); wake(); };
    const aim = (o, now) => { Object.assign(want, o); if (now) { Object.assign(cam, want); cam.t = [...want.t]; } wake(); };
    new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; wake(); }).observe(canvas); new ResizeObserver(() => { if (canvas.clientWidth) { size(); wake(); } }).observe(canvas); document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; opt.lost?.(); });
    size(); return { set, aim, zoom, wake, project, tower, options: opt, zoneOf: k => zones.find(z => z.id === k), turnBy: a => { want.yaw += a; wake(); }, path: f => { path = f; wake(); }, extra: f => { extra = f; moving = true; wake(); }, highlight: k => { hot = k; wake(); }, stats: () => ({ scale, W, H, boxes: town.n + live.n + cars.n }), sync() { const t = performance.now(), px = new Uint8Array(4); for (let i = 0; i < 20; i++) { cancelAnimationFrame(id); id = 0; last = 0; active = performance.now(); frame(performance.now()); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); cancelAnimationFrame(id); id = 0; wake(); return (performance.now() - t) / 20; } };
  }
  return { make, field, around, RING, ROSE, LILAC, ease: x => { x = clamp(x); return x * x * (3 - 2 * x); }, clamp, mix, rnd };
})();
