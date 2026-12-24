/* 把 content.js 变成可独立阅读的页面；WebGL 只是它的窑 */
(function () {
  const C = window.CLUB, esc = s => String(s).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const latin = s => esc(s).replace(/\s*([A-Za-z0-9]+)\s*/g, '<span class="tcy">$1</span>');
  // 标题按词断行，不把词劈开
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;
  const words = s => seg ? [...seg.segment(s)].reduce((a, w) => { w.isWordLike || !a.length ? a.push(w.segment) : a[a.length - 1] += w.segment; return a; }, []).map(w => `<span class="w">${esc(w)}</span>`).join('') : esc(s);
  const cell = (t, c, cls = '') => t.split('').map((ch, i) => `<span class="cell ${cls}" data-carve style="--i:${i};${c(i)}">${esc(ch)}</span>`).join('');

  const slogan = C.slogan;
  const cut = slogan.indexOf('，') + 1, s1 = slogan.slice(0, cut), s2 = slogan.slice(cut);
  const urgent = C.notices.find(n => n.level === 'urgent');

  const hero = `
<section id="top" class="hero">
  <div class="mural" id="mural">
    <h1 aria-label="${C.name}">${C.name.split('').map((ch, i) => `<span class="big" data-carve style="--k:${i}">${ch}</span>`).join('')}</h1>
    <p class="en" aria-label="${C.en}">${cell(C.en.replace(/\s+/g, ''), () => '')}</p>
    <p class="yr" aria-label="创立于 ${C.founded}"><span class="cell" data-carve>${String(C.founded).slice(0, 2)}</span><span class="cell" data-carve>${String(C.founded).slice(2)}</span></p>
    <p class="slo" aria-label="${slogan}"><span class="s1">${cell(s1, () => '')}</span><span class="s2">${cell(s2, () => '')}</span></p>
    <p class="seal" aria-hidden="true"><span data-carve>${C.name.slice(0, 1)}</span><span data-carve>${C.name.slice(1, 2)}</span><span data-carve>${C.name.slice(2, 3)}</span><span data-carve>印</span></p>
  </div>
  <div class="hearth">
    <div class="who"><p class="kind">${C.kind}</p><p>${C.intro}</p></div>
    <a class="ember" href="#notices"><b>紧急通知</b><span>${urgent.title}</span><small>${urgent.text}</small></a>
    <p class="how">拉动风箱升温，它们重新乱跳；<br>松手或向下滚动，降温，落定。</p>
  </div>
</section>`;

  const timeline = `
<section id="timeline" class="sec">
  <header class="hd"><h2>大事记</h2><p>一整块釉板，烧裂成八片。<br>炉温高时，历史没有顺序；降下来，按年份落定，用金补上裂缝。</p></header>
  <ol class="shards" id="shards">${C.timeline.map(t => `
    <li class="shard"><time class="y" datetime="${t.date.replace('.', '-')}" data-carve>${t.year}</time>
      <h3 data-carve>${latin(t.title)}</h3>
      <p><small>${t.date}</small>${esc(t.text)}</p></li>`).join('')}
  </ol>
</section>`;

  const lv = { urgent: '紧急', important: '重要', normal: '通知' };
  const notices = `
<section id="notices" class="sec">
  <header class="hd"><h2>通知</h2><p>挂在炉口的陶牌。越急的，越烫。</p></header>
  <div class="hang" id="hang">${C.notices.map((n, i) => `
    <article class="plq ${n.level}" data-level="${n.level}" style="grid-area:n${i}">
      <p class="lv"><b>${lv[n.level]}</b><time datetime="${n.date.replace(/\./g, '-')}">${n.date}</time></p>
      <h3>${words(n.title)}</h3><p class="tx">${esc(n.text)}</p>
      ${n.level === 'urgent' ? '<button type="button" class="ack">知道了，让它凉下来</button>' : ''}
    </article>`).join('')}
  </div>
</section>`;

  // 器形与项目的对应（氛围文案，只解释造型）
  const ware = {
    '#handshake': ['双耳瓶', '梅子青釉', '两只耳，等人来握。'],
    '#src-1b': ['玉壶春瓶', '天青釉', '肚子里装的话，都从一个细口里说出来。'],
    '#glassbox': ['斗笠碗', '影青釉', '胎薄到透光，里面有什么，外面看得见。'],
    '#queueman': ['五管瓶', '兔毫黑釉', '五支管并排立着，谁先谁后，各有位置。'],
    '#alchemist': ['三足炉', '窑变红釉', '进去的是铜，出来的是红。炼金术的本义。'],
    '#echo': ['陶埙', '茶叶末釉', '空的，所以能出声。']
  };
  const projects = `
<section id="projects" class="sec">
  <header class="hd"><h2>项目</h2><p>同一窑里的六件器物，形不同，釉也不同。<br>点一件，它会回一次火。</p></header>
  <ol class="shelf" id="shelf">${C.projects.map((p, i) => { const w = ware[p.url] || ['', '', '']; return `
    <li class="ware${i === 2 ? ' on' : ''}" id="${p.url.slice(1)}"><div class="vs"></div>
      <a href="${p.url}" aria-expanded="${i === 2}"><h3>${p.name}</h3><span class="ty">${p.type}　${p.year}</span><span class="ds">${p.desc}</span></a>
      <p class="more"><b>${w[0]}　${w[1]}</b><br>${w[2]}<br><i>${p.en}</i></p></li>`; }).join('')}
  </ol>
</section>`;

  const news = `
<section id="news" class="sec">
  <header class="hd"><h2>新闻</h2><p>窑温记录纸。每一次升温，都是有事发生。<span class="dsk"><br>最右边那支笔，正在记你此刻的炉温。</span></p></header>
  <div class="paper" id="paper"><canvas id="chart" aria-hidden="true"></canvas>
    <ol>${C.news.map((n, i) => `
      <li style="--n:${i}"><p><time datetime="${n.date.replace(/\./g, '-')}">${n.date}</time><b>${n.tag}</b></p><h3>${esc(n.title)}</h3><p class="tx">${esc(n.text)}</p></li>`).join('')}
    </ol>
  </div>
</section>`;

  const foot = `
<footer id="foot"><p class="big2">炉子一直没熄。<br>来坐坐。</p>
  <dl><div><dt>地点</dt><dd>${C.contact.place}</dd></div><div><dt>时间</dt><dd>${C.contact.time}</dd></div><div><dt>写信</dt><dd><a href="mailto:${C.contact.mail}">${C.contact.mail}</a></dd></div></dl>
  <p class="st">${C.stats.map(s => `${s.label} ${s.value}`).join('　')}</p>
  <a class="back" href="../../index.html">← 返回风格图册</a></footer>`;

  document.getElementById('main').innerHTML = hero + timeline + notices + projects + news + foot;
})();
