/* 从 content.js 生成全部 DOM。没有 WebGL 时，这一层自己就是完整的页面 */
(function () {
  const D = window.CLUB, $ = (s, r) => (r || document).querySelector(s), pad = n => String(n).padStart(2, '0');
  const hero = `
  <div class="hero" id="hero">
    <h1 aria-label="${D.name}"><i aria-hidden="true">${D.name}</i><i aria-hidden="true">${D.name}</i><i aria-hidden="true">${D.name}</i></h1>
    <p class="slogan"><span>${D.slogan}</span></p>
    <div class="intro"><b>${D.kind}</b><p>${D.intro}</p>
      <dl>${D.stats.map(s => `<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`).join('')}</dl></div>
    <a class="cue" href="#timeline"><span>翻开第 01 话</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v17M4 12l8 8 8-8"/></svg></a>
    <button class="poke" type="button" aria-label="戳一下 304 号机，换个表情"></button>
  </div>`;
  const eps = `<h2 class="sr">大事记</h2><ol class="eps">${D.timeline.map((t, i) => `
    <li class="ep e${i + 1}" id="ep-${t.year}"><div class="no" aria-hidden="true"><small>第</small>${pad(i + 1)}<small>话</small></div>
      <div class="cap"><time>${t.date}</time><h3>${t.title}</h3><p>${t.text}</p></div></li>`).join('')}</ol>
    <nav class="epnav" aria-label="大事记各话"><b>大事记</b>${D.timeline.map((t, i) => `<button type="button" data-i="${i}" aria-label="第 ${i + 1} 话，${t.year} 年">${pad(i + 1)}</button>`).join('')}</nav>`;
  const LV = { urgent: '紧急', important: '重要', normal: '通知' }, SH = ['burst', 'double', 'cloud', 'round'], EX = ['shout', 'star', 'greedy', 'teach'];
  const notices = `
  <section id="notices" aria-labelledby="h-n"><div class="bg"></div>
    <div class="n-stage" data-win="notice"><button class="poke" type="button" aria-label="戳一下 304 号机，换个表情"></button></div>
    <div class="n-list c"><h2 id="h-n"><span>重要通知</span></h2>
      <ol>${D.notices.map((n, i) => `<li class="bub b${i} ${n.level}" data-shape="${SH[i]}" data-expr="${EX[i]}" tabindex="0"><svg aria-hidden="true"></svg><div><p class="m"><b>${LV[n.level]}</b><time>${n.date}</time></p><h3>${n.title}</h3><p>${n.text}</p></div></li>`).join('')}</ol></div>
  </section>`;
  const cast = `
  <section id="projects" aria-labelledby="h-p"><div class="c p-head"><h2 id="h-p"><span>登场人物</span></h2><p>社团项目 ${D.projects.length} 名，点名即可上前一步。</p></div>
    <div class="cast c">${D.projects.map((p, i) => `<a class="strip" href="${p.url}" data-i="${i}" id="${p.url.slice(1)}"><span class="nm">${p.name}</span>
      <span class="info"><small>${p.type}<i>初登场 ${p.year}</i></small><strong>${p.name}</strong><em>${p.en}</em><span>${p.desc}</span></span><span class="stamp" aria-hidden="true">已点名</span></a>`).join('')}</div>
  </section>`;
  const news = `
  <section id="news" aria-labelledby="h-w"><div class="bg"></div><div class="c w-head"><h2 id="h-w"><span>下集预告</span></h2><p>社团新闻</p></div>
    <div class="spread c">${D.news.map((n, i) => `<article class="cut c${i}" data-win="news${i}"><div class="txt"><p class="m"><b>${n.tag}</b><time>${n.date}</time></p><h3>${n.title}</h3><p>${n.text}</p></div></article>`).join('')}</div>
  </section>`;
  const foot = `
  <footer id="foot"><div class="bg"></div><div class="c colo"><div class="tbc"><p>未完待续</p><div class="f-stage" data-win="foot"></div></div>
    <dl><div><dt>活动室</dt><dd>${D.contact.place}</dd></div><div><dt>例会</dt><dd>${D.contact.time}</dd></div><div><dt>来信</dt><dd><a href="mailto:${D.contact.mail}">${D.contact.mail}</a></dd></div><div><dt>创刊</dt><dd>${D.founded} 年</dd></div></dl>
    <p class="fine"><span>${D.name} ${D.en} · ${D.kind}</span><a href="../../index.html">← 返回风格图册</a></p></div></footer>`;
  $('#bar').innerHTML = `<a class="logo" href="#top"><canvas width="132" height="132" aria-hidden="true"></canvas><span><b>${D.name}</b><small>本社正在放送</small></span></a>
    <nav aria-label="主导航"><a href="#timeline"><span>大事记</span></a><a href="#notices"><span>通知</span></a><a href="#projects"><span>项目</span></a><a href="#news"><span>新闻</span></a></nav>`;
  $('#main').innerHTML = `<section class="tunnel" id="top"><i class="anchor" id="timeline"></i><div class="stage">${hero}${eps}</div></section>${notices}${cast}${news}${foot}`;

  /* 对白气泡：按文字框实时生成轮廓 */
  const rnd = s => { const x = Math.sin(s * 91.7) * 43758.5; return x - Math.floor(x); };
  function bubble(li) {
    const svg = $('svg', li), w = li.clientWidth, h = li.clientHeight, cx = w / 2, cy = h / 2, sh = li.dataset.shape, mob = innerWidth < 760, tail = mob ? -Math.PI * .62 : Math.PI + (+li.className.match(/b(\d)/)[1] - 1.2) * -.12;
    const se = (a, gx, gy, n) => { const c = Math.cos(a), s = Math.sin(a); return [cx + Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * (w / 2 + gx), cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * (h / 2 + gy)]; };
    let d = '', ex = ''; const f = p => p[0].toFixed(1) + ' ' + p[1].toFixed(1); const P = [];
    const dist = a => Math.abs(Math.atan2(Math.sin(a - tail), Math.cos(a - tail)));
    if (sh === 'burst') {
      const N = mob ? 34 : 46; let best = 0, bd = 9; for (let i = 0; i < N; i++) { const p = se(i / N * 6.2832, 0, 0, 4), q = dist(Math.atan2(p[1] - cy, p[0] - cx)); if (q < bd) { bd = q; best = i; } }
      for (let i = 0; i < N; i++) { const nr = !mob && Math.abs(i - best) === 1, g = nr ? 0 : mob ? 10 : 20 + rnd(i) * 26; if (mob || (i !== best && i !== best + 1)) P.push(se((i - .5) / N * 6.2832, 2, 2, 5)); if (!nr) P.push(i === best ? (mob ? [cx - w * .2, -46] : [-120, cy + 26]) : se(i / N * 6.2832, g, nr ? 0 : mob ? 10 + rnd(i) * 14 : g * .9, 3.4)); } d = 'M' + P.map(f).join('L') + 'Z';
    } else if (sh === 'cloud') {
      const N = mob ? 14 : 17; for (let i = 0; i < N; i++) P.push(se(i / N * 6.2832 + .1, 4, 4, 3.4)); d = 'M' + f(P[0]); for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) * .56; d += `A${l} ${l} 0 0 1 ${f(b)}`; }
      ex = mob ? `<circle cx="${w * .24}" cy="-26" r="11"/><circle cx="${w * .2}" cy="-46" r="6"/>` : `<circle cx="-46" cy="${cy + 6}" r="15"/><circle cx="-84" cy="${cy - 6}" r="9"/><circle cx="-110" cy="${cy - 20}" r="5"/>`;
    } else {
      const N = 72, tw = .16; let done = false; for (let i = 0; i < N; i++) { const p = se(i / N * 6.2832, 2, 2, sh === 'double' ? (mob ? 4.6 : 3.2) : 5), q = dist(Math.atan2(p[1] - cy, p[0] - cx)); if (q < (mob ? .12 : tw)) { if (!done) { P.push(p); P.push(mob ? [cx - w * .24, -40] : [-96, cy + (sh === 'double' ? -34 : -60)]); done = true; } continue; } P.push(p); } d = 'M' + P.map(f).join('L') + 'Z';
    }
    svg.innerHTML = `<path class="sd" d="${d}"/><path class="bd" d="${d}"/>${sh === 'double' ? `<path class="in" d="M${Array.from({ length: 60 }, (_, i) => f(se(i / 60 * 6.2832, -7, -7, mob ? 4.6 : 3.2))).join('L')}Z"/>` : ''}<g class="bd">${ex}</g>`;
  }
  const ro = new ResizeObserver(es => es.forEach(e => bubble(e.target))); document.querySelectorAll('.bub').forEach(b => { bubble(b); ro.observe(b); });

  /* 项目点名 */
  const strips = [...document.querySelectorAll('.strip')], S = window.PAGE = { active: 0, hover: -1, called: 0, strips };
  S.pick = (i, call) => { S.active = i; strips.forEach((s, k) => { s.classList.toggle('on', k === i); s.toggleAttribute('aria-current', k === i); if (call) s.classList.toggle('called', k === i); }); if (call) S.called = performance.now(); };
  strips.forEach((s, i) => {
    s.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && i !== S.active) { S.pick(i); strips.forEach(x => x.classList.remove('called')); } }); s.addEventListener('focus', () => { if (s.matches(':focus-visible')) S.pick(i); });
    s.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', s.getAttribute('href')); S.pick(i, true); });
  });
  const h = strips.findIndex(s => s.getAttribute('href') === location.hash); S.pick(h < 0 ? 0 : h, h >= 0);

  /* 导航头像随板块变脸 */
  const links = [...document.querySelectorAll('#bar nav a')], logo = $('.logo canvas'); S.bust = (e, o) => MANGA.drawBust(logo, e, o); S.bust('idle');
  S.nav = i => links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));

  /* 无 WebGL：把立绘换成二维头像，全部内容平铺 */
  S.flat = () => {
    document.body.classList.add('flat'); const add = (el, e, sz) => { const c = document.createElement('canvas'); c.width = c.height = sz || 520; c.className = 'bust'; c.setAttribute('aria-hidden', 'true'); MANGA.drawBust(c, e, { t: .4 }); el.prepend(c); };
    add($('.hero'), 'fire', 800); const E = ['cry', 'teach', 'hot', 'star', 'shade', 'tired', 'happy', 'calm']; document.querySelectorAll('.ep').forEach((li, i) => add(li, E[i])); add($('.n-stage'), 'shout', 800); document.querySelectorAll('.cut').forEach((c, i) => add(c, ['star', 'fire', 'love', 'wink'][i])); add($('.f-stage'), 'happy');
  };
})();
