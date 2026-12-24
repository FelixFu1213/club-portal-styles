/* 调度：滚动、相机、中断、拖拽、内容 */
(() => {
const C = window.CLUB, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
let W = innerWidth, H = innerHeight; const isM = () => W < 820;

/* ================= 内容 ================= */
$('.brand b').textContent = C.name; $('.brand i').textContent = C.en;
$('#h1').textContent = C.name;
$('#slogan').innerHTML = C.slogan.split('，').map((s, i, a) => `<span>${s}${i < a.length - 1 ? '，' : ''}</span>`).join('');
$('#intro').textContent = C.intro;
$('#role').innerHTML = `<b>你是这台社团机器的调度器。</b>有通知砸下来，按 ACK，它就继续转。`;

/* 甘特 */
const T0 = 2019, T1 = 2027, tOf = s => { const [y, m] = s.split('.').map(Number); return y + (m - 1) / 12; };
const starts = C.timeline.map(e => tOf(e.date)), gx = t => (t - T0) / (T1 - T0) * 100;
{ const g = $('#gantt'); let ax = ''; for (let y = 2019; y <= 2026; y++) ax += `<span style="left:${gx(y)}%"><b>${y}</b></span>`;
  g.innerHTML = `<div class="axis">${ax}<div class="rail"></div><div id="knob" role="slider" tabindex="0" aria-label="拖动时间" aria-valuemin="2019" aria-valuemax="2026" aria-valuenow="2019"><i></i></div></div><ol class="rows"></ol><div class="cursor" aria-hidden="true"></div>`;
  C.timeline.forEach((e, i) => { const a = gx(starts[i]), b = gx(starts[i + 1] || T1), li = el('li', i >= 4 ? 'L' : 'R'); li.style.cssText = `--a:${a}%;--b:${b}%;--w:${b - a}%`;
    li.innerHTML = `<button type="button" class="seg" aria-label="${e.date} ${e.title}"></button>${i < 7 ? '<u aria-hidden="true"></u>' : ''}<div class="ev"><h3><time>${e.date}</time>${e.title}</h3><p>${e.text}</p></div>`; $('.rows', g).append(li); }); }

/* 通知 */
const QH = $('#qhint').textContent; const LV = { urgent: '紧急', important: '重要', normal: '普通' };
C.notices.forEach((n, i) => { const li = el('li', 'sign ' + n.level); li.innerHTML = `<div class="top"><em>${LV[n.level]}</em><time>${n.date}</time></div><h3>${n.title}</h3><p>${n.text}</p><button type="button" class="drop" data-i="${i}"><span>砸下这块牌</span></button>`; $('#signs').append(li);
  const w = el('li', n.level); w.innerHTML = `<a href="#notices" data-i="${i}"><em>${LV[n.level]}</em><span>${n.title}</span></a>`; $('#wins').append(w); });

/* 项目 */
const items = C.projects.map((p, i) => { const li = el('li'); li.innerHTML = `<a href="${p.url}" data-i="${i}"><b>${p.name}</b><i>${p.type}　${p.year}</i><span>${p.desc}</span></a>`; return li; });

/* 新闻 */
C.news.forEach((n, i) => { const a = el('article', 'sheet s' + i); a.tabIndex = 0; a.innerHTML = `<div class="in"><p class="meta"><time>${n.date}</time><em>${n.tag}</em></p><h3>${n.title}</h3><p class="tx">${n.text}</p></div>`; $('#sheets').append(a); });

/* 铭牌 */
$('#nameplate').innerHTML = `<div class="np-top"><h2>${C.name}</h2><p>${C.kind}</p></div>
<dl class="rated">${C.stats.map(s => `<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`).join('')}</dl>
<dl class="info"><div><dt>安装地点</dt><dd>${C.contact.place}</dd></div><div><dt>例行运转</dt><dd>${C.contact.time}</dd></div><div><dt>报修与报名</dt><dd><a href="mailto:${C.contact.mail}">${C.contact.mail}</a></dd></div><div><dt>投入运行</dt><dd>${C.founded} 年</dd></div></dl>
<p class="np-foot"><a href="#top">回到机器前</a><a href="../../index.html">← 返回风格图册</a></p>`;

/* ================= 状态 ================= */
const S = { mode: 'run', n: -1, pend: new Set(), sec: 'hero', omega: RM ? 0 : 5, power: 1, dim: 0, dimT: 0, run: 2, lanes: { ready: [1, 4, 5], wait: [0, 3] }, cursor: 8, hit: 0, intro: !RM };
const stateEl = $('#state'), ackB = $('#ack'), wins = $$('#wins li'), signs = $$('#signs li');
function paint() {
  const down = S.mode === 'down'; document.body.classList.toggle('stopped', down); document.body.classList.toggle('pending', S.pend.size > 0);
  stateEl.className = down ? 'stop' : S.pend.size ? 'hold' : 'go'; $('.t', stateEl).textContent = down ? '停机，等你确认' : S.pend.size ? '低速，有通知未确认' : '运转中';
  wins.forEach((w, i) => { w.classList.toggle('lit', S.pend.has(i)); w.classList.toggle('now', down && S.n === i); });
  signs.forEach((w, i) => { w.classList.toggle('now', down && S.n === i); $('.drop span', w).textContent = down && S.n === i ? '已砸下，按 ACK 升起' : '砸下这块牌'; });
  ackB.disabled = !down && !S.pend.size; ackB.lastElementChild.textContent = down || S.pend.size ? '确认' : S.n < 0 ? '待命' : '已确认';
}
function lanes() {
  const f = document.activeElement; const by = { cpu: S.run >= 0 ? [S.run] : [], ...S.lanes };
  $$('[data-lane]').forEach(u => { const l = by[u.dataset.lane]; l.forEach(i => u.append(items[i])); u.parentElement.classList.toggle('empty', !l.length); });
  if (f && f.isConnected && f !== document.activeElement && f.closest('.queue')) f.focus({ preventScroll: true });
}
lanes(); paint();

const bump = (k) => { if (RM) return; $$('.thud').forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) return; e.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${9 * k}px)`, offset: .1 }, { transform: `translateY(${-3.5 * k}px)`, offset: .34 }, { transform: `translateY(${1.4 * k}px)`, offset: .62 }, { transform: 'translateY(0)' }], { duration: 420 + i % 3 * 50, easing: 'ease-out', composite: 'add' }); }); };

/* ================= WebGL ================= */
let G = null, api = { interrupt() {}, ack() { S.pend.clear(); S.mode = 'run'; paint(); }, load(i) { swap(i); }, resize() {} };
function swap(i, to = 'ready') { if (i === S.run) return; for (const k in S.lanes) S.lanes[k] = S.lanes[k].filter(x => x !== i); if (S.run >= 0) S.lanes[to].push(S.run); S.run = i; lanes(); }

/* ================= 滚动区段 ================= */
const secs = $$('[data-st]'); let holds = [];
function measure() { W = innerWidth; H = innerHeight; const y = scrollY; holds = secs.map(s => { const r = s.getBoundingClientRect(), t = r.top + y, h = r.height; return { st: s.dataset.st, a: t, b: Math.max(t, t + h - H), t, h }; }); }
const tl = $('#timeline'), knob = $('#knob'), gantt = $('#gantt'), rows = $$('.rows li'); let curT = T0, evI = -1;
function tlRange() { const h = holds.find(h => h.st === 'timeline'); return [h.a + H * .06, h.b - H * .1]; }
function setT(t) { curT = clamp(t, T0 + .3, T1 - .05); gantt.style.setProperty('--c', gx(curT) + '%'); let k = 0; starts.forEach((s, i) => { if (curT >= s - .001) k = i; }); if (k !== evI) { evI = k; rows.forEach((r, i) => { r.classList.toggle('on', i === k); r.classList.toggle('past', i < k); }); knob.setAttribute('aria-valuenow', C.timeline[k].year); knob.setAttribute('aria-valuetext', C.timeline[k].date + ' ' + C.timeline[k].title); } }
const tScroll = t => { const [a, b] = tlRange(); scrollTo({ top: mix(a, b, clamp((t - T0 - .3) / (T1 - T0 - .35))), behavior: 'instant' }); };
{ let d = false; const mv = e => { const r = gantt.getBoundingClientRect(); tScroll(T0 + (e.clientX - r.left) / r.width * (T1 - T0)); };
  const ax = $('.axis'); ax.addEventListener('pointerdown', e => { d = true; ax.setPointerCapture(e.pointerId); document.body.classList.add('grab'); mv(e); e.preventDefault(); knob.focus({ preventScroll: true }); }); ax.addEventListener('pointermove', e => d && mv(e)); ['pointerup', 'pointercancel'].forEach(k => ax.addEventListener(k, () => { d = false; document.body.classList.remove('grab'); }));
  knob.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; let j = k ? evI + k : e.key === 'Home' ? 0 : e.key === 'End' ? 7 : null; if (j == null) return; e.preventDefault(); j = clamp(j, 0, 7); tScroll(starts[j] + .06); });
  rows.forEach((r, i) => r.addEventListener('click', () => tScroll(starts[i] + .06))); }
const navA = $$('#bar nav a');
let blend = { a: 'hero', b: 'hero', t: 0 };
function onScroll() {
  const y = scrollY; let b = null;
  for (let i = 0; i < holds.length; i++) { const h = holds[i], n = holds[i + 1]; if (y <= h.b || !n) { b = { a: h.st, b: h.st, t: 0 }; break; } if (y < n.a) { b = { a: h.st, b: n.st, t: (y - h.b) / (n.a - h.b) }; break; } }
  blend = b; const sec = b.t > .5 ? b.b : b.a; if (sec !== S.sec) { const p = S.sec; S.sec = sec; enter(sec, p); }
  const [a, e] = tlRange(); setT(mix(T0 + .3, T1 - .05, clamp((y - a) / (e - a))));
  S.cursor = sec === 'timeline' ? evI : 8;
}
let newsIn = false;
function enter(sec, prev) {
  navA.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + sec));
  document.body.dataset.sec = sec;
  if (S.mode === 'down' && sec !== 'notices' && sec !== 'hero') api.lift(true);
  if (sec === 'notices' && S.pend.has(0) && S.mode === 'run') setTimeout(() => S.sec === 'notices' && S.mode === 'run' && S.pend.has(0) && api.interrupt(0), 380);
  if (sec === 'news' && !newsIn) { newsIn = true; $('#news').classList.add('in'); api.print && api.print(); }
}

/* 交互绑定 */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  const d = e.target.closest('.drop'); if (d) { const i = +d.dataset.i; if (isM()) { go('#notices'); setTimeout(() => api.interrupt(i), RM ? 0 : 520); } else api.interrupt(i); return; }
  if (!a) return;
  const li = a.closest('.queue'); if (li) { e.preventDefault(); const i = +a.dataset.i; if (S.mode === 'down') api.lift(true); api.load(i); history.replaceState(null, '', a.getAttribute('href')); if (isM()) go('#projects'); return; }
  if (a.closest('#wins')) { e.preventDefault(); const i = +a.dataset.i; go('#notices'); setTimeout(() => api.interrupt(i), RM ? 0 : 700); return; }
  const t = a.getAttribute('href'); if ($(t)) { e.preventDefault(); go(t); }
});
function go(id) { const s = $(id), h = holds.find(h => s.dataset.st === h.st); let y = h ? h.a : 0; if (id === '#timeline') y = h.a + 2; scrollTo({ top: y, behavior: RM ? 'instant' : 'smooth' }); s.tabIndex = -1; s.focus({ preventScroll: true }); }
ackB.addEventListener('click', () => api.ack());
$('#snd').addEventListener('click', e => { const o = SND.toggle(); e.currentTarget.setAttribute('aria-pressed', o); $('#snd em').textContent = o ? '开' : '关'; });

/* ================= 舞台 ================= */
function stage() {
  const THREE = window.THREE, cvs = $("#stage"); let R; { const t = document.createElement("canvas"); if (!t.getContext("webgl2")) throw new Error("no webgl2"); }
  R = new THREE.WebGLRenderer({ canvas: cvs, antialias: true, powerPreference: 'high-performance' });
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  const small = isM(); TEX.init(small); G = buildMachine(C, small); const { scene } = G;
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; pm.dispose();
  const cam = new THREE.PerspectiveCamera(26, W / H, 1, 200), TAN = Math.tan(13 * Math.PI / 180);
  const K = DIM, plates = {}; const getPlate = i => plates[i] || (plates[i] = TEX.plate(C.notices[i]));
  const setPlate = i => { G.plateFace.material.map = G.plateFace.material.emissiveMap = getPlate(i); G.plateFace.material.needsUpdate = true; }; setPlate(0);

  const gov = { t: 0, n: 0, q: 1, dpr: 1 };
  /* 机位：目标点、朝向、需要装下的尺寸、占据的屏幕区域 */
  const ST = () => { const m = isM(); return m ? {
    hero: [.1, 5.1, 0, -.3, .17, 10.6, 11.2, 0, .07, 1, .6], timeline: [0, 3.3, 0, -.1, .46, 9.4, 4.4, 0, .06, 1, .28], notices: [0, 4.6, 1, .1, .1, 7.6, 7, 0, .05, 1, .46],
    projects: [0, 1.9, 2.1, 0, .6, 10.8, 8, 0, .06, 1, .55], news: [K.PRN, 2.2, 2.4, .2, .3, 7.4, 5.6, 0, .06, 1, .42], foot: [2, 4.6, 0, -.4, .2, 15, 14, 0, .05, 1, .5]
  } : {
    hero: [1.15, 5.1, 0, -.27, .165, 15.6, 12.1, .37, .06, 1, .935], timeline: [0, 3.5, 0, -.14, .3, 14, 4.5, 0, .06, 1, .355], notices: [.6, 5.0, 1, .2, .12, 11, 9.6, .43, .06, 1, .93],
    projects: [0, 2.6, 1.9, -.06, .55, 17.6, 9.6, .335, .06, 1, .93], news: [K.PRN, 2.4, 2, .36, .26, 7.6, 7, 0, .08, .44, .92], foot: [7, 5.6, 0, -.5, .2, 30, 15, .1, 0, 1, .95]
  }; };
  const cur = {}, goal = {}, KEYS = ['x', 'y', 'z', 'yaw', 'pitch', 'd', 'ox', 'oy'];
  const solve = s => { const [x, y, z, yaw, pitch, fw, fh, x0, y0, x1, y1] = s, ppu = Math.min((x1 - x0) * W / fw, (y1 - y0) * H / fh); return { x, y, z, yaw, pitch, d: H / ppu / (2 * TAN), ox: (x0 + x1) / 2 - .5, oy: (y0 + y1) / 2 - .5 }; };
  let sol = {}; const ptr = { x: 0, y: 0, sx: 0, sy: 0, cx: 0, cy: 0, on: false };
  api.resize = () => { const dpr = Math.min(devicePixelRatio || 1, isM() ? 1.5 : 1.75); gov.dpr = dpr; R.setPixelRatio(dpr * gov.q); R.setSize(W, H, false); cam.aspect = W / H; G.dm.uniforms.H.value = H * dpr; const st = ST(), bt = clamp(1 - $('.board').offsetHeight / H, .2, .5); st.timeline[10] = bt; if (bt < .33 && !isM()) { st.timeline[1] = 2.95; st.timeline[6] = 3.1; } for (const k in st) sol[k] = solve(st[k]); };
  api.resize(); Object.assign(cur, sol.hero);

  /* 冲击：相机、字、方块、灯一起吃到 */
  const shake = { y: 0, v: 0, r: 0, rv: 0 }; let slack = 0, hitStop = 0;
  const thud = (k, x = 0) => { shake.v -= 3.4 * k; shake.rv += (Math.random() - .5) * .16 * k; G.letters.forEach((l, i) => { l.v += (1.6 + Math.random() * 1.6) * k; l.rv += (Math.random() - .5) * 1.1 * k; }); B.forEach(b => { if (b.st === 'rail' && b.y < .01) b.vy = (1.1 + Math.random()) * k; }); G.cars.forEach(c => { c.v = (.8 + Math.random() * .8) * k; }); slack = Math.max(slack, k); };

  /* ---- 方块 ---- */
  const RY = { ready: K.READY_Y, wait: K.WAIT_Y }, RZ = { ready: K.READY_Z, wait: K.WAIT_Z }, LIM = () => isM() ? 4.35 : 7.0;
  const B = G.blocks.map(b => ({ ...b, st: 'rail', rail: 'ready', x: 0, y: 0, z: RZ.ready, vx: 0, vy: 0, tx: 0, tz: 0, act: 0, t: Math.random() * 9 }));
  const spread = () => { const L = LIM(), p = isM() ? { ready: [-3.4, 0, 3.4], wait: [-2.5, 2.5] } : { ready: [-5.9, -3.2, 4.6], wait: [-4.6, 2.4] }; ['ready', 'wait'].forEach(r => S.lanes[r].forEach((i, k) => { const b = B[i]; b.rail = r; b.st = 'rail'; b.x = p[r][k] ?? 0; b.z = RZ[r]; b.y = 0; })); }; spread();
  B[S.run].st = 'cpu';
  const hop = (b, to, dur, h, done) => { b.st = 'fly'; b.fly = { f: [b.x, b.wy ?? baseY(b) + b.y, b.z], to, t: 0, dur, h, done }; };
  const baseY = b => b.st === 'cpu' ? K.RUN_Y : RY[b.rail];
  const freeX = (r, x) => { const L = LIM(), o = S.lanes[r].map(i => B[i]).filter(b => b.st === 'rail').map(b => b.x); let best = x, bd = -1; for (let q = -L; q <= L; q += .3) { const m = Math.min(9, ...o.map(v => Math.abs(v - q))); const sc = Math.min(m, 2) * 4 - Math.abs(q - x) * .3 - (Math.abs(q) < 1.6 ? .5 : 0); if (sc > bd) { bd = sc; best = q; } } return best; };
  api.load = (i, fromX) => {
    const b = B[i]; if (S.run === i) { ram.nudge = 1; return; }
    const prev = S.run, px = fromX ?? b.x, pr = b.rail; swap(i, pr);
    if (prev >= 0) { const q = B[prev]; q.rail = pr; const nx = freeX(pr, px); q.act = 0; hop(q, [nx, RY[pr], RZ[pr]], .62, 1.1, () => { q.st = 'rail'; q.y = 0; q.vy = 0; q.vx = Math.sign(nx || 1) * .8; G.puff(q.x, RY[pr], RZ[pr] + .5, 1.6, 8, .5); thudSmall(.35); }); SND.clank(1); }
    ram.want = 'up'; hop(b, [0, K.RUN_Y, 0], RM ? .01 : .72, 1.4, () => { b.st = 'cpu'; b.x = 0; b.z = 0; b.y = 0; G.puff(0, K.RUN_Y, .8, 2.6, 22, .8); thud(.55); bump(.45); SND.thud(.7); ram.want = 'clamp'; });
  };
  const thudSmall = k => { shake.v -= 1.2 * k; SND.clank(k); };

  /* ---- 冲头 ---- */
  const UP = 4.55, ram = { y: UP, v: 0, want: 'clamp', st: 0, nudge: 0 };
  const stamp = () => { ram.want = 'stamp'; ram.v = 0; };

  /* ---- 年份列车 ---- */
  const train = { p: RM ? 8 : 4, v: 0, goal: RM ? 8 : 4, settled: true, wait: .25 };
  
  const mark = n => G.cars.forEach((c, i) => { c.f.material.map = i <= n ? c.on : c.off; });

  mark(RM ? 8 : 4);
  /* ---- 红牌 ---- */
  const UPY = 26, P = { y: UPY, v: 0, st: 'up', hold: 0, tilt: 0, tv: 0, next: -1 };
  const landed = first => { if (first) { hitStop = .075; thud(1.7); bump(1.6); S.dimT = 1; G.puff(-3.4, K.PLATE_Y - 2.2, 2.3, 1.8, 30, 1.4); G.puff(3.4, K.PLATE_Y - 2.2, 2.3, 1.8, 30, 1.4); G.puff(0, .5, 2.4, 9, 44, 1.3); SND.thud(1.4); SND.alarm(); document.body.classList.remove('flash'); void document.body.offsetWidth; document.body.classList.add('flash'); } };
  api.interrupt = i => { if (S.mode === 'down') { if (S.n === i) { thud(.3); return; } P.next = i; P.st = 'rise'; P.v = 2; return; } S.pend.add(i); S.n = i; setPlate(i); S.mode = 'falling'; if (RM) { P.y = K.PLATE_Y; P.st = 'down'; S.mode = 'down'; S.dimT = 1; paint(); return; } P.st = 'fall'; P.y = Math.min(P.y, 15.5); P.v = -4; S.intro = false; S.power = 0; if (drag) drop(); };
  api.lift = defer => { if (S.mode !== 'down' && S.mode !== 'falling') return; S.mode = 'run'; P.st = RM ? 'up' : 'rise'; if (RM) P.y = UPY; P.v = 0; P.hold = defer ? 0 : .32; P.boot = !defer; S.dimT = 0; if (defer) S.power = .45; paint(); };
  api.ack = () => { if (S.mode === 'down') { S.pend.delete(S.n); cap.v = -5; SND.clank(1.4); api.lift(false); paint(); } else if (S.pend.size) { S.pend.clear(); S.power = 1; cap.v = -5; SND.clank(1.2); paint(); if (!RM) boot = .01; } };
  const cap = { y: 0, v: 0 }; let boot = 0, beaconA = 0;

  /* ---- 指针 ---- */
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), V = new THREE.Vector3(), picks = [...B.map(b => b.pick), G.ack.userData.pick], plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -2.9); let drag = null, hov = null;
  const at = e => { nd.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(nd, cam); return (ray.intersectObjects(picks, false)[0] || {}).object; };
  cvs.addEventListener('touchstart', e => { const t = e.touches[0], o = at(t); if (o && (o.userData.ack || S.sec === 'projects')) e.preventDefault(); }, { passive: false });
  cvs.addEventListener('pointerdown', e => { const o = at(e); if (!o) return; if (o.userData.ack) { api.ack(); return; } const b = B[o.userData.block]; if (b.st === 'fly') return; if (S.mode === 'down') { b.vy = 1.2; SND.clank(.6); ackB.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 260, iterations: 3 }); $('#qhint').textContent = '机器停着：先按 ACK，再拖方块。'; setTimeout(() => { $('#qhint').textContent = QH; }, 3200); return; }
    cvs.setPointerCapture(e.pointerId); drag = { b, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, from: b.st, fx: b.x, vx: 0, vz: 0 }; ray.ray.intersectPlane(plane, V); drag.ox = b.x - V.x; drag.oz = b.z - V.z; });
  addEventListener('pointermove', e => { ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.on = e.target === cvs; if (!drag || e.pointerId !== drag.id) return; if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) { drag.moved = true; const b = drag.b; b.wy = baseY(b) + b.y; if (b.st === 'cpu') { ram.want = 'up'; } b.st = 'drag'; SND.clank(.5); document.body.classList.add('grab'); } if (drag.moved) { nd.set(ptr.x, -ptr.y); ray.setFromCamera(nd, cam); if (ray.ray.intersectPlane(plane, V)) { drag.b.tx = clamp(V.x + drag.ox, -LIM(), LIM()); drag.b.tz = clamp(V.z + drag.oz, -.4, 5.4); } } });
  const slot = b => b.z < 1.45 && Math.abs(b.x) < 2.3 ? 'cpu' : b.z < 3.55 ? 'ready' : 'wait';
  function drop() { const d = drag; drag = null; document.body.classList.remove('grab'); if (!d) return; const b = d.b; if (!d.moved) { if (b.st !== 'cpu') api.load(b.i); return; }
    const s = slot(b); b.wy = b.wy ?? baseY(b);
    if (s === 'cpu') { if (S.run === b.i) { hop(b, [0, K.RUN_Y, 0], .3, .1, () => { b.st = 'cpu'; b.x = b.z = b.y = 0; thud(.4); ram.want = 'clamp'; }); } else { const prev = S.run; b.st = 'rail'; api.load(b.i, d.fx); if (b.fly) { b.fly.dur = .36; b.fly.h = .15; } } return; }
    const wasRun = S.run === b.i; for (const k in S.lanes) S.lanes[k] = S.lanes[k].filter(x => x !== b.i); if (wasRun) { S.run = -1; ram.want = 'up'; } S.lanes[s].push(b.i); b.rail = s; lanes(); b.st = 'rail'; b.y = Math.max(.05, b.wy - RY[s]); b.vy = 0; b.vx = clamp(b.vx, -7, 7); b.fell = true; }
  ['pointerup', 'pointercancel'].forEach(k => cvs.addEventListener(k, e => drag && e.pointerId === drag.id && drop()));

  /* ---- 打印 ---- */
  const pr = { left: 0, off: 0, v: 0 }; api.print = () => { pr.left = 3.2; };

  /* ================= 逐帧 ================= */
  const RED = new THREE.Color(0xff2412), DK = new THREE.Color(0x2a2622), FC = scene.fog.color, L2 = (k, dt) => 1 - Math.exp(-k * dt), up = new THREE.Vector3(), mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), one = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3();
  let time = 0, intro = 0;
  const tick = (dt, still) => {
    time += dt;
    if (S.intro) { intro += dt; if (intro > 2.35) { S.intro = false; if (S.sec === 'hero') api.interrupt(0); else { S.pend.add(0); S.power = .45; paint(); } } }
    // 动力
    const stop = S.mode === 'down' || S.mode === 'falling';
    if (boot > 0) { boot += dt; if (boot > .75 && !boot.done) { boot = 0; ram.want = 'boom'; ram.v = 0; } }
    const w = stop ? 0 : S.power * (S.intro ? 7 : 4.2); S.omega += (w - S.omega) * L2(S.mode === 'down' ? 14 : S.mode === 'falling' ? .8 : w > S.omega ? 1.5 : 3, dt); if (RM) S.omega = 0; SND.hum(S.omega);
    G.wheel.rotation.z -= S.omega * dt; G.pinion.rotation.z += S.omega * dt * 54 / 14;
    // 列车
    if (!stop) {
      const goalN = S.intro ? train.goal : S.cursor;
      if (!S.intro) { if (train.goal !== goalN) { train.goal = goalN; train.settled = false; } }
      if (RM) { train.p = goalN; train.v = 0; train.settled = true; mark(goalN); }
      const moving = !train.settled; if (moving) { ram.want = ram.want === 'stamp' ? 'stamp' : 'up'; const clear = ram.y > 3.3; if (clear) { const e = train.goal - train.p, far = Math.abs(e); const vt = clamp(e * 9, -13, 13); train.v += (vt - train.v) * L2(far > .3 ? 7 : 13, dt); train.p += train.v * dt; if (train.v > 1) mark(Math.ceil(train.p) - 1); if (far < .012 && Math.abs(train.v) < .25) { train.p = train.goal; train.v = 0; train.settled = true; SND.clank(.8); shake.rv += .03; mark(train.goal < 8 ? train.goal - 1 : 8); if (train.goal < 8) stamp(); else ram.want = S.run >= 0 ? 'clamp' : 'up'; } } }
      if (S.intro && train.settled && ram.want === 'up') { train.wait -= dt; if (train.wait < 0 && train.goal < 8) { train.goal++; train.settled = false; train.wait = .02; } }
      if (S.intro && train.goal === 4 && ram.want === 'clamp') ram.want = 'up';
    }
    G.cars.forEach((c, i) => { c.v -= 22 * dt; c.y += c.v * dt; if (c.y < 0) { c.y = 0; c.v = c.v < -1 ? -c.v * .25 : 0; } c.G.position.set((i - train.p) * K.PITCH, K.RUN_Y + c.y, 0); c.G.visible = Math.abs(i - train.p) < 9; });
    // 冲头
    if (!stop || ram.want === 'boom') {
      const topC = K.RUN_Y + 1.36, clampY = K.RUN_Y + 2.12 + Math.sin(G.wheel.rotation.z * -1) * .05 * (S.omega > .5);
      if (ram.want === 'stamp') { ram.v -= 95 * dt; ram.y += ram.v * dt; if (ram.y <= topC) { ram.y = topC; ram.want = 'dwell'; ram.st = .07; mark(train.goal); thud(S.intro ? .5 : .62); G.puff(0, topC, .8, 2.4, 14, .8); SND.thud(.7); S.intro || bump(.3); } }
      else if (ram.want === 'boom') { ram.v -= 95 * dt; ram.y += ram.v * dt; if (ram.y <= clampY) { ram.y = clampY; ram.want = S.run >= 0 ? 'clamp' : 'up'; thud(1.05); bump(.9); hitStop = .05; G.puff(0, K.RUN_Y + .3, 1.1, 5, 44, 1.2); SND.thud(1.2); } }
      else if (ram.want === 'dwell') { ram.st -= dt; if (ram.st < 0) { ram.want = 'up'; ram.v = 0; } }
      else { const tg = ram.want === 'clamp' && S.run >= 0 && B[S.run].st === 'cpu' ? clampY : UP + (ram.want === 'up' ? 0 : 0); const pv = ram.y; ram.y += clamp((tg - ram.y) * L2(11, dt), -14 * dt, 13 * dt); if (ram.nudge) { ram.nudge = 0; shake.v -= .8; } }
    }
    G.ram.position.y = ram.y;
    // 红牌
    if (P.st === 'fall') { P.v -= 52 * dt; P.y += P.v * dt; if (P.y <= K.PLATE_Y) { P.y = K.PLATE_Y; const first = S.mode === 'falling'; P.v = -P.v * .2; if (first) { S.mode = 'down'; paint(); P.tv = .9; landed(true); } else if (P.v > 1) { thud(.35); SND.clank(1); } if (P.v < .8) { P.v = 0; P.st = 'down'; } } }
    else if (P.st === 'rise') { if (P.hold > 0) { P.hold -= dt; P.y = K.PLATE_Y + Math.max(0, .1 - P.hold) * .5 + Math.random() * .025; if (P.hold <= 0) { P.v = 1.5; SND.clank(1); G.puff(-3.4, K.PLATE_Y - 2.2, 2.3, 1, 8, .5); G.puff(3.4, K.PLATE_Y - 2.2, 2.3, 1, 8, .5); } } else { P.v += (P.next >= 0 ? 60 : 24) * dt; P.y += P.v * dt; }
      if (P.boot && P.y > K.PLATE_Y + 3.4) { P.boot = false; S.power = S.pend.size ? .8 : 1; boot = .01; ram.want = 'up'; train.settled = train.goal === 8 && Math.abs(train.p - 8) < .01; }
      if (P.next >= 0 && P.y > 12) { const n = P.next; P.next = -1; S.mode = 'run'; api.interrupt(n); }
      if (P.y >= UPY) { P.y = UPY; P.st = 'up'; P.v = 0; } }
    P.tv += (-P.tilt * 160 - P.tv * 7) * dt; P.tilt += P.tv * dt * .06; G.plate.position.y = P.y; G.plate.rotation.z = P.st === 'fall' && S.mode === 'falling' ? Math.sin(P.y * .7) * .012 : P.tilt * .5; G.plate.visible = G.chain.visible = P.y < 25.5;
    slack = Math.max(0, slack - dt * 1.3); if (G.chain.visible) { let n = 0; const sl = P.st === 'down' || P.st === 'fall' && S.mode === 'down' ? 1 : 0; [-2.1 * K.PS, 2.1 * K.PS].forEach((x, s) => { for (let k = 0; k < G.NL; k++) { const a = Math.min(1, slack) ** 2 * .2 * Math.sin(k * .42 - time * 22 + s) * Math.sin(Math.min(1, k / 7) * 1.57); ps.set(x + a, P.y + 2.08 * K.PS + k * .285, K.PLATE_Z + a * .6); mtx.compose(ps, k % 2 ? q1 : q0, one); G.chain.setMatrixAt(n++, mtx); } }); G.chain.instanceMatrix.needsUpdate = true; }
    // 字
    G.letters.forEach(l => { l.v -= 34 * dt; l.y += l.v * dt; if (l.y < 0) { l.y = 0; l.v = l.v < -1.2 ? -l.v * .24 : 0; } l.rv += (-l.r * 420 - l.rv * 9) * dt; l.r += l.rv * dt; l.g.position.y = l.base + l.y; l.g.rotation.z = l.r * .4; });
    // 方块
    ['ready', 'wait'].forEach(r => { const list = B.filter(b => b.st === 'rail' && b.rail === r).sort((a, b) => a.x - b.x), L = LIM(); list.forEach(b => { b.vx *= Math.exp(-2.1 * dt); if (Math.abs(b.vx) < .06) b.vx = 0; b.x += b.vx * dt; b.z += (RZ[r] - b.z) * L2(14, dt); b.vy -= 30 * dt; b.y += b.vy * dt; if (b.y < 0) { const v = -b.vy; b.y = 0; b.vy = v > 1.4 ? v * .2 : 0; if (b.fell && v > 1.4) { b.fell = false; const k = clamp(v / 11, .25, .8); G.puff(b.x, RY[r], RZ[r] + .5, 1.8, 12, k); b.vy = v * .16; thud(k * .55); bump(k * .4); SND.thud(k); } } if (b.x < -L) { b.x = -L; if (b.vx < -.5) SND.clank(.5); b.vx = Math.abs(b.vx) * .35; } if (b.x > L) { b.x = L; if (b.vx > .5) SND.clank(.5); b.vx = -Math.abs(b.vx) * .35; } });
      for (let it = 0; it < 3; it++) for (let k = 0; k < list.length - 1; k++) { const a = list[k], b = list[k + 1], o = 1.8 - (b.x - a.x); if (o > 0) { a.x -= o / 2; b.x += o / 2; const rv = a.vx - b.vx, imp = Math.max(rv, 0) * .62 + Math.min(o, .4) * 1.2; if (rv > .7) { SND.clank(clamp(rv / 4)); shake.v -= .25; } a.vx -= imp; b.vx += imp; } } });
    B.forEach(b => {
      let x = b.x, y = baseY(b) + b.y, z = b.z, rz = 0, rx = 0;
      if (b.st === 'drag') { const ovx = b.vx; b.vx += ((b.tx - b.x) * 120 - b.vx * 17) * dt; b.vz = (b.vz || 0) + ((b.tz - b.z) * 120 - (b.vz || 0) * 17) * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.wy += (2.6 - b.wy) * L2(9, dt); if (S.run >= 0 && S.run !== b.i) ram.want = slot(b) === 'cpu' ? 'up' : 'clamp'; x = b.x; z = b.z; y = b.wy; rz = clamp(b.vx * .022, -.2, .2); rx = clamp(-b.vz * .02, -.16, .16); }
      else if (b.st === 'fly') { const f = b.fly; f.t += dt / f.dur; const t = clamp(f.t), e = ease(clamp(t * 1.12)); x = mix(f.f[0], f.to[0], e); z = mix(f.f[2], f.to[2], e); y = t < .62 ? mix(f.f[1], Math.max(f.f[1], f.to[1]) + f.h, ease(t / .62)) : mix(Math.max(f.f[1], f.to[1]) + f.h, f.to[1], ((t - .62) / .38) ** 2); b.x = x; b.z = z; b.wy = y; if (f.t >= 1) { const d = f.done; b.x = f.to[0]; b.z = f.to[2]; b.fly = null; b.wy = null; d(); } }
      else b.wy = null;
      if (b.st === 'cpu') { x = (8 - train.p) * K.PITCH; z = 0; b.x = 0; b.z = 0; }
      const on = b.st === 'cpu' && !stop && train.p > 7.5 ? 1 : 0; b.act += (on - b.act) * L2(on ? 2.5 : 9, dt); if (b.act > .01) { b.t += dt * b.act; b.anim(b.t, b.act); }
      b.G.position.set(x, y, z); b.G.rotation.set(rx, 0, rz); const h = hov === b && !drag ? 1 : 0; b.h = (b.h || 0) + (h - (b.h || 0)) * L2(14, dt); b.body.position.y = b.h * .13;
    });
    // 落点
    { const t = G.target; if (drag && drag.moved) { const s = slot(drag.b); const X = s === 'cpu' ? 0 : drag.b.x; t.position.set(X, (s === 'cpu' ? K.RUN_Y : RY[s]) + .03, s === 'cpu' ? 0 : RZ[s]); t.material.opacity += ((s === 'cpu' ? .85 : .5) - t.material.opacity) * L2(16, dt); } else t.material.opacity *= Math.exp(-9 * dt); t.visible = t.material.opacity > .01; }
    // 确认帽
    cap.v += (-cap.y * 420 - cap.v * 24) * dt; cap.y += cap.v * dt; G.cap.position.y = .56 + clamp(cap.y, -.16, .05);
    const pend = S.pend.size > 0, bl = stop ? (RM ? 1 : .5 + .5 * Math.sin(time * 7)) : pend ? .35 : 0; G.ringMat.emissiveIntensity = bl * 3.4; G.capMat.emissiveIntensity = .05 + bl * .55;
    // 灯
    S.dim += (S.dimT - S.dim) * L2(S.dimT ? 13 : 2.6, dt); const D = S.dim; G.sun.intensity = 3.25 - 3.0 * D; G.hemi.intensity = .6 - .47 * D; scene.environmentIntensity = .62 - .46 * D; if (scene.fog) { FC.setHex(0xdcd8cd).lerp(DK, D); } G.warm.color.setHex(0xffb65c).lerp(RED, D); G.warm.position.set(0, mix(5.4, 6.4, D), mix(1.9, 4.8, D)); G.warm.distance = mix(7, 16, D); G.warm.intensity = mix(13 * (.6 + .4 * Math.min(1, S.omega / 3)), 34, D); G.lamp.emissiveIntensity = .1 + 2.6 * (1 - D); beaconA += dt * 5.2 * (D > .02); G.beacons.forEach((b) => { b.dome.material.emissiveIntensity = .1 + D * (RM ? .9 : .35 + .9 * Math.max(0, Math.sin(beaconA))); }); G.sweep.intensity = D * (RM ? 0 : 105); G.sweep.target.position.set(Math.sin(beaconA * .5) * 16, 6.5, -6.5 + (Math.cos(beaconA * .5) + 1) * 7);
    // 打印
    if (pr.left > 0 && !stop) { pr.left -= dt; const st = Math.floor(time * 11); if (st !== pr.st) { pr.st = st; pr.goal = (pr.goal || 0) + .034; SND.tick(); } G.prn.head.position.x = Math.sin(time * 13) * 1.6; } pr.goal && (pr.off += (pr.goal - pr.off) * L2(24, dt)); G.prn.tex.offset.y = pr.off; G.prn.drums.forEach(([d, r]) => { d.rotation.x = pr.off * 7.8 / r; });
    G.stepDust(dt);
    // 相机
    const A = sol[blend.a], Z = sol[blend.b], e = ease(blend.t); KEYS.forEach(k => { goal[k] = mix(A[k], Z[k], e); cur[k] += (goal[k] - cur[k]) * (still ? 1 : L2(7.5, dt)); }); if (blend.t > 0) { /* 移动时略微后退，像走动 */ }
    ptr.sx += (ptr.x - ptr.sx) * L2(3, dt); ptr.sy += (ptr.y - ptr.sy) * L2(3, dt);
    shake.v += (-shake.y * 520 - shake.v * 15) * dt; shake.y += shake.v * dt; shake.rv += (-shake.r * 420 - shake.rv * 12) * dt; shake.r += shake.rv * dt;
    const yaw = cur.yaw + (RM || drag ? 0 : ptr.sx * .045), pi = cur.pitch + (RM || drag ? 0 : ptr.sy * .02), cp = Math.cos(pi); const sh = shake.y * cur.d / 34;
    cam.position.set(cur.x + Math.sin(yaw) * cp * cur.d, cur.y + Math.sin(pi) * cur.d + sh, cur.z + Math.cos(yaw) * cp * cur.d); cam.lookAt(cur.x, cur.y + sh * .9, cur.z); cam.rotateZ(shake.r * .35);
    if (scene.fog) { scene.fog.near = cur.d + 24; scene.fog.far = cur.d + 95; } cam.setViewOffset(W, H, -cur.ox * W, -cur.oy * H, W, H);
    const sx = Math.round(cur.x / 2) * 2; G.sun.position.set(sx - 11, 16, 12); G.sun.target.position.set(sx, 2, 0);
    if (!drag && ptr.on) { const o = at({ clientX: ptr.cx, clientY: ptr.cy }); hov = o && o.userData.block != null ? B[o.userData.block] : null; cvs.style.cursor = o ? o.userData.ack ? 'pointer' : 'grab' : ''; } else if (!drag) hov = null;
  };
  let last = 0, raf = 0;
  /* 被整幅面板盖住的画面不画；帧率不够时只降分辨率 */
  const covers = $$('.board,.hero-txt,.irq,.queue,.tray,.nameplate');
  const clipY = () => { let y = H; for (const e of covers) { if (!isM() && !e.classList.contains('board')) continue; const r = e.getBoundingClientRect(); if (r.top < y && r.bottom >= H - 64) y = r.top; } return Math.min(H, Math.max(0, Math.ceil(y) + 24)); };
  R.shadowMap.autoUpdate = false; let fc = 0;
  const frame = now => { raf = requestAnimationFrame(frame); const real = (now - last) / 1000 || .016; last = now; let dt = Math.min(.12, real); if (hitStop > 0) { hitStop -= dt; dt *= .06; }
    onScroll(); const n = Math.ceil(dt / .018); for (let i = 0; i < n; i++) tick(dt / n);
    if (real < .2) { gov.t += real; gov.n++; if (gov.n >= 45) { if (gov.t / gov.n > .021 && gov.q > .82) { gov.q -= .1; R.setPixelRatio(gov.dpr * gov.q); R.setSize(W, H, false); G.dm.uniforms.H.value = H * gov.dpr * gov.q; } gov.t = gov.n = 0; } }
    const cy = clipY(); if (cy < 60) return; R.shadowMap.needsUpdate = fc++ % 2 === 0; R.setScissorTest(cy < H); R.setScissor(0, H - cy, W, cy); R.render(scene, cam); };
  document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } });
  cvs.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); document.body.classList.remove('gl'); });
  onScroll(); tick(.016, true); document.body.classList.add('gl'); if (!document.hidden) raf = requestAnimationFrame(frame);
  if (RM) api.interrupt(0);
  window.__room = { R, scene, G, S, B, P, train, ram, cam, api, info: R.info, screen: v => { const q = new THREE.Vector3(...v).project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; } };
}

/* ================= 启动 ================= */
measure(); enter('hero'); onScroll();
addEventListener('resize', () => { const w = W; measure(); api.resize(); onScroll(); });
addEventListener('scroll', () => { if (!G) onScroll(); }, { passive: true });
document.fonts.ready.then(() => { measure(); api.resize(); onScroll(); });
const txt = JSON.stringify(C) + '紧急重要普通中断就绪等待中央处理工位一次只运行一件越线前先停机行式打印机新纸在上　';
const F = document.fonts; Promise.race([Promise.all([F.load('900 64px "Noto Sans SC"', txt), F.load('700 64px "Noto Sans SC"', txt), F.load('500 64px "Noto Sans SC"', txt), F.load('900 64px "Big Shoulders Display"', '0123456789.ACK')]), new Promise(r => setTimeout(r, 1500))]).then(() => { try { stage(); } catch (e) { console.info('WebGL 不可用，改用纯文字版：' + e.message); G = null; document.body.classList.remove('gl'); document.body.classList.add('nogl'); } });
})();
