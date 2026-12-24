/* 页面内容：全部来自 window.CLUB。所有 .set 标题都是真实文字，WebGL 只是把它们"排"成字块。 */
(function () {
  const C = window.CLUB, esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const setU = () => {
    const w = document.documentElement.clientWidth;
    const u = w >= 900 ? Math.max(48, Math.min(84, w / 22)) : w >= 600 ? w / 13 : w / 8;
    document.documentElement.style.setProperty('--u', u + 'px'); return u;
  };
  window.TT = { setU, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches };
  setU();

  // 一行待排的字：逐字拆成格子；句读跟着前一个字，不落到行首
  const line = (txt) => {
    let out = '', buf = '';
    const cs = [...txt];
    cs.forEach((c, i) => {
      if (c === ' ') { out += '<i class="q"></i>'; return; }
      const cell = `<i class="c">${esc(c)}</i>`, nx = cs[i + 1], open = '「《“'.includes(c), close = nx && '」》”，。、：'.includes(nx);
      buf += cell;
      if (!open && !close) { out += buf.length > cell.length ? `<span class="nb">${buf}</span>` : buf; buf = ''; }
    });
    return out + buf;
  };
  const set = (tag, txt, cls, attr = '') => `<${tag} class="set ${cls}" ${attr}><span class="sr">${esc(txt)}</span><span aria-hidden="true" class="cells">${line(txt)}</span></${tag}>`;
  // 通知里的时间与数量自动加着重圈点；竖排时短数字横写
  const mark = s => esc(s).replace(/(\d+ 月 \d+ 日(?: \d+:\d+)?|\d+ 小时|\d+ 卡时|\d+:\d+)/g, '<em>$1</em>');
  const tcy = s => s.replace(/(<[^>]+>)|(\d{1,2}:\d{2}|\d{1,4})\s?/g, (m, tag, n) => tag ? tag : `<span class="tcy">${n}</span>`).replace(/\s(?=[^<>]*(<|$))/g, '');

  document.getElementById('nav').innerHTML = `
    <a class="brand" href="#top">${C.name}</a>
    <output id="reading" aria-hidden="true"></output>
    <div class="links"><a href="#timeline">大事记</a><a href="#notices">通知</a><a href="#projects">项目</a><a href="#news">新闻</a></div>`;

  const urgent = C.notices.find(n => n.level === 'urgent') || C.notices[0];
  const seal = { urgent: '急', important: '要', normal: '知' };

  document.getElementById('main').innerHTML = `
  <header id="top" class="hero">
    <h1 class="sr">${C.name}，${C.kind}</h1>
    <div class="h1fb" aria-hidden="true">${C.name}</div>
    <div class="sheet slogan" data-ink>
      <p class="big">${C.slogan.replace('，', '，<br>')}</p>
      <p class="intro">${C.intro}</p>
      <p class="kind">${C.kind}<span lang="en">${C.en}</span></p>
    </div>
    <a class="sheet flash" href="#notices"><b>急</b><span>${esc(urgent.title)}</span></a>
    <p class="hint">字盘里的字是反的，点一枚，翻到正面。</p>
  </header>

  <section id="timeline" class="sec tl">
    <div class="head">${set('h2', '大事记', 'title')}
      <p class="note" data-paper="slip">${C.founded} 年起，一年排一行。</p></div>
    <p class="introm" data-paper="slip">${C.intro}<br><b>${C.kind}</b><br><span class="ens" lang="en">${C.en}</span></p>
    <ol>${C.timeline.map((e, i) => `
      <li class="ev o${i % 4}" id="y${e.year}">
        <h3 class="stick" data-tray>
          ${set('span', String(e.year), 'yr')}${set('span', e.title, 'ttl')}
        </h3>
        <div class="strip" data-paper="strip"><time>${e.date}</time><p>${esc(e.text)}</p></div>
      </li>`).join('')}</ol>
  </section>

  <section id="notices" class="sec nt">
    ${set('h2', '重要通知', 'title vert')}
    <div class="slips">${C.notices.map((n, i) => `
      <article class="slip ${n.level} s${i}" data-paper="tuck" tabindex="0">
        <div class="in">
          <h3>${tcy(esc(n.title))}</h3>
          <p>${tcy(mark(n.text))}</p>
          <time>${n.date}</time>
        </div>
        ${n.level === 'urgent' ? '<span class="imprint" aria-label="紧急">急</span>' : `<span class="tagm">${seal[n.level]}</span>`}
      </article>`).join('')}</div>
    <div class="stampseat" aria-hidden="true">${set('span', '急', 'stamp', 'data-red="1"')}</div>
  </section>

  <section id="projects" class="sec pj">
    <div class="head">${set('h2', '社团项目', 'title')}
      <p class="note" data-paper="slip">常用的词，合铸成一枚。</p></div>
    <div class="press">
      <div class="case" data-tray="case">${C.projects.map((p, i) => `
        <a class="mould" href="${p.url}" id="${p.url.slice(1)}" data-i="${i}" style="--n:${[...p.name].length}">
          <span class="body"><span class="nm">${p.name}</span></span>
          <span class="cap"><b>${p.name}</b><i>${p.type}　${p.year}</i><span>${esc(p.desc)}</span></span>
        </a>`).join('')}
        <p class="tip">点一枚字模，<br>它会在纸上印出说明。</p>
      </div>
      <div class="proof" data-paper="proof" id="proof" aria-live="polite"></div>
    </div>
  </section>

  <section id="news" class="sec nw">
    <div class="paper" data-paper="news">
      <div class="mast">${set('h2', '新闻', 'title')}
        <div class="mr"><p class="mt">${C.name}印行</p><p>${C.news[C.news.length - 1].date} 至 ${C.news[0].date}<br>${C.contact.place}</p></div></div>
      <div class="cols">${C.news.map((n, i) => `
        <article class="st st${i}">
          <canvas class="ht" data-i="${i}" role="img" aria-label="用本条新闻的字排成的网点图"></canvas>
          <div class="tx">
          <p class="meta">${set('span', n.tag, 'tag')}<time>${n.date}</time></p>
          <h3>${esc(n.title)}</h3><p class="bd">${esc(n.text)}</p></div>
        </article>`).join('')}</div>
    </div>
  </section>

  <footer class="sec ft">
    ${set('p', C.slogan, 'close')}
    <div class="colophon" data-paper="colophon"><div class="fr">
      <p class="nm">${C.name}</p>
      <dl>
        <div><dt>地点</dt><dd>${C.contact.place}</dd></div>
        <div><dt>时间</dt><dd>${C.contact.time}</dd></div>
        <div><dt>来信</dt><dd><a href="mailto:${C.contact.mail}">${C.contact.mail}</a></dd></div>
      </dl>
      <p class="stats">${C.stats.map(s => `<span><b>${s.value}</b>${s.label}</span>`).join('')}</p>
      <a class="back" href="../../index.html">← 返回风格图册</a>
    </div></div>
  </footer>`;

  // 印样
  const proof = document.getElementById('proof');
  TT.showProof = i => {
    const p = C.projects[i], ev = C.timeline.findIndex(e => e.year === p.year);
    proof.innerHTML = `<p class="pn" style="--n:${[...p.name].length}">${p.name}</p><p class="pe">${p.en}</p>
      <p class="pd">${esc(p.desc)}</p><p class="pm">${p.type}　${p.year}</p>${ev >= 0 ? `<p class="rel">同年大事<a href="#y${p.year}">${esc(C.timeline[ev].title)}</a></p>` : ''}<a href="${p.url}" data-re="${i}">${p.url}</a>`;
    document.querySelectorAll('.mould').forEach((m, k) => m.classList.toggle('on', k === i));
  };
  TT.showProof(0);
  TT.pick = i => { TT.showProof(i); };
  document.addEventListener('click', e => {
    const m = e.target.closest('.mould, [data-re]'); if (!m) return;
    e.preventDefault(); const i = +(m.dataset.i ?? m.dataset.re);
    history.replaceState(null, '', C.projects[i].url); TT.pick(i);
    if (innerWidth < 900 && m.classList.contains('mould')) proof.scrollIntoView({ block: 'center', behavior: TT.reduce ? 'auto' : 'smooth' });
  });

  // 新闻插图：以字为网点，字越大处越黑
  const pics = [
    (g, w, h) => { // 透明的头与看得见的犹豫
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      g.save(); g.translate(w * .5, h * .5); g.scale(h / 300, h / 300);
      g.fillStyle = '#a5a5a5'; g.beginPath(); g.moveTo(-70, 160); g.bezierCurveTo(-60, 90, -120, 70, -118, -10); g.bezierCurveTo(-116, -110, -30, -138, 30, -132);
      g.bezierCurveTo(110, -124, 128, -60, 122, -20); g.lineTo(148, 28); g.lineTo(124, 38); g.bezierCurveTo(126, 80, 110, 98, 60, 92); g.lineTo(62, 160); g.fill();
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, -42, 98, 70, -.08, 0, 7); g.fill();
      g.strokeStyle = '#e8e8e8'; g.lineWidth = 8; g.lineCap = 'round';
      for (let k = -3; k <= 3; k++) { g.beginPath(); for (let t = 0; t <= 40; t++) { const x = -88 + t * 4.4, y = -42 + k * 20 + Math.sin(t * .55 + k * 1.7) * 9; const inside = (x / 90) ** 2 + ((y + 42) / 62) ** 2 < 1; inside ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
      g.restore();
    },
    (g, w, h) => { // 天亮前：地平线与 21 个跑起来的东西
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#000'); s.addColorStop(.72, '#999'); s.addColorStop(.73, '#111'); s.addColorStop(1, '#333'); g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(w * .68, h * .72, h * .34, Math.PI, 0); g.fill();
      for (let i = 0; i < 21; i++) { g.beginPath(); g.arc(w * (.05 + .045 * i), h * (.3 + .16 * Math.sin(i * 1.9)), h * .035, 0, 7); g.fill(); }
    },
    (g, w, h) => { // 17 条失败的曲线与一条成功的
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.lineWidth = h * .022; g.strokeStyle = '#8a8a8a';
      for (let k = 0; k < 17; k++) { g.beginPath(); const br = .15 + k * .045; for (let t = 0; t <= 1; t += .02) { const y = t < br ? .16 + .5 * (1 - Math.exp(-t * 4)) : .16 + .5 * (1 - Math.exp(-br * 4)) - (t - br) * (3 + k % 4); g.lineTo(t * w, y * h); } g.stroke(); }
      g.strokeStyle = '#000'; g.lineWidth = h * .075; g.beginPath(); for (let t = 0; t <= 1.02; t += .02) g.lineTo(t * w, h * (.12 + .74 * (1 - Math.exp(-t * 3.4)))); g.stroke();
    },
    (g, w, h) => { // 46 个展位
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) { const x = i % 23, y = i / 23 | 0, bh = h * (.18 + .2 * Math.abs(Math.sin(i * 2.3))); g.fillStyle = ['#000', '#555', '#222'][i % 3]; g.fillRect(w * (.02 + x * .042), h * (.47 + y * .47) - bh, w * .03, bh); }
    }];
  const drawPics = () => document.querySelectorAll('.ht').forEach(cv => {
    const i = +cv.dataset.i, w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2); if (!w || !h) return;
    cv.width = w * d; cv.height = h * d; const g = cv.getContext('2d'); g.scale(d, d);
    const cell = 7, nx = Math.ceil(w / cell), ny = Math.ceil(h / cell);
    const o = document.createElement('canvas'); o.width = nx * 3; o.height = ny * 3; const og = o.getContext('2d', { willReadFrequently: true }); pics[i % 4](og, o.width, o.height);
    const px = og.getImageData(0, 0, o.width, o.height).data, cs = [...(C.news[i].title + C.news[i].text).replace(/[《》，。：、\s]/g, '')];
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#17191a'; let k = 0;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const v = 1 - px[((y * 3 + 1) * o.width + x * 3 + 1) * 4] / 255; k++;
      if (v < .12) continue; const fs = cell * (.45 + v * .8); g.font = `900 ${fs.toFixed(1)}px "Noto Serif SC"`;
      g.fillText(cs[k % cs.length], (x + .5) * cell, (y + .54) * cell); if (v > .85) g.fillText(cs[k % cs.length], (x + .5) * cell + .4, (y + .54) * cell);
    }
  });
  TT.drawPics = drawPics;
  document.fonts.load('900 9px "Noto Serif SC"', C.news.map(n => n.title + n.text).join('')).then(drawPics, drawPics);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(drawPics, 200); });

  // 导航当前项
  const ls = [...document.querySelectorAll('.links a')], ss = ls.map(a => document.querySelector(a.getAttribute('href')));
  const on = () => { let k = -1; ss.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .5) k = i; }); ls.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
  addEventListener('scroll', on, { passive: true }); on();
})();
