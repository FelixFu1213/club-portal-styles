/* 语义内容只有这一份：有 WebGL 时它贴在纸面上当热区，没有时自己排成一份平面社刊。 */
(function () {
  const C = window.CLUB, $ = s => document.querySelector(s), esc = s => s;
  $('.logo').innerHTML = `<b>${C.name}</b><span>社刊</span>`;
  const lv = { urgent: '紧急', important: '重要', normal: '通知' };
  $('main').innerHTML = `
<section id="s-time" data-k="time"><span class="anchor" id="top"></span><span class="anchor" id="timeline"></span>
  ${C.timeline.map(e => `<span class="anchor yr" id="y${e.year}"></span>`).join('')}
  <div class="stage">
    <div class="hero"><h1><span class="flat">${C.name}</span><em>${C.slogan}</em></h1><p>${C.intro}</p></div>
    <div class="flat stats">${C.stats.map(s => `<span><b>${s.value}</b>${s.label}</span>`).join('')}</div>
    ${C.timeline.map((e, i) => `<article class="hot year" data-i="${i}"><time>${e.date}</time><h3>${e.title}</h3><p>${e.text}</p></article>`).join('')}
    <div class="index"><h2>大事记</h2><div class="years"><svg aria-hidden="true"><path/></svg>${C.timeline.map(e => `<a href="#y${e.year}" aria-label="${e.year} 年：${e.title}">${e.year}</a>`).join('')}</div></div>
  </div></section>
<section id="s-note" data-k="note"><span class="anchor" id="notices"></span><div class="stage"><h2 class="side">重要通知</h2>
  ${C.notices.map((n, i) => `<article class="hot note ${n.level}" data-i="${i}"><span class="lv">${lv[n.level]}</span> <time>${n.date}</time><h3>${n.title}</h3><p>${n.text}</p></article><button class="hot stub" data-i="${i}" aria-pressed="false" aria-label="撕下回执：${n.title}">撕下回执</button>`).join('')}
  </div></section>
<section id="s-proj" data-k="proj"><span class="anchor" id="projects"></span><div class="stage"><h2 class="top">项目<small>抽一条书签，看它夹在哪一年</small></h2>
  ${C.projects.map((p, i) => `<a class="hot rib" data-i="${i}" href="${p.url}" aria-expanded="false"><b>${p.name}</b> <i>${p.en}</i> <span>${p.type}</span> <span>${p.desc}</span></a><a class="hot jump" data-i="${i}" href="#y${p.year}" tabindex="-1">翻到 ${p.year} 年那一折</a>`).join('')}
  </div></section>
<section id="s-news" data-k="news"><span class="anchor" id="news"></span><div class="stage"><h2 class="side">新闻增刊</h2>
  ${C.news.map((n, i) => `<a class="hot nw" data-i="${i}" href="#news-${i + 1}"><time>${n.date}</time> <span>${n.tag}</span><h3>${n.title}</h3><p>${n.text}</p></a>`).join('')}
  </div></section>
<section id="s-foot" data-k="foot"><span class="anchor" id="contact"></span><div class="stage">
  <div class="hot colo"><h2>找到我们</h2><p>${C.contact.place}</p><p>${C.contact.time}</p></div><a class="hot mail" href="mailto:${C.contact.mail}">${C.contact.mail}</a>
  <footer><a href="#top">从头再展开一次</a><a href="../../index.html">← 返回风格图册</a></footer></div></section>`;
})();
