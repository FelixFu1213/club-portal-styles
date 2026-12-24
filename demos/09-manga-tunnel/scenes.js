/* 每一格分镜里的布景。坐标以"格子中心"为原点，约 8 x 7 单位 */
(function () {
  const { Prim: B, star, hand, T } = window.INK, { C } = window.MANGA, PI = Math.PI;
  const GR = '#CFC8B4', DK = '#2b2b2b';
  let sd = 7; const R = (a, b) => { sd = (sd * 16807) % 2147483647; return a + (b - a) * (sd / 2147483647); };

  function person(b, p, s, c, o) { // 社员：圆头小人
    o = o || {}; const w = { wob: [o.ph == null ? R(0, 6) : o.ph, o.amp == null ? .08 : o.amp] };
    b.at(p, o.r || [0, 0, 0], s, b => {
      b.add(B.cyl(.2, .36, .8, 10), c, [0, .55, 0], null, null, w); b.add(B.sph(.36, 12), C.white, [0, 1.22, 0], null, null, w);
      const h = o.hair == null ? Math.floor(R(0, 4)) : o.hair, hc = c === C.ink ? C.red : C.ink;
      if (h === 0) b.add(B.sph(.38, 12), hc, [0, 1.34, -.08], null, [1, .8, 1], w); else if (h === 1) { b.add(B.sph(.37, 12), hc, [0, 1.36, -.06], null, [1, .75, 1], w); b.add(B.sph(.17, 8), hc, [0, 1.74, -.05], null, null, w); }
      else if (h === 2) { b.add(B.sph(.38, 12), hc, [0, 1.35, -.08], null, [1, .75, 1], w); b.add(B.cyl(.4, .4, .06, 12), c, [0, 1.38, .16], [.15, 0, 0], null, w); } else { b.add(B.sph(.38, 12), hc, [0, 1.33, -.1], null, [1.05, .85, 1], w);[-1, 1].forEach(k => b.add(B.sph(.15, 8), hc, [k * .4, 1.2, -.08], null, null, w)); }
      if (!o.back) [-1, 1].forEach(k => b.add(B.sph(.05, 6), C.ink, [k * .13, 1.2, .335], null, [1, 1.5, .6], Object.assign({ line: 0 }, w)));
      const a = o.arms || 'down'; [-1, 1].forEach(k => { if (a === 'up') b.add(B.cap(.085, .55, 6), c, [k * .34, 1.2, .05], [0, 0, -k * .25], null, w); else b.add(B.cap(.085, .45, 6), c, [k * .34, .6, .05], [0, 0, k * .45], null, w); });
      [-1, 1].forEach(k => b.add(B.box(.2, .16, .3, .05), C.ink, [k * .15, .08, .06], null, null, Object.assign({ line: .5 }, w)));
    });
  }
  function gpu(b, p, r, s, c) { b.at(p, r, s, b => {
    b.add(B.box(2.5, 1.15, .34, .07), c || C.ink); [-.6, .6].forEach(x => { b.add(B.tor(.42, .06, 0, 20), C.white, [x, 0, .2]); b.add(B.cyl(.13, .13, .12, 10), C.red, [x, 0, .22], [PI / 2, 0, 0]); for (let i = 0; i < 6; i++) b.add(B.box(.1, .3, .04, 0), c === C.white ? C.ink : C.yel, [x + Math.cos(i * PI / 3) * .24, Math.sin(i * PI / 3) * .24, .2], [0, .4, i * PI / 3 + PI / 2 + .3], null, { line: .3 }); });
    b.add(B.box(.9, .16, .1, 0), C.yel, [-.3, -.64, -.05], null, null, { line: .5 }); b.add(B.box(.1, 1.35, .42, .02), GR, [-1.3, -.05, 0]); }); }
  function arm6(b, P) { // 六轴机械臂：沿关节点画
    b.add(B.cyl(.85, 1.05, .4, 20), C.ink, [P[0][0], P[0][1] - .35, P[0][2]]); b.add(B.cyl(.62, .7, .4, 20), C.yel, [P[0][0], P[0][1] - .02, P[0][2]]);
    for (let i = 0; i < P.length - 1; i++) { const a = new T.Vector3(...P[i]), c = new T.Vector3(...P[i + 1]), d = c.clone().sub(a), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), m = new T.Matrix4().compose(a.clone().add(c).multiplyScalar(.5), q, new T.Vector3(1, 1, 1)); const w = .62 - i * .09;
      b.atM(m, b => { b.add(B.box(w, l, w * .9, .12), i % 2 ? C.white : C.yel); b.add(B.box(w * .4, l * .5, w * .95, .05), C.ink, [0, 0, 0], null, null, { line: .3 }); }); b.add(B.cyl(w * .72, w * .72, w * 1.25, 18), C.ink, P[i + 1], [PI / 2, 0, 0]); b.add(B.cyl(w * .4, w * .4, w * 1.35, 14), i === P.length - 2 ? C.red : C.white, P[i + 1], [PI / 2, 0, 0]); }
  }
  function book(b, p, r, c, w) { b.add(B.box(w || 1.5, .2, 1.1, .04), c, p, r); }
  function paper(b, p, r, s, bars) { b.at(p, r, s || 1, b => { b.add(B.box(1, 1.36, .04, 0), C.white); b.add(B.box(.7, .1, .06, 0), C.ink, [0, .48, 0], null, null, { line: 0 }); for (let i = 0; i < (bars || 5); i++) b.add(B.box(.7 - (i % 3) * .12, .045, .06, 0), C.ink, [-(i % 3) * .06, .26 - i * .15, 0], null, null, { line: 0 }); }); }
  function laptop(b, p, r, s, c) { b.at(p, r, s, b => { b.add(B.box(1.1, .08, .75, .03), C.white); b.add(B.box(1.1, .75, .07, .03), C.ink, [0, .38, -.42], [-.25, 0, 0]); b.add(B.box(.94, .58, .03, 0), c || C.cyan, [0, .39, -.375], [-.25, 0, 0], null, { line: 0 }); }); }
  function shards(b, n, r0, r1, z0, z1) { for (let i = 0; i < n; i++) { const a = R(0, 6.28), r = R(r0, r1), k = i % 4; b.add(k === 0 ? B.box(.34, .12, .3, .03) : k === 1 ? B.box(.2, .2, .2, .03) : k === 2 ? B.tor(.16, .055, 0, 12) : B.ext([[0, .3], [.24, -.18], [-.2, -.12]], .1), [C.ink, C.white, C.red, GR][i % 4], [Math.cos(a) * r * 1.2, Math.sin(a) * r * .85, R(z0, z1)], [R(0, 6), R(0, 6), R(0, 6)], R(.7, 1.7), { wob: [R(0, 6), -.12] }); } }
  const floor = (P, c, y) => P.inside(b => b.add(B.box(60, 5, 16, 0), c, [0, y - 2.5, -2], null, null, { line: .5 }));

  /* ---- 封面 ---- */
  const HERO = {
    main(P) {
      P.bg(1, C.yel, C.ink, '#fff', { o: [.6, .2], seed: 2, z: -4.5 });
      const m = P.mascot({ expr: 'fire', p: [.55, .1, .2], r: [.1, -.2, .13], s: 1.24, legs: 'jump', hover: .07, tilt: .2, breath: 1.4, scarf: [0, -.5, .38], scarfAt: [1.0, -.52, .3],
        R: { to: [2.15, .55, -.7], mid: [1.95, -.75, -.2], hand: 'fist', s: 1.05, dir: [.25, 1, .1] }, L: { to: [-1.7, -1.0, 2.3], mid: [-1.95, -1.05, 1.1], hand: 'fist', s: 1.4, dir: [.1, .62, .85], palm: [0, -1, .2], roll: 0 } });
      P.props(b => { shards(b, 26, 3.2, 5.6, -2, 2.4); });
      P.sfx('轰！', { p: [-2.0, 2.35, 1.2], s: 2.0, rot: .12, color: C.red, grow: .3 });
      return m;
    },
    button(P) {
      P.bg(5, C.red, C.ink, C.ink, { z: -2 });
      const b1 = P.props(b => { b.add(B.cyl(1.5, 1.6, .5, 32), C.white, [-.3, 0, -.6], [PI / 2, 0, 0]); b.add(B.cyl(1.12, 1.12, .5, 32), C.ink, [-.3, 0, -.35], [PI / 2, 0, 0]); b.at([-.3, 0, -.05], null, 1, b => { b.add(B.tor(.55, .1, PI * 1.6, 24), C.yel, [0, 0, 0], [0, 0, PI / 2 + PI * .2], null, { line: 0 }); b.add(B.cap(.1, .5), C.yel, [0, .5, 0], null, null, { line: 0 }); }); });
      const f = P.props(b => b.at([2.35, -1.55, 1.5], [-.75, .35, .92], 1.35, b => { b.add(B.cap(.2, .8), C.ink, [0, -.55, 0]); hand(b, 'point'); }));
      P.sfx('咔哒', { p: [-.15, 1.2, 1], s: 1.2, rot: .16, color: C.yel, edge: C.ink, heavy: true }); P.tick = t => { const k = Math.max(0, Math.sin(t * 2.4)) ** 8; f.position.set(-k * .22, k * .16, -k * .3); }; return b1;
    },
    fan(P) {
      P.bg(0, C.white, C.ink, C.ink, { z: -2 }); P.props(b => { b.add(B.tor(1.65, .2, 0, 40), C.ink, [0, 0, 0]); b.add(B.tor(1.0, .05, 0, 30), C.ink, [0, 0, .32], null, null, { line: 0 }); for (let i = 0; i < 4; i++) b.add(B.cap(.05, 3.2, 6), C.ink, [0, 0, .32], [0, 0, i * PI / 4], null, { line: 0 }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => b.add(B.cyl(.18, .18, .3, 12), C.red, [q[0] * 1.72, q[1] * 1.72, 0], [PI / 2, 0, 0])); });
      const f = P.props(b => { for (let i = 0; i < 5; i++) b.at(null, [0, 0, i * PI * .4], 1, b => b.add(B.ext([[.1, .25], [.7, .3], [.85, 1.2], [.2, 1.45], [-.1, .8]], .08), C.cyan, [0, 0, -.1], [.35, 0, 0])); b.add(B.cyl(.4, .4, .4, 20), C.yel, [0, 0, 0], [PI / 2, 0, 0]); }); P.tick = t => { f.rotation.z = -t * 9; };
      P.sfx('嗡——', { p: [.4, -1.25, 1], s: 1.35, rot: -.1, color: C.white, edge: C.ink, font: 'Smiley Sans' });
    },
    eyes(P) { P.bg(2, C.ink, C.white, C.red, { z: -3 }); const m = P.mascot({ expr: 'fire', s: 3.3, p: [0, -1.75, -2.9], tilt: .05, legs: null, L: { to: [-1.4, -1.2, -.5] }, R: { to: [1.4, -1.2, -.5] } }); return m; }
  };

  /* ---- 第 01–08 话 ---- */
  const EP = [
    P => { // 七个人把一台报废服务器举过头顶
      P.bg(1, C.paper, C.ink, GR, { o: [0, .9], seed: 1 });
      P.mascot({ expr: 'cry', p: [.1, 1.25, -.1], r: [.12, 0, .16], s: .98, legs: 'kick', hover: .16, swing: 9, L: { to: [-2.15, .75, .3], mid: [-1.9, -.6, .3], hand: 'open', palm: [0, 0, 1] }, R: { to: [2.15, .8, .3], mid: [1.9, -.6, .3], hand: 'open', mir: 1 } });
      floor(P, C.yel, -3.35); P.props(b => { const cs = [C.red, C.ink, C.cyan, C.white, C.red, C.white, C.ink]; for (let i = 0; i < 7; i++) { const bk = i > 3; person(b, bk ? [-1.75 + (i - 4) * 1.75, -3.1, -1.1] : [-2.55 + i * 1.7, -3.35, .7], bk ? 1.25 : 1.35, cs[i], { arms: 'up', ph: i % 2 * .5, amp: .16 }); }
        [[-4.2, -2.9, -1.8, 1.6, GR], [-4.6, -1.6, -2, 1.1, C.white], [4.3, -2.8, -1.8, 1.7, DK], [4.0, -1.5, -2, 1.1, GR], [5.4, -2.5, -1.2, 1.4, C.white]].forEach(([x, y, z, s, c]) => { b.at([x, y, z], [0, R(-.4, .4), R(-.12, .12)], s, b => { b.add(B.box(1, .8, .8, .06), c); b.add(B.box(.7, .5, .06, .03), C.ink, [0, .02, .4], null, null, { line: .4 }); }); }); });
      P.sfx('嘿咻！', { p: [-2.7, 2.45, 1.5], s: 1.75, rot: .2, color: C.red }); P.sfx('报废?', { p: [2.9, .35, 1.7], s: .8, rot: -.25, color: C.ink, font: 'Smiley Sans' });
    },
    P => { // 线上读论文
      P.bg(2, C.cyan, C.white, C.white, { seed: 4 });
      P.mascot({ expr: 'teach', p: [-.35, .35, -.4], s: 1.14, legs: null, R: { to: [1.95, .7, .5], mid: [1.95, -.7, .4], hand: 'point', dir: [.1, 1, .05], s: 1.1 }, L: { to: [-1.75, -.85, 1.1], mid: [-1.75, -1.35, .5], hand: 'fist', dir: [.1, 1, .2], hold: b => paper(b, [.2, 1.3, -.1], [-.1, 0, .1], 1.3) } });
      P.inside(b => { b.add(B.box(14, 4, .3, 0), C.red, [-.2, -3.9, 1.1]); for (let i = -4; i < 5; i++) b.add(B.box(.1, 4, .1, 0), C.ink, [i * 1.5, -3.9, 1.3], null, null, { line: 0 }); b.add(B.box(14, .4, 2.6, .08), C.white, [-.2, -1.75, .3]); }); P.props(b => {  for (let i = 0; i < 30; i++) b.add(B.box(1.35, .085, 1.0, 0), i % 7 === 3 ? C.yel : i % 11 === 5 ? C.red : C.white, [2.95 + R(-.07, .07), -1.5 + i * .105, .6], [0, R(-.2, .2), 0], null, { line: .55 });
        b.at([-3.35, -1.55, .9], [0, .5, 0], 1, b => { b.add(B.cyl(.34, .4, .1, 16), C.ink); b.add(B.cyl(.06, .06, .9, 8), C.ink, [0, .45, 0]); b.add(B.cap(.28, .4), C.red, [0, 1.1, 0]); b.add(B.tor(.3, .05, 0, 16), C.white, [0, 1.0, 0], [PI / 2, 0, 0]); });
        [[-3.6, 2.4, -1.6, 1.1, C.white], [-3.9, 1.1, -1.2, .8, C.yel], [3.4, 2.75, -1.5, 1, C.yel], [1.8, 3.2, -2, .7, C.white], [-1.6, 3.2, -2.2, .8, C.white], [4.2, 2, -.6, .7, C.white]].forEach(([x, y, z, s, c], i) => b.at([x, y, z], [0, 0, R(-.12, .12)], s, b => { const w = { wob: [i, -.16] }; b.add(B.box(1.7, .7, .16, .07), c, null, null, null, w); b.add(B.ext([[-.5, -.3], [-.62, -.72], [-.15, -.32]], .1), c, [0, 0, -.05], null, null, w); [0, 1].forEach(k => b.add(B.box(1.2 - k * .4, .09, .05, 0), C.ink, [-k * .2, .13 - k * .24, .1], null, null, { wob: [i, -.16], line: 0 })); })); });
      P.sfx('叮咚叮咚', { p: [-1.5, 2.95, 1.2], s: 1.35, rot: .12, color: C.yel, edge: C.ink });
    },
    P => { // 黑客松：空调坏了
      P.bg(3, C.yel, C.red, '#B81D14', { o: [.2, .3], seed: 5 });
      P.mascot({ expr: 'hot', p: [.55, -.55, 0], r: [-.06, -.16, -.12], s: 1.16, legs: 'sit', L: { to: [-1.9, -.1, 1.0], mid: [-1.9, -1.0, .6], hand: 'open', dir: [.2, 1, .1], hold: b => b.at([0, 1.05, .1], [0, 0, .1], 1, b => { b.add(B.cyl(.62, .62, .06, 20), C.cyan, [0, .62, 0], [PI / 2, 0, 0]); b.add(B.cap(.07, .6), C.ink, [0, -.15, 0]); }) }, R: { to: [2.1, -.95, .8], hand: 'open', dir: [.7, -.6, .3], mir: 1 } });
      const ac = P.props(b => b.at([-2.9, 2.35, .4], [.2, .35, -.24], 1.15, b => { b.add(B.box(2.9, 1.05, .9, .16), C.white); b.add(B.box(2.4, .22, .1, .04), C.ink, [0, -.3, .44]); b.add(B.box(.8, .1, .08, 0), C.red, [.75, .25, .46], [0, 0, .7]); b.add(B.box(.8, .1, .08, 0), C.red, [.75, .25, .46], [0, 0, -.7]); [-.9, -.2, .5].forEach((x, i) => b.add(B.sph(.13, 10), C.cyan, [x, -.85 - i * .22, .4], null, [1, 1.7, 1], { wob: [i, .3] })); }));
      floor(P, C.ink, -2.75); P.props(b => { const cs = [C.cyan, C.yel, C.white]; for (let i = 0; i < 18; i++) { const r = i < 8 ? 0 : 1, k = r ? i - 8 : i; laptop(b, [r ? -4.6 + k * 1.02 : -3.7 + k * 1.05, -2.6, r ? 2.5 : 1.75], [0, R(-.3, .3) + PI * 0, 0], .84, cs[i % 3]); }
        [[1.1, 1.9, 0], [2.4, 1.6, .2], [-.5, 1.8, 0]].forEach(([x, y, z], i) => [0, 1, 2].forEach(k => b.add(B.sph(.3 + k * .07, 12), C.white, [x + Math.sin(k * 2 + i) * .28, y + .5 + k * .45, z - .4], null, null, { wob: [i + k, -.14] }))); });
      P.sfx('热！', { p: [3.35, 1.75, 1.2], s: 1.9, rot: -.14, color: C.ink, edge: C.white, font: 'ZCOOL KuaiLe' }); P.sfx('噗…', { p: [-3.1, .75, 1.6], s: .95, rot: .2, color: C.white, edge: C.ink }); P.tick = t => { ac.rotation.z = Math.sin(t * 26) * .006 + Math.sin(t * 1.4) * .02; };
    },
    P => { // 与机械臂握手
      P.bg(1, C.yel, C.red, C.white, { o: [-.5, .2], seed: 8 });
      P.mascot({ expr: 'star', p: [1.75, -.2, -.3], r: [0, -.42, .05], s: 1.16, legs: 'wide', L: { to: [-1.95, -.55, 1.9], mid: [-1.9, -1.1, 1.0], hand: 'open', dir: [-1, .12, .55], palm: [.2, .1, 1], s: 1.3, roll: .2 }, R: { to: [1.7, 1.0, .1], mid: [2.0, -.5, 0], hand: 'thumb', dir: [0, 1, 0], mir: 1 } });
      floor(P, C.ink, -2.95); P.props(b => { arm6(b, [[-4.5, -2.3, -.2], [-5.2, -.1, .1], [-4.4, 1.75, .6], [-3.75, -.35, 1.2]]);
        b.at([-3.6, -.62, 1.25], [0, .12, -1.5], 1.2, b => { b.add(B.cyl(.36, .42, .35, 16), C.ink, [0, .1, 0]); b.add(B.box(1.05, .32, .6, .1), C.white, [0, .4, 0]); [-1, 1].forEach(k => { b.add(B.box(.26, .8, .5, .08), C.yel, [k * .46, .85, 0], [0, 0, -k * .12]); b.add(B.box(.24, .55, .48, .08), C.ink, [k * .34, 1.36, 0], [0, 0, k * .4]); }); });
        b.at([-5.55, .5, .8], [0, .2, .1], .95, b => { b.add(B.cyl(.55, .55, .14, 24), C.yel, [0, 0, 0], [PI / 2, 0, 0]); b.add(B.ext(star(5, .34, .15), .08), C.red, [0, 0, .06]); [-1, 1].forEach(k => b.add(B.box(.3, .9, .06, 0), k < 0 ? C.red : C.white, [k * .2, -.75, -.06], [0, 0, k * .25])); }); });
      P.sfx('握！', { p: [-1.6, 2.3, 1.8], s: 2.3, rot: .1, color: C.red });
    },
    P => { // 八张显卡
      P.bg(1, C.ink, C.white, '#4a4a4a', { o: [0, .4], seed: 3, z: -6 });
      P.mascot({ expr: 'shade', p: [0, -.55, .5], r: [.02, 0, 0], s: 1.12, legs: 'wide', L: { to: [-1.85, -.95, .35], mid: [-2.25, -.75, .2], hand: 'fist', dir: [1, -.25, .5], s: .82 }, R: { to: [1.85, -.95, .35], mid: [2.25, -.75, .2], hand: 'fist', dir: [-1, -.25, .5], s: .82, mir: 1 } });
      const cards = []; for (let i = 0; i < 8; i++) { const a = PI * (1.06 - i * 1.12 / 7), g = P.props(b => gpu(b, null, null, 1.12, i % 2 ? C.white : C.red)); g.position.set(Math.cos(a) * 3.5, -.35 + Math.sin(a) * 3.0, -1.3 - (i % 2) * .5); g.rotation.set(.1, -Math.cos(a) * .35, a); cards.push([g, a]); }
      floor(P, C.yel, -3.0); P.sfx('轰——！', { p: [-2.9, 2.5, 1.6], s: 1.7, rot: .14, color: C.yel, edge: C.ink }); P.tick = (t, v) => cards.forEach(([g, a], i) => { const r = (3.45 + Math.sin(t * 2.2 + i * .8) * .12) * (.35 + .65 * v); g.position.x = Math.cos(a) * r * 1.04; g.position.y = -.35 + Math.sin(a) * r * .9; });
    },
    P => { // 凌晨三点的走廊
      P.bg(4, C.ink, '#4a4636', C.yel, { seed: 6, z: -7 }); P.inside(b => { for (let i = -9; i < 10; i++) b.add(B.box(.12, .06, 14, 0), C.ink, [i * 1.9, -2.94, -2], [0, -.5, 0], null, { line: 0 }); });
      P.mascot({ expr: 'tired', p: [.6, -.05, .6], r: [.12, -.62, .1], s: 1.12, legs: 'run', rate: 11, breath: 2.4, scarf: [0, -.2, .18], swing: 11, L: { to: [-1.55, -.35, 1.75], mid: [-1.9, -1.1, .9], hand: 'fist', dir: [.05, 1, .1], hold: b => b.at([.05, 1.05, .3], null, 1, b => { b.add(B.cyl(.5, .36, .8, 18), C.red); b.add(B.cyl(.53, .53, .1, 18), C.white, [0, .42, 0]); b.add(B.box(.5, .2, .3, .02), C.white, [0, 0, .32]); b.add(B.cap(.035, 1.1, 6), C.yel, [.12, .85, 0], [0, 0, -.3], null, { line: .5 }); b.add(B.cap(.035, 1.1, 6), C.yel, [.24, .82, 0], [0, 0, -.4], null, { line: .5 }); }) }, R: { to: [1.75, -.2, -1.1], mid: [2.0, -.9, -.5], hand: 'fist', dir: [.2, 1, -.2] } });
      P.props(b => { b.add(B.cyl(2.05, 2.05, .1, 40), C.yel, [-2.7, 1.9, -5.5], [PI / 2, 0, 0]); [[-3.2, 2.3, .34], [-2.2, 1.3, .5], [-2.0, 2.6, .24]].forEach(([x, y, r]) => b.add(B.cyl(r, r, .12, 20), '#E9B400', [x, y, -5.45], [PI / 2, 0, 0], null, { line: .6 })); floor(P, C.yel, -2.95); 
        [0, 1, 2, 3, 4].forEach(i => { const p = [3.0 + i * 1.05, -2.9, -1.3 - (i % 2) * 1.1]; person(b, p, 1.25, [C.red, C.white, C.cyan, C.white, C.red][i], { r: [.1, -.7, .16], amp: .3, ph: i * .9, arms: i % 2 ? 'up' : 'down' }); });
        b.at([3.0, 2.35, -.5], [0, -.2, .1], 1.05, b => { b.add(B.cyl(1.05, 1.05, .25, 30), C.white, null, [PI / 2, 0, 0]); b.add(B.tor(1.05, .12, 0, 32), C.red); b.add(B.box(.1, .75, .06, 0), C.ink, [0, .34, .17], null, null, { line: 0 }); b.add(B.box(.6, .13, .06, 0), C.ink, [.26, 0, .17], null, null, { line: 0 }); for (let i = 0; i < 12; i++) b.add(B.box(.05, .16, .05, 0), C.ink, [Math.cos(i * PI / 6) * .84, Math.sin(i * PI / 6) * .84, .14], [0, 0, i * PI / 6 + PI / 2], null, { line: 0 }); }); });
      P.sfx('哒哒哒哒', { p: [2.9, -2.35, 2.0], s: 1.4, rot: -.08, color: C.white, edge: C.ink, grow: .5 });
    },
    P => { // 百人社团
      P.bg(3, C.white, C.yel, C.red, { o: [0, 1.0], seed: 7, z: -7 });
      P.mascot({ expr: 'happy', p: [0, .75, .2], s: 1.16, legs: 'jump', hover: .3, rate: 5, breath: 2, swing: 8, L: { to: [-2.1, 1.1, .3], mid: [-2.0, -.3, .3], hand: 'open' }, R: { to: [2.1, 1.1, .3], mid: [2.0, -.3, .3], hand: 'open', mir: 1 } });
      P.props(b => { const cs = [C.red, C.ink, C.white, C.cyan, C.yel, C.white]; let n = 0; for (let r = 0; r < 6 && n < 101; r++) { const c = [13, 15, 17, 18, 19, 19][r]; for (let i = 0; i < c && n < 101; i++, n++) { person(b, [(i - (c - 1) / 2) * .92 + R(-.12, .12), -4.05 + r * .42, 1.7 - r * 1.05], 1.06, cs[Math.floor(R(0, 6))], { arms: R(0, 1) > .45 ? 'up' : 'down', amp: R(.08, .32) }); } }
        for (let i = 0; i < 40; i++) b.add(B.box(.24, .12, .03, 0), cs[i % 5], [R(-5, 5), R(-.5, 4), R(-3, 1.6)], [R(0, 6), R(0, 6), R(0, 6)], null, { wob: [R(0, 6), -.3], line: .7 }); });
      P.sfx('哇啊！', { p: [4.0, 2.0, 1.7], s: 1.8, rot: -.14, color: C.red, grow: .4 });
    },
    P => { // 玻璃柜里，还在运行
      P.bg(0, C.paper, C.ink, C.ink, { seed: 1, z: -6 });
      P.mascot({ expr: 'calm', p: [0, .62, -.5], s: .98, legs: 'stand', wave: 'R', R: { to: [1.8, .65, .55], mid: [1.95, -.55, .4], hand: 'open', dir: [.08, 1, .05], mir: 1 }, L: { to: [-1.55, -1.2, .6], mid: [-1.8, -1.0, .3], hand: 'fist', dir: [.4, -1, .3] } });
      P.props(b => { [-1, 1].forEach(k => { for (let i = 0; i < 4; i++) b.add(B.cyl(.5, .58, 12, 14), C.red, [k * (3.9 + i * .75), 0, -2.4 - (i % 2) * .4]); }); floor(P, C.white, -3.4); b.add(B.box(5.4, 1.05, 3.3, .08), C.ink, [0, -2.5, -.5]); b.add(B.box(5.7, .2, 3.6, .06), C.yel, [0, -1.95, -.5]); b.add(B.box(2.2, .5, .08, .03), C.yel, [0, -2.5, 1.18]); [.1, -.1].forEach((y, i) => b.add(B.box(1.6 - i * .5, .07, .06, 0), C.ink, [0, -2.5 + y, 1.23], null, null, { line: 0 }));
        const w = 2.45, d = 1.4, y0 = -1.85, y1 = 3.05;[[-w, -d], [w, -d], [w, d], [-w, d]].forEach(([x, z]) => b.add(B.box(.1, y1 - y0, .1, 0), C.ink, [x, (y0 + y1) / 2, z - .5], null, null, { line: .3 })); b.add(B.box(w * 2 + .3, .24, d * 2 + .3, .05), C.ink, [0, y1 + .08, -.5]);
        b.add(B.ext([[-2.0, .9], [-1.2, 2.7], [-.95, 2.7], [-1.75, .9]], .01), C.white, [-.25, .1, .9], null, null, { line: 0 }); b.add(B.ext([[-1.55, .9], [-.75, 2.7], [-.65, 2.7], [-1.45, .9]], .01), C.white, [-.25, .1, .9], null, null, { line: 0 }); });
      P.props(b => { [[-3.1, -4.1, 2.4, 1.9, C.cyan, 'down'], [2.75, -4.3, 2.6, 2.0, C.red, 'up'], [-1.55, -4.75, 2.9, 1.65, C.white, 'up'], [4.3, -4.2, 2.2, 1.8, C.white, 'down']].forEach(([x, y, z, s, c, a], i) => person(b, [x, y, z], s, c, { r: [0, PI + (x > 0 ? .3 : -.3), 0], back: 1, hair: i % 4, arms: a, amp: .05 })); });
      P.sfx('还在运行！', { p: [-2.5, 1.75, 1.9], s: 1.0, rot: .12, color: C.red, font: 'Smiley Sans' });
    }
  ];

  /* ---- 通知：手持喇叭 ---- */
  const NOTICE = P => { P.bg(1, C.red, C.ink, '#B81D14', { o: [0, .5], seed: 4, z: -4 });
    const m = P.mascot({ expr: 'shout', p: [-.1, .1, .1], r: [.04, .3, -.06], s: 1.2, legs: 'wide', hover: .03, rate: 6, breath: 1.6, tilt: .16, scarf: [0, -2.4, .3], scarfAt: [-.95, -.52, .4], R: { to: [1.75, -.35, 1.65], mid: [1.95, -1.0, .8], hand: 'fist', dir: [-.1, 1, .1], s: 1.15, hold: b => b.at([.1, 1.1, .35], [0, -.1, -1.35], 1.1, b => { b.add(B.cyl(.95, .3, 1.5, 24), C.yel, [0, .75, 0]); b.add(B.tor(.95, .11, 0, 28), C.white, [0, 1.5, 0], [PI / 2, 0, 0]); b.add(B.cyl(.8, .8, .05, 24), C.ink, [0, 1.44, 0]); b.add(B.cyl(.32, .36, .45, 16), C.ink, [0, -.2, 0]); b.add(B.cyl(.2, .2, .2, 12), C.white, [0, -.5, 0]); }) }, L: { to: [-1.95, .35, .2], mid: [-2.0, -.8, .2], hand: 'fist', dir: [-.1, 1, .1] } });
    P.sfx('通知！', { p: [-1.35, 2.95, 1.2], s: 1.6, rot: .13, color: C.yel, edge: C.ink }); return m; };

  /* ---- 登场人物（六个项目） ---- */
  const eyes = (b, p, s, c, sp) => { sp = sp || .3; const w = c === C.white; [-1, 1].forEach(k => { b.add(B.sph(.17, 14), c || C.ink, [p[0] + k * sp, p[1], p[2]], null, [s * (w ? 1.35 : 1), s * 1.5, s * .5], { line: w ? .8 : 0 }); if (w) { b.add(B.sph(.09, 10), C.ink, [p[0] + k * (sp - .04), p[1], p[2] + .07 * s], null, [s, s * 1.4, s * .5], { line: 0 }); return; } b.add(B.sph(.06, 8), '#ffffff', [p[0] + k * sp - .05, p[1] + .1 * s, p[2] + .08 * s], null, s, { line: 0 }); }); };
  const smile = (b, p, r, c) => b.add(B.tor(r, .05, PI * .8, 14), c || C.ink, p, [0, 0, PI * 1.1], null, { line: 0 });
  const limb = (b, a, m, c, r, col) => b.add(B.tube([a, m, c], r || .12, 12), col || C.ink, null, null, null, { line: .4 });
  const feet = (b, y, c, w) => [-1, 1].forEach(k => { limb(b, [k * .35, y + .7, 0], [k * (w || .45), y + .4, .05], [k * (w || .45), y + .12, .05], .13); b.add(B.box(.52, .3, .8, .13), c, [k * (w || .45), y, .16]); });
  const CAST = {
    '#handshake'(P) { P.bg(1, C.yel, C.ink, C.white, { o: [0, .5], seed: 2 });
      const g = P.props(b => { arm6(b, [[0, -2.5, 0], [-.75, -.6, 0], [.35, .95, .1]]); b.at([.35, 1.35, .15], [0, -.1, -.05], 1, b => { b.add(B.box(1.7, 1.25, 1.1, .3), C.white); b.add(B.box(1.35, .78, .2, .15), C.ink, [0, 0, .5]); eyes(b, [0, .04, .62], 1.15, C.yel, .33); b.add(B.cyl(.05, .05, .5, 8), C.ink, [.5, .8, 0]); b.add(B.sph(.15, 12), C.red, [.5, 1.1, 0]); }); });
      const h = P.props(b => { limb(b, [0, 0, 0], [.7, -.8, .7], [1.2, -.5, 1.6], .16); b.at([1.2, -.5, 1.6], [.5, 0, -.35], 1.2, b => hand(b, 'open')); }); h.position.set(.85, .3, .3); const l = P.props(b => { limb(b, [0, 0, 0], [-.6, -.7, .3], [-1.05, .1, .7], .16); b.at([-1.05, .1, .7], [0, 0, .3], 1.05, b => hand(b, 'open')); }); l.position.set(-.55, .9, .3); P.tick = t => { h.rotation.x = Math.sin(t * 5) * .1; l.rotation.z = Math.sin(t * 5 + 1) * .16; g.rotation.y = Math.sin(t * 1.4) * .12; }; },
    '#src-1b'(P) { P.bg(0, C.white, C.cyan, C.cyan, { seed: 2 });
      P.props(b => { [[C.red, 2.6], [C.ink, 2.3], [C.yel, 2.45], [C.white, 2.1]].forEach(([c, w], i) => b.add(B.box(w, .42, 1.7, .06), c, [i % 2 * .12 - .06, -2.6 + i * .43, 0], [0, i * .2 - .3, 0])); });
      const g = P.props(b => { b.add(B.box(2.3, 1.75, 1.2, .42), C.white, [0, .6, 0]); b.add(B.ext([[-.3, 0], [-.95, -.75], [.35, 0]], .4, .05), C.white, [-.3, -.18, -.2]); eyes(b, [0, .72, .62], 1.35, C.ink, .45); smile(b, [0, .45, .63], .2); [-1, 1].forEach(k => b.add(B.sph(.14, 10), '#FF8F7A', [k * .8, .42, .56], null, [1.2, .7, .4], { line: 0 })); b.add(B.cyl(.62, .62, .32, 20), C.ink, [.1, 1.6, 0], [.08, 0, -.1]); b.add(B.box(1.7, .12, 1.7, .03), C.ink, [.13, 1.84, 0], [.08, .7, -.1]); limb(b, [.13, 1.9, 0], [.9, 1.95, .3], [1.05, 1.35, .5], .035, C.yel); b.add(B.cyl(.06, .16, .4, 10), C.yel, [1.05, 1.18, .5]);
        limb(b, [-1.1, .3, .1], [-1.6, .3, .4], [-1.45, 1.0, .7], .1); b.at([-1.45, 1.0, .7], [0, 0, .1], .62, b => hand(b, 'point')); limb(b, [1.1, .3, .1], [1.5, -.2, .4], [1.0, -.3, .9], .1); b.at([1.0, -.3, .9], [0, 0, .6], .62, b => hand(b, 'fist')); }); P.tick = t => { g.position.y = Math.abs(Math.sin(t * 3)) * .14; g.rotation.z = Math.sin(t * 3) * .04; }; },
    '#glassbox'(P) { P.bg(1, C.ink, C.cyan, '#444', { o: [0, 1], seed: 5 });
      const br = P.props(b => { for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 25 * 2, r = Math.sqrt(1 - y * y); b.add(B.sph(.27, 9), i % 6 === 2 ? C.yel : '#FF8F7A', [Math.cos(a) * r * .72, y * .56, Math.sin(a) * r * .66], null, null, { wob: [i, -.04] }); } b.add(B.sph(.6, 12), C.red, null, null, [1.05, .8, 1]); }); br.position.set(0, 1.25, 0);
      P.props(b => { b.add(B.lathe([[.0, .1], [.75, .1], [.9, -.5], [1.15, -1.9], [1.35, -2.55], [0, -2.55]], 24), C.white); b.add(B.tor(.86, .16, 0, 26), C.yel, [0, .08, 0], [PI / 2, 0, 0]); [-1, 1].forEach(k => b.add(B.ext([[0, 0], [k * .7, .05], [k * .5, -.9]], .1), C.ink, [0, -.02, .82], [.12, 0, 0])); [0, 1, 2].forEach(i => b.add(B.sph(.09, 8), C.ink, [0, -1.15 - i * .42, 1.05 + i * .08], null, null, { line: 0 })); limb(b, [.95, -.5, .1], [1.75, -.9, .4], [1.55, .1, .9], .14); b.at([1.55, .1, .9], [0, 0, -.1], .85, b => { hand(b, 'fist'); b.at([0, .9, .3], null, 1, b => { b.add(B.tor(.5, .1, 0, 24), C.red, [0, .75, 0]); b.add(B.cap(.09, .6), C.ink, [0, 0, 0]); }); }); limb(b, [-.95, -.5, .1], [-1.6, -1.2, .4], [-.9, -1.3, 1.1], .14); b.at([-.9, -1.3, 1.1], [0, 0, -1.2], .8, b => hand(b, 'fist')); eyes(b, [0, .82, 1.2], 1.45, C.white, .4); smile(b, [0, .5, 1.32], .16); b.add(B.box(.3, .5, .7, .1), C.ink, [-.5, -2.7, .3]); b.add(B.box(.3, .5, .7, .1), C.ink, [.5, -2.7, .3]); });
      P.glass(B.sph(1.38, 32), [0, 1.3, 0]); P.tick = t => { br.rotation.y = t * .7; }; },
    '#queueman'(P) { P.bg(3, C.white, C.red, '#B81D14', { o: [0, .4], seed: 3 });
      const cape = P.props(b => b.add(B.ext([[-.7, 0], [.7, 0], [1.9, -3.1], [1.1, -2.85], [.6, -3.3], [0, -2.95], [-.7, -3.35], [-1.2, -2.9], [-1.9, -3.2]], .08), C.ink, [0, .35, -.75], [.18, 0, 0]));
      P.props(b => { b.add(B.box(1.5, 2.55, 1.1, .28), C.yel, [0, 1.05, 0]); [[1.8, C.red], [1.05, C.white], [.3, C.cyan]].forEach(([y, c], i) => { b.add(B.cyl(.4, .4, .2, 22), C.ink, [0, y, .5], [PI / 2, 0, 0]); if (i !== 1) b.add(B.sph(.33, 16), c, [0, y, .56], null, [1, 1, .45], { line: 0 }); b.add(B.cyl(.46, .46, .5, 18, 1), C.ink, [0, y + .04, .7], [PI / 2, 0, 0], [1, 1, .5], { line: .3 }); }); b.add(B.box(1.66, .5, .3, .1), C.ink, [0, 1.05, .5]); eyes(b, [0, 1.05, .72], 1.05, C.white, .36);
        b.add(B.box(1.35, 1.35, .85, .2), C.red, [0, -.85, 0]); b.add(B.ext(star(5, .42, .19), .06), C.yel, [0, -.75, .42]); b.add(B.box(1.45, .24, .95, .06), C.ink, [0, -1.42, 0]); feet(b, -2.6, C.ink, .5); [-1, 1].forEach(k => limb(b, [k * .35, -1.5, 0], [k * .48, -1.9, .1], [k * .5, -2.4, .05], .2, C.red)); limb(b, [.65, -.4, .1], [1.25, -.6, .7], [1.05, .1, 1.5], .15, C.red); b.at([1.05, .1, 1.5], [.1, 0, -.1], 1.15, b => hand(b, 'open')); limb(b, [-.65, -.4, .1], [-1.35, -.5, .1], [-1.0, -1.15, .5], .15, C.red); b.at([-1.0, -1.15, .5], [0, 0, -1.3], .85, b => hand(b, 'fist')); }); P.tick = t => { cape.rotation.x = Math.sin(t * 5) * .06; cape.scale.x = 1 + Math.sin(t * 4) * .05; }; },
    '#alchemist'(P) { P.bg(4, C.ink, '#5a4a10', C.yel, { seed: 9, z: -5 });
      const pg = []; for (let i = 0; i < 5; i++) { const g = P.props(b => { b.add(B.box(.95, .85, .05, 0), C.white); b.add(B.box(.95, .22, .07, 0), i % 2 ? C.red : C.cyan, [0, .32, 0]); for (let k = 0; k < 6; k++) b.add(B.box(.16, .13, .07, 0), k === 1 ? C.yel : C.ink, [-.28 + (k % 3) * .28, .02 - Math.floor(k / 3) * .24, 0], null, null, { line: 0 }); }); pg.push(g); }
      const g = P.props(b => { b.add(B.lathe([[0, -2.45], [.9, -2.4], [1.42, -1.75], [1.42, -1.1], [.95, -.35], [.5, .05], [.5, .5], [.62, .55], [.62, .72], [0, .72]], 28), C.cyan); b.add(B.cyl(.4, .4, .3, 16), '#C98B4A', [0, .85, 0]); eyes(b, [0, -1.05, 1.36], 1.5, C.ink, .42); smile(b, [0, -1.4, 1.4], .24); b.add(B.sph(.2, 10), C.white, [-.75, -.55, 1.0], null, [1, 1.6, .5], { line: 0 });
        b.at([0, 1.1, 0], [.12, 0, .12], 1.05, b => { b.add(B.cyl(1.45, 1.45, .1, 28), C.ink); b.add(B.cyl(.4, .85, .95, 20), C.ink, [0, .5, 0]); b.add(B.cyl(.87, .9, .22, 20), C.red, [0, .16, 0]); b.add(B.cyl(.08, .42, .9, 16), C.ink, [.16, 1.32, 0], [0, 0, -.35]); b.add(B.ext(star(5, .24, .11), .06), C.yel, [0, .6, .66]); });
        limb(b, [1.3, -1.3, .2], [1.9, -1.4, .5], [1.75, -.4, .8], .12); b.at([1.75, -.4, .8], [0, 0, -.15], .85, b => { hand(b, 'fist'); b.add(B.cap(.07, 1.5), C.yel, [0, 1.1, .3]); b.add(B.ext(star(5, .42, .18), .1), C.red, [0, 2.1, .25]); }); limb(b, [-1.3, -1.3, .2], [-1.9, -1.2, .5], [-1.6, -.3, .8], .12); b.at([-1.6, -.3, .8], [0, 0, .2], .85, b => hand(b, 'open')); [-1, 1].forEach(k => b.add(B.box(.6, .34, .85, .13), C.red, [k * .55, -2.55, .3])); }); P.tick = t => { g.rotation.z = Math.sin(t * 2.4) * .06; pg.forEach((q, i) => { const a = t * .9 + i * PI * .4; q.position.set(Math.cos(a) * 2.0, .7 + Math.sin(a * 1.3) * 1.5, Math.sin(a) * 1.5 - .1); q.rotation.set(.2, Math.sin(a) * .7, a * .2); }); }; },
    '#echo'(P) { P.bg(5, C.cyan, C.ink, C.ink, { o: [0, .8], seed: 6 });
      const rings = []; for (let i = 0; i < 4; i++) rings.push(P.props(b => b.add(B.tor(1, .05, 0, 36), i % 2 ? C.white : C.yel, null, null, null, { line: .7 })));
      const g = P.props(b => { b.add(B.box(2.0, 1.55, 1.2, .24), C.red, [0, -1.35, 0]); b.add(B.box(1.6, 1.0, .12, .1), C.white, [0, -1.3, .58]); eyes(b, [0, -1.18, .68], 1.2, C.ink, .38); smile(b, [0, -1.42, .67], .18); b.add(B.cyl(.18, .18, .2, 12), C.yel, [.7, -.5, .2]); b.add(B.cyl(.18, .18, .2, 12), C.ink, [.25, -.5, .2]); feet(b, -2.65, C.ink, .5);
        b.at([-.05, .15, -.1], [.62, .1, 0], .86, b => { b.add(B.lathe([[.12, -.7], [.16, 0], [.3, .55], [.7, 1.05], [1.45, 1.35], [1.55, 1.45], [1.4, 1.46], [.62, 1.2], [.2, .7], [0, .6]], 28), C.yel); b.add(B.sph(.3, 14), C.ink, [0, .95, 0]); }); b.add(B.tube([[-.1, -.65, -.2], [-.1, -.3, -.5], [-.1, -.45, -.4]], .16), C.ink); limb(b, [1.0, -1.2, .1], [1.6, -1.2, .4], [1.55, -.4, .7], .12); b.at([1.55, -.4, .7], [0, 0, -.2], .8, b => hand(b, 'open')); limb(b, [-1.0, -1.2, .1], [-1.6, -1.6, .4], [-1.6, -1.0, .8], .12); b.at([-1.6, -1.0, .8], [0, 0, .2], .8, b => hand(b, 'thumb')); }); P.tick = t => { g.rotation.z = Math.sin(t * 3) * .05; rings.forEach((r, i) => { const k = (t * .5 + i / 4) % 1; r.scale.setScalar(1.15 + k * 1.5); r.position.set(-.05, 1.25 + k * .75, .3 + k * .8); r.rotation.x = -.95; r.visible = k < .96; }); }; }
  };

  /* ---- 下集预告（四条新闻） ---- */
  const NEWS = [
    P => { CAST['#glassbox'](P); P.bgm.material.uniforms.cA.value.set(C.red); P.bgm.material.uniforms.cB.value.set(C.ink); P.bgm.material.uniforms.cC.value.set('#B81D14'); P.fit = 1.12;
      P.props(b => { b.at([-2.7, -.6, .7], [0, .2, .1], 1.15, b => { b.add(B.lathe([[0, -.7], [.65, -.7], [.6, -.5], [.16, -.35], [.14, 0], [.5, .25], [.72, .8], [.74, 1.15], [0, 1.1]], 24), C.yel); [-1, 1].forEach(k => b.add(B.tor(.34, .08, PI * 1.1, 14), C.yel, [k * .72, .65, 0], [0, 0, k > 0 ? -PI * .55 : PI * .45])); b.add(B.box(1.2, .35, .9, .05), C.ink, [0, -.9, 0]); b.add(B.ext(star(5, .28, .12), .06), C.red, [0, .65, .66]); }); [[2.7, -2.75, .4, C.cyan], [3.6, -2.75, 0, C.yel], [-3.9, -2.75, 0, C.white]].forEach(([x, y, z, c], i) => person(b, [x, y, z], 1.45, c, { arms: 'up', amp: .22, hair: i })); }); P.sfx('入围！', { p: [-2.3, 1.95, 1.2], s: 1.6, rot: .12, color: C.yel, edge: C.ink }); },
    P => { P.bg(2, C.yel, C.ink, C.red, { seed: 3 }); P.fit = 1; floor(P, C.white, -2.5); P.props(b => { let n = 0; for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++, n++) { const w = { wob: [R(0, 6), .3] }, c = [C.red, C.white, C.cyan, C.ink, C.white][n % 5]; b.at([-3.9 + i * 1.28 + r * .35, -2.4 + r * .15, 1.6 - r * 1.7], [0, .5, .1], 1, b => { b.add(B.box(.86, .8, .7, .2), c, [0, .75, 0], null, null, w); b.add(B.box(.62, .4, .1, .08), c === C.ink ? C.yel : C.ink, [0, .8, .34], null, null, { wob: w.wob, line: .5 }); [-1, 1].forEach(k => { b.add(B.sph(.075, 8), c === C.ink ? C.ink : C.white, [k * .14, .8, .41], null, [1, 1.4, .5], { wob: w.wob, line: 0 }); b.add(B.cap(.06, .2, 6), C.ink, [k * .2, .24, k * .15], [k * .5, 0, 0], null, { wob: w.wob, line: .4 }); }); b.add(B.cyl(.03, .03, .3, 6), C.ink, [.1, 1.3, 0], null, null, w); b.add(B.sph(.09, 8), C.yel, [.1, 1.48, 0], null, null, w); }); }
        b.add(B.cyl(1.5, 1.5, .1, 36), C.white, [2.6, 1.5, -4], [PI / 2, 0, 0]); }); P.sfx('跑起来！', { p: [-.3, 1.75, 1.2], s: 1.55, rot: .08, color: C.ink, edge: C.white, font: 'Smiley Sans' }); },
    P => { CAST['#src-1b'](P); P.fit = 1.05; P.bgm.material.uniforms.cB.value.set(C.ink); P.props(b => { for (let i = 0; i < 17; i++) { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); b.add(B.sph(.42, 5), i % 5 === 2 ? C.yel : C.white, [s * (2.0 + (k % 3) * .95) + R(-.2, .2), -1.7 + k * .5 - (k % 3) * .2, .4 - (k % 3) * .5], [R(0, 6), R(0, 6), 0], R(.75, 1.15), { wob: [i, -.12] }); } }); P.sfx('失败×17', { p: [1.9, 2.3, 1.3], s: 1.2, rot: -.1, color: C.red, font: 'Smiley Sans' }); },
    P => { P.bg(3, C.yel, C.white, C.cyan, { o: [0, .6], seed: 9, z: -6 }); P.fit = 1; P.mascot({ expr: 'wink', p: [1.6, -.05, 0], r: [0, -.2, .06], s: 1.08, legs: 'jump', hover: .12, wave: 'R', R: { to: [2.0, .8, .4], mid: [2.0, -.5, .3], hand: 'open', mir: 1 }, L: { to: [-1.7, -.2, 1.2], mid: [-1.9, -.9, .7], hand: 'fist', dir: [0, 1, .1], hold: b => b.at([0, 1.2, .3], [0, 0, .15], 1, b => { b.add(B.cap(.06, 1.6), C.ink, [0, .3, 0]); b.add(B.ext([[0, 0], [1.7, .1], [1.35, .55], [1.7, 1.0], [0, 1.1]], .06), C.red, [-.02, .45, 0]); }) } });
      floor(P, C.red, -2.9); P.props(b => { for (let i = 0; i < 34; i++) person(b, [-6.4 + (i % 17) * .82 + R(-.15, .15), -3.4 + (i > 16 ? .35 : 0), i > 16 ? -1.5 : 1.5], 1.02, [C.red, C.ink, C.white, C.cyan, C.yel][Math.floor(R(0, 5))], { arms: R(0, 1) > .5 ? 'up' : 'down', amp: R(.05, .3) }); }); P.sfx('欢迎！', { p: [-2.4, 1.9, 1.3], s: 1.75, rot: .12, color: C.red }); }
  ];
  const FOOT = P => { const m = P.mascot({ expr: 'happy', p: [0, 0, 0], r: [0, -.18, 0], s: 1, legs: 'stand', wave: 'R', R: { to: [2.0, .75, .4], mid: [2.05, -.55, .3], hand: 'open', dir: [.1, 1, 0], mir: 1 }, L: { to: [-1.4, -1.15, .8], mid: [-2.0, -1.0, .3], hand: 'fist', dir: [1, -.1, .3] } }); return m; };
  window.SCENES = { HERO, EP, NOTICE, CAST, NEWS, FOOT };
})();
