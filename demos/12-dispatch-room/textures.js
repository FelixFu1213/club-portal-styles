/* 全部贴图由 Canvas 生成：混凝土、油漆、铸铁、斜纹、铭牌、红牌、打印纸 */
(() => {
const T = window.TEX = {};
const SANS = '"Noto Sans SC",sans-serif', NUM = '"Big Shoulders Display","Noto Sans SC",sans-serif';
let seed = 7;
const R = T.rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const cv = T.cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; };
const tex = T.tex = (c, srgb = true, rep) => {
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
};
/* 可无缝平铺的 fbm */
function field(n, oct, base) {
  const out = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const p = base << o, g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) g[i] = R();
    for (let y = 0; y < n; y++) {
      const fy = y / n * p, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = (y0 % p) * p, b = ((y0 + 1) % p) * p;
      for (let x = 0; x < n; x++) {
        const fx = x / n * p, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % p;
        const u = g[a + x0] + (g[a + x1] - g[a + x0]) * sx, v = g[b + x0] + (g[b + x1] - g[b + x0]) * sx;
        out[y * n + x] += (u + (v - u) * sy) * amp;
      }
    }
    sum += amp; amp *= .55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
function fill(n, fn) {
  const [c, x] = cv(n, n), im = x.createImageData(n, n), d = im.data;
  for (let i = 0; i < n * n; i++) { const q = fn(i, i % n, (i / n) | 0); d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return [c, x];
}
const step = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

T.init = (small) => {
  const n = small ? 256 : 512;
  const A = field(n, 5, 4), B = field(n, 4, 16), C = field(n, 3, 3);
  // 混凝土
  let [c, x] = fill(n, i => {
    let v = 196 + (A[i] - .5) * 30 + (B[i] - .5) * 24 + (R() - .5) * 15 - step(.62, .7, C[i]) * 5;
    if (R() < .0022) v -= 46;
    return [v, v * .992, v * .972];
  });
  T.concrete = tex(c, true, true);
  T.concreteB = tex(fill(n, i => { let v = 128 + (B[i] - .5) * 90 + (R() - .5) * 50; if (R() < .002) v -= 90; return [v, v, v]; })[0], false, true);
  // 油漆（带磕碰与流挂）
  const paint = (r, g, b, chip, cr, cg, cb) => tex(fill(n, (i) => {
    const m = 1 + (A[i] - .5) * .2 + (R() - .5) * .025;
    const k = step(chip, chip + .012, B[i] * .72 + C[i] * .28);
    const dirt = 1 - step(.52, .8, A[i]) * .16;
    const q = [r * m * dirt, g * m * dirt, b * m * dirt];
    return [q[0] + (cr - q[0]) * k, q[1] + (cg - q[1]) * k, q[2] + (cb - q[2]) * k];
  })[0], true, true);
  T.yellow = paint(238, 168, 0, .7, 78, 70, 58);
  T.white = paint(236, 231, 219, .715, 92, 88, 82);
  T.iron = tex(fill(n, i => { const v = 70 + (A[i] - .5) * 20 + (B[i] - .5) * 16 + (R() - .5) * 13; return [v * .97, v * 1.0, v * 1.04]; })[0], true, true);
  T.ironB = tex(fill(n, i => { const v = 128 + (B[i] - .5) * 130 + (R() - .5) * 95; return [v, v, v]; })[0], false, true);
  T.paintB = tex(fill(n, i => { const k = step(.7, .712, B[i] * .72 + C[i] * .28); const v = 170 + (B[i] - .5) * 24 + (R() - .5) * 10 - k * 90; return [v, v, v]; })[0], false, true);
  T.black = paint(38, 40, 43, .69, 112, 110, 106);
  // 拉丝钢
  { const [c, x] = cv(256, 256); x.fillStyle = '#b9bcbe'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1500; i++) { const v = 130 + R() * 120 | 0; x.fillStyle = `rgba(${v},${v},${v + 3},.22)`; x.fillRect(R() * 256 - 60, R() * 256, 40 + R() * 200, .6 + R()); }
    T.steel = tex(c, true, true); }
  // 危险斜纹
  { const [c, x] = cv(256, 256); x.fillStyle = '#f6bd00'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1c1e20';
    for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 128, 256); x.lineTo(i * 128 + 64, 256); x.lineTo(i * 128 + 320, 0); x.lineTo(i * 128 + 256, 0); x.fill(); }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${R() < .5 ? '90,84,74' : '190,180,160'},${R() * .3})`; const s = R() * 5; x.fillRect(R() * 256, R() * 256, s * (1 + R() * 3), s); }
    T.hazard = tex(c, true, true); }
};

const wear = (x, w, h, n, col, max) => { x.save(); x.fillStyle = col; for (let i = 0; i < n; i++) { const e = R(); let px = R() * w, py = R() * h; if (e < .7) { if (R() < .5) px = R() < .5 ? R() * 16 : w - R() * 16; else py = R() < .5 ? R() * 16 : h - R() * 16; } x.globalAlpha = .2 + R() * .6; x.beginPath(); const s = R() * max; x.ellipse(px, py, s * (1 + R() * 2), s, R() * 3, 0, 7); x.fill(); } x.restore(); };
const wrap = T.wrap = (x, s, w) => { const out = []; let l = ''; for (const ch of (s.match(/[0-9A-Za-z.:]+|\s|[^\s]/g) || [])) { if (x.measureText(l + ch).width > w && !'，。、；：》”日月'.includes(ch)) { out.push(l); l = ch.trim(); } else l += ch; } if (l) out.push(l); return out; };

/* 砸下来的通知牌 */
T.plate = (n) => {
  const W = 2048, H = 1140, [c, x] = cv(W, H);
  const S = { urgent: ['#cf1f18', '#fffaf0', '#cf1f18', '紧急中断'], important: ['#f4bb00', '#17191b', '#f4bb00', '重要中断'], normal: ['#ece7da', '#17191b', '#ece7da', '普通中断'] }[n.level];
  x.fillStyle = S[0]; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(0,0,0,${R() * .035})`; x.fillRect(R() * W, 0, 4 + R() * 60, H); }
  x.strokeStyle = S[1]; x.lineWidth = 12; x.strokeRect(44, 44, W - 88, H - 88);
  // 抬头
  x.fillStyle = S[1]; x.fillRect(44, 44, W - 88, 150);
  x.fillStyle = S[2]; x.textBaseline = 'middle'; x.font = `900 104px ${SANS}`; x.fillText(S[3], 100, 124);
  x.font = `900 112px ${NUM}`; x.textAlign = 'right'; x.fillText(n.date, W - 100, 126); x.textAlign = 'left';
  x.fillStyle = S[1];
  let fs = 230; x.font = `900 ${fs}px ${SANS}`; while (x.measureText(n.title).width > W - 220 && fs > 168) { fs -= 4; x.font = `900 ${fs}px ${SANS}`; }
  const tl = wrap(x, n.title, W - 200); let y = 210 + fs * .72;
  tl.forEach(l => { x.fillText(l, 100, y); y += fs * 1.12; });
  x.font = `700 102px ${SANS}`; const bl = wrap(x, n.text, W - 210); y = tl.length > 1 ? y + 10 : bl.length > 2 ? 612 : 660;
  bl.forEach(l => { x.fillText(l, 104, y); y += bl.length > 2 ? 132 : 146; });
  // 底部斜纹
  x.save(); x.beginPath(); x.rect(50, H - 142, W - 100, 92); x.clip(); x.fillStyle = S[1]; for (let i = -1; i < 30; i++) { x.beginPath(); x.moveTo(i * 92, H - 50); x.lineTo(i * 92 + 46, H - 50); x.lineTo(i * 92 + 138, H - 142); x.lineTo(i * 92 + 92, H - 142); x.fill(); } x.restore();
  wear(x, W, H, 210, '#5a3a32', 7); wear(x, W, H, 60, '#cfc8ba', 5);
  return tex(c);
};
/* 年份车厢铭牌 */
T.car = (ev, done) => {
  const [c, x] = cv(512, 400); x.fillStyle = done ? '#2b2f33' : '#4a5056'; x.fillRect(0, 0, 512, 400);
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '255,255,255'},${R() * .08})`; x.fillRect(R() * 512, R() * 400, 2, 2); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 262px ${NUM}`;
  if (done) { x.fillStyle = '#f6bd00'; x.fillText(ev.year, 256, 172, 470); }
  else { x.fillStyle = 'rgba(255,255,255,.28)'; x.fillText(ev.year, 258, 175, 470); x.fillStyle = '#33383d'; x.fillText(ev.year, 256, 172, 470); }
  x.fillStyle = done ? '#f3eee2' : '#c3c6c6'; let fs = 46; x.font = `900 ${fs}px ${SANS}`; while (x.measureText(ev.title).width > 470) { fs -= 2; x.font = `900 ${fs}px ${SANS}`; }
  x.fillText(ev.title, 256, 342);
  wear(x, 512, 400, 60, '#8a8882', 4);
  return tex(c);
};
/* 项目方块正面 */
T.block = (p) => {
  const [c, x] = cv(640, 300); x.fillStyle = '#ece7da'; x.fillRect(0, 0, 640, 300);
  x.fillStyle = '#17191b'; x.fillRect(14, 14, 612, 272); x.fillStyle = '#ece7da'; x.textBaseline = 'middle'; x.textAlign = 'left';
  let fs = 150; x.font = `900 ${fs}px ${SANS}`; while (x.measureText(p.name).width > 566) { fs -= 4; x.font = `900 ${fs}px ${SANS}`; }
  x.fillText(p.name, 36, 112); x.fillStyle = '#f6bd00'; x.font = `700 54px ${SANS}`; x.fillText(p.type, 38, 236);
  x.textAlign = 'right'; x.font = `900 66px ${NUM}`; x.fillText(p.year, 604, 238);
  wear(x, 640, 300, 70, '#8b867a', 4); return tex(c);
};
/* 通用钢牌 */
T.sign = (txt, w, h, o = {}) => {
  const [c, x] = cv(w, h); x.fillStyle = o.bg || '#17191b'; x.fillRect(0, 0, w, h);
  if (o.border) { x.strokeStyle = o.fg; x.lineWidth = o.border; x.strokeRect(o.border * 1.4, o.border * 1.4, w - o.border * 2.8, h - o.border * 2.8); }
  x.fillStyle = o.fg || '#f6bd00'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = o.size || h * .62; const f = o.num ? NUM : SANS; x.font = `900 ${fs}px ${f}`; while (x.measureText(txt).width > w * .88) { fs -= 2; x.font = `900 ${fs}px ${f}`; }
  if (o.space) x.letterSpacing = o.space + 'px';
  x.fillText(txt, w / 2 + (o.space || 0) / 2, h / 2 + fs * .04);
  if (o.wear) wear(x, w, h, o.wear, o.wearC || '#77736a', 4);
  return tex(c);
};
/* 地面 / 墙面喷漆字，带磨损透明度 */
T.stencil = (txt, w, h, col, o = {}) => {
  const [c, x] = cv(w, h); x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = h * .84; const f = o.num ? NUM : SANS; x.font = `900 ${fs}px ${f}`; while (x.measureText(txt).width > w * .96) { fs -= 4; x.font = `900 ${fs}px ${f}`; }
  x.fillText(txt, w / 2, h / 2 + fs * .05);
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < w * h / 260; i++) { x.globalAlpha = R() * .55; const s = R() * R() * 7; x.fillRect(R() * w, R() * h, s * (1 + R() * 3), s); }
  return tex(c);
};
T.soft = () => { const [c, x] = cv(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.5, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); };
/* 连续打印纸 */
T.paper = (news) => {
  const W = 1024, H = 2048, [c, x] = cv(W, H); x.fillStyle = '#fbf8f0'; x.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 128) { x.fillStyle = '#e3ebdd'; x.fillRect(80, y, W - 160, 64); }
  x.strokeStyle = '#c9c4b4'; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(80, 0); x.lineTo(80, H); x.moveTo(W - 80, 0); x.lineTo(W - 80, H); x.stroke();
  x.fillStyle = '#4b4a45'; for (let y = 32; y < H; y += 64) { x.beginPath(); x.arc(40, y, 12, 0, 7); x.arc(W - 40, y, 12, 0, 7); x.fill(); }
  x.textBaseline = 'middle';
  news.forEach((n, i) => { const y = i * 512; x.setLineDash([16, 10]); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); x.fillStyle = '#1c1f22'; x.font = `900 60px ${NUM}`; x.fillText(n.date + '   ' , 120, y + 96); x.font = `900 52px ${SANS}`; x.fillText(n.tag, 390, y + 96); x.font = `900 58px ${SANS}`; wrap(x, n.title, 790).forEach((l, k) => x.fillText(l, 120, y + 190 + k * 76)); x.font = `500 42px ${SANS}`; wrap(x, n.text, 790).forEach((l, k) => x.fillText(l, 120, y + 356 + k * 60)); });
  return tex(c, true, true);
};

/* 字形 → 轮廓（marching squares）→ THREE.Shape[]，用来铸出真实立体的「开源社」 */
T.glyph = (ch, N = 220) => {
  const [c, x] = cv(N, N); x.fillStyle = '#000'; x.font = `900 ${N * .84}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, N / 2, N / 2 + N * .03);
  const d = x.getImageData(0, 0, N, N).data, v = (i, j) => (i < 0 || j < 0 || i >= N || j >= N) ? 0 : d[(j * N + i) * 4 + 3] / 255;
  const segs = new Map(), key = (p) => p[0].toFixed(3) + ',' + p[1].toFixed(3);
  const lerp = (a, b) => (.5 - a) / (b - a);
  for (let j = -1; j < N; j++) for (let i = -1; i < N; i++) {
    const a = v(i, j), b = v(i + 1, j), e = v(i + 1, j + 1), f = v(i, j + 1);
    const k = (a > .5) | (b > .5) << 1 | (e > .5) << 2 | (f > .5) << 3; if (!k || k === 15) continue;
    const t = () => [i + lerp(a, b), j], r = () => [i + 1, j + lerp(b, e)], bo = () => [i + lerp(f, e), j + 1], l = () => [i, j + lerp(a, f)];
    const L = { 1: [[l, t]], 2: [[t, r]], 3: [[l, r]], 4: [[r, bo]], 5: [[l, t], [r, bo]], 6: [[t, bo]], 7: [[l, bo]], 8: [[bo, l]], 9: [[bo, t]], 10: [[t, r], [bo, l]], 11: [[bo, r]], 12: [[r, l]], 13: [[r, t]], 14: [[t, l]] }[k];
    L.forEach(([p, q]) => { const P = p(), Q = q(); segs.set(key(P), [P, Q]); });
  }
  const loops = [];
  while (segs.size) { const [k0, s0] = segs.entries().next().value; segs.delete(k0); const loop = [s0[0]]; let q = s0[1]; for (;;) { const kk = key(q), s = segs.get(kk); if (!s) break; segs.delete(kk); loop.push(s[0]); q = s[1]; } if (loop.length > 12) loops.push(loop); }
  // RDP 简化（闭合：从最远两点切开）
  const rdp = (p, e) => { if (p.length < 3) return p; const [a, b] = [p[0], p[p.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6; let m = 0, mi = 0; for (let i = 1; i < p.length - 1; i++) { const q = Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / L; if (q > m) { m = q; mi = i; } } return m > e ? rdp(p.slice(0, mi + 1), e).slice(0, -1).concat(rdp(p.slice(mi), e)) : [a, b]; };
  const simp = loops.map(p => { let far = 0, fd = 0; p.forEach((q, i) => { const d = Math.hypot(q[0] - p[0][0], q[1] - p[0][1]); if (d > fd) { fd = d; far = i; } }); return rdp(p.slice(0, far + 1), .55).slice(0, -1).concat(rdp(p.slice(far).concat([p[0]]), .55).slice(0, -1)); });
  const V = simp.map(p => p.map(q => new THREE.Vector2(q[0] / N - .5, .5 - q[1] / N))).filter(p => p.length > 2);
  const info = V.map(p => ({ p, a: Math.abs(THREE.ShapeUtils.area(p)) })).sort((a, b) => b.a - a.a);
  const inside = (pt, poly) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i].y > pt.y) !== (poly[j].y > pt.y) && pt.x < (poly[j].x - poly[i].x) * (pt.y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) r = !r; return r; };
  const shapes = [];
  info.forEach(o => { const depth = info.filter(q => q !== o && q.a > o.a && inside(o.p[0], q.p)); if (depth.length % 2 === 0) { const s = new THREE.Shape(o.p); s.userData = o.p; shapes.push(s); } else { const par = shapes.filter(s => inside(o.p[0], s.userData)).pop(); par && par.holes.push(new THREE.Path(o.p)); } });
  return shapes;
};
})();
