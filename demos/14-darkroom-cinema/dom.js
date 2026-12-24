/* 全部正文都是真实 DOM：没有 WebGL 时，这一页依旧完整可读。 */
(function () {
  const C = window.CLUB, $ = (s) => document.querySelector(s), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  /* 标题断行：不在引号内断开 */
  const nb = (t) => esc(t).split(/(?<=[，：])/).map((c) => `<span class="cl">${c.replace(/(「[^」]*」|《[^》]*》|[A-Z]+-\w+)/g, '<span class="nb">$1</span>')}</span>`).join('');
  const u = C.notices.find((n) => n.level === 'urgent') || C.notices[0];
  $('#barNotice').innerHTML = `<i class="lamp"></i><b>紧急</b><span class="bn-t">${esc(u.title)}</span><span class="bn-x">${esc(u.text)}</span>`;

  $('#top').innerHTML = `
    <div class="hero-in">
      <h1 aria-label="${C.name}">${[...C.name].map((c) => `<span aria-hidden="true">${c}</span>`).join('')}</h1>
      <p class="slogan">${esc(C.slogan)}</p>
      <div class="hero-foot">
        <p class="intro">${esc(C.intro)}</p>
        <dl class="stats">${C.stats.map((s) => `<div><dd>${s.value}</dd><dt>${esc(s.label)}</dt></div>`).join('')}</dl>
      </div>
      <p class="dev" aria-hidden="true"><span id="devStep">00</span><span class="dev-b"><i id="devBar"></i></span><span id="devTxt">噪声</span></p>
    </div>`;

  $('#timeline').innerHTML = `
    <div class="reel-back"><div class="years" aria-hidden="true">${C.timeline.map((t, i) => `<b data-i="${i}">${t.year}</b>`).join('')}</div></div>
    <div class="reel-stage">
      <h2 id="h-timeline" class="reel-h">大事记</h2>
      <ol class="events">${C.timeline.map((t, i) => `<li data-i="${i}"><p class="tc">00:${t.date.replace('.', ':')}:${pad(i + 1)}</p><h3>${nb(t.title)}</h3><p class="tx">${esc(t.text)}</p></li>`).join('')}</ol>
      <nav class="ruler" aria-label="按年份过片">${C.timeline.map((t, i) => `<a href="#y${t.year}" data-i="${i}"><i></i><span>${t.year}</span></a>`).join('')}</nav>
    </div>`;

  const lv = { urgent: '紧急', important: '重要', normal: '常规' };
  $('#notices').innerHTML = `
    <div class="bill-in">
      <h2 id="h-notices">重要<br>通知</h2>
      <ul>${C.notices.map((n) => `<li class="${n.level}"><time datetime="${n.date.replace(/\./g, '-')}"><b>${n.date.slice(5)}</b><span>${n.date.slice(0, 4)}</span></time><div><span class="lv">${lv[n.level]}</span><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p></div></li>`).join('')}</ul>
    </div>`;

  $('#projects').innerHTML = `
    <h2 id="h-projects">社团项目<span>六部长片，正在放映</span></h2>
    <div class="list-mask" aria-hidden="true"></div>
    <ul class="films">${C.projects.map((p, i) => `<li><a href="${p.url}" data-i="${i}"><span class="fn">${esc(p.name)}</span><span class="fm"><b>${esc(p.en)}</b><i>${esc(p.type)}</i><i>${p.year}</i></span><span class="fd">${esc(p.desc)}</span></a></li>`).join('')}</ul>`;

  const N = C.news, ph = (k, cap) => `<figure class="ph"><canvas data-layer="${15 + k}" role="img" aria-label="${cap}"></canvas><figcaption>${cap}</figcaption></figure>`;
  const caps = ['三个人，站在那颗会犹豫的头颅前。', '雪夜，二十一扇还亮着的窗。', '十七个纸团，一张摊平的纸。', '开放日，光从高窗落进人潮。'];
  const art = (k, cls) => `<article class="${cls}">${ph(k, caps[k])}<div class="ab"><p class="am"><b>${esc(N[k].tag)}</b><time datetime="${N[k].date.replace(/\./g, '-')}">${N[k].date}</time></p><h3>${nb(N[k].title)}</h3><p class="at">${esc(N[k].text)}</p></div></article>`;
  $('#news').innerHTML = `
    <div class="mast"><h2 id="h-news">新闻</h2><p>第 ${N[0].date.slice(0, 7)} 期<br>${C.name}</p></div>
    <div class="spread one">${art(0, 'a0')}</div>
    <div class="spread two">${art(1, 'a1')}<div class="col">${art(2, 'a2')}${art(3, 'a3')}</div></div>`;

  const all = [...C.timeline.map((t, i) => ({ t: t.title, h: '#y' + t.year, l: i + 1 })), ...C.projects.map((p, i) => ({ t: p.name, h: p.url, l: i + 9, p: i })), ...N.map((n, i) => ({ t: n.title, h: '#news-' + i, l: i + 15, n: i }))];
  $('#contact').innerHTML = `
    <div class="end-top"><h2>下一场，<br>在${esc(C.contact.place.replace(/(\d+)/, ' $1'))}。</h2>
      <address><p>${esc(C.contact.time)}</p><p>${esc(C.contact.place)}</p><p><a href="mailto:${C.contact.mail}">${C.contact.mail}</a></p></address></div>
    <h3 class="end-h">印样<span>整卷十八格。点一格，回到那一幕。</span></h3>
    <div class="sheet" id="sheet">${[0, 1, 2].map((r) => `<div class="strip">${all.slice(r * 6, r * 6 + 6).map((a) => `<a href="${a.h}" data-l="${a.l}" ${a.p != null ? `data-p="${a.p}"` : ''} ${a.n != null ? `data-n="${a.n}"` : ''} aria-label="${esc(a.t)}"><canvas data-layer="${a.l}"></canvas><span>${pad(a.l)}</span></a>`).join('')}</div>`).join('')}
      <svg class="grease" aria-hidden="true"></svg><div class="loupe" id="loupe" hidden><canvas width="300" height="300"></canvas></div></div>
    <p class="colophon"><a href="../../index.html">← 返回风格图册</a><span>${C.name} ${C.en}，始于 ${C.founded}</span></p>`;

  $('#show').innerHTML = `<div class="show-in"><p class="sm"><b></b><i></i><i></i></p><h3></h3><p class="sd"></p><p class="sb"><button type="button" data-a="prev">上一部</button><button type="button" data-a="next">下一部</button><button type="button" data-a="close">离场</button></p></div>`;
  document.documentElement.classList.add('js');
})();
