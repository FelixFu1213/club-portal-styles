/* 贴图：面板丝印、接触阴影、点阵、键帽字、热敏纸抖动图。全部 Canvas 现画。 */
(function () {
  const T = THREE, INK = '#1a1b1a', ORG = '#ff4d00';
  const SANS = '"Noto Sans SC",sans-serif', MONO = '"JetBrains Mono","Noto Sans SC",monospace', NUM = '"Space Grotesk","Noto Sans SC",sans-serif';
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);

  // 布局（面板坐标，x 右 y 上，单位约等于 2cm）
  const L = window.LAYOUT = {
    screen: { x: -3.9, y: 2.62, w: 6.7, h: 3.62 },
    year: { x: 1.92, y: 2.6, r: 1.2 },
    printer: { x: 5.8, y: 3.72, w: 3.3, h: 1.1 },
    grille: { x: 5.8, y: 2.12 },
    feed: { x: 4.85, y: 1.0 }, power: { x: 6.75, y: 1.0 },
    knobs: [{ x: -6.65, y: -0.72 }, { x: -5.0, y: -0.72 }, { x: -3.35, y: -0.72 }],
    fader: { x: -1.35, y: -0.64, len: 1.36 },
    keys: { x0: -7.0, dx: 0.9, y: -3.42 },
    matrix: { x: 1.98, y: -0.47, w: 3.84, h: 0.98 },
    toggles: [4.55, 5.4, 6.25, 7.1].map(x => ({ x, y: -0.56 })),
    out: { x: 0.72, y: -3.25 }, jacks: [0, 1, 2, 3, 4, 5].map(i => ({ x: 2.12 + i * 1.02, y: -3.25 }))
  };
  const FW = 15.4, FH = 9.6;
  L.uv = (x, y) => [(x + FW / 2) / FW, (y + FH / 2) / FH];

  function face(c, club, fontsReady) {
    const S = c.width / FW, g = c.getContext('2d');
    const X = x => (x + FW / 2) * S, Y = y => (FH / 2 - y) * S;
    g.clearRect(0, 0, c.width, c.height);
    // 底色：白烤漆 / 炭黑跳线区
    g.fillStyle = '#f0f1ed'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#1b1c1b'; g.fillRect(X(-0.1), Y(-1.5), 8 * S, 4 * S);
    // 接触阴影
    const ao = (x, y, r, a = .5, dx = .1, dy = -.14, k = 1.45) => {
      const G = g.createRadialGradient(X(x + dx), Y(y + dy), r * .7 * S, X(x + dx), Y(y + dy), r * k * S);
      G.addColorStop(0, `rgba(24,22,18,${a})`); G.addColorStop(.5, `rgba(24,22,18,${a * .32})`); G.addColorStop(1, 'rgba(24,22,18,0)');
      g.fillStyle = G; g.beginPath(); g.arc(X(x + dx), Y(y + dy), r * k * S, 0, 7); g.fill();
    };
    const aoBox = (x, y, w, h, b, a) => { g.save(); g.shadowColor = `rgba(24,22,18,${a})`; g.shadowBlur = b * S; g.shadowOffsetX = .05 * S; g.shadowOffsetY = .07 * S; g.fillStyle = '#5a5a56'; g.beginPath(); g.roundRect(X(x - w / 2), Y(y + h / 2), w * S, h * S, .2 * S); g.fill(); g.restore(); };
    ao(L.year.x, L.year.y, 1.3, .6); L.knobs.forEach(k => ao(k.x, k.y, .56, .6));
    L.toggles.forEach(k => ao(k.x, k.y, .25, .55, .05, -.06, 1.7));
    ao(L.feed.x, L.feed.y, .24, .5, .03, -.04, 1.6); ao(L.power.x, L.power.y, .24, .5, .03, -.04, 1.6);
    aoBox(L.screen.x, L.screen.y, L.screen.w, L.screen.h, .16, .5);
    aoBox(L.printer.x, L.printer.y, L.printer.w, L.printer.h, .22, .6);
    aoBox(L.matrix.x, L.matrix.y, L.matrix.w, L.matrix.h, .1, .5);
    // 丝印
    const line = (x1, y1, x2, y2, w = .02, col = INK) => { g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); };
    const txt = (s, x, y, h, o = {}) => { g.fillStyle = o.c || INK; g.font = `${o.w || 700} ${h * S}px ${o.f || SANS}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; g.fillText(s, X(x), Y(y)); };
    const pol = (k, r, a) => [k.x + Math.sin(a) * r, k.y + Math.cos(a) * r];
    // 年份盘
    const A = 135 * Math.PI / 180;
    for (let i = 0; i <= 70; i++) { const a = -A + 2 * A * i / 70, m = i % 10 === 0; line(...pol(L.year, 1.4, a), ...pol(L.year, m ? 1.56 : 1.47, a), m ? .035 : .014); }
    club.timeline.forEach((e, i) => { const [x, y] = pol(L.year, 1.78, -A + 2 * A * i / 7); txt(String(e.year).slice(2), x, y, .23, { f: NUM }); });
    txt('年份', L.year.x, 0.88, .21);
    // 三个参数旋钮
    ['温度', '学习率', '层数'].forEach((n, i) => {
      const k = L.knobs[i], cnt = i === 2 ? 7 : 10;
      for (let j = 0; j <= cnt; j++) { const a = -A + 2 * A * j / cnt; line(...pol(k, .68, a), ...pol(k, .78, a), .018); }
      txt(n, k.x, -1.62, .22);
    });
    txt('0', L.knobs[0].x - .66, -1.38, .14, { f: NUM, w: 500 }); txt('2', L.knobs[0].x + .66, -1.38, .14, { f: NUM, w: 500 });
    txt('慢', L.knobs[1].x - .66, -1.38, .14, { w: 500 }); txt('快', L.knobs[1].x + .66, -1.38, .14, { w: 500 });
    txt('1', L.knobs[2].x - .66, -1.38, .14, { f: NUM, w: 500 }); txt('8', L.knobs[2].x + .66, -1.38, .14, { f: NUM, w: 500 });
    // 推子
    for (let j = 0; j <= 10; j++) { const y = L.fader.y - L.fader.len / 2 + L.fader.len * j / 10, m = j % 5 === 0; line(L.fader.x - .42, y, L.fader.x - (m ? .62 : .52), y, .016); line(L.fader.x + .42, y, L.fader.x + (m ? .62 : .52), y, .016); }
    txt('阈值', L.fader.x, -1.84, .22, { c: '#d23f00' }); txt('越过', -.5, -.32, .14, { w: 500 });
    // 喇叭孔
    for (let j = -5; j <= 5; j++) for (let i = -13; i <= 13; i++) {
      const x = L.grille.x + (i + (j & 1 ? .5 : 0)) * .105, y = L.grille.y + j * .092; if (Math.hypot((x - L.grille.x) / 1.38, (y - L.grille.y) / .52) > 1) continue;
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(X(x + .006), Y(y - .008), .032 * S, 0, 7); g.fill();
      g.fillStyle = '#0d0e0d'; g.beginPath(); g.arc(X(x), Y(y), .031 * S, 0, 7); g.fill();
    }
    txt('走纸', L.feed.x + .62, L.feed.y, .19); txt('电源', L.power.x - .62, L.power.y, .19);
    // 通知区
    club.notices.forEach((n, i) => { txt(['一', '二', '三', '四'][i], L.toggles[i].x, .2, .17, { w: 500 }); });
    txt('通知', .4, .2, .17, { w: 500 });
    // 跳线区（白丝印）
    const W = '#eceee9';
    txt('信号', L.out.x, -2.32, .22, { c: '#ff7a3d' });
    g.strokeStyle = '#ff7a3d'; g.lineWidth = .025 * S; g.beginPath(); g.arc(X(L.out.x), Y(L.out.y), .52 * S, 0, 7); g.stroke();
    line(1.4, -1.95, 1.4, -4.4, .014, '#8b8f8a');
    club.projects.forEach((p, i) => {
      const j = L.jacks[i]; txt(p.name, j.x, -2.32, p.name.length > 4 ? .175 : .22, { c: W });
      g.strokeStyle = '#8b8f8a'; g.lineWidth = .014 * S; g.beginPath(); g.arc(X(j.x), Y(j.y), .44 * S, 0, 7); g.stroke();
      line(j.x, -3.74, j.x, -4.1, .014, '#8b8f8a'); txt(String(i + 1), j.x, -4.3, .26, { c: W, f: NUM });
    });
    // 键盘区
    txt(club.name, -6.95, -4.62, .17, { a: 'left', w: 900 }); 
    return c;
  }

  function noise(n, amp) { // 喷砂颗粒
    const c = mk(n, n), g = c.getContext('2d'), d = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = 128 + (rnd() - .5) * amp; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); return c;
  }
  function keycaps(c, club) {
    const g = c.getContext('2d'), s = c.height; g.clearRect(0, 0, c.width, s); g.textAlign = 'center'; g.textBaseline = 'middle';
    club.timeline.forEach((e, i) => { g.fillStyle = i === 7 ? '#2a0c00' : INK; g.font = `700 ${s * .5}px ${NUM}`; g.fillText(String(e.year).slice(2), s * (i + .5), s * .54); }); return c;
  }
  function ticker(c, s) { // 1 像素 = 1 颗灯珠
    const g = c.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff'; g.font = '12px "Fusion Pixel 12px Proportional SC"'; g.textBaseline = 'alphabetic'; g.fillText(s, 0, 14); return Math.ceil(g.measureText(s).width);
  }
  function slipHead(c, club) {
    const g = c.getContext('2d'), w = c.width, h = c.height; g.fillStyle = '#fdfdfa'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1d1c'; g.textAlign = 'center';
    g.font = `900 ${w * .2}px ${SANS}`; g.fillText(club.name, w / 2, h * .3); g.font = `500 ${w * .052}px ${MONO}`;
    club.stats.forEach((s, i) => { g.textAlign = 'left'; g.fillText(s.label, w * .1, h * (.46 + i * .09)); g.textAlign = 'right'; g.fillText(String(s.value), w * .9, h * (.46 + i * .09)); g.fillRect(w * .1, h * (.475 + i * .09), w * .8, 2); });
    return c;
  }
  function contact(c) { const g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h);
    for (const [b, a, o] of [[34, .34, 0], [16, .4, 0], [6, .6, 0]]) { g.save(); g.shadowColor = `rgba(20,18,14,${a})`; g.shadowBlur = b; g.shadowOffsetX = 4000; g.fillStyle = '#000'; g.beginPath(); g.roundRect(w * .14 - 4000 + b * .1, h * .14 + b * .16, w * .72, h * .72, w * .04); g.fill(); g.restore(); } return c; }

  // 新闻插图：1-bit Bayer 抖动
  const B = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  const h1 = n => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
  const curve = (x, y) => { // 十八条损失曲线，十七条发散
    let v = 0; for (let k = 0; k < 18; k++) { const good = k === 17, q = h1(k * 3.1), b = .2 + q * .5; let f = good ? .86 - .68 * Math.exp(-x * 4) : .2 + .5 * (1 - Math.exp(-x * (3 + q * 3))) - (x > b ? Math.pow((x - b) * (3 + q * 4), 2) : 0);
      f += .008 * Math.sin(x * 90 + k * 9) * (good ? .5 : 1); const d = Math.abs(y - f); v += good ? Math.exp(-d * d * 9000) * 1.6 : Math.exp(-d * d * 14000) * .42; } return v + .02; };
  const night = (x, y) => { // 通宵：亮着灯的楼
    const m = Math.hypot((x - .82) * 2.3, y - .26); let v = .92 - y * .45; if (m < .15) v = .0; else v -= .35 * Math.exp(-(m - .15) * 9);
    const c = Math.floor(x * 7), t = .3 + h1(c + 3) * .35; if (y > t) { v = 1; const u = (x * 7 % 1) * 4, w = (y - t) * 15; if (u % 1 > .25 && u % 1 < .8 && w % 1 > .3 && w % 1 < .75 && h1(Math.floor(u) + Math.floor(w) * 9 + c * 31) > .42) v = 0; } return v; };
  const glass = (g, w, h) => { // 透明的盒子，里面是一张网络
    const G = g.createLinearGradient(0, 0, w, h); G.addColorStop(0, '#fff'); G.addColorStop(1, '#a8a8a8'); g.fillStyle = G; g.fillRect(0, 0, w, h);
    const cx = w * .5, cy = h * .49, a = h * .43, P = (x, y, z) => [cx + (x * .98 - z * .72) * a, cy + (y * .78 + (x * .2 + z * .3)) * a]; // x,y,z ∈ [-1,1]
    const poly = (ps, f) => { g.beginPath(); ps.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p))); g.closePath(); g.fillStyle = f; g.fill(); }, ln = (p, q, W, c) => { g.beginPath(); g.moveTo(...P(...p)); g.lineTo(...P(...q)); g.lineWidth = W; g.strokeStyle = c; g.stroke(); };
    const X = 1.5, Y = .72, Z = .62; poly([[-X, Y, -Z], [X, Y, -Z], [X, Y, Z], [-X, Y, Z]], 'rgba(0,0,0,.42)'); poly([[-X, -Y, -Z], [X, -Y, -Z], [X, Y, -Z], [-X, Y, -Z]], 'rgba(0,0,0,.13)');
    for (const e of [[[-X, Y, -Z], [X, Y, -Z]], [[-X, -Y, -Z], [-X, Y, -Z]], [[X, -Y, -Z], [X, Y, -Z]]]) ln(...e, 1, '#666');
    const Ls = [3, 5, 5, 4, 2], N = Ls.map((n, i) => Array.from({ length: n }, (_, j) => [-1.2 + i * .6, (j - (n - 1) / 2) * .29, (j % 2 - .5) * .5])); for (let i = 0; i < 4; i++) N[i].forEach((p, j) => N[i + 1].forEach((q, k) => { const o = h1(i * 31 + j * 7 + k * 3); if (o > .3) ln(p, q, o > .82 ? 2.2 : .8, o > .82 ? '#000' : '#555'); }));
    N.flat().forEach((p, i) => { const c = P(...p), r = h * (.022 + h1(i) * .026); g.beginPath(); g.arc(...c, r, 0, 7); g.fillStyle = h1(i + 4) > .45 ? '#000' : '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#000'; g.stroke(); });
    poly([[-X, -Y, Z], [-.6, -Y, Z], [-1.05, Y, Z], [-X, Y, Z]], 'rgba(255,255,255,.4)'); const C8 = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]]; C8.forEach((c, i) => { const n = C8[(i + 1) % 4]; ln([...c, Z], [...n, Z], 2.4, '#000'); }); ln([-X, -Y, -Z], [X, -Y, -Z], 2, '#000'); ln([-X, -Y, -Z], [-X, -Y, Z], 2, '#000'); ln([X, -Y, -Z], [X, -Y, Z], 2, '#000'); ln([X, Y, -Z], [X, Y, Z], 2, '#000'); ln([-X, Y, -Z], [-X, Y, Z], 1, '#555'); };
  const hall = (g, w, h) => { // 开放日：一面墙挂 46 块屏，前面全是人头
    const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#999'); G.addColorStop(.7, '#f4f4f4'); g.fillStyle = G; g.fillRect(0, 0, w, h); let n = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { if (n++ > 46 || (r === 3 && c === 11)) continue; const x = w * (.03 + c * .0795), y = h * (.05 + r * .155), W = w * .066, H = h * .12, k = h1(r * 13 + c * 5); g.fillStyle = '#000'; g.fillRect(x, y, W, H); g.fillStyle = k > .5 ? '#fff' : '#bbb'; g.fillRect(x + 2, y + 2, W - 4, H - 4); g.strokeStyle = '#000'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= 8; i++) { const yy = y + H / 2 + Math.sin(i * (1 + k * 2) + k * 9) * H * .24; g[i ? 'lineTo' : 'moveTo'](x + 3 + (W - 6) * i / 8, yy); } k > .28 ? g.stroke() : (g.fillStyle = '#333', g.beginPath(), g.arc(x + W / 2, y + H / 2, H * .26, 0, 7), g.fill()); }
    for (let r = 0; r < 3; r++) { const s = h * (.055 + r * .026), m = [17, 13, 9][r]; for (let i = -1; i <= m; i++) { const x = w * (i + .5 + (h1(i * 7 + r * 3) - .5) * .6) / m, y = h * (.76 + r * .1) - h1(i + r * 11) * h * .05; g.fillStyle = ['#777', '#3c3c3c', '#000'][r]; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y + s * 2.75, s * 1.75, s * 1.8, 0, Math.PI, 0); g.lineTo(x + s * 1.75, h + 4); g.lineTo(x - s * 1.75, h + 4); g.closePath(); g.stroke(); g.fill(); g.beginPath(); g.ellipse(x, y, s * .82, s, 0, 0, 7); g.stroke(); g.fill(); } } };
  const pics = [glass, night, curve, hall];
  function dither(i, w = 240) { const h = Math.round(w * .43), c = mk(w, h), g = c.getContext('2d'), d = g.createImageData(w, h), f = pics[i % 4]; let src; if (f.length === 3) { const q = mk(w, h).getContext('2d', { willReadFrequently: true }); f(q, w, h); src = q.getImageData(0, 0, w, h).data; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, v = src ? 1 - src[o] / 255 : f(x / w, y / h), on = v > (B[(y % 8) * 8 + x % 8] + 1.5) / 65; d.data[o] = d.data[o + 1] = 25; d.data[o + 2] = 24; d.data[o + 3] = on ? 255 : 0; }
    g.putImageData(d, 0, 0); return c; }

  window.TEX = { mk, face, noise, keycaps, ticker, slipHead, contact, dither, FW, FH };
})();
