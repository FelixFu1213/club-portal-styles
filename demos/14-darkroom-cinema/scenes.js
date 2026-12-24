/* 十九张底片：每个函数搭一间小布景，返回机位 / 布光 / 曝光。单位：米。 */
(function () {
  const T = window.THREE, D = window.DARK; if (!T || !D.kit) return;
  const { rng, V, M, BOX, cyl, sph, lathe, rbox, tube, between, merge, loft, sdfMesh, smin, cap, ell, person, crowd } = D.kit;
  const PI = Math.PI;
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const lum = (v) => `rgb(${v},${v},${v})`;
  const SERIF = '"Noto Serif SC",serif', SANS = '"Noto Sans SC",sans-serif';

  /* —— 旧服务器：全片的主角 —— */
  function server(s, m, o = {}) {
    const a = o.a ?? 0.5, add = (g, mat, x, y, z, rx, ry, rz, sx, sy, sz) => s.add(g, mat, m.clone().multiply(M(x, y, z, rx, ry, rz, sx, sy, sz)));
    const w = 0.24, h = 0.52, d = 0.5;
    add(rbox(w, h, 0.03, 0.012), { a, r: 0.6 }, 0, h / 2, d / 2); add(BOX, { a: a * 0.9, r: 0.7 }, 0, h - 0.008, 0, 0, 0, 0, w, 0.016, d); add(BOX, { a: a * 0.9, r: 0.7 }, 0, 0.008, 0, 0, 0, 0, w, 0.016, d); add(BOX, { a: a * 0.9, r: 0.7 }, 0, h / 2, -d / 2, 0, 0, 0, w, h, 0.012);
    add(BOX, { a: a * 0.9, r: 0.7 }, -w / 2, h / 2, 0, 0, 0, 0, 0.012, h, d); if (o.closed) add(BOX, { a: a * 0.95, r: 0.7 }, w / 2, h / 2, 0, 0, 0, 0, 0.012, h, d);
    else { add(BOX, { a: 0.09, r: 0.5 }, -w / 2 + 0.02, h / 2, -0.02, 0, 0, 0, 0.01, h * 0.86, d * 0.8); for (let i = 0; i < 4; i++) add(BOX, { a: 0.2, r: 0.4 }, 0.01, 0.1 + i * 0.055, -0.08, 0, 0, 0, w * 0.6, 0.008, d * 0.55); add(cyl(0.05, 0.05, 0.06, 20), { a: 0.6, r: 0.3, m: 0.6 }, -0.03, 0.38, -0.04, 0, 0, PI / 2); add(rbox(w * 0.8, 0.09, 0.16, 0.006), { a: 0.35, r: 0.4 }, 0, h - 0.07, -0.15); }
    for (let i = 0; i < 3; i++) { add(BOX, { a: a * 0.7, r: 0.6 }, 0, h - 0.055 - i * 0.052, d / 2 + 0.017, 0, 0, 0, w * 0.84, 0.042, 0.01); add(BOX, { a: 0.04, r: 0.6 }, 0, h - 0.055 - i * 0.052, d / 2 + 0.024, 0, 0, 0, w * 0.6, 0.005, 0.004); }
    for (let i = 0; i < 9; i++) add(BOX, { a: 0.02 }, 0, 0.05 + i * 0.022, d / 2 + 0.016, 0, 0, 0, w * 0.7, 0.008, 0.004);
    add(sph(0.011, 12, 8), { a: 1, e: 14 }, 0.075, 0.29, d / 2 + 0.02); add(sph(0.007, 12, 8), { a: 1, e: 5 }, 0.045, 0.29, d / 2 + 0.02);
    if (o.cables) for (let i = 0; i < 5; i++) add(tube([[0.02 + i * 0.03, 0.1 + i * 0.05, -0.1], [0.2 + i * 0.03, 0.12, 0.02 * i], [0.3 + i * 0.05, 0.015, 0.1 - i * 0.07], [0.62, 0.012, 0.18 - i * 0.12]], 0.006, 30, 5), 0.05 + i * 0.08, 0, 0, 0);
  }
  function chairDesk() {}
  function laptop(open = 1.9, scr = 3) { return [[rbox(0.34, 0.016, 0.24, 0.006), { a: 0.3, r: 0.4 }, M(0, 0.008, 0)], [BOX, { a: 0.05 }, M(0, 0.018, -0.02, 0, 0, 0, 0.29, 0.002, 0.11)], [rbox(0.34, 0.22, 0.01, 0.004), { a: 0.25, r: 0.4 }, M(0, 0.115, 0.155, open - PI / 2 - 0.05, 0, 0)], [BOX, { a: 1, e: scr }, M(0, 0.115, 0.148, open - PI / 2 - 0.05, 0, 0, 0.31, 0.19, 0.002)]]; }

  /* —— 六轴机械臂：肩→肘→腕→爪 —— */
  function arm(s, base, P1, P2, P3, tip, o = {}) {
    const k = o.k ?? 1, W = { a: o.a ?? 0.75, r: 0.32, m: 0.15, env: 0.5 }, Dk = { a: 0.05, r: 0.35, m: 0.4 }, Mt = { a: 0.6, r: 0.25, m: 1 };
    const b = V(...base), p1 = V(...P1), p2 = V(...P2), p3 = V(...P3), pt = V(...tip); const L = (g, mat, m) => s.add(g, mat, m);
    const side = V(0, 0, 1);
    L(cyl(0.13 * k, 0.16 * k, 0.09 * k, 40), W, M(b.x, b.y + 0.045 * k, b.z)); L(cyl(0.1 * k, 0.12 * k, (p1.y - b.y), 40), W, M(b.x, (b.y + p1.y) / 2, b.z)); L(cyl(0.125 * k, 0.125 * k, 0.02 * k, 40), Dk, M(b.x, b.y + 0.11 * k, b.z));
    const joint = (p, r, w) => { L(cyl(r, r, w, 36), W, M(p.x, p.y, p.z, PI / 2)); L(cyl(r * 0.72, r * 0.72, w * 1.12, 36), Dk, M(p.x, p.y, p.z, PI / 2)); L(cyl(r * 0.3, r * 0.3, w * 1.2, 20), Mt, M(p.x, p.y, p.z, PI / 2)); for (let i = 0; i < 6; i++) { const t = (i / 6) * PI * 2; L(cyl(r * 0.07, r * 0.07, w * 1.17, 8), Mt, M(p.x + Math.cos(t) * r * 0.52, p.y + Math.sin(t) * r * 0.52, p.z, PI / 2)); } };
    const link = (a, c, r1, r2, dz) => { const A = a.clone().add(side.clone().multiplyScalar(dz)), C = c.clone().add(side.clone().multiplyScalar(dz)); const m = between(A, C); L(lathe([[r1, -m.len / 2], [r1 * 1.02, -m.len * 0.3], [r2 * 0.92, m.len * 0.1], [r2, m.len / 2]], 32), W, m); L(cyl(r1 * 1.05, r1 * 1.05, 0.02 * k, 32, true), Dk, m.clone().multiply(M(0, -m.len * 0.18, 0))); };
    joint(p1, 0.115 * k, 0.24 * k); link(p1, p2, 0.09 * k, 0.07 * k, 0.05 * k); joint(p2, 0.09 * k, 0.2 * k); link(p2, p3, 0.068 * k, 0.05 * k, -0.02 * k); joint(p3, 0.062 * k, 0.14 * k);
    L(tube([p1.clone().add(V(0.02, 0.05, 0.16 * k)), p1.clone().lerp(p2, 0.5).add(V(-0.09 * k, 0.02, 0.18 * k)), p2.clone().add(V(-0.02, 0.09 * k, 0.13 * k)), p2.clone().lerp(p3, 0.5).add(V(0, 0.1 * k, 0.07 * k)), p3.clone().add(V(0, 0.06 * k, 0.06 * k))], 0.013 * k, 50, 8), Dk);
    grip(s, p3, pt, k * (o.gk ?? 1), o.open ?? 0.055);
  }
  function grip(s, from, to, k, open) {
    const m = between(from, to), len = m.len, W = { a: 0.75, r: 0.3, m: 0.15, env: 0.5 }, Dk = { a: 0.05, r: 0.3, m: 0.4 }, Mt = { a: 0.7, r: 0.22, m: 1 }; const at = (x, y, z, a = 0, b = 0, c = 0, ...q) => m.clone().multiply(M(x, y - len / 2, z, a, b, c, ...q));
    s.add(cyl(0.045 * k, 0.05 * k, len * 0.5, 32), W, at(0, len * 0.25, 0)); s.add(cyl(0.052 * k, 0.052 * k, 0.018 * k, 32), Dk, at(0, len * 0.5, 0)); s.add(rbox(0.15 * k, 0.045 * k, 0.07 * k, 0.01 * k, 3), W, at(0, len * 0.5 + 0.03 * k, 0));
    for (const q of [-1, 1]) {
      s.add(rbox(0.022 * k, 0.09 * k, 0.045 * k, 0.005 * k), Mt, at(q * (open + 0.022) * k, len * 0.5 + 0.09 * k, 0, 0, 0, q * -0.18)); s.add(rbox(0.018 * k, 0.085 * k, 0.04 * k, 0.005 * k), W, at(q * (open + 0.02) * k, len * 0.5 + 0.165 * k, 0, 0, 0, q * 0.16));
      s.add(rbox(0.012 * k, 0.06 * k, 0.036 * k, 0.004 * k), Dk, at(q * (open + 0.004) * k, len * 0.5 + 0.18 * k, 0, 0, 0, q * 0.16)); s.add(cyl(0.012 * k, 0.012 * k, 0.056 * k, 16), Mt, at(q * (open + 0.026) * k, len * 0.5 + 0.128 * k, 0, PI / 2));
      for (let i = 0; i < 5; i++) s.add(BOX, Dk, at(q * (open - 0.002) * k, len * 0.5 + (0.158 + i * 0.011) * k, 0, 0, 0, q * 0.16, 0.006 * k, 0.004 * k, 0.034 * k));
    }
  }
  /* 手：SDF 融合 */
  let handG;
  function hand() {
    if (handG) return handG;
    const F = [ /* 指根 → 三节，米制放大 10 倍 */
      { r: 0.1, p: [[-0.32, 0.86, 0.03], [-0.4, 1.32, 0.16], [-0.42, 1.58, 0.36], [-0.41, 1.7, 0.56]] },
      { r: 0.105, p: [[-0.1, 0.93, 0.05], [-0.13, 1.45, 0.14], [-0.14, 1.76, 0.32], [-0.14, 1.92, 0.52]] },
      { r: 0.1, p: [[0.12, 0.9, 0.04], [0.15, 1.44, 0.03], [0.16, 1.82, 0.08], [0.165, 2.12, 0.16]] },
      { r: 0.095, p: [[0.33, 0.82, 0.02], [0.44, 1.32, -0.03], [0.49, 1.7, -0.02], [0.51, 1.97, 0.03]] },
      { r: 0.12, p: [[0.36, 0.2, 0.1], [0.68, 0.58, 0.3], [0.8, 0.94, 0.42], [0.8, 1.2, 0.47]] }];
    const f = (x, y, z) => {
      let d = ell(x, y, z, [0.02, 0.5, 0], [0.43, 0.58, 0.19]); d = smin(d, cap(x, y, z, [0, -1.5, -0.12], [0, 0.05, -0.02], 0.3, 0.22), 0.25); d = smin(d, ell(x, y, z, [0.28, 0.32, 0.12], [0.2, 0.34, 0.17]), 0.15);
      for (const q of F) { let e = 9; for (let i = 0; i < 3; i++) { const a = q.r * (1.02 - i * 0.1), b = q.r * (0.95 - i * 0.1); e = smin(e, cap(x, y, z, q.p[i], q.p[i + 1], a, b), 0.035); e = smin(e, Math.hypot(x - q.p[i + 1][0], y - q.p[i + 1][1], z - q.p[i + 1][2] + 0.01) - b * (i < 2 ? 1.05 : 0.93), 0.05); } d = smin(d, e, 0.09); }
      return d;
    };
    return (handG = sdfMesh(f, [-0.8, -1.3, -0.6], [1.15, 2.4, 0.9], 0.042));
  }
  /* 头像：侧脸 +z */
  function headF(x, y, z) {
    let d = ell(x, y, z, [0, 0.2, -0.12], [0.62, 0.68, 0.8]); d = smin(d, ell(x, y, z, [0, -0.16, 0.2], [0.47, 0.6, 0.5]), 0.25); d = smin(d, ell(x, y, z, [0, -0.52, 0.36], [0.3, 0.24, 0.32]), 0.2);
    d = smin(d, cap(x, y, z, [0, 0.12, 0.66], [0, -0.18, 0.86], 0.055, 0.1), 0.12); d = smin(d, ell(x, y, z, [0, 0.2, 0.55], [0.42, 0.08, 0.13]), 0.14); d = smin(d, ell(x, y, z, [0, -0.36, 0.66], [0.17, 0.045, 0.09]), 0.05); d = smin(d, ell(x, y, z, [0, -0.45, 0.63], [0.15, 0.05, 0.09]), 0.05);
    d = Math.max(d, -(Math.hypot(Math.abs(x) - 0.22, (y - 0.06) * 1.2, z - 0.78) - 0.14)); d = smin(d, ell(x, y, z, [0.58 * Math.sign(x), -0.02, -0.08], [0.06, 0.19, 0.12]), 0.05);
    d = smin(d, cap(x, y, z, [0, -0.4, -0.18], [0, -1.35, -0.34], 0.34, 0.38), 0.22); return smin(d, ell(x, y, z, [0, -1.75, -0.32], [1.15, 0.42, 0.5]), 0.3);
  }
  function headRings(s, m, o = {}) { /* 等高线切片 + 体内激活点 */
    const R = rng(o.seed ?? 4), step = o.step ?? 0.055, seg = 110, pts = [], P = V(0, 0, 0), dots = [];
    for (let y = -1.72; y < 0.95; y += step) {
      let prev = null, first = null;
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * PI * 2, dx = Math.sin(a), dz = Math.cos(a); let lo = 0, hi = 1.5; const cz = y < -0.7 ? -0.3 : -0.05; if (headF(0, y, cz) > 0) { prev = null; continue; } for (let k = 0; k < 11; k++) { const t = (lo + hi) / 2; headF(dx * t, y, cz + dz * t) < 0 ? (lo = t) : (hi = t); } P.set(dx * lo, y, cz + dz * lo).applyMatrix4(m); const c = P.toArray(); if (prev) pts.push(...prev, ...c); prev = c; first = first || c; }
    }
    s.lines(pts, o.line ?? 0.4);
    while (dots.length < (o.n ?? 260)) { const x = (R() - 0.5) * 1.2, y = R() * 1.5 - 0.62, z = (R() - 0.5) * 1.7; if (headF(x, y, z) < -0.07) dots.push(V(x, y, z)); }
    const ln = []; const sc = o.dot ?? 0.016;
    dots.forEach((d, i) => { const hot = Math.exp(-d.distanceTo(V(0.1, 0.3, 0.12)) * 2.6); const w = d.clone().applyMatrix4(m), r = sc * (0.4 + R() * 0.6 + hot * 1.0); s.add(sph(1, 10, 8), { a: 1, e: hot > 0.42 ? 5 : hot > 0.2 ? 1.1 : 0.32 }, M(w.x, w.y, w.z, 0, 0, 0, r * (o.s ?? 1))); let near = dots.map((q, k) => [q.distanceTo(d), k]).sort((a, b) => a[0] - b[0]).slice(1, 4); near.forEach(([, k]) => { if (k > i) { const q = dots[k].clone().applyMatrix4(m); ln.push(w.x, w.y, w.z, q.x, q.y, q.z); } }); });
    s.lines(ln, (o.line ?? 0.4) * 0.8);
  }
  const floorTiles = (s, R, x0, x1, z0, z1, t, a, r = 0.45) => { for (let x = x0; x < x1; x += t) for (let z = z0; z < z1; z += t) s.box(t * 0.985, 0.04, t * 0.985, { a: a * (0.82 + R() * 0.3), r }, x + t / 2, -0.02, z + t / 2); s.box(x1 - x0, 0.02, z1 - z0, 0.02, (x0 + x1) / 2, -0.04, (z0 + z1) / 2); };
  function crumple(R, k = 0.35) { /* 纸团 */
    const g = new T.IcosahedronGeometry(1, 5), p = g.attributes.position; const pl = Array.from({ length: 26 }, () => [V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), 0.62 + R() * 0.3]); const v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let r = 1.1; for (const [n, d] of pl) { const c = v.dot(n); if (c > 0.05) r = Math.min(r, d / c); } const n2 = Math.abs(Math.sin(v.x * 7 + pl[0][1] * 20) * Math.sin(v.y * 8 + v.z * 5)); r *= 1 - n2 * k * 0.4; p.setXYZ(i, v.x * r, v.y * r, v.z * r); }
    g.computeVertexNormals(); return g;
  }

  const S = [];
  /* 0 —— 门槛：片头 */
  S[0] = (s, R) => {
    floorTiles(s, R, -4.5, 4.5, -1.2, 8, 0.6, 0.3, 0.32); const wx = 1.42, dw = 0.62, dh = 2.45, W = { a: 0.24, r: 0.9 };
    s.box(6, 3.6, 0.22, W, wx - dw - 3, 1.8, 0); s.box(6, 3.6, 0.22, W, wx + dw + 3, 1.8, 0); s.box(dw * 2, 1.2, 0.22, W, wx, dh + 0.6, 0);
    s.box(6, 1.05, 0.03, { a: 0.1, r: 0.45 }, wx - dw - 3.09, 0.52, 0.12); s.box(6, 0.05, 0.05, 0.3, wx - dw - 3.09, 1.07, 0.13); s.box(6, 1.05, 0.03, { a: 0.1, r: 0.45 }, wx + dw + 3.09, 0.52, 0.12);
    s.box(0.09, dh + 0.09, 0.32, 0.42, wx - dw - 0.045, dh / 2, 0.02); s.box(0.09, dh + 0.09, 0.32, 0.42, wx + dw + 0.045, dh / 2, 0.02); s.box(dw * 2 + 0.18, 0.09, 0.32, 0.42, wx, dh + 0.045, 0.02);
    s.box(dw * 2, 0.05, 0.3, { a: 0.5, r: 0.3 }, wx, 0.02, 0.02); s.add(new T.PlaneGeometry(8, 8), { a: 1, e: 5 }, M(wx, 1.5, -2.6));
    const dr = M(wx + dw, 0, 0.16, 0, -1.15, 0); const leaf = (x, y, w, h, d, a, r = 0.5) => s.add(BOX, { a, r }, dr.clone().multiply(M(-x, y, 0, 0, 0, 0, w, h, d))); /* 门扇向内开 */
    const dr2 = M(wx + dw + 0.02, 0, 0.16, 0, 1.12, 0); const lf = (x, y, w, h, d, a, r = 0.5) => s.add(BOX, { a, r }, dr2.clone().multiply(M(-x, y, 0, 0, 0, 0, w, h, d))); lf(0.61, dh / 2, 1.2, dh - 0.04, 0.05, 0.36); lf(0.61, 1.7, 0.7, 0.9, 0.07, 0.16, 0.2); lf(0.61, 0.65, 0.7, 0.6, 0.065, 0.24);
    s.add(sph(0.035, 16, 12), { a: 0.8, r: 0.2, m: 1 }, dr2.clone().multiply(M(-1.12, 1.05, 0.07)));
    s.tex(cv(256, 128, (c) => { c.fillStyle = '#ddd'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#111'; c.font = '96px Anton'; c.textAlign = 'center'; c.fillText('304', 128, 104); }), 0.34, 0.17, M(wx - dw - 0.42, 1.78, 0.115), { lit: 1 });
    s.add(person({ hi: 1, pose: 'walk', coat: 1, cloth: 0.05, skin: 0.3, seed: 5, w: 1.08 }), 1, M(wx - 0.08, 0.02, 0.42, 0, PI, 0, 1.08));
    for (let i = 0; i < 3; i++) s.add(cyl(0.05 - i * 0.012, 0.05 - i * 0.012, 9, 16), { a: 0.2, r: 0.4 }, M(0, 3.05 + i * 0.13, 0.22 + i * 0.1, 0, 0, PI / 2));
    s.box(0.5, 1.9, 0.5, { a: 0.14, r: 0.5 }, -2.9, 0.95, 0.4); s.box(1.5, 0.05, 0.36, 0.25, -1.4, 0.46, 0.42); for (const x of [-2, -0.8]) s.box(0.05, 0.46, 0.3, 0.1, x, 0.23, 0.42); server(s, M(-1.15, 0.485, 0.42, 0, 0.35, 0, 0.85), { closed: 1, a: 0.35 });
    s.glass(new T.PlaneGeometry(1.1, 5.6), M(wx - 0.05, 1.02, 2.4, -PI / 2 + 0.22, 0, 0), { shaft: 1, k: 0.035, p: 1.2 });
    return { cam: [-0.05, 1.35, 7.1, 0.02, 1.36, 0, 33, 0.03, 6.8], lights: [{ p: [wx + 0.25, 3.0, -4.6], t: [wx - 0.35, 0, 2.2], ang: 0.55, i: 2.6, size: 0.1 }, { p: [wx + 0.25, 3.0, -4.6], t: [wx - 0.35, 0, 2.2], ang: 0.55, i: 2.6, size: 0.1 }], dome: { i: 0.022, z: 0.6, r: 7, c: [0, 1, 2] }, ex: 1.05, bloom: 0.2, halo: 0.05, vg: 0.5, ct: 0.85 };
  };
  /* 1 —— 七个人与一台旧服务器 */
  S[1] = (s, R) => {
    floorTiles(s, R, -5, 5, -4, 5, 0.6, 0.16); s.box(12, 4, 0.1, 0.2, 0, 2, -2.9); s.add(rbox(2.3, 0.05, 1.05, 0.015), { a: 0.42, r: 0.45 }, M(0, 0.78, 0)); for (const x of [-1, 1]) for (const z of [-0.42, 0.42]) s.box(0.06, 0.77, 0.06, 0.1, x, 0.385, z);
    server(s, M(0.02, 0.805, 0, 0, 0.5, 0, 1.12), { a: 0.62, cables: 1 });
    s.add(cyl(0.012, 0.012, 1.4, 6), 0.02, M(0, 2.95, 0)); s.add(lathe([[0.03, 0.2], [0.06, 0.18], [0.24, 0.0], [0.25, -0.01]], 40), { a: 0.25, r: 0.4, d: 1 }, M(0, 2.12, 0)); s.add(sph(0.06, 16, 12), { a: 1, e: 30 }, M(0, 2.13, 0));
    const P = [[-1.25, -0.35, 1.15, { arms: { r: [0.25, 0.87, 0.4] }, lean: 0.2, cloth: 0.45 }], [-0.62, -0.95, 0.5, { lean: 0.24, nod: 0.08, arms: { l: [-0.2, 0.9, 0.42], r: [0.2, 0.9, 0.42] }, cloth: 0.12 }], [0.12, -1.12, -0.05, { lean: 0.12, cloth: 0.7 }], [0.8, -0.9, -0.6, { lean: 0.22, nod: 0.08, arms: { l: [-0.22, 0.9, 0.42], r: [0.2, 0.9, 0.42] }, cloth: 0.2 }], [1.4, -0.15, -1.35, { lean: 0.13, cloth: 0.35 }], [-0.98, 1.05, 2.55, { cloth: 0.05, lean: 0.15 }], [1.22, 1.1, -2.5, { cloth: 0.06, lean: 0.12, arms: { r: [0.12, 0.92, 0.42] } }]];
    P.forEach(([x, z, ry, o], i) => s.add(person({ hi: 1, seed: i + 20, skin: 0.5, ...o }), 1, M(x, 0, z, 0, ry, 0, 0.97 + (i % 3) * 0.03)));
    s.add(rbox(0.2, 0.03, 0.14, 0.004), 0.7, M(-0.6, 0.82, 0.2, 0, 0.4)); s.add(cyl(0.045, 0.04, 0.11, 20), 0.7, M(0.72, 0.86, 0.25)); s.add(cyl(0.012, 0.012, 0.2, 8), { a: 0.6, m: 1, r: 0.3 }, M(-0.42, 0.82, 0.32, PI / 2, 0.8));
    s.box(1.1, 0.8, 0.02, 0.45, -1.7, 1.75, -2.83); s.box(0.9, 1.9, 0.45, 0.1, 2.5, 0.95, -2.5);
    return { cam: [0.15, 1.52, 4.3, 0, 1.18, 0, 33, 0.045, 4.2], lights: [{ p: [0, 2.08, 0], t: [0, 0, 0.02], ang: 1.25, pen: 0.3, i: 0.62, size: 0.06, near: 0.08 }, { p: [0, 2.08, 0], t: [0, 0, 0.02], ang: 1.25, pen: 0.3, i: 0.62, size: 0.06, near: 0.08 }], dome: { i: 0.012, r: 5, c: [0, 1, 0] }, ex: 1.05, ct: 0.9, vg: 0.6, bloom: 0.22 };
  };
  /* 2 —— 线上读论文：四百扇小窗 */
  S[2] = (s, R) => {
    const nx = 25, ny = 16; const c = cv(2000, 1280, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, 2000, 1280);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const cx = i * 80, cy = j * 80, mid = i >= 9 && i < 16 && j >= 4 && j < 11; if (mid) continue; if (R() < 0.05) { g.fillStyle = lum(24); g.fillRect(cx + 3, cy + 3, 74, 74); continue; }
        const b = 60 + R() * 150, inv = R() < 0.4; g.save(); g.beginPath(); g.rect(cx + 3, cy + 3, 74, 74); g.clip(); const gr = g.createLinearGradient(cx, cy, cx + 80, cy + 80); gr.addColorStop(0, lum(inv ? b * 0.4 : b)); gr.addColorStop(1, lum(b * 0.5)); g.fillStyle = gr; g.fillRect(cx, cy, 80, 80);
        const f = inv ? b * 1.1 : b * 0.18, ox = cx + 40 + (R() - 0.5) * 12, oy = cy + 34 + (R() - 0.5) * 8, k = 0.85 + R() * 0.4; g.fillStyle = lum(f); g.beginPath(); g.ellipse(ox, oy + 46 * k, 30 * k, 26 * k, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(ox, oy, 12.5 * k, 16 * k, (R() - 0.5) * 0.3, 0, 7); g.fill(); g.fillStyle = lum(inv ? b * 0.3 : b * 0.05); g.beginPath(); g.ellipse(ox, oy - 6 * k, 13.5 * k, 12 * k, 0, PI, 0); g.fill(); g.restore();
      }
      const x0 = 9 * 80 + 4, y0 = 4 * 80 + 4, n = 14, q = 552 / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = i > j ? 0.05 : Math.exp(-(j - i) * 0.28) * 0.75 + (R() < 0.13 ? 0.6 * R() : 0) + (i === 0 ? 0.3 : 0); g.fillStyle = lum(Math.min(255, 14 + a * 245)); g.fillRect(x0 + i * q + 1.5, y0 + j * q + 1.5, q - 3, q - 3); }
    });
    const rad = 5.2, arc = 2.1, h = 4.4; const geo = new T.CylinderGeometry(rad, rad, h, 60, 1, true, PI - arc / 2, arc); geo.scale(-1, 1, 1); const wall = s.tex(c, 0, 0, M(0, 2.45, 0), { geo, gain: 1.25 }); const g2 = geo.clone(); s.tex(c, 0, 0, M(0, -2.5, 0, 0, 0, 0, 1, -1, 1), { geo: g2, gain: 0.16 });
    s.add(new T.PlaneGeometry(1.5, 0.62), { a: 0.12 }, M(0, 0.7, -0.7)); s.box(1.7, 0.045, 0.7, { a: 0.2, r: 0.4 }, 0, 0.74, -0.75); for (const x of [-0.8, 0.8]) s.box(0.04, 0.73, 0.6, 0.05, x, 0.36, -0.75);
    s.add(person({ hi: 1, pose: 'sit', seed: 3, cloth: 0.14, lean: 0.1 }), 1, M(0, 0, -0.1, 0, PI, 0)); s.box(0.44, 0.05, 0.42, 0.06, 0, 0.42, -0.1); s.add(rbox(0.42, 0.5, 0.04, 0.02), 0.05, M(0, 0.86, 0.18, -0.1)); s.add(cyl(0.03, 0.03, 0.4, 10), 0.1, M(0, 0.2, -0.05)); for (let i = 0; i < 5; i++) s.box(0.3, 0.03, 0.04, 0.1, Math.cos(i * 1.257) * 0.15, 0.04, -0.05 + Math.sin(i * 1.257) * 0.15, 0, -i * 1.257);
    s.add(laptop(1.9, 2), 0, M(0, 0.765, -0.85, 0, PI, 0)); s.add(cyl(0.04, 0.035, 0.1, 16), 0.6, M(0.5, 0.81, -0.7)); for (let i = 0; i < 5; i++) s.box(0.21, 0.012, 0.29, 0.6, -0.55 + R() * 0.03, 0.77 + i * 0.013, -0.7, 0, R() * 0.3);
    s.add(new T.PlaneGeometry(0.01, 0.01), 0.1, M(0, -3, 0)); const f = s.glass(new T.PlaneGeometry(14, 14), M(0, -0.001, 0, -PI / 2), { k: 0, b: 0 }); void f; void wall;
    const L = []; for (let i = -2; i <= 2; i++) L.push({ p: [Math.sin(i * 0.42) * 4.8, 2.6, -Math.cos(i * 0.42) * 4.8], t: [0, 0.6, 0], ang: 0.5, pen: 1, i: 0.36, size: 0.9 });
    return { cam: [0.0, 1.35, 4.9, 0, 1.62, -2.5, 38, 0.02, 5], lights: L, dome: { i: 0.01, r: 5 }, ex: 1.3, ct: 0.8, vg: 0.5, bloom: 0.35 };
  };
  /* 3 —— 开源之夜：18 支队伍，俯拍 */
  S[3] = (s, R) => {
    s.box(30, 0.1, 30, { a: 0.07, r: 0.6 }, 0, -0.05, 0); const L = []; let n = 0;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 2.75 + (R() - 0.5) * 0.4, z = (j - 1) * 3.2 + (R() - 0.5) * 0.4, ry = (R() - 0.5) * 0.35, m = M(x, 0, z, 0, ry, 0); const at = (...a) => m.clone().multiply(M(...a)); s.add(rbox(1.7, 0.04, 1.1, 0.02), { a: 0.2, r: 0.6 }, at(0, 0.74, 0));
      for (let k = 0; k < 4; k++) { const sx = k % 2 ? 0.42 : -0.42, sz = k < 2 ? 1 : -1; if (R() < 0.12) continue; const sleep = R() < 0.14; s.add(crowdSit(sleep, n * 4 + k), 1, at(sx + (R() - 0.5) * 0.1, 0, sz * 0.86, 0, sz > 0 ? PI : 0, 0)); if (!sleep) s.add(laptop(1.95, 3.4), 0, at(sx, 0.76, sz * 0.27, 0, sz > 0 ? PI : 0, 0)); }
      for (let k = 0; k < 5; k++) s.add(cyl(0.04, 0.035, 0.1, 10), 0.2 + R() * 0.6, at((R() - 0.5) * 1.5, 0.81, (R() - 0.5) * 0.25)); for (let k = 0; k < 4; k++) s.box(0.2, 0.004, 0.28, 0.75, 0, 0, 0), s.add(BOX, 0.7, at((R() - 0.5) * 1.4, 0.765 + k * 0.003, (R() - 0.5) * 0.6, 0, R() * 3, 0, 0.2, 0.003, 0.28));
      s.add(tube([V(x, 0.02, z), V(x + 0.8 + R(), 0.02, z + 1.2 * (R() - 0.5)), V(x + 1.4, 0.02, z + 1.6)], 0.018, 24, 5), 0.02); L.push({ p: [x + (R() - 0.5) * 0.5, 3.2, z + (R() - 0.5) * 0.5], t: [x, 0.7, z], ang: 0.42, pen: 0.9, i: R() < 0.12 ? 0.2 : 0.85, size: 0.12 }); n++;
    }
    for (let i = 0; i < 9; i++) s.add(crowd('walk', i), 1, M((R() - 0.5) * 15, 0, (i % 2 ? 1.6 : -1.6) + (R() - 0.5) * 0.5, 0, R() * 6, 0));
    const fx = 1.5, fz = 1.35, fy = 9.2; s.add(cyl(0.17, 0.2, 0.3, 24), { a: 0.1, r: 0.4 }, M(fx, fy, fz)); for (let i = 0; i < 4; i++) { const a = 0.35 + (i * PI) / 2; s.add(rbox(1.15, 0.02, 0.24, 0.01), { a: 0.05, r: 0.5 }, M(fx + Math.cos(a) * 0.72, fy, fz - Math.sin(a) * 0.72, 0.25, a, 0)); } /* 坏掉的风扇 */
    return { cam: [0.3, 12.4, 2.4, 0.1, 0, 0.1, 34, 0.1, 12.0], up: [0.22, 0, -1], lights: L, dome: { i: 0.02, r: 11 }, ex: 1.25, ct: 0.9, vg: 0.6, bloom: 0.25 };
  };
  const sitC = {}; function crowdSit(sl, i) { const k = (sl ? 's' : 'a') + (i % 9); return sitC[k] || (sitC[k] = person(sl ? { pose: 'sit', seed: i % 9, lean: 0.42, nod: 0.12, arms: { l: [-0.2, 0.8, 0.55], r: [0.2, 0.8, 0.5] } } : { pose: 'sit', seed: (i % 9) + 40, lean: 0.2, cloth: 0.05 + ((i * 37) % 10) * 0.07 })); }
  /* 4 —— 机械臂《握手》在展厅 */
  S[4] = (s, R) => {
    s.box(24, 0.1, 24, { a: 0.3, r: 0.35 }, 0, -0.05, 0); s.box(24, 7, 0.2, 0.28, 0, 3.5, -4.2);
    s.tex(cv(1400, 620, (c) => { c.clearRect(0, 0, 1400, 620); c.fillStyle = '#0c0c0c'; c.font = `900 560px ${SERIF}`; c.fillText('握手', 90, 500); }), 4.9, 2.17, M(-1.55, 2.5, -4.08), { lit: 1, alpha: 1 });
    s.add(rbox(1.15, 0.85, 1.15, 0.01), { a: 0.75, r: 0.6 }, M(0.75, 0.425, 0)); arm(s, [0.95, 0.85, 0], [0.95, 1.2, 0], [0.98, 1.86, 0], [0.26, 1.6, 0], [-0.04, 1.36, 0], { k: 1.15, gk: 1, open: 0.05 });
    s.add(person({ hi: 1, seed: 8, cloth: 0.32, lean: 0.12, arms: { r: [0.1, 1.22, 0.62] }, w: 1 }), 1, M(-0.86, 0, 0.02, 0, PI / 2, 0));
    s.add(person({ hi: 1, seed: 31, cloth: 0.6, w: 0.9 }), 1, M(-1.75, 0, -0.9, 0, 1.1, 0, 0.94)); s.add(person({ hi: 1, seed: 33, cloth: 0.08 }), 1, M(-2.35, 0, -0.5, 0, 1.3, 0)); s.add(person({ hi: 1, seed: 35, cloth: 0.2 }), 1, M(2.4, 0, -1.4, 0, -1.0, 0)); s.add(person({ hi: 1, seed: 36, cloth: 0.5 }), 1, M(2.95, 0, -1.1, 0, -1.3, 0, 0.93));
    s.add(person({ hi: 1, seed: 41, cloth: 0.03, skin: 0.05 }), 1, M(-1.7, -0.12, 2.9, 0, PI - 0.3, 0, 1.1)); s.add(person({ hi: 1, seed: 45, cloth: 0.03, skin: 0.05 }), 1, M(2.2, -0.1, 2.9, 0, PI + 0.3, 0, 1.06));
    return { cam: [0.1, 1.45, 5.0, 0.02, 1.42, 0, 34, 0.06, 5], lights: [{ p: [-0.9, 5.2, 1.8], t: [0.1, 1.1, 0], ang: 0.36, pen: 0.35, i: 1.7, size: 0.12 }, { p: [3.4, 4.2, -2.6], t: [0.2, 1.4, 0], ang: 0.4, pen: 0.8, i: 1.3, size: 0.2 }, { p: [-1.6, 5.8, -1], t: [-1.5, 2.2, -4.1], ang: 0.55, pen: 1, i: 0.55, size: 0.2 }, { p: [-0.9, 5.2, 1.8], t: [0.1, 1.1, 0], ang: 0.36, pen: 0.35, i: 1.7, size: 0.12 }], dome: { i: 0.05, r: 7 }, ex: 0.62, ct: 0.9, vg: 0.7, bloom: 0.2 };
  };
  /* 风扇与显卡（放大十倍） */
  function gpuCard(s, m, R) {
    const at = (...a) => m.clone().multiply(M(...a)); s.add(rbox(2.9, 1.25, 0.42, 0.06, 2), { a: 0.09, r: 0.32, m: 0.2, env: 0.7 }, at(0, 0, 0)); s.add(BOX, { a: 0.55, r: 0.3, m: 1 }, at(-1.5, 0, 0, 0, 0, 0, 0.05, 1.45, 0.46)); s.add(BOX, { a: 0.6, r: 0.25, m: 1 }, at(0, 0.64, 0, 0, 0, 0, 2.5, 0.03, 0.28));
    for (let f = -1; f <= 1; f++) { const x = f * 0.93; s.add(new T.TorusGeometry(0.44, 0.035, 8, 40), { a: 0.7, r: 0.25, m: 1 }, at(x, 0, 0.21)); s.add(cyl(0.43, 0.43, 0.02, 36), 0.015, at(x, 0, 0.2, PI / 2)); s.add(cyl(0.13, 0.14, 0.08, 24), { a: 0.35, r: 0.25, m: 0.8 }, at(x, 0, 0.25, PI / 2)); const o = R() * 6; for (let b = 0; b < 9; b++) { const a = o + (b / 9) * PI * 2; s.add(BOX, { a: 0.3, r: 0.35 }, at(x + Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.24, 0, 0, a + 0.35, 0.3, 0.11, 0.015)); } }
    s.add(BOX, { a: 1, e: 9 }, at(1.12, 0.52, 0.225, 0, 0, 0, 0.24, 0.035, 0.01)); for (let k = 0; k < 3; k++) s.add(tube([at(0.9 + k * 0.09, 0.62, 0), at(0.95 + k * 0.09, 1.0, -0.05), at(1.25 + k * 0.05, 1.35 + k * 0.05, -0.35), at(1.9, 1.4, -0.6 + k * 0.05)].map((q) => V(0, 0, 0).setFromMatrixPosition(q)), 0.035, 24, 7), { a: 0.03 + k * 0.05, r: 0.4 });
  }
  /* 5 —— 八张显卡 */
  S[5] = (s, R) => {
    s.box(40, 0.1, 40, { a: 0.1, r: 0.3 }, 0, -0.05, 0); s.box(40, 14, 0.1, 0.05, 0, 7, -13);
    for (let i = 0; i < 8; i++) { const x = -3.1 + i * 1.12, z = 2.2 - i * 1.55; gpuCard(s, M(x, 1.18, z, 0, -0.62, 0), R); }
    for (const dz of [-0.65, 0.75]) { const a = V(-4.3, 0.42, 4.1 + dz), b = V(6.2, 0.42, -10.4 + dz); s.add(cyl(0.09, 0.09, 1, 8), { a: 0.6, r: 0.3, m: 1 }, between(a, b).multiply(M(0, 0, 0, 0, 0, 0, 1, a.distanceTo(b), 1))); }
    for (let i = 0; i < 9; i++) s.box(0.14, 2.9, 0.14, { a: 0.5, r: 0.3, m: 1 }, -4.4 + i * 1.12, 1.45, 1.6 - i * 1.55); { const a = V(-4.4, 2.9, 1.6), b = V(5.68, 2.9, -12.4); s.add(cyl(0.1, 0.1, a.distanceTo(b), 8), { a: 0.6, r: 0.3, m: 1 }, between(a, b)); }
    return { cam: [-2.6, 2.5, 8.6, -0.35, 1.05, 0, 35, 0.06, 7.1], lights: [{ p: [-7, 6, 8], t: [0, 1, -2], ang: 0.55, pen: 0.8, i: 1.5, size: 0.5 }, { p: [5.5, 7.5, -6], t: [0, 1.2, -1], ang: 0.75, pen: 0.8, i: 2.6, size: 0.4 }], dome: { i: 0.05, r: 12, c: [0, 0, -3] }, ex: 0.8, env: 1.1, ct: 0.9, vg: 0.7, bloom: 0.25 };
  };
  /* 6 —— 凌晨三点的走廊 */
  S[6] = (s, R) => {
    const hw = 1.45, H = 2.85, Lz = -30; floorTiles(s, R, -1.5, 1.5, Lz, 5, 0.6, 0.35, 0.25); s.box(3.2, 0.1, 40, { a: 0.5, e: 0.13 }, 0, H + 0.05, -13); const L = [];
    for (const sd of [-1, 1]) { for (let i = 0; i < 9; i++) { const z = 3.4 - i * 3.6, open = (i * 5 + (sd > 0 ? 2 : 0)) % 3 === 1; s.box(0.14, H, 2.55, 0.52, sd * (hw + 0.07), H / 2, z - 1.27); s.box(0.03, 1.0, 2.55, { a: 0.14, r: 0.4 }, sd * (hw - 0.01), 0.5, z - 1.27); s.box(0.14, 0.75, 1.05, 0.52, sd * (hw + 0.07), H - 0.37, z - 3.07); s.box(0.1, 2.1, 0.06, 0.2, sd * (hw + 0.01), 1.05, z - 2.56); s.box(0.1, 2.1, 0.06, 0.2, sd * (hw + 0.01), 1.05, z - 3.58); if (open) s.box(0.02, 2.1, 1, { a: 1, e: 3.4 }, sd * (hw + 0.5), 1.05, z - 3.07); else { s.box(0.06, 2.1, 1.0, { a: 0.2, r: 0.4 }, sd * (hw + 0.06), 1.05, z - 3.07); s.box(0.07, 0.5, 0.2, { a: 0.8, e: 0.5 }, sd * (hw + 0.055), 1.55, z - 3.2); } } }
    for (let i = 0; i < 10; i++) { const z = 2.6 - i * 3.1; s.box(1.15, 0.05, 0.28, { a: 1, e: 9 }, 0, H - 0.03, z); s.box(1.15, 0.01, 0.28, { a: 1, e: 1.1 }, 0, -0.002, z); if (i < 7) L.push({ p: [0, H - 0.08, z], t: [0, 0, z], ang: 1.15, pen: 0.8, i: 0.62, size: 0.3 }); }
    s.box(3.2, H, 0.1, 0.3, 0, H / 2, Lz + 1); s.box(1.3, 1.5, 0.05, { a: 0.02, r: 0.2 }, 0, 1.6, Lz + 1.08); s.add(sph(0.16, 20, 14), { a: 1, e: 5 }, M(0.25, 1.95, Lz + 1.12));
    const sit = [[-1, 0.4, 0], [-1, -0.45, 1], [1, -1.6, 2], [-1, -4.4, 3], [1, -5.0, 4], [1, -5.8, 5], [-1, -8.6, 6], [1, -10.4, 7], [-1, -13, 8], [-1, -13.8, 9]]; sit.forEach(([sd, z, k]) => { s.add(person({ pose: 'floor', seed: 60 + k, hi: k < 4, lean: k % 3 === 1 ? 0.12 : -0.1, side: k % 3 === 1 ? 0.12 : 0, nod: k % 3 === 1 ? 0.1 : 0.05 }), 1, M(sd * 1.2, 0, z, 0, -sd * PI / 2 + (k % 2 ? 0.25 : -0.1), 0)); if (k % 3 !== 1) s.add(laptop(1.9, 3), 0, M(sd * 0.78, 0.3, z, 0, -sd * PI / 2, 0)); s.add(cyl(0.04, 0.035, 0.1, 12), 0.8, M(sd * 0.72, 0.05, z + 0.5)); });
    s.add(person({ hi: 1, pose: 'walk', seed: 77, cloth: 0.05 }), 1, M(0.12, 0, -7.4, 0, PI, 0)); s.add(tube([[-1.3, 0.02, 3], [-0.5, 0.02, 1.2], [-0.75, 0.02, -1.5], [0.4, 0.02, -4], [0.9, 0.02, -8], [0.7, 0.02, -14]], 0.014, 80, 6), 0.02); for (let i = 0; i < 9; i++) s.box(0.21, 0.004, 0.3, 0.8, (R() - 0.5) * 1.6, 0.004, -R() * 8, 0, R() * 3);
    return { cam: [0, 1.02, 4.6, 0, 1.2, -10, 42, 0.012, 7], lights: L, dome: { i: 0.03, r: 16, c: [0, 0, -8] }, ex: 0.85, ct: 0.9, vg: 0.5, bloom: 0.22, halo: 0.05 };
  };
  /* 7 —— 百人社团：低太阳下的长影子 */
  S[7] = (s, R) => {
    s.box(80, 0.1, 80, { a: 0.62, r: 0.9 }, 0, -0.05, 0); for (let i = -16; i <= 16; i++) { s.box(0.05, 0.004, 80, 0.3, i * 2, 0.002, 0); s.box(80, 0.004, 0.05, 0.3, 0, 0.002, i * 2); }
    const P = []; let t = 0; while (P.length < 96 && t++ < 9000) { const a = R() * PI * 2, r = 1.7 + Math.pow(R(), 0.75) * 5.6, x = Math.cos(a) * r * 1.35 + 0.8, z = Math.sin(a) * r * 0.95; if (P.every((p) => Math.hypot(p[0] - x, p[1] - z) > 0.72)) P.push([x, z]); }
    P.push([0.8, 0]); for (let i = 0; i < 9; i++) P.push([-13 + i * 1.5 + R(), -6.5 + i * 0.75 + R() * 1.6, 1]); for (let i = 0; i < 5; i++) P.push([13 - i * 0.9, 7 - i * 1.1 + R(), 2]);
    P.forEach(([x, z, w], i) => { const ry = Math.atan2(0.8 - x, -z) + (R() - 0.5) * 0.5; s.add(crowd(w ? 'walk' : 'stand', i), 1, M(x, 0, z, 0, ry, 0, 0.94 + R() * 0.12)); });
    return { cam: [-2.5, 21, 11, 0.6, 0, 0.4, 32, 0.1], lights: [{ p: [-34, 13, -20], t: [0, 0, 0], ang: 0.36, pen: 0.2, i: 1.05, size: 0.22, near: 8 }, { p: [-34, 13, -20], t: [0, 0, 0], ang: 0.36, pen: 0.2, i: 1.05, size: 0.22, near: 8 }], dome: { i: 0.045, r: 16 }, ex: 0.72, bloom: 0.1, ct: 0.95, vg: 0.75, roll: 0.12 };
  };
  /* 8 —— 玻璃柜里的旧服务器 */
  S[8] = (s, R) => {
    s.box(30, 0.1, 30, { a: 0.14, r: 0.22 }, 0, -0.05, 0); s.box(30, 8, 0.1, 0.07, 0, 4, -7); s.add(rbox(0.86, 0.95, 0.86, 0.01), { a: 0.8, r: 0.55 }, M(0, 0.475, 0)); s.box(0.94, 0.03, 0.94, { a: 0.5, r: 0.3, m: 0.8 }, 0, 0.965, 0);
    server(s, M(0, 0.985, 0, 0, 0.42, 0, 1.12), { closed: 1, a: 0.75 }); const g = 0.41, h = 0.98;
    for (const x of [-g, g]) for (const z of [-g, g]) s.box(0.009, h, 0.009, { a: 1, e: 0.9 }, x, 0.98 + h / 2, z); for (const y of [0.98 + h]) { for (const x of [-g, g]) s.box(0.009, 0.009, g * 2, { a: 1, e: 0.9 }, x, y, 0); for (const z of [-g, g]) s.box(g * 2, 0.009, 0.009, { a: 1, e: 0.9 }, 0, y, z); }
    for (const [x, w, k] of [[-0.24, 0.16, 0.05], [0.1, 0.05, 0.04]]) { const geo = new T.PlaneGeometry(w, h); geo.applyMatrix4(new T.Matrix4().makeShear(0.35, 0, 0, 0, 0, 0)); s.glass(geo, M(x, 0.98 + h / 2, g + 0.002), { shaft: 1, k, p: 0.4 }); }
    s.tex(cv(400, 200, (c) => { c.fillStyle = '#eee'; c.fillRect(0, 0, 400, 200); c.fillStyle = '#111'; c.font = `900 54px ${SERIF}`; c.fillText('一号服务器', 30, 80); c.font = '40px Anton'; c.fillText('2019 —', 30, 150); }), 0.3, 0.15, M(0, 0.62, 0.435), { lit: 1 });
    [[-2.1, -1.5, 0.9], [-1.55, -2.1, 0.6], [-0.95, -2.6, 0.3], [1.0, -2.3, -0.4], [1.6, -1.9, -0.7], [2.3, -1.4, -1.0], [2.9, -2.6, -0.8], [-2.9, -2.8, 0.7], [0.1, -3.4, 0], [-3.4, -1.2, 1.2], [3.5, -0.9, -1.3]].forEach(([x, z, ry], i) => s.add(person({ hi: 1, seed: 80 + i, cloth: 0.05 + (i % 4) * 0.15, nod: 0.05 }), 1, M(x, 0, z, 0, ry, 0, 0.95 + (i % 3) * 0.04)));
    s.add(person({ hi: 1, seed: 95, cloth: 0.02, skin: 0.03 }), 1, M(-1.35, -0.1, 2.3, 0, PI - 0.35, 0, 1.06)); s.add(person({ hi: 1, seed: 97, cloth: 0.02, skin: 0.03 }), 1, M(1.5, -0.2, 2.2, 0, PI + 0.4, 0, 1.02)); s.add(person({ hi: 1, seed: 98, cloth: 0.02, skin: 0.03, w: 0.8 }), 1, M(-0.75, -0.35, 2.5, 0, PI - 0.2, 0, 0.8));
    for (let i = 0; i < 16; i++) s.add(sph(0.075, 16, 12), { a: 1, e: 1.1 }, M((R() - 0.5) * 11, 2.4 + R() * 1.5, -5.5 - R()));
    return { cam: [0, 1.36, 4.5, 0, 1.32, 0, 33, 0.075, 4.3], lights: [{ p: [0.3, 5.5, 0.9], t: [0, 0.9, 0], ang: 0.17, pen: 0.4, i: 3.4, size: 0.05 }, { p: [0, 4.5, -5], t: [0, 1.3, -1.5], ang: 0.9, pen: 0.8, i: 0.7, size: 0.4 }], dome: { i: 0.02, r: 6 }, ex: 0.85, ct: 0.9, vg: 0.6, bloom: 0.25 };
  };
  /* 9 —— 握手：钢指与人手 */
  S[9] = (s, R) => {
    s.box(20, 14, 0.1, 0.05, 0, 0, -6); s.add(hand(), { a: 0.55, r: 0.55, env: 0.12 }, M(2.35, -0.72, 0, 0.12, 0.3, 1.38, 1.08)); s.add(loft([{ p: V(3.05, -0.88, -0.3), x: 0.4, z: 0.4 }, { p: V(3.2, -0.92, -0.33), x: 0.47, z: 0.47 }, { p: V(6, -1.6, -0.9), x: 0.66, z: 0.64 }], 28), 0.035);
    grip(s, V(-2.6, 0.55, 0), V(-1.0, 0.12, 0), 7.2, 0.062); arm(s, [-7, -8, 0], [-7, -3, 0], [-5.6, 2.6, 0], [-2.7, 0.58, 0], [-1.6, 0.28, 0], { k: 6, gk: 0.02 });
    return { cam: [0, 0.35, 8.6, -0.1, 0.12, 0, 29, 0.1, 8.3], lights: [{ p: [-3, 7, 3], t: [0, 0, 0], ang: 0.5, pen: 0.7, i: 1.6, size: 0.6 }, { p: [4.5, 4, -5], t: [0.4, 0, 0], ang: 0.6, pen: 0.7, i: 2.6, size: 0.4 }], dome: { i: 0.03, r: 6 }, ex: 0.72, ct: 0.92, vg: 0.6, env: 1, bloom: 0.15 };
  };
  /* 10 —— 小源：黑板前的小机器 */
  S[10] = (s, R) => {
    s.box(14, 5, 0.1, 0.32, 0, 2.5, -2.1); s.box(14, 0.1, 14, { a: 0.2, r: 0.4 }, 0, -0.05, 2); s.box(5.0, 1.75, 0.06, 0.3, 0.1, 1.95, -2.02);
    const b = cv(2048, 700, (c, w, h) => {
      c.fillStyle = '#1b1b1b'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(200,200,200,${R() * 0.025})`; c.save(); c.translate(R() * w, R() * h); c.rotate(R() - 0.5); c.fillRect(-300, -30, 600, 60 + R() * 60); c.restore(); }
      c.strokeStyle = c.fillStyle = 'rgba(240,240,240,.88)'; c.lineWidth = 3.4; c.lineCap = 'round'; const X = [150, 340, 530, 720], N = [4, 6, 6, 3], pos = X.map((x, i) => Array.from({ length: N[i] }, (_, k) => [x + R() * 8, 350 + (k - (N[i] - 1) / 2) * 92 + R() * 8]));
      c.lineWidth = 1.5; for (let l = 0; l < 3; l++) for (const a of pos[l]) for (const q of pos[l + 1]) { c.globalAlpha = 0.25 + R() * 0.6; c.beginPath(); c.moveTo(a[0] + 20, a[1]); c.lineTo(q[0] - 20, q[1]); c.stroke(); } c.globalAlpha = 1; c.lineWidth = 4; pos.flat().forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 19, 20, R(), 0.2, 6.6); c.stroke(); if (R() < 0.35) c.fill(); });
      c.lineWidth = 4; c.beginPath(); c.moveTo(900, 90); c.lineTo(896, 590); c.lineTo(1440, 596); c.stroke(); c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 150; i++) { const x = 910 + i * 3.4, y = 130 + 410 * (1 - Math.exp(-i / 30)) + (R() - 0.5) * 34 * Math.exp(-i / 60); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.font = `400 44px "LXGW WenKai",${SERIF}`; c.fillText('loss', 930, 110); c.fillText('step', 1350, 650); c.font = `700 88px "LXGW WenKai",${SERIF}`; c.fillText('你好，', 1530, 210); c.fillText('我是小源。', 1530, 330); c.font = `400 46px "LXGW WenKai",${SERIF}`; c.fillText('从零开始', 1540, 460); c.beginPath(); c.moveTo(1530, 490); c.quadraticCurveTo(1630, 510, 1760, 482); c.stroke();
    }); s.tex(b, 4.8, 1.6, M(0.1, 1.95, -1.98), { lit: 1 }); s.box(4.8, 0.04, 0.1, 0.4, 0.1, 1.1, -1.95); for (let i = 0; i < 5; i++) s.add(cyl(0.011, 0.011, 0.08, 8), 0.9, M(-1 + i * 0.16, 1.135, -1.93, 0, R(), PI / 2));
    s.add(rbox(1.5, 0.05, 0.62, 0.01), { a: 0.4, r: 0.45 }, M(0.55, 0.78, 0)); s.box(1.4, 0.75, 0.5, 0.12, 0.55, 0.38, -0.02);
    const m = M(0.55, 0.805, 0, 0, -0.25, 0), at = (...a) => m.clone().multiply(M(...a)); s.add(rbox(0.36, 0.32, 0.3, 0.035, 4), { a: 0.72, r: 0.4 }, at(0, 0.18, 0)); s.add(rbox(0.29, 0.22, 0.02, 0.02, 3), 0.03, at(0, 0.2, 0.145)); s.tex(cv(260, 190, (c) => { c.fillStyle = '#555'; c.fillRect(0, 0, 260, 190); c.fillStyle = '#fff'; c.fillRect(70, 62, 26, 46); c.fillRect(164, 62, 26, 46); c.fillRect(108, 130, 44, 9); }), 0.25, 0.18, at(0, 0.2, 0.157), { gain: 2.4 }); s.box(0.2, 0.02, 0.1, 0.1, 0.55, 0.81, 0); s.add(cyl(0.004, 0.004, 0.16, 6), { a: 0.6, m: 1, r: 0.3 }, at(0.1, 0.42, 0, 0, 0, -0.2)); s.add(sph(0.012, 10, 8), { a: 1, e: 6 }, at(0.116, 0.5, 0)); s.add(rbox(0.32, 0.018, 0.12, 0.006), 0.5, at(0, 0.01, 0.28)); for (let i = 0; i < 3; i++) s.add(BOX, 0.12, at(0, 0.021, 0.245 + i * 0.032, 0, 0, 0, 0.28, 0.006, 0.02));
    for (let i = 0; i < 4; i++) s.box(0.26 - i * 0.02, 0.035, 0.19, 0.2 + R() * 0.5, 1.03, 0.825 + i * 0.036, 0.05, 0, R() * 0.4); s.add(cyl(0.04, 0.035, 0.09, 20), 0.7, M(0.05, 0.85, 0.1));
    for (const [x, z] of [[-1.45, 1.75], [-0.55, 1.85], [1.5, 1.8]]) { s.add(rbox(0.42, 0.34, 0.03, 0.02), 0.12, M(x, 0.86, z)); s.box(0.03, 0.9, 0.03, 0.2, x - 0.19, 0.45, z); s.box(0.03, 0.9, 0.03, 0.2, x + 0.19, 0.45, z); }
    /* 百叶窗遮光 */ for (let i = 0; i < 9; i++) s.box(0.02, 0.09, 3, 0.02, -4.2, 1.5 + i * 0.3, 1.9);
    return { cam: [0.15, 1.42, 3.7, 0.22, 1.42, -0.4, 34, 0.035, 3.7], lights: [{ p: [-9, 4.4, 3.8], t: [0.3, 1.4, -1.4], ang: 0.3, pen: 0.4, i: 1.45, size: 0.06 }, { p: [1.8, 3.4, 1.6], t: [0.5, 0.9, 0], ang: 0.28, pen: 0.9, i: 0.7, size: 0.15 }], dome: { i: 0.05, r: 5, c: [0, 1, 0] }, ex: 1.0, ct: 0.85, vg: 0.6, bloom: 0.2 };
  };
  /* 11 —— 透明脑：走进一颗头颅 */
  S[11] = (s, R) => {
    s.box(60, 0.1, 60, { a: 0.3, r: 0.4 }, 0, -0.05, 0); headRings(s, M(0.7, 3.55, 0, 0, -0.95, 0, 2.05), { step: 0.05, line: 0.42, dot: 0.02, s: 2.05, n: 240 });
    s.add(person({ hi: 1, seed: 12, cloth: 0.04, coat: 1, skin: 0.1 }), 1, M(-2.55, 0, 1.5, 0, 2.2, 0, 0.92)); const L = [{ p: [0.5, 4.5, 0.6], t: [-0.8, 0, 1.6], ang: 1.2, pen: 0.8, i: 0.75, size: 0.5 }, { p: [1.5, 6, -5], t: [-1.5, 0.5, 1], ang: 0.6, pen: 0.9, i: 0.8, size: 0.4 }];
    return { cam: [-0.75, 1.5, 10.8, -0.2, 2.65, 0, 34, 0.06, 10.2], lights: L, dome: { i: 0.008, r: 8 }, ex: 1.1, ct: 0.75, vg: 0.6, bloom: 0.5, halo: 0.05 };
  };
  /* 12 —— 排队侠：128 人，8 扇门 */
  S[12] = (s, R) => {
    s.box(60, 0.1, 60, { a: 0.4, r: 0.6 }, 0, -0.05, 0); s.box(40, 6, 0.4, 0.09, 0, 3, -8); const L = [];
    for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 2.0; s.box(1.0, 2.3, 0.05, { a: 1, e: 2.6 }, x, 1.15, -7.78); s.tex(cv(64, 64, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#fff'; c.font = '56px Anton'; c.textAlign = 'center'; c.fillText(i + 1, 32, 54); }), 0.6, 0.6, M(x, 2.85, -7.78), { gain: 1.6 }); L.push({ p: [x, 1.9, -7.6], t: [x * 0.96, 0, -1.5], ang: 0.75, pen: 0.9, i: 0.42, size: 0.25 }); }
    const path = []; const rows = 5, w = 6.4; for (let r = 0; r < rows; r++) { const z = -5.1 + r * 2.0, dir = r % 2 ? -1 : 1; for (let k = 0; k <= 20; k++) path.push(V(dir * (-w + (k / 20) * w * 2), 0, z)); for (let k = 1; k < 6 && r < rows - 1; k++) { const a = (k / 6) * PI; path.push(V(dir * (w + Math.sin(a) * 0.9), 0, z + 1 - Math.cos(a) * 1)); } }
    const cu = new T.CatmullRomCurve3(path), N = 120; for (let i = 0; i < N; i++) { const u = (i + 0.2 + R() * 0.3) / N, p = cu.getPointAt(u), t = cu.getTangentAt(u); s.add(crowd(R() < 0.25 ? 'walk' : 'stand', i, 1), 1, M(p.x + (R() - 0.5) * 0.15, 0, p.z + (R() - 0.5) * 0.15, 0, Math.atan2(-t.x, -t.z) + (R() - 0.5) * 0.6, 0, 0.93 + R() * 0.13)); }
    for (let i = 0; i < 8; i++) s.add(crowd('stand', i + 5), 1, M((i - 3.5) * 2 + (R() - 0.5) * 0.2, 0, -7.1, 0, PI, 0));
    for (let r = 0; r < rows - 1; r++) { const z = -4.1 + r * 2; for (let k = 0; k < 9; k++) { const x = -5.6 + k * 1.4; s.add(cyl(0.025, 0.025, 0.95, 8), { a: 0.6, m: 1, r: 0.3 }, M(x, 0.47, z)); if (k < 8) s.add(tube([[x, 0.88, z], [x + 0.7, 0.72, z], [x + 1.4, 0.88, z]], 0.016, 12, 5), 0.08); } }
    return { cam: [6.2, 8.8, 12.6, 0.5, 0.4, -2.2, 34, 0.09, 14.5], lights: L, dome: { i: 0.035, r: 11 }, ex: 0.95, ct: 0.92, vg: 0.55, bloom: 0.22, roll: -0.03 };
  };
  /* 13 —— 课表炼金术：静物 */
  S[13] = (s, R) => {
    s.box(12, 0.1, 7, { a: 0.42, r: 0.4 }, 0, -0.05, 0.5); s.box(14, 8, 0.1, 0.55, 0, 3.5, -1.9);
    const k = M(-0.3, 0.98, 0.1, -0.05, 0.22, 0), at = (...a) => k.clone().multiply(M(...a)); const Mt = { a: 0.62, r: 0.22, m: 1 }; s.add(lathe([[0, -0.2], [0.7, -0.2], [0.78, -0.12], [0.8, 0.1], [0.78, 0.2], [0.7, 0.22], [0.68, 0.17]], 60), Mt, at(0, 0, 0, PI / 2));
    s.tex(cv(700, 700, (c) => { c.fillStyle = '#efefef'; c.beginPath(); c.arc(350, 350, 350, 0, 7); c.fill(); c.translate(350, 350); c.fillStyle = '#0a0a0a'; for (let i = 0; i < 60; i++) { c.save(); c.rotate((i * PI) / 30); c.fillRect(-2, -335, i % 5 ? 3 : 9, i % 5 ? 14 : 28); c.restore(); } c.font = '92px Anton'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = (i * PI) / 6; if (i === 8) { c.save(); c.globalAlpha = 0.13; c.fillText(i, Math.sin(a) * 250, -Math.cos(a) * 250); c.restore(); } else c.fillText(i, Math.sin(a) * 250, -Math.cos(a) * 250); } c.save(); c.rotate(((9 + 0) * PI) / 6 + 0.17); c.fillRect(-13, -170, 26, 190); c.restore(); c.save(); c.rotate((20 * PI) / 30); c.fillRect(-8, -270, 16, 300); c.restore(); c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill(); }), 1.36, 1.36, at(0, 0, 0.17), { lit: 1, r: 0.5, geo: new T.CircleGeometry(0.68, 60) });
    for (const q of [-1, 1]) { s.add(lathe([[0.02, 0.17], [0.16, 0.15], [0.27, 0.05], [0.3, -0.06]], 40), { a: 0.7, r: 0.18, m: 1, d: 1 }, at(q * 0.45, 0.86, 0, 0, 0, -q * 0.5)); s.add(cyl(0.02, 0.02, 0.24, 8), Mt, at(q * 0.39, 0.78, 0, 0, 0, -q * 0.5)); s.add(tube([at(q * 0.45, -0.62, 0), at(q * 0.62, -0.97, 0.08)].map((m) => V(0, 0, 0).setFromMatrixPosition(m)), 0.045, 6, 10), Mt); } s.add(tube([at(-0.2, 0.8, 0), at(-0.12, 1.12, 0), at(0.12, 1.12, 0), at(0.2, 0.8, 0)].map((m) => V(0, 0, 0).setFromMatrixPosition(m)), 0.025, 24, 8), Mt); s.add(sph(0.06, 14, 10), Mt, at(0.0, 0.92, 0));
    const fl = [[0.02, 1.55], [0.17, 1.55], [0.19, 1.5], [0.15, 1.45], [0.15, 1.0], [0.62, 0.14], [0.6, 0.03], [0.5, 0.0], [0, 0]]; s.glass(lathe(fl, 60), M(1.35, 0, 0.35), { k: 0.9, p: 2.4, b: 0.012 }); s.glass(lathe(fl, 60), M(1.35, 0, 0.35), { k: 0.35, p: 2.4, b: 0.005, back: 1 }); s.add(lathe([[0.0, 0.42], [0.45, 0.42], [0.46, 0.41], [0.585, 0.14], [0.56, 0.05], [0, 0.03]], 50), { a: 0.04, r: 0.12, env: 0.5 }, M(1.35, 0, 0.35)); for (let i = 0; i < 14; i++) s.add(sph(0.012 + R() * 0.02, 10, 8), { a: 1, e: 1.4 }, M(1.35 + (R() - 0.5) * 0.3, 0.46 + R() * R() * 0.9, 0.35 + (R() - 0.5) * 0.2));
    const tb = cv(1000, 760, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 4; const X = 60, Y = 50, cw = 176, rh = 82; c.font = `900 40px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { c.strokeRect(X + i * cw, Y + j * rh, cw, rh); if (j === 0) { c.fillStyle = '#111'; c.fillText('一二三四五'[i], X + (i + 0.5) * cw, Y + rh / 2); } else if (j === 1) { c.lineWidth = 2; c.beginPath(); c.moveTo(X + i * cw, Y + (j + 1) * rh); c.lineTo(X + (i + 1) * cw, Y + j * rh); c.stroke(); c.lineWidth = 4; } else if (R() < 0.42) { c.fillStyle = lum(20 + R() * 150); c.fillRect(X + i * cw + 8, Y + j * rh + 8, cw - 16, rh - 16); } } });
    s.box(1.92, 0.006, 1.46, 0.7, 0.55, 0.004, 1.62, 0, 0.22); s.tex(tb, 1.9, 1.44, M(0.55, 0.012, 1.62, -PI / 2, 0.22, 0), { lit: 1 }); s.add(cyl(0.035, 0.035, 1.2, 6), 0.1, M(-0.95, 0.04, 1.75, PI / 2, 0.95)); s.add(cyl(0.035, 0.0, 0.12, 6), 0.6, M(-0.41, 0.04, 1.37, PI / 2, 0.95)); s.add(crumple(R), 0.75, M(-1.7, 0.17, 0.9, 0, 0, 0, 0.19));
    /* 窗格 → 墙上的课表 */ const wx = -5, wy = 3.6, wz = 4.4, wm = M(wx, wy, wz, 0, 2.29, 0).multiply(M(0, 0, 0, 0.42)); const wt = (...a) => wm.clone().multiply(M(...a)); for (let i = 0; i <= 5; i++) s.add(BOX, 0.1, wt((i - 2.5) * 0.44, 0, 0, 0, 0, 0, 0.05, 2.7, 0.04)); for (let j = 0; j <= 7; j++) s.add(BOX, 0.1, wt(0, (j - 3.5) * 0.36, 0, 0, 0, 0, 2.25, 0.045, 0.04)); for (const q of [-1, 1]) { s.add(BOX, 0.1, wt(q * 2.6, 0, 0, 0, 0, 0, 3, 6, 0.04)); s.add(BOX, 0.1, wt(0, q * 2.75, 0, 0, 0, 0, 3, 3, 0.04)); } s.add(BOX, 0.1, wt(0, 1.08, 0, 0, 0, 0, 2.2, 0.36, 0.03));
    return { cam: [0.25, 1.95, 6.2, 0.22, 1.02, 0, 33, 0.07, 6.2], lights: [{ p: [-8.6, 6.6, 7.6], t: [0.1, 0.95, -0.6], ang: 0.3, pen: 0.2, i: 1.9, size: 0.05 }, { p: [-8.6, 6.6, 7.6], t: [0.1, 0.95, -0.6], ang: 0.3, pen: 0.2, i: 1.9, size: 0.05 }], dome: { i: 0.13, r: 6 }, ex: 0.62, ct: 0.88, vg: 0.5, env: 0.8, bloom: 0.15 };
  };
  /* 14 —— 回声：十一只喇叭 */
  S[14] = (s, R) => {
    s.box(20, 12, 0.1, 0.05, 0, 0, -4.5); const horn = (r, L) => { const p = []; for (let i = 0; i <= 26; i++) { const t = i / 26; p.push([0.05 + (r - 0.05) * Math.pow(t, 2.6), -L * (1 - t)]); } p.push([r * 1.02, 0.012], [r * 1.03, 0]); return lathe(p, 64); };
    const H = [[0.1, 0.15, 0.95, 0], [-1.65, 0.75, 0.72, 1], [1.75, 0.85, 0.66, 2], [-1.35, -0.95, 0.62, 3], [1.5, -0.9, 0.7, 4], [0.05, 1.62, 0.56, 5], [0.12, -1.42, 0.5, 6], [-2.75, -0.2, 0.52, 7], [2.8, -0.05, 0.48, 8], [-0.95, 1.75, 0.34, 9], [1.12, 1.72, 0.36, 10]];
    H.forEach(([x, y, r, i]) => { const ax = (-y * 0.16), ay = x * 0.2, m = M(x, y, -r * 0.4 + 0.2, ax, ay, 0).multiply(M(0, 0, 0, PI / 2)); s.add(horn(r, r * 2.1), { a: 0.62, r: 0.3, m: 0.75, d: 1, env: 0.8 }, m); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2, g = []; for (let q = 0; q <= 14; q++) { const t = 0.35 + (q / 14) * 0.65; const rr = 0.05 + (r - 0.05) * Math.pow(t, 2.6) - 0.004; g.push(V(Math.cos(a) * rr, -r * 2.1 * (1 - t), Math.sin(a) * rr)); } s.add(tube(g, 0.006, 20, 5), { a: 0.05, r: 0.5 }, m); } s.add(new T.TorusGeometry(r * 1.02, 0.018, 10, 70), { a: 0.7, r: 0.2, m: 1 }, m.clone().multiply(M(0, 0, 0, PI / 2))); s.add(tube([V(0, -r * 2.1, 0), V(0, -r * 2.1 - 0.4, 0.1), V(-x * 0.2, -r * 2.1 - 1, 0.6)], 0.05, 16, 8), { a: 0.3, r: 0.3, m: 0.8 }, m); });
    s.add(cyl(0.02, 0.025, 2.2, 10), { a: 0.6, r: 0.25, m: 1 }, M(0.62, -1.7, 2.1)); s.add(cyl(0.14, 0.14, 0.3, 24), { a: 0.35, r: 0.35, m: 0.9 }, M(0.62, -0.5, 2.1)); s.add(sph(0.14, 24, 16), { a: 0.35, r: 0.35, m: 0.9 }, M(0.62, -0.35, 2.1)); for (let i = 0; i < 8; i++) s.add(new T.TorusGeometry(0.143, 0.006, 6, 30), { a: 0.8, r: 0.2, m: 1 }, M(0.62, -0.62 + i * 0.04, 2.1, PI / 2));
    return { cam: [0.3, 0.1, 8.4, 0.05, 0.12, 0, 31, 0.12, 8.1], lights: [{ p: [-6, 5, 5], t: [0, 0, -0.5], ang: 0.5, pen: 0.8, i: 1.6, size: 0.4 }, { p: [6, -1, 3.5], t: [0, 0, 0], ang: 0.5, pen: 0.8, i: 0.35, size: 0.4 }], dome: { i: 0.02, r: 6 }, ex: 0.95, ct: 0.92, vg: 0.7, env: 0.7, bloom: 0.2 };
  };
  /* 15 —— 三人小组与那颗头颅 */
  S[15] = (s, R) => {
    s.box(60, 0.1, 60, { a: 0.18, r: 0.35 }, 0, -0.05, 0); headRings(s, M(1.15, 2.55, -1.6, 0, -PI / 2 + 0.12, 0, 1.72), { step: 0.033, line: 0.27, dot: 0.012, s: 1.72, n: 420, seed: 9 });
    [[-1.98, 1.2, 1.75, 0.2], [-1.3, 0.9, 1.95, 0.07], [-2.55, 0.8, 1.6, 0.4]].forEach(([x, z, ry, c], i) => s.add(person({ hi: 1, seed: 130 + i, cloth: c, nod: 0, arms: i === 1 ? { r: [0.25, 1.45, 0.45] } : {} }), 1, M(x, 0, z, 0, ry, 0, 0.97 + i * 0.04)));
    return { cam: [-0.45, 1.6, 7.4, -0.45, 2.0, 0, 34, 0.05, 7.4], lights: [{ p: [1.4, 3, -1.6], t: [-2.2, 1.3, 1.6], ang: 0.7, pen: 0.9, i: 2.0, size: 0.6 }, { p: [1, 4, -1.6], t: [0, 0, 0.8], ang: 0.9, pen: 0.9, i: 0.35, size: 0.6 }], dome: { i: 0.006, r: 8 }, ex: 1.35, ct: 0.75, vg: 0.5, bloom: 0.6, halo: 0.045 };
  };
  /* 16 —— 雪夜，21 扇亮着的窗 */
  S[16] = (s, R) => {
    s.box(80, 0.2, 60, { a: 0.75, r: 0.95 }, 0, -0.1, 5); const cols = 9, rows = 5, bw = 1.9, bh = 1.75, W = cols * bw + 1.2, H = rows * bh + 1.2; s.box(W, H, 5, { a: 0.1, r: 0.9 }, 0, H / 2, -6); s.box(W + 0.5, 0.25, 5.5, 0.6, 0, H + 0.12, -6); const lit = new Set(); const pref = [30, 31, 32, 33, 39, 40, 41, 21, 22, 23, 24, 25, 12, 13, 14, 15, 4, 28, 34, 17, 42]; pref.forEach((i) => lit.add(i));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = (i - (cols - 1) / 2) * bw, y = 1.35 + j * bh, on = lit.has(j * cols + i); s.box(1.32, 1.22, 0.1, on ? { a: 1, e: 0.7 + R() * 1.5 } : { a: 0.02, r: 0.12 }, x, y, -3.48); s.box(1.32, 0.05, 0.14, 0.15, x, y + 0.12, -3.45); s.box(0.05, 1.22, 0.14, 0.15, x, y, -3.45); s.box(1.46, 0.09, 0.26, 0.85, x, y - 0.68, -3.4); if (on && R() < 0.75) { const px = x + (R() - 0.5) * 0.7; s.add(sph(0.12, 12, 10), 0.01, M(px, y - 0.05, -3.41, 0, 0, 0, 0.85, 1.1, 0.2)); s.add(sph(0.26, 14, 10), 0.01, M(px, y - 0.5, -3.41, 0, 0, 0, 1, 1.1, 0.12)); } }
    const br = (a, dir, l, r, d) => { const b = a.clone().addScaledVector(dir, l); const m = between(a, b); s.add(cyl(r * 0.68, r, m.len, 6, true), 0.02, m); if (r > 0.02) s.add(BOX, 0.9, M(...a.clone().lerp(b, 0.5).add(V(0, r * 0.7, 0)).toArray(), 0, 0, 0, 0.001, 0.001, 0.001)); if (d) for (let i = 0; i < 3; i++) br(b, dir.clone().add(V((R() - 0.5) * 1.5, R() * 0.55, (R() - 0.5) * 1.3)).normalize(), l * (0.62 + R() * 0.2), r * 0.62, d - 1); };
    br(V(-5.6, 0, 2.6), V(0.05, 1, 0), 2.1, 0.15, 5); br(V(6.9, 0, 1.4), V(-0.06, 1, 0), 1.9, 0.13, 5); s.add(cyl(0.05, 0.07, 4.2, 10), 0.04, M(3.7, 2.1, 1.8)); s.add(sph(0.2, 18, 12), { a: 1, e: 16 }, M(3.7, 4.3, 1.8)); s.add(person({ hi: 1, seed: 7, pose: 'walk', coat: 1, cloth: 0.03 }), 1, M(1.6, 0, 3.3, 0, 2.7, 0)); for (let i = 0; i < 16; i++) s.add(sph(0.1, 8, 6), 0.25, M(1.75 - i * 0.03 + (i % 2) * 0.22, -0.015, 3.8 + i * 0.42, 0, 0, 0, 0.8, 0.3, 1.5));
    for (let i = 0; i < 900; i++) { const z = -3 + R() * 13, y = R() * 10; s.add(FL, { a: 1, e: 0.55 }, M((R() - 0.5) * 20, y, z, 0, 0, 0, 0.018 + R() * 0.02)); }
    return { cam: [0.3, 1.7, 14.6, 0.2, 3.7, -3.5, 36, 0.055, 15], lights: [{ p: [3.7, 4.2, 1.8], t: [3.2, 0, 2.2], ang: 1.2, pen: 0.9, i: 0.8, size: 0.1 }, { p: [-3, 5, -2.6], t: [-1, 0, 4], ang: 0.95, pen: 1, i: 0.32, size: 2 }], dome: { i: 0.045, r: 14 }, bg: 0.012, ex: 0.8, ct: 0.82, vg: 0.45, bloom: 0.3, halo: 0.05 };
  };
  const FL = new T.IcosahedronGeometry(1, 1);
  /* 17 —— 十七次失败，一次成功 */
  S[17] = (s, R) => {
    s.box(20, 0.1, 20, { a: 0.16, r: 0.6 }, 0, -0.05, 0); for (let i = -9; i < 9; i++) s.box(0.012, 0.004, 20, 0.02, i * 0.62, 0.002, 0); const P = [[-0.9, 0.35], [-1.35, -0.2], [-0.45, -0.62], [-1.7, 0.62], [-0.2, 0.9], [-1.0, 1.05], [-2.2, 0.1], [-1.75, -0.9], [-0.95, -1.15], [-2.35, 1.1], [0.4, 1.45], [-2.7, -0.6], [-0.1, -1.4], [-1.5, 1.6]];
    P.forEach(([x, z]) => { const r = 0.19 + R() * 0.07; s.add(crumple(R), 0.82, M(x + 0.1, r * 0.8, z, R() * 6, R() * 6, 0, r)); });
    const bx = -2.55, bz = -1.75; for (let i = 0; i < 30; i++) { const a = (i / 30) * PI * 2; for (const q of [0.35, -0.35]) s.add(tube([[bx + Math.cos(a) * 0.38, 0.02, bz + Math.sin(a) * 0.38], [bx + Math.cos(a + q) * 0.5, 0.95, bz + Math.sin(a + q) * 0.5]], 0.007, 3, 4), { a: 0.3, r: 0.3, m: 0.7 }); } for (const [y, r] of [[0.95, 0.5], [0.5, 0.44], [0.03, 0.38]]) s.add(new T.TorusGeometry(r, 0.014, 6, 40), { a: 0.6, r: 0.3, m: 1 }, M(bx, y, bz, PI / 2)); [[0, 0.2, 0], [0.12, 0.52, 0.08], [-0.12, 0.85, -0.05]].forEach(([x, y, z]) => s.add(crumple(R), 0.8, M(bx + x, y, bz + z, R() * 6, R(), 0, 0.23)));
    const pg = cv(900, 1240, (c, w, h) => { c.fillStyle = '#f6f6f6'; c.fillRect(0, 0, w, h); c.fillStyle = '#0a0a0a'; c.font = '128px Anton'; c.fillText('SRC-1B', 70, 190); c.font = `900 60px ${SERIF}`; c.fillText('第十八次训练', 72, 285); c.fillRect(70, 325, 760, 7); c.lineWidth = 5; c.strokeRect(70, 380, 760, 420); c.lineWidth = 8; c.beginPath(); for (let i = 0; i <= 200; i++) { const x = 74 + i * 3.76, y = 400 + 350 * (1 - Math.exp(-i / 42)) + (R() - 0.5) * 30 * Math.exp(-i / 70); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.fillStyle = '#333'; for (let i = 0; i < 9; i++) c.fillRect(70, 860 + i * 36, 760 * (i % 4 === 3 ? 0.5 : 0.9 + R() * 0.1), 11); });
    s.box(1.34, 0.006, 1.84, 0.8, 1.35, 0.006, -0.1, 0, -0.28); s.tex(pg, 1.32, 1.82, M(1.35, 0.013, -0.1, -PI / 2, 0, 0).premultiply(M(0, 0, 0)).multiply(M(0, 0, 0, 0, 0, -0.28)), { lit: 1 });
    return { cam: [-0.05, 4.7, 4.6, -0.3, 0, 0, 34, 0.09, 6.5], lights: [{ p: [3.4, 4.6, -3.6], t: [0.5, 0, 0], ang: 0.42, pen: 0.35, i: 1.8, size: 0.12 }, { p: [3.4, 4.6, -3.6], t: [0.5, 0, 0], ang: 0.42, pen: 0.35, i: 1.8, size: 0.12 }], dome: { i: 0.045, r: 5 }, ex: 0.5, ct: 0.92, vg: 0.6, bloom: 0.12 };
  };
  /* 18 —— 开放日：光柱与人潮 */
  S[18] = (s, R) => {
    s.box(60, 0.1, 60, { a: 0.42, r: 0.3 }, 0, -0.05, 0); const W = { a: 0.16, r: 0.9 }, wz = -15; const hw = 1.3; for (let i = 0; i <= 5; i++) { const x = (i - 2.5) * 4.4; s.box(4.4 - hw * 2, 16, 0.8, W, x, 8, wz); s.box(0.9, 16, 0.5, { a: 0.26, r: 0.8 }, x, 8, wz + 0.6); }
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 4.4; s.box(hw * 2, 3.6, 0.8, W, x, 1.8, wz); s.box(hw * 2, 3, 0.8, W, x, 14.2, wz); s.box(hw * 2, 9.2, 0.05, { a: 1, e: 1.7 }, x, 8.2, wz - 0.3); for (let k = -1; k <= 1; k++) s.box(0.07, 9.2, 0.1, 0.02, x + k * 0.65, 8.2, wz + 0.1); for (let k = 0; k < 8; k++) s.box(hw * 2, 0.07, 0.1, 0.02, x, 4.2 + k * 1.2, wz + 0.1); const sh = new T.PlaneGeometry(2.4, 17.5); const m = M(x + 2.3, 5.2, wz + 7.6, 0.98 - PI / 2 + 0.0, 0, 0); for (let q = 0; q < 4; q++) s.glass(sh.clone(), M(x + 0.55 * q + 0.8, 5.6 - q * 0.05, wz + 6.6 + q * 0.12, -0.92, 0.0, 0.16 ), { shaft: 1, k: 0.13, p: 0.8 }); void m; }
    for (const q of [-1, 1]) { s.box(0.8, 16, 40, W, q * 12, 8, 2); for (let i = 0; i < 7; i++) s.box(1, 16, 0.9, { a: 0.24 }, q * 11.6, 8, -12 + i * 5); } s.box(26, 0.5, 40, 0.1, 0, 15.8, 2);
    const P = []; let t = 0; while (P.length < 430 && t++ < 20000) { const x = (R() - 0.5) * 21, z = -14 + R() * 19; const d = 0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.4) * Math.cos(z * 0.55); if (R() > d + 0.15) continue; let ok = true; for (const p of P) if (Math.abs(p[0] - x) < 0.5 && Math.abs(p[1] - z) < 0.5) { ok = false; break; } if (ok) P.push([x, z]); } P.forEach(([x, z], i) => s.add(crowd(i % 3 ? 'walk' : 'stand', i, 1), 1, M(x, 0, z, 0, R() * 6.3, 0, 0.95 + R() * 0.12)));
    for (let i = 0; i < 9; i++) { const x = (R() - 0.5) * 17, z = -11 + R() * 13; s.add(rbox(1.5, 0.95, 0.8, 0.02), 0.6, M(x, 0.47, z, 0, R(), 0)); s.box(1.2, 0.7, 0.04, { a: 1, e: 1.7 }, x, 1.5, z, 0, R() - 0.5); }
    const L = []; for (let i = 0; i < 4; i++) L.push({ p: [-6 + i * 4.4 - 4.4, 22, -31], t: [i * 4.4 - 5.2, 0, -5.5], ang: 0.3, pen: 0.3, i: 1.7, size: 0.2, near: 5 });
    return { cam: [-1.5, 7.6, 14.2, 0.2, 4.1, -8, 40, 0.06, 20], lights: L, dome: { i: 0.05, r: 16 }, ex: 0.85, ct: 0.85, vg: 0.6, bloom: 0.3, halo: 0.05 };
  };
  D.scenes = S;
})();
