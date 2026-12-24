/* 铜版小像：每个图形是一组线段，后画的面会真正遮掉先画的线（消隐）。坐标：y 0..10 向上 */
(function () {
  function inside(p, x, y) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function cuts(p, x1, y1, x2, y2) { const t = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j], [bx, by] = p[i]; const d = (x2 - x1) * (by - ay) - (y2 - y1) * (bx - ax); if (Math.abs(d) < 1e-9) continue; const u = ((ax - x1) * (by - ay) - (ay - y1) * (bx - ax)) / d, v = ((ax - x1) * (y2 - y1) - (ay - y1) * (x2 - x1)) / d; if (u > 0 && u < 1 && v >= 0 && v <= 1) t.push(u); } return t.sort((a, b) => a - b); }
  class Pen {
    constructor() { this.s = []; this.f = []; }
    seg(x1, y1, x2, y2, w = 1, w2 = w, c = 0) { this.s.push([x1, y1, x2, y2, w, w2, c]); return this; }
    path(p, w = 1.3, closed = false, c = 0) { const n = p.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = p[i], b = p[(i + 1) % n]; this.seg(a[0], a[1], b[0], b[1], w, w, c); } return this; }
    knock(p) { const out = []; for (const s of this.s) { const [x1, y1, x2, y2, w, w2, c] = s; const t = [0, ...cuts(p, x1, y1, x2, y2), 1]; for (let i = 0; i < t.length - 1; i++) { const a = t[i], b = t[i + 1]; if (b - a < 1e-4) continue; const m = (a + b) / 2; if (inside(p, x1 + (x2 - x1) * m, y1 + (y2 - y1) * m)) continue; out.push([x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b, y1 + (y2 - y1) * b, w + (w2 - w) * a, w + (w2 - w) * b, c]); } } this.s = out; return this; }
    solid(p, w = 1.4, c = 0) { this.knock(p); this.f.push(p); return this.path(p, w, true, c); }
    hatch(p, ang = 45, gap = .22, w = .6, taper = 0) { const r = ang * Math.PI / 180, dx = Math.cos(r), dy = Math.sin(r), nx = -dy, ny = dx; let lo = 1e9, hi = -1e9; for (const q of p) { const d = q[0] * nx + q[1] * ny; lo = Math.min(lo, d); hi = Math.max(hi, d); } for (let d = lo + gap * .5; d < hi; d += gap) { const ox = nx * d, oy = ny * d, x1 = ox - dx * 40, y1 = oy - dy * 40, x2 = ox + dx * 40, y2 = oy + dy * 40; const t = cuts(p, x1, y1, x2, y2); for (let i = 0; i + 1 < t.length; i += 2) { const a = t[i], b = t[i + 1]; this.seg(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b, y1 + (y2 - y1) * b, w, taper ? w * .25 : w); } } return this; }
    node(x, y, r = .26) { const p = circ(x, y, r, 12); this.knock(p); this.f.push(p); this.path(p, 1.2, true); return this.seg(x - r * .35, y, x + r * .35, y, 2).seg(x, y - r * .35, x, y + r * .35, 2); }
  }
  const circ = (x, y, r, n = 40, a0 = 0, a1 = 360, ry = r) => { const o = [], full = a1 - a0 >= 360; for (let i = 0; i < n + (full ? 0 : 1); i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([x + Math.cos(a) * r, y + Math.sin(a) * ry]); } return o; };
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const xf = (p, x, y, rot = 0, s = 1) => { const c = Math.cos(rot) * s, n = Math.sin(rot) * s; return p.map(q => [x + q[0] * c - q[1] * n, y + q[0] * n + q[1] * c]); };
  const bez = (a, b, c, d, n = 20) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } return o; };
  const ground = (P, x0, x1) => { P.seg(x0, 0, x1, 0, 1.5, .4); for (let i = 0; i < 9; i++) { const x = x0 + .4 + (x1 - x0 - .6) * i / 9; P.seg(x, -.02, x - .5, -.5, .7, .2); } };

  function server(P, x, y, s, eyes) {
    const T = p => p.map(q => [x + q[0] * s, y + q[1] * s]);
    const side = T([[1.7, .3], [3.1, 1.3], [3.1, 8.3], [1.7, 7.3]]), top = T([[-2, 7.3], [1.7, 7.3], [3.1, 8.3], [-.6, 8.3]]), fr = T(rect(-2, .3, 3.7, 7));
    P.solid(side, 1.4).hatch(side, 72, .17 * s, .75); P.solid(top, 1.3).hatch(top, 0, .24 * s, .5); P.solid(fr, 1.7);
    for (let i = 0; i < 3; i++) { const b = T(rect(-1.7, 6 - i * .85, 3.1, .62)); P.path(b, 1, true); P.seg(x - 1.45 * s, y + (6.3 - i * .85) * s, x + .5 * s, y + (6.3 - i * .85) * s, .8); P.path(T(circ(1.05, 6.3 - i * .85, .11, 8)), 1.1, true); }
    for (let i = 0; i < 9; i++) P.seg(x - 1.6 * s, y + (.8 + i * .22) * s, x + 1.3 * s, y + (.8 + i * .22) * s, i % 2 ? .6 : 1);
    P.path(T(circ(.9, 3.45, .28, 14)), 1.3, true, 1).path(T(circ(.9, 3.45, .1, 8)), 2, true, 1); P.seg(x - 1.6 * s, y + 3.6 * s, x - .1 * s, y + 3.6 * s, 1).seg(x - 1.6 * s, y + 3.3 * s, x - .6 * s, y + 3.3 * s, .8);
  }
  const F = {
    e0(P) { ground(P, -4.6, 4.4); server(P, -.4, 0, 1, 1); P.path(bez([2.6, 1.6], [4.6, 1.8], [3.4, .2], [5, .15]), 1.2); P.node(-2.4, 7.3).node(2.7, 8.3).node(-2.4, .3).node(1.3, .3); },
    e1(P) {
      ground(P, -4.8, 4.8); P.solid([[-1.2, .3], [1.2, .3], [.7, 2.2], [-.7, 2.2]], 1.3).hatch([[0, .3], [1.2, .3], [.7, 2.2], [0, 2.2]], 60, .2, .6);
      P.solid(rect(-4.6, 2.1, 9.2, 5.8), 1.8).path(rect(-4.3, 2.4, 8.6, 5.2), .8, true);
      P.solid(rect(-3.9, 2.8, 3.1, 4.4), 1.1); P.seg(-3.6, 6.8, -1.7, 6.8, 1.8); for (let i = 0; i < 11; i++) P.seg(-3.6, 6.3 - i * .29, i % 4 == 3 ? -2 : -1.1, 6.3 - i * .29, .6);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const q = rect(-.2 + c * .68, 3 + r * .68, .6, .6); P.path(q, .6, true); if (c + r <= 5) P.hatch(q, 45, [.09, .13, .2, .13, .26, .16][(c * 3 + r * 5) % 6], .7); }
      for (let i = 1; i < 4; i++) P.path(circ(0, 8.1, i * .55, 16, 35, 145), 1.2); P.node(-4.6, 7.9).node(4.6, 7.9).node(-4.6, 2.1).node(4.6, 2.1).node(0, 8.2);
    },
    e2(P) {
      ground(P, -5, 5); const o = circ(0, 6.6, 3.1, 50, 50, 310), inn = circ(1.35, 6.6, 2.45, 40, 285, 75).slice(); const m = o.concat(circ(1.55, 6.6, 2.42, 34, 260, 100).map(q => q));
      P.solid(m, 1.6); P.hatch(m, 0, .2, .7);
      for (const [x, y, r] of [[2.2, 8.4, .35], [3.3, 6.4, .25], [1.6, 6.2, .2], [2.6, 4.9, .3]]) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, l = k % 2 ? r * .55 : r; P.seg(x - Math.cos(a) * l, y - Math.sin(a) * l, x + Math.cos(a) * l, y + Math.sin(a) * l, 1); }
      for (let i = -1; i < 2; i++) { const x = i * 3; P.solid([[x - 1.2, .4], [x + 1.2, .4], [x + 1, 2], [x - 1, 2]], 1.3); P.path([[x - .8, .65], [x + .8, .65], [x + .7, 1.75], [x - .7, 1.75], [x - .8, .65]], .7); P.hatch([[x - .8, .65], [x + .8, .65], [x + .7, 1.75], [x - .7, 1.75]], 45, .18, .55); P.solid([[x - 1.2, .4], [x + 1.2, .4], [x + 1.45, .05], [x - 1.45, .05]], 1.3); }
      P.node(-3.1, 6.6).node(1.2, 9.3).node(1.2, 3.9);
    },
    e3(P) {
      ground(P, -4, 4); P.solid(rect(-2, .1, 4, 1.3), 1.6).hatch(rect(.4, .1, 1.6, 1.3), 60, .17, .7); P.solid(rect(-1.4, 1.4, 2.8, .5), 1.3);
      P.solid([[-.5, 1.9], [.5, 1.9], [.35, 3.6], [-.35, 3.6]], 1.2).hatch([[0, 1.9], [.5, 1.9], [.35, 3.6], [0, 3.6]], 80, .12, .7);
      for (const s of [-1, 1]) { P.path(bez([s * 2, 7.6], [s * 4.4, 8.2], [s * 3.6, 5], [s * 1.3, 4.7]), 1.7).path(bez([s * 2.1, 7.1], [s * 3.6, 7.4], [s * 3, 5.4], [s * 1.5, 5.2]), 1); }
      const L = bez([-2.4, 8.2], [-2.2, 5.6], [-1.6, 4.2], [0, 3.6]), cup = L.concat(L.slice(0, -1).reverse().map(q => [-q[0], q[1]])); P.solid(cup, 1.7);
      const R = L.map(q => [-q[0], q[1]]), sh = R.concat([[.5, 4.2], [.9, 6], [1.1, 8.2]]); P.hatch(sh, 82, .16, .75);
      const rim = circ(0, 8.2, 2.4, 40, 0, 360, .45); P.solid(rim, 1.4).hatch(rim, 0, .13, .6);
      P.path(xf([[0, .9], [.25, .3], [.9, .3], [.38, -.1], [.58, -.75], [0, -.35], [-.58, -.75], [-.38, -.1], [-.9, .3], [-.25, .3]], -.35, 6.2), 1.3, true, 1); P.node(-2.4, 8.2).node(2.4, 8.2).node(-2, .1).node(2, .1);
    },
    e4(P) {
      ground(P, -5.2, 5.2); P.solid(rect(-4.4, .1, 8.8, 5.9), 1.7); const roof = [[-5.2, 5.8], [5.2, 5.8], [0, 9.6]]; P.solid(roof, 1.8); P.hatch(roof, 0, .27, .7); P.hatch([[0, 5.8], [5.2, 5.8], [0, 9.6]], 90, .27, .6);
      P.solid(circ(0, 7.3, .75, 24), 1.4); for (let i = 0; i < 6; i++) P.path(xf(bez([0, 0], [.2, .3], [.5, .3], [.6, .1], 6), 0, 7.3, i * Math.PI / 3), .9);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const x = -4 + c * 2.05, y = .6 + r * 2.7, b = rect(x, y, 1.85, 2.3); P.solid(b, 1.3); P.path(circ(x + .92, y + 1.35, .7, 22), 1.1, true).path(circ(x + .92, y + 1.35, .18, 8), 1.2, true); for (let k = 0; k < 7; k++) P.path(xf(bez([.18, 0], [.35, .2], [.5, .2], [.68, .05], 4), x + .92, y + 1.35, k * .898), .7); P.hatch(rect(x + .12, y + .1, 1.6, .38), 90, .16, .8); }
      P.node(0, 9.6).node(-5.2, 5.8).node(5.2, 5.8).node(-4.4, .1).node(4.4, .1);
    },
    e5(P) {
      ground(P, -4, 4); P.solid([[-2.4, .1], [2.4, .1], [1.2, 2], [-1.2, 2]], 1.4).hatch([[.2, .1], [2.4, .1], [1.2, 2], [.2, 2]], 60, .18, .7);
      P.solid(rect(-.45, 8.4, .9, 1), 1.4).hatch(rect(-.45, 8.4, .9, 1), 90, .15, .8); P.solid(circ(0, 5.1, 3.6, 60), 1.8).path(circ(0, 5.1, 3.25, 60), .8, true).path(circ(0, 5.1, 2.75, 60), .7, true);
      for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, m = i % 4 == 0; P.seg(Math.cos(a) * 3.25, 5.1 + Math.sin(a) * 3.25, Math.cos(a) * (m ? 2.75 : 3), 5.1 + Math.sin(a) * (m ? 2.75 : 3), m ? 1.8 : .8); }
      P.hatch(circ(0, 5.1, 2.7, 40, 0, 90).concat([[0, 5.1]]), 45, .17, .65); P.seg(0, 5.1, 0, 7.6, 2.6, 1.4, 1).seg(0, 5.1, 1.75, 5.1, 3, 2, 1); P.node(0, 5.1, .22).node(-3.6, 5.1).node(3.6, 5.1).node(0, 9.4);
    },
    e6(P) {
      ground(P, -5.4, 5.4); const man = (x, y, s, h) => { P.solid([[x - 1.15 * s, y], [x + 1.15 * s, y], [x + 1.05 * s, y + 1.1 * s], [x + .4 * s, y + 1.65 * s], [x - .4 * s, y + 1.65 * s], [x - 1.05 * s, y + 1.1 * s]], 1.3); P.hatch([[x + .1, y], [x + 1.15 * s, y], [x + 1.05 * s, y + 1.1 * s], [x + .4 * s, y + 1.65 * s], [x + .1, y + 1.65 * s]], h, .17, .65); P.solid(circ(x, y + 2.15 * s, .62 * s, 20), 1.3); P.hatch(circ(x, y + 2.15 * s, .62 * s, 12, -80, 80), h, .16, .55); };
      for (let i = 0; i < 3; i++) man(-2.4 + i * 2.4, 6, 1, 70); for (let i = 0; i < 4; i++) man(-3.6 + i * 2.4, 3.6, 1.1, 60); for (let i = 0; i < 5; i++) man(-4.6 + i * 2.3, .1, 1.35, 65); P.node(-2.4, 9.4, .2).node(0, 9.4, .2).node(2.4, 9.4, .2);
    },
    e7(P) {
      ground(P, -4.4, 4.4); P.solid(rect(-3.6, .1, 7.2, 1.7), 1.7).hatch(rect(-3.6, .1, 7.2, 1.7), 0, .22, .6).hatch(rect(1.2, .1, 2.4, 1.7), 90, .22, .6); P.solid(rect(-1.4, .5, 2.8, .8), 1);
      P.path([[-3.1, 1.8], [-3.1, 6.4]].concat(circ(0, 6.4, 3.1, 40, 180, 0, 3.1)).concat([[3.1, 1.8]]), 1.6); server(P, -.25, 1.8, .66); P.path([[-2.85, 2], [-2.85, 6.4]].concat(circ(0, 6.4, 2.85, 20, 180, 120)), .7);
      for (let i = 0; i < 6; i++) P.seg(1.9 + i * .16, 7.9 - i * .28, 2.6 + i * .04, 7.2 - i * .3 - .6, .7, .3); P.solid(circ(0, 9.75, .3, 14), 1.2); P.node(-3.1, 1.8).node(3.1, 1.8).node(-3.1, 6.4).node(3.1, 6.4);
    },
    p0(P) {
      ground(P, -5.4, 5.2); const link = (a, b, r1, r2) => { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), d = an * 180 / Math.PI; const p = circ(a[0], a[1], r1, 14, d + 90, d + 270).concat(circ(b[0], b[1], r2, 14, d - 90, d + 90)); P.solid(p, 1.6); const n = [Math.sin(an), -Math.cos(an)]; P.hatch([[a[0] + n[0] * r1 * .1, a[1] + n[1] * r1 * .1], [b[0] + n[0] * r2 * .1, b[1] + n[1] * r2 * .1], [b[0] + n[0] * r2, b[1] + n[1] * r2], [a[0] + n[0] * r1, a[1] + n[1] * r1]], d + 90, .16, .75); };
      P.solid(rect(-4.4, .1, 4.4, .8), 1.6).hatch(rect(-4.4, .1, 4.4, .8), 90, .18, .6); P.solid([[-3.7, .9], [-.7, .9], [-1.2, 2.4], [-3.2, 2.4]], 1.5).hatch([[-2, .9], [-.7, .9], [-1.2, 2.4], [-2, 2.4]], 75, .16, .8);
      const A = [-2.2, 2.7], B = [-3, 6.8], C = [.7, 8.4], D = [3.1, 6.6]; link(A, B, .85, .62); link(B, C, .66, .5); link(C, D, .5, .36);
      for (const [q, r] of [[A, .85], [B, .72], [C, .55], [D, .42]]) { P.solid(circ(q[0], q[1], r, 26), 1.5).path(circ(q[0], q[1], r * .62, 20), .9, true); P.node(q[0], q[1], r * .3); }
      const g = [3.1, 6.1]; P.solid(rect(2.6, 5.5, 1, .75), 1.3); P.path([[2.7, 5.5], [2.1, 4.8], [2.4, 3.9], [2.75, 3.9]], 1.7).path([[3.5, 5.5], [4.1, 4.8], [3.8, 3.9], [3.45, 3.9]], 1.7);
      // 伸向它的另一只手
      const palm = [[4.9, 0.2], [4.6, 1.6], [4.1, 2.2], [4.0, 3.4], [3.7, 3.5], [3.5, 2.6], [3.4, 3.8], [3.05, 3.85], [2.95, 2.7], [2.7, 3.6], [2.35, 3.5], [2.45, 2.4], [2.05, 2.9], [1.75, 2.65], [2.3, 1.4], [2.7, .7], [2.7, .2]]; P.solid(palm, 1.5).hatch([[4.9, .2], [4.6, 1.6], [4.1, 2.2], [3.6, 2], [3.7, .2]], 70, .16, .65);
      P.path(bez([-3.9, 1.3], [-5.4, 3], [-4.8, 6], [-3.6, 7]), 1); P.path(circ(3.1, 3.8, 2.1, 20, 200, 250), .8).path(circ(3.1, 3.8, 2.1, 20, -60, 10), .8);
    },
    p1(P) {
      ground(P, -5, 5); const b = bez([-3.6, 3], [-5.8, 3], [-5.6, 9.4], [-3.2, 9.4], 16).concat(bez([3.2, 9.4], [5.6, 9.4], [5.8, 3], [3.6, 3], 16)).concat([[-.4, 3], [-2.6, 1.1], [-2.1, 3]]); P.solid(b, 1.9);
      const xs = [-3.7, -2.3, -.9, .5, 1.9, 3.3], ws = [1.1, 1.1, 1.1, 1.1, 1.1, 1.1]; xs.forEach((x, i) => { const r = rect(x - .15, 4, 1.05, 1.05); P.solid(r, 1.4, i == 5 ? 1 : 0); if (i < 5) P.hatch(r, 45, [.12, .3, .16, .24, .14][i], .75); else P.hatch(r, 45, .13, 1); });
      const cx = i => xs[i] + .37; for (const [a, c, w] of [[0, 5, 1], [2, 5, 2.2], [4, 5, 1.7], [1, 2, .9], [0, 3, 1], [3, 5, .8], [1, 4, .8]]) { const x1 = cx(a), x2 = cx(c), h = (x2 - x1) * .72; P.path(bez([x1, 5.1], [x1, 5.1 + h], [x2, 5.1 + h], [x2, 5.1], 24), w, false, c == 5 && a == 2 ? 1 : 0); }
      const bk = [[-4.6, .3], [0, 1], [4.6, .3], [4.6, 1.5], [0, 2.2], [-4.6, 1.5]]; P.hatch([[4.9, 4], [5.2, 5], [5.1, 7], [4.6, 8.4], [4.4, 8.6], [4.6, 7], [4.6, 5]], 70, .13, .7);
      P.path([[0, .2], [4, .5], [4.4, 1.3], [.3, 1]], 0); P.solid([[-.6, .15], [4.6, .15], [4.6, .75], [-.6, .75]], 1.4).solid([[0, .75], [4.2, .75], [4.2, 1.35], [0, 1.35]], 1.3).solid([[.5, 1.35], [4.7, 1.35], [4.7, 1.9], [.5, 1.9]], 1.3); P.hatch(rect(3.6, .15, 1, .6), 0, .1, .7).hatch(rect(.1, .8, .5, .5), 90, .1, .8).hatch(rect(3.9, 1.4, .75, .45), 0, .1, .7);
      P.node(-3.4, 9.4).node(3.4, 9.4).node(-5.1, 6.2).node(5.1, 6.2).node(-2.6, 1.1);
    },
    p2(P) {
      ground(P, -5, 5); const ox = 2.3, oy = 1.9, f = rect(-4.2, .6, 6.2, 6.4), bk = f.map(q => [q[0] + ox, q[1] + oy]);
      P.f.push([f[0], f[1], bk[1], bk[2], bk[3], f[3]]); P.path(bk, .8, true); P.seg(f[0][0], f[0][1], bk[0][0], bk[0][1], .8);
      const lay = [3, 5, 6, 5, 2].map((n, l) => Array.from({ length: n }, (_, i) => [-3.4 + l * 1.75, 4.6 + (i - (n - 1) / 2) * 1.12 + (l * .12)]));
      for (let l = 0; l < 4; l++) lay[l].forEach((a, i) => lay[l + 1].forEach((b, j) => { const h = (i * 7 + j * 13 + l * 5) % 11; if (h > 7) return; P.seg(a[0], a[1], b[0], b[1], h == 1 || h == 4 ? 1.8 : .5, h == 1 || h == 4 ? 1.8 : .5, h == 1 ? 1 : 0); }));
      lay.forEach((c, l) => c.forEach((q, i) => { const r = .3, p = circ(q[0], q[1], r, 16); P.solid(p, 1.2); const h = (i * 5 + l * 3) % 4; if (h < 3) P.hatch(p, 45, [.07, .13, .2][h], .9); }));
      P.path(f, 1.8, true); for (const i of [1, 2, 3]) P.seg(f[i][0], f[i][1], bk[i][0], bk[i][1], 1.6); P.path([bk[1], bk[2], bk[3]], 1.6);
      for (let i = 0; i < 5; i++) P.seg(-3.9 + i * .3, 6.7, -3.9, 6.3 - i * .34, .7); for (let i = 0; i < 12; i++) P.seg(2.15 + i * .17, .9 + i * .14, 2.15 + i * .17, 1.7 + i * .16, .7); for (const q of [f[0], f[1], f[2], f[3], bk[1], bk[2], bk[3]]) P.node(q[0], q[1], .24);
    },
    p3(P) {
      ground(P, -5.2, 5.2); const cape = [[-.7, 7.2], [-1.8, 5.6], [-4.6, 2.6], [-3.6, 2.6], [-3.4, 1.6], [-2.4, 2.1], [-1.7, 1.2], [-.6, 2.4], [1, 2.6], [.7, 7.2]]; P.solid(cape, 1.7).hatch(cape, 62, .19, .8);
      const leg = s => [[s * .12, 3.7], [s * 1, 3.7], [s * 1.35, .5], [s * 1.9, .15], [s * .55, .15], [s * .45, 1.4]]; for (const s of [-1, 1]) P.solid(leg(s), 1.5); P.hatch(leg(1), 80, .15, .65);
      const torso = [[-1.15, 3.6], [1.15, 3.6], [1.45, 7], [.5, 7.4], [-.5, 7.4], [-1.45, 7]]; P.solid(torso, 1.6).hatch([[.4, 3.6], [1.15, 3.6], [1.45, 7], [.6, 7.2]], 78, .14, .7); P.solid(rect(-1.15, 3.5, 2.3, .4), 1.2).hatch(rect(-1.15, 3.5, 2.3, .4), 90, .13, .8);
      P.path([[-.7, 6.6], [.7, 6.6], [.5, 5.4], [0, 4.9], [-.5, 5.4]], 1.3, true, 1); P.path([[-.3, 6.2], [.32, 6.2], [-.3, 5.6], [.32, 5.6]], 1.3, false, 1);
      P.solid([[-1.4, 6.9], [-1, 6.1], [-1.8, 5], [-1, 4.4], [-1.35, 4], [-2.5, 5]], 1.4); P.solid([[1.35, 6.9], [1.1, 6.1], [2.6, 6.9], [2.7, 8.5], [3.2, 8.5], [3.2, 6.6]], 1.4);
      P.solid(circ(0, 8.4, .98, 30), 1.6); const mask = [[-.96, 8.65], [.96, 8.65], [.93, 8.1], [.3, 8.05], [0, 8.25], [-.3, 8.05], [-.93, 8.1]]; P.solid(mask, 1.2).hatch(mask, 0, .08, 1.1); for (const s of [-1, 1]) P.solid(circ(s * .42, 8.38, .16, 10, 0, 360, .11), 1);
      P.solid(rect(2.05, 8.5, 2.7, 1.4), 1.6); for (let i = 0; i < 4; i++) { P.path(rect(2.25 + i * .6, 8.75, .46, .9), 1, true); if (i < 3) P.hatch(rect(2.25 + i * .6, 8.75, .46, .9), 45, .11, .8); }
      for (let i = 0; i < 3; i++) { const x = 2.5 + i * 1.05; P.solid(rect(x, .15, .9, 1.5), 1.1).path(circ(x + .45, 1, .33, 14), .9, true); P.hatch(rect(x + .1, .22, .7, .3), 90, .12, .7); } P.node(0, 9.5, .24).node(-4.6, 2.6, .24).node(4.75, 9.9, .24).node(-1.4, 7).node(1.4, 7);
    },
    p4(P) {
      ground(P, -4.8, 4.8); P.path([[-3.4, .1], [-2.7, 1.8]], 1.6).path([[3.4, .1], [2.7, 1.8]], 1.6); P.solid(circ(0, 1.75, 3, 40, 0, 360, .3), 1.3);
      for (const [x, h] of [[-.7, 1], [0, 1.4], [.7, 1]]) P.path(bez([x - .3, .15], [x - .55, .15 + h * .5], [x, .15 + h * .6], [x + .1, .15 + h], 8).concat(bez([x + .1, .15 + h], [x + .45, .15 + h * .5], [x + .4, .15 + h * .3], [x + .3, .15], 8)), 1.3, false, 1);
      const fl = circ(0, 4.7, 3.05, 60, 107, 433).concat([[.9, 8.6], [-.9, 8.6]]); P.solid(fl, 1.9); P.solid(rect(-1.2, 8.55, 2.4, .45), 1.4).hatch(rect(-1.2, 8.55, 2.4, .45), 90, .15, .8);
      for (let c = 0; c < 5; c++) for (let r = 0; r < 5; r++) { const q = rect(-2 + c * .8, 2.8 + r * .72, .7, .62), h = (c * 3 + r * 7) % 5; if (r == 4) { P.path(q, .7, true).seg(q[0][0], q[0][1], q[2][0], q[2][1], .9).seg(q[1][0], q[1][1], q[3][0], q[3][1], .9); continue; } P.path(q, .9, true); if (h < 3) P.hatch(q, h == 1 ? -45 : 45, [.11, .16, .24][h], .8); }
      P.hatch(circ(0, 4.7, 2.95, 26, -62, 42).concat(circ(0, 4.7, 2.35, 26, 40, -60)), 60, .15, .75); P.path(circ(0, 4.7, 2.7, 16, 135, 195), 1);
      P.path(bez([.1, 9.1], [-1.2, 9.8], [1.4, 10], [.2, 10.8]), 1.2).path(bez([.7, 9.1], [.2, 9.8], [2.2, 10], [1.5, 10.6]), .8); P.node(-3.05, 4.7).node(3.05, 4.7).node(-1.2, 9).node(1.2, 9).node(-3.4, .1).node(3.4, .1);
    },
    p5(P) {
      ground(P, -5, 5); P.solid(rect(-4.4, .1, 5.2, 2.3), 1.7).path(rect(-4.1, .4, 4.6, 1.7), .8, true).hatch(rect(-.6, .4, 1.1, 1.7), 90, .15, .7); P.solid(circ(-1.8, 2.65, 2.2, 36, 0, 360, .35), 1.4); P.hatch(circ(-1.8, 2.65, 2.2, 36, 0, 360, .35), 0, .13, .6);
      P.path(bez([-3.2, 2.7], [-4.8, 4.6], [-3.6, 5.6], [-1.2, 5]), 2.6);
      const up = bez([-1.4, 5.2], [.4, 5.6], [1.2, 7.2], [1.3, 9.6], 18), lo = bez([5.2, 3.9], [3.2, 4.8], [.8, 4.9], [-1.4, 4.7], 18), rim = bez([1.3, 9.6], [2.9, 9.8], [5.9, 5.6], [5.2, 3.9], 18); P.solid(up.concat(rim.slice(1), lo.slice(1)), 1.8);
      for (let i = 1; i < 11; i++) { const t = i / 11, e = rim[Math.round(t * 18)]; P.path(bez([-1.35, 4.75 + .4 * (1 - t)], [.3 + t * .4, 5.5 - t * .5], [e[0] * .4 + .2, e[1] * .5 + 2.6 - t * .1], e, 12), i > 6 ? 1.5 : .8); }
      const inn = rim.concat(bez([5.2, 3.9], [4, 4.4], [1.1, 8], [1.3, 9.6], 18)); P.solid(inn, 1.6).hatch(inn, -35, .15, .85);
      for (let i = 0; i < 4; i++) P.path(circ(2.2, 6.2, 4 + i * .75, 26, 18 - i * 2, 62 + i * 3), 1.5 - i * .25, false, i == 1 ? 1 : 0); P.node(1.3, 9.6).node(5.2, 3.9).node(-4.4, .1).node(.8, .1).node(-3.2, 2.7);
    }
  };
  window.FIGURES = Object.fromEntries(Object.keys(F).map(k => { const P = new Pen(); F[k](P); return [k, { segs: P.s, fills: P.f }]; }));
  window.PENKIT = { circ, bez, rect };
})();
