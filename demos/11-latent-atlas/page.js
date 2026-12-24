/* 由 content.js 生成页面结构（没有 WebGL 时，这里就是完整的页面） */
(function () {
  const C = window.CLUB, A = window.ATLAS, k = A.kindName;
  const nameOf = n => n.item.title || n.item.name; A.nameOf = nameOf;
  const glyph = { e: '<path d="M0-10 1.8-4.3 7-7 4.3-1.8 10 0 4.3 1.8 7 7 1.8 4.3 0 10-1.8 4.3-7 7-4.3 1.8-10 0-4.3-1.8-7-7-1.8-4.3Z"/>', p: '<path d="M0-10 2.4-4.2 8.7-5 4.8 0 8.7 5 2.4 4.2 0 10-2.4 4.2-8.7 5-4.8 0-8.7-5-2.4-4.2Z"/><circle r="2" fill="#F2EAD7"/>', w: '<circle cx="-5" cy="3" r="3.4"/><path d="M-3 0 11-9M-1.6 2 11-4M-1.8 4.4 9 1" fill="none" stroke="currentColor" stroke-width="1.3"/>', n: '<path d="M0-10 2.6-2.6 10 0 2.6 2.6 0 10-2.6 2.6-10 0-2.6-2.6Z"/>' }; A.glyph = glyph;
  const g = (q, c = '') => `<svg class="gl ${c}" viewBox="-12 -12 24 24" aria-hidden="true" fill="currentColor">${glyph[q]}</svg>`;
  const rel = id => { const r = A.L.filter(l => l[0] === id || l[1] === id).map(l => { const o = A.byId[l[0] === id ? l[1] : l[0]]; return `<a href="#${o.id}" data-go="${o.id}">${g(o.kind)}<span>${k[o.kind]}：${o.kind === 'p' ? '《' + nameOf(o) + '》' : nameOf(o)}</span></a>`; }); return r.length ? `<p class="rel"><b>有连线</b>${r.join('')}</p>` : ''; };
  const ph = t => t.split(/(?<=[：，])/).map(x => `<span class="ph">${x}</span>`).join('');
  const lv = { urgent: '紧急', important: '重要', normal: '一般' }, urgent = C.notices.find(n => n.level === 'urgent'), ui = C.notices.indexOf(urgent);
  const cn = '一二三四五六七八';
  document.getElementById('main').innerHTML = `
  <section id="top" class="hero"><i class="mark" data-st="top"></i>
    <div id="plate">
      <p class="kind">${C.kind}<span>${C.founded} 年始测</span></p>
      <h1 data-t="${C.name}">${C.name}</h1>
      <p class="en" lang="en">${C.en}</p>
      <p class="slogan">${C.slogan}</p>
      <p class="intro">${C.intro}</p>
      <a class="flag" href="#notices" data-go="n${ui}"><b>紧急</b><span>${urgent.title}</span></a>
      <p class="try">检索星图 ${['显卡', '机器人', '报名', '论文'].map(t => `<button type="button" data-q="${t}">${t}</button>`).join('')}</p>
    </div>
  </section>
  <section class="legend"><div class="panel" data-c="over" data-st="over">
    <h2>${C.timeline.length + C.projects.length + C.news.length + C.notices.length} 颗星，四块大陆</h2>
    <p>意思相近的词落在相近的地方，词越密，山越高。社团的每件事都立在自己那片词的上空。</p>
    <ul class="key">${[['e', C.timeline.length, '件大事', 'timeline'], ['p', C.projects.length, '个项目', 'projects'], ['w', C.news.length, '条新闻', 'news'], ['n', C.notices.length, '条通知', 'notices']].map(q => `<li><a href="#${q[3]}" data-go="${q[3]}">${g(q[0])}<b>${q[1]}</b>${q[2]}</a></li>`).join('')}</ul>
    <dl class="stats">${C.stats.map(s => `<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`).join('')}</dl>
    <p class="how">拖动图面可以转动它；指到任意小点，会连出它最近的五个词。</p>
  </div></section>
  <section id="timeline" class="tl"><div class="panel head" data-st="tl"><h2>大事记</h2><p>${C.timeline[0].year} 到 ${C.timeline.at(-1).year}，八颗星连成一条弧。沿着它往前走。</p></div>
    ${C.timeline.map((t, i) => `<article class="panel ev" id="e${i}" data-st="e${i}" data-c="e${i}" tabindex="-1"><div class="scale" aria-hidden="true">${C.timeline.map((q, j) => `<i class="${j === i ? 'on' : j < i ? 'past' : ''}"></i>`).join('')}</div><p class="yr">${t.year}</p><time datetime="${t.date.replace('.', '-')}">${+t.date.slice(5)} 月</time><h3>${t.title}</h3><p>${t.text}</p>${rel('e' + i)}</article>`).join('')}
  </section>
  <section id="notices" class="nt"><div class="stick" ><div class="panel ledger" data-c="notices"><h2>重要通知</h2><ol>
    ${C.notices.map((n, i) => `<li class="${n.level}" id="n${i}" data-c="n${i}" tabindex="-1"><div class="lv"><b>${lv[n.level]}</b><time datetime="${n.date.replaceAll('.', '-')}">${n.date.slice(5)}</time></div><div><h3><a href="#n${i}" data-go="n${i}">${n.title}</a></h3><p>${n.text}</p></div></li>`).join('')}</ol></div></div><i class="mark" data-st="notices" style="top:14vh"></i>
  </section>
  <section id="projects" class="pj"><i class="mark" data-st="projects" style="top:0"></i>${C.projects.map((p, i) => `<i class="mark" data-st="p${i}" style="top:${80 + i * 62}vh"></i>`).join('')}
    <div class="stick"><div class="panel head pjh" data-c="projects"><h2>项目</h2><p>六个星座，六件做出来的东西。点名字，飞过去。</p></div>
    ${C.projects.map((p, i) => `<article class="panel pd" id="p${i}" data-c="p${i}" tabindex="-1"><p class="ty">${p.type}<span>${p.year}</span></p><h3>${p.name}</h3><p class="en" lang="en">${p.en}</p><p>${p.desc}</p>${rel('p' + i)}</article>`).join('')}
    <nav class="dial" aria-label="项目索引">${C.projects.map((p, i) => `<a href="${p.url}" data-go="p${i}"><i>${cn[i]}</i><b>${p.name}</b><span>${p.type}</span></a>`).join('')}</nav></div>
  </section>
  <section id="news" class="nw"><i class="mark" data-st="news" style="top:22vh"></i><div class="stick"><h2>新闻</h2>
    ${C.news.map((n, i) => `<article class="panel clip c${i}" id="w${i}" data-c="w${i}" tabindex="-1"><p class="ty">${n.tag}<time datetime="${n.date.replaceAll('.', '-')}">${n.date}</time></p><h3><a href="#w${i}" data-go="w${i}">${ph(n.title)}</a></h3><p>${n.text}</p></article>`).join('')}</div>
  </section>
  <footer id="end" class="ft"><i class="mark" data-st="end" style="bottom:0"></i><div class="panel colo"><h2>来旧实验楼找我们</h2><dl><div><dt>地点</dt><dd>${C.contact.place}</dd></div><div><dt>时间</dt><dd>${C.contact.time}</dd></div><div><dt>来信</dt><dd><a href="mailto:${C.contact.mail}">${C.contact.mail}</a></dd></div></dl><p class="back"><a href="#top" data-go="top">回到全图</a><a href="../../index.html">← 返回风格图册</a></p></div></footer>`;
})();
