(() => {
'use strict';
const D = window.CLUB, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LV = { urgent: '紧急', important: '重要', normal: '通知' };

/* ================= 内容 ================= */
// 标题拆成可被冲击的字；标点跟着前一个字走，拉丁词不拆
const split = (s, strip = true) => {
  const t = s.match(/[《「“（]*(?:[A-Za-z0-9][A-Za-z0-9\-.]*|[^\s《「“（])[，。、：；！？》」”）·]*|\s+/g) || [s];
  const h = t.map(x => /^\s+$/.test(x) ? ' ' : `<span class="c">${esc(x)}</span>`).join('');
  return `<span class="${strip ? 's' : ''}${/^[《「]/.test(s) ? ' hang' : ''}" role="text" aria-label="${esc(s)}">${h}</span>`;
};
const pot = (s, tag = 'h2', id = '') => `<${tag} class="pot head"${id ? ` id="${id}"` : ''} aria-label="${s}">${[...s].map(c => `<b aria-hidden="true"><span class="c">${c}</span></b>`).join('')}</${tag}>`;
const p = s => `<p><span class="s">${esc(s)}</span></p>`;
const [sa, sb] = [D.slogan.slice(0, D.slogan.indexOf('，') + 1), D.slogan.slice(D.slogan.indexOf('，') + 1)];
const urgent = D.notices.find(n => n.level === 'urgent') || D.notices[0];
const SECS = [['timeline', '大事记'], ['notices', '通知'], ['projects', '项目'], ['news', '新闻']];

$('#bar').innerHTML = `<a class="home" href="#hero">${D.name}</a>
  <div class="meter"><canvas width="400" height="60" aria-hidden="true"></canvas><output aria-label="膜电位"></output></div>
  <nav aria-label="板块">${SECS.map(([i, t]) => `<a href="#${i}">${t}${i === 'notices' ? '<i title="有紧急通知"></i>' : ''}</a>`).join('')}</nav>`;

$('#main').innerHTML = `
<section id="hero" data-form="hero">
  <div class="big">${pot(D.name, 'h1').replace('pot head', 'pot')}</div>
  <div class="line"><em>−70.0 mV</em><span>阈值 −55 mV</span></div>
  <i class="anchor" style="width:var(--hw);left:var(--hx);top:var(--hy)"></i>
  <div class="fg">
    <p class="slogan"><span>${split(sa, false)}</span><span class="b">${split(sb, false)}</span></p>
    <div class="foot">
      <p>${esc(D.kind)}。<br>靠近它，电位会升高；越过阈值，它就放电。</p>
      <a class="urgent" href="#notices"><small>紧急通知 ${urgent.date.slice(5)}</small>${esc(urgent.title)}</a>
      <button id="inject" type="button"><span>注入电流</span></button>
    </div>
  </div>
</section>
<section id="about" data-form="about">
  <i class="anchor"></i>
  <div class="fg"><p>${split(D.intro)}</p>
  <dl>${D.stats.map((s, i) => `<div style="--fs:${['clamp(84px,12.4vw,230px)', 'clamp(56px,6vw,110px)', 'clamp(72px,8.4vw,150px)', 'clamp(120px,19vw,340px)'][i]}"><dt><span class="s">${s.label}</span></dt><dd><span class="s"><span class="c">${s.value}</span></span></dd></div>`).join('')}</dl></div>
</section>
<section id="timeline" data-form="timeline" tabindex="-1">
  <div class="stage"><div class="stick"><i class="anchor"></i></div></div>
  <div class="fg">${pot('大事记')}
  <ol>${D.timeline.map(e => `<li><time>${e.date}</time><h3>${split(e.title)}</h3>${p(e.text)}</li>`).join('')}</ol></div>
</section>
<section id="notices" data-form="notices" tabindex="-1">
  <div class="bg"></div>
  <div class="fg">${pot('通知')}
  <div class="n0 nt"><i class="anchor"></i><span class="tag c">${LV[D.notices[0].level]}</span><time><span class="s">${D.notices[0].date}</span></time><h3>${split(D.notices[0].title)}</h3>${p(D.notices[0].text)}</div>
  <ol class="rest">${D.notices.slice(1).map((n, i) => `<li class="n${i + 1} nt">${n.level !== 'normal' ? `<span class="tag c">${LV[n.level]}</span>` : ''}<time><span class="s">${n.date}</span></time><h3>${split(n.title)}</h3>${p(n.text)}</li>`).join('')}</ol></div>
</section>
<section id="projects" data-form="projects" tabindex="-1">
  <div class="fg">${pot('项目')}
  <ul>${D.projects.map((x, i) => `<li><a class="proj${[1, 0, 1, 0, 1, 0][i] ? ' r' : ''}" href="${x.url}" data-i="${i}"><i class="orb"></i><span><span class="nm">${split(x.name)}</span><span class="mt"><span class="s">${esc(x.en)}</span><span class="s" style="font:inherit">${esc(x.type)} / ${x.year}</span></span></span></a></li>`).join('')}</ul></div>
</section>
<section id="news" data-form="news" tabindex="-1">
  <div class="stage"><div class="stick"><i class="anchor"></i></div></div>
  <div class="fg">${pot('新闻')}
  <ol>${D.news.map(n => `<li><div class="row"><b>${n.tag}</b><time><span class="s">${n.date}</span></time></div><h3>${split(n.title)}</h3>${p(n.text)}</li>`).join('')}</ol></div>
</section>
<footer id="contact" data-form="footer">
  <div class="fg"><p class="last" aria-label="${sb}"><span aria-hidden="true">${split(sb.slice(0, 2), false)}</span><span class="r2" aria-hidden="true">${split(sb.slice(2, 4), false)}<i class="anchor"></i></span></p>
  <dl><div><dt>地点</dt><dd>${D.contact.place}</dd></div><div><dt>时间</dt><dd>${D.contact.time}</dd></div><div><dt>来信</dt><dd><a href="mailto:${D.contact.mail}">${D.contact.mail}</a></dd></div></dl>
  <div class="end"><span>${D.name} ${D.founded}</span><button type="button" id="snd" aria-pressed="false">声音：关</button><button type="button" id="calm" aria-pressed="false">放电闪光：开</button><a class="back" href="../../index.html">← 返回风格图册</a></div></div>
</footer>`;

/* ================= 状态 ================= */
let W = innerWidth, H = innerHeight, mob = W <= 760;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
class Sp { constructor(x, k = 60, c = 13) { this.x = this.t = x; this.v = 0; this.k = k; this.c = c; }
  step(dt) { if (RM) { this.x = this.t; return this.x; } const n = Math.ceil(dt / .009); dt /= n; for (let i = 0; i < n; i++) { this.v += (this.k * (this.t - this.x) - this.c * this.v) * dt; this.x += this.v * dt; } return this.x; } }
const S = { x: new Sp(0, 70, 14), y: new Sp(0, 90, 17), r: new Sp(.0, 46, 9), sph: new Sp(1, 40, 12), spk: new Sp(0, 46, 9), ring: new Sp(0, 34, 11), live: new Sp(.9, 30, 10),
  tilt: new Sp(.5, 26, 9), roll: new Sp(-.3, 26, 9), idx: new Sp(0, 34, 9), ringA: new Sp(0, 30, 10), burst: new Sp(0, 170, 9), year: new Sp(0, 50, 14), yMix: new Sp(0, 60, 15), tag: new Sp(0, 30, 11), tMix: new Sp(0, 60, 14), ch: new Sp(0, 26, 9), str: new Sp(0, 30, 11) };
const B = D.projects.slice(0, 6).map(() => ({ x: new Sp(0, 80, 15), y: new Sp(0, 110, 19), z: new Sp(0, 80, 14), r: new Sp(0, 60, 11), e: new Sp(0, 60, 14), a: Math.random() * 6, w: .35 }));
const N = [0, 1, 2, 3].map(() => ({ d: [0, 1, 0], l: new Sp(0, 90, 9) }));
let V = .12, T = 0, form = 'hero', fire = null, count = 0, calm = RM, refr = 0, sel = -1, hov = -1, nHov = -1, lastInput = -1e9, idleShots = 0, inj = 0, hold = false;
const P = { x: -1e4, y: -1e4, on: false, sp: 0 };
if (RM) document.documentElement.classList.add('fired');

/* ================= WebGL ================= */
const cv = $('#metal'); let gl, prog, U = {}, q = 1, tex = {};
const FORM_YAW = { hero: 0, about: 1.1, timeline: 2.2, notices: .4, projects: 1.6, news: -.35, footer: .2 };
const yaw = new Sp(0, 14, 7);
function initGL() {
  gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw 0;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, LT_VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, LT_FRAG.replace('precision highp int;', 'precision highp int;\n#define HQ')));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const l = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  const n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(prog, i), k = a.name.replace('[0]', ''); U[k] = gl.getUniformLocation(prog, a.name); }
  tex.env = mkTex(0); tex.txt = mkTex(1);
  gl.uniform1i(U.uEnv, 0); gl.uniform1i(U.uTxt, 1);
  paintEnv(false); paintTxt();
}
function mkTex(u) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, u ? gl.CLAMP_TO_EDGE : gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
// 反射环境：一间手绘的摄影棚（等距柱状投影）。u=.5 是相机身后。
function paintEnv(text) {
  const w = 2048, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, h);
  [[0, '#0a0c0b'], [.16, '#0d100f'], [.27, '#2b322f'], [.38, '#93a09a'], [.47, '#eaf2ed'], [.492, '#f6fcf8'], [.497, '#020303'], [.57, '#060707'], [.68, '#39423e'], [.78, '#a3afa9'], [.88, '#dfe8e3'], [1, '#f0f6f2']].forEach(s => g.addColorStop(...s));
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const soft = (cx, cy, rw, rh, col, bl) => { for (const o of [-w, 0, w]) { x.save(); x.filter = `blur(${bl}px)`; x.fillStyle = col; x.fillRect(cx * w - rw / 2 + o, cy * h - rh / 2, rw, rh); x.restore(); } };
  // 相机身后压暗，保证正面有深色可反射
  for (const o of [0]) { const r = x.createRadialGradient(w * .5 + o, h * .46, 20, w * .5 + o, h * .46, 330); r.addColorStop(0, 'rgba(3,4,4,.96)'); r.addColorStop(.6, 'rgba(3,4,4,.75)'); r.addColorStop(1, 'rgba(3,4,4,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h * .497); }
  soft(.36, .24, 250, 150, '#ffffff', 5);           // 主柔光箱
  soft(.36, .24, 6, 158, '#0a0c0b', 1); 
  soft(.61, .30, 26, 300, '#ffffff', 2);            // 竖灯管
  soft(.645, .30, 9, 300, '#dfe8e3', 1.5);
  soft(.86, .20, 330, 60, '#f3f8f5', 7);
  soft(.12, .33, 40, 190, '#e8efeb', 4);
  soft(.50, .06, 900, 26, '#cfd9d4', 5);
  soft(.47, .66, 420, 12, '#aeb9b3', 3);            // 地面反光条
  soft(.20, .74, 300, 30, '#8d9993', 8);
  soft(.755, .40, 13, 330, '#b6ff2e', 2);           // 唯一的酸绿灯
  soft(.27, .60, 170, 7, '#b6ff2e', 2);
  if (text) { x.fillStyle = '#050606'; x.textBaseline = 'alphabetic'; x.font = '900 74px "Unbounded"';
    for (let i = -1; i < 3; i++) x.fillText(D.en, i * 1024 + 560 - 130, h * .487);
    x.font = '900 120px "Noto Sans SC"'; x.fillStyle = '#dfe8e3'; x.save(); x.translate(w * .5, h * .60); x.textAlign = 'center'; x.fillText(D.slogan, 0, 60); x.restore(); }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.env);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
}
function paintTxt() {
  const cw = 1024, ch = 512, c = document.createElement('canvas'); c.width = cw * 4; c.height = ch * 3; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  [...D.timeline.slice(0, 8).map(e => [String(e.year), '"Unbounded"']), ...D.news.slice(0, 4).map(n => [n.tag, '"Noto Sans SC"'])].forEach(([s, f], i) => {
    x.textAlign = 'left'; x.font = `900 300px ${f}`; let m = x.measureText(s); const iw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, ih = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    x.save(); x.translate((i % 4) * cw + cw / 2, (i >> 2) * ch + ch / 2); const sx = (cw - 50) / iw, sy = Math.min((ch - 50) / ih, sx * 2.4); x.scale(sx, sy);
    x.textAlign = 'left'; x.fillText(s, m.actualBoundingBoxLeft - iw / 2, m.actualBoundingBoxAscent - ih / 2); x.restore();
  });
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex.txt);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
}
function noGL(e) { if (e && e.message) console.info(e.message); gl = null; document.documentElement.classList.add('no-gl'); cv.style.display = 'none'; }
try { initGL(); } catch (e) { noGL(e); }
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); noGL(); });
if (gl && document.fonts) Promise.all([document.fonts.load('900 60px "Unbounded"', D.en + '0123456789'), document.fonts.load('900 60px "Noto Sans SC"', D.slogan + D.news.map(n => n.tag).join(''))]).then(() => { if (gl) { paintEnv(true); paintTxt(); dirty = true; } }).catch(() => {});

/* ================= 布局缓存 ================= */
let L = {}, dirty = true;
const pots = $$('.pot').map(el => ({ el, b: $$('b', el).map((b, i) => ({ el: b, t: +getComputedStyle(b).getPropertyValue('--t') || 1, s: new Sp(el.tagName === 'H1' ? 1 : .25, 60, 7), last: 0 })), hero: el.tagName === 'H1', top: 0 }));
function docRect(e) { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }; }
function layout() {
  W = document.documentElement.clientWidth; H = innerHeight; mob = W <= 760;
  const hs = $('#hero').style;
  hs.setProperty('--hw', mob ? '66vw' : `${Math.min(W * .40, H * .65)}px`); hs.setProperty('--hx', mob ? '36vw' : '56.5vw'); hs.setProperty('--hy', mob ? '21svh' : '12.5svh');
  L.sec = $$('[data-form]').map(e => ({ id: e.dataset.form, ...docRect(e) }));
  L.anc = {}; for (const s of $$('[data-form]')) { const a = $('.anchor', s); if (a) L.anc[s.dataset.form] = { el: a, stick: !!a.closest('.stick') }; }
  L.li = $$('#timeline li').map(docRect); L.nw = $$('#news li').map(docRect); L.orb = $$('.orb').map(docRect); L.nt = $$('.nt').map((e, i) => { const a = docRect(i ? e : $('h3 .s', e)); if (i) a.w = Math.max(...['h3 .s', 'p .s', '.tag', 'time'].map(q => $(q, e)).filter(Boolean).map(x => x.getBoundingClientRect().right)) - a.x; return a; });
  L.bg = docRect($('#notices .bg')); L.na = docRect($('#notices .anchor'));
  const h1 = $('#hero h1'), fs = parseFloat(getComputedStyle(h1).fontSize); L.fs = fs;
  const base = $('#hero .big').getBoundingClientRect().bottom + scrollY; L.base = base; L.line = mob ? H * .345 : Math.max(H * .098, 74); 
  L.full = (base - L.line) / (fs * .862);
  $('#hero .line').style.top = L.line + 'px';
  $('#hero .line em').style.left = $('#hero h1 b:nth-child(2)').getBoundingClientRect().left + fs * .06 + 'px';
  for (const o of pots) { o.top = docRect(o.el).y; for (const b of o.b) b.t = +getComputedStyle(b.el).getPropertyValue('--t') || 1;
    if (!o.hero) { const m = Math.max(...o.b.map(b => b.t)); o.el.style.height = (m * .9) + 'em'; } }
  L.top = docRect($('#main')).y;
  resize(); dirty = true;
}
function resize() { if (!gl) return; const s = Math.min(devicePixelRatio || 1, 1.75) * q; const w = Math.round(W * s), h = Math.round(H * s);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } }
const wx = x => (x - W / 2) / (H / 2), wy = y => (H / 2 - y) / (H / 2), px = x => x * H / 2 + W / 2, py = y => H / 2 - y * H / 2;

/* ================= 输入 ================= */
addEventListener('pointermove', e => { const d = Math.hypot(e.clientX - P.x, e.clientY - P.y); if (P.on) P.sp = Math.min(P.sp + d * .0016, 1); P.x = e.clientX; P.y = e.clientY; P.on = true; lastInput = performance.now(); dirty = true; }, { passive: true });
addEventListener('pointerdown', e => { P.x = e.clientX; P.y = e.clientY; P.on = true; lastInput = performance.now(); if (near() < 1.05 && !e.target.closest('a,button')) inj += .3; }, { passive: true });
const off = e => { if (e.pointerType === 'touch') P.on = false; hold = false; };
addEventListener('pointerup', off); addEventListener('pointercancel', off); document.documentElement.addEventListener('pointerleave', () => P.on = false);
addEventListener('scroll', () => { dirty = true; lastInput = performance.now(); }, { passive: true });
const ib = $('#inject'); ib.addEventListener('pointerdown', () => { hold = true; inj += .16; }); ib.addEventListener('click', e => { if (e.detail === 0) inj += .45; else inj += .1; }); ib.addEventListener('contextmenu', e => e.preventDefault());
$$('.proj').forEach((a, i) => { a.addEventListener('pointerenter', () => hov = i); a.addEventListener('pointerleave', () => hov = -1); a.addEventListener('focus', () => hov = i); a.addEventListener('blur', () => hov = -1); a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(i); }); });
$$('.nt').forEach((a, i) => { a.addEventListener('pointerenter', () => nHov = i); a.addEventListener('pointerleave', () => nHov = -1); });
$('#calm').addEventListener('click', e => { calm = !calm; e.target.setAttribute('aria-pressed', calm); e.target.textContent = '放电闪光：' + (calm ? '关' : '开'); });
if (RM) $('#calm').textContent = '放电闪光：关';
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('proj')) return; const t = document.getElementById(a.hash.slice(1)); if (!t) return; e.preventDefault(); if (sel >= 0) close(false);
  scrollTo({ top: t.id === 'hero' ? 0 : t.getBoundingClientRect().top + scrollY + (t.id === 'notices' ? W * .03 : 0), behavior: RM ? 'instant' : 'smooth' }); history.replaceState(null, '', a.hash); t.focus({ preventScroll: true }); });

/* 项目展开：六个子体收回成一个 */
const sheet = $('#sheet'); let back = null;
function open(i) {
  const x = D.projects[i]; sel = i; back = document.activeElement;
  const rel = [...D.news.map(n => ({ n, h: '#news' })), ...D.timeline.map(n => ({ n, h: '#timeline' }))].filter(o => (o.n.title + o.n.text).includes(x.name));
  sheet.innerHTML = `<div class="in"><i class="anchor"></i><div class="en"><span class="s">${esc(x.en)}</span></div><h2 id="sheet-name" class="${x.name.length > 3 ? 'l5' : ''}">${split(x.name, false)}</h2>
    <div class="desc"><span class="s">${esc(x.type)}，${x.year}。${esc(x.desc)}</span></div>
    ${rel.length ? `<p class="rel"><span class="s">提到它的记录：${rel.map(o => `<a href="${o.h}">${esc(o.n.title)}</a>`).join('、')}</span></p>` : ''}
    <div class="act"><button type="button" class="x">收回</button><button type="button" class="alt nx">下一个：${esc(D.projects[(i + 1) % 6].name)}</button></div></div>`;
  sheet.hidden = false; document.documentElement.classList.add('open'); history.replaceState(null, '', x.url);
  $('.x', sheet).onclick = () => close(); $('.nx', sheet).onclick = () => { const b = back; open((i + 1) % 6); back = b; }; $('.x', sheet).focus({ preventScroll: true });
  S.burst.v += 3; dirty = true;
}
function close(f = true) { if (sel < 0) return; sel = -1; sheet.hidden = true; document.documentElement.classList.remove('open'); history.replaceState(null, '', '#projects'); if (f && back) back.focus({ preventScroll: true }); dirty = true; }
addEventListener('keydown', e => { if (sel < 0) return; if (e.key === 'Escape') close(); if (e.key === 'Tab') { const f = $$('a,button', sheet), a = document.activeElement; if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } } });

/* ================= 声音（默认关） ================= */
let ac = null, osc, gn, flt;
$('#snd').addEventListener('click', e => {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); gn = ac.createGain(); gn.gain.value = 0; flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = 9; osc = [41, 41.4, 82.3].map(f => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(flt); o.start(); return o; }); flt.connect(gn); gn.connect(ac.destination); ac.on = false; }
  ac.on = !ac.on; ac.resume(); gn.gain.setTargetAtTime(ac.on ? .05 : 0, ac.currentTime, .2); e.target.setAttribute('aria-pressed', ac.on); e.target.textContent = '声音：' + (ac.on ? '开' : '关');
});
function boom() { if (!ac || !ac.on) return; const t = ac.currentTime, n = ac.createBuffer(1, ac.sampleRate * 1.2, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7);
  const s = ac.createBufferSource(); s.buffer = n; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(9000, t); f.frequency.exponentialRampToValueAtTime(120, t + .7); const g = ac.createGain(); g.gain.value = .35; s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
  const o = ac.createOscillator(), h = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(28, t + .5); h.gain.setValueAtTime(.6, t); h.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(h); h.connect(ac.destination); o.start(); o.stop(t + 1.2); }

/* ================= 放电 ================= */
const PRE = .15, chars = new Map(), ac2 = $('#arcs').getContext('2d'); let arcs = [], arcT = 0, arcDirty = false, arcTick = 0;
const core = () => { if (form === 'projects' && sel < 0 || sel >= 0) { let b = 0, m = 1e9; B.forEach((o, i) => { const d = Math.hypot(px(o.x.x) - P.x, py(o.y.x) - P.y) / Math.max(o.r.x, .01); if (d < m) { m = d; b = i; } }); if (sel >= 0) b = sel; return { x: px(B[b].x.x), y: py(B[b].y.x), r: B[b].r.x * H / 2, i: b }; } return { x: px(S.x.x), y: py(S.y.x), r: S.r.x * H / 2, i: -1 }; };
function near() { const c = core(); return P.on ? Math.hypot(P.x - c.x, P.y - c.y) / Math.max(c.r, 20) : 9; }
function shoot() { if (fire || refr > 0) return; const c = core(); fire = { t: 0, c, bang: false, pw: form === 'hero' ? 1 : .8, seed: Math.random() * 50 }; lastInput = performance.now(); }
function bang() {
  const f = fire, c = f.c, pw = f.pw; f.bang = true; count++; V = 1.6; refr = 2.2; inj = 0; idleShots++;
  S.burst.v += 17 * pw; boom(); document.documentElement.classList.add('fired');
  if (form !== 'projects' && sel < 0) B.forEach((o, i) => { const a = i / 6 * 6.283 + Math.random() * .7, s = 5 + Math.random() * 6; o.x.x = S.x.x; o.y.x = S.y.x; o.z.x = 0; o.x.v = Math.cos(a) * s; o.y.v = Math.sin(a) * s; o.z.v = (Math.random() - .3) * 4; o.r.x = o.r.t = S.r.x * (.10 + Math.random() * .13); o.r.v = 0; });
  for (const p of pots) for (const b of p.b) b.s.v += (Math.random() - .35) * 16 * pw;
  if (calm) return;
  const pool = [];
  for (const el of $$('.c')) { const r = el.getBoundingClientRect(); if (r.bottom < -20 || r.top > H + 20 || !r.width) continue;
    let o = chars.get(el); if (!o) { o = { el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 }; chars.set(el, o); }
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = cx - c.x, dy = cy - c.y, d = Math.hypot(dx, dy) + 1, sz = Math.max(.28, Math.min(1, 90 / r.height));
    const k = pw * sz * 2100 / (1 + d / 620) * (.6 + Math.random() * .8); { const s = 1.4 * Math.hypot(W, H), x = clamp((d - c.r * .6) / s, 0, .97), f = 1 - Math.pow(1 - x, 1 / 2.2); o.at = .5 * f; o.blk = .13 + .16 * f; } o.ix = dx / d * k; o.iy = dy / d * k - 120 * sz; o.ir = (Math.random() - .5) * 26 * sz * pw; o.off = .62; o.sy = cy; pool.push([cx, cy, d]); }
  // 电弧：从表面打到最近的字与屏幕边缘
  arcs = []; pool.sort((a, b) => a[2] - b[2]);
  document.documentElement.classList.add('shock');
  const tg = pool.filter((_, i) => i % Math.max(1, Math.floor(pool.length / 7)) === 0).slice(0, 7).map(p => [p[0], p[1]]);
  if (c.i >= 0 && form === 'projects') B.forEach((o, i) => i !== c.i && tg.push([px(o.x.x), py(o.y.x)]));
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random(); tg.push([c.x + Math.cos(a) * W * .75, c.y + Math.sin(a) * W * .75]); }
  arcs = tg.map((t, i) => { const a = Math.atan2(t[1] - c.y, t[0] - c.x); return { a: [c.x + Math.cos(a) * c.r * .8, c.y + Math.sin(a) * c.r * .8], b: t, w: i < 9 ? 1 : .7, life: .35 + Math.random() * .45 }; });
  arcT = 0;
}
function bolt(a, b, j, out, depth) { // 中点位移
  let pts = [a, b]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]) * j; const n = d > 40 ? 6 : 5;
  for (let k = 0; k < n; k++) { const r = [pts[0]]; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, o = (Math.random() - .5) * d; r.push([(p[0] + q[0]) / 2 - (q[1] - p[1]) / l * o, (p[1] + q[1]) / 2 + (q[0] - p[0]) / l * o], q); } pts = r; d *= .54; }
  out.push(pts); if (depth > 0) for (let i = 0; i < 3; i++) { const k = 6 + Math.floor(Math.random() * (pts.length * .7)), p = pts[k]; if (!p) continue; const an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (Math.random() - .5) * 1.7, l = Math.hypot(b[0] - a[0], b[1] - a[1]) * (.14 + Math.random() * .24); bolt(p, [p[0] + Math.cos(an) * l, p[1] + Math.sin(an) * l], .22, out, depth - 1); }
}
function strokeBolts(ps, w, al, col) { const c = ac2; c.lineJoin = 'bevel'; for (const [lw, a, cl] of [[w * 9, al * .10, col], [w * 3.6, al * .28, col], [w * 1.25, al, col === '#070808' ? col : '#f4ffdf']]) { c.strokeStyle = cl; c.globalAlpha = a; c.lineWidth = lw; c.beginPath(); ps.forEach(p => { c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); }); c.stroke(); } c.globalAlpha = 1; }
const inAcid = y => { const a = L.bg.y - scrollY + W * .05, b = L.bg.y + L.bg.h - scrollY - W * .05; return y > a && y < b; };
function drawArcs(dt, t) {
  const cvs = ac2.canvas; if (!drawArcs.i) { drawArcs.i = 1; cvs.style.display = 'none'; } if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }
  arcTick += dt; const pre = V > .55 && P.on && !fire && refr <= 0 && near() < 1.9 && !mob && !calm;
  if (!arcs.length && !pre) { if (arcDirty) { ac2.clearRect(0, 0, W, H); arcDirty = false; cvs.style.display = 'none'; } return; }
  arcT += dt; if (arcTick < .042) return; arcTick = 0; ac2.clearRect(0, 0, W, H); arcDirty = true; cvs.style.display = 'block';
  const c = core(), col = inAcid(c.y) ? '#070808' : '#B6FF2E';
  if (arcs.length) { arcs = arcs.filter(a => arcT < a.life); for (const a of arcs) { const g = Math.min(1, arcT / .07), o = [], k = 1 - arcT / a.life; bolt(a.a, [mix(a.a[0], a.b[0], g), mix(a.a[1], a.b[1], g)], .17, o, 1); strokeBolts(o, (1.1 + k * 2.4) * a.w, Math.min(1, k * 1.6), col); } }
  else { const a = Math.atan2(P.y - c.y, P.x - c.x), n = V > .8 ? 3 : 1; for (let i = 0; i < n; i++) { const o = [], b = a + (Math.random() - .5) * .8, rr = near() > 1.05 ? .97 : .5; bolt([c.x + Math.cos(b) * c.r * rr, c.y + Math.sin(b) * c.r * rr], [P.x, P.y], .25, o, V > .8 ? 1 : 0); strokeBolts(o, .5 + V * .6, (V - .5) * 1.6, col); } }
}

/* ================= 循环 ================= */
const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[j + 3] + a[i * 3 + 2] * b[j + 6]); return r; };
const Rx = t => { const c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, c, -s, 0, s, c]; }, Ry = t => { const c = Math.cos(t), s = Math.sin(t); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, Rz = t => { const c = Math.cos(t), s = Math.sin(t); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
let last = 0, raf = 0, fpsA = 16, slow = 0, good = 0, cap = 1, boot = true, trace = [], hist = 0, tagI = 0, tagP = 0, first = 0;
const nav = $$('#bar nav a'), out = $('#bar output'), mc = $('#bar .meter canvas'), mx = mc.getContext('2d'), em = $('#hero .line em');

function targets() {
  const y0 = scrollY, mid = y0 + H * .55; let s = L.sec[0]; for (const k of L.sec) if (mid >= k.y) s = k; form = s.id;
  if (sel >= 0) form = 'projects';
  const A = L.anc[form]; let c = null;
  if (A && form !== 'projects') { const r = A.el.getBoundingClientRect(); c = { x: wx(r.left + r.width / 2), y: wy(r.top + r.height / 2), r: r.width / H }; }
  let over = 0;
  if (form === 'notices') { const ty = wy(H * .60); over = clamp((ty - c.y) / .9); if (c.y < ty) c.y = ty; c.x = mix(c.x, wx(W * (mob ? .7 : .8)), sst(0, .5, over)); }
  if (c) { S.x.t = c.x; S.y.t = c.y; S.r.t = form === 'timeline' ? c.r * .92 : form === 'footer' ? c.r / .93 * .8 : c.r; } else { S.r.t = 0; S.x.t = 0; S.y.t = 0; }
  if (form === 'footer') S.r.t = c.r * .92;
  S.ring.t = form === 'timeline' || form === 'footer' ? 1 : 0; S.spk.t = form === 'notices' ? 1 : 0; S.sph.t = 1 - Math.max(S.ring.t, S.spk.t);
  S.live.t = { hero: .92, about: .5, news: 0 }[form] ?? .15; S.tilt.t = form === 'footer' ? Math.PI / 2 : .47; S.roll.t = form === 'footer' ? 0 : mob ? -.22 : -.30;
  // 年份
  let i = 0; const m2 = y0 + H * (mob ? .36 : .52); L.li.forEach((r, k) => { if (m2 >= r.y) i = k; }); S.idx.t = i; S.ringA.t = form === 'timeline' ? 1 : 0;
  const inT = form === 'timeline' && y0 + H * .62 > L.li[0].y; S.year.t = inT ? 1 : 0; S.yMix.t = i;
  // 通知长刺：尖端够到每条通知的边
  if (form === 'notices') { const ax = L.na.x + L.na.w / 2, ay = L.na.y + L.na.h / 2, R = L.na.w / 2; L.nt.forEach((r, k) => { const x = clamp(ax - (k ? 0 : W * .16), r.x + r.w * .08, r.x + r.w + 14), y = clamp(ay, r.y - 14, r.y + r.h + (k ? 14 : -4)), dx = x - ax, dy = ay - y, l = Math.hypot(dx, dy) || 1; const z = .28, m = Math.hypot(1, z); N[k].d = [dx / l / m, dy / l / m, z / m]; N[k].l.t = clamp(l / R, 1.4, [3.1, 3.1, 2.8, 2.8][k]) * (1 - over) + (nHov === k ? .5 : 0); }); } else N.forEach(n => n.l.t = 0);
  // 子体
  const pr = form === 'projects'; S.ch.t = pr ? 1 : 0; S.str.t = pr && sel < 0 ? 1 : 0;
  if (sel >= 0) { const a = $('#sheet .anchor'), r = a && a.getBoundingClientRect(); if (r && r.width) B.forEach((b, k) => { b.x.t = wx(r.left + r.width / 2); b.y.t = wy(r.top + r.height / 2); b.r.t = k === sel ? r.width / H : 0; b.e.t = 0; }); }
  else if (pr) B.forEach((b, k) => { const r = L.orb[k]; b.x.t = wx(r.x + r.w / 2); b.y.t = wy(r.y + r.h / 2 - y0); b.z.t = 0; b.r.t = r.w / H * (hov === k ? 1.1 : .90); b.e.t = hov === k ? 1 : 0; });
  else B.forEach(b => { b.x.t = S.x.t; b.y.t = S.y.t; b.z.t = 0; if (!fire && refr < 1.35) b.r.t = 0; b.e.t = 0; });
  // 新闻
  let j = 0, bd = 1e9; L.nw.forEach((r, k) => { const d = Math.abs(r.y + r.h / 2 - y0 - H * .52); if (d < bd) { bd = d; j = k; } }); if (j !== tagI || !targets.n) { targets.n = 1; tagI = j; $$('#news li').forEach((e, k) => e.classList.toggle('on', k === j)); } S.tag.t = form === 'news' ? 1 : 0; S.tMix.t = tagI;
  yaw.t = FORM_YAW[form];
  nav.forEach(a => { const on = a.hash.slice(1) === (form === 'footer' ? '' : form); if (on !== (a.getAttribute('aria-current') === 'true')) on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
  if (boot) { for (const k in S) S[k].x = S[k].t; if (form === 'hero') S.r.x = S.r.t * .55; B.forEach(b => { for (const k of 'xyzre') b[k].x = b[k].t; }); yaw.x = yaw.t; boot = false; }
}

function frame(now) {
  raf = 0; let dt = Math.min((now - last) / 1000, .05); if (!last) { dt = .016; first = now; } last = now;
  perf(dt); step(dt); draw();
  if (!document.hidden && !RM) raf = requestAnimationFrame(frame);
}
function step(dt) {
  let mdt = dt;
  if (fire) { if (!step.hold) fire.t += dt; const t = fire.t; if (t > PRE && t < PRE + .10) mdt = dt * .3; if (!fire.bang && t >= PRE) bang(); if (step.hold && fire.t < step.hold) fire.t = Math.min(step.hold, fire.t + dt); if (step.hold && fire.t >= step.hold) mdt = 0; if (t > PRE + .8) document.documentElement.classList.remove('shock'); if (t > PRE + 1.6) fire = null; }
  if (dirty || form === 'timeline' || form === 'news' || S.sph) { targets(); dirty = false; }
  const now = performance.now();
  // 漏积分-发放（LIF）神经元
  P.sp *= Math.exp(-dt * 3); refr = Math.max(0, refr - dt); const nr = near(), pr = form === 'hero' ? sst(1.9, .85, nr) : sst(1.15, .7, nr);
  let I = .16 + pr * 1.15 * (form === 'hero' ? 1 : .95) + (pr > .05 ? P.sp * .5 : 0) + (hold ? 2.2 : 0);
  if (form === 'hero' && !RM && idleShots < 1 && now - lastInput > 1500 && now - first > 2600) I = 1.5;
  if (refr > 0) I = -.12; V += (I - V) * dt / (refr > 1.9 ? .10 : refr > 0 ? .35 : 1.5) + inj * Math.min(1, dt * 14); inj *= Math.max(0, 1 - dt * 14);
  if (V >= 1 && refr <= 0 && !fire && !RM) shoot(); if (!fire && refr <= 0) V = Math.min(V, 1);
  const v1 = clamp(V);
  T += mdt * (1 + v1 * v1 * 1.6);
  // 收缩 → 爆发
  let sq = 1; if (fire && !fire.bang) sq = 1 - .34 * sst(0, PRE, fire.t); const r0 = S.r.t; S.r.t *= sq; if (fire && !fire.bang) { S.r.x += (S.r.t - S.r.x) * .35; S.r.v = 0; }
  if (mdt) { for (const k in S) S[k].step(mdt); B.forEach((b, i) => { for (const k of 'xyzre') b[k].step(mdt); b.w = mix(b.w, hov === i || sel === i ? 1.6 : .35, dt * 4); b.a += dt * b.w; }); N.forEach(n => n.l.step(mdt)); yaw.step(mdt); }
  S.r.t = r0;
  // 不等高的字
  const y0 = scrollY;
  for (const o of pots) { const vis = o.top - y0 < H * .92 && o.top - y0 > -H; if (o.top - y0 > H * 1.6 || o.top - y0 < -H * 1.6) continue;
    o.b.forEach((b, i) => { if (o.hero) { const f = L.full; b.s.k = 150; b.s.c = 9; b.s.t = refr > .9 && !RM ? [1.25, .55, 1.2][i] * (mob ? 1.7 : .9) : i === 1 ? mix(f * .60, f, v1) : (mob ? [1.75, 0, 1.5][i] : [.90, 0, .74][i]) - v1 * .06; } else b.s.t = vis ? b.t * (1 + v1 * .05 * (i % 2 ? -1 : 1)) : b.t * .3;
      if (o.hero && !b.last) b.s.x = b.s.t; const x = Math.max(.05, b.s.step(mdt)); if (Math.abs(x - b.last) > .0012) { b.last = x; b.el.style.transform = `scaleY(${x.toFixed(4)})`; } }); }
  if (y0 < H) { const y = L.base - pots[0].b[1].last * L.fs * .862 - L.line; em.style.transform = `translateY(${Math.max(-4, y - 26).toFixed(1)}px)`; }
  const mv = V > 1 ? mix(-55, 40, (V - 1) / .6) : -70 + V * 15; const ms = (mv < 0 ? '−' : '+') + Math.abs(mv).toFixed(1) + ' mV';
  if ((hist += dt) > .033) { hist = 0; em.textContent = ms; out.textContent = ms; ib.style.setProperty('--v', v1.toFixed(3)); trace.push(clamp(V, -.3, 1.7)); if (trace.length > 134) trace.shift(); if (!mob) drawTrace(); }
  if (ac && ac.on) { flt.frequency.setTargetAtTime(90 + v1 * v1 * 1500, ac.currentTime, .05); osc.forEach((o, i) => o.frequency.setTargetAtTime([41, 41.4, 82.3][i] * (1 + v1 * .5), ac.currentTime, .08)); }
  // 被击中的字
  const cdt = mdt || 0, rdt = mdt ? dt : 0; for (const [el, o] of chars) { if (o.at != null) { o.at -= rdt; if (o.at <= 0) { o.vx += o.ix; o.vy += o.iy; o.vr += o.ir; o.at = null; o.acid = inAcid(o.sy); el.style.color = o.acid ? '#B6FF2E' : '#070808'; } else continue; }
    const n = 2; for (let i = 0; i < n; i++) { const h = cdt / n; o.vx += (-130 * o.x - 9.5 * o.vx) * h; o.vy += (-130 * o.y - 9.5 * o.vy) * h; o.vr += (-130 * o.r - 9 * o.vr) * h; o.x += o.vx * h; o.y += o.vy * h; o.r += o.vr * h; }
    if (o.off != null && (o.off -= rdt) < 0) { o.off = null; el.style.color = ''; } else if (o.blk != null && (o.blk -= rdt) < 0) { o.blk = null; el.style.color = o.acid ? '#070808' : '#B6FF2E'; }
    if (o.off == null && Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.vx) + Math.abs(o.vy) < .6) { el.style.transform = ''; chars.delete(el); } else el.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) rotate(${(o.r * .35).toFixed(3)}rad)`; }
  drawArcs(rdt, now);
}
function drawTrace() { const c = mx; c.clearRect(0, 0, 400, 60); const y = v => 50 - (v + .1) * 26; c.strokeStyle = '#4d5a54'; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(0, y(1)); c.lineTo(400, y(1)); c.stroke(); c.setLineDash([]); c.strokeStyle = '#B6FF2E'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); trace.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](400 - (trace.length - i) * 3, clamp(y(v), 2, 58))); c.stroke(); }

const fB = new Float32Array(24), fR = new Float32Array(24), fE = new Float32Array(6), fN = new Float32Array(16);
function draw() {
  if (!gl) return; const u = U, R = Math.max(S.r.x, 0), v1 = clamp(V);
  const e = x => { x = clamp(x); return 1 - Math.pow(1 - x, 2.2); };
  let sil = 0, glow = 0, sa = 0, r1 = 0, r2 = 0, so = [0, 0], jx = 0, jy = 0;
  if (fire && fire.bang) { const t = fire.t - PRE, dg = Math.hypot(W, H); glow = Math.exp(-t * 2.6) * fire.pw * (t < .1 ? .0 : 1); if (!calm) { sil = t < .10 ? 1 : 1 - sst(.10, .2, t); sa = t < .78 ? 1 : 1 - sst(.78, .95, t); r1 = fire.c.r * .6 + dg * 1.75 * e(t / .5); r2 = dg * 1.75 * e((t - .10) / .72); so = [fire.c.x, fire.c.y]; } const k = Math.exp(-t * 6) * .035; jx = Math.sin(t * 71) * k; jy = Math.cos(t * 93) * k; }
  else if (v1 > .7 && !RM) { const k = (v1 - .7) * .025; jx = Math.sin(T * 47) * k; jy = Math.cos(T * 61) * k; }
  const cx = S.x.x + jx, cy = S.y.x + jy;
  gl.uniform2f(u.uRes, cv.width, cv.height); gl.uniform1f(u.uPx, cv.width / W); gl.uniform1f(u.uT, T);
  gl.uniform4f(u.uC, cx, cy, 0, R);
  const sp = Math.max(0, S.spk.x), rg = clamp(S.ring.x), bu = clamp(S.burst.x, -.04, 1.2), mL = sp * Math.max(...N.map(n => n.l.x));
  const sw = Math.max(0, 1 - rg), rip = (form === 'news' ? .0022 + P.sp * .012 * (near() < 1.1 ? 1 : 0) : (.006 + v1 * v1 * .055)) * sw * (1 - sp * .7);
  gl.uniform3f(u.uW, clamp(sw * (1 - sp)), clamp(sw * sp), rg); gl.uniform1f(u.uLive, Math.max(0, S.live.x) * sw); gl.uniform1f(u.uRip, rip); gl.uniform1f(u.uBurst, bu);
  const bd = Math.max(1.12 + S.live.x * .22 + rip, 1.05 + (sp * .62 + Math.max(0, bu)) * 1.55, mL * 1.04 + .02, rg > .01 ? 1.36 + Math.max(0, bu) * .2 : 0) + (glow > .01 || v1 > .45 ? .28 : 0); gl.uniform1f(u.uBd, bd);
  // 指针方向
  let dx = wx(P.x) - cx, dy = wy(P.y) - cy; if (!P.on) { dx = Math.cos(T * .5) * R * .7; dy = Math.sin(T * .37) * R * .7; } const dl = Math.hypot(dx, dy), k = Math.min(1, R * .92 / Math.max(dl, 1e-3)), zx = dx * k, zy = dy * k, zz = Math.sqrt(Math.max(.02, R * R - zx * zx - zy * zy)), zl = Math.hypot(zx, zy, zz) || 1;
  gl.uniform3f(u.uPd, zx / zl, zy / zl, zz / zl);
  const nr = dl / Math.max(R, .01), mpR = P.on && form !== 'news' && form !== 'footer' && !mob ? .085 * sst(1.75, 1.1, nr) * sst(.6, .95, nr) * (R > .1 ? 1 : 0) : 0; gl.uniform4f(u.uMp, wx(P.x), wy(P.y), 0, mpR);
  const sv = Math.hypot(S.x.v, S.y.v), sm = Math.min(.38, sv * .10); gl.uniform3f(u.uStretch, sv ? S.x.v / sv * Math.sqrt(sm) * .8 : 0, sv ? S.y.v / sv * Math.sqrt(sm) * .8 : 0, 0);
  const F = Math.PI * (mob ? .5 : .74), ang = S.idx.x * Math.PI / 4;
  gl.uniformMatrix3fv(u.uRm, true, mul(mul(Ry(F - ang + (form === 'footer' ? T * .3 : 0)), Rx(-S.tilt.x + (P.on ? (P.y / H - .5) * -.16 : 0))), Rz(-S.roll.x)));
  gl.uniformMatrix3fv(u.uRs, true, mul(Ry(T * .13 + (P.on ? P.x / W * .8 : 0)), Rx(T * .09 + scrollY * .0004)));
  N.forEach((n, i) => fN.set([...n.d, Math.max(0, n.l.x)], i * 4)); gl.uniform4fv(u.uNs, fN);
  gl.uniform4f(u.uRing, 2 + Math.round(S.idx.x) , form === 'footer' ? .0 : .04 + S.idx.x * .013, ang, S.ringA.x);
  let any = 0; B.forEach((b, i) => { const r = Math.max(0, b.r.x) * (1 + bu * .25); if (r > .004) any = 1; fB.set([b.x.x + (form === 'projects' ? jx : 0), b.y.x, b.z.x, r], i * 4); const a = b.a, c = .5 + Math.sin(a * .7) * .35; fR.set([Math.cos(a), Math.sin(a), Math.cos(c), Math.sin(c)], i * 4); if (i === 0 || i === 3 || i === 5) { const s = Math.sin(a * .8) * .75; fR.set([Math.cos(s), Math.sin(s), Math.cos(c * .8), Math.sin(c * .8)], i * 4); } fE[i] = Math.max(b.e.x, form === 'projects' ? glow : 0); });
  gl.uniform4fv(u.uB, fB); gl.uniform4fv(u.uBr, fR); gl.uniform1fv(u.uBe, fE); gl.uniform1f(u.uHasB, any); gl.uniform1f(u.uCh, clamp(S.ch.x)); gl.uniform1f(u.uStr, clamp(S.str.x));
  gl.uniform1f(u.uSafe, clamp(1 - .15 * sp - .25 * Math.max(0, bu) - .12 * (sw * S.live.x) - (rg > .01 ? .12 : 0) - rip * 4, .4, 1));
  const by = L.bg.y - scrollY, bb = by + L.bg.h; const sl = mob ? [.15, .13] : [.11, .09]; if (sel >= 0) gl.uniform4f(u.uAcid, 1e6, 1e6, 1e6, 1e6); else gl.uniform4f(u.uAcid, by + W * sl[0], by, bb, bb - W * sl[1]);
  const yi = clamp(S.yMix.x, 0, 7), y0 = Math.floor(yi); gl.uniform4f(u.uYear, y0, Math.min(7, y0 + 1), yi - y0, clamp(S.year.x) * rg); gl.uniform2f(u.uYs, R * .63, R * .03);
  const ti = clamp(S.tMix.x, 0, 3), t0 = Math.floor(ti); gl.uniform3f(u.uTag, 8 + t0, 8 + Math.min(3, t0 + 1), clamp(S.tag.x)); gl.uniform1f(u.uTagMix, ti - t0);
  gl.uniform2f(u.uYaw, yaw.x + T * .05 + (P.on ? (P.x / W - .5) * .7 : 0) + scrollY * .0003, (P.on ? (P.y / H - .5) * -.25 : 0) + .04);
  gl.uniform1f(u.uV, refr > 0 ? 0 : v1); gl.uniform1f(u.uGlow, glow); gl.uniform1f(u.uSil, sil); gl.uniform4f(u.uShock, so[0], so[1], r1, r2); gl.uniform1f(u.uShockA, sa); gl.uniform1f(u.uSeed, fire ? fire.seed : 0);
  // 只画金属所在的矩形
  let x0 = W, y1 = H, x1 = 0, y2 = 0; const add = (x, y, r) => { r = r * 1.12 + .03; x0 = Math.min(x0, px(x - r)); x1 = Math.max(x1, px(x + r)); y1 = Math.min(y1, py(y + r)); y2 = Math.max(y2, py(y - r)); };
  if (sa > .001 || S.str.x > .02) { x0 = y1 = 0; x1 = W; y2 = H; } else { if (R > .01) add(cx, cy, R * bd); if (mpR > .002) add(wx(P.x), wy(P.y), mpR + .1); B.forEach(b => b.r.x > .004 && add(b.x.x, b.y.x, b.r.x * 1.5)); }
  x0 = Math.max(0, Math.floor(x0)); y1 = Math.max(0, Math.floor(y1)); x1 = Math.min(W, Math.ceil(x1)); y2 = Math.min(H, Math.ceil(y2));
  gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (x1 <= x0 || y2 <= y1) return;
  const k2 = cv.width / W; gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x0 * k2), Math.floor((H - y2) * k2), Math.ceil((x1 - x0) * k2), Math.ceil((y2 - y1) * k2));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
/* 自适应分辨率：掉帧就降，稳定了再试着升 */
const QMIN = .5; let capT = 0;
function perf(dt) { if (last - first < 700) return; fpsA = mix(fpsA, dt * 1000, .06); if (fpsA > 18.6) { slow += dt; good = 0; } else { slow = 0; good += dt; }
  if (slow > .4 && q > QMIN) { cap = q; capT = last; q = Math.max(QMIN, q * .86); slow = -.4; fpsA = 16.7; resize(); } else if (good > 2 && q < 1 && (q < cap * .95 || last - capT > 15000)) { q = Math.min(1, q * 1.08); good = 0; resize(); } }

q = mob ? .85 : .8; layout(); if (document.fonts) document.fonts.ready.then(layout); addEventListener('load', layout);
let rw = W; addEventListener('resize', () => { if (mob && innerWidth === rw && Math.abs(innerHeight - H) < 120) return; rw = innerWidth; layout(); });
new ResizeObserver(() => { clearTimeout(layout.t); layout.t = setTimeout(layout, 80); }).observe($('#main'));
const kick = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
document.addEventListener('visibilitychange', kick); kick();
if (RM) { ['scroll', 'resize', 'pointermove', 'click', 'keyup'].forEach(e => addEventListener(e, () => setTimeout(kick, 0), { passive: true })); setTimeout(kick, 400); setTimeout(kick, 1500); }
const h0 = location.hash && D.projects.findIndex(x => x.url === location.hash); if (location.hash && h0 >= 0) setTimeout(() => { $('#projects').scrollIntoView(); open(h0); }, 200);
window.__lt = { fire: () => { refr = 0; fire = null; shoot(); }, hold: t => step.hold = t, cpu: () => { let n = 0; const t = performance.now(); while (n < 200) { step(.001); n++; } return (performance.now() - t) / n; }, bench: (k = 1, n = 40) => { const q0 = q; q = k; resize(); const b = new Uint8Array(4); let m = 1e9; for (let i = 0; i < n; i++) { const t = performance.now(); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); m = Math.min(m, performance.now() - t); } q = q0; resize(); return +m.toFixed(1); }, get q() { return q; }, get V() { return V; }, get form() { return form; }, set idle(v) { idleShots = v; } };
})();
