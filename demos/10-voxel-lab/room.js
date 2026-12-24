/* 旧实验楼 304：整间活动室的体素施工图。坐标 = 室内坐标，地板顶面 y=0，左墙 x=0，右墙 z=0 */
(function () {
  'use strict';
  const { Vol, glyphs, hash } = VOX;
  const C = { ink: '#1b2430', cream: '#fff1d2', wall: '#ffe9c4', wall2: '#ffdfae', cobalt: '#2447ff', tomato: '#ff5a3c', yellow: '#ffc72e', grass: '#37c871', wood: '#e2a45c', wood2: '#c98544', wood3: '#a9682f', steel: '#8fa3ad', steel2: '#6d808c', dark: '#2a3440', dark2: '#394652', white: '#fffaf0', pink: '#ff9aa2', teal: '#1f9e93', sky: '#9fe3ee', skin: '#ffd0a6' };
  // 发光分组：1 开发位屏幕 2 直播位 3 显卡架 4 霓虹 5 售货机 6 彩灯串 7 工作台灯 8 炼金锅 9 玻璃柜 10 透明脑 11 门外走廊 12 回声音箱 13 常亮 14 楼下窗户
  const E = { mon: 1, live: 2, rack: 3, neon: 4, vend: 5, fairy: 6, lamp: 7, pot: 8, cab: 9, brain: 10, door: 11, echo: 12, on: 13, win: 14 };
  const pick = (a, r) => a[Math.floor(r * a.length) % a.length];

  function buildRoom() {
    const v = new Vol(130, 88, 106, 4, 22, 4), B = (...a) => v.box(...a), P = (...a) => v.set(...a);
    /* ── 楼体剖面 ── */
    B(-4, -4, -4, 126, 4, 102, (i, k) => k === 0 ? '#d9cbb0' : k === 1 ? '#b7a78d' : '#efe2c6');
    B(-4, -20, -4, 125, 16, 101, (i, k, j) => { const row = k >> 1, o = row & 1 ? 3 : 0; if (i > 2 && i < 121 && j < 97 && j > 2) return null; const t = (i > 120 ? j : i) + o; return (k & 1) === 0 && 0 ? '#c9543c' : (t % 6 === 0 || k % 3 === 0) ? '#d3694f' : pick(['#e07a5c', '#db7255', '#e58566'], hash(((t / 6) | 0), (k / 3) | 0, 7)); });
    for (let i = 6; i < 116; i += 14) { if (i > 26 && i < 88) continue; win(i, 0); }
    for (let j = 6; j < 90; j += 14) win(j, 1);
    function win(a, side) { B(...(side ? [120, -17, a - 1, 2, 11, 9] : [a - 1, -17, 96, 9, 11, 2]), '#fff1d2'); for (let k = 0; k < 9; k++) for (let i = 0; i < 7; i++) { const fr = i === 3 || k === 4; const lit = hash(a, side, 3) > .42; const c = fr ? '#fff1d2' : (lit ? '#ffd98a' : '#7cc6cf'); side ? P(121, -16 + k, a + i, c, !fr && lit ? E.win : 0) : P(a + i, -16 + k, 97, c, !fr && lit ? E.win : 0); } }
    { const g = glyphs('旧实验楼'); B(32, -18, 97, 54, 14, 1, C.cream); v.artZ(33, -5, 98, g.map(r => r.slice(0, 52)), { '#': '#1f7f78' }); }
    for (let i = 0; i < 46; i++) { const x = 90 + ((hash(i, 1, 1) * 30) | 0), L = 3 + ((hash(i, 2, 1) * 11) | 0); for (let k = 0; k < L; k++) P(x, -4 - k, 98, k % 3 ? '#2fae63' : '#4fd07f'); } // 爬山虎
    /* ── 地板与墙 ── */
    B(0, -1, 0, 120, 1, 96, (i, k, j) => { const r = j >> 2, o = (hash(r, 0, 5) * 30) | 0, s = ((i + o) / 26) | 0; if ((i + o) % 26 === 0 || j % 4 === 3) return '#d1924e'; return pick(['#eebb76', '#e9b46d', '#f1c281', '#e6ae66'], hash(r, s, 2)); });
    const H = 64;
    const wallC = (a, k) => k < 1 ? '#fffaf0' : k < 11 ? (a % 6 === 0 ? '#1c8f86' : '#26a69a') : k === 11 ? '#fffaf0' : ((a >> 2) % 3 === 0 && k % 9 === 4 && a % 4 === 1 ? '#ffd894' : C.wall);
    B(0, 0, -4, 122, H, 4, (i, k, j) => k >= H - 1 ? C.ink : (j === 3 ? wallC(i, k) : (i > 119 ? '#efe2c6' : '#d9cbb0')));
    B(-4, 0, -4, 4, H, 102, (i, k, j) => k >= H - 1 ? C.ink : (i === 3 ? wallC(j - 4, k) : (j > 99 ? '#efe2c6' : '#d9cbb0')));
    /* ── 左墙：窗 ── */
    const wz0 = 18, wz1 = 53, wy0 = 20, wy1 = 50;
    B(-4, wy0, wz0, 4, wy1 - wy0, wz1 - wz0, null);
    for (let y = wy0 - 1; y <= wy1; y++) for (let z = wz0 - 1; z <= wz1; z++) { const e = y < wy0 || y >= wy1 || z < wz0 || z >= wz1, m = z === 35 || z === 36 || y === 38; if (e || m) { P(-2, y, z, C.white); if (e) { P(-1, y, z, C.white); P(0, y, z, C.white); } } }
    B(0, wy0 - 2, wz0 - 2, 4, 1, wz1 - wz0 + 4, C.white);
    for (const [z0, dir] of [[wz0 - 5, 1], [wz1 + 3, -1]]) B(1, 15, Math.min(z0, z0 + dir * 6), 2, 37, 7, (i, k, j) => (j % 3 === i ? '#ff7a5c' : C.tomato));
    B(1, 52, wz0 - 7, 1, 1, wz1 - wz0 + 14, C.wood3);
    // 窗台：多肉、仙人掌、小风车
    [[21, '#37c871'], [27, '#7ddc5a'], [44, '#2fae63']].forEach(([z, c], i) => { B(1, 19, z, 3, 2, 3, i === 1 ? C.cobalt : C.tomato); if (i === 1) { B(2, 21, z + 1, 1, 5, 1, c); P(2, 23, z, c); P(2, 24, z, c); P(2, 24, z + 2, c); P(2, 26, z + 1, C.pink); } else B(1, 21, z, 3, 3, 3, (a, b, d) => (a + b + d) % 2 ? c : (b < 2 ? '#1f8a4c' : null)); });
    B(1, 19, 49, 2, 5, 1, '#fff'); B(1, 22, 47, 1, 1, 5, C.yellow); B(1, 20, 49, 1, 5, 1, C.yellow);
    /* ── 左墙：低书柜 ── */
    B(0, 0, 17, 9, 17, 38, (i, k, j) => { const sh = k % 8 === 0 || k === 16, up = j === 0 || j === 37 || j === 18; if (i === 8 && !sh && !up) return null; if (!sh && !up && i > 1) return null; return sh || up ? C.wood2 : C.wood3; });
    for (let s = 0; s < 2; s++) { let z = 18; while (z < 53) { if (z >= 34 && z < 36) { z = 36; continue; } const r = hash(z, s, 9), w = 1 + (r > .6 ? 1 : 0), h = 4 + ((hash(z, s, 4) * 3.4) | 0); if (r < .1) { z += 1; continue; } const c = pick([C.cobalt, C.tomato, C.yellow, C.grass, C.white, C.teal, '#ff9f43', C.ink, '#ffb3a1'], hash(z, s, 1)); for (let i = 0; i < w && z + i < 53; i++) B(3, 1 + s * 8, z + i, 5, h, 1, (a, k) => k === h - 2 ? '#fff6dd' : c); z += w; } }
    B(2, 17, 30, 5, 6, 5, (i, k, j) => k < 5 ? '#fff' : null); B(6, 18, 31, 1, 3, 3, C.cobalt); // 石膏像底座盒
    B(2, 17, 40, 5, 1, 9, C.tomato); B(2, 18, 41, 5, 1, 7, C.cobalt); B(3, 19, 41, 4, 1, 7, C.white);
    /* ── 右墙角：显卡架（8 张卡） ── */
    const rk = (x, y, z, w, h, d) => B(x, y, z, w, h, d, (i, k, j) => ((i < 1 || i >= w - 1) + (k < 1 || k >= h - 1 || k % 10 === 0) + (j < 1 || j >= d - 1)) >= 2 ? '#46545f' : (j === 0 ? '#202a33' : null));
    rk(2, 0, 1, 26, 42, 13);
    for (let r = 0; r < 4; r++) { B(3, r * 10, 2, 24, 1, 11, '#5b6a75'); for (let c = 0; c < 2; c++) { const x = 4 + c * 12, y = 2 + r * 10, body = pick(['#3a4651', '#e9edf0', '#3a4651', '#4b5863'], (r * .27 + c * .4) % 1); B(x, y, 3, 10, 7, 9, body); const f = r * 2 + c;
        for (const fx of [x + 1, x + 6]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cn = (i === 0 || i === 3) && (j === 0 || j === 3); if (!cn) P(fx + i - (fx > x + 1 ? 1 : 0), y + 2 + j, 12, (i + j) % 2 ? '#11181e' : '#1d2730'); }
        for (let i = 0; i < 10; i++) P(x + i, y, 12, pick(['#37ff8b', '#37ff8b', '#b6ff3c'], hash(f, i, 1)), E.rack, 40 + ((hash(f, i >> 1, 2) * 200) | 0)); P(x + 9, y + 6, 12, C.tomato, E.rack, 60 + f * 20); P(x + 7, y + 6, 12, C.yellow, E.rack, 90 + f * 9); } }
    B(3, 42, 3, 24, 1, 10, '#5b6a75'); B(20, 43, 4, 6, 5, 7, '#d8a667'); P(22, 44, 11, C.tomato); P(23, 44, 11, C.tomato);
    for (let k = 0; k < 40; k++) { P(28, k, 3, k % 5 ? C.cobalt : C.yellow); P(28, k, 5, C.tomato); } // 走线
    /* ── 排队侠：取号机 ── */
    B(33, 0, 2, 9, 2, 7, C.ink); B(34, 2, 3, 7, 14, 5, C.yellow); B(34, 16, 3, 7, 1, 5, '#ffe27a'); B(35, 5, 8, 5, 1, 1, C.ink); B(36, 3, 8, 3, 2, 1, C.white); B(33, 17, 3, 9, 9, 4, C.ink); B(36, 26, 4, 3, 2, 2, C.tomato);
    /* ── 长桌（两个工位） ── */
    B(45, 11, 2, 40, 1, 16, (i, k, j) => j === 15 ? C.wood2 : (hash(i >> 3, j >> 1, 3) > .5 ? '#f3cf95' : '#efc788')); for (const [x, z] of [[45, 2], [83, 2], [45, 16], [83, 16]]) B(x, 0, z, 2, 11, 2, C.white); B(63, 0, 4, 9, 10, 12, C.white); for (let i = 0; i < 3; i++) { B(63, 1 + i * 3, 16, 9, 2, 1, '#fff'); B(66, 2 + i * 3, 17, 3, 1, 1, C.tomato); }
    const mon = (x, y, z, w, h) => { B(x, y, z, w, h, 1, C.ink); B(x + (w >> 1) - 1, y - 2, z - 1, 3, 3, 1, C.steel2); B(x + (w >> 1) - 3, y - 2, z - 1, 7, 1, 3, C.steel2); };
    mon(46, 14, 5, 17, 11); mon(64, 14, 4, 9, 14); mon(74, 14, 6, 11, 9);
    const kb = (x, z, c) => { B(x, 12, z, 11, 1, 4, (i, k, j) => (i + j) % 2 ? c : '#fff'); P(x, 12, z, C.tomato); P(x + 13, 12, z + 1, C.ink); P(x + 13, 12, z + 2, C.ink); }; kb(48, 12, '#dfe6ea'); kb(71, 13, '#ffd8cc');
    B(61, 12, 13, 2, 3, 2, C.tomato); B(46, 12, 8, 1, 2, 2, C.yellow); P(63, 12, 10, C.white); P(64, 12, 10, C.yellow); P(65, 12, 11, C.pink); B(83, 12, 13, 2, 4, 2, C.cobalt); P(83, 16, 13, '#fff');
    B(47, 0, 5, 6, 10, 10, (i, k, j) => j === 9 ? (k > 1 && k < 9 && i > 0 && i < 5 ? '#141c23' : C.white) : C.white); for (const y of [3, 6]) { P(49, y, 14, C.sky, E.mon, 0); P(50, y + 1, 14, C.sky, E.mon, 0); P(50, y, 14, '#5fd3e0', E.mon); }
    // 直播位：环形灯 + 麦克风
    { const cx = 88, cy = 26, z = 12; for (let a = 0; a < 40; a++) { const t = a / 40 * 6.283; P(Math.round(cx + Math.cos(t) * 4.4), Math.round(cy + Math.sin(t) * 4.4), z, '#fff3cf', E.live); } B(cx, 0, z - 1, 1, 22, 1, C.ink); B(cx - 2, 0, z - 1, 5, 1, 1, C.ink); B(cx, 0, z - 3, 1, 1, 5, C.ink); B(cx - 1, 24, z, 3, 5, 1, C.ink); P(cx, 27, z + 1, C.tomato, E.live, 80); }
    B(81, 12, 9, 1, 6, 1, C.ink); B(78, 17, 9, 4, 1, 1, C.ink); B(77, 16, 9, 2, 3, 2, C.dark2);
    /* 椅子 */
    const chair = (x, z, c) => { B(x, 6, z, 8, 1, 7, c); B(x, 7, z + 7, 8, 8, 1, (i, k) => (k > 0 || (i > 2 && i < 5)) ? c : null); B(x + 3, 1, z + 3, 2, 5, 2, C.ink); B(x, 0, z + 3, 8, 1, 2, C.ink); B(x + 3, 0, z, 2, 1, 8, C.ink); }; chair(51, 20, C.cobalt); chair(75, 20, C.tomato);
    /* ── 右墙：白板 + 霓虹招牌 ── */
    B(50, 29, 0, 34, 14, 1, (i, k) => (i === 0 || i === 33 || k === 0 || k === 13) ? C.steel : '#ffffff'); B(56, 28, 1, 12, 1, 2, C.steel); P(58, 29, 1, C.tomato); P(59, 29, 1, C.tomato); P(62, 29, 1, C.cobalt); P(63, 29, 1, C.cobalt);
    { const p = (x, y, c) => P(51 + x, 30 + y, 0, c); for (let i = 0; i < 14; i++) p(1 + i, 1, C.ink); for (let i = 0; i < 10; i++) p(1, 1 + i, C.ink); // 损失曲线
      [10, 9, 7, 8, 6, 5, 5, 4, 3, 4, 3, 2, 2].forEach((y, i) => { p(2 + i, y, C.tomato); }); p(12, 6, C.grass); p(13, 7, C.grass); p(11, 7, C.grass);
      const L = [[18, [2, 5, 8]], [23, [1, 4, 7, 10]], [28, [3, 7]]]; for (let a = 0; a < 2; a++) for (const y0 of L[a][1]) for (const y1 of L[a + 1][1]) for (let t = 1; t < 5; t += 2) p(L[a][0] + t, Math.round(y0 + (y1 - y0) * t / 5), '#a9c0ff'); L.forEach(([x, ys]) => ys.forEach(y => { p(x, y, C.cobalt); p(x + 1, y, C.cobalt); p(x, y + 1, C.cobalt); p(x + 1, y + 1, C.cobalt); })); }
    { const g = glyphs('开源社'); B(47, 45, 0, 41, 15, 1, (i, k) => (i % 40 === 0 && k % 14 === 0) ? null : '#26323d'); const w = Math.max(...g.map(r => r.trimEnd().length)); v.artZ(48 + ((39 - w) >> 1), 58, 1, g, { '#': '#ff5a3c' }, E.neon); P(46, 50, 0, C.ink); for (let k = 0; k < 6; k++) P(45, 50 - k, 0, C.ink); }
    // 三点钟方向的挂钟（指针在 main.js 里走）
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const r = Math.hypot(i, j); if (r < 5.4) P(37 + i, 46 + j, 0, r > 4.3 ? C.tomato : (r > 3.4 && (i === 0 || j === 0)) ? C.ink : C.white); }
    /* ── 右墙：布告栏 + 茶水柜 ── */
    B(92, 24, 0, 24, 21, 1, (i, k) => (i < 1 || i > 22 || k < 1 || k > 19) ? C.wood3 : pick(['#d79a5c', '#dba264', '#d0924f'], hash(i, k, 3)));
    [[94, 35, 9, 8, C.white, 1], [105, 37, 8, 6, C.yellow, 0], [94, 26, 7, 7, '#a9ecc4', 0], [103, 26, 6, 9, C.white, 2], [110, 27, 4, 7, '#ffb3a1', 0]].forEach(([x, y, w, h, c, t]) => { B(x, y, 1, w, h, 1, (i, k) => { if (t === 1 && k > 2 && k < h - 1 && i > 0 && i < w - 1) return (i + k) % 3 ? '#ff9f43' : C.cobalt; if (t !== 1 && k % 2 === 1 && i > 0 && i < w - 1 - (k === 1 ? 2 : 0)) return '#8a7a63'; return c; }); P(x + (w >> 1), y + h - 1, 2, C.tomato); });
    B(90, 0, 1, 20, 14, 9, (i, k, j) => k === 13 ? C.white : (j === 8 && (i === 9 || i === 10) && k > 5 && k < 9 ? C.ink : (i === 0 || i === 19 || k === 0) ? C.wood2 : '#f0c488')); // 柜
    B(92, 14, 2, 7, 10, 6, (i, k, j) => (j > 2 && k > 0 && k < 6) ? null : (k > 7 ? C.steel : C.tomato)); B(94, 15, 6, 3, 3, 2, '#5b2e17'); P(97, 22, 7, C.grass, E.on); // 咖啡机
    B(100, 14, 7, 2, 2, 2, C.yellow);
    // 透明脑：玻璃罩在 main.js
    B(102, 14, 2, 8, 2, 7, C.ink); { const br = [[3, 4, 3], [4, 6, 4], [5, 7, 4], [5, 7, 4], [4, 6, 4], [3, 3, 3]]; br.forEach(([a, w, d], y) => { for (let j = -(d >> 1); j <= d >> 1; j++) for (let i = -(w >> 1); i < w - (w >> 1); i++) { if (Math.abs(i) + Math.abs(j) > 4) continue; const g = (hash(i, y, j) > .45); P(106 + i, 17 + y, 5 + j, g ? '#ff6f91' : '#ffab9c', E.brain, g ? 0 : 0); } }); }
    /* ── 门 304 与电灯开关 ── */
    B(120, 0, -4, 2, H, 4, '#efe2c6');
    B(-4, 0, 57, 4, 34, 15, (i, k, j) => i === 0 ? '#ffe2a0' : null, E.door); B(-3, 0, 57, 3, 34, 15, null);
    B(0, 0, 56, 1, 35, 1, C.white); B(0, 0, 72, 1, 35, 1, C.white); B(0, 34, 56, 1, 1, 17, C.white); B(0, 0, 57, 1, 1, 15, C.wood3);
    B(1, 1, 57, 13, 32, 1, (i, k) => (k > 18 && k < 28 && i > 3 && i < 9) ? '#bff0f2' : (i === 11 && k > 13 && k < 17) ? C.yellow : (i === 0 || i === 12 || k === 0 || k === 31) ? '#1a56c9' : '#2f6fe8'); // 推开的门
    { const g = glyphs('304'); B(0, 37, 54, 1, 13, 22, (i, k, j) => (k === 0 || k === 12 || j === 0 || j === 21) ? C.white : C.cobalt); const w = Math.max(...g.map(r => r.trimEnd().length)); v.artX(1, 47, 65 + (w >> 1), g, { '#': '#fff0c4' }, E.door); }
    B(0, 26, 73, 1, 9, 5, C.white); B(1, 28, 74, 1, 5, 3, C.yellow, E.on); B(2, 31, 74, 1, 2, 3, C.tomato, E.on); // 开关
    /* ── 左墙：空调（坏过两次）、合影、售货机 ── */
    B(0, 48, 80, 7, 9, 17, (i, k, j) => (i === 6 && k < 2) ? C.dark2 : (i === 6 && k === 3) ? '#dfe6ea' : C.white); P(7, 54, 83, C.grass, E.on); // 机身
    B(7, 51, 87, 1, 2, 8, (i, k, j) => (j === 0 || j === 7) ? null : '#ffe27a'); B(7, 50, 90, 1, 5, 2, '#ffe27a'); // 胶带
    // 百人合影
    B(0, 25, 79, 1, 20, 18, (i, k, j) => (k === 0 || k === 19 || j === 0 || j === 17) ? C.ink : k > 14 ? C.sky : '#6fcf6a');
    for (let r = 0; r < 5; r++) for (let q = 0; q < 8; q++) { const z = 80 + q * 2 + 0, y = 26 + r * 3, h = hash(q, r, 8); P(1, y + 1, z, pick([C.skin, '#e8b088', '#ffdcb8'], h)); P(1, y + 2, z, pick([C.ink, '#6b3b1e', '#3b2a20', '#b5651d', C.tomato], hash(q, r, 3))); P(1, y, z, pick([C.cobalt, C.tomato, C.yellow, C.white, C.teal, '#ff9f43'], hash(q, r, 5))); }
    B(0, 0, 83, 11, 23, 13, (i, k, j) => { if (i < 10) return C.tomato; if (k < 2 || k > 21 || j === 0 || j > 11) return C.tomato; if (j === 10 || j === 11) return '#ffb3a1'; if (k < 5) return j > 2 && j < 8 ? C.ink : C.tomato; return null; });
    B(9, 5, 84, 1, 17, 9, (i, k, j) => k % 4 === 0 ? '#ffffff' : '#fff2d8', E.vend); for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { const c = pick([C.cobalt, C.grass, C.yellow, C.tomato, '#ff9f43', C.teal], hash(r, q, 6)); B(10, 6 + r * 4, 84 + q * 2 + (q > 1 ? 1 : 0), 1, 2, 1, c, E.vend); } P(11, 14, 94, C.grass, E.vend, 0); P(11, 12, 94, C.cobalt, E.vend);
    B(1, 23, 85, 6, 5, 6, (i, k, j) => k === 4 && (i % 5 && j % 5) ? null : '#d8a667'); B(2, 27, 87, 3, 2, 2, C.grass);
    // 接水的桶（空调正下方偏右）
    B(14, 0, 90, 7, 6, 6, (i, k, j) => { const e = i === 0 || i === 6 || j === 0 || j === 5; if ((i === 0 || i === 6) && (j === 0 || j === 5)) return null; return k === 0 || e ? C.sky : k < 4 ? '#4fb3d9' : null; });
    /* ── 地毯、沙发、茶几 ── */
    B(24, 0, 46, 38, 1, 44, (i, k, j) => { if ((i === 0 || i === 37) && (j === 0 || j === 43)) return null; const e = Math.min(i, 37 - i, j, 43 - j); if (e < 1) return '#fff6dd'; if (e < 3) return C.teal; if (e === 3) return '#fff6dd'; const d = Math.abs(i - 18.5) + Math.abs(j - 21.5); return ((d | 0) % 8) < 1 ? '#ffd25e' : ((d | 0) % 8) < 2 ? '#ff8a70' : '#ff6f52'; });
    // 沙发背对镜头左前，面向右墙
    B(26, 1, 80, 32, 5, 11, (i, k) => k === 0 && i % 30 > 1 ? C.ink : '#3b63ff'); B(26, 6, 88, 32, 7, 4, (i, k) => i % 11 === 10 ? '#1c37cc' : C.cobalt); B(26, 6, 80, 3, 4, 9, '#1c37cc'); B(55, 6, 80, 3, 4, 9, '#1c37cc'); B(29, 6, 81, 13, 1, 7, '#5377ff'); B(43, 6, 81, 12, 1, 7, '#5377ff'); B(30, 7, 84, 5, 4, 3, C.yellow); B(56, 10, 83, 4, 1, 7, C.white); B(58, 5, 83, 1, 5, 7, (i, k, j) => (k + j) % 3 ? C.white : C.tomato);
    // 茶几：泡面、披萨、手柄、桌游
    B(33, 6, 60, 20, 1, 11, (i, k, j) => (i + j) % 7 === 0 ? '#e8b26c' : '#f3cf95'); for (const [x, z] of [[34, 61], [51, 61], [34, 69], [51, 69]]) B(x, 1, z, 1, 5, 1, C.wood3);
    const noodle = (x, y, z, open) => { B(x, y, z, 3, 3, 3, (i, k, j) => k === 1 ? C.tomato : '#fff6e2'); if (open) { P(x + 1, y + 2, z + 1, '#ffcf5a'); P(x + 3, y + 3, z + 1, C.wood3); P(x + 4, y + 4, z + 1, C.wood3); } else B(x, y + 3, z, 3, 1, 3, C.yellow); };
    noodle(35, 7, 62, true); noodle(40, 7, 66, false); B(43, 7, 61, 8, 1, 8, (i, k, j) => (i % 7 === 0 || j % 7 === 0) ? '#c98544' : (i + j === 8 || i === j) ? '#d9632f' : hash(i, j, 5) > .72 ? C.tomato : '#ffcf5a'); B(36, 7, 67, 3, 1, 2, C.ink); P(36, 7, 67, C.tomato);
    /* ── 机械臂工作台 ── */
    B(70, 10, 38, 28, 1, 13, (i, k, j) => (i % 27 === 0 || j % 12 === 0) ? '#1a8a80' : (i % 4 === 0 || j % 4 === 0) ? '#4cc4b8' : '#36b3a6'); for (const [x, z] of [[71, 39], [96, 39], [71, 49], [96, 49]]) B(x, 0, z, 1, 10, 1, C.steel2); B(71, 3, 39, 26, 1, 11, C.steel); B(73, 4, 41, 8, 5, 7, C.tomato); B(75, 9, 44, 4, 1, 1, C.ink); B(84, 4, 42, 9, 4, 6, '#d8a667'); 
    B(88, 11, 46, 4, 2, 3, C.yellow); P(93, 11, 48, C.steel); P(94, 11, 47, C.steel); P(95, 11, 46, C.steel); B(72, 11, 47, 6, 1, 2, C.white); P(73, 12, 47, C.cobalt); B(95, 11, 40, 2, 3, 2, C.grass); 
    B(94, 11, 44, 1, 14, 1, C.ink); B(86, 25, 44, 9, 1, 1, C.ink); B(84, 24, 43, 4, 1, 3, C.yellow); B(84, 23, 43, 4, 1, 3, '#ffe9a8', E.lamp); // 台灯
    // 奖杯（2022）
    B(90, 11, 40, 3, 1, 3, C.ink); B(91, 12, 41, 1, 2, 1, C.yellow); B(90, 14, 40, 3, 3, 3, (i, k, j) => k === 2 && i === 1 && j === 1 ? '#c98d10' : C.yellow); P(89, 15, 41, C.yellow); P(93, 15, 41, C.yellow);
    /* ── 炼金锅（课表） ── */
    { const cx = 74, cz = 76; v.cyl(cx, 0, cz, 4, 1, '#ff9f43', E.pot); v.cyl(cx, 1, cz, 5, 1, C.ink); v.cyl(cx, 2, cz, 6.2, 5, C.dark); v.cyl(cx, 7, cz, 6.6, 1, C.dark2); v.cyl(cx, 7, cz, 5, 1, '#7dff4f', E.pot); B(cx + 6, 5, cz - 1, 2, 1, 3, C.ink); B(cx - 1, 5, cz + 6, 3, 1, 2, C.ink);
      for (let k = 0; k < 15; k++) P(cx + 1 + (k >> 2), 7 + k, cz - 1 - (k >> 3), C.wood3);
      // 旁边立着的课表
      B(cx - 9, 0, cz + 8, 13, 12, 1, (i, k) => (i === 0 || i === 12 || k === 0 || k === 11) ? C.ink : k === 10 ? C.tomato : (i % 3 === 0 || k % 3 === 0) ? '#cbd8dc' : k > 6 ? '#fff' : pick(['#fff', C.yellow, '#a9ecc4', C.sky], hash((i / 3) | 0, (k / 3) | 0, 2))); }
    /* ── 旧服务器玻璃柜 ── */
    B(101, 0, 62, 16, 5, 16, (i, k, j) => k === 4 ? C.white : (i === 15 && k === 2 && j > 3 && j < 12) ? C.yellow : C.ink); B(105, 5, 66, 8, 15, 9, (i, k, j) => k === 14 ? '#e6d9b8' : i === 7 ? ((k > 9 && k < 13 && j > 1 && j < 7) ? '#b7a985' : (k === 7 && j > 1 && j < 7) ? '#6d6650' : k < 5 && j % 2 && k > 0 ? '#a49873' : '#d8caa4') : j === 8 ? ((k % 3 === 1 && i > 1 && i < 6 && k < 10) ? '#a49873' : '#d8caa4') : '#d0c29a');
    P(113, 10, 68, '#5cff9a', E.cab, 0); P(113, 10, 70, C.tomato, E.cab, 120); P(113, 14, 69, '#5cff9a', E.cab, 170); B(107, 7, 75, 4, 1, 1, '#5cff9a', E.cab, 200); B(101, 26, 62, 16, 1, 16, (i, k, j) => (i % 15 === 0 || j % 15 === 0) ? C.ink : null); for (const [x, z] of [[101, 62], [116, 62], [101, 77], [116, 77]]) B(x, 5, z, 1, 21, 1, C.ink); B(103, 26, 64, 12, 1, 2, '#eafff0', E.cab);
    /* ── 回声：音箱 ── */
{ const x = 63, z = 90; B(x, 0, z, 7, 1, 7, C.wood3); for (const [i, j] of [[1, 1], [5, 1], [1, 5], [5, 5]]) B(x + i, 1, z + j, 1, 4, 1, C.wood2); B(x, 5, z, 7, 1, 7, C.wood); v.cyl(x + 3, 6, z + 3, 3, 7, '#eef3f5'); v.cyl(x + 3, 7, z + 3, 3, 1, '#5b8cff', E.echo); v.cyl(x + 3, 13, z + 3, 2, 1, '#5b8cff', E.echo); }
    v.cyl(110, 0, 34, 6, 2, '#ff8a70'); v.cyl(110, 2, 34, 5.4, 2, C.tomato); v.cyl(109, 4, 33, 4, 2, '#ff8a70'); B(108, 4, 36, 5, 1, 3, C.white); // 懒人沙发与看到一半的书
    /* ── 48 小时遗迹：睡袋、泡面塔、快递箱 ── */
    B(86, 0, 81, 9, 3, 15, (i, k, j) => (k === 2 && (i === 0 || i === 8)) ? null : j < 4 ? '#fff6dd' : (j % 4 === 0 ? '#1f8a4c' : C.grass)); B(87, 2, 82, 7, 2, 3, C.white);
    for (let k = 0; k < 5; k++) noodle(98 + (k === 3 ? 1 : 0), k * 4, 84, false); for (let k = 0; k < 3; k++) noodle(102, k * 4, 85, false); noodle(99, 0, 88, true); B(103, 0, 90, 2, 4, 2, C.cobalt); B(100, 0, 92, 4, 2, 2, C.steel);
    B(108, 0, 84, 10, 9, 10, (i, k, j) => k === 8 && (i > 3 && i < 6) ? '#f1d9a8' : (i === 9 && (j === 4 || j === 5)) || (j === 9 && (i === 4 || i === 5)) ? '#f1d9a8' : '#d8a667'); B(110, 9, 86, 7, 6, 7, (i, k, j) => (i === 6 && j === 3) || (j === 6 && i === 3) ? '#f1d9a8' : '#c98f4f'); P(112, 11, 92, C.tomato); P(113, 11, 92, C.tomato); P(114, 12, 92, C.tomato);
    /* ── 地上的生活痕迹 ── */
    const cable = (pts, c) => { for (let k = 0; k < pts.length - 1; k++) { let [x, z] = pts[k]; const [x2, z2] = pts[k + 1]; while (x !== x2 || z !== z2) { if (!v.has(x, 0, z)) P(x, 0, z, c); if (x !== x2) x += Math.sign(x2 - x); else z += Math.sign(z2 - z); } } };
    cable([[28, 14], [28, 17], [44, 17], [44, 19], [48, 19], [48, 15]], C.ink); cable([[28, 15], [30, 15], [30, 33], [68, 33], [68, 44], [72, 44]], C.cobalt); cable([[90, 14], [104, 14], [104, 60], [106, 60], [106, 62]], '#ff9f43'); 
    [[65, 25], [67, 28], [64, 29], [92, 20], [41, 24]].forEach(([x, z]) => { B(x, 0, z, 2, 2, 2, '#fffaf0'); }); B(94, 0, 14, 5, 7, 5, (i, k, j) => (i % 4 && j % 4 && k) ? (k > 5 ? '#fffaf0' : null) : C.grass); // 纸团与废纸篓
    B(12, 1, 38, 11, 1, 3, C.yellow); for (const x of [13, 20]) { P(x, 0, 38, C.ink); P(x, 0, 40, C.ink); } // 滑板
    B(18, 0, 60, 4, 1, 2, C.pink); B(18, 0, 64, 4, 1, 2, C.pink); B(17, 0, 74, 6, 8, 5, (i, k, j) => k === 7 && (i % 5 === 0 || j % 4 === 0) ? null : (i === 5 && k < 4) ? '#1f9e53' : C.grass); // 拖鞋、书包
    { B(112, 0, 14, 6, 6, 6, (i, k, j) => (i % 5 === 0 && j % 5 === 0) ? null : k > 4 ? C.wood3 : C.white); for (let k = 0; k < 6; k++) P(115, 6 + k, 17, C.wood3); for (let a = 0; a < 90; a++) { const t = hash(a, 1, 2) * 6.28, r = hash(a, 2, 2) * 6, y = hash(a, 3, 2) * 13; P(Math.round(115 + Math.cos(t) * r * (1 - y / 26)), Math.round(12 + y), Math.round(17 + Math.sin(t) * r * (1 - y / 26)), pick(['#2fae63', '#37c871', '#57d98a', '#1f8a4c'], hash(a, 4, 2))); } } // 大盆栽
    /* ── 彩灯串 ── */
    const bulbs = [C.yellow, '#ffe9a8', C.tomato, '#ffe9a8', C.grass, '#ffe9a8'];
    for (let i = 0; i < 122; i++) { const y = 62 - Math.round(3.4 * Math.abs(Math.sin(i / 24.4 * Math.PI))); if (!(i > 45 && i < 90 && y < 61)) { P(i, y, 0, C.ink); if (i % 4 === 2) { P(i, y - 1, 1, pick(bulbs, (i / 4 % 6) / 6), E.fairy, 20 + i); } } else if (i % 4 === 2) { P(i, 61, 0, C.ink); P(i, 60, 1, pick(bulbs, (i / 4 % 6) / 6), E.fairy, 20 + i); } }
    for (let i = 0; i < 96; i++) { const y = 62 - Math.round(3.4 * Math.abs(Math.sin(i / 24 * Math.PI))); P(0, y, i, C.ink); if (i % 4 === 2) P(1, y - 1, i, pick(bulbs, (i / 4 % 6) / 6), E.fairy, 140 + (i >> 1)); }
    return v;
  }

  const Z = [0, 0, 1], X = [1, 0, 0];
  const LIGHTS = [
    { name: 'mon', c: [.45, .9, 1.0], k: 1.0, r: 15, R: 62, s: [[54, 20, 8, Z], [50, 19, 8, Z], [68, 22, 7, Z]] },
    { name: 'live', c: [1, .86, .62], k: 0.8, r: 13, R: 50, s: [[79, 19, 9, Z], [88, 26, 15, Z]] },
    { name: 'rack', c: [.16, 1, .42], k: 1.15, r: 13, R: 60, s: [[9, 6, 16, Z], [20, 6, 16, Z], [9, 18, 16, Z], [20, 18, 16, Z], [9, 30, 16, Z], [20, 34, 16, Z]] },
    { name: 'neon', c: [1, .24, .12], k: 1.5, r: 20, R: 100, s: [[52, 52, 6], [60, 52, 6], [68, 52, 6], [76, 52, 6], [84, 52, 6]] },
    { name: 'vend', c: [1, .93, .78], k: 0.95, r: 13, R: 55, s: [[14, 8, 88, X], [14, 14, 88, X], [14, 19, 88, X]] },
    { name: 'fairy', c: [1, .66, .26], k: 1.05, r: 15, R: 40, norm: 6, s: [8, 20, 32, 44, 56, 68, 80, 92, 104, 116].map(x => [x, 57, 3]).concat([8, 20, 32, 44, 56, 68, 80, 92].map(z => [3, 57, z])) },
    { name: 'lamp', c: [1, .62, .22], k: 1.7, r: 12, R: 48, s: [[85, 21, 44, [0, -1, 0]], [87, 21, 45, [0, -1, 0]]] },
    { name: 'pot', c: [.5, 1, .14], k: 1.25, r: 11, R: 46, s: [[74, 11, 76], [72, 13, 78], [76, 12, 74]] },
    { name: 'cab', c: [.72, 1, .82], k: 1.0, r: 11, R: 42, s: [[109, 24, 70, [0, -1, 0]], [115, 14, 72], [110, 12, 77]] },
    { name: 'brain', c: [1, .42, .46], k: 1.0, r: 10, R: 40, s: [[106, 20, 10], [102, 24, 8]] },
    { name: 'door', c: [1, .74, .36], k: 1.15, r: 17, R: 70, s: [[-1.5, 8, 64, X], [-1.5, 18, 61, X], [-1.5, 26, 67, X]] },
    { name: 'echo', c: [.3, .55, 1], k: 1.0, r: 9, R: 34, s: [[66.5, 15.5, 93], [71, 8, 95], [64, 8, 97.4], [61.5, 9, 91]] }
  ];

  // 可点击热区：[x0,y0,z0,x1,y1,z1]
  const HOT = {
    door: { b: [0, 0, 55, 3, 52, 73], t: '304 的门', go: 'y2019' }, live: { b: [73, 0, 2, 93, 32, 28], t: '直播工位', go: 'y2020' }, ac: { b: [0, 46, 79, 9, 58, 97], t: '坏过两次的空调', go: 'y2021' },
    trophy: { b: [88, 11, 39, 95, 18, 44], t: '最佳交互奖', go: 'y2022' }, rack: { b: [1, 0, 0, 29, 49, 15], t: '算力小屋 · 8 张显卡', go: 'y2023' }, marathon: { b: [85, 0, 80, 106, 21, 96], t: '48 小时遗迹', go: 'y2024' },
    photo: { b: [0, 24, 78, 3, 46, 97], t: '百人合影', go: 'y2025' }, cabinet: { b: [100, 0, 61, 118, 28, 79], t: '那台旧服务器', go: 'y2026' },
    arm: { b: [68, 0, 37, 88, 32, 52], t: '握手', item: 0 }, robot: { b: [0, 0, 0, 0, 0, 0], t: '小源', item: 1 }, brain: { b: [101, 13, 1, 111, 27, 11], t: '透明脑', item: 2 }, queue: { b: [32, 0, 1, 43, 29, 10], t: '排队侠', item: 3 }, pot: { b: [64, 0, 68, 82, 22, 86], t: '课表炼金术', item: 4 }, echo: { b: [62, 0, 89, 71, 15, 98], t: '回声', item: 5 },
    board: { b: [91, 23, 0, 117, 46, 3], t: '布告栏', go: 'news' }, sw: { b: [0, 25, 73, 4, 36, 79], t: '电灯开关', act: 'light' }, vend: { b: [0, 0, 82, 13, 24, 97], t: '自动售货机', say: '咣当。' }, neon: { b: [46, 44, 0, 89, 61, 3], t: '开源社', go: 'home' }, sofa: { b: [25, 0, 79, 60, 14, 93], t: '沙发', say: '坐下就起不来了。' }, table: { b: [32, 0, 59, 54, 13, 72], t: '泡面还热着', say: '泡面还热着。' }, wb: { b: [49, 27, 0, 85, 44, 3], t: '白板', say: '损失还在往下掉。' }, plant: { b: [108, 0, 10, 121, 26, 24], t: '大盆栽', say: '谁记得浇水？' }
  };

  /* ── 小人、猫、机器人、机械臂零件 ── */
  function person(o) {
    const S = o.skin || C.skin, H = o.hair, T = o.shirt, L = o.pants || C.dark2, parts = {};
    const head = new Vol(12, 12, 11, 6, 1, 5); head.box(-4, 0, -3, 8, 7, 7, S); head.box(-4, 5, -4, 8, 3, 8, (i, k, j) => (k === 0 && j === 7) ? null : H); head.box(-4, 1, -4, 8, 5, 2, H); head.box(-5, 3, -3, 1, 4, 4, H); head.box(4, 3, -3, 1, 4, 4, H);
    if (o.style === 'long') { head.box(-5, -1, -4, 10, 7, 3, H); } if (o.style === 'bun') head.box(-2, 7, -4, 4, 3, 4, H); if (o.style === 'cap') { head.box(-4, 6, -4, 8, 2, 8, o.cap); head.box(-4, 6, 4, 8, 1, 2, o.cap); } if (o.style === 'spike') for (let i = -4; i < 4; i += 2) head.box(i, 8, -2 + (i & 2), 1, 1, 3, H);
    for (const x of [-3, 2]) { head.set(x, 3, 3, C.ink); head.set(x, 2, 3, C.ink); } head.set(-4, 1, 3, C.pink); head.set(3, 1, 3, C.pink); if (o.glasses) { for (const x of [-4, -3, -2, 1, 2, 3]) head.set(x, 4, 3, C.ink); head.set(-1, 3, 3, C.ink); head.set(0, 3, 3, C.ink); } if (o.phones) { head.box(-5, 2, -1, 1, 4, 3, o.phones); head.box(4, 2, -1, 1, 4, 3, o.phones); head.box(-4, 8, 0, 8, 1, 1, o.phones); }
    const body = new Vol(8, 9, 7, 4, 1, 3); body.box(-3, 0, -2, 6, 7, 4, (i, k, j) => (o.stripe && k % 2 === 0) ? o.stripe : T); if (o.badge) body.box(0, 3, 2, 2, 2, 1, o.badge); if (o.pack) body.box(-3, 1, -3, 6, 5, 1, o.pack);
    const arm = new Vol(2, 8, 3, 1, 7, 1); arm.box(-1, -5, -1, 2, 6, 3, (i, k) => k < 2 ? S : T); const leg = new Vol(3, 6, 4, 1, 5, 2); leg.box(-1, -5, -2, 3, 5, 3, (i, k) => k === 0 ? (o.shoes || C.white) : L); leg.box(-1, -5, 1, 3, 1, 1, o.shoes || C.white);
    return { head, body, arm, leg };
  }
  function portrait(o) { const p = person(o), v = new Vol(12, 17, 11, 6, 6, 5); for (const [q, dy] of [[p.head, 0], [p.body, -7]]) for (let y = 0; y < q.ny; y++) for (let z = 0; z < q.nz; z++) for (let x = 0; x < q.nx; x++) { const c = q.c[x + q.nx * (z + q.nz * y)]; if (c) v.set(x - q.ox, y - q.oy + dy, z - q.oz, c & 0xffffff); } return v; }
  function cat() {
    const O = '#fffaf0', W = '#fffaf0', D = '#1b2430', b = new Vol(9, 17, 13, 4, 0, 6);
    b.box(-2, 0, -4, 5, 6, 7, (i, k, j) => j === 6 && k < 5 && i > 0 && i < 4 ? W : (j < 3 && k > 1) || (i > 2 && k > 3) ? D : O); b.box(-2, 0, 3, 2, 1, 1, W); b.box(1, 0, 3, 2, 1, 1, W);
    b.box(-3, 6, -1, 7, 5, 5, (i, k, j) => j === 4 && k < 2 && i > 1 && i < 5 ? W : (k > 1 && (i < 3 || i > 4)) || j < 2 ? D : O); b.set(-3, 11, 1, D); b.set(-2, 11, 1, D); b.set(2, 11, 1, D); b.set(3, 11, 1, D); b.set(-3, 12, 1, D); b.set(3, 12, 1, D); for (const x of [-2, 2]) { b.set(x, 8, 3, '#b6ff3c', E.on); } b.set(0, 7, 3, C.pink); return b;
  }
  function robot() { const b = new Vol(14, 17, 12, 7, 0, 6); b.box(-4, 0, -3, 2, 2, 6, C.ink); b.box(2, 0, -3, 2, 2, 6, C.ink); b.box(-3, 2, -2, 6, 4, 5, '#eef3f5'); b.box(-1, 3, 3, 2, 2, 1, C.yellow); b.box(-5, 6, -3, 10, 8, 7, (i, k, j) => (i % 9 === 0 && k % 7 === 0) ? null : '#eef3f5'); b.box(-4, 7, 4, 8, 6, 1, C.ink); for (const x of [-3, 2]) b.box(x, 9, 4, 1, 3, 1, '#7dffea', E.on); b.box(-1, 8, 4, 2, 1, 1, '#7dffea', E.on); b.box(0, 14, 0, 1, 2, 1, C.steel); b.set(0, 16, 0, C.tomato, E.on); b.box(-6, 8, -1, 1, 3, 3, C.tomato); b.box(5, 8, -1, 1, 3, 3, C.tomato); return b; }
  function roomba() { const b = new Vol(14, 4, 14, 7, 0, 7); b.cyl(0, 0, 0, 5.6, 2, '#eef3f5'); b.cyl(0, 0, 0, 5.9, 1, C.ink); b.set(0, 1, 5, C.grass, E.on); return b; }
  function armParts() {
    const base = new Vol(11, 6, 11, 5, 0, 5); base.cyl(0, 0, 0, 4.4, 2, C.ink); base.cyl(0, 2, 0, 3.3, 2, C.white); base.cyl(0, 3, 0, 3.3, 1, C.tomato);
    const l1 = new Vol(8, 18, 7, 4, 2, 3); l1.box(-2, -2, -2, 4, 5, 5, C.tomato); l1.box(-1, 3, -1, 3, 9, 3, C.white); l1.box(-1, 6, -1, 3, 1, 3, C.tomato); l1.box(-2, 11, -2, 4, 3, 5, C.tomato); l1.set(1, 12, 0, C.ink);
    const l2 = new Vol(7, 16, 6, 3, 1, 3); l2.box(-1, 0, -1, 3, 9, 3, C.white); l2.box(-1, 4, -1, 3, 2, 3, C.yellow); l2.box(-1, 9, -1, 3, 2, 3, C.ink);
    const hand = new Vol(9, 8, 5, 4, 0, 2); hand.box(-3, 0, -1, 7, 2, 3, C.tomato); hand.box(-3, 2, -1, 2, 4, 3, C.ink); hand.box(2, 2, -1, 2, 4, 3, C.ink); hand.box(0, 2, 0, 1, 4, 1, C.ink); return { base, l1, l2, hand };
  }
  function banner() { const b = new Vol(20, 46, 4, 3, 0, 1); b.box(0, 0, 0, 1, 42, 1, C.wood3); b.box(1, 11, 0, 14, 29, 1, C.yellow); b.box(1, 40, 0, 15, 1, 1, C.wood3); b.box(1, 9, 0, 14, 2, 1, (i) => i % 4 < 2 ? C.tomato : null); b.artZ(2, 38, 1, glyphs('招'), { '#': C.ink }); b.artZ(2, 24, 1, glyphs('新'), { '#': C.ink }); for (let y = 12; y < 40; y += 4) b.set(15, y, 0, '#ffe9a8', E.fairy, 20 + y); return b; }
  function bang(kind) { const b = new Vol(7, 14, 4, 3, 0, 1), c = kind === 2 ? C.tomato : kind === 1 ? C.yellow : C.white; b.box(-1, 0, 0, 3, 3, 2, c, E.on); b.box(-1, 4, 0, 3, 7, 2, c, E.on); return b; }
  function arrow() { const b = new Vol(12, 14, 4, 6, 0, 1); for (let k = 0; k < 5; k++) b.box(-k, k, 0, k * 2 + 1, 1, 2, C.yellow, E.on); b.box(-1, 5, 0, 3, 6, 2, C.yellow, E.on); return b; }
  function book() { const b = new Vol(9, 3, 7, 4, 0, 3); b.box(-4, 0, -2, 9, 1, 5, C.tomato); b.box(-4, 1, -2, 9, 1, 5, (i, k, j) => i === 4 ? '#d8cdb4' : (j % 2 ? '#fff' : '#efe6cf')); return b; }

  /* ── 六件道具的图标：直接从房间里抠出对应的体素 ── */
  function crop(v, [x0, y0, z0, x1, y1, z1]) { const o = new Vol(x1 - x0, y1 - y0, z1 - z0, 0, 0, 0); for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = v.i(x, y, z); if (i >= 0 && v.c[i]) o.set(x - x0, y - y0, z - z0, v.c[i] & 0xffffff); } return o; }
  function stamp(dst, src, x, y, z) { for (let b = 0; b < src.ny; b++) for (let k = 0; k < src.nz; k++) for (let a = 0; a < src.nx; a++) { const c = src.c[a + src.nx * (k + src.nz * b)]; if (c) dst.set(a - src.ox + x, b - src.oy + y, k - src.oz + z, c & 0xffffff); } return dst; }
  function items(v) {
    const a = armParts(), arm = new Vol(18, 32, 12, 8, 0, 6); stamp(arm, a.base, 0, 0, 0); stamp(arm, a.l1, 0, 5, 0); stamp(arm, a.l2, 0, 18, 0); arm.box(-4, 26, -1, 9, 2, 3, C.tomato); arm.box(-4, 28, -1, 2, 3, 3, C.ink); arm.box(3, 28, -1, 2, 3, 3, C.ink);
    return [arm, robot(), crop(v, [102, 14, 2, 110, 24, 9]), crop(v, [33, 0, 2, 42, 28, 9]), crop(v, [67, 0, 69, 82, 20, 84]), crop(v, [63, 5, 90, 70, 14, 97])];
  }
  window.ROOM = { C, E, buildRoom, LIGHTS, HOT, person, portrait, cat, robot, roomba, armParts, banner, bang, arrow, book, items };
})();
