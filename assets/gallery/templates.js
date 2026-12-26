/* 模板库首页：列表、筛选、深链、复制。数据来自 data.js，加模板只需要往 DEMOS 里加一项。 */
(function () {
  var REPO = 'https://github.com/FelixFu1213/club-portal-styles', SITE = 'https://felixfu1213.github.io/club-portal-styles/';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ALL = window.DEMOS || [], list = $('#list'), still = matchMedia('(prefers-reduced-motion:reduce)');
  var hover = matchMedia('(hover:hover)').matches, saver = !!(navigator.connection && navigator.connection.saveData);
  var num = function (d) { return d.id.split('-')[0]; };
  var page = function (d) { return 'demos/' + d.id + '/index.html'; };
  var img = function (d, m) { return 'assets/gallery/' + d.id + (m ? '-m' : '') + '.jpg'; };
  var cmd = function (d) { return 'git clone --depth 1 --filter=blob:none --sparse ' + REPO + '.git my-site\ncd my-site\ngit sparse-checkout set demos/' + d.id + ' assets/fonts assets/vendor'; };

  // 命令按词换行，不在连字符处断开；textContent 与原文一致，复制不受影响
  var lines = function (t) { return t.split('\n').map(function (l, i, a) { return '<span class="ln">' + esc(l).split(' ').map(function (w) { return '<span>' + w + '</span>'; }).join(' ') + (i < a.length - 1 ? '\n' : '') + '</span>'; }).join(''); };

  /* ---------- 筛选项：值从数据里取，只有一种取值的组不显示 ---------- */
  var FACETS = [
    { k: 'tone', label: '底色', of: function (d) { return { 浅: 'light', 深: 'dark' }[d.tone] || d.tone; }, name: { light: '浅色', dark: '深色' } },
    { k: 'play', label: '玩法', of: function (d) { return /滚动/.test(d.play) ? 'scroll' : 'hands'; }, name: { scroll: '滚动着看', hands: '动手操作' } },
    { k: 'sound', label: '声音', of: function (d) { return d.sound ? 'yes' : 'no'; }, name: { yes: '有', no: '没有' } },
    { k: 'add', label: '增减条目', of: function (d) { return /要|设计/.test(d.edit || '') ? 'art' : 'text'; }, name: { text: '只改文字', art: '要动图形' } },
    { k: 'tech', label: '技术', of: function (d) { return (d.tech || []).join('+').toLowerCase(); }, name: {} }
  ];
  ALL.forEach(function (d) { FACETS[4].name[FACETS[4].of(d)] = (d.tech || []).join(' + ') || '无'; });
  FACETS = FACETS.filter(function (f) {
    f.values = []; ALL.forEach(function (d) { var v = f.of(d); if (f.values.indexOf(v) < 0) f.values.push(v); });
    return f.values.length > 1;
  });
  var state = { q: '' }, openId = '', section = '';
  var text = function (d) { return [num(d), d.n, d.tone + '色', d.mood, d.line, d.play, d.edit, d.fit, (d.tech || []).join(' '), d.sound ? '有声音' : ''].join(' ').toLowerCase(); };
  function match(d, skip) {
    var t = text(d);
    return state.q.toLowerCase().split(/\s+/).every(function (w) { return t.indexOf(w) >= 0; }) &&
      FACETS.every(function (f) { return f.k === skip || !state[f.k] || f.of(d) === state[f.k]; });
  }
  var filtered = function () { return !!state.q || FACETS.some(function (f) { return state[f.k]; }); };

  FACETS.forEach(function (f) {
    var l = document.createElement('label'); l.style.setProperty('--n', f.label.length);
    l.innerHTML = '<span>' + f.label + '</span><select data-k="' + f.k + '"><option value="">全部</option>' + f.values.map(function (v) { return '<option value="' + esc(v) + '"></option>'; }).join('') + '</select>';
    f.el = $('select', l); $('#facets').append(l);
    f.el.addEventListener('change', function () { state[f.k] = f.el.value; apply(); write(); top(); });
  });

  /* ---------- 抽屉面 ---------- */
  function shots(d, eager) {
    return '<span class="shot d"><img src="' + img(d) + '" width="1440" height="900" alt="" ' + (eager ? '' : 'loading="lazy"') + ' decoding="async"><video src="assets/gallery/' + d.id + '.webm" width="800" height="500" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video></span>' +
      '<span class="shot m"><img src="' + img(d, 1) + '" width="390" height="844" alt="" ' + (eager ? '' : 'loading="lazy"') + ' decoding="async"></span>';
  }
  function play(shot) { var v = $('video', shot); return v.play().then(function () { shot.classList.add('on'); }).catch(function () {}); }
  function stop(shot) { $('video', shot).pause(); shot.classList.remove('on'); }
  var auto = function () { return !still.matches && !saver; };
  // 触屏：只播放屏幕中间那一条里的封面，避免同时解码好几段
  var seen = hover ? null : new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.isIntersecting && auto() ? play(e.target) : stop(e.target); });
  }, { rootMargin: '-38% 0px -38% 0px' });

  ALL.forEach(function (d, i) {
    var li = d.el = document.createElement('li'); li.className = 'front'; li.id = d.id;
    li.innerHTML = '<div class="pair">' + shots(d, i < 3) + '</div>' +
      '<div class="tag"><h3><span class="no" aria-hidden="true">' + esc(num(d)) + '</span><button type="button" aria-expanded="false">' + esc(d.n) + '</button></h3><span class="pull" aria-hidden="true">拉开</span><span class="sw" aria-hidden="true">' + d.colors.map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</span></div>' +
      '<p>' + esc(d.line) + '</p><div class="meta"><span>' + esc(d.mood) + '</span><a href="' + page(d) + '" target="_blank" rel="noopener" aria-label="在线预览 ' + esc(d.n) + '，新标签页打开">在线预览</a></div>';
    var shot = $('.shot.d', li); d.btn = $('button', li);
    d.btn.addEventListener('click', function () { openId === d.id ? close(true) : open(d, true); });
    if (seen) seen.observe(shot);
    else { li.addEventListener('mouseenter', function () { if (auto() && openId !== d.id) play(shot); }); li.addEventListener('mouseleave', function () { stop(shot); }); }
    list.append(li);
  });

  /* ---------- 拉出来的抽屉 ---------- */
  var tray = document.createElement('li'); tray.className = 'tray'; tray.id = 'tray';
  var icon = function (p) { return '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="' + p + '"/></svg>'; };
  var row = function (k, v) { return v ? '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>' : ''; };
  var shown = function () { return ALL.filter(function (d) { return !d.el.hidden; }); };

  function open(d, move, instant) {
    var before = d.el.getBoundingClientRect().top;
    shut(); openId = d.id; d.el.classList.add('open'); $('.pull', d.el).textContent = '关上'; stop($('.shot.d', d.el));
    d.btn.setAttribute('aria-expanded', 'true'); d.btn.setAttribute('aria-controls', 'tray');
    tray.innerHTML = '<div class="in" role="region" aria-labelledby="tray-h"><div class="see"><div class="pair">' +
      '<a class="shot d" href="' + page(d) + '" target="_blank" rel="noopener"><img src="' + img(d) + '" width="1440" height="900" alt="' + esc(d.n) + '的桌面首屏，点开在线预览"><video src="assets/gallery/' + d.id + '.webm" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video></a>' +
      '<span class="shot m"><img src="' + img(d, 1) + '" width="390" height="844" alt="' + esc(d.n) + '的手机首屏"></span><button type="button" class="play" data-play></button></div>' +
      '<div class="take"><h5>使用这个模板 <span>在终端里运行，然后打开 ' + page(d) + '</span></h5><div class="cmd"><pre><code id="tray-cmd">' + lines(cmd(d)) + '</code></pre><button type="button" class="btn" data-copy="tray-cmd">复制命令</button></div></div></div>' +
      '<div class="info"><header><h4 id="tray-h">' + esc(d.n) + '</h4><div class="nav"><button type="button" data-go="-1" aria-label="上一个模板">' + icon('M11 3 5 9l6 6') + '</button><button type="button" data-go="1" aria-label="下一个模板">' + icon('m7 3 6 6-6 6') + '</button><button type="button" data-close aria-label="关上">' + icon('m4 4 10 10M14 4 4 14') + '</button></div></header>' +
      '<p class="line">' + esc(d.line) + '</p><div class="acts"><a class="btn main" href="' + page(d) + '" target="_blank" rel="noopener">在线预览</a><a class="btn" href="' + REPO + '/tree/main/demos/' + d.id + '" target="_blank" rel="noopener">看源码</a><button type="button" class="btn" data-share>复制链接</button></div>' +
      '<dl class="facts">' + row('气质', esc(d.mood)) + row('玩法', esc(d.play)) + row('适合', esc(d.fit)) + row('改内容', esc(d.edit)) + row('底色', esc(d.tone) + '色') + row('技术', esc((d.tech || []).join('、'))) + row('声音', d.sound ? '有' : '没有') +
      row('配色', '<span class="hex">' + d.colors.map(function (c) { return '<span><i style="background:' + esc(c) + '"></i>' + esc(c) + '</span>'; }).join('') + '</span>') + '</dl></div></div>';
    d.el.after(tray);
    var all = shown(), at = all.indexOf(d);
    $('[data-go="-1"]', tray).disabled = at <= 0; $('[data-go="1"]', tray).disabled = at >= all.length - 1;
    toggle(auto());
    setUse(d);
    if (!move) return;
    // 上方的抽屉收起会让页面变短，先把位置补回来，再滚到能看全的地方
    if (!instant) window.scrollBy({ top: d.el.getBoundingClientRect().top - before, behavior: 'instant' });
    reveal(d, instant); section = ''; write();
  }
  function reveal(d, instant) {
    var bar = $('#bar').offsetHeight + 10, y = scrollY, c = d.el.getBoundingClientRect(), t = tray.getBoundingClientRect();
    var to = Math.min(Math.max(c.top - bar, t.bottom - innerHeight + 12), t.top - bar) + y;
    window.scrollTo({ top: to, behavior: instant || still.matches ? 'instant' : 'smooth' });
  }
  function shut() {
    var d = ALL.find(function (x) { return x.id === openId; });
    if (d) { d.el.classList.remove('open'); $('.pull', d.el).textContent = '拉开'; d.btn.setAttribute('aria-expanded', 'false'); d.btn.removeAttribute('aria-controls'); }
    tray.remove(); openId = ''; return d;
  }
  function close(focus) { var d = shut(); write(); if (d && focus) { d.btn.focus({ preventScroll: true }); d.el.scrollIntoView({ block: 'nearest', behavior: 'instant' }); } }
  function toggle(on) {
    var s = $('.shot.d', tray), b = $('[data-play]', tray); b.innerHTML = icon(on ? 'M4 3h4v12H4zM10 3h4v12h-4z' : 'M5 2.5 15 9 5 15.5z'); b.setAttribute('aria-label', on ? '暂停滚动预览' : '播放滚动预览');
    on ? play(s) : stop(s);
  }
  tray.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.go) { var a = shown(), n = a[a.findIndex(function (x) { return x.id === openId; }) + +b.dataset.go]; if (n) { var g = b.dataset.go; open(n, true); var k = $('[data-go="' + g + '"]', tray); (k.disabled ? $('[data-close]', tray) : k).focus({ preventScroll: true }); } }
    else if ('close' in b.dataset) close(true);
    else if ('play' in b.dataset) toggle(!$('.shot.d', tray).classList.contains('on'));
    else if ('share' in b.dataset) copy((location.protocol === 'file:' ? SITE : location.href.split('#')[0]) + '#' + openId, b);
  });
  list.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openId) close(true); });

  /* ---------- 应用筛选 ---------- */
  function apply() {
    var n = 0;
    ALL.forEach(function (d) { var ok = match(d); d.el.hidden = !ok; if (ok) n++; else if (openId === d.id) shut(); });
    FACETS.forEach(function (f) {
      f.el.value = state[f.k] || ''; f.el.classList.toggle('on', !!state[f.k]);
      Array.prototype.forEach.call(f.el.options, function (o) { if (o.value) { var c = ALL.filter(function (d) { return f.of(d) === o.value && match(d, f.k); }).length; o.textContent = (f.name[o.value] || o.value) + (o.value === state[f.k] ? '' : '（' + c + '）'); } });
    });
    if (openId) { var a = shown(), i = a.findIndex(function (x) { return x.id === openId; }); $('[data-go="-1"]', tray).disabled = i <= 0; $('[data-go="1"]', tray).disabled = i >= a.length - 1; }
    var used = FACETS.filter(function (f) { return state[f.k]; });
    $('#count').textContent = filtered() ? n + ' / ' + ALL.length + ' 个模板' : '共 ' + ALL.length + ' 个模板';
    $('#more').textContent = '筛选' + (used.length ? ' ' + used.length : '');
    $('#clear').hidden = !filtered(); $('#none').hidden = n > 0; list.hidden = !n;
    if (!n) $('#nonetext').textContent = '没有模板同时符合：' + (state.q ? ['“' + state.q + '”'] : []).concat(used.map(function (f) { return f.label + '“' + (f.name[state[f.k]] || state[f.k]) + '”'; })).join('、') + '。去掉一两个条件再试。';
    if ($('#q').value.trim() !== state.q) $('#q').value = state.q;
  }
  // 翻到半路再筛选时，回到结果的开头
  function top() { var y = $('main').getBoundingClientRect().top - $('#bar').offsetHeight; if (y < 0) window.scrollBy({ top: y, behavior: 'instant' }); }
  function clear() { state = { q: '' }; apply(); write(); $('#q').focus({ preventScroll: true }); }
  $('#clear').addEventListener('click', clear); $('#noneclear').addEventListener('click', clear);
  $('#q').addEventListener('input', function () { state.q = this.value.trim(); apply(); write(); top(); });
  $('#more').addEventListener('click', function () { this.setAttribute('aria-expanded', String(this.getAttribute('aria-expanded') !== 'true')); });

  /* ---------- 地址：#模板或小节&tone=light&q=… ---------- */
  function write() {
    var p = [openId || section].concat(FACETS.map(function (f) { return state[f.k] ? f.k + '=' + encodeURIComponent(state[f.k]) : ''; }), state.q ? 'q=' + encodeURIComponent(state.q) : '').filter(Boolean).join('&');
    try { history.replaceState(null, '', p ? '#' + p : location.href.split('#')[0]); } catch (e) {}
  }
  function read(instant) {
    var id = '', next = { q: '' };
    location.hash.slice(1).split('&').forEach(function (s) {
      var i = s.indexOf('='), v; try { v = decodeURIComponent(i < 0 ? s : s.slice(i + 1)); } catch (e) { return; }
      if (i < 0) { id = v || id; return; }
      var k = s.slice(0, i), f = FACETS.find(function (x) { return x.k === k; });
      if (k === 'q') next.q = v.trim(); else if (f && f.values.indexOf(v) >= 0) next[k] = v;
    });
    state = next;
    var d = ALL.find(function (x) { return x.id === id; });
    if (d && !match(d)) state = { q: '' }; // 指名要看的模板被筛掉时，以模板为准
    apply();
    section = !d && /^(use|refs|list)$/.test(id) ? id : '';
    if (d) open(d, true, instant); else { if (openId) shut(); if (section) go(section); }
  }
  function go(id) { var el = document.getElementById(id); el.scrollIntoView({ behavior: 'instant' }); el.focus({ preventScroll: true }); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a) return;
    e.preventDefault(); shut(); section = a.getAttribute('href').slice(1); write(); go(section);
  });
  window.addEventListener('hashchange', function () { read(true); });

  /* ---------- 复制：剪贴板接口 → execCommand → 选中让人自己按 ---------- */
  function old(t) {
    var a = document.createElement('textarea'), f = document.activeElement; a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.append(a); a.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); if (f) f.focus({ preventScroll: true }); return ok;
  }
  function copy(t, b, src) {
    var say = function (s, live) { b.dataset.was = b.dataset.was || b.textContent; b.textContent = s; $('#live').textContent = live || s; clearTimeout(b.timer); b.timer = setTimeout(function () { b.textContent = b.dataset.was; $('#live').textContent = ''; }, 2600); };
    var fail = function () {
      if (old(t)) return say('已复制');
      if (src) { getSelection().selectAllChildren(src); say('已选中，请按 Ctrl+C', '没能自动复制，文字已选中，请按 Ctrl+C，Mac 上按 Command+C'); }
      else window.prompt('没能自动复制，请手动复制这个链接：', t);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { say('已复制'); }, fail); else fail();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-copy]'); if (b) { var s = document.getElementById(b.dataset.copy); copy(s.textContent, b, s); } });

  /* ---------- 怎么用 / 参考站 ---------- */
  var which = $('#which');
  which.innerHTML = ALL.map(function (d) { return '<option value="' + d.id + '">' + esc(num(d) + ' ' + d.n) + '</option>'; }).join('');
  function setUse(d) {
    which.value = d.id; $('#use-cmd').innerHTML = lines(cmd(d)); $('#use-path').textContent = page(d); $('#use-dir').textContent = 'demos/' + d.id;
    $('#use-jump').innerHTML = lines('<!doctype html>\n<meta charset="utf-8">\n<title>你们的社名</title>\n<meta http-equiv="refresh" content="0; url=' + page(d) + '">');
  }
  which.addEventListener('change', function () { setUse(ALL.find(function (d) { return d.id === which.value; })); });
  if (ALL[0]) setUse(ALL[0]);
  $('#total').textContent = ' ' + ALL.length + ' 个';
  $('#reflist').innerHTML = (window.REFS || []).map(function (r) { return '<li><a href="' + esc(r.u) + '" target="_blank" rel="noopener noreferrer"><img src="assets/refs/' + r.k + '.jpg" width="128" height="80" alt="" loading="lazy" decoding="async"><span><b>' + esc(r.n) + '</b><span>' + esc(r.t) + '</span></span></a></li>'; }).join('');

  var size = function () { document.documentElement.style.setProperty('--barh', $('#bar').offsetHeight + 'px'); };
  new ResizeObserver(size).observe($('#bar')); size();
  read(true);
  // 字体换上来后行高会变，深链的位置再对一次；用户已经动过就不打扰
  var moved = false; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, function () { moved = true; }, { once: true, passive: true }); });
  if (document.fonts) document.fonts.ready.then(function () { if (moved) return; var d = ALL.find(function (x) { return x.id === openId; }); if (d) reveal(d, true); else if (section) go(section); });
})();
