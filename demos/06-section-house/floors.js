/* 八层小世界。坐标：x∈[-9,9]，z∈[-5.5,5.5]，y=0 为楼板面 */
(function () {
  'use strict';
  const K = window.KIT; if (!K) return;
  const { T, C, FH, Bag, alloc, text, rnd, rr, pick, reseed, NUM, HAN } = K;
  const PI = Math.PI, WH = 3.0;

  /* ================= 家具 ================= */
  const skin = ['#f7f7f3', '#cdd4cf', '#5b6a6a', '#176b61', '#569b8a', '#a9cfc1', '#5b6a6a', '#ff612b', '#e9dabd'];
  function person(b, x, z, o) {
    o = o || {}; const y = o.y || 0, c = o.c || pick(skin), leg = o.leg || (c === '#223033' ? C.G3 : pick([C.INK, C.G3, C.G2, c])), h = o.h || pick([C.BA, C.BA, C.OR2, C.BA2]);
    const q = o.q ? 6 : 10, q2 = o.q ? 5 : 7; const hair = o.hair === undefined ? pick([C.INK, C.INK, C.G3, null, C.BA2]) : o.hair;
    b.at(x, y, z, o.r === undefined ? rr(-3, 3) : o.r, () => {
      b.sw = b.m.elements[13]; b.ph = rnd(); const pose = o.pose || 'stand', L = { l: 0, seg: q2 };
      let up = 0;
      if (pose === 'sit') {
        up = -.36; for (const s of [-1, 1]) { b.cyl(.075, .085, .4, s * .1, .47, .02, leg, { l: 0, seg: q2, rx: PI / 2 }); b.cyl(.075, .06, .47, s * .1, 0, .42, leg, { l: 0, seg: q2 }); b.box(.11, .07, .22, s * .1, 0, .47, C.INK, { l: 0 }); }
      } else if (pose === 'lie') { /* 外部自行旋转 */ }
      else { const st = o.walk ? .2 : .02; for (const s of [-1, 1]) { b.cyl(.09, .06, .82, s * .1, 0, s * st, leg, { l: 0, seg: q2, rx: -s * st * 1.0 }); b.box(.11, .07, .22, s * .1, 0, s * st + .04, C.INK, { l: 0 }); } }
      b.cyl(.2, .155, .62, 0, .8 + up, 0, c, { l: 0, seg: q, fz: .68 }); b.sph(.2, 0, 1.42 + up, 0, c, { l: 0, seg: q, fy: .38 });
      b.cyl(.05, .05, .1, 0, 1.45 + up, 0, h, L); b.sph(.135, 0, 1.64 + up, 0, h, { l: 0, seg: q, fy: 1.12 });
      if (hair) b.sph(.145, 0, 1.68 + up, -.025, hair, { l: 0, seg: q, fy: 1.0 });
      const a = o.arm || (pose === 'sit' ? 'fwd' : pick(['down', 'down', 'one', 'fwd']));
      for (const s of [-1, 1]) {
        const sy = 1.38 + up, sx = s * .23;
        if (a === 'fwd' || (a === 'one' && s > 0)) { b.rod([sx, sy, 0], [sx * 1.05, sy - .3, .08], .048, c); b.rod([sx * 1.05, sy - .3, .08], [sx * .7, sy - .26, .38], .042, h); }
        else if (a === 'up') { b.rod([sx, sy, 0], [sx * 1.4, sy + .28, .04], .048, c); b.rod([sx * 1.4, sy + .28, .04], [sx * 1.3, sy + .56, .04], .042, h); }
        else if (a === 'reach') { b.rod([sx, sy, 0], s > 0 ? [sx * .9, sy - .05, .58] : [sx * 1.2, sy - .55, .02], .046, c); }
        else { b.rod([sx, sy, 0], [sx * 1.25, sy - .56, .02], .046, c); }
      }
      b.sw = null; b.ph = 0;
    }, o.s);
  }
  const sleeper = (b, x, z, r, col) => b.at(x, 0, z, r, () => { b.box(.72, .1, 1.85, 0, 0, 0, col || C.CU2, { l: .4 }); b.sph(.32, 0, .16, .15, col || C.CU2, { l: 0, fz: 1, fy: .45, fx: .95 }); b.box(.42, .12, .3, 0, .1, -.74, C.W); b.sph(.14, 0, .27, -.7, C.BA, { l: 0 }); b.sph(.15, 0, .29, -.76, C.INK, { l: 0, seg: 9 }); b.box(.6, .16, 1.1, 0, .1, .32, col || C.CU2, { l: .3 }); });
  function desk(b, w, d, x, z, o) {
    o = o || {}; const h = o.h || .76, c = o.c || C.BA; b.box(w, .06, d, x, h - .06, z, c, { l: .6 });
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(.05, h - .06, .05, x + i * (w / 2 - .06), 0, z + j * (d / 2 - .06), o.lc || C.G3, { l: 0 });
    if (o.bar) b.box(w - .2, .04, .04, x, .2, z, C.G3, { l: 0 });
  }
  const chair = (b, x, z, r, c) => b.at(x, 0, z, r, () => { b.box(.42, .05, .42, 0, .43, 0, c || C.W2, { l: .4 }); b.box(.42, .42, .05, 0, .52, -.2, c || C.W2, { l: .4 }); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(.035, .43, .035, i * .18, 0, j * .18, C.G3, { l: 0 }); });
  const stool = (b, x, z, c) => { b.cyl(.2, .2, .05, x, .44, z, c || C.BA); b.cyl(.04, .04, .44, x, 0, z, C.G3, { l: 0, seg: 6 }); b.cyl(.17, .17, .03, x, 0, z, C.G3, { l: 0 }); };
  const laptop = (b, x, y, z, r, c) => b.at(x, y, z, r || 0, () => { b.box(.4, .025, .28, 0, 0, 0, C.G1, { l: .4 }); b.box(.4, .28, .02, 0, .02, -.15, C.G3, { l: .4, rx: -.25 }); b.box(.35, .22, .012, 0, .05, -.143, c || C.CU3, { l: 0, rx: -.25, e: .9, ph: rnd() }); });
  const monitor = (b, x, y, z, r, c, w) => b.at(x, y, z, r || 0, () => { w = w || .6; b.box(w, w * .6, .05, 0, .16, 0, C.INK, { l: .3 }); b.box(w - .06, w * .6 - .06, .01, 0, .19, .03, c || C.CU2, { l: 0, e: 1, ph: rnd() }); b.box(.06, .2, .04, 0, 0, -.03, C.G3, { l: 0 }); b.box(.24, .02, .18, 0, 0, 0, C.G3, { l: 0 }); });
  const crt = (b, x, y, z, r, c) => b.at(x, y, z, r || 0, () => { b.box(.56, .46, .3, 0, 0, .1, c || C.BA, { l: .5 }); b.cyl(.2, .34, .3, 0, .23, -.02, c || C.BA, { seg: 4, rx: -PI / 2, ry: 0, l: .4 }); b.box(.44, .32, .02, 0, .09, .25, C.G3, { l: .3 }); b.box(.06, .03, .02, .18, .03, .25, C.OR, { l: 0 }); });
  const carton = (b, x, y, z, s, r) => b.at(x, y, z, r || 0, () => { b.box(s, s * .75, s * .85, 0, 0, 0, C.BA, { l: .5 }); b.box(s + .004, s * .752, s * .14, 0, 0, 0, C.BA2, { l: 0 }); });
  const plant = (b, x, z, s, o) => { s = s || 1; const y = (o && o.y) || 0; b.cyl(.2 * s, .15 * s, .34 * s, x, y, z, (o && o.p) || C.W); for (let i = 0; i < 9; i++) { const a = i * 2.4, t = .25 + .5 * (i / 9), l = .5 * s; b.put(leafT(), x, y + .3 * s, z, .17 * s, l * (1.7 - t), .5 * s, i % 3 ? C.CU2 : C.CU, { ry: a, rx: t, l: 0, ord: 'YXZ' }); } };
  let _leaf; const leafT = () => { if (_leaf) return _leaf; const g = new T.SphereGeometry(1, 6, 5).scale(1, .5, .16).translate(0, .5, 0); return _leaf = { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index.array, e: [] }; };
  const tree = (b, x, y, z, s, c) => { b.cyl(.035 * s, .05 * s, 1.1 * s, x, y, z, C.BA2, { l: 0, seg: 7 }); b.sph(.62 * s, x, y + 1.55 * s, z, c || C.CU3, { l: 0, seg: 28, fy: 1.12 }); b.sph(.4 * s, x + .3 * s, y + 1.2 * s, z + .15 * s, c || C.CU3, { l: 0, seg: 22 }); };
  const shelf = (b, w, h, x, z, r, o) => b.at(x, 0, z, r || 0, () => {
    o = o || {}; const n = o.n || 4; b.box(w, h, .03, 0, 0, -.17, C.W2, { l: .3 }); b.box(.04, h, .36, -w / 2, 0, 0, C.W); b.box(.04, h, .36, w / 2, 0, 0, C.W);
    for (let i = 0; i <= n; i++) b.box(w, .035, .36, 0, i * (h - .035) / n, 0, C.W, { l: .4 });
    for (let i = 0; i < n; i++) { let xx = -w / 2 + .08; const y = i * (h - .035) / n + .035, H = h / n; while (xx < w / 2 - .14) { if (rnd() < .16) { xx += rr(.1, .3); continue; } const t = rr(.04, .09), hh = H * rr(.5, .8); b.box(t, hh, .24, xx + t / 2, y, .02, pick([C.W, C.G1, C.CU2, C.CU3, C.CU, C.BA, C.G2, C.OR]), { l: .2 }); xx += t + .008; } }
  });
  const cable = (b, pts, c, r) => b.tube(pts, r || .025, c || C.OR);
  const stanchions = (b, pts, c) => { pts.forEach((p, i) => { b.cyl(.035, .035, .92, p[0], 0, p[1], C.INK, { l: 0, seg: 8 }); b.cyl(.15, .17, .04, p[0], 0, p[1], C.INK, { l: 0 }); b.sph(.055, p[0], .95, p[1], C.OR, { l: 0, seg: 8 }); if (i) { const q = pts[i - 1]; if (p[2] !== 0) b.tube([[q[0], .86, q[1]], [(p[0] + q[0]) / 2, .66, (p[1] + q[1]) / 2], [p[0], .86, p[1]]], .024, c || C.OR, { n: 10, ten: .5 }); } }); };
  const tripod = (b, x, z, r, h) => b.at(x, 0, z, r || 0, () => { h = h || 1.35; for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.rod([0, h - .15, 0], [Math.cos(a) * .4, 0, Math.sin(a) * .4], .022, C.INK); } b.box(.24, .22, .4, 0, h - .1, 0, C.INK, { l: .3 }); b.cyl(.1, .1, .2, 0, h + .01, .2, C.G3, { rx: PI / 2, l: .3 }); b.sph(.03, .08, h + .14, -.16, C.OR, { l: 0, e: 1, ph: .4 }); });
  const softbox = (b, x, z, r) => b.at(x, 0, z, r, () => { for (let i = 0; i < 3; i++) { const a = i * 2.094; b.rod([0, .5, 0], [Math.cos(a) * .36, 0, Math.sin(a) * .36], .02, C.INK); } b.rod([0, .3, 0], [0, 1.9, 0], .022, C.INK); b.box(.95, .7, .05, 0, 1.6, .2, C.W, { rx: .35, e: .9 }); b.cyl(.5, .14, .24, 0, 1.92, .03, C.INK, { seg: 4, rx: PI / 2 + .35, l: .2 }); });
  const ladder = (b, x, z, r, h) => b.at(x, 0, z, r, () => { h = h || 1.9; for (const s of [-1, 1]) { b.rod([s * .24, 0, .42], [s * .17, h, 0], .03, C.OR); b.rod([s * .24, 0, -.42], [s * .17, h, 0], .026, C.G2); } for (let i = 1; i < 6; i++) { const t = i / 6; b.box(.44 - .12 * t, .03, .1, 0, h * t, .42 * (1 - t), C.OR, { l: .2 }); } b.box(.4, .04, .2, 0, h, 0, C.OR); });
  const ac = (b, x, y, z, bad) => { b.box(1.7, .52, .36, x, y, z, C.W, { l: .8 }); b.box(1.5, .07, .02, x, y + .07, z + .18, C.INK, { l: 0 }); for (let i = 0; i < 9; i++) b.box(.02, .07, .03, x - .7 + i * .175, y + .07, z + .185, C.G1, { l: 0 }); b.sph(.03, x + .7, y + .4, z + .185, bad ? C.OR : C.CU, { l: 0, e: 1, ph: bad ? .7 : 0 }); b.ln(x - .85, y + .2, z + .182, x + .85, y + .2, z + .182, .5); };
  const fanStand = (b, x, z, r) => b.at(x, 0, z, r, () => { b.cyl(.24, .26, .05, 0, 0, 0, C.CU, {}); b.cyl(.03, .03, 1.1, 0, 0, 0, C.G3, { l: 0, seg: 7 }); b.geo(new T.TorusGeometry(.36, .022, 6, 24).translate(0, 1.3, .1), C.CU, { l: 0 }, 0); b.geo(new T.TorusGeometry(.2, .012, 5, 18).translate(0, 1.3, .15), C.CU, { l: 0 }, 0); for (let i = 0; i < 4; i++) b.box(.13, .3, .02, Math.sin(i * PI / 2) * .02, 1.3, .06, C.CU3, { rz: i * PI / 2 + .4, l: 0 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.rod([0, 1.3, .16], [Math.cos(a) * .36, 1.3 + Math.sin(a) * .36, .1], .008, C.CU); } b.cyl(.07, .07, .22, 0, 1.3, -.08, C.CU, { rx: PI / 2, l: 0 }); });
  const sofa = (b, x, z, r, w, c) => b.at(x, 0, z, r, () => { c = c || C.CU2; b.box(w, .3, .8, 0, .1, 0, c); b.box(w, .5, .2, 0, .3, -.36, c); b.box(.2, .42, .8, -w / 2, .1, 0, c); b.box(.2, .42, .8, w / 2, .1, 0, c); const n = Math.round(w / .7); for (let i = 0; i < n; i++) b.box((w - .3) / n - .03, .12, .56, -w / 2 + .15 + (i + .5) * (w - .3) / n, .4, .06, C.CU3, { l: .4 }); });
  const cat = (b, x, y, z, r, c) => b.at(x, y, z, r, () => { b.sph(.16, 0, .13, 0, c, { l: 0, fx: .75, fy: .8, seg: 10 }); b.sph(.09, 0, .27, .14, c, { l: 0, seg: 9 }); for (const s of [-1, 1]) b.cyl(.001, .035, .07, s * .05, .33, .14, c, { l: 0, seg: 4 }); b.tube([[0, .1, -.14], [.1, .06, -.28], [.22, .1, -.26]], .025, c); });
  const bike = (b, x, z, r) => b.at(x, 0, z, r, () => { for (const s of [-1, 1]) { b.geo(new T.TorusGeometry(.36, .025, 6, 26).translate(s * .55, .38, 0), C.INK, { l: 0 }, 0); for (let i = 0; i < 6; i++) { const a = i * PI / 3; b.rod([s * .55, .38, 0], [s * .55 + Math.cos(a) * .35, .38 + Math.sin(a) * .35, 0], .006, C.G2); } } const g = C.CU, R = .026; b.rod([-.55, .38, 0], [-.12, .36, 0], R, g); b.rod([-.12, .36, 0], [-.25, .82, 0], R, g); b.rod([-.55, .38, 0], [-.22, .74, 0], R * .8, g); b.rod([-.12, .36, 0], [.4, .8, 0], R, g); b.rod([-.22, .76, 0], [.38, .84, 0], R, g); b.rod([.55, .38, 0], [.38, .95, 0], R, g); b.rod([.38, .95, -.22], [.38, .95, .22], .02, C.INK); b.box(.26, .05, .12, -.26, .84, 0, C.INK, { l: 0 }); });
  const sign = (b, it, w, h, x, y, z, bg, fg, o) => { b.box(w, h, .06, x, y - h / 2, z, bg, { l: .5, ry: o && o.ry }); b.decal(it, w * .9, h * .9, x, y, z + .031, 'z', fg); };
  const pizza = (b, x, y, z, n) => { for (let i = 0; i < n; i++) b.box(.36, .045, .36, x + rr(-.02, .02), y + i * .047, z, i % 2 ? C.W : C.BA, { l: .4, ry: rr(-.2, .2) }); };
  const cup = (b, x, y, z, c) => b.cyl(.045, .035, .1, x, y, z, c || C.W, { l: 0, seg: 8 });
  /* 那台旧服务器：永远是橙色 */
  function oldServer(b, x, y, z, r, open) {
    b.at(x, y, z, r, () => {
      b.box(.72, 1.35, .86, 0, .1, 0, C.OR, { l: .9 }); for (const i of [-1, 1]) for (const j of [-1, 1]) b.cyl(.06, .06, .1, i * .28, 0, j * .34, C.INK, { l: 0, seg: 8 });
      b.box(.6, .5, .03, 0, .88, .43, C.INK, { l: .3 }); for (let i = 0; i < 4; i++) { b.box(.54, .09, .03, 0, .91 + i * .115, .445, C.G1, { l: .3 }); b.box(.05, .03, .02, .2, .94 + i * .115, .465, C.CU3, { l: 0, e: 1.6, ph: .2 + i * .17 }); }
      for (let i = 0; i < 7; i++) b.box(.54, .025, .02, 0, .2 + i * .07, .435, C.INK, { l: 0 }); b.cyl(.045, .045, .02, .22, .77, .43, C.W, { rx: PI / 2, l: 0, e: 1.4 });
      if (open) { b.box(.02, 1.15, .68, .355, .2, 0, C.INK, { l: .4 }); for (let i = 0; i < 4; i++) b.box(.03, .16, .5, .37, .32 + i * .25, .02, i === 1 ? C.CU : C.CU2, { l: .3 }); b.box(.035, .08, .08, .38, .62, -.1, C.W, { l: 0 }); b.box(.035, .08, .08, .38, .87, .1, C.OR2, { l: 0 }); b.box(.04, 1.25, .8, .95, 0, .45, C.OR, { rz: .2, ry: .5, l: .8 }); }
    });
  }

  /* ================= 墙体 ================= */
  function shapeWall(u0, u1, h, holes) {
    const s = new T.Shape(); s.moveTo(u0, 0); s.lineTo(u1, 0); s.lineTo(u1, h); s.lineTo(u0, h); s.closePath();
    for (const o of holes || []) { const p = new T.Path(); p.moveTo(o[0], o[2]); p.lineTo(o[0], o[3]); p.lineTo(o[1], o[3]); p.lineTo(o[1], o[2]); p.closePath(); s.holes.push(p); }
    return s;
  }
  function backWall(b, holes, col, x1) {
    x1 = x1 || 9; const g = new T.ExtrudeGeometry(shapeWall(-9, x1, WH, holes), { depth: .24, bevelEnabled: false }).translate(0, 0, -5.74);
    b.geo(g, col || C.W, { l: .8, cut: (p, n) => n.y > .5 && p.y > WH - .01 || n.x > .5 && p.x > x1 - .01 });
    for (const o of holes || []) winFrame(b, (o[0] + o[1]) / 2, o[2], o[1] - o[0], o[3] - o[2], -5.62, 0, o[4]);
  }
  function sideWall(b, holes, col) {
    const g = new T.ExtrudeGeometry(shapeWall(-5.74, 5.5, WH, holes), { depth: .24, bevelEnabled: false }).rotateY(-PI / 2).translate(-9, 0, 0);
    b.geo(g, col || C.W, { l: .8, cut: (p, n) => n.y > .5 && p.y > WH - .01 || n.z > .5 && p.z > 5.49 });
    for (const o of holes || []) winFrame(b, -9.12, o[2], o[1] - o[0], o[3] - o[2], (o[0] + o[1]) / 2, PI / 2, o[4]);
  }
  function winFrame(b, x, y, w, h, z, r, n) {
    if (n === 0) return; n = n || 2;
    b.at(x, y, z, r, () => { for (let i = 0; i <= n; i++) b.box(.05, h, .08, -w / 2 + .025 + i * (w - .05) / n, 0, 0, C.G2, { l: .3 }); for (const j of [0, 1]) b.box(w, .05, .08, 0, j * (h - .05), 0, C.G2, { l: .3 }); if (h > 1.4) b.box(w, .04, .07, 0, h * .68, 0, C.G2, { l: .3 }); b.glass(w, h, .01, 0, 0, 0, { l: 0, a: .22 }); });
  }
  function slab(b, x1, o) {
    o = o || {}; x1 = x1 || 9;
    b.box(x1 + 9.24, .3, 11.24, (x1 - 9.24) / 2, -.3, -.12, o.c || C.W, { l: .95, cut: (p, n) => n.z > .5 });
    b.box(18.6, .07, .1, 0, -.02, 5.55, C.W, { l: .5 });
  }
  const floorLines = (b, x0, x1, z0, z1, sx, sz, a) => { for (let x = x0; x <= x1 + .01; x += sx) b.ln(x, .008, z0, x, .008, z1, a || .16); for (let z = z0; z <= z1 + .01; z += sz) b.ln(x0, .008, z, x1, .008, z, a || .16); };
  const planks = (b, x0, x1, z0, z1, w, a) => { let k = 0; for (let z = z0; z <= z1; z += w) { b.ln(x0, .008, z, x1, .008, z, a || .18); for (let x = x0 + (k % 3) * 1.1 + .6; x < x1; x += 3.3) b.ln(x, .008, z, x, .008, Math.min(z1, z + w), a || .18); k++; } };
  function railing(b, pts, h) {
    h = h || .95; for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], c = pts[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / .28));
      b.rod([a[0], h, a[1]], [c[0], h, c[1]], .03, C.G3); b.rod([a[0], .1, a[1]], [c[0], .1, c[1]], .015, C.G3);
      for (let j = 0; j <= n; j++) { const t = j / n; b.box(.022, h, .022, a[0] + (c[0] - a[0]) * t, 0, a[1] + (c[1] - a[1]) * t, C.G3, { l: 0 }); }
    }
  }
  const terrace = (b, x1, o) => { railing(b, [[9.1, -5.6], [x1 - .1, -5.6], [x1 - .1, 5.4], [9.1, 5.4]]); o && o(b); };

  /* ================= 图集素材 ================= */
  const yr = y => text(String(y), 470, 230, NUM, 270);
  const board = (key, w, h, f) => alloc(key, w, h, f);

  const F = [];
  const tri = (v) => v;

  /* ---------- 1F · 2019 七个人与一台旧服务器 ---------- */
  F[0] = b => {
    reseed(11); slab(b); planks(b, -9, 9, -5.5, 5.5, .55);
    backWall(b, [[-6.9, -4.9, .9, 2.5, 3], [-2.2, -.2, .9, 2.5, 3], [5.9, 7.9, .9, 2.5, 3]]);
    sideWall(b, [[-4.4, -2.4, .9, 2.5, 3], [-.4, 1.6, .9, 2.5, 3], [3.3, 4.5, 0, 2.3, 0]]);
    b.at(-9.1, 0, 3.32, -.55, () => { b.box(.07, 2.25, 1.15, 0, 0, .58, C.CU, { l: .8 }); b.sph(.05, .06, 1.05, 1.0, C.W, { l: 0 }); });
    b.decal(text('304', 200, 110, NUM, 120), .95, .52, -9, 1.75, 2.45, 'x', C.CU);
    for (const x of [-5.9, -1.2, 6.9]) { for (let i = 0; i < 12; i++) b.box(.09, .56, .13, x - .8 + i * .145, .14, -5.36, C.W, { l: .35 }); b.box(1.8, .05, .16, x, .72, -5.36, C.W, { l: .3 }); }
    // 黑板
    b.box(3.4, 1.35, .07, 2.9, .95, -5.46, C.CU, { l: .8 }); b.box(3.5, .06, .16, 2.9, .9, -5.42, C.BA, { l: .4 });
    b.decal(board('bb', 500, 200, (c, w, h) => {
      c.lineWidth = 2.5; const L = [3, 4, 4, 2], P = L.map((n, i) => [...Array(n)].map((_, j) => [40 + i * 62, h / 2 + (j - (n - 1) / 2) * 42]));
      c.globalAlpha = .75; for (let i = 0; i < 3; i++) for (const p of P[i]) for (const q of P[i + 1]) { c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.lineWidth = 1.1; c.stroke(); } c.globalAlpha = 1;
      for (const l of P) for (const p of l) { c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.fill(); }
      c.font = '700 36px "Noto Sans SC"'; c.fillText('Σ wx > θ ?', 370, 52); c.lineWidth = 3; c.beginPath(); c.moveTo(270, 170); c.lineTo(480, 170); c.moveTo(270, 170); c.lineTo(270, 95); c.stroke(); c.beginPath(); c.moveTo(270, 165); c.lineTo(370, 165); c.lineTo(370, 108); c.lineTo(478, 108); c.lineWidth = 5; c.stroke();
    }), 3.2, 1.25, 2.9, 1.63, -5.42, 'z', C.W);
    // 中央：旧服务器 + 七个人
    b.box(5.4, .02, 4.4, .2, 0, .6, C.CU3, { l: .4 }); b.box(5.1, .024, 4.1, .2, 0, .6, C.W2, { l: .2 });
    desk(b, 1.9, 1.15, .1, .4, { h: .5 }); oldServer(b, -.15, .5, .4, .25, true); laptop(b, .68, .5, .74, .5); b.box(.3, .1, .16, .7, .5, .2, C.INK, { l: 0 });
    cable(b, [[-.3, .7, -.05], [-.7, .1, -.9], [-2.2, .03, -1.6], [-3.6, .03, -3.2], [-3.4, .3, -5.3]], C.OR); cable(b, [[.5, .55, .1], [1.6, .03, -.5], [2.6, .03, -2.2], [2.4, .75, -4.2]], C.INK, .02);
    const seven = [[-1.55, .5, 1.6, 'stand', 'fwd', C.CU], [-1.0, 2.0, 2.6, 'stand', 'one', C.W], [.35, 2.25, 3.25, 'sit', 'fwd', C.G3], [1.55, 1.7, 3.9, 'stand', 'fwd', C.CU3], [2.15, .3, 4.65, 'stand', 'one', C.CU2], [1.2, -1.15, 5.7, 'stand', 'down', C.G1], [-.8, -1.2, .5, 'stand', 'reach', C.INK]];
    for (const p of seven) { if (p[3] === 'sit') stool(b, p[0], p[1]); person(b, p[0], p[1], { r: p[2], pose: p[3], arm: p[4], c: p[5] }); }
    // 报废堆
    b.at(-6.6, 0, -3.3, 0, () => { b.box(2.8, .1, 2.4, 0, 0, 0, C.BA2, { l: .5 }); for (let i = 0; i < 5; i++) b.box(.16, .1, 2.4, -1.2 + i * .6, .1, 0, C.BA, { l: .3 }); let k = [[-.85, .2, -.6, .2], [-.1, .2, -.7, -.3], [.75, .2, -.5, .5], [-.7, .2, .4, -.2], [.2, .2, .35, .7], [.95, .2, .45, -.4], [-.45, .68, -.45, .6], [.4, .68, -.35, -.5], [-.1, .68, .3, .1], [0, 1.15, -.25, .9]]; k.forEach((p, i) => i % 3 === 1 ? b.at(p[0], p[1], p[2], p[3], () => { b.box(.36, .48, .6, 0, 0, 0, pick([C.W, C.G1, C.BA]), { l: .6 }); b.box(.28, .06, .01, 0, .36, .305, C.G3, { l: 0 }); b.box(.28, .06, .01, 0, .27, .305, C.G3, { l: 0 }); }) : crt(b, ...p, pick([C.BA, C.W, C.G1]))); for (let i = 0; i < 5; i++) b.box(.55, .04, .2, rr(-1.3, 1.3), .2 + i * .02, rr(.7, 1.1), pick([C.W, C.G1]), { ry: rr(-1, 1), l: .4 }); });
    sign(b, text('报废', 180, 90, HAN, 76), .95, .46, -5.0, 1.15, -2.0, C.OR, C.INK); b.box(.05, .95, .05, -5.0, 0, -2.0, C.INK, { l: 0 });
    // 靠窗工作台
    desk(b, 3.9, .85, 3.0, -4.7, { h: .85, c: C.BA }); b.box(.55, .3, .4, 1.5, .85, -4.75, C.W); b.box(.24, .2, .01, 1.4, .9, -4.545, C.CU2, { l: 0, e: 1, ph: .6 }); for (let i = 0; i < 3; i++) b.cyl(.025, .025, .03, 1.62 + i * .06, .95, -4.55, C.INK, { rx: PI / 2, l: 0 }); crt(b, 2.6, .85, -4.75, -.2, C.W); b.box(.5, .32, .36, 3.6, .85, -4.75, C.CU2); b.box(.5, .32, .36, 4.2, .85, -4.75, C.CU3); b.rod([3.2, .85, -4.9], [3.3, 1.35, -4.85], .02, C.INK); b.rod([3.3, 1.35, -4.85], [3.1, 1.5, -4.55], .02, C.INK); b.cyl(.03, .12, .13, 3.1, 1.4, -4.55, C.OR, { l: .2 }); stool(b, 2.2, -3.8); stool(b, 3.4, -3.75);
    shelf(b, 1.7, 2.3, 8.55, -3.9, -PI / 2 + PI, { n: 5 });
    // 右侧长桌
    desk(b, 1.3, 3.6, 7.3, 1.4, { h: .78, c: C.BA }); laptop(b, 7.1, .78, .3, -1.4); laptop(b, 7.4, .78, 2.4, 1.5, C.OR2); pizza(b, 7.4, .78, 1.3, 3); cup(b, 7.0, .78, 1.6); cup(b, 7.1, .78, 1.0, C.CU); chair(b, 6.2, .4, 1.5); chair(b, 6.2, 2.4, 1.6); chair(b, 8.4, 2.4, -1.5);
    // 杂物
    sofa(b, -7.9, .6, PI / 2, 2.1, C.G2); b.cyl(.4, .4, .05, -6.4, .38, .7, C.BA); b.cyl(.04, .04, .38, -6.4, 0, .7, C.G3, { l: 0 }); cup(b, -6.5, .43, .6, C.OR); pizza(b, -6.3, .43, .8, 2);
    bike(b, -7.0, 4.3, .12); carton(b, -4.7, 0, 4.4, .9, .1); carton(b, -4.75, .675, 4.4, .7, -.2); carton(b, -3.7, 0, 4.6, .7, .4); fanStand(b, -3.7, -1.7, 1.0); plant(b, 8.4, 4.7, 1.3); cat(b, 4.6, .0, 2.9, -.8, C.OR); b.cyl(.16, .19, .34, 4.3, 0, -3.6, C.CU2); b.rod([4.3, .2, -3.6], [4.6, 1.5, -3.9], .02, C.BA2);
    b.decal(yr(2019), 3.3, 1.55, 4.0, 0, 4.45, 'floor', C.CU);
  };

  /* ---------- 2F · 2020 线上读论文 ---------- */
  F[1] = b => {
    reseed(22); slab(b, 10.9); planks(b, -9, 9, -5.5, 5.5, .5);
    terrace(b, 10.9, () => { plant(b, 10.2, 4.6, 1.5); plant(b, 10.2, 3.4, 1.1); chair(b, 10, .4, -1.2, C.OR); });
    backWall(b, []); sideWall(b, [[-4.6, -1.6, .8, 2.5, 3], [1.0, 4.4, .8, 2.5, 3]]);
    // 400 名观众
    b.box(13.2, 2.7, .1, -.9, .22, -5.44, C.INK, { l: .8 });
    for (let i = 0; i < 40; i++) for (let j = 0; j < 10; j++) {
      const x = -7.31 + i * .3287, y = .32 + j * .254, r = rnd(), c = r < .035 ? C.OR : pick([C.W, C.W2, C.CU3, C.CU3, C.CU2, C.CU, C.G1, C.G2]);
      const ph = rnd() < .5 ? 0 : rnd(); b.box(.29, .215, .04, x, y, -5.37, c, { l: 0, e: .85, ph }); const h = c === C.W || c === C.W2 || c === C.CU3 || c === C.G1 ? C.G3 : C.W;
      b.sph(.05, x, y + .125, -5.345, h, { l: 0, seg: 6 }); b.sph(.09, x, y + .015, -5.345, h, { l: 0, seg: 6, fy: .6 });
    }
    // 直播台
    b.box(5.4, .16, 3.6, -3.4, 0, -.7, C.W, { l: .9 }); b.box(5.4, .03, .05, -3.4, .06, 1.12, C.OR, { l: 0, e: 1.2 });
    b.at(-4.6, .16, -1.7, .35, () => { b.box(2.5, 1.5, .06, 0, .75, 0, C.W, { l: .9 }); for (const s of [-1, 1]) { b.box(.05, 2.1, .05, s * 1.22, .1, 0, C.G3, { l: 0 }); b.box(.06, .06, .7, s * 1.22, .05, 0, C.G3, { l: 0 }); } b.decal(board('tf', 400, 240, (c, w, h) => { c.lineWidth = 4; const B = (x, y, W, H, t) => { c.strokeRect(x, y, W, H); c.font = '700 19px "Noto Sans SC"'; c.fillText(t, x + W / 2, y + H / 2 + 1); }; for (const k of [40, 220]) { B(k, 168, 140, 34, 'Attention'); B(k, 100, 140, 34, 'Feed Fwd'); c.fillRect(k, 72, 140, 10); c.fillRect(k, 142, 140, 8); c.beginPath(); c.moveTo(k + 70, 236); c.lineTo(k + 70, 206); c.moveTo(k + 70, 66); c.lineTo(k + 70, 30); c.lineTo(k + 60, 42); c.moveTo(k + 70, 30); c.lineTo(k + 80, 42); c.stroke(); c.strokeRect(k - 14, 56, 168, 156); } c.beginPath(); c.moveTo(194, 80); c.lineTo(208, 80); c.stroke(); }), 2.3, 1.38, 0, 1.5, .035, 'z', C.CU); });
    b.at(0, .16, 0, 0, () => { person(b, -3.3, -1.0, { r: .5, c: C.OR, arm: 'reach', leg: C.INK, hair: C.INK }); desk(b, 1.5, .7, -2.0, -.3, { h: .78, c: C.BA }); laptop(b, -2.0, .78, -.3, PI + .2); cup(b, -1.5, .78, -.2, C.OR); b.rod([-2.5, .78, -.2], [-2.6, 1.25, -.15], .015, C.INK); b.sph(.06, -2.62, 1.3, -.14, C.INK, { l: 0 }); });
    tripod(b, -2.0, 2.6, PI + .25, 1.5); softbox(b, -5.7, 1.0, 2.5); softbox(b, -.1, 1.2, -2.5); person(b, -1.55, 3.2, { r: PI + .2, c: C.G3, arm: 'fwd' });
    b.at(-3.7, 0, 2.7, PI, () => { b.rod([0, 0, 0], [0, 1.5, 0], .025, C.INK); b.geo(new T.TorusGeometry(.38, .05, 8, 30).translate(0, 1.75, 0), C.W, { l: 0, e: 1.6 }, 0); b.cyl(.2, .22, .04, 0, 0, 0, C.INK, { l: 0 }); });
    cable(b, [[-2.0, .1, 2.7], [-1, .03, 3.4], [.8, .03, 3.0], [2.2, .03, 1.4], [3.0, .6, .6]], C.OR); cable(b, [[-.1, .05, 1.2], [.6, .03, 1.0], [1.8, .03, .2], [3.2, .5, -.2]], C.INK, .02);
    // 导播台
    b.at(4.3, 0, .3, 0, () => { desk(b, 3.4, 1.0, 0, 0, { h: .8, c: C.BA }); for (let i = -1; i < 2; i++) monitor(b, i * .85, .8, -.3, -i * .25, [C.CU2, C.OR2, C.CU3][i + 1], .76); b.box(1.2, .1, .4, 0, .8, .25, C.INK, { l: .5, rx: .12 }); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) b.box(.05, .03, .05, -.5 + i * .125, .9 - (j - 1) * .013, .13 + j * .11, j === 2 && i % 4 === 1 ? C.OR : pick([C.CU3, C.W, C.G2]), { l: 0, e: .6, ph: rnd() }); chair(b, -.4, 1.0, PI, C.CU); person(b, -.4, .95, { pose: 'sit', r: PI, c: C.CU }); chair(b, .9, 1.1, PI + .3, C.CU); person(b, .9, 1.05, { pose: 'sit', r: PI + .3, c: C.W, hair: C.BA2 }); });
    // 30 周论文
    b.at(5.2, 0, 3.55, 0, () => { desk(b, 6.0, .95, 0, 0, { h: .7, c: C.W, bar: 1 }); for (let i = 0; i < 30; i++) { const x = -2.7 + (i % 15) * .386, z = i < 15 ? -.22 : .22, n = 1 + (i * 7 % 4); for (let k = 0; k < n; k++) b.box(.26, .025, .35, x, .7 + k * .026, z, k === n - 1 && i % 7 === 3 ? C.OR2 : C.W, { ry: rr(-.12, .12), l: k === n - 1 ? .6 : .2 }); for (let k = 0; k < 4; k++) b.ln(x - .08, .7 + n * .026 + .004, z - .1 + k * .06, x + (k === 3 ? 0 : .08), .7 + n * .026 + .004, z - .1 + k * .06, .35); } });
    // 居家的一角
    b.box(3.4, .025, 2.6, 7.2, 0, -3.2, C.CU3, { l: .4 }); sofa(b, 7.5, -4.4, 0, 2.3); person(b, 7.2, -4.35, { pose: 'sit', r: 0, c: C.BA, leg: C.CU3 }); laptop(b, 7.2, .52, -3.98, PI); cat(b, 8.1, .52, -4.3, .4, C.INK); b.cyl(.42, .42, .05, 7.4, .4, -2.9, C.W); b.cyl(.05, .05, .4, 7.4, 0, -2.9, C.G3, { l: 0 }); cup(b, 7.3, .45, -2.8, C.OR); b.cyl(.03, .03, 1.6, 8.85, 0, -4.9, C.INK, { l: 0, seg: 8 }); b.cyl(.16, .3, .34, 8.85, 1.5, -4.9, C.W, { e: 1 });
    // 吸音棉
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) b.cyl(.001, .21, .13, -9, .55 + j * .3, -.95 + i * .3 + .1, (i + j) % 2 ? C.CU2 : C.CU3, { seg: 4, rz: -PI / 2, l: .2 });
    shelf(b, 1.6, 1.4, -7.3, -4.7, .2, { n: 3 }); plant(b, -8.3, 4.6, 1.5); for (let i = 0; i < 4; i++) carton(b, -7.2 + i * .1, i * .3, 4.6, .55 - i * .04, i * .4);
    b.decal(yr(2020), 3.3, 1.55, -6.0, 0, 3.65, 'floor', C.CU);
  };

  /* ---------- 3F · 2021 黑客松 ---------- */
  F[2] = b => {
    reseed(33); slab(b); floorLines(b, -9, 9, -5.5, 5.5, 1.5, 1.375);
    backWall(b, [[-8.4, -6.4, .3, 2.6, 2], [6.4, 8.4, .3, 2.6, 2]]); sideWall(b, [[-4.8, -.8, 1.2, 2.5, 4], [.4, 4.4, 1.2, 2.5, 4]]);
    // 倒计时屏
    b.box(3.6, 1.1, .12, 0, 1.6, -5.42, C.INK, { l: .9 }); b.decal(text('24:00:00', 420, 120, NUM, 130), 3.2, .9, 0, 2.15, -5.355, 'z', C.OR);
    ac(b, -4.2, 2.1, -5.3, true); ac(b, 4.3, 2.1, -5.3, true);
    ladder(b, 4.3, -4.35, PI / 2, 1.5); b.at(4.3, 1.02, -4.42, 0, () => person(b, 0, 0, { r: PI, c: C.OR, arm: 'up', leg: C.INK })); person(b, 5.4, -4.3, { r: -1.9, c: C.CU3, arm: 'fwd' });
    b.box(1.3, .5, .02, 4.3, 1.62, -5.0, C.W, { rx: .5, l: .7 });
    b.cyl(.2, .15, .3, -4.2, 0, -4.9, C.CU, {}); for (let i = 0; i < 5; i++) b.sph(.03, -4.2 + (i % 2) * .05, .5 + i * .34, -5.05, C.CU2, { l: 0, seg: 6, fy: 1.7 }); b.cyl(.3, .3, .01, -4.0, .005, -4.6, C.CU3, { l: .3 });
    fanStand(b, -2.6, -4.4, .5); fanStand(b, 2.5, -4.4, -.4); fanStand(b, -8.2, .9, 1.5);
    // 18 张桌
    let n = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      n++; const x = -6.9 + i * 2.72 + (j % 2) * .12, z = -2.5 + j * 2.45, k = n;
      b.at(x, 0, z, 0, () => {
        desk(b, 1.75, .92, 0, 0, { c: i % 2 === j % 2 ? C.BA : C.W, h: .76 });
        b.box(.02, .42, .02, -.78, .76, -.36, C.INK, { l: 0 }); b.box(.34, .22, .02, -.62, 1.12, -.36, k === 7 ? C.OR : C.CU, { l: .3 }); b.decal(text(String(k).padStart(2, '0'), 70, 50, NUM, 56), .28, .19, -.62, 1.23, -.345, 'z', C.W);
        const np = [2, 3, 2, 3, 3, 2][(i + j) % 6]; laptop(b, -.35, .76, .12, PI + .1); laptop(b, .4, .76, .1, PI - .15, pick([C.OR2, C.CU3, C.CU2])); if (np > 2) laptop(b, .1, .76, -.24, .05, C.CU3);
        chair(b, -.38, .82, PI, C.G1); person(b, -.38, .74, { pose: 'sit', r: PI }); chair(b, .42, .84, PI, C.G1); if (!(k === 11 || k === 16)) person(b, .42, .76, { pose: 'sit', r: PI - .2 }); if (np > 2) person(b, .1, -.8, { r: rr(-.3, .3), arm: 'fwd' });
        const r = rnd(); if (r < .33) pizza(b, .68, .76, -.2, 2 + (n % 4)); else for (let q = 0; q < 4; q++) b.cyl(.04, .04, .14, .55 + q % 2 * .11, .76, -.32 + (q >> 1) * .11, q % 3 ? C.CU2 : C.OR, { l: 0, seg: 8 });
        if (n % 5 === 0) { b.box(.3, .3, .3, -.1, .76, -.3, C.W); b.sph(.06, -.1, 1.12, -.3, C.OR, { l: 0 }); }
      });
      if (i < 5) cable(b, [[x + .9, .02, z + .2], [x + 1.36, .02, z + .32], [x + 1.8, .02, z + .18]], C.OR, .022);
    }
    cable(b, [[-7.8, .02, -2.3], [-8.5, .02, -1.2], [-8.4, .02, 2], [-7.8, .02, 2.6]], C.OR, .022); sleeper(b, 8.35, -1.1, .05, C.CU2); sleeper(b, 8.4, 1.5, -.08, C.OR2);
    for (let i = 0; i < 9; i++) b.cyl(.045, .045, .15, 8.1 + (i % 3) * .1, 0 + (i / 3 | 0) * .15, 4.5, C.CU, { l: 0, seg: 8 }); plant(b, -8.4, 4.8, 1.1);
    b.decal(yr(2021), 2.9, 1.35, -5.9, 0, 4.75, 'floor', C.CU);
  };

  /* ---------- 4F · 2022 走出校园 ---------- */
  F[3] = b => {
    reseed(44); slab(b, 12.2); floorLines(b, -9, 9, -5.5, 5.5, 2.25, 2.2, .14);
    terrace(b, 12.2, () => { tree(b, 10.9, .3, 3.6, 1.35, C.CU2); b.box(1.3, .4, 1.3, 10.9, 0, 3.6, C.W); tree(b, 10.8, .3, -3.7, 1.15, C.CU3); b.box(1.3, .4, 1.3, 10.8, 0, -3.7, C.W); b.box(.5, .42, 2.2, 10.7, 0, 0, C.BA); person(b, 10.75, .3, { pose: 'sit', r: PI / 2, c: C.OR2 }); });
    backWall(b, []); sideWall(b, [[-4.8, 4.6, .5, 2.7, 6]]);
    b.decal(text('握手', 420, 220, HAN, 205), 4.3, 2.2, -4.9, 1.62, -5.5, 'z', C.CU);
    // 展板浮雕
    const fr = (x, w, f) => { b.box(w, 1.7, .1, x, .85, -5.45, C.W, { l: .9 }); b.box(w - .16, 1.54, .02, x, .93, -5.395, C.W2, { l: .5 }); f(x); };
    fr(-.6, 2.4, x => { for (let i = 0; i < 6; i++) b.geo(new T.TorusGeometry(.12 + i * .11, .022, 5, 40, PI).translate(x, 1.12, -5.36), i === 3 ? C.OR : C.CU, { l: 0 }, 0); });
    fr(2.2, 2.0, x => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.box(.24, .24, .04 + ((i * 3 + j * 5) % 5) * .05, x - .66 + i * .33, 1.05 + j * .33, -5.37, (i + j) % 4 ? C.W : C.CU2, { l: .4 }); });
    // 隔墙 + 奖项
    b.at(5.1, 0, -3.1, 0, () => { b.box(.18, 2.5, 4.6, 0, 0, 0, C.W, { l: .9, cut: (p, n) => n.y > .5 }); });
    b.at(7.1, 0, -3.0, 0, () => { b.cyl(.55, .55, .2, 0, 0, 0, C.W2); b.cyl(.34, .34, .95, 0, .2, 0, C.CU, { seg: 24 }); b.cyl(.2, .22, .06, 0, 1.15, 0, C.INK, { l: .2 }); b.cyl(.3, .07, .42, 0, 1.34, 0, C.OR, { seg: 20, l: .4 }); b.cyl(.04, .04, .16, 0, 1.2, 0, C.OR, { l: 0 }); for (const s of [-1, 1]) b.geo(new T.TorusGeometry(.13, .025, 6, 16).translate(s * .3, 1.56, 0), C.OR, { l: 0 }, 0); });
    sign(b, text('最佳交互奖', 330, 70, HAN, 58), 1.9, .42, 7.1, 2.1, -5.44, C.CU, C.W); person(b, 7.5, -1.5, { r: 3.3, c: C.W, arm: 'up' }); person(b, 6.5, -1.7, { r: 2.9, c: C.CU2, arm: 'fwd' }); person(b, 8.3, -2.1, { r: -2.2, c: C.G3 });
    // 主角：握手（机械臂另外动画）
    b.cyl(1.7, 1.75, .22, -1.2, 0, .3, C.W, { seg: 48 }); b.cyl(1.72, 1.72, .03, -1.2, .1, .3, C.OR, { seg: 48, l: 0, e: 1.1 }); b.cyl(.62, .7, .25, -1.2, .22, .3, C.INK, { seg: 24 });
    const pts = []; for (let i = 0; i <= 9; i++) { const a = PI * .62 + i / 9 * PI * 1.62; pts.push([-1.2 + Math.cos(a) * 2.7, .3 + Math.sin(a) * 2.35]); } stanchions(b, pts);
    person(b, .72, 1.75, { r: -2.35, c: C.CU, arm: 'reach', leg: C.INK }); // 握手的人
    [[1.9, 2.6, -2.5], [2.6, 2.2, -2.4], [2.9, 3.0, -2.6], [3.6, 2.6, -2.3], [4.2, 3.3, -2.0]].forEach(p => person(b, p[0], p[1], { r: p[2] })); person(b, 3.3, 3.5, { r: -2.4, s: .68, c: C.OR, hair: C.INK });
    [[-4.6, .2, 1.5], [-4.3, 1.4, 1.9], [-4.4, -1.2, 1.1], [-1.4, -3.1, .1], [-.3, -3.2, -.2]].forEach(p => person(b, p[0], p[1], { r: p[2] }));
    // 运输箱
    const crate = (x, z, w, h, d, r) => b.at(x, 0, z, r, () => { b.box(w, h, d, 0, .1, 0, C.BA, { l: .8 }); for (const s of [-1, 1]) { b.box(.12, h, d + .05, s * (w / 2 - .06), .1, 0, C.BA2, { l: .4 }); b.box(w + .03, .12, d + .05, 0, s > 0 ? h - .02 : .1, 0, C.BA2, { l: .4 }); b.box(.12, .1, d, s * w * .35, 0, 0, C.BA2, { l: 0 }); } b.decal(board('up', 100, 100, (c) => { c.lineWidth = 9; for (const x of [30, 70]) { c.beginPath(); c.moveTo(x, 74); c.lineTo(x, 22); c.moveTo(x - 14, 38); c.lineTo(x, 20); c.lineTo(x + 14, 38); c.stroke(); } c.fillRect(12, 80, 76, 9); }), h * .5, h * .5, 0, h * .55 + .1, d / 2 + .028, 'z', C.OR); });
    crate(-7.6, -3.6, 1.6, 1.4, 1.2, .1); crate(-7.4, -1.9, 1.1, .8, .9, -.2); crate(-7.8, 3.9, 1.5, 1.1, 1.1, .25);
    // 咨询台
    b.at(6.6, 0, 2.6, 0, () => { b.box(2.6, .95, .6, 0, 0, 0, C.CU, { l: .9 }); b.box(2.8, .06, .8, 0, .95, 0, C.W, {}); monitor(b, .7, 1.0, 0, PI, C.CU3, .5); for (let i = 0; i < 5; i++) b.box(.2, .1 + i * .02, .28, -.9 + i * .26, 1.01, .1, i % 2 ? C.OR2 : C.W, { l: .3 }); person(b, .2, -.7, { r: .1, c: C.CU, arm: 'fwd' }); person(b, -.5, .9, { r: 3.0 }); person(b, .5, 1.0, { r: 3.3, c: C.BA }); });
    b.box(2.2, .4, .5, -2.4, 0, -4.2, C.BA); plant(b, 4.4, -4.8, 1.4);
    b.decal(yr(2022), 3.3, 1.55, -4.2, 0, 4.4, 'floor', C.CU);
  };

  /* ---------- 5F · 2023 算力小屋 ---------- */
  const rackX = i => -6.75 + i * 1.72, RZ = -4.0;
  F[4] = b => {
    reseed(55); slab(b); floorLines(b, -9, 7.6, -5.5, -.6, .69, .7, .26); planks(b, -9, 9, -.5, 5.5, .5);
    backWall(b, [], C.W2); sideWall(b, [[1.2, 4.4, .9, 2.5, 3]]);
    b.box(16.4, .06, 4.9, -.7, 0, -3.05, C.W2, { l: .5 });
    for (let i = 0; i < 8; i++) {
      const x = rackX(i); b.at(x, .06, RZ, 0, () => {
        b.box(1.46, 2.45, 1.0, 0, 0, -.1, C.G3, { l: .9 }); b.box(1.32, 2.3, .04, 0, .08, .4, C.INK, { l: .3 });
        b.box(1.12, 1.98, .26, 0, .2, .5, C.CU, { l: 1 }); b.box(.1, 1.98, .28, -.5, .2, .5, C.CU2, { l: .4 }); b.box(.06, 1.7, .04, .5, .34, .63, C.OR, { l: 0, e: 1.4, ph: 0 });
        for (let k = 0; k < 3; k++) { b.cyl(.285, .285, .02, -.02, .52 + k * .64, .625, C.INK, { rx: PI / 2, seg: 24, l: .5 }); b.geo(new T.TorusGeometry(.285, .028, 6, 28).translate(-.02, .52 + k * .64, .645), C.CU3, { l: 0 }, 0); }
        for (let k = 0; k < 6; k++) b.box(.09, .035, .02, -.45 + k * .18, 2.28, .43, k % 3 ? C.CU3 : C.OR, { l: 0, e: 1.5, ph: rnd() });
      });
      cable(b, [[x - .3, 2.5, RZ - .1], [x - .32, 2.62, RZ - .1], [x - .5, 2.78, RZ - .25]], C.OR, .04); cable(b, [[x + .2, 2.5, RZ - .1], [x + .22, 2.65, RZ - .1], [x, 2.8, RZ + .02]], C.CU, .04);
    }
    for (const z of [-.45, .22]) b.box(14.6, .05, .04, -.7, 2.76, RZ + z, C.G2, { l: .5 }); for (let i = 0; i < 34; i++) b.box(.04, .03, .67, -7.9 + i * .435, 2.74, RZ - .115, C.G2, { l: .25 });
    for (let k = 0; k < 4; k++) cable(b, [[-7.9, 2.8, RZ - .3 + k * .12], [-3, 2.8 + (k % 2) * .02, RZ - .28 + k * .12], [2, 2.8, RZ - .3 + k * .12], [6.4, 2.8, RZ - .3 + k * .12]], [C.OR, C.CU, C.OR, C.INK][k], .035);
    // 冷却
    for (const z of [-3.9, -2.4]) { b.box(.9, 2.2, 1.25, -8.45, .06, z, C.W, { l: .9 }); b.cyl(.42, .42, .03, -8.0, 1.5, z, C.INK, { rz: -PI / 2, seg: 24, l: .4 }); for (let i = 0; i < 5; i++) b.box(.02, .05, 1.0, -7.99, .4 + i * .12, z, C.G2, { l: 0 }); b.sph(.035, -7.98, 2.1, z + .45, C.CU, { l: 0, e: 1 }); }
    b.tube([[-8.6, 2.2, -3.9], [-8.6, 2.75, -3.9], [-8.75, 2.8, -2.4], [-8.75, 2.8, 0], [-8.75, .2, .1]], .09, C.CU2, { n: 60, ten: .05 }); b.tube([[-8.3, 2.2, -2.4], [-8.3, 2.6, -2.35], [-8.55, 2.65, -1.2], [-8.55, 2.65, .2], [-8.55, .2, .4]], .09, C.OR2, { n: 60, ten: .05 });
    // 玻璃隔断
    for (let i = 0; i < 9; i++) { const x = -8.9 + i * 1.95; b.box(.07, 2.5, .07, x, 0, -.55, C.INK, { l: 0 }); if (i < 8 && i !== 3) b.glass(1.86, 2.4, .03, x + .975, .05, -.55, { a: .15 }); } b.box(15.7, .07, .09, -1.1, 2.5, -.55, C.INK, { l: 0 });
    person(b, -1.9, -2.3, { r: 2.8, c: C.W, arm: 'fwd', leg: C.W2 }); b.at(-1.4, 0, -2.55, 0, () => { b.box(.5, .04, .4, 0, .85, 0, C.G2); b.box(.05, .85, .05, 0, 0, 0, C.G2, { l: 0 }); laptop(b, 0, .89, 0, PI); }); person(b, 3.9, -2.1, { r: 3.3, c: C.CU2, arm: 'up' });
    // 排队系统
    b.at(-6.6, 0, 1.1, 0, () => { b.box(2.5, 1.0, .7, 0, 0, 0, C.CU, { l: .9 }); b.box(2.7, .06, .9, 0, 1.0, 0, C.W); monitor(b, -.5, 1.06, -.1, 0, C.CU3, .6); monitor(b, .5, 1.06, -.1, 0, C.OR2, .6); });
    b.at(-6.6, 0, 1.1, 0, () => { b.box(2.4, .8, .08, 0, 1.95, -.4, C.INK, { l: .8 }); b.box(.05, 1.95, .05, -1.05, 0, -.4, C.INK, { l: 0 }); b.box(.05, 1.95, .05, 1.05, 0, -.4, C.INK, { l: 0 }); b.decal(text('128 人 → 8 卡', 380, 90, NUM, 78), 2.2, .55, 0, 2.36, -.355, 'z', C.OR); });
    stanchions(b, [[-5.0, 2.2], [-2.9, 2.2], [-.8, 2.2], [1.3, 2.2], [3.4, 2.2]]); stanchions(b, [[-7.0, 3.4], [-4.9, 3.4], [-2.8, 3.4], [-.7, 3.4], [1.4, 3.4]]);
    const q = [[-6.2, 2.1, 3.0], [-5.6, 2.9, -2.2], [-4.6, 2.8, -1.6], [-3.7, 2.85, -1.5], [-2.8, 2.75, -1.6], [-1.8, 2.85, -1.6], [-.8, 2.8, -1.5], [.2, 2.85, -1.6], [1.2, 2.8, -1.6], [2.2, 2.9, -1.7], [3.0, 3.5, -2.3], [2.2, 4.1, 1.6], [1.1, 4.2, 1.5], [-.1, 4.1, 1.6], [-1.2, 4.2, 1.6]]; q.forEach((p, i) => { person(b, p[0], p[1], { r: p[2] }); if (i % 4 === 1) b.box(.3, .4, .16, p[0] + .28, .8, p[1], pick([C.OR, C.CU2]), { l: .3 }); });
    sofa(b, 7.4, .9, -.3, 1.9, C.CU2); person(b, 7.1, 1.0, { pose: 'sit', r: -.3, c: C.BA }); laptop(b, 7.05, .56, 1.36, PI - .3); desk(b, 1.6, .9, 7.3, 3.6, { c: C.BA }); laptop(b, 7.0, .76, 3.6, .3); laptop(b, 7.6, .76, 3.6, -.3, C.OR2); person(b, 7.3, 4.5, { r: PI, c: C.CU3, arm: 'fwd' }); b.cyl(.1, .1, .5, 8.6, 0, -.1, C.OR, { l: .2 }); b.cyl(.03, .05, .12, 8.6, .5, -.1, C.INK, { l: 0 }); plant(b, 8.5, 4.9, 1.2);
    b.decal(yr(2023), 2.9, 1.35, 4.5, 0, 4.72, 'floor', C.CU);
  };

  /* ---------- 6F · 2024 48 小时 AI 马拉松 ---------- */
  F[5] = b => {
    reseed(66); slab(b, 10.9); terrace(b, 10.9, () => { for (let i = 0; i < 5; i++) plant(b, 10.3, -4.6 + i * 1.1, 1.1); person(b, 10.1, 2.6, { r: 1.5, c: C.CU2 }); person(b, 10.2, 3.5, { r: 1.2, c: C.W }); });
    backWall(b, []); sideWall(b, [[-4.6, 1.4, .6, 2.6, 4]]);
    // 跑道
    const ring = (rx, rz, w, col, y) => { const s = new T.Shape(), hx = 5.2; const st = (S, r) => { S.moveTo(-hx, -r); S.lineTo(hx, -r); S.absarc(hx, 0, r, -PI / 2, PI / 2, false); S.lineTo(-hx, r); S.absarc(-hx, 0, r, PI / 2, PI * 1.5, false); }; st(s, rz); const h = new T.Path(); st(h, rz - w); s.holes.push(h); b.geo(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false, curveSegments: 24 }).rotateX(-PI / 2).translate(-.2, y, -.9), col, { l: 0 }, 0); };
    ring(0, 3.45, 1.45, C.OR, 0); for (let i = 0; i < 4; i++) ring(0, 3.42 - i * .46, .035, C.W, .008);
    for (let i = 0; i < 6; i++) b.box(.09, .012, .22, 1.2 + (i % 2) * .09, .022, 1.0 + i * .24 + .1, C.W, { l: 0 });
    // 4 条长桌 · 31 支队伍
    let n = 0; [[-3.0, -1.75, C.CU], [2.7, -1.75, C.OR], [-3.0, -.05, C.CU2], [2.7, -.05, C.INK]].forEach((t, k) => {
      const [x, z, col] = t; b.box(4.9, .07, .9, x, .7, z, C.BA, { l: .8 }); b.box(4.9, .02, .16, x, .772, z, col, { l: 0 }); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(.06, .7, .06, x + s * 2.3, 0, z + q * .36, C.G3, { l: 0 });
      for (let i = 0; i < 8; i++) { if (++n > 31) break; const lx = x - 1.85 + (i % 4) * 1.23, s = i < 4 ? 1 : -1; laptop(b, lx, .77, z + s * .22, s > 0 ? PI : 0, i % 3 ? C.CU3 : C.OR2); const r = rnd(); stool(b, lx, z + s * .82, C.W); if (r < .82) person(b, lx, z + s * .8, { pose: 'sit', r: s > 0 ? PI : 0 }); if (rnd() < .5) cup(b, lx + .32, .77, z + s * .3, pick([C.W, C.OR, C.CU])); }
      b.box(.03, 1.0, .03, x + 2.4, .77, z, C.INK, { l: 0 }); b.box(.5, .32, .02, x + 2.66, 1.42, z, col, { l: .3 });
    });
    // 课表炼金术
    b.box(3.7, 2.3, .1, 5.6, .5, -5.44, C.W, { l: .9 }); for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const early = j === 5; const on = !early && ((i * 5 + j * 3) % 4 !== 0) && i < 5; b.box(.44, .28, early ? .02 : on ? .09 : .03, 4.13 + i * .49, .66 + j * .345, -5.37, early ? C.W2 : on ? ((i + j) % 5 === 0 ? C.OR : (i + j) % 2 ? C.CU : C.CU2) : C.W2, { l: .4 }); }
    b.at(8.0, 0, -4.4, 0, () => { b.cyl(.4, .45, .5, 0, 0, 0, C.W); b.cyl(.09, .09, .34, 0, 1.06, 0, C.CU3, { l: .3 }); b.cyl(.1, .42, .56, 0, .5, 0, C.CU2, { seg: 24, l: .5 }); b.cyl(.12, .12, .05, 0, 1.4, 0, C.CU3, { l: .3 }); for (let i = 0; i < 4; i++) b.sph(.06 + i * .015, (i % 2 ? .1 : -.08), 1.6 + i * .22, 0, C.OR, { l: 0 }); }); person(b, 6.0, -4.3, { r: PI, c: C.BA, arm: 'up' }); person(b, 4.6, -4.4, { r: 2.8, c: C.CU3, arm: 'fwd' });
    // 四面校旗 + 钟
    [C.CU, C.OR, C.CU3, C.INK].forEach((c, i) => { const x = -8 + i * 1.15; b.box(.03, 2.3, .03, x - .4, .4, -5.4, C.G3, { l: 0 }); b.box(.8, 1.3, .03, x, 1.35, -5.4, c, { l: .5 }); b.cyl(.2, .2, .02, x, 2.02, -5.38, C.W, { rx: PI / 2, l: 0, seg: 3 + i }); });
    b.cyl(.62, .62, .08, -.9, 1.95, -5.5, C.W, { rx: PI / 2, seg: 36, l: .9 }); for (let i = 0; i < 12; i++) b.box(.03, .1, .02, -.9 + Math.sin(i * PI / 6) * .5, 1.9 + Math.cos(i * PI / 6) * .5, -5.41, C.INK, { l: 0 }); b.box(.045, .36, .02, -.9, 1.95, -5.4, C.INK, { l: 0, rz: -PI / 2 }); b.box(.03, .48, .02, -.9, 1.95, -5.39, C.OR, { l: 0 });
    desk(b, 2.6, .7, 1.8, -4.9, { c: C.W, h: .9 }); b.box(.5, .55, .4, 1.0, .9, -4.95, C.INK, { l: .5 }); b.box(.1, .04, .02, 1.0, 1.3, -4.74, C.OR, { l: 0, e: 1.5 }); for (let l = 0; l < 5; l++) for (let i = 0; i < 5 - l; i++) cup(b, 1.7 + i * .11 + l * .055, .9 + l * .1, -4.9, (i + l) % 3 ? C.W : C.OR2); person(b, .4, -4.2, { r: 2.4, c: C.G3 });
    // 凌晨三点的走廊：发光门架
    b.box(18, .03, 2.1, 0, 0, 4.35, C.W, { l: .5 });
    for (let i = 0; i < 9; i++) { const x = -8.2 + i * 2.02; for (const z of [3.42, 5.3]) { b.box(.1, 2.55, .1, x, .03, z, C.W, { l: .5 }); } b.box(.1, .1, 1.98, x, 2.5, 4.36, C.W, { l: .5 }); b.box(.11, .035, 1.7, x, 2.47, 4.36, '#fff3d8', { l: 0, e: 2 }); b.box(.035, 2.3, .11, x + .055, .1, 3.42, '#fff3d8', { l: 0, e: 2 }); b.box(.5, .006, 1.9, x + .2, .031, 4.36, '#fff3d8', { l: 0, e: 1.1 }); }
    [[-7.3, 4.5, 1.6], [-5.1, 4.1, 1.5], [-2.6, 4.7, -1.5], [.6, 4.1, 1.7], [4.7, 4.6, -1.6]].forEach(p => person(b, p[0], p[1], { r: p[2], walk: true })); sleeper(b, 2.7, 4.6, PI / 2, C.CU2); sleeper(b, 7.4, 4.3, PI / 2 + .1, C.OR2); laptop(b, 7.4, .03, 5.0, .2);
    b.decal(yr(2024), 1.9, .88, -7.75, 0, -4.8, 'floor', C.CU);
  };

  /* ---------- 7F · 2025 百人社团 ---------- */
  F[6] = b => {
    reseed(77); slab(b); planks(b, -9, 9, -5.5, 5.5, .6);
    backWall(b, [[6.4, 8.4, .8, 2.5, 2]]); sideWall(b, [[-3.6, -.6, .9, 2.5, 3], [.6, 4.6, .9, 2.5, 4]]);
    b.decal(text('100', 330, 200, NUM, 240), 2.3, 1.35, 2.75, 1.95, -5.5, 'z', C.OR);
    // 看台：5 级 × 20 人
    for (let r = 0; r < 5; r++) {
      const z = -4.95 + (4 - r) * .72, h = .14 + r * .27; b.box(9.6, h, .72, -3.9, 0, z, C.BA, { l: .8, cut: (p, n) => n.x > .5 });
      for (let i = 0; i < 20; i++) person(b, -8.42 + i * .475 + (r % 2) * .1, z + rr(-.08, .08), { y: h, r: rr(-.25, .25), arm: rnd() < .22 ? 'up' : rnd() < .3 ? 'one' : 'down', s: rr(.86, .98), q: 1 });
    }
    tripod(b, -3.9, 2.9, PI, 1.6); person(b, -3.3, 3.5, { r: PI + .3, c: C.OR, arm: 'up' }); b.box(1.6, .02, .1, -3.9, .003, 1.0, C.OR, { l: 0 }); stool(b, -4.9, 3.1); b.box(.4, .26, .22, -4.9, .49, 3.1, C.INK, { l: .3 });
    // 具身智能组
    b.at(4.9, 0, -3.1, 0, () => {
      b.box(6.4, .04, 3.6, 0, 0, 0, C.CU3, { l: .7 }); for (let i = 0; i < 7; i++) b.ln(-3.2 + i, .05, -1.8, -3.2 + i, .05, 1.8, .3); for (let i = 0; i < 4; i++) b.ln(-3.2, .05, -1.35 + i * .9, 3.2, .05, -1.35 + i * .9, .3);
      for (const x of [-2.9, 2.9]) for (const z of [-1.5, 1.5]) b.box(.09, 2.5, .09, x, .04, z, C.INK, { l: 0 }); for (const z of [-1.5, 1.5]) b.box(5.9, .11, .11, 0, 2.5, z, C.INK, { l: 0 }); b.box(.16, .13, 3.1, .5, 2.6, 0, C.OR, { l: .5 }); b.rod([.5, 2.6, -.3], [.5, 2.0, -.3], .015, C.INK);
      // 人形机器人
      b.at(.5, .04, -.3, .3, () => { const w = C.W, k = C.INK; for (const s of [-1, 1]) { b.box(.16, .42, .18, s * .14, .5, 0, w, { l: .6 }); b.cyl(.07, .07, .2, s * .14 - .1, .5, 0, k, { rz: -PI / 2, l: 0 }); b.box(.14, .42, .16, s * .14, .06, .02, w, { l: .6 }); b.box(.16, .07, .3, s * .14, 0, .06, k, { l: 0 }); b.sph(.09, s * .34, 1.42, 0, k, { l: 0 }); b.box(.12, .36, .13, s * .37, 1.05, s > 0 ? .06 : 0, w, { l: .5 }); b.box(.1, .13, .36, s * .37, .98, .22, w, { l: .5 }); } b.box(.4, .14, .22, 0, .94, 0, k, { l: 0 }); b.box(.52, .46, .3, 0, 1.08, 0, w, { l: .8 }); b.box(.2, .1, .02, 0, 1.3, .155, C.OR, { l: 0, e: 1.4 }); b.box(.28, .26, .28, 0, 1.62, 0, w, { l: .7 }); b.box(.24, .1, .02, 0, 1.7, .14, k, { l: 0 }); b.box(.16, .03, .02, 0, 1.74, .15, C.CU3, { l: 0, e: 2 }); });
      // 四足
      b.at(-1.7, .04, .5, .9, () => { b.box(.34, .22, .8, 0, .46, 0, C.OR, { l: .8 }); b.box(.22, .18, .2, 0, .5, .48, C.INK, { l: 0 }); for (const s of [-1, 1]) for (const z of [-.3, .3]) { b.rod([s * .22, .52, z], [s * .24, .28, z - .16], .045, C.INK); b.rod([s * .24, .28, z - .16], [s * .24, .02, z + .02], .035, C.G2); } });
      for (let i = 0; i < 3; i++) b.box(.7, .13 * (i + 1), .3, 2.2, .04, -1.0 + i * .3, C.W, { l: .6 }); b.cyl(.001, .16, .36, -.6, .04, 1.2, C.OR, { l: 0 }); b.cyl(.001, .16, .36, -2.4, .04, -.7, C.OR, { l: 0 });
    }); person(b, 7.8, -.7, { r: 3.7, c: C.CU, arm: 'fwd' }); person(b, 3.9, -.8, { r: 2.8, c: C.W, arm: 'fwd' });
    // AI 安全组：玻璃箱里的黑箱
    b.at(6.2, 0, 2.7, 0, () => { b.box(2.5, .24, 2.1, 0, 0, 0, C.W, { l: .9 }); b.box(.86, .86, .86, 0, .64, 0, '#10191b', { l: .9, ry: .5 }); b.cyl(.05, .05, .4, 0, .24, 0, C.G2, { l: 0 }); b.box(.2, .05, .02, .22, 1.1, .4, C.OR, { l: 0, e: 1.6, ph: .5, ry: .5 }); b.glass(2.1, 1.75, 1.7, 0, .24, 0, { a: .13 }); for (const s of [-1, 1]) for (const z of [-1, 1]) b.box(.06, 1.75, .06, s * 1.05, .24, z * .85, C.INK, { l: 0 }); });
    stanchions(b, [[4.5, 1.3], [4.5, 4.2], [7.9, 4.2], [7.9, 1.3]], C.OR); b.at(3.7, 0, 3.4, 0, () => { b.box(.6, .9, .5, 0, 0, 0, C.CU, { l: .8 }); b.cyl(.14, .16, .09, 0, .9, 0, C.OR, { l: .4 }); }); person(b, 3.2, 2.6, { r: 1.4, c: C.W, arm: 'reach' }); person(b, 6.2, 4.9, { r: PI, c: C.CU2, arm: 'fwd' }); person(b, 8.5, 2.6, { r: -1.6, c: C.G3, arm: 'fwd' });
    // 小源：问答亭
    b.at(-7.1, 0, 2.6, .5, () => { b.box(1.2, 2.1, .4, 0, 0, 0, C.CU, { l: .9 }); b.box(.9, .7, .03, 0, 1.15, .2, C.W, { l: .3, e: 1 }); b.decal(text('小源', 200, 110, HAN, 96), .8, .44, 0, 1.52, .235, 'z', C.CU); b.box(.9, .3, .3, 0, .82, .3, C.W, { l: .5, rx: .4 }); const bub = (x, y, z, w, h, c) => { b.box(w, h, .12, x, y, z, c, { l: .7 }); b.cyl(.001, .09, .16, x - w * .25, y - .1, z, c, { rx: PI, seg: 4, l: 0 }); for (let i = 0; i < 3; i++) b.sph(.035, x - .12 + i * .12, y + h / 2, z + .07, c === C.W ? C.CU : C.W, { l: 0, seg: 7 }); }; bub(.55, 2.35, 0, .85, .42, C.OR); bub(-.35, 2.62, -.1, .7, .36, C.W); }); person(b, -6.4, 3.9, { r: PI + .4, c: C.CU3, arm: 'one' }); person(b, -7.6, 4.1, { r: PI + .1, c: C.G3 });
    plant(b, .7, 4.9, 1.2); b.decal(yr(2025), 3.1, 1.45, -1.6, 0, 4.6, 'floor', C.CU);
  };

  /* ---------- 8F · 2026 开放日 ---------- */
  F[7] = b => {
    reseed(88); slab(b); floorLines(b, -9, 9, -5.5, 5.5, 1.125, 1.1, .13);
    backWall(b, [[-8.4, -5.8, .4, 2.6, 3], [-5.4, -2.8, .4, 2.6, 3], [2.8, 5.4, .4, 2.6, 3], [5.8, 8.4, .4, 2.6, 3]]); sideWall(b, [[-5, -1.4, .4, 2.6, 4], [-1, 1, .4, 2.6, 2], [1.4, 5, .4, 2.6, 4]]);
    b.decal(text('46', 260, 230, NUM, 270), 1.9, 1.7, 0, 1.6, -5.5, 'z', C.CU);
    // 玻璃柜
    b.box(2.5, .16, 2.3, 0, 0, .2, C.W2, { l: .9 }); b.box(1.9, .5, 1.7, 0, .16, .2, C.INK, { l: .9 }); b.box(1.7, .03, 1.5, 0, .66, .2, '#fff3d8', { l: 0, e: 1.4 }); oldServer(b, 0, .69, .2, .35, false); b.glass(1.8, 1.9, 1.6, 0, .66, .2, { a: .12, l: .9 }); b.box(1.9, .06, 1.7, 0, 2.56, .2, C.INK, { l: .5 });
    stanchions(b, [[-1.9, 2.1], [0, 2.3], [1.9, 2.1]]);
    [[-1.2, 2.9, 2.9], [-.4, 3.0, 3.2], [.5, 2.95, 3.3], [1.3, 2.9, 3.6], [2.4, 1.0, -1.7], [-2.3, .6, 1.6], [0, 3.6, 3.1]].forEach(p => person(b, p[0], p[1], { r: p[2], arm: pick(['down', 'one', 'fwd']) })); person(b, .95, 3.2, { r: 3.3, s: .66, c: C.OR });
    // 透明脑
    b.at(6.6, 0, -3.0, 0, () => {
      b.box(3.6, .1, 3.2, 0, 0, 0, C.W, { l: .9 }); const L = [4, 6, 6, 3], P = L.map((n, i) => [...Array(n)].map((_, j) => [-1.35 + i * .9, .45 + (j % 3) * .72 + rr(-.1, .1), n > 3 ? (j < 3 ? -.75 : .7) + rr(-.2, .2) : rr(-.4, .4)]));
      for (let i = 0; i < 3; i++) for (const p of P[i]) for (const q of P[i + 1]) if (rnd() < .5) b.rod(p, q, .012, C.CU2, { seg: 5 }); const hot = [P[0][1], P[1][4], P[2][2], P[3][1]]; for (let i = 0; i < 3; i++) b.rod(hot[i], hot[i + 1], .035, C.OR); P.forEach(l => l.forEach(p => { const h = hot.includes(p); b.sph(h ? .17 : rr(.09, .15), ...p, h ? C.OR : pick([C.CU, C.CU2, C.W]), { l: 0, e: h ? .5 : 0 }); }));
      b.glass(3.4, 2.35, 3.0, 0, .1, 0, { a: .09 }); for (const x of [-1.7, 1.7]) for (const z of [-1.5, 1.5]) b.box(.05, 2.35, .05, x, .1, z, C.G3, { l: 0 }); person(b, .5, 1.15, { y: .1, r: 2.6, c: C.INK, arm: 'reach' });
    });
    // 回声
    b.at(-6.7, 0, -3.2, 0, () => { b.box(3.4, .1, 2.6, 0, 0, 0, C.W, { l: .9 }); b.box(.5, .7, .5, -.9, .1, 0, C.CU, { l: .8 }); b.geo(new T.LatheGeometry([[.06, 0], [.08, .3], [.14, .6], [.27, .85], [.52, 1.05], [.78, 1.12], [.8, 1.15], [.5, 1.09], [.25, .9], [.1, .6]].map(p => new T.Vector2(...p)), 28).rotateZ(-.95).rotateY(-.5).translate(-.9, .85, 0), C.OR, { l: 0 }, 0); for (let i = 0; i < 11; i++) { const h = .25 + Math.abs(Math.sin(i * 1.27) * Math.cos(i * .4)) * 1.5; b.box(.1, h, .5, .35 + (i - 2) * .17, .95 - h / 2 + .1, .7 - i * .05, i % 3 === 1 ? C.CU : C.CU2, { l: .4 }); } });
    // 46 个项目
    let k = 0; const spots = []; for (const z of [-1.0, .15, 1.3, 2.45, 3.6]) for (let i = 0; i < 14; i++) { const x = -8.3 + i * 1.277; if (Math.abs(x) < 2.75 && z < 4) continue; spots.push([x, z]); } for (const x of [-3.6, -2.4, 2.6, 3.8]) spots.push([x, -2.6], [x, -4.4]);
    const obj = [(x, y, z, c) => b.sph(.17, x, y + .17, z, c, { l: 0 }), (x, y, z, c) => b.geo(new T.TorusGeometry(.13, .05, 8, 20).translate(x, y + .19, z), c, { l: 0 }, 0), (x, y, z, c) => b.cyl(.001, .17, .36, x, y, z, c, { seg: 4, l: .5 }), (x, y, z, c) => { b.box(.2, .13, .2, x, y, z, c); b.box(.13, .13, .13, x, y + .13, z, C.W, { ry: .5 }); b.box(.08, .1, .08, x, y + .26, z, c); }, (x, y, z, c) => laptop(b, x, y, z + .05, 0, c === C.OR ? C.OR2 : C.CU3), (x, y, z, c) => b.geo(new T.TorusKnotGeometry(.11, .036, 48, 6).translate(x, y + .19, z), c, { l: 0 }, 0), (x, y, z, c) => { b.rod([x, y, z], [x - .1, y + .22, z], .03, c); b.rod([x - .1, y + .22, z], [x + .12, y + .34, z], .026, c); b.sph(.045, x + .12, y + .34, z, C.INK, { l: 0 }); }, (x, y, z, c) => { for (let i = 0; i < 4; i++) b.box(.05, .1 + i * .07, .16, x - .12 + i * .08, y, z, c, { l: .2 }); }, (x, y, z, c) => b.geo(new T.IcosahedronGeometry(.17, 0).translate(x, y + .17, z), c, { l: .6 }, 10)];
    for (const s of spots) { if (k >= 46) break; const h = .55 + (k * 7 % 4) * .13, c = [C.CU, C.CU2, C.OR, C.CU3, C.G3][k * 3 % 5]; b.box(.46, h, .46, s[0], 0, s[1], C.W, { l: .8 }); obj[k * 5 % obj.length](s[0], h, s[1], c); k++; }
    for (let i = 0; i < 20; i++) { const s = [-8.0 + i % 10 * 1.72 + rr(-.1, .1), [.72, 1.88, 3.02][i % 3]]; if (Math.abs(s[0]) < 2.9) continue; person(b, s[0], s[1], { r: pick([0, PI]) + rr(-.4, .4) }); }
    [[-3.0, -3.4], [3.2, -3.5], [-1.2, -4.3], [1.3, -4.1], [-5.4, -1.8]].forEach(p => person(b, p[0], p[1])); for (let i = 0; i < 4; i++) plant(b, -8.3 + i * 5.5, 5.0, 1);
    b.decal(yr(2026), 2.9, 1.35, 4.2, 0, 4.72, 'floor', C.CU);
  };

  /* ================= 屋顶 ================= */
  function roof(b) {
    reseed(99); b.box(18.24, .3, 11.24, -.12, -.3, -.12, C.W, { l: .95, cut: (p, n) => n.z > .5 });
    b.box(18.24, .5, .16, -.12, 0, -5.66, C.W, { l: .8 }); b.box(.16, .5, 11.24, -9.16, 0, -.12, C.W, { l: .8, cut: (p, n) => n.z > .5 }); b.box(.16, .5, 11.24, 8.92, 0, -.12, C.W, { l: .8, cut: (p, n) => n.z > .5 }); b.box(18.24, .5, .12, -.12, 0, 5.44, C.W, { l: .8 });
    for (let i = 0; i < 5; i++) { const x = -7.2 + i * 2.35; const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(1.9, 0); s.lineTo(1.9, .25); s.lineTo(.0, 1.35); s.closePath(); b.geo(new T.ExtrudeGeometry(s, { depth: 7.4, bevelEnabled: false }).translate(x, 0, -4.6), C.W, { l: .85 }, 20); b.box(.03, 1.05, 7.1, x - .015, .15, -.9, C.CU3, { l: .5 }); for (let j = 0; j < 8; j++) b.box(.05, 1.05, .05, x - .02, .15, -4.4 + j * 1.0, C.G2, { l: 0 }); for (let j = 1; j < 7; j++) b.ln(x, 1.36, -4.6 + j * 1.05, x + 1.9, .26, -4.6 + j * 1.05, .35); }
    // 屋顶花园
    b.box(5.2, .06, 9.6, 6.1, 0, -.2, C.BA, { l: .5 }); for (let i = 0; i < 16; i++) b.ln(3.5, .066, -5 + i * .6, 8.7, .066, -5 + i * .6, .22);
    for (const z of [-3.6, -1.0]) { b.box(1.4, .45, 1.4, 7.7, 0, z, C.W); tree(b, 7.7, .4, z, 1.35, z < -2 ? C.CU2 : C.CU3); } b.cyl(.5, .5, .05, 5.6, .5, 1.8, C.W); b.cyl(.05, .05, .5, 5.6, 0, 1.8, C.G3, { l: 0 }); stool(b, 4.7, 1.8, C.OR); stool(b, 6.4, 2.3, C.OR); person(b, 4.75, 1.8, { pose: 'sit', r: PI / 2, c: C.CU }); person(b, 7.4, 3.5, { r: .9, c: C.OR, arm: 'one' });
    b.at(8.2, 0, 4.3, .8, () => { for (let i = 0; i < 3; i++) { const a = i * 2.09; b.rod([0, 1.0, 0], [Math.cos(a) * .35, 0, Math.sin(a) * .35], .02, C.INK); } b.rod([0, .9, -.35], [0, 1.4, .45], .08, C.W); });
    b.box(2.2, 1.7, 1.9, 5.0, .06, -3.6, C.W, { l: .9 }); b.box(.8, 1.35, .04, 5.0, .06, -2.64, C.CU, { l: .5 }); for (const x of [-.5, .5]) for (const z of [-.5, .5]) b.box(.07, .7, .07, 5 + x, 1.76, -3.6 + z, C.INK, { l: 0 }); b.cyl(.75, .75, 1.1, 5, 2.4, -3.6, C.CU3, { seg: 28, l: .7 }); b.cyl(.02, .78, .3, 5, 3.5, -3.6, C.CU2, { seg: 28, l: .4 });
    b.cyl(.04, .05, 4.6, -8.7, 0, -5.1, C.INK, { l: 0, seg: 8 });
  }

  /* ================= 立面（+x 侧），随上层一起抬走 ================= */
  const shells = [
    b => { const g = new T.ExtrudeGeometry(shapeWall(-5.74, 5.5, WH, [...Array(4)].map((_, i) => [-5.0 + i * 2.65, -3.4 + i * 2.65, .8, 2.5])), { depth: .22, bevelEnabled: false }).rotateY(-PI / 2).translate(9.24, 0, 0); b.geo(g, C.W, { l: .8, cut: (p, n) => n.z > .5 && p.z > 5.49 }); for (let i = 0; i < 4; i++) winFrame(b, 9.12, .8, 1.6, 1.7, -4.2 + i * 2.65, PI / 2, 2); for (let i = 0; i < 4; i++) b.box(.24, .08, 1.9, 9.32, .72, -4.2 + i * 2.65, C.W, { l: .5 }); },
    b => { for (let i = 0; i < 26; i++) b.box(.36, WH, .05, 9.1, 0, -5.5 + i * .435, C.W, { l: .45 }); },
    b => { for (let i = 0; i < 12; i++) b.box(.34, .05, 11, 9.1, .12 + i * .25, 0, C.W, { l: .45, rz: -.35 }); for (let i = 0; i < 6; i++) b.box(.08, WH, .08, 9.05, 0, -5.4 + i * 2.16, C.G2, { l: 0 }); },
    b => { for (let i = 0; i < 6; i++) b.box(.12, WH, .12, 9.05, 0, -5.4 + i * 2.16, C.INK, { l: 0 }); for (let i = 0; i < 5; i++) { const z = -5.4 + i * 2.16; b.rod([9.05, 0, z], [9.05, WH, z + 2.16], .035, C.G3); b.rod([9.05, WH, z], [9.05, 0, z + 2.16], .035, C.G3); } b.glass(.02, WH, 10.8, 8.98, 0, 0, { a: .1 }); },
    b => { const hs = []; for (let i = 0; i < 18; i++) for (let j = 0; j < 7; j++) { const s = .1 + .1 * Math.abs(Math.sin(i * .45 + j * .3)); const u = -5.2 + i * .6, v = .34 + j * .39; hs.push([u - s, u + s, v - s, v + s]); } b.geo(new T.ExtrudeGeometry(shapeWall(-5.6, 5.5, WH, hs), { depth: .1, bevelEnabled: false }).rotateY(-PI / 2).translate(9.16, 0, 0), C.W, { l: .4, cut: (p, n) => n.z > .5 && p.z > 5.49 }); },
    b => { for (let i = 0; i < 34; i++) b.box(.2, WH, .04, 9.05, 0, -5.5 + i * .333, i % 7 === 3 ? C.CU2 : C.W, { l: .4, ry: .5 }); },
    b => { for (let i = 0; i < 9; i++) b.box(.07, WH, .07, 9.05, 0, -5.4 + i * 1.35, C.G3, { l: 0 }); for (const y of [.02, 1.0, 2.05, 2.93]) b.box(.07, .07, 10.9, 9.05, y, 0, C.G3, { l: 0 }); b.glass(.02, WH, 10.8, 9.0, 0, 0, { a: .1 }); for (const [i, j] of [[1, 0], [2, 1], [4, 0], [5, 2], [7, 1]]) b.box(.05, .98, 1.28, 9.06, .05 + j * 1.0, -4.72 + i * 1.35, [C.CU3, C.W, C.CU2][j], { l: .5 }); },
    b => { const g = new T.Shape(); g.moveTo(-5.6, 0); g.lineTo(5.5, 0); g.lineTo(5.5, WH); g.lineTo(-5.6, WH); g.closePath(); for (let i = 0; i < 5; i++) { const c = -4.4 + i * 2.17, p = new T.Path(); p.moveTo(c - .85, .02); p.lineTo(c - .85, 1.75); p.absarc(c, 1.75, .85, PI, 0, true); p.lineTo(c + .85, .02); p.closePath(); g.holes.push(p); } b.geo(new T.ExtrudeGeometry(g, { depth: .24, bevelEnabled: false, curveSegments: 20 }).rotateY(-PI / 2).translate(9.24, 0, 0), C.W, { l: .8, cut: (p, n) => n.z > .5 && p.z > 5.49 }); }
  ];

  /* ================= 场地 ================= */
  function site(b) {
    reseed(5);
    const G = -.3; // 首层楼板底
    const blob = (cx, cz, rx, rz, n, k, y, h, c) => { const s = new T.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, r = 1 + .09 * Math.sin(a * 3 + k) + .06 * Math.sin(a * 5 + k * 2.1); const x = cx + Math.cos(a) * rx * r, z = cz + Math.sin(a) * rz * r; i ? s.lineTo(x, z) : s.moveTo(x, z); } b.geo(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(PI / 2).translate(0, y, 0), c, { l: .7 }, 50); };
    b.box(22.6, .3, 15.4, .4, G - .3, .2, C.W, { l: .9, cut: (p, n) => n.z > .5 && p.z > 5 });
    blob(3, -1, 20, 14.5, 90, .4, G - .3, .32, C.W); blob(5, -2.5, 25, 19, 90, 1.5, G - .62, .32, C.W); blob(8, -4, 31, 24, 90, 2.4, G - .94, .32, C.W);
    for (let i = 0; i < 3; i++) b.box(4, .1 * (3 - i), .4, 6, G - .3, 8.0 + i * .4, C.W, { l: .6 });
    for (const [x, y, z, s, c] of [[13, -.6, 6.5, 1.9], [15.4, -.6, 3.5, 2.4, C.CU2], [16.5, -.6, 8, 1.6], [17.8, -.6, -2, 2.2], [14.4, -.6, -7, 2.7, C.CU2], [-13, -.6, -5.5, 2.0], [-14.2, -.6, -1.5, 1.6, C.CU2], [20.5, -.93, 4.6, 2.2], [22.5, -.93, -4, 2.8], [-11.5, -.6, -10, 2.6, C.CU2], [2, -.6, 10.6, 1.4]]) tree(b, x, y, z, s, c);
    // 周边体量
    b.box(7, 4.6, 8, 26, -1.24, -13, C.W, { l: .7 }); b.box(5, 7, 6, 34, -1.24, -9, C.W, { l: .7 }); b.box(6, 3, 5, -17, -1.24, -14, C.W, { l: .7 });
    [[11.8, 7.4], [12.4, 7.0], [3.2, 9.3], [4.4, 9.6], [7.2, 9.5], [-6, 8.8], [-5.3, 9.0], [18.5, 1.6], [13.6, .2], [13.9, -.7]].forEach(p => person(b, p[0], p[1], { y: G - (Math.abs(p[0]) > 11 || p[1] > 8 ? .3 : 0), walk: true })); bike(b, 14.2, 8.8, .6);
    for (let i = 0; i < 5; i++) b.at(-9.5 + i * .55, G, 7.0, PI / 2 + .1, () => bike(b, 0, 0, 0));
    // 轴网
    const ax = [-9, -4.5, 0, 4.5, 9]; ax.forEach((x, i) => { b.ln(x, G + .01, 5.9, x, G + .01, 7.9, .5, true); b.ln(x, -1.23, 15, x, -1.23, 19, .5, true); b.geo(new T.TorusGeometry(.62, .025, 5, 40).rotateX(PI / 2).translate(x, -1.22, 19.65), C.OR, { l: 0 }, 0); b.decal(text(String(i + 1), 60, 70, NUM, 76), .75, .86, x, -1.22, 19.65, 'floor', C.OR); });
  }

  /* ================= 电梯井 ================= */
  function shaft(b, top) {
    for (const x of [-11.35, -9.65]) for (const z of [3.35, 5.05]) b.box(.11, top + .3, .11, x, -.3, z, C.INK, { l: 0 });
    for (let i = 0; i <= 8; i++) { const y = i * FH; for (const z of [3.35, 5.05]) b.box(1.7, .09, .09, -10.5, y - .1, z, C.INK, { l: 0 }); for (const x of [-11.35, -9.65]) b.box(.09, .09, 1.7, x, y - .1, 4.2, C.INK, { l: 0 }); if (i < 8) { b.rod([-11.35, y, 5.05], [-9.65, y + FH, 5.05], .022, C.G3); b.rod([-9.65, y, 5.05], [-11.35, y + FH, 5.05], .022, C.G3); b.box(.6, .07, 1.5, -9.35, y - .07, 4.2, C.W, { l: .5 }); } }
    b.box(2.1, .16, 2.1, -10.5, top, 4.2, C.W, { l: .9 }); b.box(1.0, .5, 1.0, -10.5, top + .16, 4.2, C.OR, { l: .7 }); b.cyl(.3, .3, .2, -10.5, top + .3, 4.72, C.INK, { rx: PI / 2, l: .3 });
  }
  function cab(b) { reseed(3); b.box(1.36, .1, 1.36, 0, 0, 0, C.OR, { l: .9 }); b.box(1.36, .12, 1.36, 0, 2.3, 0, C.OR, { l: .9 }); for (const x of [-.63, .63]) for (const z of [-.63, .63]) b.box(.09, 2.3, .09, x, 0, z, C.OR, { l: .5 }); b.box(.05, 2.3, 1.3, -.64, 0, 0, C.OR2, { l: .3 }); b.box(1.1, .05, 1.1, 0, 2.25, 0, '#fff3d8', { l: 0, e: 2 }); person(b, .1, .1, { y: .1, r: .8, c: C.CU, leg: C.INK }); b.rod([0, 2.4, 0], [0, 32, 0], .02, C.INK); b.geo(new T.BoxGeometry(.01, .01, .01), C.OR, { l: 0 }); }

  /* ================= 机械臂（分件） ================= */
  function armParts() {
    const p = {}; const B = f => { const b = new Bag(); f(b); return b; };
    p.base = B(b => { b.cyl(.4, .46, .3, 0, 0, 0, C.OR, { seg: 24 }); b.box(.34, .5, .62, 0, .25, 0, C.OR, { l: .8 }); b.cyl(.26, .26, .72, -.36, .62, 0, C.INK, { rz: -PI / 2, seg: 22, l: .5 }); });
    p.upper = B(b => { b.box(.3, 1.25, .3, 0, .05, 0, C.OR, { l: .9 }); b.box(.36, .7, .18, 0, .3, 0, C.OR, { l: .6 }); b.cyl(.24, .24, .5, -.25, 0, 0, C.OR, { rz: -PI / 2, seg: 20, l: .6 }); b.cyl(.22, .22, .6, -.3, 1.3, 0, C.INK, { rz: -PI / 2, seg: 20, l: .5 }); b.tube([[.2, .1, -.2], [.26, .7, -.28], [.2, 1.2, -.2]], .035, C.INK); });
    p.fore = B(b => { b.cyl(.21, .21, .42, -.21, 0, 0, C.OR, { rz: -PI / 2, seg: 20, l: .6 }); b.cyl(.11, .17, 1.0, 0, .1, 0, C.OR, { seg: 18, l: .7 }); b.cyl(.13, .13, .16, 0, 1.02, 0, C.INK, { seg: 18, l: .3 }); b.tube([[0, .1, -.2], [0, .5, -.26], [0, .95, -.14]], .03, C.INK); });
    p.hand = B(b => { b.box(.3, .3, .13, 0, .06, 0, C.W, { l: .8 }); b.cyl(.09, .09, .1, 0, 0, 0, C.INK, { l: 0 }); for (let i = 0; i < 4; i++) { b.box(.055, .2, .07, -.115 + i * .077, .36, 0, C.W, { l: .6 }); b.box(.05, .15, .06, -.115 + i * .077, .53, .05, C.W, { l: .6, rx: .5 }); } b.box(.07, .2, .07, .2, .16, .03, C.W, { rz: -.6, l: .6 }); });
    return p;
  }
  const fanRotor = () => { const b = new Bag(), bg = new T.BoxGeometry(.075, .2, .01), blade = { p: bg.attributes.position.array, n: bg.attributes.normal.array, i: bg.index.array, e: [] }; for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; b.put(blade, -Math.sin(a) * .15, Math.cos(a) * .15, 0, 1, 1, 1, C.CU3, { rz: a, ry: .5, l: 0 }); } b.cyl(.065, .065, .03, 0, 0, -.015, C.W, { rx: PI / 2, l: 0 }); return b; };

  /* ================= 外墙长廊：四块石膏浮雕 ================= */
  const GX = [22, 33.4, 44.8, 56.2], GZ = 15, GY = -1.24;
  function gallery(b) {
    reseed(123); const W = 48, cx = 39.1;
    b.at(0, GY, GZ, 0, () => {
      b.box(W + 4, .3, 9, cx, -.02, 3.6, C.W, { l: .9, cut: (p, n) => n.z > .5 }); for (let i = 0; i < 26; i++) b.ln(cx - 25 + i * 2, .285, -.6, cx - 25 + i * 2, .285, 8, .13); for (let j = 0; j < 4; j++) b.ln(cx - 26, .285, 1 + j * 2, cx + 26, .285, 1 + j * 2, .13);
      b.at(0, .28, 0, 0, () => {
        b.box(W, 6.4, .5, cx, 0, -.55, C.W, { l: .9, cut: (p, n) => n.y > .5 || n.x > .5 });
        b.box(W, .05, .03, cx, .35, -.29, C.G1, { l: .3 });
        GX.forEach((x, i) => b.at(x, 1.25, -.3, 0, () => {
          b.box(8.0, 4.3, .12, 0, 0, .06, C.W, { l: 1 }); for (const s of [-1, 1]) { b.box(.16, 4.3, .42, s * 3.92, 0, .26, C.W, { l: .7 }); b.box(8.0, .16, .42, 0, s > 0 ? 4.14 : 0, .26, C.W, { l: .7 }); }
          b.at(0, .16, .12, 0, () => relief[i](b));
        }));
        for (let i = 0; i < 3; i++) { const x = (GX[i] + GX[i + 1]) / 2; b.box(.5, .42, 2.4, x, 0, 3.4, C.BA, { l: .7 }); }
        [[19.2, 3.2, 2.9], [20.1, 3.0, 3.3], [24.9, 2.5, -2.6], [30.4, 2.7, 2.6], [36.6, 3.2, -2.7], [37.3, 3.0, 3.2], [41.8, 2.8, 2.7], [47.8, 2.6, -2.8], [53.2, 2.9, 2.6], [54, 3.3, 2.9], [59.4, 2.7, -2.6]].forEach((p, i) => person(b, p[0], p[1], { r: p[2], arm: i % 4 === 0 ? 'one' : 'down', s: 1.08 })); person(b, 48.6, 3.0, { r: 3.4, s: .72, c: C.OR }); person(b, 27.7, 3.0, { r: 1.2, pose: 'sit', c: C.CU }); person(b, 50.5, 3.6, { r: 1.7, pose: 'sit', c: C.G3 });
      });
    });
  }
  const relief = [
    b => { // 透明脑
      const L = [5, 8, 9, 8, 5, 2], P = L.map((n, i) => [...Array(n)].map((_, j) => [-3.2 + i * 1.28, 2.0 + (j - (n - 1) / 2) * (n > 6 ? .42 : n > 2 ? .6 : 1.2), .22 + rr(-.05, .15)]));
      const hot = [P[0][2], P[1][4], P[2][3], P[3][5], P[4][3]]; for (let i = 0; i < 5; i++) for (const p of P[i]) for (const q of P[i + 1]) if (rnd() < .42) b.rod(p, q, .012, C.G1, { seg: 5 });
      for (let i = 0; i < 4; i++) b.rod(hot[i], hot[i + 1], .045, C.OR, { l: 0 }); for (const q of P[5]) b.rod(hot[4], q, .035, C.OR); P.forEach((l, i) => l.forEach(p => { const h = hot.includes(p); b.sph(h ? .19 : i === 5 ? .24 : rr(.09, .16), ...p, h ? C.OR : i === 5 ? C.OR2 : pick([C.W, C.W, C.CU2, C.CU]), { l: 0, seg: 16 }); }));
    },
    b => { // 21 个智能体，天亮前
      b.geo(new T.CylinderGeometry(1.9, 1.9, .06, 64, 1, false, PI / 2, PI).rotateX(PI / 2).translate(0, .5, .06), C.OR, { l: .6 }, 50); for (let i = 0; i < 4; i++) b.geo(new T.TorusGeometry(2.2 + i * .34, .035, 5, 80, PI).translate(0, .5, .05), C.OR2, { l: 0 }, 0);
      const cs = [C.W, C.CU, C.CU3, C.W2, C.CU2, C.INK]; for (let j = 2; j >= 0; j--) for (let i = 0; i < 7; i++) b.at(-3.3 + i * 1.1 + (j % 2) * .0, .02 + j * 1.05, .3 + (2 - j) * .24, 0, () => { const c = cs[(i * 2 + j * 3) % 6], e = c === C.INK || c === C.CU ? C.W : C.INK, t = (i + j * 2) % 5; b.box(.74, .1, .5, 0, 0, 0, C.W, { l: .5 }); b.box(.5, .3, .28, 0, .1, 0, c, { l: .6 }); b.box(.09, .24, .12, -.32, .13, 0, c, { l: .3 }); b.box(.09, .24, .12, .32, i % 3 ? .13 : .3, 0, c, { l: .3 }); if (t < 2) b.box(.44, .34, .3, 0, .44, 0, c, { l: .6 }); else if (t === 2) b.cyl(.22, .22, .34, 0, .44, 0, c, { l: .4 }); else if (t === 3) b.sph(.24, 0, .64, 0, c, { l: 0 }); else b.cyl(.12, .28, .36, 0, .43, 0, c, { seg: 6, l: .5 }); if (t === 4) b.box(.22, .06, .04, 0, .6, .24, e, { l: 0 }); else for (const s of [-1, 1]) b.sph(.042, s * .09, .63, t === 3 ? .22 : t === 2 ? .2 : .16, e, { l: 0, seg: 8 }); b.rod([0, .76, 0], [(i % 2 ? .05 : -.05), .95, 0], .012, C.INK); b.sph(.035, i % 2 ? .05 : -.05, .95, 0, C.OR, { l: 0, seg: 7 }); });
    },
    b => { // 17 次失败 + 1 次成功
      b.box(7.2, .04, .1, 0, .28, .05, C.INK, { l: 0 }); b.box(.04, 3.6, .1, -3.6, .28, .05, C.INK, { l: 0 }); for (let i = 1; i < 8; i++) b.ln(-3.6 + i * .9, .3, .002, -3.6 + i * .9, 3.85, .002, .16);
      for (let k = 0; k < 17; k++) { const pts = [], end = .2 + ((k * 7) % 17) / 17 * .68, z = .1 + (k % 6) * .05, fl = .55 + ((k * 5) % 17) / 17 * 1.5; const n = Math.max(6, Math.round(end * 34)); for (let i = 0; i <= n; i++) { const t = i / n * end; let y = fl + (3.3 - fl) * Math.exp(-t * (7 + k % 5)) + Math.sin(i * 1.9 + k) * .05; if (i > n - 4 && k % 3 !== 1) y += (i - n + 4) ** 2 * .1; pts.push([-3.55 + t * 7.1, Math.min(3.8, y + .1), z]); } b.tube(pts, .032, k % 4 ? C.G1 : C.CU3, { n: n * 3 }); const e = pts[pts.length - 1]; for (const s of [-1, 1]) b.box(.22, .045, .05, e[0], e[1], e[2] + .02, C.G3, { rz: s * PI / 4, l: 0 }); }
      const pts = []; for (let i = 0; i <= 44; i++) { const t = i / 44; pts.push([-3.55 + t * 7.05, .5 + 3.0 * Math.exp(-t * 4.6) + Math.sin(i * 2.3) * .05 * (1 - t), .5]); } b.tube(pts, .075, C.OR, { n: 160 }); b.sph(.18, ...pts[44], C.OR, { l: 0 });
    },
    b => { // 三千名访客围着一台旧服务器
      for (let i = 0; i < 9; i++) b.box(7.6, .34 + i * .3, .3, 0, 0, 2.1 - i * .24, C.W, { l: .35 }); // 台阶
      for (let r = 0; r < 9; r++) for (let i = 0; i < 25; i++) { const x = -3.55 + i * .295 + (r % 2) * .14, y = .34 + r * .3; if (Math.abs(x) < 1.0 && r > 3) continue; if (rnd() < .06) continue; person(b, x, 2.14 - r * .24, { y, s: .42, q: 1, r: x < 0 ? rr(.0, 1.2) : rr(-1.2, 0), arm: rnd() < .15 ? 'up' : 'down' }); }
      b.box(1.9, .1, .9, 0, 1.55, 1.35, C.INK, { l: .8 }); b.at(0, 1.65, 1.25, 0, () => { b.at(0, 0, 0, 0, () => oldServer(b, 0, 0, 0, .3, false), 1.15); b.glass(1.4, 1.95, 1.2, 0, 0, 0, { a: .12, l: .8 }); });
    }
  ];

  window.FLOORS = { F, shells, roof, site, shaft, cab, armParts, fanRotor, gallery, GX, GZ, GY, person, rackX, RZ };
})();
