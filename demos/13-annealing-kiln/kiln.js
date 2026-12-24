/* 退火炉：一个温度，一套 Metropolis，一面会凝固的墙 */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const T_MAX = 1280, T_ROOM = 25, T_C = 640, T_MELT = 700;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let sd = 20190930; const rnd = () => { sd |= 0; sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const reseed = s => { sd = s; };

/* 与着色器一致的黑体色，给炉温计用 */
function bbCss(c) {
  const k = c + 273, e = [610, 550, 465].map((l, i) => Math.exp(-14388000 / l * (1 / k - 1 / 1553)) * [1, .32, .034][i]); e[2] += e[1] * .25 * ss(850, 1250, c);
  const I = Math.pow(Math.max(e[0], 1e-30), .33) * 7.6 * ss(380, 560, c), base = [.43, .58, .45], cold = 1 - ss(200, 560, c);
  return 'rgb(' + e.map((v, i) => { let x = 1 - (1 - base[i] * lerp(.18, 1, cold)) * Math.exp(-v / e[0] * I); x = 1.055 * Math.pow(x, 1 / 2.4) - .055; return Math.round(clamp(x, 0, 1) * 255); }).join(',') + ')';
}

/* ───────── 版面尺寸（无 WebGL 时也要用） ───────── */
const isM = () => innerWidth <= 760;
let lastW = 0;
function sizeTiles() {
  const w = document.documentElement.clientWidth, h = innerHeight;
  const t = isM() ? Math.floor((w - 24) / 6) : Math.floor(Math.min((w - 56 - 132) / 12, Math.max((h - 68 - 176) / 6, 66)));
  document.documentElement.style.setProperty('--t', t + 'px'); return t;
}
let TILE = sizeTiles();

/* ───────── 控制状态 ───────── */
const ctl = { hold: null, disp: T_MAX, until: 0, prog: null, quench: 0, amb: T_MAX, E: 0, tries: 0, acc: 0, accR: 0 };
let groups = [], glOK = false, dirtyLayout = false;
const now = () => performance.now() / 1000;
const hist = [];               // 本次访问真实的炉温记录

/* ───────── 声音：釉面开片的脆响（默认关） ───────── */
let AC = null, sndOn = false;
function ping(v = 1) { if (!sndOn || !AC) return; const t = AC.currentTime + Math.random() * .05, f = 2200 + Math.random() * 5200, g = AC.createGain(), pan = AC.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - .8;
  [1, 2.76].forEach((m, i) => { const o = AC.createOscillator(), a = AC.createGain(); o.frequency.value = f * m; a.gain.setValueAtTime(.05 * v / (1 + i * 2), t); a.gain.exponentialRampToValueAtTime(1e-4, t + .07 + Math.random() * .22); o.connect(a).connect(g); o.start(t); o.stop(t + .35); }); g.connect(pan).connect(AC.destination); }
function clack(v = 1) { if (!sndOn || !AC) return; const t = AC.currentTime, o = AC.createOscillator(), a = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(420 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(140, t + .05); a.gain.setValueAtTime(.11 * v, t); a.gain.exponentialRampToValueAtTime(1e-4, t + .09); o.connect(a).connect(AC.destination); o.start(t); o.stop(t + .1); }
$('#snd').addEventListener('click', e => { sndOn = !sndOn; if (sndOn) { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); for (let i = 0; i < 5; i++) setTimeout(ping, i * 90); } e.currentTarget.textContent = '开片声 ' + (sndOn ? '开' : '关'); e.currentTarget.setAttribute('aria-pressed', sndOn); });

/* ───────── 风箱 ───────── */
const tube = $('#tube'), grip = $('#grip'), fill = $('#fill'), deg = $('#deg b');
const p2T = p => T_ROOM + clamp(p, 0, 1) * (T_MAX - T_ROOM), T2p = T => clamp((T - T_ROOM) / (T_MAX - T_ROOM), 0, 1);
function ptrP(e) { const r = tube.getBoundingClientRect(); return isM() ? (e.clientX - r.left - 37) / (r.width - 74) : 1 - (e.clientY - r.top) / r.height; }
let grabOff = 0;
tube.addEventListener('pointerdown', e => { tube.setPointerCapture(e.pointerId); const onGrip = grip.contains(e.target); grabOff = onGrip ? T2p(ctl.disp) - ptrP(e) : 0; ctl.prog = null; ctl.hold = p2T(ptrP(e) + grabOff); ctl.until = Infinity; e.preventDefault(); tube.focus({ preventScroll: true }); });
tube.addEventListener('pointermove', e => { if (ctl.until === Infinity && ctl.hold != null) ctl.hold = p2T(ptrP(e) + grabOff); });
const rel = () => { if (ctl.until === Infinity) ctl.until = now() + .12; };
tube.addEventListener('pointerup', rel); tube.addEventListener('pointercancel', rel); tube.addEventListener('lostpointercapture', rel);
tube.addEventListener('keydown', e => { const d = { ArrowUp: 60, ArrowRight: 60, PageUp: 240, ArrowDown: -60, ArrowLeft: -60, PageDown: -240 }[e.key]; let T = ctl.hold ?? ctl.disp; if (d) T += d; else if (e.key === 'Home') T = T_ROOM; else if (e.key === 'End') T = T_MAX; else return; e.preventDefault(); ctl.prog = null; ctl.hold = clamp(T, T_ROOM, T_MAX); ctl.until = now() + 1.4; });
$('#refire').addEventListener('click', () => { ctl.prog = now(); });

const vert = () => !isM();
function drawGauge() {
  const T = ctl.disp, p = T2p(T); deg.textContent = Math.round(T); tube.setAttribute('aria-valuenow', Math.round(T));
  fill.style.transform = vert() ? `scaleY(${Math.max(p, .02)})` : `scaleX(${Math.max(p, .02)})`; fill.style.background = bbCss(T);
  if (vert()) grip.style.transform = `translateY(${-p * tube.clientHeight}px)`; else grip.style.transform = `translateX(${p * (tube.clientWidth - 74)}px)`;
  $('#saE').textContent = ctl.E.toFixed(1); $('#saA').textContent = Math.round(ctl.accR * 100) + '%';
}

/* ───────── 导航高亮、紧急牌、项目 ───────── */
const secs = ['timeline', 'notices', 'projects', 'news'].map(i => document.getElementById(i)), navA = $$('.nav nav a');
function here() { const y = innerHeight * .45; let k = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < y) k = i; }); navA.forEach((a, i) => a.classList.toggle('here', i === k)); }
const ack = $('.ack'), urg = $('.plq.urgent');
ack.addEventListener('click', () => { const p = groups.flatMap(g => g.pieces).find(p => p.el === urg); if (p) { p.pin = null; p.fast = true; p.crk = 0; } else urg.classList.add('cooled'); ack.blur(); });
let wareAnim = 0;
function pickWare(li) { $$('.ware').forEach(w => { const on = w === li; w.classList.toggle('on', on); $('a', w).setAttribute('aria-expanded', on); }); wareAnim = now() + .85; const p = groups.flatMap(g => g.pieces).find(p => p.el === li); if (p) { p.T = RM ? T_ROOM : 1060; p.crk = 0; p.fast = true; p.spinV = 5; p.refire = true; } }
$$('.ware').forEach(li => { $('a', li).addEventListener('click', e => { e.preventDefault(); pickWare(li); history.replaceState(null, '', $('a', li).getAttribute('href')); }); $('.vs', li).addEventListener('click', () => pickWare(li)); li.addEventListener('pointerenter', () => { hoverEl = li; }); li.addEventListener('pointerleave', () => { if (hoverEl === li) hoverEl = null; }); });
let hoverEl = null;

/* ───────── 窑温记录纸 ───────── */
const chart = $('#chart'), paper = $('#paper'); let chS = null, chBase = null;
function chartLayout() {
  const d = Math.min(devicePixelRatio || 1, 2), W = paper.clientWidth, H = paper.clientHeight; chart.width = W * d; chart.height = H * d;
  chBase = document.createElement('canvas'); chBase.width = chart.width; chBase.height = chart.height; const g = chBase.getContext('2d'); g.scale(d, d); const m = isM(); chS = { W, H, d, m };
  const lis = $$('.paper li').map(l => ({ x: l.offsetLeft, y: l.offsetTop, w: l.offsetWidth }));
  // 走纸孔与格线
  g.lineWidth = 1;
  const top = 44, bot = 276; chS.top = top; chS.bot = bot;
  if (!m) {
    for (let x = 0; x <= W; x += 14) { g.strokeStyle = (x / 14) % 5 ? 'rgba(62,112,92,.13)' : 'rgba(62,112,92,.34)'; g.beginPath(); g.moveTo(x + .5, top); g.lineTo(x + .5, bot); g.stroke(); }
    for (let i = 0; i <= 13; i++) { const y = Math.round(lerp(bot, top, i / 13)) + .5; g.strokeStyle = i % 2 ? 'rgba(62,112,92,.16)' : 'rgba(62,112,92,.36)'; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); if (i % 2 === 0) { g.fillStyle = '#4d7462'; g.font = '11px "JetBrains Mono"'; g.fillText(i * 100, 6, y - 4); } }
    g.fillStyle = '#17100b'; for (let x = 16; x < W; x += 28) { g.beginPath(); g.arc(x, 17, 4.2, 0, 7); g.arc(x, H - 17, 4.2, 0, 7); g.fill(); }
  } else {
    for (let y = 0; y <= H; y += 14) { g.strokeStyle = (y / 14) % 5 ? 'rgba(62,112,92,.13)' : 'rgba(62,112,92,.34)'; g.beginPath(); g.moveTo(24, y + .5); g.lineTo(88, y + .5); g.stroke(); }
    for (let i = 0; i <= 4; i++) { const x = 24 + i * 16 + .5; g.strokeStyle = 'rgba(62,112,92,.34)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    g.fillStyle = '#17100b'; for (let y = 16; y < H; y += 28) { g.beginPath(); g.arc(11, y, 3.8, 0, 7); g.fill(); }
  }
  // 四次升温：升得快，退得慢
  reseed(77); const N = 900, P = [1240, 1130, 1255, 1080];
  const span = m ? H : W * .84, px = i => m ? lis[i].y + 14 : lis[i].x + 34;
  const f = s => { let T = 60; for (let i = 0; i < 4; i++) { const c = px(i), u = m ? c - s : s - c, w = m ? 46 : 62; T = Math.max(T, 60 + (P[i] - 60) * (u < 0 ? Math.exp(-u * u / (w * w * .30)) : Math.exp(-u / (w * 1.15)))); } return T; };
  g.strokeStyle = '#b42a12'; g.lineWidth = 1.8; g.lineJoin = 'round'; g.beginPath(); let jit = 0;
  for (let i = 0; i <= N; i++) { const s = span * i / N, T0 = f(s); jit = jit * .8 + (rnd() - .5) * .024 * T0; const T = T0 + jit; const X = m ? 24 + T / 1300 * 64 : s, Y = m ? s : lerp(bot, top, T / 1300); i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
  chS.join = f(span);
  lis.forEach((l, i) => { const T = f(px(i)); g.strokeStyle = '#2a2018'; g.lineWidth = 1; g.fillStyle = '#b42a12'; g.beginPath(); if (!m) { const y = lerp(bot, top, T / 1300); g.moveTo(px(i) + .5, y + 6); g.lineTo(px(i) + .5, bot + 14); g.lineTo(l.x + .5, bot + 14); g.lineTo(l.x + .5, l.y + 4); g.stroke(); g.beginPath(); g.arc(px(i), y, 4.5, 0, 7); g.fill(); } else { const x = 24 + T / 1300 * 64; g.moveTo(x + 6, px(i) + .5); g.lineTo(l.x - 6, px(i) + .5); g.stroke(); g.beginPath(); g.arc(x, px(i), 4, 0, 7); g.fill(); } });
  if (!m) { const x0 = W * .84; g.setLineDash([4, 4]); g.strokeStyle = '#2a201888'; g.beginPath(); g.moveTo(x0 + .5, top); g.lineTo(x0 + .5, H - 40); g.stroke(); g.setLineDash([]); g.fillStyle = '#2a2018'; g.font = '900 21px "Noto Serif SC"'; g.fillText('此刻', x0 + 18, 345); g.font = '400 15.5px "Noto Serif SC"'; ['炉温由你掌着。', '拉一下风箱，', '看笔往上走。'].forEach((t, i) => g.fillText(t, x0 + 18, 374 + i * 26)); }
}
function chartDraw() {
  if (!chS) return; const { W, H, d, m, top, bot } = chS, g = chart.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, chart.width, chart.height); g.drawImage(chBase, 0, 0); if (m) return; g.setTransform(d, 0, 0, d, 0, 0);
  const x0 = W * .84, x1 = W - 34, n = hist.length, span = 14, t1 = now(); g.strokeStyle = '#b42a12'; g.lineWidth = 1.8; g.lineJoin = 'round'; g.beginPath(); let on = false;
  for (let i = 0; i < n; i++) { const u = (t1 - hist[i][0]) / span; if (u > 1) continue; const x = lerp(x1, x0, u), y = lerp(bot, top, hist[i][1] / 1300); on ? g.lineTo(x, y) : g.moveTo(x, y); on = true; } g.stroke();
  const y = lerp(bot, top, ctl.disp / 1300); g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(x1 - 1, y); g.lineTo(x1 + 12, y - 5); g.lineTo(W, y - 5); g.lineTo(W, y + 5); g.lineTo(x1 + 12, y + 5); g.closePath(); g.fill(); g.fillStyle = '#b42a12'; g.beginPath(); g.arc(x1, y, 3.4, 0, 7); g.fill();
}

/* ═════════ WebGL ═════════ */
let G = null;
function initGL() {
  const THREE = window.THREE, S = window.GLSL; if (!THREE) throw 0;
  const cv = $('#gl'), ctx = cv.getContext('webgl2', { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' }); if (!ctx) throw 0;
  const R = new THREE.WebGLRenderer({ canvas: cv, context: ctx, antialias: true, alpha: false, powerPreference: 'high-performance' });
  R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setClearColor(0, 0); R.autoClear = true; R.info.autoReset = true;
  const V2 = (x = 0, y = 0) => new THREE.Vector2(x, y), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), col = (r, g, b) => V3(r, g, b);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 50, 6000), D = 1750;
  const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); qm.frustumCulled = false; qs.add(qm);
  const pass = (mat, rt) => { qm.material = mat; R.setRenderTarget(rt); R.render(qs, qc); R.setRenderTarget(null); };
  const qmat = (f, u) => new THREE.ShaderMaterial({ vertexShader: S.FS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
  function bake(f, n) { const rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 }); const m = qmat(f, {}); pass(m, rt); m.dispose(); return rt.texture; }
  const tNoi = bake(S.bakeNoise, 512), tBrick = bake(S.bakeBrick, 1024);

  /* 开片：递归劈裂凸多边形，后裂的纹总是停在先裂的纹上（T 形接头），再整体弯曲 */
  const tCrk = (() => {
    reseed(4096); const N = 2048, U = 1280, k = N / U, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.lineCap = 'round'; g.lineJoin = 'round'; return [c, g]; };
    const [c1, g1] = mk(), [c2, g2] = mk(), sn = new THREE.SimplexNoise({ random: rnd });
    const warp = (x, y) => [x + sn.noise(x / 210, y / 210) * 26 + sn.noise(x / 58 + 9, y / 58) * 6 + sn.noise(x / 17, y / 17 + 5) * 1.3, y + sn.noise(x / 210 + 40, y / 210) * 26 + sn.noise(x / 58, y / 58 + 30) * 6 + sn.noise(x / 17 + 8, y / 17) * 1.3];
    const line = (a, b, prim, birth) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 7)); let q = warp(a[0], a[1]); const rev = rnd() < .5; const w0 = prim ? .95 + rnd() * .75 : .55 + rnd() * .35;
      for (let i = 1; i <= n; i++) { const t = i / n, r = warp(lerp(a[0], b[0], t), lerp(a[1], b[1], t)), bt = Math.round(255 * clamp(birth + (rev ? 1 - t : t) * .16, 0, 1));
        g1.strokeStyle = prim ? 'rgb(255,0,0)' : 'rgb(0,225,0)'; g1.lineWidth = w0 * k * (prim ? .8 + .4 * sn.noise(r[0] / 30, r[1] / 30) : 1); g1.beginPath(); g1.moveTo(q[0] * k, q[1] * k); g1.lineTo(r[0] * k, r[1] * k); g1.stroke();
        g2.strokeStyle = `rgb(0,0,${bt})`; g2.lineWidth = 5 * k; g2.beginPath(); g2.moveTo(q[0] * k, q[1] * k); g2.lineTo(r[0] * k, r[1] * k); g2.stroke(); q = r; } };
    const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - a[1] * b[0]; } return Math.abs(s / 2); };
    (function split(p, dep) { const A = area(p), lim = 26 + rnd() * rnd() * 34; if (A < lim * lim || dep > 16) return;
      let cx = 0, cy = 0; p.forEach(q => { cx += q[0] / p.length; cy += q[1] / p.length; }); let xx = 0, yy = 0, xy = 0; p.forEach(q => { const a = q[0] - cx, b = q[1] - cy; xx += a * a; yy += b * b; xy += a * b; });
      const an = .5 * Math.atan2(2 * xy, xx - yy) + (rnd() - .5) * .75, r = Math.sqrt(A), ox = cx + (rnd() - .5) * r * .34, oy = cy + (rnd() - .5) * r * .34, nx = Math.cos(an), ny = Math.sin(an);
      const a = [], b = [], I = []; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], du = (u[0] - ox) * nx + (u[1] - oy) * ny, dv = (v[0] - ox) * nx + (v[1] - oy) * ny; (du >= 0 ? a : b).push(u); if (du * dv < 0) { const t = du / (du - dv), q = [lerp(u[0], v[0], t), lerp(u[1], v[1], t)]; I.push(q); a.push(q); b.push(q); } }
      if (I.length < 2) return; const prim = A > 84 * 84; line(I[0], I[1], prim, prim ? clamp(.30 - Math.log2(A / 7056) * .035, 0, .4) + rnd() * .08 : .42 + (1 - A / 7056) * .28 + rnd() * .14); split(a, dep + 1); split(b, dep + 1);
    })([[-60, -60], [U + 60, -60], [U + 60, U + 60], [-60, U + 60]], 0);
    g1.globalCompositeOperation = 'lighter'; g1.drawImage(c2, 0, 0);
    const t = new THREE.CanvasTexture(c1); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t;
  })();

  const U = { tCrk: { value: tCrk }, tNoi: { value: tNoi }, tBrick: { value: tBrick }, tWide: { value: null }, tSmall: { value: null }, uPtr: { value: V2(0, 0) }, uRes: { value: V2(1, 1) }, uLight: { value: 0 }, uTime: { value: 0 }, uGlow: { value: 0 }, uT: { value: T_MAX }, uSc: { value: 720 } };
  const pick = (...k) => Object.fromEntries(k.map(n => [n, U[n]]));
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: S.wallV, fragmentShader: S.wallF, uniforms: pick('tBrick', 'tNoi', 'tWide', 'tSmall', 'uRes', 'uPtr', 'uLight', 'uT', 'uSc'), depthWrite: false })); wall.renderOrder = 50; wall.position.z = -30; wall.frustumCulled = false; scene.add(wall);
  const bloom = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: S.FS, fragmentShader: S.bloomF, uniforms: pick('tSmall', 'tWide'), depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor })); bloom.renderOrder = 99; bloom.frustumCulled = false; scene.add(bloom);
  const ironMat = new THREE.ShaderMaterial({ vertexShader: S.shelfV, fragmentShader: S.ironF, uniforms: pick('tWide', 'uRes', 'uPtr', 'uLight', 'uT') });
  const proto = new THREE.ShaderMaterial({ vertexShader: S.pieceV, fragmentShader: S.pieceF });

  /* 釉料：胎色、吸收、流纹 */
  const CEL = { body: [.80, .785, .73], abs: [1.07, .69, .81], th: .62, crk: .95 };
  const TINT = [[1.07, .69, .81], [1.16, .73, .78], [1.02, .69, .90], [1.0, .65, .74], [1.17, .77, .88], [1.1, .70, .76]];
  const RED = { body: [.62, .50, .42], abs: [.62, 3.3, 3.1], th: .95, crk: .5 };
  function mat(g, o) {
    const u = { ...pick('tCrk', 'tNoi', 'tWide', 'uPtr', 'uRes', 'uLight', 'uTime', 'uGlow'), tMask: { value: g.mask || null }, uMaskOn: { value: g.maskOn ? 1 : 0 }, uReg: { value: g.reg || new THREE.Vector4(0, 0, 1, 1) },
      uBody: { value: col(...o.body) }, uAbs: { value: col(...o.abs) }, uTh: { value: o.th }, uCrkA: { value: o.crk }, uStreak: { value: col(...(o.streak || [0, 0, 0])) }, uStreakA: { value: o.sa || 0 }, uMott: { value: o.mott || 0 }, uSpeck: { value: o.speck || 0 }, uClay: { value: col(...(o.clay || [.20, .105, .06])) }, uTrans: { value: o.trans || 0 },
      uHalf: { value: V2(50, 50) }, uHome: { value: V2() }, uOff: { value: V2(rnd(), rnd()) }, uT: { value: T_MAX }, uSeed: { value: rnd() }, uCrk: { value: 0 }, uFlat: { value: o.vessel ? 0 : 1 }, uWob: { value: 0 }, uFlash: { value: 0 }, uHover: { value: 0 } };
    const m = proto.clone(); m.uniforms = u; return m;
  }
  const setC = (geo, vessel) => { const p = geo.attributes.position, n = p.count, c = new Float32Array(n * 2), g = new Float32Array(n).fill(1); for (let i = 0; i < n; i++) { c[i * 2] = p.getX(i); c[i * 2 + 1] = p.getY(i); } geo.setAttribute('aC', new THREE.BufferAttribute(c, 2)); if (!vessel) geo.setAttribute('aG', new THREE.BufferAttribute(g, 1)); return geo; };

  /* 刻字：逐字读取 DOM 位置，写进釉下的高度图 */
  const mblur = qmat(S.maskBlur, { t: { value: null }, px: { value: V2() }, rad: { value: 1 } }), mnor = qmat(S.maskNor, { t: { value: null }, px: { value: V2() }, amp: { value: 1 } });
  function carveMask(root, reg, radius, quiet, maxS) {
    const s = Math.min(maxS, 4096 / Math.max(reg.z, reg.w)), w = Math.ceil(reg.z * s), h = Math.ceil(reg.w * s), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.scale(s, s); g.translate(-reg.x, -reg.y); const oy = pageY();
    g.globalCompositeOperation = 'lighter';
    quiet.forEach(el => { const r = el.getBoundingClientRect(); for (let i = 0; i < 8; i++) { const e = 16 - i * 3; g.fillStyle = 'rgb(0,30,0)'; g.beginPath(); g.roundRect ? g.roundRect(r.left - e, r.top + oy - e, r.width + 2 * e, r.height + 2 * e, Math.max(1, 14 + e)) : g.rect(r.left - e, r.top + oy - e, r.width + 2 * e, r.height + 2 * e); g.fill(); } });
    g.fillStyle = '#f00'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    $$('[data-carve]', root).forEach(el => { if (!el.offsetParent && getComputedStyle(el).display === 'none' || !el.getClientRects().length) return; const cs = getComputedStyle(el), v = cs.writingMode.startsWith('vertical'), rg = document.createRange(); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const put = (t, r, rot) => { if (!r.width) return; const m = g.measureText(t), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent, X = r.left + r.width / 2, Y = r.top + oy + r.height / 2; g.save(); g.translate(X, Y); if (rot) g.rotate(Math.PI / 2); if (v && t.length > 1 && !rot) g.scale(Math.min(1, r.width / m.width * .98), 1); g.fillText(t, 0, (a - d) / 2); g.restore(); };
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let nd; while (nd = walk.nextNode()) { const tcy = v && nd.parentElement.classList.contains('tcy'); if (tcy) { put(nd.data, nd.parentElement.getBoundingClientRect(), false); continue; }
        for (let i = 0; i < nd.length; i++) { const ch = nd.data[i]; if (!ch.trim()) continue; rg.setStart(nd, i); rg.setEnd(nd, i + 1); put(ch, rg.getBoundingClientRect(), v && /[「」『』《》（）—A-Za-z0-9]/.test(ch)); } } });
    const tx = new THREE.CanvasTexture(c); tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; tx.colorSpace = THREE.NoColorSpace;
    const o = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, a = new THREE.WebGLRenderTarget(w, h, o), b = new THREE.WebGLRenderTarget(w, h, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
    mblur.uniforms.t.value = tx; mblur.uniforms.px.value.set(1 / w, 1 / h); mblur.uniforms.rad.value = radius * s; pass(mblur, a); mnor.uniforms.t.value = a.texture; mnor.uniforms.px.value.set(1 / w, 1 / h); mnor.uniforms.amp.value = radius > 2 ? 1.6 : .62; pass(mnor, b); a.dispose(); tx.dispose(); return b;
  }

  /* 器物：六个轮廓 */
  function vessel(kind, H) {
    const BU = THREE.BufferGeometryUtils, parts = [], sp = (pts, n = 90) => new THREE.SplineCurve(pts.map(p => V2(p[0], p[1]))).getPoints(n);
    const lathe = (out, inn, o = {}) => { const seg = o.m ? 20 : 60, a = sp(out, o.m ? 22 : 56), b = inn ? sp(inn, o.m ? 10 : 22) : [], all = [V2(.001, a[0].y + .012), V2(a[0].x * .82, a[0].y + .012), V2(a[0].x * .86, a[0].y), ...a, ...b]; const g = new THREE.LatheGeometry(all.map(p => V2(p.x * H, p.y * H)), seg); const n = all.length, G = new Float32Array(g.attributes.position.count), C = new Float32Array(G.length * 2); let L = 0; const len = all.map((p, i) => i ? L += p.distanceTo(all[i - 1]) : 0);
      const top = Math.max(...a.map(p => p.y)); for (let i = 0; i < G.length; i++) { const j = i % n, p = all[j], inside = j >= 3 + a.length; let t = j < 3 ? 0 : ss(.028, .05, p.y - a[0].y) * (1.35 - .5 * (p.y - a[0].y) / (top - a[0].y)); if (j >= 3) { const dl = Math.abs(len[j] - len[2 + a.length]); t *= .22 + .78 * ss(.0, .05, dl); } if (inside) t = Math.max(t, .3); G[i] = t; const u = Math.floor(i / n) / seg; C[i * 2] = Math.abs(2 * ((u + .25) % 1) - 1) * Math.PI * .27 * H; C[i * 2 + 1] = len[j] * H; }
      g.setAttribute('aG', new THREE.BufferAttribute(G, 1)); g.setAttribute('aC', new THREE.BufferAttribute(C, 2)); if (o.m) g.applyMatrix4(o.m); parts.push(g); };
    const add = (g, gl = .8, m) => { if (m) g.applyMatrix4(m); g = g.index ? g : BU.mergeVertices(g); g.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(gl), 1)); setC(g, true); parts.push(g); };
    const tubeG = (pts, r, gl) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(p[0] * H, p[1] * H, (p[2] || 0) * H))), 48, r * H, 14), gl);
    if (kind === 0) { lathe([[.17, 0], [.18, .03], [.255, .2], [.285, .36], [.24, .52], [.13, .64], [.095, .74], [.10, .86], [.155, .985], [.165, 1]], [[.155, 1.004], [.135, .985], [.08, .86], [.07, .74]]);
      for (const s of [-1, 1]) { tubeG([[s * .115, .90], [s * .20, .93], [s * .275, .86], [s * .27, .72], [s * .235, .60], [s * .205, .555]], .0225, .75); add(new THREE.TorusGeometry(.043 * H, .013 * H, 10, 28), .7, new THREE.Matrix4().makeRotationY(Math.PI / 2 * .15).setPosition(s * .268 * H, .625 * H, .012 * H)); } }
    if (kind === 1) lathe([[.15, 0], [.158, .03], [.235, .12], [.27, .25], [.225, .40], [.12, .55], [.066, .68], [.062, .79], [.095, .91], [.172, .99], [.18, 1]], [[.17, 1.004], [.09, .925], [.045, .80], [.04, .7]]);
    if (kind === 2) lathe([[.17, 0], [.17, .055], [.19, .085], [.42, .31], [.66, .56], [.70, .60]], [[.692, .606], [.64, .555], [.40, .315], [.16, .11], [.001, .085]]);
    if (kind === 3) { lathe([[.19, 0], [.20, .03], [.275, .2], [.31, .40], [.27, .57], [.17, .68], [.115, .75], [.112, .93], [.135, .985], [.137, 1]], [[.127, 1.004], [.10, .95], [.085, .76]]);
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + .32, m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(.225 * H, .56 * H, 0)).multiply(new THREE.Matrix4().makeRotationZ(-.30)); lathe([[.066, 0], [.062, .05], [.056, .2], [.058, .30], [.070, .345], [.071, .352]], [[.062, .354], [.046, .30], [.042, .1]], { m }); } }
    if (kind === 4) { lathe([[.10, .17], [.22, .185], [.355, .28], [.39, .42], [.345, .54], [.315, .585], [.33, .645], [.365, .665], [.368, .69]], [[.352, .694], [.30, .65], [.29, .58], [.32, .46], [.28, .32], [.001, .25]]);
      for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832 + .55, c = Math.cos(a), s = Math.sin(a); const g = new THREE.CylinderGeometry(.078 * H, .043 * H, .30 * H, 26, 8); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) / (.15 * H); const f = 1 + .22 * Math.cos(y * 2.6 + .5); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } g.computeVertexNormals(); g.translate(c * .245 * H, .148 * H, s * .245 * H); add(g, .85); }
      for (const s of [-1, 1]) tubeG([[s * .335, .64, -.09], [s * .365, .80, -.085], [s * .385, .875, -.045], [s * .388, .89, 0], [s * .385, .875, .045], [s * .365, .80, .085], [s * .335, .64, .09]], .026, .75); }
    if (kind === 5) { lathe([[.12, 0], [.17, .02], [.285, .16], [.335, .34], [.30, .54], [.19, .72], [.10, .83], [.062, .885], [.058, .90]], [[.05, .902], [.038, .87], [.03, .8]]);
      const prof = sp([[.12, 0], [.17, .02], [.285, .16], [.335, .34], [.30, .54], [.19, .72], [.10, .83], [.062, .885]], 200), rAt = y => prof.reduce((b, p) => Math.abs(p.y - y) < Math.abs(b.y - y) ? p : b).x;
      [[-.42, .50], [.42, .50], [-.30, .30], [.30, .30], [0, .62]].forEach(([a, y]) => { const r = rAt(y), sl = Math.atan2(rAt(y - .03) - rAt(y + .03), .06), m = new THREE.Matrix4().makeRotationY(a + Math.PI * 0).multiply(new THREE.Matrix4().makeTranslation(0, y * H, r * H * .995)).multiply(new THREE.Matrix4().makeRotationX(-sl)); const d = new THREE.SphereGeometry(.036 * H, 20, 12); d.scale(1, 1, .16); add(d, -1, m.clone()); add(new THREE.TorusGeometry(.038 * H, .006 * H, 8, 28), .3, m); }); }
    const g = BU.mergeGeometries(parts.map(p => { for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'aC', 'aG'].includes(k)) p.deleteAttribute(k); return p; })); g.computeBoundingSphere(); return g;
  }
  const WARE = [
    { body: [.76, .77, .70], abs: [1.42, .70, .98], th: 1.0, crk: .3, h: 1.04 },                                  // 梅子青
    { body: [.80, .81, .82], abs: [.98, .55, .46], th: .85, crk: .9, h: 1.06 },                                   // 天青
    { body: [.80, .815, .81], abs: [.62, .30, .24], th: .60, crk: .10, h: .66, trans: .20, clay: [.44, .40, .34] }, // 影青
    { body: [.13, .085, .06], abs: [1.9, 2.3, 2.6], th: 1.2, crk: 0, streak: [.40, .165, .038], sa: .9, h: 1, clay: [.10, .055, .04] },   // 兔毫
    { body: [.58, .40, .36], abs: [.62, 3.1, 2.6], th: 1.1, crk: .25, streak: [.27, .27, .44], sa: .72, mott: .55, h: 1, clay: [.24, .14, .09] }, // 窑变
    { body: [.36, .29, .165], abs: [.80, .66, 1.7], th: .85, crk: 0, streak: [.42, .34, .11], speck: .75, h: .84, clay: [.20, .10, .06] }  // 茶叶末
  ];

  /* ── 建窑 ── */
  let W = 0, vh = 0, pad = 0, dpr = 1, docH = 0, ropes = [], shelves = [], golds = [], disposables = [], rA, rB, rC, rD, bl;
  const pageY = () => window.scrollY - stageTop; let stageTop = 0;
  const shelfMat = () => new THREE.ShaderMaterial({ vertexShader: S.shelfV, fragmentShader: S.shelfF, uniforms: { ...pick('tNoi', 'tWide', 'uRes', 'uLight', 'uT'), uSpot: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) } } });
  bl = qmat(S.blur, { t: { value: null }, d: { value: V2() } });

  function resizeGL() {
    W = document.documentElement.clientWidth; vh = innerHeight; pad = isM() ? 130 : 70; const H = vh + pad * 2;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(3.4e6 / (W * H))); if (G && !G.still) dpr *= G.q; R.setPixelRatio(dpr); R.setSize(W, H, true);
    cam.aspect = W / H; cam.fov = 2 * Math.atan(H / 2 / D) * 180 / Math.PI; cam.updateProjectionMatrix(); U.uRes.value.set(cv.width, cv.height); wall.scale.set(W * 1.1, H * 1.1, 1);
    [rA, rB, rC, rD].forEach(r => r && r.dispose()); const mk = d => new THREE.WebGLRenderTarget(Math.ceil(W / d), Math.ceil(H / d), HF); rA = new THREE.WebGLRenderTarget(Math.ceil(W / 5), Math.ceil(H / 5), { ...HF, depthBuffer: true }); rB = mk(5); rC = mk(14); rD = mk(14); U.tSmall.value = rA.texture; U.tWide.value = rC.texture;
  }
  const rectOf = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + pageY(), w: r.width, h: r.height }; };
  const newPiece = (g, o) => Object.assign({ g, T: g.T0, slot: g.pieces.length, st: 'free', p: V3(), v: V3(), r: V3(), rv: V3(), seed: rnd(), crk: 0, flash: 0, pin: null, setAt: 0, cool: rnd(), layer: rnd() }, o);

  function build() {
    const old = Object.fromEntries(groups.map(g => [g.id, g])); disposables.forEach(d => d.dispose()); disposables = [];
    [...groups.flatMap(g => g.pieces.map(p => p.root || p.mesh)), ...ropes, ...shelves.map(s => s.root), ...golds].forEach(m => scene.remove(m)); ropes = []; shelves = []; golds = [];
    TILE = sizeTiles(); resizeGL(); chartLayout(); const m = isM(), ms = Math.max(1.5, Math.min(2, dpr * 1.5)); reseed(1207);
    const keep = m0 => { disposables.push(m0); return m0; };
    const mkGroup = (id, sec, T0, regEl, radius, quiet) => { const g = { id, sec, T0, pieces: [], T: T0, seen: false, st: 'hot', clock: 0, minY: 0 }; if (regEl) { const r = rectOf(regEl); g.reg = new THREE.Vector4(r.x - 6, r.y - 6, r.w + 12, r.h + 12); const rt = keep(carveMask(regEl, g.reg, radius, quiet, ms)); g.mask = rt.texture; g.maskOn = true; } return g; };
    const put = (g, geo, o, el, cx, cy, w, h, extra) => { const mt = keep(mat(g, o)); keep(geo); const mesh = new THREE.Mesh(geo, mt); mt.uniforms.uHalf.value.set(w / 2, h / 2); mt.uniforms.uHome.value.set(cx, cy); const p = newPiece(g, { mesh, u: mt.uniforms, el, home: V3(cx - W / 2, -cy, 0), w, h, ...extra }); g.pieces.push(p); scene.add(mesh); mesh.renderOrder = 1; return p; };

    // 1 首屏：72 块釉砖
    const mu = $('#mural'), mr = rectOf(mu), hero = mkGroup('hero', $('#top'), T_MAX, mu, Math.max(TILE * .034, 2.05), []);
    const nx = m ? 6 : 12, ny = m ? 12 : 6, gap = 2, tg = keep(new THREE.RoundedBoxGeometry(TILE - gap, TILE - gap, 26, 4, m ? 3 : 4.5)); tg.translate(0, 0, -13); setC(tg);
    const seal = rectOf($('.seal'));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const cx = mr.x + (i + .5) * TILE, cy = mr.y + (j + .5) * TILE, red = Math.abs(cx - seal.x - seal.w / 2) < 9 && Math.abs(cy - seal.y - seal.h / 2) < 9, t = TINT[Math.floor(rnd() * 6)], k = .82 + rnd() * .36;
      put(hero, tg, red ? RED : { ...CEL, abs: t, th: CEL.th * k }, null, cx, cy, TILE - gap, TILE - gap, { tilt: [(rnd() - .5) * .022, (rnd() - .5) * .022] }); }

    // 2 大事记：八片碎陶，共享裂缝
    const sh = $('#shards'), tl = mkGroup('timeline', $('#timeline'), 1000, sh, 1.35, $$('.shard p', sh)), lis = $$('.shard', sh), rs = lis.map(rectOf), edges = new Map(), jit = {};
    const cols = m ? 1 : (rs[4].y > rs[0].y + 10 ? 4 : 8), rows = 8 / cols, key = (i, j) => i + ',' + j, corner = (i, j) => jit[key(i, j)] || (jit[key(i, j)] = (() => { const c = Math.min(i, cols - 1), r = Math.min(j, rows - 1), q = rs[r * cols + c]; const inX = i > 0 && i < cols, inY = j > 0 && j < rows; return [q.x + (i > c ? q.w : 0) + (inX ? (rnd() - .5) * 12 : 0), q.y + (j > r ? q.h : 0) + (inY ? (rnd() - .5) * 14 : 0) + (inX && !inY ? (rnd() - .5) * 10 : 0)]; })());
    const edge = (a, b, inner) => { const k = a + '|' + b; if (edges.has(k)) return edges.get(k); const A = corner(...a.split(',').map(Number)), B = corner(...b.split(',').map(Number)), L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(3, Math.round(L / (inner ? 30 : 46))), dx = (B[0] - A[0]) / L, dy = (B[1] - A[1]) / L, pts = [A], am = inner ? 8 : 3.5; let o = 0; const ph = rnd() * 6; for (let i = 1; i < n; i++) { const t = (i + (rnd() - .5) * .55) / n; o = Math.sin(t * 5 + ph) * am * .55 + (rnd() - .5) * am * 1.5; pts.push([A[0] + dx * L * t - dy * o, A[1] + dy * L * t + dx * o]); } pts.push(B); edges.set(k, pts); return pts; };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const q = rs[j * cols + i], cx = q.x + q.w / 2, cy = q.y + q.h / 2, a = key(i, j), b = key(i + 1, j), c = key(i + 1, j + 1), d = key(i, j + 1);
      const poly = [...edge(a, b, j > 0).slice(0, -1), ...edge(b, c, i + 1 < cols).slice(0, -1), ...[...edge(d, c, j + 1 < rows)].reverse().slice(0, -1), ...[...edge(a, d, i > 0)].reverse().slice(0, -1)];
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(p => V2(p[0] - cx, cy - p[1]))), { depth: 16, bevelEnabled: true, bevelThickness: 4, bevelSize: 3.2, bevelOffset: -3.8, bevelSegments: 3, curveSegments: 1 }); geo.translate(0, 0, -20); setC(geo); const k = .9 + rnd() * .2;
      put(tl, geo, { ...CEL, th: CEL.th * k, crk: .72, abs: TINT[0] }, lis[j * cols + i], cx, cy, q.w, q.h, { tilt: [(rnd() - .5) * .006, (rnd() - .5) * .006] }); }
    // 金缮
    edges.forEach((pts, k) => { const [a, b] = k.split('|').map(s => s.split(',').map(Number)), v = a[0] === b[0]; if (v ? (a[0] === 0 || a[0] === cols) : (a[1] === 0 || a[1] === rows)) return;
      const fine = []; for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < 5; s++) fine.push([lerp(pts[i][0], pts[i + 1][0], s / 5), lerp(pts[i][1], pts[i + 1][1], s / 5)]); fine.push(pts[pts.length - 1]);
      const P = [], Sx = [], I = [], n = fine.length; let wv = 4.4; for (let i = 0; i < n; i++) { const p = fine[Math.max(0, i - 1)], q = fine[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = -(q[1] - p[1]) / l, uy = (q[0] - p[0]) / l; wv = clamp(wv + (rnd() - .5) * 1.5, 3.3, 6.6); for (const s of [-1, 1]) { P.push(fine[i][0] + ux * wv * s - W / 2, -(fine[i][1] + uy * wv * s), 1.5); Sx.push(i / (n - 1), s); } if (i) { const o = i * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
      const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(Sx, 2)); g.setIndex(I); const mt = keep(new THREE.ShaderMaterial({ vertexShader: S.goldV, fragmentShader: S.goldF, side: THREE.DoubleSide, uniforms: { ...pick('tNoi', 'uPtr', 'uLight'), uP: { value: 0 } } })), me = new THREE.Mesh(g, mt); me.renderOrder = 3; me.userData.d = rnd() * .35; scene.add(me); golds.push(me); });

    // 3 通知：挂在铁钩上的陶牌，温度即紧急程度
    const hg = $('#hang'), nt = mkGroup('notices', $('#notices'), 1000, hg, 1, $$('.plq > *', hg)), hr = rectOf(hg), barY = hr.y + (m ? -4 : 0);
    const cyl = (x0, y0, z0, x1, y1, z1, r) => { const a = V3(x0 - W / 2, -y0, z0), b = V3(x1 - W / 2, -y1, z1), g = keep(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14)); g.translate(0, a.distanceTo(b) / 2, 0); g.rotateX(Math.PI / 2); const me = new THREE.Mesh(g, ironMat); me.position.copy(a); me.lookAt(b); me.renderOrder = 0; scene.add(me); ropes.push(me); return me; };
    cyl(-80, barY, -8, W + 80, barY, -8, 7);
    $$('.plq', hg).forEach((el, i) => { const q = rectOf(el), cx = q.x + q.w / 2, cy = q.y + q.h / 2, lv = el.dataset.level, s = new THREE.Shape(), w2 = q.w / 2, h2 = q.h / 2, rr = 12, wv = () => (rnd() - .5) * 2.4;
      s.moveTo(-w2 + rr, -h2 + wv()); s.lineTo(w2 - rr, -h2 + wv()); s.quadraticCurveTo(w2, -h2, w2, -h2 + rr); s.lineTo(w2 + wv(), h2 - rr); s.quadraticCurveTo(w2, h2, w2 - rr, h2); s.lineTo(-w2 + rr, h2 + wv()); s.quadraticCurveTo(-w2, h2, -w2, h2 - rr); s.lineTo(-w2 + wv(), -h2 + rr); s.quadraticCurveTo(-w2, -h2, -w2 + rr, -h2);
      const hs = i === 0 && !m ? [-w2 * .72, w2 * .72] : [-w2 * .62, w2 * .62], hy = h2 - 22; hs.forEach(x => { const h = new THREE.Path(); h.absarc(x, hy, 9, 0, 6.2832, true); s.holes.push(h); });
      const geo = new THREE.ExtrudeGeometry(s, { depth: 18, bevelEnabled: true, bevelThickness: 5, bevelSize: 4, bevelOffset: -4, bevelSegments: 4, curveSegments: 10 }); geo.translate(0, 0, -23); const fn = geo.attributes.normal.clone(), g2 = THREE.BufferGeometryUtils.toCreasedNormals(geo, .7), nn = g2.attributes.normal; for (let k = 0; k < nn.count; k++) if (fn.getZ(k) > .97) nn.setXYZ(k, 0, 0, 1); setC(g2);
      const above = i === 0 || m && i === 0 || !m && i === 1 ? barY : (m ? rectOf($$('.plq', hg)[i - 1]) : rectOf($$('.plq', hg)[i - 1])); const y0 = typeof above === 'number' ? above : above.y + above.h - 14;
      hs.forEach(x => { const X = cx + x; cyl(X, y0, -12, X, cy - hy - 9, -12, 2.1); cyl(X, cy - hy - 10, -14, X, cy - hy + 3, 7, 2.6); const t = keep(new THREE.TorusGeometry(9, 2.6, 8, 24, Math.PI * 1.4)), me = new THREE.Mesh(t, ironMat); me.position.set(X - W / 2, -y0, -8); me.rotation.set(0, Math.PI / 2, 0); me.renderOrder = 0; scene.add(me); ropes.push(me); });
      put(nt, g2, { ...CEL, th: .62, crk: .8, abs: lv === 'urgent' ? [1.0, .55, .80] : TINT[i] }, el, cx, cy, q.w, q.h, { pin: { urgent: 1215, important: 648 }[lv] || null, tilt: [0, 0] }); });

    // 4 项目：棚板上的六件器物
    const pj = mkGroup('projects', $('#projects'), 1080), wl = $$('.ware'); pj.wl = wl; const base = m ? 168 : clamp(W * .205, 210, 300);
    wl.forEach((el, i) => { const o = { ...WARE[i], vessel: true }, h = base * o.h, geo = keep(vessel(i, h)), mt = keep(mat(pj, o)), mesh = new THREE.Mesh(geo, mt), root = new THREE.Group(); root.rotation.x = .17; root.add(mesh); scene.add(root); mesh.renderOrder = 2; mt.uniforms.uOff.value.set(rnd(), rnd()); pj.pieces.push(newPiece(pj, { mesh, root, u: mt.uniforms, el, home: V3(), w: h * .6, h, vessel: true, spin: 0, spinV: 0, sc: 1 })); });
    wareRects(pj); const rowsY = [...new Set(pj.pieces.map(p => Math.round(p.home.y)))];
    rowsY.forEach(y => { const ps = pj.pieces.filter(p => Math.round(p.home.y) === y), x0 = m ? Math.min(...ps.map(p => p.home.x)) - 84 : rectOf($('#shelf')).x - W / 2 - 24, x1 = m ? x0 + 168 : x0 + rectOf($('#shelf')).w + 48, dep = m ? 190 : 330, g = keep(new THREE.RoundedBoxGeometry(x1 - x0, m ? 15 : 24, dep, 2, 3)); g.translate((x0 + x1) / 2, m ? -7.5 : -12, 0); const mt = keep(shelfMat()), me = new THREE.Mesh(g, mt), root = new THREE.Group(); root.rotation.x = .17; root.position.y = y; root.add(me); me.renderOrder = 1; scene.add(root); shelves.push({ root, mt, ps }); });

    const ng = [hero, tl, nt, pj]; ng.forEach(g => { const r = rectOf(g.sec); g.y0 = r.y; g.y1 = r.y + r.h; const o = old[g.id];
      if (o) { g.seen = o.seen; g.st = o.st; g.T = o.T; g.clock = o.clock; g.pieces.forEach((p, i) => { const q = o.pieces[i]; if (q) { p.T = q.T; p.st = q.st === 'set' ? 'set' : 'free'; p.slot = q.slot; p.crk = q.crk; p.pin = q.pin; p.setAt = q.setAt; if (p.st === 'set') p.p.copy(p.vessel ? V3() : p.home); else p.p.copy(p.home); } }); if (o.st === 'set') { g.st = 'set'; } }
      else if (RM) { g.seen = true; g.st = 'set'; g.pieces.forEach(p => { p.T = p.pin || T_ROOM; p.st = 'set'; p.crk = 1; p.p.copy(p.vessel ? V3() : p.home); }); }
      else { // 初始：洗牌
        const n = g.pieces.length, perm = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[perm[i], perm[j]] = [perm[j], perm[i]]; } g.pieces.forEach((p, i) => { p.slot = perm[i]; const h = g.pieces[p.slot].home; p.p.set(h.x + (rnd() - .5) * 60, p.vessel ? 40 : h.y + (rnd() - .5) * 60, p.vessel ? 0 : 60 + rnd() * 260); p.r.set((rnd() - .5), (rnd() - .5), (rnd() - .5) * 1.2); }); }
      g.occ = []; g.pieces.forEach((p, i) => { p.i = i; g.occ[p.slot] = p; }); g.unit = Math.max(1, Math.min(...g.pieces.map(p => Math.max(p.w, 60)))); });
    groups = ng; docH = document.documentElement.scrollHeight; force = 3; }

  function wareRects(pj) { pj.pieces.forEach(p => { const r = rectOf($('.vs', p.el)); p.home.set(r.x + r.w / 2 - W / 2, -(r.y + r.h), 0); p.wantS = p.el.classList.contains('on') && !isM() ? 1.2 : 1; }); }

  /* ── 模拟退火 ── */
  const dist = (g, a, b) => { const p = g.pieces[a].home, q = g.pieces[b].home; return Math.hypot(p.x - q.x, p.y - q.y) / g.unit; };
  function swap(g, p, q, t) { const a = p.slot; p.slot = q.slot; q.slot = a; g.occ[p.slot] = p; g.occ[q.slot] = q; for (const z of [p, q]) { z.busy = t + .22; if (z.vessel) z.v.y += 260; else { z.v.z += 380 + rnd() * 520; z.rv.x += (rnd() - .5) * 9; z.rv.y += (rnd() - .5) * 9; } } }
  function anneal(g, free, T, dt, t) {
    const kT = 3.4 * Math.pow(clamp((T - 600) / 680, .02, 1), 1.7); g.bank = (g.bank || 0) + dt * free.length * 15; let n = Math.min(60, g.bank | 0); g.bank -= n;
    while (n--) { const p = free[Math.floor(Math.random() * free.length)], q = free[Math.floor(Math.random() * free.length)]; if (p === q || p.busy > t || q.busy > t) continue;
      const dE = dist(g, p.i, q.slot) + dist(g, q.i, p.slot) - dist(g, p.i, p.slot) - dist(g, q.i, q.slot); if (dE > 0) ctl.tries++;
      if (dE <= 0 && dE < -1e-6 || dE > 0 && Math.random() < Math.exp(-dE / kT)) { if (dE > 0) ctl.acc++; swap(g, p, q, t); } } }
  // 过凝固点：只剩 ΔE≤0 的交换（三角不等式保证每次“直接归位”都不升能），一口气走到基态
  function freeze(g, free, t) {
    for (const p of free) while (p.slot !== p.i) { const q = g.occ[p.i]; if (q.st !== 'free') { break; } const a = p.slot; p.slot = q.slot; q.slot = a; g.occ[p.slot] = p; g.occ[q.slot] = q; }
    const xs = free.map(p => p.home.x), ys = free.map(p => -p.home.y), x0 = Math.min(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cy = (y0 + y1) / 2;
    const sp = g.id === 'hero' && free.length > 20 ? (isM() ? .62 : .40) : .36, L = Math.max(1, ...free.map(p => Math.hypot(p.home.x - x0, (-p.home.y - cy) * (isM() ? 1 : .55))));
    free.forEach(p => { p.st = 'align'; p.t0 = t; p.p0 = p.p.clone(); p.r0 = p.r.clone(); const d = Math.hypot(p.home.x - x0, (-p.home.y - cy) * (isM() ? 1 : .55)); p.hit = t + (g.id === 'hero' ? .66 : .42) + d / L * sp; p.v.set(0, 0, 0); p.rv.set(0, 0, 0); });
  }
  let shake = 0, force = 3;

  function stepGroup(g, dt, t, vis) {
    const free = []; let maxT = 0, sum = 0, n = 0, active = false;
    for (const p of g.pieces) {
      // 温度：每片陶自己记账
      if (ctl.hold != null) { const tgt = p.pin ? Math.max(p.pin, ctl.hold) : ctl.hold; p.T += (tgt - p.T) * (1 - Math.exp(-dt * (tgt > p.T ? 5 + p.cool * 3 : 7))); if (tgt > 400) { p.fast = false; } }
      else if (g.seen || p.refire) { const k = p.st === 'align' ? .22 : p.st === 'set' ? (p.fast ? 1.25 : g.id === 'hero' ? 1.5 : 3.2) : (g.id === 'hero' ? .52 : 1.0) * (.93 + p.cool * .14) + ctl.quench; if (g.id !== 'hero' || t > g.clock) p.T += (T_ROOM - p.T) * (1 - Math.exp(-dt * k)); }
      if (p.pin && p.T < p.pin) p.T = p.pin; if (p.T < T_ROOM + 1) { p.T = T_ROOM; p.fast = false; }
      if (!p.pin) { maxT = Math.max(maxT, p.T); sum += p.T; n++; }
      if (p.st === 'set' && p.T > T_MELT && (!p.pin || ctl.hold > T_MELT || g.hotFree) && !(p.refire && p.vessel) && !(p.fast && g.id === 'notices') && !RM) { p.st = 'free'; p.v.z = 260 + rnd() * 460; p.rv.set((rnd() - .5) * 5, (rnd() - .5) * 5, (rnd() - .5) * 4); if (p.vessel) p.v.y = 200; p.busy = t + rnd() * .5; }
      if (p.st === 'free') free.push(p);
    }
    g.T = n ? sum / n : T_ROOM; g.hotFree = free.some(p => !p.pin);
    if (free.length) { const ft = free.filter(p => !p.pin); const Tm = ft.length ? ft.reduce((a, p) => a + p.T, 0) / ft.length : 0; if (Tm < T_C) freeze(g, free, t); else if (vis) anneal(g, free, Tm, dt, t); }
    let E = 0, allSet = true;
    for (const p of g.pieces) {
      E += dist(g, p.i, p.slot); const a = Math.pow(clamp((p.T - T_C + 30) / (T_MAX - T_C), 0, 1), .8), s = p.seed * 40;
      if (p.st === 'free') { allSet = false; active = true; const H = g.pieces[p.slot].home, big = Math.min(p.w, p.h);
        const A = Math.min(big * .42, 90) * a, wx = Math.sin(t * 2.1 + s) * .6 + Math.sin(t * 4.7 + s * 2.3) * .4, wy = Math.sin(t * 2.6 + s * 1.7) * .6 + Math.cos(t * 5.3 + s) * .4;
        let tx = H.x + wx * A, ty = H.y + wy * A, tz = 26 + a * (p.layer * 300 + 60 * Math.sin(t * 1.7 + s * 3.1)); if (p.vessel) { tx = H.x + wx * A * .5; ty = (8 + 46 * a) * (1 + .6 * wy); tz = 40 * a * Math.sin(t * 1.3 + s); }
        const k = 74, c = 11.5, d = Math.min(dt, 1 / 40); p.v.x += ((tx - p.p.x) * k - p.v.x * c) * d; p.v.y += ((ty - p.p.y) * k - p.v.y * c) * d; p.v.z += ((tz - p.p.z) * k * .7 - p.v.z * c * .7) * d; p.p.addScaledVector(p.v, d);
        const ra = a * (p.w > 260 ? .30 : p.vessel ? .32 : .62), rx = ra * Math.sin(t * 1.6 + s * 1.3), ry = ra * Math.sin(t * 1.9 + s * 2.9), rz = ra * (p.h > 400 && !p.vessel ? .5 : .9) * Math.sin(t * 1.2 + s * .7); for (const [q, w] of [['x', rx], ['y', ry], ['z', rz]]) { p.rv[q] += ((w - p.r[q]) * 60 - p.rv[q] * 9) * d; p.r[q] += p.rv[q] * d; }
      } else if (p.st === 'align') { allSet = false; active = true; const u = clamp((t - p.t0) / .30, 0, 1), e = u * u * (3 - 2 * u), up = p.vessel ? 46 : 74, hx = p.home.x, hy = p.vessel ? 0 : p.home.y; let z = lerp(p.p0.z, p.vessel ? 0 : up, e), y = lerp(p.p0.y, p.vessel ? up : hy, e);
        const f = clamp((t - p.hit + .10) / .10, 0, 1); if (p.vessel) y = lerp(y, 0, f * f); else z = lerp(z, 0, f * f); p.p.set(lerp(p.p0.x, hx, e), y, z); p.r.copy(p.r0).multiplyScalar(1 - e);
        if (t >= p.hit) { p.st = 'set'; p.setAt = t; p.flash = 1; p.p.set(hx, p.vessel ? 0 : hy, 0); p.r.set(0, 0, 0); p.crk = 0; shake = Math.min(5, shake + (g.id === 'hero' ? .5 : 1.6)); clack(.6 + Math.random() * .5); }
      } else { if (p.vessel) { p.p.x = p.home.x; p.p.y = p.refire && p.T > 300 ? Math.min(26, p.p.y + dt * 160) : Math.max(0, p.p.y - dt * 90); if (p.T < 60) p.refire = false; if (p.p.y > 0) active = true; } }
      p.flash *= Math.exp(-dt * 11); if (p.flash < .01) p.flash = 0; else active = true;
      if (p.st === 'set' && p.T < 330) { const c1 = ss(330, 55, p.T); if (p.crk < c1) { if (sndOn && Math.random() < dt * 5) ping(.8); p.crk = Math.min(c1, p.crk + dt * .9); active = true; } } else if (p.T > 420) p.crk = Math.max(0, p.crk - dt * 3);
      if (p.T > T_ROOM && !(p.pin && p.T === p.pin)) active = true;
      if (!vis) continue; const u = p.u; u.uT.value = p.T + (p.pin && p.T === p.pin ? 0 : 0); u.uCrk.value = p.crk; u.uFlash.value = p.flash * .45;
      if (p.vessel) { p.root.position.set(p.p.x, p.home.y, p.p.z); p.mesh.position.y = p.p.y; p.spinV *= Math.exp(-dt * 1.6); const hv = hoverEl === p.el ? 1 : 0; p.hv = lerp(p.hv || 0, hv, 1 - Math.exp(-dt * 7)); if (Math.abs(p.hv - hv) > .01 || hv) active = true; p.spin += (p.spinV + p.hv * .9) * dt; if (Math.abs(p.spinV) > .02) active = true; const front = Math.sin((p.spin - U.uPtr.value.x * .5)) ; p.mesh.rotation.set(p.r.x * .4, p.st === 'set' ? (p.i === 5 || p.i === 0 || p.i === 4 ? p.spin + U.uPtr.value.x * .35 : p.spin) : p.r.y * 2, p.r.z * .6); p.sc = lerp(p.sc, p.wantS || 1, 1 - Math.exp(-dt * 6)); if (Math.abs(p.sc - p.wantS) > .003) active = true; p.root.scale.setScalar(p.sc); u.uWob.value = p.st === 'set' ? 0 : a; u.uHover.value = 0; }
      else { p.mesh.position.copy(p.p); p.mesh.rotation.set(p.r.x + (p.tilt ? p.tilt[0] : 0), p.r.y + (p.tilt ? p.tilt[1] : 0), p.r.z); }
      if (p.pin !== undefined && p.el && g.id === 'notices') { const steady = p.st === 'set'; const lim = p.pin ? 1 - ss(p.pin + 40, p.pin + 130, p.T) : ss(360, 150, p.T); const o = steady ? lim : 0; if (Math.abs((p.ink ?? 1) - o) > .004) { p.ink = o; p.el.style.setProperty('--op', o.toFixed(3)); } p.el.classList.toggle('cooled', !p.pin && p.el.dataset.level !== 'normal' && p.T < 520); }
      if (g.id === 'timeline') { const o = p.st === 'set' ? ss(360, 150, p.T) : 0; if (Math.abs((p.ink ?? 1) - o) > .004) { p.ink = o; p.el.style.setProperty('--cold', o.toFixed(3)); } }
    }
    g.E = E; g.st = allSet ? 'set' : 'hot';
    if (g.id === 'timeline') golds.forEach(m => { const u = m.material.uniforms.uP, go = allSet && g.T < 330; const v = go ? Math.min(1.2, u.value + dt * (.9 + m.userData.d)) : Math.max(0, u.value - dt * 4); if (v !== u.value) { u.value = v; active = true; } m.visible = v > 0 && vis; });
    if (g.id === 'projects' && vis) shelves.forEach(s => { s.mt.uniforms.uSpot.value.forEach((q, i) => { const p = s.ps[i]; if (p) q.set(p.p.x, p.p.z, p.w * .5 * p.sc * (p.i === 2 ? 1.5 : 1), p.T); else q.set(0, 0, 0, 0); }); });
    return active;
  }

  const ptr = V2(0, 0); addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); lastPtr = now(); }, { passive: true }); let lastPtr = 0;
  // 点哪片，哪片回火
  $('#mural').addEventListener('click', e => { if (RM) return; const x = e.clientX - W / 2, y = -(e.clientY + pageY()), g = groups[0]; if (!g) return; g.pieces.forEach(p => { if (p.st === 'set' && Math.hypot(p.home.x - x, p.home.y - y) < TILE * 1.75) { p.T = 1120; p.cool = .5; } }); });

  let lastY = -1, idle = 0, qT = 0;
  function render(t, dt) {
    const y = pageY(), H = vh + pad * 2, view0 = y - pad, view1 = y + vh + pad; let act = false, best = null, bd = 1e9; const mid = y + vh * .5;
    if (Math.abs(y - lastY) > .1) { act = true; ctl.quench = clamp(ctl.quench + Math.max(0, y - lastY) * .0035, 0, lastY < 0 ? 0 : 2.6); lastY = y; } ctl.quench *= Math.exp(-dt * 2.2);
    if (t < wareAnim) { wareRects(groups[3]); act = true; }
    for (const g of groups) { const vis = g.y1 > view0 && g.y0 < view1, inV = g.y0 < y + vh * .80 && g.y1 > y + vh * .1; if (inV && !g.seen) { g.seen = true; g.clock = t + (g.id === 'hero' ? 1.6 : 0); }
      const a = stepGroup(g, dt, t, vis); if (vis) act = act || a; g.pieces.forEach(p => { (p.root || p.mesh).visible = vis; }); const d = mid < g.y0 ? g.y0 - mid : mid > g.y1 ? mid - g.y1 : 0; if (d < bd) { bd = d; best = g; } }
    ropes.forEach(r => r.visible = groups[2].y1 > view0 && groups[2].y0 < view1); shelves.forEach(s => s.root.visible = groups[3].y1 > view0 && groups[3].y0 < view1);
    if (bd > 0) best = null; const tgt = best ? best.T : ctl.amb; ctl.disp += (tgt - ctl.disp) * (1 - Math.exp(-dt * 9)); ctl.E = best ? best.E : 0; if (Math.abs(tgt - ctl.disp) > .5) act = true; else ctl.disp = tgt;
    const P = U.uPtr.value, tx = ptr.x, ty = ptr.y, k = 1 - Math.exp(-dt * 5); if (Math.abs(P.x - tx) + Math.abs(P.y - ty) > .002) { P.x += (tx - P.x) * k; P.y += (ty - P.y) * k; act = true; }
    if (shake > .02) act = true; if (force > 0) { force--; act = true; } if (!act && idle > 2) { if (G.q < 1 && !G.still && idle++ > 20) { G.still = true; resizeGL(); } else return; } else { idle = act ? 0 : idle + 1; if (act && G.still) { G.still = false; if (G.q < 1) resizeGL(); } }
    U.uTime.value = t; U.uT.value += (ctl.disp - U.uT.value) * (1 - Math.exp(-dt * 4)); U.uLight.value = lerp(.10, 1, ss(650, 170, ctl.disp)); if (Math.abs(U.uT.value - ctl.disp) > 1) idle = 0;
    bloom.visible = groups.some(g => g.y1 > view0 && g.y0 < view1 && g.pieces.some(p => p.T > 520 || p.flash));
    const sx = Math.sin(t * 91) * shake, sy = Math.cos(t * 77) * shake; shake *= Math.exp(-dt * 11);
    cv.style.transform = `translate3d(0,${y - pad}px,0)`; cam.position.set(sx, -(y + vh / 2) + sy, D); wall.position.set(0, -(y + vh / 2), -30);
    // 发光与遮挡：低分辨率一遍，模糊两级，既是辉光也是照到炉壁的光
    const hide = [wall, bloom, ...golds.filter(m => m.visible), ...ropes, ...shelves.map(s => s.root)], was = hide.map(h => h.visible); hide.forEach(h => h.visible = false); U.uGlow.value = 1; R.setRenderTarget(rA); R.clear(); R.render(scene, cam); hide.forEach((h, i) => h.visible = was[i]); U.uGlow.value = 0;
    const B = (s, d, x, yy) => { bl.uniforms.t.value = s.texture; bl.uniforms.d.value.set(x, yy); pass(bl, d); };
    B(rA, rB, 1.3 / rA.width, 0); B(rB, rA, 0, 1.3 / rA.height); B(rA, rD, 1.6 / rD.width, 0); B(rD, rC, 0, 1.6 / rD.height); B(rC, rD, 2.6 / rD.width, 0); B(rD, rC, 0, 2.6 / rD.height);
    R.render(scene, cam); G.frames++;
  }
  G = { R, build, render, resizeGL, frames: 0, q: 1, get groups() { return groups; }, force: () => force = 3, V: () => ({ W, vh, dpr }) }; return G;
}

/* ───────── 主循环 ───────── */
let last = 0, slow = 0, cnt = 0, gaugeKey = '';
function tick(ms) {
  requestAnimationFrame(tick); if (document.hidden) { last = 0; return; }
  const t = now(), raw = last ? t - last : 1 / 60, dt = Math.min(raw, .05); last = t;
  if (ctl.prog != null) { const u = t - ctl.prog; if (u < 1.9) { ctl.hold = lerp(ctl.hold ?? ctl.disp, T_MAX, 1 - Math.exp(-dt * 5)); ctl.until = t + .05; } else ctl.prog = null; }
  if (ctl.hold != null && t > ctl.until) ctl.hold = null;
  ctl.amb += ((ctl.hold ?? T_ROOM) - ctl.amb) * (1 - Math.exp(-dt * (ctl.hold != null ? 6 : .9)));
  if (glOK) { try { G.render(t, dt); } catch (e) { glOK = false; document.documentElement.classList.remove('gl'); console.warn('窑熄了，改用图录版面', e); } } else ctl.disp += (ctl.amb - ctl.disp) * (1 - Math.exp(-dt * 9));
  if ((cnt = cnt + 1) % 20 === 0) { ctl.accR = ctl.tries ? ctl.acc / ctl.tries : 0; ctl.tries *= .3; ctl.acc *= .3; if (ctl.tries < .4) ctl.accR = 0; }
  if (cnt % 3 === 0) { hist.push([t, ctl.disp]); if (hist.length > 500) hist.shift(); const r = paper.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) chartDraw(); }
  const k = Math.round(ctl.disp) + '|' + ctl.E.toFixed(1) + '|' + ctl.accR.toFixed(2); if (k !== gaugeKey) { gaugeKey = k; drawGauge(); }
  // 跟不上就降一点分辨率
  if (glOK && raw < .2 && G.frames > 40) { slow = slow * .97 + raw * .03; if (slow > .0235 && G.q > .8 && cnt - (G.lastQ || 0) > 90) { G.q *= .88; G.lastQ = cnt; G.resizeGL(); G.force(); } }
}
async function boot() {
  const root = document.documentElement;
  try { initGL(); G.build(); glOK = true; root.classList.add('gl'); } catch (e) { console.info('WebGL 不可用，使用图录版面', e || ''); chartLayout(); ctl.disp = ctl.amb = T_ROOM; }
  requestAnimationFrame(tick); here();
  const txt = $$('[data-carve]').map(e => e.textContent).join(''), fs = ['900 100px "Noto Serif SC"', '600 60px "Cormorant Garamond"', '400 16px "Noto Serif SC"', '700 16px "Noto Serif SC"', '400 14px "JetBrains Mono"'];
  await Promise.race([Promise.all([...fs.map(f => document.fonts.load(f, txt + '此刻炉温由你掌着拉一下风箱看笔往上走。')), document.fonts.ready]), new Promise(r => setTimeout(r, 2500))]).catch(() => { });
  if (glOK) G.build(); else chartLayout();
  document.fonts.ready.then(() => setTimeout(() => { if (Math.abs(document.documentElement.scrollHeight - lastDoc) > 2) { lastDoc = document.documentElement.scrollHeight; glOK ? G.build() : chartLayout(); } }, 400));
  lastDoc = root.scrollHeight;
}
let lastDoc = 0, rz = 0; lastW = innerWidth; let lastH = innerHeight;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const wch = innerWidth !== lastW, hch = Math.abs(innerHeight - lastH) > (isM() ? 160 : 4); if (!wch && !hch) { if (glOK) { G.resizeGL(); G.force(); } return; } lastW = innerWidth; lastH = innerHeight; TILE = sizeTiles(); glOK ? G.build() : chartLayout(); }, 160); });
addEventListener('scroll', here, { passive: true });
document.addEventListener('visibilitychange', () => { last = 0; if (G) G.force(); });
window.__kiln = { ctl, get groups() { return groups; }, get G() { return G; } };
boot();
})();
