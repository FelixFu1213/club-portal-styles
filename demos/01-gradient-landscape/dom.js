/* 内容 → DOM。没有 WebGL 时这一份就是完整网站。 */
(function () {
  'use strict';
  const C = window.CLUB, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 竖排里的短数字横置（纵中横）
  const tcy = s => esc(s).replace(/(^|[^\dA-Za-z:.\-])(\d{1,3})(?![\d:.A-Za-z\-])/g, '$1<span class="tcy">$2</span>');
  const CN = '〇一二三四五六七八九';
  const cy = y => String(y).replace(/\d/g, d => CN[d]);
  const cm = m => ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'][+m];
  const cd = d => { d = +d; return d <= 10 ? (d === 10 ? '十' : CN[d]) : d < 20 ? '十' + CN[d - 10] : d === 20 ? '二十' : d < 30 ? '廿' + CN[d - 20] : d === 30 ? '三十' : '三十一'; };
  const cdate = s => { const a = s.split('.'); return cm(a[1]) + '月' + (a[2] ? cd(a[2]) + '日' : ''); };
  window.CN_YEAR = cy;

  $('#h-name').textContent = C.name;
  $('#h-slogan').textContent = C.slogan;
  $('#h-intro').textContent = C.intro;
  $('#h-stats').innerHTML = C.stats.map(s => `<div><dt>${esc(s.label)}</dt><dd>${s.value}</dd></div>`).join('');
  const u = C.notices.find(n => n.level === 'urgent');
  $('#h-hot').innerHTML = `<i class="chop">急</i><span>${esc(u.title)}</span>`;

  $('#timeline').insertAdjacentHTML('beforeend', C.timeline.map((e, i) => `
    <article class="stop ${i % 2 ? 'L' : 'R'}" id="y${e.year}">
      <div class="ins" data-veil="1">
        <p class="yr"><time datetime="${e.date.replace('.', '-')}">${cy(e.year)}</time></p>
        <h3>${tcy(e.title)}</h3>
        <p class="tx"><span class="mo">${cdate(e.date)}</span>${tcy(e.text)}</p>
      </div>
    </article>`).join(''));

  const lv = { urgent: '急', important: '要', normal: '' };
  $('#n-list').innerHTML = C.notices.map(n => `
    <article class="bang ${n.level}" ${n.level === "urgent" ? "" : 'data-veil="1"'}>
      ${lv[n.level] ? `<i class="chop" aria-label="${n.level === 'urgent' ? '紧急' : '重要'}">${lv[n.level]}</i>` : ''}
      <h3>${tcy(n.title)}</h3>
      <p>${tcy(n.text)}</p>
      <time datetime="${n.date.replace(/\./g, '-')}">${cdate(n.date)}</time>
    </article>`).join('');

  $('#p-tags').innerHTML = C.projects.map((p, i) => `
    <li style="--i:${i}"><a href="${esc(p.url)}" data-i="${i}" aria-controls="p-notes"><b>${esc(p.name)}</b><small>${esc(p.type)}</small></a></li>`).join('');
  $('#p-notes').innerHTML = C.projects.map((p, i) => `
    <article class="note ${i < 3 ? 'l' : 'r'}" data-veil="1" id="${esc(p.url.slice(1))}" data-i="${i}">
      <h3>${esc(p.name)}</h3><p class="en">${esc(p.en)}　${cy(p.year)}　${esc(p.type)}</p><p>${esc(p.desc)}</p>
    </article>`).join('');

  $('#w-list').innerHTML = C.news.map((n, i) => `
    <article class="ba" ${i ? '' : 'data-first'}>
      <p class="mt"><i class="tag">${esc(n.tag)}</i><time datetime="${n.date.replace(/\./g, '-')}">${cdate(n.date)}</time></p>
      <h3>${tcy(n.title)}</h3>
      <p class="tx">${tcy(n.text)}</p>
    </article>`).join('');

  $('#f-ct').innerHTML = `<p class="nm">${esc(C.name)}<span>${esc(C.kind)}</span></p><p>${esc(C.contact.place)}</p><p>${esc(C.contact.time)}</p><p><a href="mailto:${esc(C.contact.mail)}">${esc(C.contact.mail)}</a></p>`;
})();
