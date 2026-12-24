(function () {
  const C = window.CLUB, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const PAL = { tomato: '#ea4326', cobalt: '#3563f6', gold: '#f5b526', bone: '#f1e4cb', plum: '#4b2153', band: '#613468' };
  // 六束经线的染色：三种原色 + 三种合捻
  const DYE = [[PAL.tomato, PAL.tomato], [PAL.cobalt, PAL.cobalt], [PAL.gold, PAL.gold], [PAL.cobalt, PAL.bone], [PAL.gold, PAL.tomato], [PAL.bone, PAL.tomato]];

  /* ---------- 真实关联：全部由 content.js 的文字推出 ---------- */
  const TERMS = ['旧服务器', '算力小屋', '算力', '8 张显卡', '具身智能', 'AI 安全', '旧实验楼 304', '开放日', '黑客松', '论文', '系统'];
  const P = C.projects, rows = [
    ...C.timeline.map(e => ({ sec: 'timeline', date: e.date, year: e.year, title: e.title, text: e.text })),
    ...C.notices.map(e => ({ sec: 'notices', date: e.date, title: e.title, text: e.text, level: e.level })),
    ...C.news.map(e => ({ sec: 'news', date: e.date, title: e.title, text: e.text, tag: e.tag }))];
  const shared = (a, b, skip) => { const o = []; for (const t of TERMS) if (t !== skip && a.includes(t) && b.includes(t) && !o.some(x => x.includes(t))) o.push(t); return o; };
  const REL = rows.map(r => P.map(p => {
    const rt = r.title + r.text, ev = []; let type = 0;
    if (rt.includes(p.name)) { type = 'satin'; ev.push('正文点名《' + p.name + '》'); }
    if (r.sec === 'timeline' && r.year === p.year) { type = type || 'twill'; ev.push('同在 ' + p.year + ' 年'); }
    const s = shared(rt, p.type + p.desc); if (s.length) { type = type || 'plain'; ev.push('都写到「' + s.join('」「') + '」'); }
    return type ? { type, ev: ev.join('，') } : null;
  }));
  const LINK = rows.map((r, i) => rows.map((q, k) => i === k || r.sec === q.sec && r.sec !== 'timeline' ? [] : shared(r.title + r.text, q.title + q.text, '系统')));
  const WNAME = { satin: '缎纹', twill: '斜纹', plain: '平纹' };

  /* ---------- 小块织样（图例、读数用） ---------- */
  const swc = {};
  function swatch(type, b, w = 64, h = 40) {
    const key = [type, b, w, h].join(); if (swc[key]) return swc[key];
    const c = document.createElement('canvas'), q = 2, s = 5; c.width = w * q; c.height = h * q; const x = c.getContext('2d'); x.scale(q, q); x.fillStyle = '#170a19'; x.fillRect(0, 0, w, h);
    const A = b >= 0 ? DYE[b] : [PAL.bone, PAL.bone];
    for (let j = 0; j * s < h; j++) for (let i = 0; i * s < w; i++) {
      const on = type === 'satin' ? (i * 3 + j) % 8 !== 4 : type === 'twill' ? (i + j) % 6 < 4 : type === 'plain' ? (Math.floor(i / 2) + Math.floor(j / 2)) % 2 === 0 : false;
      const X = i * s, Y = j * s, g = on ? x.createLinearGradient(X, 0, X + s, 0) : x.createLinearGradient(0, Y, 0, Y + s), col = on ? A[(i + (j >> 1)) % 2] : PAL.band;
      g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.35, 'rgba(255,255,255,.28)'); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)');
      x.fillStyle = col; x.fillRect(X, Y, s, s); x.fillStyle = g; x.fillRect(X, Y, s, s);
    }
    return swc[key] = c.toDataURL();
  }
  const sw = (t, b, cls = 'sw', w, h) => `<img class="${cls}" alt="" src="${swatch(t, b, w, h)}">`;

  /* ---------- DOM ---------- */
  const conHTML = ri => {
    const a = P.map((p, b) => REL[ri][b] ? `<button data-col="${b}" title="${REL[ri][b].ev}"><i style="background-image:url(${swatch(REL[ri][b].type, b, 22, 14)})"></i>${p.name}</button>` : '').join('');
    const l = rows.map((q, k) => LINK[ri][k].length && q.sec !== rows[ri].sec ? `<button data-row="${k}">${q.sec === 'timeline' ? q.year + ' ' : ''}${q.title}</button>` : '').join('');
    return a || l ? `<div class="con">${a}${l}</div>` : '';
  };
  const tcy = s => s.replace(/\d+/g, m => `<span class="n">${m}</span>`).replace(/ /g, '');
  const cord = d => `<path d="${d}" stroke="#12060f" stroke-opacity=".5" stroke-width="10" transform="translate(1 3)"/><path d="${d}" stroke="#f1e4cb" stroke-width="7"/><path d="${d}" stroke="#97805e" stroke-width="7" stroke-dasharray="1.6 4.6"/>`;
  const KNOT = cord('M2 6 Q50 26 98 6') + cord('M2 15 Q50 36 98 15') + cord('M46 27 Q38 52 50 74') + cord('M54 27 Q62 52 50 74') + cord('M42 23 Q50 34 58 24');
  $('.brand').textContent = C.name;
  const NO = 8, NN = 12, LV = { urgent: '紧急', important: '重要', normal: '通知' };
  $('#main').innerHTML = `
  <section id="top"><h1>${C.name}</h1><div class="grab" data-hit></div>
    <div class="slogan sewn"><b>${C.slogan.replace(/[，。]/g, m => `<i>${m}</i>`)}</b><p>${C.intro}</p></div>
    <p class="hint"><span class="mi">${C.intro}</span>横着拖，拉动一根纬线。<br>竖着拖，拉动一束经线。</p></section>
  <section id="timeline"><div class="tl">
    <div class="tl-l"><div class="tl-head"><h2 class="title">大事记</h2>
      <p>六束经线是项目，横着穿过去的纬线是发生过的事。经线一直藏在布里，只有两者真的有关，颜色才翻到正面。</p>
      <ul class="legend">
        <li>${sw('satin', 0)}<div><strong>缎纹，正文点名</strong><br><span>文字里直接写出了项目名</span></div></li>
        <li>${sw('twill', 2)}<div><strong>斜纹，同一年</strong><br><span>大事与项目起始年份相同</span></div></li>
        <li>${sw('plain', 1)}<div><strong>平纹，同一个词</strong><br><span>两段文字都写到，例如「具身智能」</span></div></li>
        <li>${sw('none', 1)}<div><strong>没有翻出颜色</strong><br><span>内容里没有记载，就留空</span></div></li>
      </ul></div>
      <ol style="display:contents">${C.timeline.map((e, i) => `<li class="ev" data-r="${i}"><div class="strip grab" data-hit></div><div class="txt"><div class="ev-h"><button class="yr" data-row="${i}" aria-label="拉动 ${e.year} 年这根纬线">${e.year}</button><h3>${e.title}</h3></div><div class="rule"></div><p>${e.text} <time>${e.date}</time></p>${conHTML(i)}</div></li>`).join('')}</ol>
    </div>
    <div class="tl-r"><div class="tabs">${P.map((p, b) => `<button class="tab" data-col="${b}" aria-pressed="false" aria-label="拉动经线：${p.name}"><span>${p.name === '课表炼金术' ? '课表<br>炼金术' : p.name}</span></button>`).join('')}</div><div class="tl-hit grab" data-hit></div></div>
  </div></section>
  <section id="notices"><div class="hit grab" data-hit></div><div class="plate"><h2 class="title">重要通知</h2></div>
    ${C.notices.map((n, i) => `<article class="nt sewn ${n.level} n${i}" data-r="${NO + i}"><div><span class="lv">${LV[n.level]}</span><time>${n.date}</time></div><h3>${n.title}</h3><p>${n.text}</p>${conHTML(NO + i)}</article>`).join('')}
  </section>
  <section id="projects"><div class="hit grab" data-hit></div><div class="plate"><h2 class="title">项目</h2><p>纬线在这里停手，六束经线各自拧成绳。拨一下试试，或者点吊牌看它连着谁。</p></div>
    ${P.map((p, b) => `<a class="tag${p.name.length > 3 ? ' long' : ''}" href="${p.url}" data-col="${b}" data-tag="${b}" style="--a:${DYE[b][0]};--b:${DYE[b][1]}"><svg viewBox="0 0 100 78" fill="none" aria-hidden="true">${KNOT}</svg><span class="paper"></span><span class="in"><h3>${p.name}</h3><span class="ty">${p.type}　<span class="n" style="text-combine-upright:none">${p.year}</span></span><p>${tcy(p.desc)}</p></span></a>`).join('')}
  </section>
  <section id="news"><div class="hit grab" data-hit></div><div class="plate"><h2 class="title">新闻</h2><p>提花机靠打孔纸板记住花样，那是最早的程序。这几张板上的孔，就是标题每个字的 Unicode 编码。</p></div>
    <ol>${C.news.map((n, i) => `<li class="card" data-r="${NN + i}">${i ? '<i class="lace l"></i><i class="lace r"></i>' : ''}<div class="face"><div></div></div><article><div><div class="meta"><b>${n.tag}</b><time>${n.date}</time></div><h3>${n.title}</h3><p>${n.text}</p>${conHTML(NN + i)}</div><div class="pad"></div></article></li>`).join('')}</ol>
  </section>
  <footer><div class="hit grab" data-hit style="position:absolute;inset:0"></div><div class="wash sewn"><h2>${C.name}</h2><dl><dt>地点</dt><dd>${C.contact.place}</dd><dt>时间</dt><dd>${C.contact.time}</dd><dt>邮箱</dt><dd><a href="mailto:${C.contact.mail}">${C.contact.mail}</a></dd></dl></div>
    <div class="foot" style="position:relative"><a href="../../index.html">← 返回风格图册</a><span>${C.kind}，始于 ${C.founded}</span></div></footer>`;
  $$('.tab').forEach((t, b) => { t.style.cssText += `--a:${DYE[b][0]};--b:${DYE[b][1]};--c:${b === 3 ? '#f1e4cb' : b === 4 ? PAL.gold : b === 5 ? '#f1e4cb' : DYE[b][0]}`; if (b === 1) t.classList.add('lt'); });

  /* ---------- 选择与读数 ---------- */
  let sel = null, homeY = 0, homeT = 0; const RO = $('#readout');
  const jump = ri => { const el = $(`[data-r="${ri}"]`); if (el) { const r = el.getBoundingClientRect(); const y = scrollY + r.top + r.height / 2 - innerHeight * .47; homeY = y; homeT = performance.now() + 2500; scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' }); } };
  function readout() {
    $$('.tab').forEach((t, b) => t.setAttribute('aria-pressed', !!sel && sel.axis === 'col' && sel.idx === b));
    $$('[data-r]').forEach(e => e.classList.toggle('sel', !!sel && sel.axis === 'row' && sel.idx === +e.dataset.r));
    $$('.tag').forEach((e, b) => e.classList.toggle('sel', !!sel && sel.axis === 'col' && sel.idx === b));
    if (!sel) { RO.hidden = true; return; }
    let h = '', li = '';
    const rowLi = (k, t, b, ev) => `<li><button data-go="${k}">${sw(t, b, 'sw', 44, 30)}<span><b>${rows[k].sec === 'timeline' ? rows[k].year + ' ' : ''}${rows[k].title}</b><small>${ev}</small></span></button></li>`;
    if (sel.axis === 'col') {
      const p = P[sel.idx]; h = `<header><h2>${p.name}</h2><button class="close">松手</button></header><p class="sub">${p.type}，${p.year}。${p.desc}</p>`;
      rows.forEach((r, k) => { if (REL[k][sel.idx]) li += rowLi(k, REL[k][sel.idx].type, sel.idx, REL[k][sel.idx].ev); });
    } else {
      const r = rows[sel.idx]; h = `<header><h2>${r.sec === 'timeline' ? r.year : r.date.slice(5)}</h2><button class="close">松手</button></header><p class="sub">${r.title}</p>`;
      P.forEach((p, b) => { const x = REL[sel.idx][b]; if (x) li += `<li><button data-colgo="${b}">${sw(x.type, b, 'sw', 44, 30)}<span><b>${p.name}</b><small>${x.ev}</small></span></button></li>`; });
      rows.forEach((q, k) => { if (LINK[sel.idx][k].length) li += rowLi(k, 'none', 0, '都写到「' + LINK[sel.idx][k].join('」「') + '」'); });
    }
    RO.innerHTML = h + (li ? `<ul>${li}</ul>` : '<p class="sub">这根纬线没有牵动任何项目，内容里没有相关记载。</p>'); RO.hidden = false; RO.scrollTop = 0;
  }
  function select(axis, idx, dir) { const same = sel && sel.axis === axis && sel.idx === idx; sel = { axis, idx, dir: dir || (axis === 'row' ? -1 : -1), amt: 1, t0: performance.now(), hold: false }; if (performance.now() > homeT) homeY = scrollY; if (!same) readout(); }
  function release() { sel = null; readout(); }
  RO.addEventListener('click', e => { const g = e.target.closest('[data-go]'), c = e.target.closest('[data-colgo]'); if (e.target.closest('.close')) release(); else if (g) jump(+g.dataset.go); else if (c) select('col', +c.dataset.colgo); });
  addEventListener('keydown', e => { if (e.key === 'Escape') release(); });
  let suppress = 0;
  $('#main').addEventListener('click', e => {
    const b = e.target.closest('[data-row],[data-col]'); if (!b) return; if (b.tagName === 'A') e.preventDefault(); if (performance.now() < suppress) return;
    const axis = b.dataset.row != null ? 'row' : 'col', idx = +(b.dataset.row ?? b.dataset.col);
    if (b.classList.contains('yr') || b.classList.contains('tab') || b.classList.contains('tag')) { if (sel && sel.axis === axis && sel.idx === idx) return release(); }
    else if (axis === 'row') jump(idx);
    select(axis, idx);
  });
  $$('.nav nav a').forEach(a => a.addEventListener('click', () => sel && release()));

  /* ---------- 纹板打孔 ---------- */
  function punch() {
    const mob = innerWidth <= 860;
    $$('.card').forEach((c, k) => {
      const f = $('.face div', c), w = c.offsetWidth, h = c.offsetHeight; if (!w) return; const chars = [...rows[NN + k].title].filter(x => x !== ' '), q = 2, cv = document.createElement('canvas'); cv.width = w * q; cv.height = h * q; const x = cv.getContext('2d'); x.scale(q, q);
      x.beginPath(); x.roundRect(0, 0, w, h, 5); x.fill(); x.globalCompositeOperation = 'destination-out';
      const dot = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
      const p = mob ? Math.min(12.5, (w - 70) / chars.length) : 13, r = p * .36, x0 = mob ? (w - p * (chars.length - 1)) / 2 : w - 64 - p * (chars.length - 1), y0 = mob ? 26 : (h - p * 15) / 2;
      chars.forEach((ch, i) => { const v = ch.codePointAt(0); for (let b = 0; b < 16; b++) if (v >> (15 - b) & 1) dot(x0 + i * p, y0 + b * p, r); });
      const ex = mob ? 19 : 27; for (const X of [ex, w - ex]) { dot(X, 18, 7); dot(X, h - 18, 7); if (!mob) dot(X, h / 2, 11); }
      f.style.webkitMask = f.style.mask = `url(${cv.toDataURL()}) 0 0/100% 100%`;
    });
  }
  document.documentElement.style.setProperty('--holes', '360px'); document.documentElement.style.setProperty('--holesh', '232px');

  /* ---------- 版面 → 布面 ---------- */
  let M = null, loom = null, map = null;
  const lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function metrics() {
    const W = document.documentElement.clientWidth, H = innerHeight, mob = W <= 860, E = mob ? 8 : 14, selv = 2, N = E * 6 + selv * 2;
    const full = W / N, D = document.documentElement;
    const tl = mob ? { ppu: full, cx: 0 } : (() => { const w = Math.min(W * .575, 900); return { ppu: w / N, cx: W / 2 - w / 2 - W * .022 }; })();
    D.style.setProperty('--textw', mob ? '100%' : (W / 2 + tl.cx - N * tl.ppu / 2) + 'px'); D.style.setProperty('--rowh', '262px');
    return { W, H, mob, E, selv, N, full, tl };
  }
  function docY(el, f = .5) { const r = el.getBoundingClientRect(); return r.top + scrollY + r.height * f; }
  function layout() {
    // 先清掉位移，保证测量准确
    $$('.nt,.tag,.card').forEach(e => e.style.transform = '');
    const m = metrics(), { W, H, mob, N, E } = m; const q = id => { const e = $(id); return [docY(e, 0), docY(e, 1)]; };
    const hp = mob ? m.full : Math.min(W * .9 / N, H * .58 / 28);
    const sec = [
      { r: q('#top'), ppu: hp, cx: mob ? 0 : W * .02, tilt: mob ? .16 : .44, yaw: mob ? -.05 : .20, roll: mob ? 0 : .075 },
      { r: q('#timeline'), ppu: m.tl.ppu, cx: m.tl.cx, tilt: mob ? .06 : .13, yaw: mob ? 0 : -.05, roll: 0 },
      { r: q('#notices'), ppu: mob ? m.full : W * .92 / N, cx: mob ? 0 : 0, tilt: mob ? .1 : .20, yaw: mob ? 0 : .07, roll: mob ? 0 : -.03 },
      { r: q('#projects'), ppu: m.full, cx: 0, tilt: .05, yaw: 0, roll: 0 },
      { r: q('#news'), ppu: mob ? m.full : W * .94 / N, cx: 0, tilt: mob ? .1 : .22, yaw: mob ? 0 : -.08, roll: mob ? 0 : .03 },
      { r: q('footer'), ppu: mob ? m.full * .96 : W * .72 / N, cx: mob ? 0 : -W * .1, tilt: mob ? .12 : .24, yaw: mob ? 0 : .12, roll: 0 }];
    const docH = document.documentElement.scrollHeight, blend = Math.min(300, H * .32);
    const at = y => { const o = { ...sec[0] }; for (let i = 1; i < sec.length; i++) { const b = sec[i].r[0], late = i === 2 && !mob, t = late ? ss(b + 60, b + 440, y) : ss(b - blend, b + blend, y); /* 大事记的文字离场后，布才移过来 */ if (t <= 0) break; for (const k of ['ppu', 'cx', 'tilt', 'yaw', 'roll']) o[k] = lerp(o[k], sec[i][k], t); } return o; };
    const st = 4, n = Math.ceil((docH + H) / st), tab = new Float32Array(n + 1); for (let i = 0; i < n; i++) tab[i + 1] = tab[i] + st / at(i * st).ppu;
    const wy = y => { const f = Math.max(0, Math.min(n - 1.001, y / st)), i = Math.floor(f); return lerp(tab[i], tab[i + 1], f - i); };
    const KIND = { timeline: [1, 1, 2, 2, 2], urgent: [1, 3, 3, 3], important: [1, 4, 4, 4], normal: [1, 2, 2, 2], news: [1, 2, 5, 2, 2] };
    const R = rows.map((r, i) => {
      const el = $(`[data-r="${i}"]`); let y, h;
      if (r.sec === 'timeline') { y = wy(mob ? docY($('.strip', el)) : docY($('.rule', el))); h = mob ? 14 : 14; }
      else { const p = at(docY(el)).ppu; y = wy(docY(el)); h = 2 * Math.round((el.offsetHeight / p + (mob ? 7 : 6)) / 2); }
      return { y, h, kind: KIND[r.level || r.sec], cells: REL[i].map(x => x && x.type) };
    });
    const pr = sec[3].r, ph = $('#projects .plate').offsetHeight, rope = [Math.round(wy(pr[0] + ph + (mob ? 14 : 24))), Math.round(wy(pr[1] - 30))];
    const fr = sec[5].r, end = Math.round(wy(fr[0] + (mob ? 90 : 130)));
    const mid = wy(H * (mob ? .5 : .43));
    const glyphs = mob ? (() => { const s = Math.min(30, Math.floor((H - 160) / hp / 3.25)), g = Math.max(2, Math.round(s * .1)), t = Math.round(wy(56 + 24)); return [...C.name].map((ch, i) => ({ ch, i: 2, j: t + i * (s + g), w: 39, h: s })); })()
      : [...C.name].map((ch, i) => ({ ch, i: m.selv + i * 28 + 1, j: Math.round(mid - 14), w: 26, h: 28 }));
    const minP = Math.min(...sec.map(s => s.ppu)), win = 10 * Math.ceil(H / minP * 1.9 / 10);
    M = { ...m, sec, at, wy, R, rope, end, docH, len: wy(docH + H * .5) };
    if (loom) loom.layout({ E, selv: m.selv, len: Math.max(M.len, end + 45), rows: R, rope, ropeEase: 15, end, glyphs, font: '400 200px "ZCOOL QingKe HuangYou"', mobile: mob, win, tails: mob ? 0 : 8, demo: mob ? [] : $$('.legend li').map((e, i) => ({ y: wy(docY(e)), h: 8, t: ['satin', 'twill', 'plain', 'none'][i] })) });
    // 吊牌、经线织标定位
    $$('.tag').forEach((t, b) => { const cx = W / 2 + ((2 + (b + .5) * E - .5) - (N - 1) / 2) * m.full, w = t.offsetWidth; const off = [430, 700, 500, 760, 590, 400];
      const top = mob ? [340, 390, 460 + 270, 390 + 390, 340 + 780, 390 + 780][[0, 2, 4, 1, 3, 5][b]] : off[b];
      const left = mob ? [8, 22, 58, W - 222, W - 188, W - 160][b] : Math.max(10, Math.min(W - w - 10, cx - w / 2)); t.style.left = left + 'px'; t.style.top = top + 'px'; t.dataset.x = cx; const hx = cx - left, rw = 2 * (.55 / Math.sin(Math.PI / E) * .98 + .55) * m.full + 4; const sv = $('svg', t); sv.style.width = rw + 'px'; sv.style.left = hx - rw / 2 + 'px'; const sh = mob ? 46 : rw * .78; sv.style.height = sh + 'px'; sv.setAttribute('preserveAspectRatio', 'none'); sv.style.top = 24 - sh + 'px'; t.style.transformOrigin = hx + 'px -40px'; const hole = `radial-gradient(circle at ${hx}px 22px,transparent 7px,#000 8px)`; $('.paper', t).style.webkitMask = $('.paper', t).style.mask = hole; });
    const box = mob ? 0 : $('.tl-r').getBoundingClientRect().left;
    $$('.tab').forEach((t, b) => { const cx = W / 2 + m.tl.cx + ((2 + (b + .5) * E - .5) - (N - 1) / 2) * m.tl.ppu, w = E * m.tl.ppu - (mob ? 3 : 10); t.style.left = cx - w / 2 - box + 'px'; t.style.width = w + 'px'; });
    punch();
    if (!loom && !mob) { // 没有 WebGL：用平面织样画出同一张关联表
      const hit = $('.tl-hit'), top0 = docY(hit, 0), tb = $$('.tab');
      hit.innerHTML = C.timeline.map((e, i) => {
        const y = docY($('.rule', $(`[data-r="${i}"]`))) - top0;
        return `<div class="fr" style="top:${y - 40}px;left:${tb[0].offsetLeft - 8}px;right:24px"></div>` + P.map((p, b) => REL[i][b] ? `<img alt="" src="${swatch(REL[i][b].type, b, tb[b].offsetWidth, 70)}" style="position:absolute;top:${y - 35}px;left:${tb[b].offsetLeft}px;width:${tb[b].offsetWidth}px;height:70px">` : '').join('');
      }).join('');
    }
    if (!loom) $$('.tag').forEach((t, b) => t.style.setProperty('--rope', `repeating-linear-gradient(160deg,${DYE[b][0]} 0 9px,#1b0c1d 9px 11px,${DYE[b][1]} 11px 20px,#1b0c1d 20px 22px)`));
    $$('.nt,.card').forEach(e => { const r = e.getBoundingClientRect(); e._x = r.left + r.width / 2; e._y = r.top + scrollY + r.height / 2; });
  }

  /* ---------- 运行 ---------- */
  function start() {
    const U = loom.U; let amt = 0, vam = 0, axis = null, front = 0, intro = 0, last = 0, cur = null, camState = null, tiltK = 0;
    const act = { c: new Float32Array(6), r: new Float32Array(16) }; let shS = 0, tabO = 1; const $tabs = $(".tabs");
    const ptr = { x: innerWidth * .5, y: innerHeight * .4, sx: .3, sy: .3, vx: 0, vy: 0, on: false };
    let drag = null;
    const cellAt = (px, py) => { const p = loom.unproject(px, py); if (!p) return null; const [x, y] = p, i = x + (M.N - 1) / 2; let b = Math.floor((i - M.selv) / M.E); const L = M; let ri = 0, best = 1e9; L.R.forEach((r, k) => { const d = Math.max(0, Math.abs(r.y - y) - r.h / 2); if (d < best) { best = d; ri = k; } }); return { x, y, b: Math.max(0, Math.min(5, b)), ri, near: best < 16, on: Math.abs(x) < M.N / 2 + 2 }; };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'touch' || drag) { const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.vx += dx; ptr.vy += dy; ptr.px = ptr.x; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; }
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y, len = Math.hypot(dx, dy);
        if (!drag.axis && !drag.lock && e.pointerType === 'touch' && len > 7 && Math.abs(dy) >= Math.abs(dx)) { drag = null; return; } // 手机上竖着划是滚动页面
        if (!drag.axis && len > 7) { drag.axis = drag.lock || (Math.abs(dx) > Math.abs(dy) ? 'row' : 'col'); document.body.classList.add('pulling');
          const c = drag.c; drag.free = drag.axis === 'row' && !drag.lock && c && !c.near; // 首屏等没有记录的布面：只拉布，不选记录
          if (!drag.free) { sel = { axis: drag.axis, idx: drag.idx ?? (drag.axis === 'row' ? c.ri : c.b), dir: -1, amt: 0, hold: true }; homeY = scrollY; readout(); } }
        if (drag.axis) { const d = drag.axis === 'row' ? dx : dy; drag.dx = dx; drag.dy = dy; if (sel && sel.hold) { sel.dir = Math.sign(d) || -1; sel.amt = 1.35 * (1 - Math.exp(-Math.abs(d) / 130)); } if (drag.lock) e.preventDefault(); }
      }
    }, { passive: false });
    addEventListener('pointerdown', e => {
      if (e.button) return; const h = e.target.closest('[data-hit]'), k = e.target.closest('.yr,.tab'); if (!h && !k) return;
      const c = cellAt(e.clientX, e.clientY); if (h && (!c || !c.on)) return;
      drag = { x: e.clientX, y: e.clientY, c, dx: 0, dy: 0 }; if (k) { drag.lock = k.dataset.row != null ? 'row' : 'col'; drag.idx = +(k.dataset.row ?? k.dataset.col); } ptr.x = e.clientX; ptr.y = e.clientY;
    });
    const up = e => { if (!drag) return; const d = drag; drag = null; document.body.classList.remove('pulling');
      if (d.axis) { suppress = performance.now() + 120; if (sel && sel.hold) { sel.hold = false; sel.amt = .72; } }
      else if (e.type === 'pointerup' && d.c && !d.lock) { // 点一下布面：选中最近的交叉
        if (sel) release(); else if (scrollY > innerHeight * .5 && d.c.near) { const inT = rows[d.c.ri].sec === 'timeline'; const r = M.R[d.c.ri]; if (Math.abs(d.c.y - r.y) < r.h / 2 && !REL[d.c.ri][d.c.b]) select('row', d.c.ri); else select('col', d.c.b); } else loom.impulse(d.c.x, d.c.y, 6, 6, 0, 0, -60); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);

    function frame(now) {
      requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
      const dt = Math.min(.05, (now - last) / 1000 || .016); const rdt = Math.min(.2, (now - last) / 1000); last = now; const t = now / 1000, k = r => 1 - Math.exp(-r * dt);
      const sy = window.scrollY, H = M.H = innerHeight, cy = sy + H / 2, v = M.at(cy), mob = M.mob, y = M.wy(cy);
      // 指针带动视角与灯
      ptr.sx = lerp(ptr.sx, ptr.x / M.W - .5, k(4)); ptr.sy = lerp(ptr.sy, ptr.y / H - .5, k(4));
      const pull = sel ? 1 : 0; tiltK = lerp(tiltK, pull * (mob ? .6 : 1), k(3.5));
      const hero = 1 - ss(0, H * .7, sy);
      const inP = ss(M.sec[3].r[0] - 200, M.sec[3].r[0] + 200, cy) * (1 - ss(M.sec[3].r[1] - 200, M.sec[3].r[1] + 200, cy)), calmK = 1 - .75 * inP; if (!mob) { const o = 1 - ss(M.sec[2].r[0] + 40, M.sec[2].r[0] + 160, cy); if (o !== tabO) { tabO = o; $tabs.style.opacity = o; $tabs.style.visibility = o ? '' : 'hidden'; } } const range = loom.view({ ppu: v.ppu, cx: v.cx, y, tilt: v.tilt + tiltK * calmK * (mob ? .16 : .10 + .24 * Math.min(1.2, Math.max(0, amt))) + ptr.sy * -.05 * (RM ? 0 : 1), yaw: v.yaw * (1 - tiltK * .3) + ptr.sx * (hero * .10 + .05) * (RM ? 0 : 1) + tiltK * calmK * (mob ? 0 : .10), roll: v.roll, fog: hero > .5 && !mob ? [1.15, 1.62] : [1.6, 2.6] });
      U.uLight.value.set(-.35 + ptr.sx * 1.5, .75 - ptr.sy * 1.3, .72); U.uTime.value = RM ? 0 : t;
      // 织口：滚到哪，织到哪
      intro = Math.min(1, intro + rdt / 1.5); const ie = 1 - (1 - intro) ** 2.2;
      const ftx = M.wy(sy + H * (mob ? lerp(1.0, .93, hero) : lerp(.93, .80, hero))) + 5 * tiltK; const want = RM ? ftx : hero > .99 && intro < 1 ? lerp(M.wy(H * .16), ftx, ie) : ftx;
      front = !front || Math.abs(want - front) > 140 ? want : lerp(front, want, 1 - Math.exp(-6 * rdt)); U.uFront.value = front;

      if (sel && !sel.hold && now > homeT && Math.abs(sy - homeY) > H * 1.25) release(); // 走远了就松手，不挡着后面的内容
      // 张力弹簧
      const tg = sel ? (sel.hold ? sel.amt : (sel.amt > .72 && t * 1000 - (sel.t0 || 0) > 420 ? (sel.amt = .72) : sel.amt)) : 0;
      if (sel) cur = { axis: sel.axis, idx: sel.idx, dir: sel.dir };
      const n = 3; for (let q = 0; q < n; q++) { vam += dt / n * (170 * (tg - amt) - 13 * vam); amt += dt / n * vam; }
      U.uSel.value = lerp(U.uSel.value, sel ? 1 : 0, k(7));
      for (let b = 0; b < 6; b++) { let a = 0; if (sel) a = sel.axis === 'col' ? +(sel.idx === b) : +!!REL[sel.idx][b]; act.c[b] = lerp(act.c[b], a, k(9)); U.uCol.value[b] = act.c[b]; U.uSurf.value[b] = lerp(U.uSurf.value[b], cur && cur.axis === 'col' && cur.idx === b && sel ? 1 : 0, k(8)); }
      for (let r = 0; r < 16; r++) { let a = 0; if (sel) a = sel.axis === 'row' ? (sel.idx === r ? 1 : LINK[sel.idx][r].length ? .8 : 0) : +!!REL[r][sel.idx]; act.r[r] = lerp(act.r[r], a, k(9)); U.uRow.value[r] = act.r[r]; }

      const S = loom.S; loom.clearTargets();
      const j0 = Math.max(0, Math.floor(range[0] / S.sy)), j1 = Math.min(S.gy - 1, Math.ceil(range[1] / S.sy)), viewTop = y - H / v.ppu * .45;
      if (cur && Math.abs(amt) > .004) {
        const A = amt, colI = b => loom.xToI(loom.colX(b)), cw = M.E / S.sx * .5;
        const isC = b => cur.axis === 'col' ? cur.idx === b : !!REL[cur.idx][b], isR = r => cur.axis === 'row' ? cur.idx === r : !!REL[r][cur.idx];
        for (let j = j0; j <= j1; j++) for (let i = 0; i < S.gx; i++) loom.target(i, j, 16, 0, 0, -3.2 * A); // 其余下沉
        M.R.forEach((r, ri) => { if (!isR(ri) || r.y < range[0] - 10 || r.y > range[1] + 10) return; const main = cur.axis === 'row', cj = r.y / S.sy, hj = Math.min(r.h / 2, 9) / S.sy;
          for (let j = Math.max(0, Math.floor(cj - hj - 1)); j <= Math.min(S.gy - 1, cj + hj + 1); j++) for (let i = 0; i < S.gx; i++) {
            const f = 1 - ss(hj * .5, hj + 1, Math.abs(j - cj)); let near = 0; for (let b = 0; b < 6; b++) if (isC(b)) near = Math.max(near, 1 - ss(cw * .8, cw + 1.2, Math.abs(i - colI(b))));
            const e = cur.dir < 0 ? 1 - i / (S.gx - 1) : i / (S.gx - 1);
            loom.target(i, j, f * (main ? 210 : 60 + 170 * near), main ? cur.dir * A * (3.6 + 6 * e) * (mob ? .32 : 1) : 0, 0, A * (main ? 5 + 3 * near : .6 + 7.4 * near)); } });
        for (let b = 0; b < 6; b++) if (isC(b)) { const ci = colI(b), main = cur.axis === 'col';
          for (let i = Math.max(0, Math.floor(ci - cw - 1)); i <= Math.min(S.gx - 1, ci + cw + 1); i++) for (let j = j0; j <= j1; j++) { const f = 1 - ss(cw * .55, cw + .9, Math.abs(i - ci)); const dy = main ? cur.dir * A * (9 - 6 * inP) * Math.exp(-Math.abs(j * S.sy - viewTop) / 130) : 0;
            loom.target(i, j, f * (main ? 150 : 45), 0, dy, A * (main ? 5.4 : 1.6)); } }
      }
      if (drag && drag.axis && drag.free && drag.c) { // 首屏：拉一根没有名字的纬线，整行绷直
        const a = 9 * Math.tanh(drag.dx / (9 * v.ppu * 1.1)), cj = drag.c.y / S.sy; for (let j = Math.floor(cj - 1); j <= cj + 2; j++) for (let i = 0; i < S.gx; i++) loom.target(i, j, 120 * Math.exp(-((j - cj) ** 2)), a * .7, 0, Math.abs(a) * .5);
      }
      if (drag && drag.axis && drag.c) { // 手里攥着的那一点跟手走
        const g = drag.c, ci = loom.xToI(g.x), cj = g.y / S.sy, mx = v => (mob ? 3.5 : 9) * Math.tanh(v / v0), v0 = 9 * v.ppu * 1.1;
        for (let j = Math.floor(cj - 4); j <= cj + 4; j++) for (let i = Math.floor(ci - 4); i <= ci + 4; i++) { const f = Math.exp(-((i - ci) ** 2 + (j - cj) ** 2) / 2.6); loom.target(i, j, 520 * f, mx(drag.dx) * f, mx(drag.dy) * f, 4.6 * f * Math.min(1, Math.hypot(drag.dx, drag.dy) / 90)); }
      } else if (ptr.on && !RM && Math.hypot(ptr.vx, ptr.vy) > 1.5) {
        const p = loom.unproject(ptr.x, ptr.y);
        if (p && p[1] > M.rope[0] + 6 && p[1] < M.rope[1] - 6) { // 拨绳
          for (let b = 0; b < 6; b++) { const x = loom.colX(b), w = Math.abs(p[0] - x); if (w < 3.4) loom.impulse(x, p[1], M.E * .45, 7, Math.max(-26, Math.min(26, ptr.vx * 1.5)), 0, 6); }
        } else if (p && Math.abs(p[0]) < M.N / 2) { const s = Math.min(26, Math.hypot(ptr.vx, ptr.vy) * .55); loom.impulse(p[0], p[1], 5, 5, ptr.vx * .12, ptr.vy * .12, -s); }
      }
      ptr.vx *= .5; ptr.vy *= .5;
      loom.simStep(dt, range[0], range[1]);

      // 线头接到正文
      if (!mob) for (let i = 0; i < 8; i++) { const r = M.R[i], el = M.rule || (M.rule = $$('.rule').map(e => ({ x: e.getBoundingClientRect().left, r: e.getBoundingClientRect().right - 34, y: docY(e, .45) })));
        const p = r.y > range[0] - 12 && r.y < range[1] + 12 ? loom.unproject(el[i].x, el[i].y - sy) : null; const w = p ? loom.unproject(el[i].r, el[i].y - sy) : null; const g = ss(-3, 9, front - r.y);
        const q = p || [-M.N, r.y]; const ten = cur && ((cur.axis === 'row' && cur.idx === i) || (cur.axis === 'col' && REL[i][cur.idx])) ? Math.max(0, Math.min(1, amt * 1.6)) : 0; loom.setTail(i, -M.N / 2 + .4, r.y, q[0], -q[1], ten, p && w ? g : 0, w ? w[0] : 0, w ? -w[1] : 0); }
      // 缝上去的东西跟着布动
      const vis = e => e._y > sy - 400 && e._y < sy + H + 400;
      $nt.forEach((e, i) => { if (!vis(e)) return; const p = loom.unproject(e._x, e._y - sy); if (!p) return; const d = loom.sample(p[0], M.wy(e._y)); const rot = [-.7, .9, -1.1, .8][i] * (mob ? .5 : 1) + d[0] * .35; e.style.transform = `translate3d(${(d[0] * v.ppu * .8).toFixed(2)}px,${(d[1] * v.ppu * .8 - d[2] * 1.5).toFixed(2)}px,0) rotate(${rot.toFixed(3)}deg) scale(${(1 + d[2] * .004).toFixed(4)})`; });
      $cards.forEach((e, i) => { if (!vis(e)) return; const o = (e._y - cy) / H, d = loom.sample(0, M.wy(e._y)); e.style.transform = `translate3d(${(d[0] * v.ppu * .7).toFixed(2)}px,${(d[1] * v.ppu * .6).toFixed(2)}px,0) rotateX(${(RM ? 0 : (i % 2 ? 1 : -1) * Math.min(1, Math.abs(o)) * (mob ? 7 : 16) - d[2] * .6).toFixed(2)}deg)`; });
      if (cy > M.sec[3].r[0] - H && cy < M.sec[3].r[1] + H) $tags.forEach((e, b) => { const ty = M.sec[3].r[0] + parseFloat(e.style.top) - 40, d = loom.sample(loom.colX(b), M.wy(ty)); const st = e._s || (e._s = { a: 0, w: 0, px: 0 }), q = loom.project(loom.colX(b) + d[0], M.wy(ty) + d[1], d[2]), ox = q[0] - e.dataset.x, oy = q[1] - (ty - sy); const ax = d[0] - st.px; st.px = d[0]; st.w += (-38 * st.a - 2.2 * st.w) * dt - ax * .10; st.a += st.w * dt; e.style.transform = `translate3d(${ox.toFixed(2)}px,${oy.toFixed(2)}px,0) rotate(${(st.a * 57 + [-1.2, .8, -.6, 1.3, -.9, .7][b]).toFixed(3)}deg)`; });
      // 梭子：织一段，投一次
      { const q = front / 9, tr = Math.abs(q % 2 - 1), e = tr * tr * (3 - 2 * tr), open = front > M.rope[0] - 4 && front < M.rope[1] + 3 || front > M.end - 4 ? 0 : 1; shS = lerp(shS, open, k(8)); const sx = lerp((e * 2 - 1) * M.N * .36, mob ? 0 : 15, ss(.5, 1, hero) * intro), w = loom.sample(sx, front); loom.setShuttle(sx + (RM ? 0 : Math.sin(t * .7) * .8), front + 4.6, 3.6 + w[2], shS * (mob ? .75 : 1), Math.sin(t * .9) * .015); }
      // 静止时隔帧绘制，省电
      const busy = drag || sel || Math.abs(amt) > .01 || sy !== py || intro < 1 || Math.abs(want - front) > .05 || Math.hypot(ptr.vx, ptr.vy) > .3; py = sy; if (busy) idle = 0; else idle += rdt; if (idle < 1.2 || (odd = !odd)) loom.render();
      // 自适应分辨率
      acc += now - lf; lf = now; if (++fc === 50) { const ms = acc / 50; const top = Math.min(devicePixelRatio || 1, 1.75); if (ms > 26 && loom.dpr > .85 && intro >= 1) { loom.setDpr(Math.max(.85, loom.dpr * .85)); calm = 0; } else if (ms < 18 && loom.dpr < top) { if (++calm > 5 && bumps < 3) { bumps++; calm = 0; loom.setDpr(Math.min(top, loom.dpr * 1.18)); } } else calm = 0; fc = 0; acc = 0; }
    }
    let py = -1, idle = 0, odd = false, calm = 0, bumps = 0, fc = 0, acc = 0, lf = performance.now();
    const $nt = $$('.nt'), $cards = $$('.card'), $tags = $$('.tag');
    window.__loom = { get sel() { return sel; }, get amt() { return amt; }, loom, M: () => M };
    requestAnimationFrame(t => { last = t; frame(t); });
  }
  const secs = ['timeline', 'notices', 'projects', 'news'].map(i => $('#' + i)), navs = $$('.nav nav a');
  const spy = () => { let c = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) c = i; }); navs.forEach((a, i) => a.setAttribute('aria-current', i === c)); }; addEventListener('scroll', spy, { passive: true }); spy();

  const font = Promise.race([Promise.all([document.fonts.load('400 200px "ZCOOL QingKe HuangYou"', C.name + '大事记2019'), document.fonts.load('400 16px "Noto Sans SC"', '一群学生')]), new Promise(r => setTimeout(r, 900))]);
  font.then(() => {
    try { loom = window.createLoom($('#loom'), { bg: '#211023', warpA: [...DYE.map(d => d[0]), PAL.bone, '#3a1a42'], warpB: [...DYE.map(d => d[1]), PAL.bone, '#3a1a42'], weft: [PAL.plum, PAL.bone, PAL.band, '#d93a20', PAL.gold, '#3a5fe0', PAL.plum, PAL.plum] }); }
    catch (e) { loom = null; document.documentElement.classList.add('no-gl'); }
    layout(); if (loom) start();
    let to, pw = innerWidth, ph = innerHeight; const re = () => { clearTimeout(to); to = setTimeout(() => { if (innerWidth === pw && Math.abs(innerHeight - ph) < 130) { loom && loom.size(); return; } pw = innerWidth; ph = innerHeight; layout(); }, 160); };
    addEventListener('resize', re); document.fonts.ready.then(() => { layout(); });
  });
})();
