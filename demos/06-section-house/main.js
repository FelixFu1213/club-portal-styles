/* 内容装配 + 电梯编排 */
(function () {
  'use strict';
  const D = window.CLUB, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const CNF = ['一层', '二层', '三层', '四层', '五层', '六层', '七层', '八层'];

  /* ================= 内容 ================= */
  $('.mark b').textContent = D.name; $('.mark span').textContent = D.en;
  $('.stack .solid').textContent = D.name; $('.stack .cut').textContent = D.name;
  $('.kind').textContent = D.kind; $('.slogan').innerHTML = D.slogan.replace('，', '，<br>'); $('.intro').textContent = D.intro;
  D.stats.forEach(s => $('.stats').append(el('div', '', `<dt>${s.label}</dt><dd>${s.value}</dd>`)));
  const YR = D.timeline.map((t, i) => {
    const a = el('article', 'yr', `<div class="fl"><b>${i + 1}F</b>${CNF[i]}</div><div class="big" aria-label="${t.year}">${String(t.year).split('').map(c => `<i aria-hidden="true">${c}</i>`).join('')}</div><div class="tx"><time>${t.date}</time><h3>${t.title}</h3><p>${t.text}</p></div>`);
    $('#timeline .stage').append(a);
    const li = el('li', '', `<a href="#timeline" aria-label="${i + 1} 层，${t.year} 年：${t.title}">${i + 1}F<small>${t.year}</small></a>`);
    li.firstChild.addEventListener('click', e => { e.preventDefault(); goFloor(i); }); $('.ruler ol').append(li); return a;
  });
  // 通知：大字 + 对应的楼层
  const NK = [['48h', '停机', 4], ['2/28', '截止报名', 6], ['500', '卡时上限', 4], ['304', '新教室', 0]];
  const ARROW = '<svg class="ar" viewBox="0 0 44 44" aria-hidden="true"><path d="M4 22h34M24 7l15 15-15 15" fill="none" stroke="currentColor" stroke-width="6"/></svg>';
  D.notices.forEach((n, i) => {
    const k = NK[i] || ['', '', 0]; const p = i === 3 ? n.text.replace('改到旧实验楼 304', '<s>原教室</s>改到<b>旧实验楼 304</b>') : n.text;
    const li = el('li', n.level, `<a href="#notices" data-f="${k[2]}"><div class="g">${k[0]}<small>${k[1]}</small></div><div><time>${n.date}</time><h3>${n.level === 'urgent' ? '<span class="flag">紧急</span>' : ''}${n.title}</h3><p>${p}</p></div>${ARROW}</a>`);
    $('.totem ul').append(li); const a = li.firstChild; const on = () => pickNotice(i);
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on); a.addEventListener('click', e => { e.preventDefault(); on(); });
  });
  // 项目：门牌。front=整栋楼时门的位置，room=开门后的位置
  const PM = { 握手: { f: 3, r: 'A', s: 'L r2', front: [-3, 1.2, 5.6], room: [-.9, .8, .6] }, 小源: { f: 6, r: 'A', s: 'R r1', front: [9.3, 1.4, 2], room: [-6.6, 1.2, 2.6] }, 透明脑: { f: 7, r: 'B', s: 'R r0', front: [9.3, 1.4, -2], room: [6.4, 1.2, -2.8] }, 排队侠: { f: 4, r: 'B', s: 'R r2', front: [9.3, 1.4, 1], room: [-3.6, .8, 1.6] }, 课表炼金术: { f: 5, r: 'C', s: 'L r1', front: [-6, 1.2, 5.6], room: [5.9, 1.4, -4.6] }, 回声: { f: 7, r: 'C', s: 'L r0', front: [-7, 1.2, 5.6], room: [-6.6, 1.1, -3.0] } };
  const DOORS = D.projects.map((p, i) => {
    const m = PM[p.name] || { f: clamp(p.year - 2019, 0, 7), r: 'D', s: i % 2 ? 'R r1' : 'L r1', front: [0, 1.2, 5.6], room: [0, 1, 0] };
    const a = el('a', m.s, `<div class="no"><span>${m.f + 1}F<small>${m.r} 室</small></span></div><div class="in"><div class="ty">${p.type}</div><h3>${p.name}<em>${p.en}</em></h3><p>${p.desc}</p></div>`);
    a.href = p.url; a.addEventListener('click', e => { e.preventDefault(); openDoor(i === door ? -1 : i); }); return { a, m, p, o: ['L r0', 'R r0', 'L r1', 'R r1', 'L r2', 'R r2'].indexOf(m.s) };
  });
  DOORS.slice().sort((a, b) => a.o - b.o).forEach(d => $('.doors').append(d.a));
  $('.back').addEventListener('click', () => openDoor(-1));
  const CAPS = D.news.map(n => { const [y, m, d] = n.date.split('.'); const a = el('article', '', `<div class="bed"><div><time datetime="${y}-${m}-${d}">${m}.${d}<small>${y}</small></time><span class="tag">${n.tag}</span></div><div><h3>${n.title}</h3><p>${n.text}</p></div></div>`); $('.caps').append(a); return a; });
  $('.block').innerHTML = `<p class="say">每周三 19:00，<br>304 的门开着。</p><div class="hd"><b>${D.name}</b><span>${D.kind}<br>${D.slogan}</span></div><dl><dt>地点</dt><dd>${D.contact.place}</dd></dl><dl><dt>时间</dt><dd>${D.contact.time}</dd></dl><dl><dt>邮箱</dt><dd><a href="mailto:${D.contact.mail}">${D.contact.mail}</a></dd></dl><dl><dt>图名</dt><dd>社团剖面图，${D.founded}—2026</dd></dl><div class="wide rt"><a href="../../index.html">← 返回风格图册</a></div>`;
  let door = -1, notice = 0;

  /* ================= 滚动编排（与是否有 3D 无关） ================= */
  let W = innerWidth, H = innerHeight, MB = W <= 820, S = {}, step = 1;
  const sec = { hero: $('#top'), tl: $('#timeline'), nt: $('#notices'), pj: $('#projects'), nw: $('#news'), ft: $('#foot') };
  function measure() {
    W = document.documentElement.clientWidth; H = innerHeight; MB = W <= 820; step = H * (MB ? .85 : .95);
    if (!document.body.classList.contains('flat')) sec.tl.style.height = 7.35 * step + H + 'px';
    for (const k in sec) S[k] = sec[k].getBoundingClientRect().top + scrollY; S.nwH = sec.nw.offsetHeight;
  }
  const smooth = y => scrollTo({ top: y, behavior: RM ? 'instant' : 'smooth' });
  function goFloor(i) { if (document.body.classList.contains('flat')) return YR[i].scrollIntoView(); const y = S.tl + i * step + 2; Math.abs(y - scrollY) > H * 2.6 ? scrollTo({ top: y, behavior: 'instant' }) : smooth(y); }
  $$('a[data-nav],.mark,.lift').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const id = a.getAttribute('href').slice(1); const t = document.getElementById(id); const y = id === 'top' ? 0 : t.getBoundingClientRect().top + scrollY + (id === 'notices' && MB ? H * .1 : 2); history.replaceState(null, '', '#' + id); scrollTo({ top: y, behavior: 'instant' }); }));
  let state = '', newsU = 0, heroIdx = 5;
  function read() {
    const y = scrollY, m = y + H * .5; let s = 'hero';
    if (m > S.ft + H * .12) s = 'ft'; else if (m > S.nw) s = 'nw'; else if (m > S.pj) s = 'pj'; else if (m > S.nt) s = 'nt'; else if (m > S.tl) s = 'f' + clamp(Math.round((y - S.tl) / step), 0, 7);
    const p = clamp((y - S.nw) / Math.max(1, S.nwH - H), 0, 1) * 3, i = Math.min(2, Math.floor(p)), f = p - i, e = clamp((f - .22) / .56, 0, 1); newsU = i + e * e * (3 - 2 * e);
    if (s !== state) { const o = state; state = s; onState(o); }
  }
  function onState(old) {
    const fi = state[0] === 'f' && state !== 'ft' ? +state[1] : -1;
    YR.forEach((a, i) => { a.classList.toggle('on', i === fi || (fi < 0 && ((state === 'hero' && i === 0) || (state === 'nt' && i === 7)))); a.classList.toggle('past', fi > i); });
    $$('.ruler a').forEach((a, i) => a.classList.toggle('on', i === fi));
    const nav = fi >= 0 ? 'timeline' : { nt: 'notices', pj: 'projects', nw: 'news' }[state]; $$('.bar nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === nav));
    if (state !== 'pj' && door >= 0) openDoor(-1, true);
    $$('.totem a').forEach((a, i) => a.classList.toggle('on', state === 'nt' && i === notice));
    if (G3) G3.sync(old);
  }
  function pickNotice(i) { if (notice === i && state !== 'nt') return; notice = i; $$('.totem a').forEach((a, j) => a.classList.toggle('on', j === i)); if (G3) G3.sync(); }
  function openDoor(i, quiet) { door = i; DOORS.forEach((d, j) => { d.a.classList.toggle('on', j === i); d.a.setAttribute('aria-expanded', j === i); }); $('.back').hidden = i < 0; $('.doors').classList.toggle('open', i >= 0); if (!quiet && G3) { G3.sync(); if (MB && i >= 0) smooth(S.pj + 10); } }
  addEventListener('keydown', e => { if (e.key === 'Escape' && door >= 0) openDoor(-1); });

  /* ================= 三维 ================= */
  let G3 = null; const T0 = performance.now();
  function flat() { document.body.classList.add('flat'); measure(); }
  try { if (window.KIT && window.FLOORS) G3 = make3D(); else flat(); } catch (e) { console.info('WebGL 不可用，改用平面图纸：', e.message); G3 = null; flat(); }

  function make3D() {
    const t = document.createElement('canvas'); if (!t.getContext('webgl2')) throw new Error('no webgl2');
    const { T, Bag, Pipe, U, FH, C, paintAtlas, mats } = window.KIT, FL = window.FLOORS;
    const pipe = new Pipe($('#gl')), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 220); cam.layers.enable(0); cam.layers.enable(1);
    const LIFT = 18;
    /* --- 搭楼 --- */
    const fl = []; // 0..7 楼层, 8 屋顶
    for (let i = 0; i < 9; i++) {
      const g = new T.Group(), f = { g, y: i * FH, lift: 0, slide: 0, hi: 0 }; scene.add(g); const b = new Bag(); i < 8 ? FL.F[i](b) : FL.roof(b); b.build(g, f); fl.push(f);
      if (i < 8) { const s = new T.Group(); scene.add(s); f.s = s; const sb = new Bag(); FL.shells[i](sb); sb.build(s, f); }
    }
    { const b = new Bag(); FL.site(b); const g = new T.Group(); scene.add(g); b.build(g); }
    const TOP = 8 * FH + 3; { const b = new Bag(); FL.shaft(b, TOP); const g = new T.Group(); scene.add(g); b.build(g); }
    const cabG = new T.Group(); cabG.position.set(-10.5, 0, 4.2); scene.add(cabG); { const b = new Bag(); FL.cab(b); b.build(cabG); }
    const ground = new T.Mesh(new T.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), mats.ground); ground.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(16).fill(1), 4)); ground.position.y = -1.24; ground.layers.set(1); ground.renderOrder = 10; scene.add(ground);
    // 屋顶旗
    const flag = new T.Mesh(); { const b = new Bag(); for (let i = 0; i < 12; i++) b.box(.16, 1.1, .02, .08 + i * .16, 0, 0, C.OR, { l: 0 }); b.build(fl[8].g).forEach(m => { m.position.set(-8.66, 3.4, -5.1); }); }
    // 机械臂
    const arm = {}; { const p = FL.armParts(); for (const k in p) { arm[k] = new T.Group(); p[k].build(arm[k]); } arm.base.position.set(-1.2, .47, .3); arm.upper.position.y = .62; arm.fore.position.y = 1.3; arm.hand.position.y = 1.18; arm.base.add(arm.upper); arm.upper.add(arm.fore); arm.fore.add(arm.hand); fl[3].g.add(arm.base); }
    const AT = { d: 1.6, h: 0, yaw: .86 };
    // 风扇
    let fans; { const g = new T.Group(); const m = FL.fanRotor().build(g)[0]; fans = new T.InstancedMesh(m.geometry, mats.clay, 24); fans.frustumCulled = false; fans.layers.set(0); fans.onBeforeRender = m.onBeforeRender; fl[4].g.add(fans); }
    let fanA = 0, fanV = 9; const _m = new T.Matrix4(), _r = new T.Matrix4();
    function setFans() { for (let i = 0; i < 24; i++) { _m.makeTranslation(FL.rackX(i / 3 | 0) - .02, .58 + (i % 3) * .64, FL.RZ + .655); _r.makeRotationZ(-fanA + i * 1.3); fans.setMatrixAt(i, _m.multiply(_r)); } fans.instanceMatrix.needsUpdate = true; } setFans();
    // 走动的人
    const walkers = []; const addW = (f, pts, sp, o, off) => { const g = new T.Group(), b = new Bag(); FL.person(b, 0, 0, Object.assign({ r: 0, walk: true }, o)); b.build(g); fl[f].g.add(g); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); walkers.push({ f, g, pts, L, sp, t: off || 0 }); };
    addW(0, [[-2.6, 3.2], [3.6, 3.4], [5.2, -1.5], [2.8, -2.6]], .7, { c: C.OR2, arm: 'fwd' }); addW(1, [[.7, 2.4], [1.7, -2.6], [5.2, -2.3]], .8, { c: C.CU3 }); addW(2, [[-8, -1.25], [8, -1.25]], 1.1, { c: C.OR }, 3); addW(2, [[7.6, 1.2], [-7.6, 1.2]], .9, { c: C.W }, 7); addW(3, [[-5.4, 3.2], [3.6, 4.7], [8.6, 4.3]], .7, { c: C.CU3 }, 2); addW(4, [[-7.5, -1.6], [6.2, -1.6]], .8, { c: C.W, arm: 'fwd' }, 4);
    addW(5, [[-8.4, 4.0], [8.6, 4.0]], 2.6, { c: C.CU, arm: 'fwd' }); addW(5, [[8.6, 4.8], [-8.6, 4.8]], 2.2, { c: C.OR, arm: 'fwd' }, 6); addW(6, [[1.0, 4.3], [1.2, .2], [8.2, .4]], .8, { c: C.CU }); addW(7, [[-8.4, .72], [-3.1, .72], [-3.0, 3.1], [2.9, 3.1], [3, .8], [8.4, .72]], .9, { c: C.OR2 }); addW(7, [[8.3, 4.25], [-8.2, 4.25]], .8, { c: C.CU2 }, 5);
    let galG = null; const buildGallery = () => { if (galG) return; galG = new T.Group(); scene.add(galG); const b = new Bag(); FL.gallery(b); b.build(galG); };
    paintAtlas(); document.fonts && Promise.all([document.fonts.load('900 80px "Big Shoulders Display"', '0123456789'), document.fonts.load('900 80px "Noto Sans SC"', '握手报废最佳交互奖小源人卡→'), document.fonts.load('700 30px "Noto Sans SC"', 'ΣθAttention')]).then(paintAtlas, () => { });

    /* --- 镜头 --- */
    const deg = Math.PI / 180;
    const c = { x: 0, y: 12, z: 0, az: 34, el: 22, ppu: 20, cx: .66, cy: .5, fog: -100, fa: 0 }, v = {}; for (const k in c) v[k] = 0; let first = true;
    const fit = (uw, uh, fw, fh) => Math.log(Math.min(W * fw / uw, H * fh / uh));
    const FV = [[34, 36], [30, 33], [38, 40], [33, 34], [28, 33], [30, 36], [36, 35], [33, 35]]; // 每层的方位/俯角
    function view() {
      const w = { x: 0, y: 0, z: 0, az: 34, el: 22, cx: .66, cy: .5, fog: -100, fa: 0 }; let ppu;
      const fi = state[0] === 'f' && state !== 'ft' ? +state[1] : -1;
      if (state === 'hero') { Object.assign(w, { y: 14.4, x: .5, az: 33, el: 19, cx: MB ? .5 : .672, cy: MB ? .485 : .54 }); ppu = MB ? fit(24, 34, .98, .40) : fit(27.5, 35.5, .56, .985); }
      else if (fi >= 0) { const q = FV[fi], pr = clamp((scrollY - S.tl) / step - fi, -.5, .5); Object.assign(w, { x: .3, y: fi * FH + .6, z: -.2, az: q[0] + pr * 9, el: q[1] + pr * 3, cx: MB ? .5 : .686, cy: MB ? .355 : .54, fog: fi * FH - 1.2, fa: .8 }); if (fi === 3 || fi === 1 || fi === 5) w.x = .5; ppu = MB ? fit(17.2, 13, 1, .52) : fit(24.6, 15, .655, .92); }
      else if (state === 'nt') { const f = NK[notice][2]; Object.assign(w, { x: 3, y: MB ? 15.5 : f * FH * .55 + 5, az: 26, el: 24, cx: MB ? .46 : .765, cy: MB ? .30 : .56 }); ppu = MB ? fit(30, 27, .98, .46) : fit(31, 28, .48, .95); }
      else if (state === 'pj') {
        if (door < 0) { Object.assign(w, { x: 0, y: 14.6, az: 40, el: 20, cx: MB ? .5 : .525, cy: MB ? .36 : .545 }); ppu = MB ? fit(25, 34, .9, .46) : fit(27, 33.5, .42, .95); }
        else { const m = DOORS[door].m; Object.assign(w, { x: m.room[0] * .8, y: m.f * FH + 1, z: m.room[2] * .8, az: 32, el: 33, cx: MB ? .5 : .53, cy: MB ? .36 : .54, fog: m.f * FH - 1.2, fa: .8 }); ppu = MB ? fit(10.5, 9, 1, .5) : fit(13.5, 10.5, .56, .95); }
      }
      else if (state === 'nw') { const gx = lerp(FL.GX[0], FL.GX[3], newsU / 3); Object.assign(w, { x: gx, y: 2.3, z: FL.GZ, az: 13 + Math.sin(newsU * Math.PI) * 5, el: 12, cx: MB ? .5 : .53, cy: MB ? .45 : .43 }); ppu = MB ? fit(8.8, 6, .98, .5) : fit(15.5, 9.4, .86, .86); }
      else { Object.assign(w, { x: 0, y: 20, az: 38, el: 20, cx: MB ? .5 : .74, cy: MB ? .30 : .53 }); ppu = MB ? fit(28, 48, .8, .46) : fit(30, 47, .50, .92); }
      w.ppu = ppu; return w;
    }

    /* --- 抽层 --- */
    const tw = (o, to, d, ease, delay) => { if (RM) { gsap.killTweensOf(o, Object.keys(to).join(',')); Object.assign(o, to); } else gsap.to(o, Object.assign({ duration: d, ease, delay: delay || 0, overwrite: 'auto' }, to)); };
    const cabT = { y: 0 }; let openAt = -2;
    function sync(old) {
      const fi = state[0] === 'f' && state !== 'ft' ? +state[1] : -1; let open = fi >= 0 ? fi : -1, slide = -1, hi = -1, boom = 0, cabF = 0;
      if (state === 'hero') { slide = heroIdx; cabF = heroIdx; } if (fi >= 0) cabF = fi;
      if (state === 'nt') { slide = hi = NK[notice][2]; cabF = slide; }
      if (state === 'pj') { if (door >= 0) { open = DOORS[door].m.f; cabF = open; } else cabF = 3; }
      if (state === 'ft') { boom = 1; cabF = 7; }
      fl.forEach((f, j) => {
        let lift = 0; if (open >= 0 && j > open) lift = LIFT + (j - open - 1) * 1.6; if (boom) lift = j * 1.75;
        const up = lift > f.lift; const d = up ? (8 - j) * .028 : (open >= 0 ? 0 : j * .045);
        if (f.tl !== lift) { f.tl = lift; tw(f, { lift }, up ? .8 : .62, up ? 'power2.inOut' : 'power3.inOut', d); if (!RM && !up && j === open) gsap.delayedCall(.56, () => { if (f.tl === 0) v.y -= 5; }); }
        const sl = j === slide ? 9.2 : 0; if (f.ts !== sl) { f.ts = sl; tw(f, { slide: sl }, sl ? .85 : .6, sl ? 'power4.out' : 'power3.inOut', 0); }
        tw(f, { hi: j === hi && NK[notice][0] === '48h' ? 1 : 0 }, .4, 'none');
      });
      tw(cabT, { y: cabF * FH + (state === 'ft' ? 0 : 0) }, 1.0, 'power3.inOut'); openAt = open;
      $$('.ruler a').forEach((a, i) => a.classList.toggle('on', i === cabF && state !== 'nw' && state !== 'ft')); cabUI = cabF; if (state === 'pj' || state === 'nw' || state === 'ft') buildGallery();
      setTags();
    }
    let cabUI = 0;

    /* --- 引注 --- */
    const NOTE = {
      f0: [[[-.15, 1.9, .4], '第一台服务器，来自报废清单', -30, -92], [[.35, 1.0, 2.25], '<b>7</b>个人', -150, 128], [[-6.6, 1.4, -3.3], '没救回来的那些', -40, -70]],
      f1: [[[3.4, 2.7, -5.3], '<b>400</b>名观众', 30, -52], [[7.4, .9, 3.5], '连续<b>30</b>周的论文', -30, 96], [[-3.3, 1.9, -1.0], '第一次直播', -150, 190]],
      f2: [[[4.3, 2.6, -5.1], '空调，第二次坏', 20, -54], [[-4.2, 2.6, -5.1], '空调，第一次坏', -110, -50], [[6.7, .9, 2.4], '<b>18</b>支队伍', 30, 120]],
      f3: [[[-1.0, 2.7, .6], '《握手》会学你的动作', -250, -50], [[7.1, 1.8, -3.0], '最佳交互奖', 40, -96]],
      f4: [[[1.85, 2.5, -3.4], '<b>8</b>张显卡，一架一张', 20, -76], [[-1.0, 1.7, 2.8], '凭学号排队', -40, 160], [[-6.6, 2.7, .8], '排队侠', -90, -74]],
      f5: [[[2.7, 1.0, -.05], '<b>31</b>支队伍，<b>4</b>所高校', 120, 178], [[5.6, 2.7, -5.3], '没有早八的课表', 26, -56], [[-4.1, 2.5, 4.4], '凌晨三点的走廊', -70, 118]],
      f6: [[[-3.9, 2.6, -4.6], '<b>100</b>人合影', -20, -78], [[5.4, 2.7, -3.3], '具身智能组', 40, -84], [[6.2, 1.6, 3.0], 'AI 安全组', 60, 112], [[-7.1, 2.4, 2.6], '小源', -60, -70]],
      f7: [[[0, 2.7, .3], '旧服务器，还在运行', 0, -150], [[6.6, 2.4, -3.0], '透明脑', 56, -76], [[-6.4, 2.3, -3.2], '回声', -50, -80], [[4.6, .9, 3.6], '<b>46</b>个开源项目', 30, 116]]
    };
    const MBN = { f0: [0], f1: [0], f2: [0, 2], f3: [0], f4: [0, 1], f5: [2], f6: [0, 2], f7: [0, 1] };
    let tags = [], tagK = '', tagT = 0; const svg = $('#wire'), NS = 'http://www.w3.org/2000/svg'; const mkS = t => { const e = document.createElementNS(NS, t); svg.append(e); return e; };
    function setTags() {
      const k = NOTE[state] ? state + MB : ''; if (k === tagK) return; tagK = k; tags.forEach(t => { t.e.remove(); t.p.remove(); t.c.remove(); }); tags = []; tagT = performance.now() + (RM ? 0 : 620);
      if (!k) return; NOTE[state].forEach((n, i) => { if (MB && !MBN[state].includes(i)) return; const e = el('span', '', n[1]); $('#tags').append(e); tags.push({ f: +state[1], a: n[0], dx: n[2], dy: n[3], e, p: mkS('path'), c: mkS('circle'), w: e.offsetWidth, h: e.offsetHeight }); });
    }
    const wires = DOORS.map(d => ({ d, p: mkS('path'), c: mkS('circle') }));
    const _p = new T.Vector3(); const proj = (x, y, z) => { _p.set(x, y, z).project(cam); return [(_p.x * .5 + .5) * W, (-_p.y * .5 + .5) * H]; };

    /* --- 指针 --- */
    const ptr = { x: 0, y: 0, sx: 0, sy: 0, t: -1e9, cy: 0 }; const fine = matchMedia('(pointer:fine)').matches;
    addEventListener('pointermove', e => { if (e.pointerType === 'touch' && state !== 'f3') return; ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; ptr.cy = e.clientY; ptr.t = performance.now(); }, { passive: true });
    const floorAt = y => { let b = 0, bd = 1e9; for (let i = 0; i < 8; i++) { const q = proj(-1, i * FH + 1.4, 5.5)[1]; if (Math.abs(q - y) < bd) { bd = Math.abs(q - y); b = i; } } return b; };
    addEventListener('click', e => { if (state !== 'hero' || e.target.closest('a,button') || e.clientX < W * (MB ? 0 : .42) || e.clientY < 60) return; goFloor(floorAt(e.clientY)); });
    let idle = 0, lineY = H * .4; const aa = $('.aa'), stack = $('.stack'), solid = $('.solid'), cut = $('.cut'), aaB = $('.aa b'), leadEl = $('.lead');
    function hero(dt, now) {
      const active = fine && now - ptr.t < 5000 && ptr.cy > 60; let target;
      if (active) { const i = floorAt(ptr.cy); if (i !== heroIdx) { heroIdx = i; sync(); } target = ptr.cy; } else { idle += dt; if (idle > 2.6 && !RM) { idle = 0; heroIdx = [5, 3, 6, 4, 2, 7][([5, 3, 6, 4, 2, 7].indexOf(heroIdx) + 1) % 6]; sync(); } target = proj(-1, heroIdx * FH + 1.5, 5.5)[1]; }
      lineY = RM ? target : lerp(lineY, target, 1 - Math.exp(-dt * (active ? 16 : 7))); aa.style.transform = `translateY(${lineY + scrollY}px)`; const lr = leadEl.getBoundingClientRect(), gap = !MB && lineY > lr.top - 6; aa.style.setProperty('--g0', gap ? lr.left - 14 - 120 + 'px' : '0px'); aa.style.setProperty('--g1', gap ? lr.right + 10 - 120 + 'px' : '0px'); aaB.textContent = `${heroIdx + 1}F / ${2019 + heroIdx}`;
      const r = stack.getBoundingClientRect(), k = MB ? r.height * .6 : clamp(lineY - r.top, -20, r.height + 20); solid.style.clipPath = `inset(-20px -20px ${r.height - k}px -20px)`; cut.style.clipPath = `inset(${k}px -20px -20px -20px)`;
    }

    /* --- 循环 --- */
    let dpr = Math.min(devicePixelRatio || 1, 1.75), slow = 0, frames = 0; const dpr0 = dpr;
    function resize() { measure(); pipe.size(W, H, dpr); tagK = '~'; setTags(); }
    const look = new T.Vector3(), focus = new T.Vector3(), cabEl = $('.ruler .cab'); let cabPos = null;
    function frame(dt, now) {
      read(); const w = view(); ptr.sx = lerp(ptr.sx, ptr.x, 1 - Math.exp(-dt * 5)); ptr.sy = lerp(ptr.sy, ptr.y, 1 - Math.exp(-dt * 5)); if (!RM && fine) { w.az += ptr.sx * -5; w.el += ptr.sy * 2.6; }
      const om = 8.2; for (const k in c) { if (first || RM) { c[k] = w[k]; v[k] = 0; continue; } const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { v[k] += (om * om * (w[k] - c[k]) - 2 * om * v[k]) * h; c[k] += v[k] * h; } }
      first = false; const ppu = Math.exp(c.ppu), vw = W / ppu, vh = H / ppu; cam.left = -c.cx * vw; cam.right = (1 - c.cx) * vw; cam.top = c.cy * vh; cam.bottom = -(1 - c.cy) * vh;
      look.set(c.x, c.y, c.z); const ce = Math.cos(c.el * deg); cam.position.set(look.x + Math.sin(c.az * deg) * ce * 100, look.y + Math.sin(c.el * deg) * 100, look.z + Math.cos(c.az * deg) * ce * 100); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      U.uTime.value = now / 1000; U.uSway.value = RM ? 0 : 1; U.uFogY.value = c.fog; U.uFogA.value = clamp(c.fa, 0, 1); U.uPitch.value = clamp(ppu * .118, 1.6, 5.2); if (galG) galG.visible = c.x > 5 || state === 'nw'; U.uLineK.value = clamp((ppu - 6) / 34, .32, 1);
      // 楼层
      for (let j = 0; j < 9; j++) { const f = fl[j]; f.g.position.set(f.slide, f.y + f.lift, 0); if (f.s) { const n = fl[j + 1]; f.s.position.set(f.slide, f.y + n.lift, 0); } const top = c.y + (vh * c.cy + 14); f.g.visible = f.y + f.lift < top + 26; if (f.s) f.s.visible = f.s.position.y < top + 12; }
      cabG.position.y = cabT.y + (state === 'ft' ? 0 : 0);
      // 机械臂
      if (fl[3].g.visible) {
        const live = now - ptr.t < 2200 && (state === 'f3' || (state === 'pj' && door >= 0)); const sh = Math.sin(now * .0042) * .09; const d = live ? 1.75 + ptr.sx * .25 : 1.82, h = live ? .75 - ptr.sy * 1.35 : .28 + (RM ? 0 : sh), yaw = live ? .86 + (ptr.sx - .35) * 1.9 : .86;
        const k = 1 - Math.exp(-dt * 6); AT.d = lerp(AT.d, d, k); AT.h = lerp(AT.h, h, k); AT.yaw = lerp(AT.yaw, yaw, k);
        const L1 = 1.3, L2 = 1.18, hx = AT.d - .42, hy = AT.h, D = clamp(Math.hypot(hx, hy), .4, L1 + L2 - .02), a0 = Math.atan2(hx, hy), a1 = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), a2 = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
        arm.base.rotation.y = AT.yaw; arm.upper.rotation.x = a0 - a1; arm.fore.rotation.x = a2; arm.hand.rotation.x = Math.PI / 2 - (a0 - a1 + a2) + (live ? -ptr.sy * .3 : 0);
      }
      fanV = lerp(fanV, state === 'nt' && notice === 0 ? 0 : 11, 1 - Math.exp(-dt * 1.6)); if (!RM) fanA += fanV * dt; if (fl[4].g.visible) setFans();
      for (const o of walkers) { if (!fl[o.f].g.visible) continue; if (!RM) o.t += dt * o.sp; const T2 = o.L[o.L.length - 1] * 2, u = o.t % T2, back = u > T2 / 2, s = back ? T2 - u : u; let i = 1; while (i < o.L.length - 1 && s > o.L[i]) i++; const k = (s - o.L[i - 1]) / (o.L[i] - o.L[i - 1]), a = o.pts[i - 1], b = o.pts[i]; o.g.position.set(lerp(a[0], b[0], k), Math.abs(Math.sin(o.t * 5)) * .05, lerp(a[1], b[1], k)); const ry = Math.atan2(b[0] - a[0], b[1] - a[1]) + (back ? Math.PI : 0); let dr = (ry - o.g.rotation.y) % (Math.PI * 2); if (dr > Math.PI) dr -= Math.PI * 2; if (dr < -Math.PI) dr += Math.PI * 2; o.g.rotation.y += dr * Math.min(1, dt * 8); }
      // 光影范围跟随取景
      const sz = clamp(Math.max(vw * .92, vh * 1.02), 16, 62); focus.set(c.x + (.5 - c.cx) * vw * Math.cos(c.az * deg) * .9, c.y, c.z - (.5 - c.cx) * vw * Math.sin(c.az * deg) * .9);
      let mv = Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) + Math.abs(v.ppu) * 8 + Math.abs(v.az) * .1 + Math.abs(cabT.y - cabT.o || 0) * 40; cabT.o = cabT.y; let mf = 0; for (const f of fl) { if (f.y + f.lift < c.y + 24) mf = Math.max(mf, Math.abs(f.lift - (f.ol || 0)) + Math.abs(f.slide - (f.os || 0))); f.ol = f.lift; f.os = f.slide; }
      mv += mf; const still = mv < .06; pipe.render(scene, cam, focus, sz, still && frames % 4 !== 0, Math.min(.7, mf * 4));
      // DOM 叠层
      if (scrollY < H) hero(dt, now);
      const showT = now > tagT; for (const t of tags) { const p = proj(t.a[0], fl[t.f].y + t.a[1], t.a[2]), sc = MB ? .5 : clamp(H / 900, .7, 1.2); const cxp = p[0] + t.dx * sc, x = clamp(cxp - t.w / 2, MB ? 8 : W * .36, W - t.w - (MB ? 8 : 16)), y = clamp(p[1] + t.dy * sc - t.h / 2, 66, H - t.h - 16); t.e.style.transform = `translate(${x | 0}px,${y | 0}px)`; t.e.classList.toggle('on', showT); const up = y + t.h / 2 < p[1], ax = clamp(p[0], x + 10, x + t.w - 10), ay = up ? y + t.h : y; t.p.setAttribute('d', `M${ax} ${ay}L${p[0]} ${p[1]}`); t.c.setAttribute('cx', p[0]); t.c.setAttribute('cy', p[1]); t.c.setAttribute('r', 3.2); const o = showT ? 1 : 0; t.p.style.opacity = o; t.c.style.opacity = o; }
      const pjOn = state === 'pj' && !MB && Math.abs(scrollY - S.pj) < H * 1.0; wires.forEach((q, i) => { const on = i === door, show = pjOn && (door < 0 || on); q.p.style.opacity = q.c.style.opacity = show ? 1 : 0; if (!show) return; q.p.setAttribute('class', on ? 'on' : ''); q.c.setAttribute('class', on ? 'on' : ''); const m = q.d.m, f = fl[m.f], a = on ? m.room : m.front, p = proj(a[0] + f.slide, f.y + f.lift + a[1], a[2]), r = q.d.a.getBoundingClientRect(), L = m.s[0] === 'L', x0 = L ? r.right : r.left, y0 = r.top + 36, kx = x0 + (L ? 1 : -1) * 34; q.p.setAttribute('d', `M${x0} ${y0}H${kx}L${p[0]} ${p[1]}`); q.c.setAttribute('cx', p[0]); q.c.setAttribute('cy', p[1]); q.c.setAttribute('r', on ? 6 : 4.5); });
      if (scrollY > S.nw - H && scrollY < S.nw + S.nwH) CAPS.forEach((a, i) => { const p = proj(FL.GX[i] - 3.95, FL.GY + .28 + (MB ? 1.25 : -.2), FL.GZ - .1); const x = MB ? 16 + (FL.GX[i] - c.x) * W / 8.8 : p[0] - 16; const y = MB ? H * .68 : Math.min(H - a.offsetHeight - 22, H * .755); a.style.transform = `translate(${x | 0}px,${y | 0}px)`; });
      const r = cabEl.parentNode.clientHeight; const cp = r - 18 - (r - 36) * (cabT.y / FH + .5) / 8 - 22; cabEl.style.transform = `translateY(${cp}px)`;
      // 自适应分辨率
      if (++frames > 40 && !RM) { slow = slow * .95 + (dt > .034 ? 1 : 0) * .05; if (slow > .7 && dpr > .85) { dpr = Math.max(.85, dpr * .85); slow = 0; frames = 0; pipe.size(W, H, dpr); } }
    }
    let last = 0, raf = 0; const loop = t => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; frame(dt, t); };
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } });
    $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); flat(); });
    let rz; addEventListener('resize', () => { if (innerWidth === W && MB && Math.abs(innerHeight - H) < 120) return; clearTimeout(rz); rz = setTimeout(resize, 80); });
    window.__t = Math.round(performance.now() - T0); const api = { sync, start() { resize(); if (!RM && scrollY < 40) fl.forEach((f, j) => { f.lift = 3 + j * 3.4; f.tl = 0; gsap.to(f, { lift: 0, duration: .85, ease: 'power4.inOut', delay: .1 + j * .075 }); }); raf = requestAnimationFrame(loop); setTimeout(buildGallery, 1500); }, _: { c, fl, pipe } };
    return api;
  }
  if (location.hash && document.getElementById(location.hash.slice(1))) setTimeout(() => { measure(); scrollTo({ top: S[{ top: 'hero', timeline: 'tl', notices: 'nt', projects: 'pj', news: 'nw' }[location.hash.slice(1)] || 'hero'] + 2, behavior: 'instant' }); }, 60);
  measure();
  if (G3) { G3.start(); read(); window.__G3 = G3; } else { addEventListener('scroll', read, { passive: true }); addEventListener('resize', measure); read(); }
})();
