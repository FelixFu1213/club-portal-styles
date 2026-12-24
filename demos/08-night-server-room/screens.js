/* 机房夜班 · 屏幕内容：所有 CRT 与面板上的字都在这里画 */
(function () {
  'use strict';
  const NS = (window.NS = window.NS || {}); const C = window.CLUB;
  const MONO = '"JetBrains Mono","Noto Sans SC",monospace', SANS = '"Noto Sans SC",sans-serif', PIX = '"Fusion Pixel 12px Proportional SC","Noto Sans SC",sans-serif';
  const G = '#B6FF3B', A = '#FFB000', R = '#FF4B3E', W = '#DCEBC6', DIMG = '#8DB04E', K = '#050705';
  NS.F = { MONO, SANS, PIX };
  let s0 = 77; const rnd = () => { s0 = (s0 * 16807) % 2147483647; return s0 / 2147483647; };
  const pad = (n, l = 2) => String(n).padStart(l, '0');

  /* 文本工具：中英混排折行 */
  const wrap = (x, str, max) => { const out = []; let line = ''; const tk = str.match(/[A-Za-z0-9.@:\/_\-《]+|./gu) || []; for (const t of tk) { if (line && x.measureText(line + t).width > max && !/^[，。、：；》」！？）]$/.test(t)) { out.push(line); line = t.trimStart(); } else line += t; } if (line) out.push(line); return out; };
  const T = (x, str, X, Y, font, col, max, lh) => { x.font = font; x.fillStyle = col; if (!max) { x.fillText(str, X, Y); return Y; } wrap(x, str, max).forEach((l, i) => { x.fillText(l, X, Y); Y += lh; }); return Y - lh; };
  NS.wrap = wrap; NS.T = T;

  /* ---------- 机架面板图集 ---------- */
  NS.paintPlates = () => {
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 2048; return c; };
    const A1 = mk(), L1 = mk(), a = A1.getContext('2d'), l = L1.getContext('2d'); a.fillStyle = '#fff'; a.fillRect(0, 0, 2048, 2048); l.fillStyle = '#000'; l.fillRect(0, 0, 2048, 2048);
    const led = (x, y, c, r = 5) => { l.fillStyle = c; l.fillRect(x - r, y - r * 0.7, r * 2, r * 1.4); a.fillStyle = '#222'; a.fillRect(x - r - 1, y - r * 0.7 - 1, r * 2 + 2, r * 1.4 + 2); };
    const LG = '#0f0', LA = '#00f', LR = '#f00';
    const plate = (x, y, w, h, base) => { const g = a.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgb(${base + 26},${base + 28},${base + 24})`); g.addColorStop(0.08, `rgb(${base},${base + 2},${base})`); g.addColorStop(0.9, `rgb(${base - 8},${base - 6},${base - 8})`); g.addColorStop(1, '#0a0b0a'); a.fillStyle = g; a.fillRect(x, y, w, h);
      for (const X of [x + 16, x + w - 16]) for (const Y of [y + h * 0.25, y + h * 0.75]) { a.fillStyle = '#0c0d0c'; a.beginPath(); a.ellipse(X, Y, 9, 6, 0, 0, 7); a.fill(); a.fillStyle = '#8b9088'; a.beginPath(); a.arc(X, Y, 4, 0, 7); a.fill(); } };
    const label = (x, y, t, c = '#a9b0a2', f = 15) => { a.font = `500 ${f}px ${MONO}`; a.fillStyle = c; a.fillText(t, x, y); };
    const vents = (x, y, w, h, st = 11) => { a.fillStyle = '#060706'; let r = 0; for (let Y = y; Y < y + h; Y += st * 0.86, r++) for (let X = x + (r % 2) * st / 2; X < x + w; X += st) { a.beginPath(); a.arc(X, Y, st * 0.36, 0, 7); a.fill(); } };
    const slotsV = (x, y, w, h, n) => { const s = w / n; for (let i = 0; i < n; i++) { a.fillStyle = '#070807'; a.fillRect(x + i * s + 1, y, s - 2, h); const g = a.createLinearGradient(x + i * s, 0, x + i * s + s, 0); g.addColorStop(0, '#3e423c'); g.addColorStop(0.2, '#23261f'); g.addColorStop(1, '#1a1c18'); a.fillStyle = g; a.fillRect(x + i * s + 3, y + 3, s - 6, h - 6); a.fillStyle = '#070807'; for (let Y = y + 26; Y < y + h - 24; Y += 6) a.fillRect(x + i * s + 8, Y, s - 16, 2.5); led(x + i * s + s / 2, y + 13, rnd() < 0.88 ? LG : LA, 4); a.fillStyle = '#6d7268'; a.fillRect(x + i * s + 8, y + h - 14, s - 16, 5); } };
    const kinds = [
      (x, y) => { plate(x, y, 1024, 150, 38); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const X = x + 60 + i * 218, Y = y + 12 + j * 43; a.fillStyle = '#060706'; a.fillRect(X, Y, 212, 39); a.fillStyle = '#2b2e29'; a.fillRect(X + 3, Y + 3, 206, 33); vents(X + 40, Y + 11, 130, 22, 8); a.fillStyle = '#7b8076'; a.fillRect(X + 186, Y + 8, 14, 23); led(X + 16, Y + 13, LG, 5); led(X + 16, Y + 27, rnd() < 0.2 ? LA : LG, 5); } led(x + 962, y + 30, LG, 7); led(x + 962, y + 55, LG, 5); },
      (x, y) => { plate(x, y, 1024, 150, 30); vents(x + 190, y + 18, 640, 116); label(x + 48, y + 45, 'NODE-' + pad((rnd() * 40) | 0), '#c8cfbf', 20); led(x + 56, y + 80, LG, 8); led(x + 86, y + 80, LG, 6); led(x + 112, y + 80, LA, 6); a.fillStyle = '#555a50'; a.fillRect(x + 870, y + 30, 90, 90); a.fillStyle = '#181a17'; a.fillRect(x + 878, y + 38, 74, 74); led(x + 915, y + 75, LG, 9); },
      (x, y) => { plate(x, y, 1024, 150, 34); for (let j = 0; j < 2; j++) for (let i = 0; i < 24; i++) { const X = x + 112 + i * 34 + ((i / 6) | 0) * 9, Y = y + 26 + j * 56; a.fillStyle = '#74796e'; a.fillRect(X, Y, 30, 40); a.fillStyle = '#050605'; a.fillRect(X + 3, Y + 5, 24, 30); if (rnd() < 0.8) led(X + 8, Y - 5 + (j ? 50 : 0), rnd() < 0.85 ? LG : LA, 4); } label(x + 42, y + 80, 'SW-A', '#c8cfbf', 18); },
      (x, y) => { plate(x, y, 1024, 150, 26); for (let i = 0; i < 24; i++) { const X = x + 70 + i * 37; a.fillStyle = '#8c9185'; a.fillRect(X, y + 48, 31, 44); a.fillStyle = '#030403'; a.fillRect(X + 4, y + 54, 23, 32); a.fillStyle = '#c9cfbf'; a.fillRect(X, y + 22, 31, 14); a.fillStyle = '#333'; a.font = '11px ' + MONO; a.fillText(pad(i + 1), X + 8, y + 33); } a.fillStyle = '#4a4e46'; a.fillRect(x + 60, y + 108, 900, 10); },
      (x, y) => { plate(x, y, 1024, 150, 44); a.fillStyle = '#c9c3a4'; a.fillRect(x + 70, y + 50, 190, 48); a.font = `500 22px "LXGW WenKai",${SANS}`; a.fillStyle = '#23241c'; a.fillText(['备用', '勿动 · 304', '待修', '空'][(rnd() * 4) | 0], x + 84, y + 82); },
      (x, y) => { plate(x, y, 1024, 150, 32); slotsV(x + 58, y + 10, 830, 130, 16); led(x + 930, y + 40, LG, 9); label(x + 912, y + 110, 'RAID', '#a9b0a2', 18); },
      (x, y) => { plate(x, y, 1024, 150, 28); a.fillStyle = '#0a0b0a'; a.fillRect(x + 60, y + 24, 250, 102); a.font = `700 62px ${MONO}`; l.font = a.font; a.fillStyle = '#331'; const v = pad((rnd() * 60 + 180) | 0, 3); l.fillStyle = rnd() < 0.6 ? LA : '#0c0'; l.fillText(v + 'W', x + 80, y + 98); for (let i = 0; i < 8; i++) { a.fillStyle = '#0b0c0b'; a.fillRect(x + 360 + i * 74, y + 40, 60, 66); a.fillStyle = '#4d5149'; a.fillRect(x + 368 + i * 74, y + 48, 44, 50); led(x + 390 + i * 74, y + 122, i < 6 ? LG : LA, 5); } },
      (x, y) => { plate(x, y, 1024, 150, 36); a.fillStyle = '#0a0b0a'; a.fillRect(x + 60, y + 30, 380, 34); a.fillRect(x + 60, y + 84, 380, 34); a.fillStyle = '#4b5046'; a.fillRect(x + 64, y + 42, 372, 8); a.fillRect(x + 64, y + 96, 372, 8); led(x + 420, y + 72, LG, 5); vents(x + 500, y + 26, 380, 100, 14); led(x + 935, y + 75, LG, 10); }
    ];
    for (let i = 0; i < 16; i++) kinds[i % 8]((i % 2) * 1024, ((i / 2) | 0) * 150);
    const big = [
      (x, y) => { plate(x, y, 1024, 300, 30); slotsV(x + 50, y + 14, 924, 132, 18); slotsV(x + 50, y + 154, 924, 132, 18); },
      (x, y) => { plate(x, y, 1024, 300, 26); for (let i = 0; i < 4; i++) { const X = x + 170 + i * 205, Y = y + 150; a.fillStyle = '#050605'; a.beginPath(); a.arc(X, Y, 94, 0, 7); a.fill(); a.strokeStyle = '#4d524a'; for (let r = 20; r < 95; r += 14) { a.lineWidth = 3; a.beginPath(); a.arc(X, Y, r, 0, 7); a.stroke(); } a.lineWidth = 4; for (let k = 0; k < 6; k++) { a.beginPath(); a.moveTo(X, Y); a.lineTo(X + 94 * Math.cos(k * 1.047), Y + 94 * Math.sin(k * 1.047)); a.stroke(); } led(X + 96, y + 26, LG, 6); } label(x + 40, y + 280, 'GPU 0-3', '#b6ff3b', 20); },
      (x, y) => { plate(x, y, 1024, 300, 34); vents(x + 60, y + 24, 560, 250, 16); for (let j = 0; j < 5; j++) { a.fillStyle = '#0a0b0a'; a.fillRect(x + 670, y + 22 + j * 52, 280, 44); a.fillStyle = '#31352f'; a.fillRect(x + 674, y + 26 + j * 52, 272, 36); led(x + 692, y + 44 + j * 52, j === 3 ? LA : LG, 6); vents(x + 720, y + 36 + j * 52, 200, 22, 9); } },
      (x, y) => { plate(x, y, 1024, 300, 24); for (let j = 0; j < 4; j++) for (let i = 0; i < 24; i++) { const X = x + 66 + i * 37, Y = y + 24 + j * 66; a.fillStyle = '#6e7369'; a.fillRect(X, Y, 32, 38); a.fillStyle = '#050605'; a.fillRect(X + 3, Y + 5, 26, 28); if (rnd() < 0.75) led(X + 16, Y + 46, rnd() < 0.8 ? LG : LA, 5); } }
    ];
    for (let i = 0; i < 4; i++) big[i]((i % 2) * 1024, 1200 + ((i / 2) | 0) * 300);
    a.fillStyle = '#fff'; a.fillRect(0, 1810, 2048, 238); l.fillStyle = '#000'; l.fillRect(0, 1810, 2048, 238);
    return [A1, L1];
  };

  /* ---------- 小屏图集：16 种画面 ---------- */
  NS.paintAtlas = () => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1536; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1536); const W0 = 512, H0 = 384;
    const cell = (i, f) => { x.save(); x.translate((i % 4) * W0, ((i / 4) | 0) * H0); x.beginPath(); x.rect(0, 0, W0, H0); x.clip(); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; f(); x.restore(); };
    const lh = H0 / 18, tx = (r, s, k = 1, X = 22) => { x.globalAlpha = k; x.font = `500 17px ${MONO}`; x.fillText(s, X, r * lh + 17); x.globalAlpha = 1; };
    const log = [
      (r) => `step ${18000 + r * 200}  loss ${(2.1 * Math.exp(-r * 0.06) + 0.6 + rnd() * 0.08).toFixed(4)}  lr 3e-4`,
      (r) => { const t = C.timeline[r % 8]; return `[${t.date}] ${t.title}`; },
      (r) => { const p = C.projects[r % 6]; return `${p.en.toLowerCase().padEnd(10)} ${['ok', 'ok', 'sync', 'ok', 'run'][(rnd() * 5) | 0].padEnd(5)} ${(rnd() * 99).toFixed(1)}%`; },
      (r) => `gpu${r % 8}  ${'█'.repeat(3 + rnd() * 11)}`,
      (r) => `epoch ${17 - (r % 17)}/17  ${'='.repeat(r % 17)}>`,
      (r) => Array.from({ length: 4 }, () => ((rnd() * 65535) | 0).toString(16).padStart(4, '0')).join(' ') + '  ' + '开源社越过阈值开始思考训练模型写系统'.slice((r * 3) % 12, (r * 3) % 12 + 5),
      (r) => { const n = C.news[r % 4]; return r % 2 ? '  ' + n.text.slice(0, 20) : `# ${n.title}`; },
      (r) => `queue ${pad(r)}  uid ${pad((rnd() * 128) | 0, 3)}  ${(rnd() * 24).toFixed(1)}h  ${rnd() < 0.5 ? 'RUN' : 'WAIT'}`
    ];
    log.forEach((f, i) => cell(i, () => { for (let r = 0; r < 18; r++) tx(r, f(r), r % 5 === 0 ? 1 : 0.72); }));
    cell(8, () => { x.lineWidth = 4; x.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { x.fillRect(40, 40 + i * 58, 440, 1.5); x.fillRect(40 + i * 88, 40, 1.5, 290); } x.globalAlpha = 1; x.beginPath(); for (let i = 0; i <= 110; i++) { const X = 40 + i * 4, Y = 325 - 270 * (1 - Math.exp(-i * 0.045)) * 0.95 - rnd() * 16 + 0; i ? x.lineTo(X, 365 - Y + 10) : x.moveTo(X, 365 - Y + 10); } x.stroke(); tx(0, 'train/loss', 1, 300); });
    cell(9, () => { x.lineWidth = 5; for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 120; i++) { const X = 20 + i * 4, Y = 80 + k * 110 + Math.sin(i * 0.16 * (k + 1)) * 34 * Math.sin(i * 0.026); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); } });
    cell(10, () => { x.font = `900 250px ${SANS}`; x.textAlign = 'center'; x.fillText('开', 256, 285); });
    cell(11, () => { x.font = `900 250px ${SANS}`; x.textAlign = 'center'; x.fillText('源', 256, 285); });
    cell(12, () => { x.font = `700 170px ${MONO}`; x.textAlign = 'center'; x.fillText('304', 256, 245); x.fillRect(80, 290, 352, 10); });
    cell(13, () => { for (let j = 0; j < 12; j++) for (let i = 0; i < 16; i++) { x.globalAlpha = Math.pow(rnd(), 2.2); x.fillRect(24 + i * 29, 20 + j * 29, 26, 26); } x.globalAlpha = 1; });
    cell(14, () => { for (let i = 0; i < 8; i++) { const h = 60 + rnd() * 250; x.fillRect(34 + i * 57, 350 - h, 40, h); } });
    cell(15, () => { tx(1, 'nightshift@304:~$ uptime', 1); tx(3, C.slogan, 1); tx(5, 'nightshift@304:~$ _', 1); x.lineWidth = 3; x.strokeRect(150, 170, 212, 150); tx(10.5, '夜间值班', 1, 212); tx(12, '请勿关灯', 1, 212); });
    return c;
  };

  /* ---------- 首屏大字 ---------- */
  NS.drawChar = (ch) => (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const s = Math.min(w, h) * 0.86; x.font = `900 ${s}px ${SANS}`; const m = x.measureText(ch); const cw = m.actualBoundingBoxAscent - m.actualBoundingBoxDescent; x.fillText(ch, w / 2, h / 2 + cw / 2); };

  /* ---------- 大事记：uptime 日志 ---------- */
  const monthsSince = (d) => { const [y, m] = d.split('.').map(Number); return (y - 2019) * 12 + m - 9; };
  NS.drawTimeline = (st) => (x, w, h) => {
    x.fillStyle = K; x.fillRect(0, 0, w, h); const L = C.timeline, por = w < 600; const mx = por ? 24 : 48; st.rows = [];
    const top = por ? 26 : 40; T(x, 'uptime --all', mx, top + 14, `500 ${por ? 15 : 17}px ${MONO}`, DIMG); x.textAlign = 'right'; T(x, por ? '8 条' : '304 机房 · 2019.09 至今 · 8 条记录', w - mx, top + 14, `500 ${por ? 15 : 16}px ${MONO}`, DIMG); x.textAlign = 'left';
    x.fillStyle = '#3d5218'; x.fillRect(mx, top + 28, w - mx * 2, 1.5);
    if (!por) { const y0 = top + 42, rh = (h - y0 - 30) / 8; st.rowH = rh; st.y0 = y0;
      L.forEach((t, i) => { const y = y0 + i * rh; st.rows.push([y, y + rh]); const b = y + rh * 0.44; T(x, `[${t.date}]`, mx, b, `700 20px ${MONO}`, i === 7 ? A : G);
        T(x, t.title, mx + 142, b, `700 ${rh > 70 ? 24 : 21}px ${SANS}`, '#F2FBE2'); T(x, t.text, mx + 142, b + rh * 0.38, `400 ${rh > 70 ? 16.5 : 15.5}px ${SANS}`, '#C6D9A8');
        // 累计运行条
        const bw = 118, bx = w - mx - bw, k = (monthsSince(t.date) + 1) / 86; x.fillStyle = '#26330f'; x.fillRect(bx, b - 12, bw, 9); x.fillStyle = i === 7 ? A : G; for (let q = 0; q < 24; q++) if (q / 24 < k) x.fillRect(bx + q * (bw / 24), b - 12, bw / 24 - 1.4, 9); });
    } else { const y0 = top + 38, cur = st.cur, rh = 41, ext = 76; let y = y0; const fit = Math.min(rh, (h - y0 - ext - 16) / 8); 
      L.forEach((t, i) => { const on = i === cur, H = fit + (on ? ext : 0); st.rows.push([y, y + H]); const b = y + fit * 0.66; if (on) { x.fillStyle = '#1b260b'; x.fillRect(mx - 10, y + 3, w - mx * 2 + 20, H - 6); x.fillStyle = i === 7 ? A : G; x.fillRect(mx - 10, y + 3, 4, H - 6); }
        T(x, t.date, mx, b, `700 15px ${MONO}`, i === 7 ? A : G); x.save(); T(x, t.title, mx + 72, b, `700 ${on ? 17 : 16}px ${SANS}`, on ? '#F6FFE6' : '#C9DBAC'); x.restore(); if (on) T(x, t.text, mx + 2, b + 27, `400 15.5px ${SANS}`, '#DCEBC6', w - mx * 2 - 4, 23); y += H; }); }
  };
  NS.drawYear = (st) => (x, w, h) => { x.fillStyle = K; x.fillRect(0, 0, w, h); const t = C.timeline[st.cur]; const last = st.cur === 7; const s = Math.min(w * 0.345, h * 0.78); x.textAlign = 'center'; x.font = `700 ${s}px ${MONO}`; x.fillStyle = last ? A : G; x.fillText(t.year, w / 2, h / 2 + s * 0.36); x.textAlign = 'left'; };
  NS.drawUp = (st) => (x, w, h) => { x.fillStyle = K; x.fillRect(0, 0, w, h); const t = C.timeline[st.cur], m = monthsSince(t.date), col = st.cur === 7 ? A : G; T(x, '那台旧服务器已运行', 28, 46, `500 16px ${SANS}`, '#C6D9A8'); x.font = `700 74px ${MONO}`; x.fillStyle = col; x.fillText(m, 26, 124); const mw = x.measureText(String(m)).width; T(x, '个月', 36 + mw, 122, `700 22px ${SANS}`, W);
    const n = 86, cols = 22, cs = (w - 56) / cols; for (let i = 0; i < n; i++) { x.fillStyle = i <= m ? col : '#26330f'; x.fillRect(28 + (i % cols) * cs, 148 + ((i / cols) | 0) * 17, cs - 3, 12); } };

  /* ---------- 通知：告警台 ---------- */
  NS.drawUrgent = (st) => (x, w, h) => { const n = C.notices[0], ack = st.ack, col = ack ? A : R, por = w < 600; x.fillStyle = '#080504'; x.fillRect(0, 0, w, h); const m = por ? 24 : 46;
    const hh = por ? (h < 225 ? 32 : 40) : 62, t0 = por ? (h < 225 ? 18 : 24) : 40; x.fillStyle = col; x.fillRect(m, t0, w - m * 2, hh); T(x, ack ? '已确认' : '紧急告警', m + 14, t0 + hh * 0.7, `900 ${por ? 21 : 32}px ${SANS}`, '#140504'); x.textAlign = 'right'; T(x, n.date, w - m - 14, t0 + hh * 0.68, `700 ${por ? 16 : 22}px ${MONO}`, '#140504'); x.textAlign = 'left';
    const sm = por && h < 225; const fs = por ? Math.min(29, (w - m * 2) / 10.2) : Math.min(88, (w - m * 2) / 7.2, h * 0.155); let y = t0 + hh + fs * 1.16;
    if (por) y = T(x, n.title, m, y, `900 ${fs}px ${SANS}`, '#FFE9E2', w - m * 2, fs * 1.22); else { T(x, n.title.slice(0, 4), m - 4, y, `900 ${fs}px ${SANS}`, '#FFE9E2'); y += fs * 1.14; T(x, n.title.slice(4), m - 4, y, `900 ${fs}px ${SANS}`, '#FFE9E2'); }
    y = T(x, n.text, m, y + (sm ? 25 : por ? 32 : 50), `500 ${por ? 15.5 : 22}px ${SANS}`, '#FFD2C6', w - m * 2, sm ? 21 : por ? 24 : 34);
    const bw = por ? 168 : 230, bh = sm ? 34 : por ? 42 : 54, by = h - bh - (sm ? 16 : por ? 24 : 42); st.btn = [m, by, bw, bh]; x.lineWidth = 2; x.strokeStyle = col; x.strokeRect(m, by, bw, bh); if (st.hot || ack) { x.fillStyle = col; x.fillRect(m, by, bw, bh); } T(x, ack ? '蜂鸣已关闭' : '确认，关掉蜂鸣', m + (por ? 16 : 24), by + bh * 0.64, `700 ${por ? 16 : 21}px ${SANS}`, st.hot || ack ? '#140504' : '#FFD2C6');
    // 停机的 48 小时，一格一小时
    if (!por) { const X0 = m + bw + 34, cw = (w - m - X0) / 24; for (let i = 0; i < 48; i++) { x.fillStyle = i % 24 < 8 ? '#5a1a14' : col; x.globalAlpha = i % 24 < 8 ? 1 : 0.8; x.fillRect(X0 + (i % 24) * cw, by + ((i / 24) | 0) * 29, cw - 3, 24); } x.globalAlpha = 1; } };
  NS.drawNotice = (i) => (x, w, h) => { const n = C.notices[i], imp = n.level === 'important', col = A, por = w < 400; x.fillStyle = '#080602'; x.fillRect(0, 0, w, h); const m = por ? 22 : 30, f = por ? 15 : 16.5; let y = por ? 36 : 45;
    if (por) { y = Math.max(27, h * 0.29); const tg = imp ? '重要' : '通知'; if (imp) { x.fillStyle = col; x.fillRect(m, y - 17, 40, 23); } T(x, tg, m + (imp ? 4 : 0), y, `${imp ? 900 : 500} 15px ${SANS}`, imp ? '#150d00' : '#D6A24A'); T(x, n.title, m + (imp ? 48 : 38), y + 1, `700 18px ${SANS}`, imp ? '#FFE3A6' : '#FFD27A'); x.textAlign = 'right'; T(x, n.date.slice(5), w - m, y, `500 15px ${MONO}`, '#D6A24A'); x.textAlign = 'left'; T(x, n.text, m, y + (h < 104 ? 24 : 28), `400 15px ${SANS}`, '#F3D9A2', w - m * 2, h < 104 ? 20 : 22); return; }
    if (imp) { x.fillStyle = col; x.fillRect(m, y - 19, 52, 26); T(x, '重要', m + 9, y, `900 17px ${SANS}`, '#150d00'); } else T(x, '通知', m, y, `500 16px ${SANS}`, '#D6A24A'); x.textAlign = 'right'; T(x, n.date, w - m, y, `500 15px ${MONO}`, '#D6A24A'); x.textAlign = 'left';
    y += por ? 33 : 41; T(x, n.title, m, y, `700 ${por ? 20 : 26}px ${SANS}`, imp ? '#FFE3A6' : '#FFD27A'); T(x, n.text, m, y + (por ? 28 : 34), `400 ${f}px ${SANS}`, '#F3D9A2', w - m * 2, por ? 22 : 25); };

  /* ---------- 项目面板（一张图叠 6 层） ---------- */
  NS.drawUnits = (x, w, h, por) => { const uh = h / 6; x.clearRect(0, 0, w, h); x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    C.projects.forEach((p, i) => { const y = i * uh; x.save(); x.translate(0, y);
      if (!por) { T(x, 'U' + pad(12 - i * 2), 50, uh * 0.42, `500 15px ${MONO}`, '#8DB04E'); T(x, String(p.year), 50, uh * 0.72, `500 15px ${MONO}`, '#8DB04E'); T(x, p.name, 122, uh * 0.50, `900 ${uh * 0.36}px ${SANS}`, '#F2FBE2'); const nw = x.measureText(p.name).width; T(x, p.en, 122 + nw + 16, uh * 0.49, `700 17px ${MONO}`, G); const ew = x.measureText(p.en).width; T(x, p.type, 122 + nw + ew + 34, uh * 0.485, `500 15.5px ${SANS}`, A); T(x, p.desc, 122, uh * 0.80, `400 17px ${SANS}`, '#D3E2BD'); }
      else if (uh < 100) { const q = (uh - 80) / 2; T(x, p.name, 30, q + 24, `900 19px ${SANS}`, '#F2FBE2'); const nw = x.measureText(p.name).width; T(x, p.type + ' ' + p.year, 30 + nw + 10, q + 23, `500 15px ${SANS}`, A); T(x, p.desc, 30, q + 47, `400 15px ${SANS}`, '#D3E2BD', w - 60 - 80, 20); }
      else { const q = (uh - 104) / 2; T(x, p.name, 30, q + 30, `900 21px ${SANS}`, '#F2FBE2'); const nw = x.measureText(p.name).width; T(x, p.en, 30 + nw + 10, q + 29, `700 15px ${MONO}`, G); T(x, `${p.type} · ${p.year}`, 30, q + 52, `500 15px ${SANS}`, A); T(x, p.desc, 30, q + 73, `400 15px ${SANS}`, '#D3E2BD', w - 60 - 80, 20); }
      x.restore(); }); };

  /* ---------- 新闻：BBS ---------- */
  NS.drawNews = (st) => (x, w, h) => { const por = w < 600, m = por ? 22 : 46; x.fillStyle = '#060706'; x.fillRect(0, 0, w, h); st.rows = []; x.textBaseline = 'alphabetic';
    const px = (n) => `400 ${n}px ${PIX}`;
    // 站头
    const hh = por ? 48 : 84; x.fillStyle = '#243310'; x.fillRect(m, por ? 22 : 34, w - m * 2, hh); T(x, '开源 BBS', m + 14, (por ? 22 : 34) + hh * (por ? 0.68 : 0.7), px(por ? 24 : 48), G); x.textAlign = 'right'; T(x, por ? '社团新闻' : '社团新闻版 · 304 站', w - m - 14, (por ? 22 : 34) + hh * 0.66, px(por ? 15 : 24), '#E9F6D2'); x.textAlign = 'left';
    let y = (por ? 22 : 34) + hh;
    if (st.open < 0) { const foot = por ? 40 : 58, rh = (h - y - foot - (por ? 6 : 14)) / 4; y += por ? 4 : 10;
      C.news.forEach((n, i) => { const on = i === st.cur; const Y = y + i * rh; st.rows.push([m, Y, w - m * 2, rh]); if (on) { x.fillStyle = '#A6CF52'; x.fillRect(m, Y + 4, w - m * 2, rh - 8); } const c1 = on ? '#0b1004' : '#F2FBE2', c2 = on ? '#0b1004' : '#C4D7A6', c3 = on ? '#26340a' : G;
        if (!por) { T(x, pad(i + 1), m + 16, Y + rh * 0.45, px(36), c3); x.fillStyle = on ? '#0b1004' : i === 0 ? A : '#46601c'; const tw = 78; x.fillRect(m + 78, Y + rh * 0.45 - 25, tw, 31); T(x, n.tag, m + 78 + (tw - n.tag.length * 24) / 2, Y + rh * 0.45 - 1, px(24), on ? '#A6CF52' : i === 0 ? '#150d00' : '#F2FBE2'); T(x, n.title, m + 172, Y + rh * 0.45, `700 25px ${SANS}`, c1); T(x, n.date, m + 78, Y + rh * 0.45 + 33, `500 15px ${MONO}`, c2); T(x, n.text, m + 190, Y + rh * 0.45 + 33, `${on ? 500 : 400} 17px ${SANS}`, c2); }
        else { const ti = rh < 118; let q = Y + (ti ? 20 : 24); T(x, n.tag, m + 10, q, px(15), on ? '#26340a' : i === 0 ? A : G); x.textAlign = 'right'; T(x, n.date, w - m - 10, q, `500 15px ${MONO}`, c2); x.textAlign = 'left'; q = T(x, n.title, m + 10, q + (ti ? 21 : 24), `700 ${ti ? 16 : 16.5}px ${SANS}`, c1, w - m * 2 - 16, ti ? 20 : 22); T(x, n.text, m + 10, q + (ti ? 20 : 23), `400 15px ${SANS}`, c2, w - m * 2 - 16, ti ? 19 : 21); } });
      T(x, por ? '点任意一条打开全文' : '点击或按 1–4 打开一条，再按一次返回', m, h - (por ? 24 : 34), por ? `500 15px ${SANS}` : px(24), '#8DB04E');
    } else { const n = C.news[st.open]; y += por ? 34 : 56; T(x, `less news/${pad(st.open + 1, 3)}.md`, m, y, `500 ${por ? 15 : 17}px ${MONO}`, '#8DB04E'); y = T(x, n.title, m, y + (por ? 52 : 84), px(por ? 36 : 60), '#F6FFE6', w - m * 2, por ? 45 : 74); x.fillStyle = G; x.fillRect(m, y + (por ? 20 : 30), por ? 60 : 120, 5); y = T(x, n.text, m, y + (por ? 62 : 88), `500 ${por ? 18 : 26}px ${SANS}`, '#DCEBC6', w - m * 2, por ? 31 : 44); T(x, `${n.date} · ${n.tag}`, m, y + (por ? 40 : 58), `500 ${por ? 16 : 19}px ${MONO}`, A); x.fillStyle = '#A6CF52'; x.fillRect(m, h - (por ? 58 : 78), por ? 130 : 176, por ? 34 : 42); T(x, '返回列表', m + (por ? 32 : 40), h - (por ? 35 : 49), px(por ? 16.5 : 24), '#0b1004'); st.rows = [[m, por ? 80 : 130, w - m * 2, h - (por ? 100 : 160)]]; }
  };

  /* ---------- 终端 ---------- */
  NS.drawTerm = (tm) => (x, w, h) => { const por = w < 600, m = por ? 20 : 42, fs = por ? 15 : 17.5, lh = por ? 22 : 27; tm.m = m; tm.lh = lh; tm.wpx = w - m * 2; x.fillStyle = K; x.fillRect(0, 0, w, h); x.font = `500 ${fs}px ${MONO}`; const rowsAll = [];
    for (const seg of tm.lines) { const s = seg.t || ''; const W1 = wrap(x, s, tm.wpx - (seg.in || 0)); (W1.length ? W1 : ['']).forEach((l, i) => rowsAll.push({ t: l, c: seg.c, x: (seg.in || 0), b: seg.b, t2: i ? '' : seg.t2, x2: seg.x2 })); }
    const top = por ? 34 : 54, bot = por ? 22 : 34; const cap = Math.floor((h - top - bot) / lh); 
    const pr = tm.prompt, val = tm.value; const inp = tm.busy ? [] : wrap(x, pr + val, tm.wpx); if (!tm.busy && !inp.length) inp.push(pr); const avail = cap - inp.length; tm.max = Math.max(0, rowsAll.length - avail); tm.scroll = Math.min(tm.scroll, tm.max); const end = rowsAll.length - tm.scroll; const vis = rowsAll.slice(Math.max(0, end - avail), end); let y = top;
    for (const r of vis) { x.font = `${r.b ? 700 : 500} ${fs}px ${MONO}`; x.fillStyle = r.c || W; x.fillText(r.t, m + r.x, y); if (r.t2) { x.fillStyle = '#A9C97A'; x.fillText(r.t2, m + r.x2, y); } y += lh; }
    x.font = `500 ${fs}px ${MONO}`; tm.cursor = null; inp.forEach((l, i) => { if (i === 0) { x.fillStyle = G; const p = l.slice(0, pr.length); x.fillText(p, m, y); x.fillStyle = '#F6FFE6'; x.fillText(l.slice(pr.length), m + x.measureText(p).width, y); } else { x.fillStyle = '#F6FFE6'; x.fillText(l, m, y); } if (i === inp.length - 1) tm.cursor = [m + x.measureText(l).width + (val ? 2 : 0), y - fs * 0.92, fs * 0.6, fs * 1.18]; y += lh; });
    if (tm.scroll > 0) { x.fillStyle = A; x.textAlign = 'right'; x.fillText('▼ 下方还有', w - m, top - 4); x.textAlign = 'left'; }
  };

  /* ---------- 旧服务器 ---------- */
  NS.drawOldFace = () => { const c = document.createElement('canvas'); c.width = 768; c.height = 1280; const x = c.getContext('2d'); const w = 768, h = 1280; const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#c9bd97'); g.addColorStop(0.5, '#b9ab82'); g.addColorStop(1, '#9d8f69'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '60,46,20' : '235,225,190'},${rnd() * 0.07})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 3); }
    const bay = (y, hh) => { x.fillStyle = '#6d6243'; x.fillRect(60, y, w - 120, hh); x.fillStyle = '#c2b58d'; x.fillRect(66, y + 5, w - 132, hh - 9); };
    bay(60, 120); x.fillStyle = '#4c4430'; x.fillRect(90, 104, 470, 10); x.fillStyle = '#8b7f5c'; x.fillRect(600, 118, 76, 26); bay(196, 120); x.fillStyle = '#4c4430'; x.fillRect(90, 240, 470, 10); x.fillStyle = '#8b7f5c'; x.fillRect(600, 254, 76, 26); bay(332, 74); x.fillStyle = '#2b2719'; x.fillRect(150, 362, 420, 12); x.fillStyle = '#8b7f5c'; x.fillRect(590, 352, 60, 30);
    // 散热栅
    for (let i = 0; i < 17; i++) { x.fillStyle = '#3f3824'; x.fillRect(90, 760 + i * 26, w - 180, 13); x.fillStyle = 'rgba(255,245,210,.35)'; x.fillRect(90, 773 + i * 26, w - 180, 3); }
    // 报废章与手写胶带
    x.save(); x.translate(225, 505); x.rotate(-0.13); x.strokeStyle = 'rgba(176,34,22,.78)'; x.lineWidth = 9; x.strokeRect(-150, -62, 300, 124); x.font = `900 92px ${SANS}`; x.fillStyle = 'rgba(176,34,22,.78)'; x.textAlign = 'center'; x.fillText('报 废', 0, 34); x.restore();
    x.save(); x.translate(492, 606); x.rotate(0.05); x.fillStyle = '#efe6c4'; x.fillRect(-205, -52, 420, 104); x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(-205, 30, 420, 22); x.font = `700 56px "LXGW WenKai",${SANS}`; x.fillStyle = '#26231a'; x.textAlign = 'center'; x.fillText('先别扔，还能跑', 5, 20); x.restore();
    x.strokeStyle = 'rgba(60,46,20,.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(690, 900); x.lineTo(640, 980); x.lineTo(655, 1010); x.stroke(); return c; };
  NS.drawOldScreen = (st) => (x, w, h) => { x.fillStyle = '#080501'; x.fillRect(0, 0, w, h); let y = 62; st.lines.forEach((l, i) => { T(x, l, 34, y, `${i === st.lines.length - 1 ? 700 : 500} ${i === st.lines.length - 1 && st.big ? 46 : 25}px ${MONO}`, i === st.lines.length - 1 ? '#FFD98A' : A); y += i === st.lines.length - 2 && st.big ? 66 : 42; }); };

  /* 悬挂指示牌 */
  NS.drawSign = (title, no, dir) => { const c = document.createElement('canvas'); c.width = 768; c.height = 224; const x = c.getContext('2d'); x.fillStyle = '#0b0f08'; x.fillRect(0, 0, 768, 224); x.strokeStyle = '#46601c'; x.lineWidth = 5; x.strokeRect(12, 12, 744, 200); T(x, no, dir > 0 ? 44 : 600, 142, `700 84px ${MONO}`, '#8DB04E'); T(x, title, dir > 0 ? 250 : 44, 146, `900 100px ${SANS}`, '#DFF7B0'); return c; };
})();
