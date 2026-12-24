/* 页面：内容渲染、滚动 → 镜头、物品栏、关卡地图、对话框、开关 */
(function () {
  'use strict';
  const D = window.CLUB, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, isM = () => innerWidth <= 800;
  const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const pad = n => String(n).padStart(2, '0');

  /* 出场人物（配色同时用于 3D 小人与对话头像） */
  const cast = {
    admin: { hair: '#1b2430', shirt: '#2f7d6d', pants: '#24323d', glasses: 1, badge: '#ffc72e' }, host: { hair: '#8a3b1c', shirt: '#ff5a3c', pants: '#2447ff', style: 'bun', skin: '#ffdcb8' },
    queue: { hair: '#3b2a20', shirt: '#2447ff', pants: '#8fa3ad', style: 'spike', pack: '#ff9f43' }, reader: { hair: '#1b2430', shirt: '#ffc72e', pants: '#a9682f', style: 'long', glasses: 1, skin: '#ffdcb8' },
    coder: { hair: '#5a3420', shirt: '#eef3f5', pants: '#24323d', phones: '#ff5a3c' }, live: { hair: '#c65a1e', shirt: '#37c871', pants: '#24323d', style: 'long', phones: '#2447ff' },
    mimic: { hair: '#1b2430', shirt: '#ff9f43', pants: '#2b4a8b', stripe: '#fff6e2', skin: '#e8b088' }, gamer: { hair: '#3b2a20', shirt: '#ff5a3c', pants: '#6d808c', style: 'cap', cap: '#ffc72e' }, walker: { hair: '#1b2430', shirt: '#7fd3dd', pants: '#24323d', style: 'bun', skin: '#e8b088', pack: '#ff5a3c' }
  };
  const NPC = [['admin', '机房值班员'], ['host', '招新摊主'], ['queue', '排队的人'], ['reader', '读论文的人']];
  // 每一年在房间里留下的那件东西（镜头、箭头）
  const RELIC = [
    { r: '房间里找找看：门牌 304。', v: { x: 10, y: 24, z: 62, az: 62, el: 27, s: 72 }, p: [2, 53, 65] }, { r: '房间里找找看：环形灯亮着的直播工位。', v: { x: 82, y: 19, z: 11, az: 62, el: 30, s: 58 }, p: [88, 33, 12] },
    { r: '房间里找找看：贴着胶带的空调，和下面接水的桶。', v: { x: 8, y: 34, z: 86, az: 60, el: 24, s: 78 }, p: [6, 59, 88] }, { r: '房间里找找看：正在学人招手的机械臂。', v: { x: 74, y: 20, z: 44, az: 40, el: 26, s: 70 }, p: [80, 43, 44] },
    { r: '房间里找找看：8 张显卡，两列四层，灯一直在闪。', v: { x: 16, y: 22, z: 10, az: 38, el: 24, s: 70 }, p: [15, 52, 8] }, { r: '房间里找找看：睡袋，和越摞越高的泡面塔。', v: { x: 95, y: 7, z: 86, az: 42, el: 32, s: 60 }, p: [99.5, 23, 85.5] },
    { r: '房间里找找看：墙上挤满脑袋的合影。', v: { x: 4, y: 30, z: 84, az: 66, el: 20, s: 62 }, p: [2, 46, 88] }, { r: '房间里找找看：玻璃柜。绿灯还亮着。', v: { x: 109, y: 13, z: 70, az: 50, el: 25, s: 58 }, p: [109, 29, 70] }];
  const ITEMV = [{ x: 74, y: 23, z: 44, az: 40, el: 25, s: 48 }, { x: 88, y: 10, z: 65, az: 42, el: 28, s: 46 }, { x: 104, y: 21, z: 6, az: 30, el: 36, s: 36 }, { x: 37, y: 16, z: 8, az: 30, el: 24, s: 40 }, { x: 74, y: 11, z: 77, az: 48, el: 30, s: 40 }, { x: 66, y: 10, z: 93, az: 38, el: 26, s: 34 }];
  const ITEMP = [[80, 44, 44], 'lin', [106, 27, 5], [37.5, 31, 6], [74, 26, 76], [66.5, 17, 93.5]], ITEMFX = ['arm', 'lin', 'brain', 'queue', 'pot', 'echo'];
  const NPCV = [{ x: 18, y: 14, z: 17, az: 40, el: 24, s: 66 }, { x: 112, y: 18, z: 54, az: 46, el: 24, s: 62 }, { x: 38, y: 13, z: 17, az: 40, el: 25, s: 62 }, { x: 14, y: 17, z: 45, az: 58, el: 25, s: 72 }];

  /* ── 内容 ── */
  $$('[data-c]').forEach(e => { e.textContent = D[e.dataset.c]; });
  D.stats.forEach(s => { const d = h('div'); d.append(h('dt', '', s.label), h('dd', '', s.value)); $('#stats').append(d); });
  D.timeline.forEach((t, i) => {
    const li = h('li'); li.id = 'y' + t.year; li.dataset.view = 'lv'; li.dataset.i = i; const a = h('article', 'lv'), [y, m] = t.date.split('.'); const tm = h('time'); tm.dateTime = `${y}-${m}`; tm.append(y, h('small', '', '.' + m));
    a.append(h('span', 'no px', `第 ${i + 1} 关`), tm, h('h3', '', t.title), h('p', '', t.text), h('p', 'relic', RELIC[i].r), h('span', 'clear', i === D.timeline.length - 1 ? '最新存档' : '已通关')); a.querySelector('.clear').setAttribute('aria-hidden', 'true'); li.append(a); $('#levels').append(li);
    const n = h('a', '', isM() ? `'${String(t.year).slice(2)}` : t.year); n.href = '#y' + t.year; n.setAttribute('aria-label', `${t.year} ${t.title}`); $('#nodes').append(n);
  });
  D.notices.forEach((n, i) => {
    const a = h('article', 'dlg ' + n.level); a.dataset.view = 'npc'; a.dataset.i = i; a.tabIndex = -1; const w = h('div', 'who'); const nm = h('span', '', NPC[i][1]); w.append(nm); if (n.level === 'important') w.append(h('span', 'tag', '重要')); w.append(h('time', '', n.date)); a.append(h('canvas'), w, h('h3', '', n.title)); const p = h('p'); p.setAttribute('aria-label', n.text); [...n.text].forEach(c => { const s = h('s', '', c); s.setAttribute('aria-hidden', 'true'); p.append(s); }); a.append(p); $('#dialogs').append(a);
  });
  $('#cap').textContent = `${D.projects.length} / ${D.projects.length}`;
  D.projects.forEach((p, i) => {
    const s = h('a', 'slot'); s.href = p.url; s.dataset.i = i; s.append(h('canvas'), h('b', '', p.name)); s.setAttribute('aria-label', p.name + '，' + p.type); $('#slots').append(s);
    const d = h('article', 'item'); d.id = p.url.slice(1); d.dataset.i = i; const f = h('figure'); f.append(h('canvas')); const b = h('div'); const u = h('a', 'use', '使用'); u.href = p.url; u.dataset.use = i; u.setAttribute('aria-label', '使用 ' + p.name); b.append(h('h3', '', p.name), h('div', 'en', p.en), h('div', 'meta', `${p.type} · 获得于 ${p.year}`), h('p', 'd', p.desc), u); d.append(f, b); $('#detail').append(d);
  });
  D.news.forEach(n => { const a = h('article', 'note'), t = h('div', 'h'); t.append(h('b', '', n.tag), h('time', '', n.date)); a.append(t, h('h3', '', n.title), h('p', '', n.text)); const k = D.projects.findIndex(p => n.title.includes(p.name)); if (k >= 0) { const l = h('a', '', `在房间里找到「${D.projects[k].name}」→`); l.href = D.projects[k].url; a.append(l); } $('#notes').append(a); });
  [['地点', D.contact.place], ['邮箱', D.contact.mail], ['时间', D.contact.time]].forEach(([a, b]) => { const dd = h('dd'); if (a === '邮箱') { const l = h('a', '', b); l.href = 'mailto:' + b; dd.append(l); } else dd.textContent = b; $('#contact').append(h('dt', '', a), dd); });

  /* 12×12 导航图标 */
  const IC = { map: ['............', '..########..', '.#aaaa#aaa#.', '.#aabb#aaa#.', '.#abba#acc#.', '.#abaa#cca#.', '.#aaba#caa#.', '.#aabb#bba#.', '.#aaaa#abr#.', '.#aaaa#aaa#.', '..########..', '............'], talk: ['............', '.##########.', '#wwwwwwwwww#', '#wwwwrrwwww#', '#wwwwrrwwww#', '#wwwwrrwwww#', '#wwwwwwwwww#', '#wwwwrrwwww#', '.###wwwwwww#', '..#ww######.', '..###.......', '............'], bag: ['....####....', '...#....#...', '..########..', '.#yyyyyyyy#.', '.#yyyyyyyy#.', '#yy######yy#', '#yy#wwww#yy#', '#yy#wwww#yy#', '#yy######yy#', '#yyyyyyyyyy#', '.##########.', '............'], pin: ['.....rr.....', '.####rr####.', '#wwwwrrwwww#', '#wwwwwwwwww#', '#w######www#', '#wwwwwwwwww#', '#w########w#', '#wwwwwwwwww#', '#w#####wwww#', '#wwwwwwwwww#', '.##########.', '............'] }, ICP = { '#': '#17212b', a: '#c4f2d3', b: '#2447ff', c: '#5fc8ee', r: '#ff5a3c', w: '#fffaf0', y: '#ff9f43' };
  $$('[data-ic]').forEach(c => { c.width = c.height = 12; const g = c.getContext('2d'); IC[c.dataset.ic].forEach((r, y) => [...r].forEach((k, x) => { if (ICP[k]) { g.fillStyle = ICP[k]; g.fillRect(x, y, 1, 1); } })); });

  /* ── 交互状态 ── */
  let S = null, vol = null, mode = 'home', idx = -1, sel = -1, night = false; const fx = { arm: 0, lin: 0, pot: 0, echo: 0, brain: 0, queue: 0, cat: 0 };
  const free = { home: [[.36, .07, 1.03, 1], [0, .36, 1, .87]], lv: [[.36, .08, 1, .86], [0, .08, 1, .50]], npc: [[0, .08, .56, 1], [0, .08, 1, .46]], item: [[0, .08, 1, .60], [0, .08, 1, .58]], news: [[.60, .05, 1, 1], [0, .08, 1, .46]], end: [[.34, .06, 1, 1], [0, .06, 1, .55]] };
  const VIEWS = { home: { x: 58, y: 12, z: 46, az: 45, el: 33, s: 158 }, news: { x: 104, y: 33, z: 2, az: 22, el: 16, s: 66 }, end: { x: 60, y: 14, z: 46, az: 56, el: 38, s: 172 } };
  function look(kind, v) { if (!S) return; const m = isM(), f = free[kind][m ? 1 : 0], W = innerWidth, H = m ? viewH() : innerHeight, fw = (f[2] - f[0]) * W, fh = (f[3] - f[1]) * H; const upp = v.s / Math.min(fw, fh * (m ? 1.1 : 1)) * (kind === 'home' && m ? .94 : 1); S.view({ x: v.x, y: v.y, z: v.z, az: v.az, el: v.el, s: upp * 900, fx: (f[0] + f[2]) / 2, fy: (f[1] + f[3]) / 2 }); }
  const viewH = () => $('#gl').offsetHeight || innerHeight;
  function apply(force) {
    // 当前激活段 = 覆盖视口参考线的那一个
    let best = null, bd = 1e9;
    for (const e of views) { const r = e.getBoundingClientRect(), ref = innerHeight * (isM() ? .72 : e.dataset.view === 'npc' ? .36 : .5); const d = r.top <= ref && r.bottom >= ref ? 0 : Math.min(Math.abs(r.top - ref), Math.abs(r.bottom - ref)); if (d < bd) { bd = d; best = e; } }
    const pr = $('#projects').getBoundingClientRect(); let kind = best.dataset.view, i = +best.dataset.i || 0;
    if (pr.top < innerHeight * .45 && pr.bottom > innerHeight * .55) { kind = 'item'; const q = Math.min(.999, Math.max(0, -pr.top / (pr.height - innerHeight))); i = Math.floor(q * D.projects.length); }
    const key = kind + i; if (key === cur && !force) return; cur = key; mode = kind === 'npc' ? 'notice' : kind; idx = i;
    $$('.act').forEach(e => e.classList.remove('act')); if (kind === 'lv' || kind === 'npc') best.classList.add('act');
    const nav = { lv: 'timeline', npc: 'notices', item: 'projects', news: 'news' }[kind]; $$('nav a').forEach(a => a.hash === '#' + nav ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    $('#labels').classList.toggle('on', kind === 'home' || kind === 'end');
    if (kind === 'lv') { look('lv', RELIC[i].v); walk(i); } else if (kind === 'npc') { look('npc', NPCV[i]); type(best); } else if (kind === 'item') { select(i); look('item', ITEMV[i]); } else look(kind, VIEWS[kind]);
    if (S) { S.npc(kind === 'npc' ? i : null); S.pointer(kind === 'lv' ? RELIC[i].p : kind === 'item' ? ITEMP[i] : null); const hb = kind === 'lv' ? ROOM.HOT[['door', 'live', 'ac', 'arm', 'rack', 'marathon', 'photo', 'cabinet'][i]] : kind === 'item' ? ROOM.HOT[ITEMFX[i]] : kind === 'news' ? ROOM.HOT.board : null; flash(hb); }
  }
  let flT = 0; const flash = hb => { clearTimeout(flT); if (!hb) { S.highlight(null); return; } S.highlight(hb.b); flT = setTimeout(() => S.highlight(null), 1500); };
  const views = $$('[data-view]'); let cur = '';
  function type(e) { if (e.dataset.done || reduced) return; e.dataset.done = 1; const s = $$('s', e); e.classList.add('typing'); s.forEach(x => x.classList.add('off')); let k = 0; const stop = () => { k = 1e9; }; e.addEventListener('click', stop, { once: true }); const t = () => { for (let j = 0; j < (k > 1e6 ? 999 : 2); j++) { const x = s.find(q => q.classList.contains('off')); if (!x) return; x.classList.remove('off'); } setTimeout(t, 34); }; t(); }
  function select(i) { if (i === sel) return; sel = i; $$('.slot').forEach((s, k) => k === i ? s.setAttribute('aria-current', 'true') : s.removeAttribute('aria-current')); $$('.item').forEach((s, k) => s.classList.toggle('on', k === i)); }
  const scrollY2 = y => scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  function goItem(i) { if (root.classList.contains('flat')) { $$('.item')[i].scrollIntoView(); return; } const p = $('#projects'), y = p.getBoundingClientRect().top + scrollY; scrollY2(y + (p.offsetHeight - innerHeight) * ((i + .5) / D.projects.length)); }
  let toT = 0; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => e.classList.remove('on'), 1700); };
  const useItem = i => { fx[ITEMFX[i]] = 2.6; toast(['握手：它正在学你', '小源：蹦了一下', '透明脑：亮了一格', '排队侠：叫到下一号', '课表炼金术：咕嘟咕嘟', '回声：听见了'][i]); if (S) flash(ROOM.HOT[ITEMFX[i]]); };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return; const k = D.projects.findIndex(p => p.url === a.hash);
    if (k >= 0) { e.preventDefault(); history.replaceState(null, '', a.hash); goItem(k); if (a.dataset.use) useItem(k); else if (a.classList.contains('slot')) toast(`已选中：${D.projects[k].name}`); return; }
    const t = document.getElementById(a.hash.slice(1)); if (!t) return; e.preventDefault(); history.replaceState(null, '', a.hash); goto(a.hash.slice(1));
  });
  function goto(id) { if (id === 'projects') return goItem(0); if (id === 'notices') { const f = $('.sec').getBoundingClientRect(); return scrollY2(f.top + scrollY - (isM() ? innerHeight * .44 : 110)); } if (id === 'timeline') id = 'y' + D.timeline[0].year; const e = document.getElementById(id), r = e.getBoundingClientRect(); if (id === 'news') return scrollY2(r.top + scrollY + (isM() ? innerHeight * .1 : (r.height - innerHeight) / 2)); if (id[0] === 'y' && isM()) return scrollY2(r.bottom + scrollY - innerHeight + 0); scrollY2(r.top + scrollY + (id[0] === 'y' ? (r.height - innerHeight + 124) / 2 : 0)); }

  function setNight(n) { night = n; root.toggleAttribute('data-night', n); $$('.sw-t').forEach(e => { e.textContent = n ? '开灯' : '关灯'; }); $$('.sw,[data-sw]').forEach(b => { b.setAttribute('aria-pressed', n); b.setAttribute('aria-label', n ? '开灯' : '关灯'); }); $('meta[name=theme-color]').content = n ? '#0a2229' : '#8fdccd'; drawMap(); }
  const flip = () => { if (S) S.toggle(); else setNight(!night); };
  $$('.sw,[data-sw]').forEach(b => b.addEventListener('click', flip)); addEventListener('keydown', e => { if ((e.key === 'l' || e.key === 'L') && !e.ctrlKey && !e.metaKey && !e.altKey) flip(); });
  $$('.dlg').forEach(d => d.addEventListener('click', () => { if (S) S.hop(NPC[+d.dataset.i][0]); }));

  /* ── 关卡地图 ── */
  const mapC = $('#map'), hs = $('#hero-sprite'); let lvl = 0, MP = [];
  function drawMap() {
    const w = $('#world'); if (!w.offsetWidth) return; const q = isM() ? 3 : 4, W = Math.ceil(w.offsetWidth / q), H = Math.ceil(w.offsetHeight / q); mapC.width = W; mapC.height = H; const g = mapC.getContext('2d'), n = D.timeline.length, R = VOX.hash;
    const P = night ? { a: '#1d4a45', b: '#245850', c: '#163b3c', w: '#0f3a48', w2: '#1a5260', p: '#4b6a62', o: '#ffc72e', i: '#04100f', t: '#2f7a5a' } : { a: '#56c96f', b: '#6ad781', c: '#40b25c', w: '#5fc8ee', w2: '#8fdcf6', p: '#f6e3b4', o: '#ff5a3c', i: '#17212b', t: '#2b9450' }; const r = (c, x, y, a = 1, b = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, a, b); };
    r(P.a, 0, 0, W, H); for (let i = 0; i < W * H / 26; i++) r(R(i, 1, 1) > .5 ? P.b : P.c, R(i, 2, 1) * W, R(i, 3, 1) * H, 2, 1);
    for (let x = 0; x < W; x++) { const c = Math.sin(x * .028 + 1) * 5 + Math.sin(x * .07) * 2; const y = H * .5 + c * 1.6; if (Math.abs(((x / W * n) % 1) - .02) < .06 && Math.floor(x / W * n) % 3 === 2) { r(P.w, x, 0, 1, H); if ((x + 3) % 4 < 2) r(P.w2, x, (x * 7) % H, 1, 2); } }
    MP = D.timeline.map((_, i) => [(i + .5) / n * W, H * (isM() ? .36 : .38) + (i % 2 ? -1 : 1) * H * .06]);
    for (let i = 0; i < n - 1; i++) { const [x0, y0] = MP[i], [x1, y1] = MP[i + 1], L = x1 - x0; for (let k = 0; k < L; k++) { const t = k / L, y = y0 + (y1 - y0) * (t < .5 ? 0 : 1); r(P.i, x0 + k, y - 2, 1, 5); r(i < lvl ? P.o : P.p, x0 + k, y - 1, 1, 3); } }
    for (let i = 0; i < W / 9; i++) { const x = R(i, 5, 5) * W, y = R(i, 6, 5) > .5 ? R(i, 7, 5) * H * .14 + 3 : H * .84 + R(i, 7, 5) * H * .12; r(P.i, x + 2, y + 3, 1, 2); r(P.t, x, y, 5, 3); r(P.b, x + 1, y - 1, 2, 2); }
    MP.forEach(([x, y], i) => { x |= 0; y |= 0; const on = i <= lvl; r(P.i, x - 5, y - 4, 11, 9); r(P.i, x - 4, y - 5, 9, 11); r(on ? P.o : P.p, x - 4, y - 4, 9, 9); r(on ? '#ffe27a' : '#ffffff', x - 3, y - 3, 3, 2); if (i < lvl) { r(P.i, x + 3, y - 12, 1, 9); r('#ffffff', x + 4, y - 12, 5, 4); r(P.o, x + 5, y - 11, 2, 2); } });
    $$('#nodes a').forEach((a, i) => { a.style.left = MP[i][0] * q + 'px'; a.style.top = '50%'; a.textContent = isM() ? "'" + String(D.timeline[i].year).slice(2) : D.timeline[i].year; }); place(q);
  }
  const place = q => { if (!hs.width || !MP[lvl]) return; hs.style.transform = `translate(${Math.round(MP[lvl][0] * q - hs.offsetWidth / 2)}px,${Math.round(MP[lvl][1] * q - hs.offsetHeight + 4)}px)`; };
  const walk = i => { if (i === lvl && MP.length) return; lvl = i; drawMap(); };

  /* ── 启动 ── */
  function sprites() {
    const put = (c, v, s) => { const o = VOX.sprite(v, s); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); return c; };
    ROOM.items(vol).forEach((v, i) => { const big = $$('.item figure canvas')[i], sm = $$('.slot canvas')[i]; const t = VOX.sprite(v, 2), k = Math.min(168 / t.width, 184 / t.height) * 2, S2 = Math.max(4, Math.min(12, Math.floor(k / 2) * 2)); put(big, v, S2); big.style.width = Math.min(1, 176 / big.width) * big.width + 'px'; put(sm, v, 4); const q = Math.min(112 / sm.width, (isM() ? 42 : 78) / sm.height); sm.style.width = sm.width * q + 'px'; });
    $$('.dlg canvas').forEach((c, i) => { const o = VOX.sprite(ROOM.portrait(cast[NPC[i][0]]), 6); c.width = c.height = 104; const g = c.getContext('2d'); const k = 1; g.drawImage(o, (104 - o.width) / 2, 6, o.width * k, o.height * k); });
    put(hs, ROOM.portrait(cast.walker), 2); hs.style.width = hs.width + 'px';
  }
  const LBL = [['#timeline', '大事记', [2, 53, 65]], ['#notices', '通知', [15, 40, 20], 'red'], ['#projects', '项目', [80, 46, 44]], ['#news', '新闻', [104, 49, 1]]];
  LBL.forEach(l => { const a = h('a', l[3] || '', l[1]); a.href = l[0]; a.tabIndex = -1; $('#labels').append(a); l.e = a; });

  function boot() {
    vol = ROOM.buildRoom(); select(0); sprites(); let ok = true;
    try {
      if (/[?&]flat\b/.test(location.search)) throw 0;
      const canvas = $('#gl');
      S = SCENE.start({ canvas, vol, cast, reduced, mobile: matchMedia('(pointer:coarse)').matches || isM(), fx, mode: () => mode, height: () => viewH(), onNight: setNight, onLost: flat,
        onFrame: pj => { if (mode === 'home' || mode === 'end') for (const l of LBL) { const [x, y] = pj(...l[2]); l.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`; } if (tipFor) { const [x, y] = pj(...tipFor.at); $('#tip').style.transform = `translate(${Math.round(Math.min(innerWidth - 60, Math.max(60, x)))}px,${Math.round(y)}px) translate(-50%,-130%)`; } } });
    } catch (e) { if (e) console.warn('3D 房间未能启动，改用静态房间：' + (e.message || e)); ok = false; }
    if (!ok) flat(); else pointer(); apply(true); drawMap(); window.__lab = S;
    if (location.hash.length > 1) { const k = D.projects.findIndex(p => p.url === location.hash); requestAnimationFrame(() => k >= 0 ? goItem(k) : document.getElementById(location.hash.slice(1)) && goto(location.hash.slice(1))); }
  }
  function flat() { if (root.classList.contains('flat')) return; S = null; root.classList.add('flat'); const c = VOX.sprite(vol, 4); c.className = 'poster'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '等距体素活动室全景'); $('#home').append(c);  }

  /* 指针：悬停名牌、点击、拖拽转动房间 */
  let tipFor = null; const LINES = { admin: '先保存检查点！', host: '零基础也可以。', queue: '前面还有几个？', reader: '自带电脑啊。', coder: '再跑一次就好。', live: '直播中，小声点。', mimic: '它学得比我快。', gamer: '最后一把。', walker: '我就路过。' };
  function pointer() {
    const c = $('#gl'); let down = null, moved = 0, hov = null, tt = 0; const say = (t, at, ms) => { tipFor = { at }; $('#tip').textContent = t; $('#tip').classList.add('on'); clearTimeout(tt); if (ms) tt = setTimeout(() => { tipFor = null; $('#tip').classList.remove('on'); hov = null; }, ms); };
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') S && S.mouse(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
    c.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; moved = 0; });
    addEventListener('pointerup', () => { if (down && S) S.drag(0, false); down = null; c.style.cursor = ''; });
    addEventListener('pointercancel', () => { if (down && S) S.drag(0, false); down = null; });
    addEventListener('pointermove', e => { if (!down || !S) return; const dx = e.clientX - down[0]; moved += Math.abs(dx) + Math.abs(e.clientY - down[1]); down = [e.clientX, e.clientY]; S.drag(-dx * .16, true); c.style.cursor = 'grabbing'; });
    c.addEventListener('pointermove', e => { if (down || e.pointerType !== 'mouse' || !S) return; const p = S.pick(e.clientX, e.clientY); if ((p && p.k) === hov) return; hov = p && p.k; if (!p) { $('#tip').classList.remove('on'); tipFor = null; S.highlight(null); c.style.cursor = 'grab'; return; } c.style.cursor = 'pointer'; const H = ROOM.HOT[p.k], b = p.b, at = [(b[0] + b[3]) / 2, b[4] + 2, (b[2] + b[5]) / 2]; S.highlight(H && p.k !== 'robot' ? b : null); say(H ? H.t : p.k === 'cat' ? '社猫' : '路过的社员', at); });
    c.addEventListener('pointerleave', () => { hov = null; tipFor = null; $('#tip').classList.remove('on'); S && S.highlight(null); });
    c.addEventListener('click', e => { if (moved > 8 || !S) return; const p = S.pick(e.clientX, e.clientY); if (!p) return; const b = p.b, at = [(b[0] + b[3]) / 2, b[4] + 4, (b[2] + b[5]) / 2]; if (p.k === 'cat') { fx.cat = .8; return say(night ? '呼噜……' : '喵。', at, 1500); } if (p.k.startsWith('p:')) { const id = p.k.slice(2); S.hop(id); return say(night && id === 'gamer' ? '……zZ' : LINES[id], at, 1800); } const H = ROOM.HOT[p.k]; if (H.act) return flip(); if (H.say) { flash(H); return say(H.say, at, 1800); } if (H.item !== undefined) { goItem(H.item); fx[ITEMFX[H.item]] = 2.2; return; } goto(H.go); });
  }

  let raf = 0; const onS = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(); }); }; addEventListener('scroll', onS, { passive: true }); let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw || !isM()) { lw = innerWidth; drawMap(); } apply(true); });
  const fontReady = Promise.race([Promise.all([document.fonts.load('12px "Fusion Pixel 12px Proportional SC"', '开源社旧实验楼招新304')]).catch(() => 0), new Promise(r => setTimeout(r, 900))]);
  fontReady.then(boot);
})();
