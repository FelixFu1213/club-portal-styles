/* 排版台：整张网页是一张长长的字盘。1 世界单位 = 1 格字；页面像素与纸面高度的平面严格对应（移轴投影），
   所以 DOM 文字压在 3D 的纸上不会错位，而所有立起来的东西都能看见侧面。 */
(function () {
  const C = window.CLUB, root = document.documentElement, reduce = TT.reduce;
  if (!window.THREE) return;
  const cv = document.getElementById('gl'); let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return; }
  root.classList.add('gl');
  cv.addEventListener('webglcontextlost', () => { root.classList.remove('gl'); dead = true; });

  const T = 1.5, HX = .4725, TAU = Math.PI * 2, L = new THREE.Vector3(-.70, .76, -.38).normalize();
  const small = Math.min(innerWidth, innerHeight) < 600;
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, outB = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let dead = false, U = 64, W = 0, H = 0, ov = 0, cols = 22, dpr = 1, pageRows = 0, need = 3;

  /* ---------- 字模图集 ---------- */
  const corpus = [...new Set((C.name + C.kind + C.slogan + C.intro + JSON.stringify([C.timeline, C.notices, C.projects, C.news]).replace(/"[a-z]+":/g, '')).replace(/[\s"'{}\[\]:,，。、：；「」《》（）.#\-a-z_]/g, ''))];
  const setChars = [...new Set([...document.querySelectorAll('.set .c')].map(e => e.textContent))];
  const hiChars = [...new Set([...C.name + '急', ...[...document.querySelectorAll('.title .c,.close .c')].map(e => e.textContent)])];
  const loChars = [...new Set([...corpus, ...setChars])];
  const mkCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // R：微糊的字形（阈值化后边缘锐利、可取斜面法线）  G：大范围模糊（笔画根部 AO）
  function bake(src, r1, r2, out) {
    const w = src.width, h = src.height, g = out.getContext('2d'), t = mkCv(w, h), tg = t.getContext('2d');
    const layer = (r, col, op) => {
      tg.globalCompositeOperation = 'source-over'; tg.filter = 'none'; tg.fillStyle = '#000'; tg.fillRect(0, 0, w, h);
      tg.filter = `blur(${r}px)`; tg.drawImage(src, 0, 0); tg.filter = 'none';
      tg.globalCompositeOperation = 'multiply'; tg.fillStyle = col; tg.fillRect(0, 0, w, h);
      g.globalCompositeOperation = op; g.drawImage(t, 0, 0);
    };
    layer(r1, '#f00', 'source-over'); layer(r2, '#0f0', 'lighter'); return out;
  }
  const texOf = c => { const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  function mkAtlas(chars, tile, per) {
    const h = Math.ceil(chars.length / per) * tile, w = per * tile, c = mkCv(w, h), map = new Map();
    chars.forEach((ch, i) => map.set(ch, [(i % per) * tile / w, 1 - ((i / per | 0) + 1) * tile / h, tile / w, tile / h]));
    const a = { map, tex: texOf(c), draw() {
      const s = mkCv(w, h), g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.font = `900 ${tile * .78}px "Noto Serif SC"`;
      chars.forEach((ch, i) => { const x = (i % per + .5) * tile, y = ((i / per | 0) + .5) * tile, m = g.measureText(ch);
        const cjk = ch.charCodeAt(0) > 0x2e80 && !'，。「」'.includes(ch), dy = '，。'.includes(ch) ? tile * .28 : '「」'.includes(ch) ? tile * .285 : cjk ? tile * .285 : (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
        g.lineWidth = tile * (tile > 200 ? .007 : .014); g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(ch, x, y + dy); g.fillText(ch, x, y + dy); });
      bake(s, tile * .009, tile * .055, c); a.tex.needsUpdate = true; } };
    return a;
  }
  // 图集非正方时 u/v 尺度不同：把图集补成正方，着色器里只用一个 tile 尺寸
  const square = (n, tile) => Math.ceil(Math.sqrt(n));
  const LT = small ? 96 : 128, HT = small ? 256 : 384;
  const lo = mkAtlas(loChars.concat(Array(Math.max(0, square(loChars.length) ** 2 - loChars.length)).fill(' ')), LT, square(loChars.length));
  const hi = mkAtlas(hiChars.concat(Array(Math.max(0, square(hiChars.length) ** 2 - hiChars.length)).fill(' ')), HT, square(hiChars.length));
  const noise = (() => { // 可平铺的值噪声：r 细纤维 g 中 b 颗粒
    const n = 256, d = new Uint8Array(n * n * 4), oct = (per) => { const g = new Float32Array(per * per).map(rnd); return (x, y) => { const X = x / n * per, Y = y / n * per, i = X | 0, j = Y | 0, f = X - i, e = Y - j, s = f * f * (3 - 2 * f), t = e * e * (3 - 2 * e), a = g[(j % per) * per + i % per], b = g[(j % per) * per + (i + 1) % per], c = g[((j + 1) % per) * per + i % per], q = g[((j + 1) % per) * per + (i + 1) % per]; return mix(mix(a, b, s), mix(c, q, s), t); }; };
    const a = oct(16), b = oct(64), c = oct(128), e = oct(32), f = oct(90);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; d[k] = 255 * (a(x, y) * .4 + b(x, y) * .35 + c(x, y) * .25); d[k + 1] = 255 * (e(x, y) * .6 + c(x, y) * .4); d[k + 2] = 255 * (f(x, y) * .65 + c(x, y) * .35); d[k + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();

  /* ---------- 场景 ---------- */
  const SMS = 1536, rt = new THREE.WebGLRenderTarget(SMS, SMS, { depthTexture: new THREE.DepthTexture(SMS, SMS, THREE.UnsignedShortType) });
  rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.NearestFilter;
  const G = { uCam: { value: new THREE.Vector3() }, uL: { value: L }, uSD: { value: rt.depthTexture }, uNoise: { value: noise }, uLo: { value: lo.tex }, uHi: { value: hi.tex }, uSM: { value: new THREE.Matrix4() }, uLR: { value: new THREE.Matrix3() },
    uRange: { value: 60 }, uExt: { value: 30 }, uTop: { value: T }, uRes: { value: new THREE.Vector2(1, 1) }, uTaps: { value: small ? 9 : 12 }, uPom: { value: small ? 7 : 10 }, uSub: { value: small ? 2 : 4 }, uClay: { value: new THREE.Vector3(.425, .398, .340) }, uHalf: { value: new THREE.Vector3(HX, T / 2, HX) } };
  const scene = new THREE.Scene(), cam = new THREE.Camera(), lc = new THREE.OrthographicCamera(-1, 1, 1, -1, 4, 64), meshes = [];
  const mats = (def, extra = {}) => { const u = Object.assign({}, G, extra), o = { uniforms: u, vertexShader: TTGL.vert, defines: { [def]: 1 }, side: def === 'PAPER' ? THREE.DoubleSide : THREE.FrontSide };
    return [new THREE.ShaderMaterial({ ...o, fragmentShader: TTGL.frag }), new THREE.ShaderMaterial({ ...o, fragmentShader: TTGL.depthFrag, colorWrite: false }), u]; };
  const add = (m, ms) => { m.userData.ms = ms; m.frustumCulled = false; scene.add(m); meshes.push(m); return m; };
  const CAP = 5200, sg = new THREE.RoundedBoxGeometry(HX * 2, T, HX * 2, 1, .05);
  const aTile = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), aLook = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4), aNb = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
  sg.setAttribute('aTile', aTile); sg.setAttribute('aLook', aLook); sg.setAttribute('aNb', aNb);
  let ms = mats('SORT'); const sorts = add(new THREE.InstancedMesh(sg, ms[0], CAP), ms);
  [aTile, aLook, aNb, sorts.instanceMatrix].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
  sorts.userData.geo = [sg, new THREE.BoxGeometry(HX * 2 - .012, T - .012, HX * 2 - .012)]; sorts.renderOrder = 2;
  const mg = new THREE.BoxGeometry(1, 1, 1), mLook = new THREE.InstancedBufferAttribute(new Float32Array(400 * 4), 4); mg.setAttribute('aLook', mLook);
  ms = mats('METAL'); const metal = add(new THREE.InstancedMesh(mg, ms[0], 400), ms); metal.renderOrder = 4;
  const pg = new THREE.PlaneGeometry(1, 1, 36, 36).rotateX(-Math.PI / 2);

  /* ---------- 排版：读 DOM，铺字盘 ---------- */
  let grid = new Map(), groups = [], papers = [], blocks = [], hero = null, stamp = null, proofRect = null;
  const key = (r, c) => (r + 40) * 128 + c + 40, at = (r, c) => grid.get(key(r, c));
  const rectOf = el => { const b = el.getBoundingClientRect(), y = scrollY; return { x: b.left / U, y: (b.top + y) / U, w: b.width / U, h: b.height / U, cx: (b.left + b.width / 2) / U, cy: (b.top + y + b.height / 2) / U }; };
  const tileOf = (ch, big) => { const a = big && hi.map.has(ch) ? hi : lo, t = a.map.get(ch) || lo.map.get('字') || lo.map.values().next().value; return [t[0], t[1], t[2], a === hi ? 1 : 0]; };

  function layout() {
    seed = 20190901; U = TT.setU(); W = root.clientWidth; H = innerHeight; cols = Math.round(W / U); ov = Math.round(small ? 120 : 64);
    document.querySelectorAll('[data-tray],.slip').forEach(e => { e.style.removeProperty('--snap'); if (e.matches('[data-tray]')) e.style.transform = ''; });
    const trays = [...document.querySelectorAll('[data-tray]')].map(el => {
      const b = rectOf(el), w = Math.ceil(b.w - .12), h = Math.ceil(b.h - .12), x = clamp(Math.round(b.x - (w - b.w) / 2), 0, cols - w), y = Math.round(b.y);
      el.style.transform = `translate(${((x + (w - b.w) / 2) - b.x) * U}px,${((y + (h - b.h) / 2) - b.y) * U}px)`; return { x, y, w, h, deep: el.matches('.stick') };
    });
    document.querySelectorAll('.slip').forEach(el => { const b = rectOf(el); el.style.setProperty('--snap', (Math.round(b.y) - b.y) * U + 'px'); });

    // 纸
    papers.forEach(p => { scene.remove(p.m); meshes.splice(meshes.indexOf(p.m), 1); p.mats.forEach(m => m.dispose && m.dispose()); });
    papers = [...document.querySelectorAll("[data-paper]")].filter(el => el.offsetWidth).map((el, i) => {
      const b = rectOf(el), k = el.dataset.paper, tuck = k === 'tuck', z0 = tuck ? b.y - .6 : b.y, h = tuck ? b.h + .6 : b.h, j = () => rnd();
      const cu = k === 'news' ? [.0, .5, .32, .75] : tuck ? [0, 0, .3 + j() * .2, .34 + j() * .3] : k === 'strip' ? [.05 + j() * .1, .1 + j() * .22, .05 + j() * .12, .12 + j() * .25] : [.1 + j() * .2, .3, .1 + j() * .2, .4];
      const mm = mats('PAPER', { uSize: { value: new THREE.Vector2(b.w, h) }, uCurl: { value: new THREE.Vector4(...cu) }, uTuck: { value: tuck ? .6 : -5 }, uBase: { value: T + .075 } });
      mm[0].defines = mm[1].defines = { PAPER: 1 };
      const m = add(new THREE.Mesh(pg, mm[0]), mm); m.position.set(b.x + b.w / 2, 0, z0 + h / 2);
      return { el, m, mats: mm, b, z: z0 + h / 2, tuck, pull: 0, pv: 0, hov: false, z0, h };
    });
    // 画布透明，纸与盘下面各垫一块同色 DOM：WebGL 哪怕漏画，字底下仍是该有的底色
    const un = document.getElementById('under'), pad = (b, c, g = 0) => `<i class="${c}" style="left:${b.x * U - g}px;top:${b.y * U - g}px;width:${b.w * U + g * 2}px;height:${b.h * U + g * 2}px"></i>`;
    un.innerHTML = trays.map(t => pad(t, 'ut')).join('') + papers.map(p => pad(p.b, 'up')).join('');
    const pRects = papers.map(p => ({ x: p.b.x, y: p.b.y, w: p.b.w, h: p.b.h }));

    // 盘与边框
    let mi = 0; const box = (x, y, z, w, h, d, c, sp) => { M4.makeScale(w, h, d).setPosition(x, y, z); metal.setMatrixAt(mi, M4); mLook.setXYZW(mi++, ...c, sp); };
    const steel = [.020, .021, .022], rim = [.27, .275, .28];
    trays.forEach(t => { const x = t.x + t.w / 2, z = t.y + t.h / 2, e = .1, top = T + .03;
      const ph = t.deep ? .34 : 1.05; box(x, ph / 2, z, t.w, ph, t.h, steel, .8);
      box(x, top / 2, t.y + e / 2 + .02, t.w, top, e, rim, 1); box(x, top / 2, t.y + t.h - e / 2 - .02, t.w, top, e, rim, 1);
      box(t.x + e / 2 + .02, top / 2, z, e, top, t.h, rim, 1); box(t.x + t.w - e / 2 - .02, top / 2, z, e, top, t.h, rim, 1); });
    pageRows = Math.ceil(document.body.scrollHeight / U);
    box(cols / 2, -.05, pageRows / 2, cols + 60, .1, pageRows + 80, [.05, .052, .05], .1);
    metal.count = mi; metal.instanceMatrix.needsUpdate = true; mLook.needsUpdate = true;

    // 首屏三枚大字的窝
    const HS = W >= 900 ? 4 : 3, hc = [...C.name], horiz = W >= 600;
    const hx0 = horiz ? 2 : 1, hz0 = horiz ? Math.max(1, Math.round(H / U * .5 - 4.9)) : 2, gap = horiz ? 1 : 0;
    const cells = hc.map((ch, i) => horiz ? { x: hx0 + i * (HS + gap), z: hz0 } : { x: hx0 - (i % 2 ? 0 : 0), z: hz0 + i * (HS + gap) });
    const old = hero; hero = { t: old ? old.t : reduce ? 9 : -.15, s: HS, items: hc.map((ch, i) => ({ ch, tile: tileOf(ch, true), x: cells[i].x + HS / 2, z: cells[i].z + HS / 2, r: rnd(), hit: old ? 1 : 0 })) };

    // 字盘
    grid = new Map(); const hit = (r, c, b, m) => c + 1 > b.x + m && c < b.x + b.w - m && r + 1 > b.y + m && r < b.y + b.h - m, full = (r, c, b) => c >= b.x + .06 && c + 1 <= b.x + b.w - .06 && r >= b.y + .06 && r + 1 <= b.y + b.h - .06;
    for (let r = -22; r < pageRows + 5; r++) { const ex = r < 26 ? 16 : 3; for (let c = -ex; c < cols + ex; c++) {
      const o = { r, c, st: 0, h: 0, v: 0, lock: false, fly: null }; grid.set(key(r, c), o);
      if (trays.some(t => hit(r, c, t, 0)) ) { o.st = 1; continue; }
      if (hero.items.some((_, i) => { const q = cells[i]; return c >= q.x && c < q.x + HS && r >= q.z && r < q.z + HS; })) { o.st = 2; continue; }
      if (pRects.some(b => full(r, c, b))) { o.st = 3; continue; }
      o.lock = pRects.some(b => hit(r, c, b, 0));
      o.ch = corpus[rnd() * corpus.length | 0]; o.tile = tileOf(o.ch); o.rnd = rnd(); const q = rnd();
      o.lead = rnd() < .085 ? 2 : 0; o.ink = q < .07 ? .55 + rnd() * .35 : q < .3 ? .16 + rnd() * .16 : rnd() * .1;
      o.j = (rnd() - .5) * .07; o.rx = (rnd() - .5) * .022; o.rz = (rnd() - .5) * .022; o.ry = (rnd() - .5) * .022; o.f = 0; o.ft = 0; o.tx = 0; o.tz = 0;
      if (rnd() < .035 && !o.lock) o.j = -.16 - rnd() * .16;
    } }

    // 待排的行：就近从字盘里检字
    const prev = new Map(groups.map(g => [g.el, g]));
    groups = [...document.querySelectorAll('.set')].filter(el => el.offsetParent !== null).map(el => {
      const big = el.matches('.title,.close,.stamp'), isT = el.matches('.title'), inTray = !!el.closest('.stick'), tag = el.matches('.tag'), onPaper = tag || el.closest('.mast'), st = el.matches('.stamp'), cl = el.matches('.close');
      const g = { el, t: 0, on: false, seen: false, items: [], st: isT ? .14 : cl ? .075 : tag ? .1 : .055, dur: st ? 2.2 : isT ? 1.35 : 1.15, stamp: st, name: el.firstChild.textContent };
      const p = prev.get(el); if (p) { g.t = p.t; g.on = p.on; g.seen = p.seen; }
      const cs = [...el.querySelectorAll('.c')]; let y0 = 1e9, y1 = -1e9;
      cs.forEach((c, i) => {
        const b = rectOf(c), s = b.w; y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.h);
        const sy = inTray ? 1 : tag ? .3 : st ? .9 : isT && onPaper ? .62 : .95, hgt = T * sy, top = inTray ? T + .42 + (el.matches('.yr') ? .22 : 0) : onPaper ? T + .09 + hgt : T + .22 + hgt;
        // 候选：附近没被占用的格
        let best = null, bs = 1e9; const want = isT ? 3.6 : 2.6;
        for (let rr = Math.floor(b.cy) - 8; rr <= b.cy + 7; rr++) for (let cc = 0; cc < cols; cc++) { const o = at(rr, cc); if (!o || o.st || o.lock || o.fly) continue;
          const under = Math.abs(cc + .5 - b.cx) < s * .5 + .4 && Math.abs(rr + .5 - b.cy) < s * .5 + .4; if (under) continue;
          const dx = cc + .5 - b.cx, dy = rr + .5 - b.cy, d = Math.hypot(dx * .8, dy), nb = [at(rr, cc + 1), at(rr, cc - 1), at(rr + 1, cc), at(rr - 1, cc)].filter(n => n && n.fly).length;
          const sc = Math.abs(d - want) + nb * 1.6 + rnd() * 2.4 + (dy < 0 ? .5 : 0); if (sc < bs) { bs = sc; best = o; } }
        const ch = c.textContent, f = { g, i, ch, home: best || { r: b.cy | 0, c: b.cx | 0 }, tile: tileOf(ch, big), px: b.cx, py: b.cy, s: s / (HX * 2) * .965, sy, top, hgt, red: el.dataset.red ? 1 : 0, r: rnd(), hit: false, tilt: isT || cl ? .07 : 0 };
        if (best) { best.fly = f; best.lead = 0; best.tile = tileOf(ch); best.ch = ch; best.fill = rnd() < .62; best.fr = best.r + best.c; best.ftile = tileOf(corpus[rnd() * corpus.length | 0]); }
        g.items.push(f);
      });
      g.y0 = y0; g.y1 = y1; g.total = g.dur + (cs.length - 1) * g.st; if (st) stamp = g; return g;
    });
    if (stamp) { const im = rectOf(document.querySelector('.imprint')), sl = rectOf(document.querySelector('.slip.urgent')), f = stamp.items[0];
      f.ix = im.cx; f.iy = im.cy; if (W >= 900) { f.px = sl.x - .75; f.py = sl.y + sl.h + .05; } else { f.px = im.cx - 1.95; f.py = im.cy; } stamp.y0 = im.y; stamp.y1 = f.py + 1;
      const o = at(Math.floor(sl.y + sl.h + 1), Math.floor(f.px - 1.6)) ; if (o && !o.st && !o.fly && !o.lock) { const h = f.home; if (h.fly) { h.fly = null; } f.home = o; o.fly = f; o.fill = false; o.tile = tileOf('急'); } }

    // 合铸的大字模
    document.querySelectorAll('.mould').forEach((el, i) => {
      const b = rectOf(el.querySelector('.body')); let k = blocks[i];
      if (!k) { const mm = mats('SORT', { uLo: { value: null }, uTile: { value: new THREE.Vector4(0, 0, 1, 0) }, uLook: { value: new THREE.Vector4(.3, 1, rnd(), 0) }, uHalf: { value: new THREE.Vector3() } });
        k = blocks[i] = { el, u: mm[2], m: add(new THREE.Mesh(new THREE.BufferGeometry(), mm[0]), mm), y: 0, vy: 0, tx: 0, tz: 0, s: -1, hov: false, p: C.projects[i] };
        const h = v => () => { k.hov = v; need = 2; }; el.addEventListener('pointerenter', h(true)); el.addEventListener('pointerleave', h(false)); el.addEventListener('focus', h(true)); el.addEventListener('blur', h(false)); }
      if (Math.abs((k.w || 0) - b.w) + Math.abs((k.d || 0) - b.h) > .002) { k.m.geometry.dispose(); k.m.geometry = new THREE.RoundedBoxGeometry(b.w, 1.6, b.h, 3, .075); k.u.uHalf.value.set(b.w / 2, .8, b.h / 2); k.w = b.w; k.d = b.h; k.dirty = true; }
      k.x = b.cx; k.z = b.cy;
    });
    drawBlocks();
    const pr = document.querySelector('.proof .pn'); proofRect = rectOf(pr);

    dpr = Math.min(devicePixelRatio || 1, 1.75) * qual; R.setPixelRatio(dpr); R.setSize(W, H + ov * 2, true); G.uRes.value.set(cv.width, cv.height); need = 4;
  }
  function drawBlocks() { blocks.forEach(k => { if (!k.dirty) return; k.dirty = false; const q = small ? 110 : 170, w = Math.round(k.w * q), h = Math.round(k.d * q), s = mkCv(w, h), g = s.getContext('2d'), n = [...k.p.name];
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const m = q * .2, iw = w - 2 * m, fs = Math.min(h * .535, iw / n.length * 1.0); g.lineWidth = q * .035; 
    g.font = `900 ${fs}px "Noto Serif SC"`; const adv = Math.min(iw / n.length, fs * 1.06), x0 = w / 2 - adv * (n.length - 1) / 2; n.forEach((c, i) => g.fillText(c, x0 + adv * i, h * .405 + fs * .37));
    g.font = `700 ${q * .235}px "JetBrains Mono"`; g.letterSpacing = q * .045 + 'px'; g.lineWidth = q * .012; g.strokeText(k.p.en, w / 2, h - m * 1.32); g.fillText(k.p.en, w / 2, h - m * 1.32);
    const o = bake(s, q * .008, q * .05, mkCv(w, h)); if (k.u.uLo.value) k.u.uLo.value.dispose(); k.u.uLo.value = texOf(o); }); }

  /* ---------- 相机：同一机位，胶片平面从"正对"摆到"平行于台面" ---------- */
  let e1 = 0, SY = 0; const cs = { cx: 0, H: 0, S: 0, cz: 0 }, D0 = () => 1.22 * Math.max(cols, H / U), wide = () => W >= 600;
  function setCam() {
    SY = scrollY; e1 = ss(0, .44, SY / H); const tall = H + ov * 2, h = D0() * mix(wide() ? .72 : .86, 1, e1), S = h * mix(wide() ? .92 : .6, .46, e1), a0 = Math.atan(S / h), phi = (1 - e1) * a0, al = a0 - phi, D = Math.hypot(h, S) * Math.cos(al), n = .5, z = mix(.98, 1, e1);
    const hv = tall / 2 / U * z, hh = W / 2 / U * z, ta = Math.tan(al); cs.cx = cols / 2; cs.cz = (SY + H / 2) / U; cs.H = h; cs.S = S;
    cam.position.set(cs.cx, T + h, cs.cz + S); cam.rotation.set(-Math.PI / 2 + phi, 0, 0); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.makePerspective(-n * hh / D, n * hh / D, n * (ta + hv / D), n * (ta - hv / D), n, 200); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    G.uCam.value.copy(cam.position); cv.style.transform = `translate3d(0,${SY - ov}px,0)`;
  }
  const v3 = new THREE.Vector3(), M4 = new THREE.Matrix4();
  const toBench = (nx, ny, y = T) => { v3.set(nx, ny, .5).unproject(cam).sub(cam.position); const k = (y - cam.position.y) / v3.y; return [cam.position.x + v3.x * k, cam.position.z + v3.z * k]; };
  // 页面坐标 → 该高度上的世界坐标（以元素滚到视口中部时为准，其余时刻保留自然视差）
  const place = (px, py, top, out) => { const h = D0(), S = h * .46, cx = cols / 2, cz = Math.max(py, H / U / 2) + S, k = (h - (top - T)) / h; out.x = cx + (px - cx) * k; out.z = cz + (py - cz) * k; out.k = k; return out; };

  /* ---------- 指针 ---------- */
  const P = { on: false, cx: 0, cy: 0, x: 0, z: 0, e: 0 };
  const mv = e => { const d = Math.hypot(e.clientX - P.cx, e.clientY - P.cy); P.cx = e.clientX; P.cy = e.clientY; P.on = true; P.e = Math.min(1, P.e + Math.min(.3, d * .012)); need = 2; };
  addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerdown', e => { mv(e); P.e = 1; if (e.target.closest('a,button,[data-paper]')) return; const p = toBench(P.cx / W * 2 - 1, 1 - (P.cy + ov) / (H + 2 * ov) * 2), o = at(Math.floor(p[1]), Math.floor(p[0])); if (o && !o.st && !o.lock && !(o.fly && o.fly.g.t > 0)) { o.ft = o.ft ? 0 : 1; } need = 2; }, { passive: true });
  const off = () => { P.on = false; need = 2; }; root.addEventListener('pointerleave', off); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') off(); }); addEventListener('pointercancel', off);
  document.querySelectorAll('.slip').forEach(el => { const h = v => () => { const p = papers.find(p => p.el === el); if (p) p.hov = v; need = 2; }; el.addEventListener('pointerenter', h(true)); el.addEventListener('pointerleave', h(false)); el.addEventListener('focus', h(true)); el.addEventListener('blur', h(false)); });
  function thump(x, z, a, rad) { for (let r = Math.floor(z - rad); r <= z + rad; r++) for (let c = Math.floor(x - rad); c <= x + rad; c++) { const o = at(r, c); if (o && !o.st && !o.lock) { const d = Math.hypot(c + .5 - x, r + .5 - z); if (d < rad) o.v -= a * (1 - d / rad); } } }

  /* ---------- 每帧 ---------- */
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eu = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), tmp = {};
  let n = 0;
  const put = (x, y, z, sx, sy, sz, rx, ry, rz, flip, tile, a, b, r, red, nb) => {
    if (n >= CAP) return; q1.setFromEuler(eu.set(rx, ry, rz)); if (flip) q1.multiply(q2.setFromAxisAngle(X, flip));
    M4.compose(pos.set(x, y, z), q1, scl.set(sx, sy, sz)); M4.toArray(sorts.instanceMatrix.array, n * 16);
    const i = n * 4; aTile.array.set(tile, i); aLook.array[i] = a; aLook.array[i + 1] = b; aLook.array[i + 2] = r; aLook.array[i + 3] = red;
    if (nb) aNb.array.set(nb, i); else aNb.array.fill(-9, i, i + 4); n++;
  };
  const topAt = (r, c) => { const o = at(r, c); if (!o) return T; if (o.st) return o.st === 1 ? .3 : o.st === 2 ? .2 : T; if (o.fly && o.fly.p > .06) return o.fillT > 0 ? T - 1.45 * (1 - io(o.fillT)) : .05; return T + o.j + o.h + (o.f > .02 && o.f < .98 ? 1 : 0); };
  let readTxt = ''; const readEl = document.getElementById('reading');
  const readout = (g, k) => { const s = g ? g.name.slice(0, 24) : '', ch = g ? g.items[k].ch : '', txt = g ? `<b>${g.items.slice(0, k + 1).map(f => f.ch).join('')}</b><code>${ch}&#8201;U+${ch.codePointAt(0).toString(16).toUpperCase()}</code>` : ''; if (txt !== readTxt) { readTxt = txt; readEl.innerHTML = txt; } };

  function step(dt, now) {
    let live = false; const vt = SY / U, vb = (SY + H) / U;
    // 纸的抽拉
    papers.forEach(p => { if (!p.tuck) return; const t = p.hov ? .42 : 0; p.pv += ((t - p.pull) * 130 - p.pv * 15) * dt; p.pull += p.pv * dt; if (Math.abs(t - p.pull) + Math.abs(p.pv) > .002) live = true; else { p.pull = t; p.pv = 0; }
      p.m.position.z = p.z + p.pull; p.mats[2].uTuck.value = .6 - p.pull; const v = (p.pull * U).toFixed(1) + 'px'; if (v !== p.last) { p.last = v; p.el.style.setProperty('--pull', v); } });
    // 触发
    let rg = null, rk = 0;
    groups.forEach(g => {
      const trig = g.stamp ? g.y1 < vb - .3 : g.y0 < vt + (vb - vt) * .9, gone = g.y0 > vb + .6; if (trig) g.on = true; else if (gone) g.on = false;
      if (reduce || (g.on && g.y1 < vt - 1)) g.t = g.on || reduce ? g.total : 0;
      const a = g.t; g.t = clamp(g.t + dt * (g.on ? 1 : -1.9), 0, g.total); if (a !== g.t) live = true;
      g.items.forEach((f, i) => { f.p = clamp((g.t - i * g.st) / g.dur); if (f.p > .9 && !f.hit) { f.hit = true; if (!reduce && f.home && g.y1 > vt && a !== g.t) { place(f.px, f.py, f.top, tmp); thump(tmp.x, tmp.z, 1.5 + f.s * .8, 1.2 + f.s * .9); } } if (f.p < .8) f.hit = false; if (g.on && f.p > .3 && g.t < g.total && g.y1 > vt) { if (!rg || g !== rg) rg = g; rk = i; } });
      if (g.stamp) document.getElementById('notices').classList.toggle('stamped', g.items[0].p > .7);
    });
    if (rg) readout(rg, rk);
    if (hero.t < 4) { hero.t += dt; live = true; }

    // 可见范围
    const c4 = [toBench(-1, 1), toBench(1, 1), toBench(-1, -1), toBench(1, -1)], x0 = Math.min(...c4.map(c => c[0])) - 1.5, x1 = Math.max(...c4.map(c => c[0])) + 1.5, z0 = Math.min(...c4.map(c => c[1])) - 1.5, z1 = Math.max(...c4.map(c => c[1])) + 2.4;
    if (P.on) { const p = toBench(P.cx / W * 2 - 1, 1 - (P.cy + ov) / (H + 2 * ov) * 2); P.x = mix(P.x, p[0], 1 - Math.exp(-dt * 22)); P.z = mix(P.z, p[1], 1 - Math.exp(-dt * 22)); if (Math.hypot(P.x - p[0], P.z - p[1]) > .01) live = true; if (Math.hypot(P.x - p[0], P.z - p[1]) > 9) { P.x = p[0]; P.z = p[1]; } }
    const e0 = P.e; P.e = mix(P.e, P.on ? .42 : 0, 1 - Math.exp(-dt * 2.2)); if (Math.abs(P.e - e0) > 1e-4) live = true;
    const idle = !reduce && SY < H * .9; if (idle) live = true;
    const amp = reduce ? 0 : .95 * P.e, r0 = Math.max(-22, Math.floor(z0)), r1 = Math.min(pageRows + 4, Math.ceil(z1)), k0 = Math.floor(x0), k1 = Math.ceil(x1), sub = Math.max(1, Math.ceil(dt / .012)), sd = dt / sub;
    const fields = [];
    for (let r = r0; r <= r1; r++) for (let c = k0; c <= k1; c++) {
      const o = at(r, c); if (!o || o.st) continue; const dx = c + .5 - P.x, dz = r + .5 - P.z, d2 = dx * dx + dz * dz; let tg = 0;
      if (!o.lock) { if (d2 < 30) tg = amp * Math.exp(-d2 / 5.2); if (idle) { const w = Math.sin(c * .30 + r * .42 - now * 1.15); if (w > .55) tg += (w - .55) * (w - .55) * 1.5 * (1 - e1); } }
      for (let i = 0; i < sub; i++) { o.v += ((tg - o.h) * 95 - o.v * 9.5) * sd; o.h += o.v * sd; } if (o.lock && o.h > 0) { o.h = 0; o.v = 0; } if (Math.abs(o.v) > .004 || Math.abs(tg - o.h) > .002) live = true; else { o.h = tg; o.v = 0; }
      const gx = d2 < 30 && !o.lock ? amp * Math.exp(-d2 / 5.2) : 0; o.tx = mix(o.tx, gx * dz * .11, .2); o.tz = mix(o.tz, -gx * dx * .11, .2);
      if (o.f !== o.ft) { o.f = o.ft > o.f ? Math.min(1, o.f + dt * 1.7) : Math.max(0, o.f - dt * 1.7); if (reduce) o.f = o.ft; live = true; if (o.f === o.ft) thump(c + .5, r + .5, 2.2, 2.6); }
      const f = o.fly; if (f && f.p > .06) { const t = o.fill && f.p > .75 ? 1 : 0; o.fillT = o.fillT || 0; if (o.fillT !== t) { o.fillT = clamp(o.fillT + Math.sign(t - o.fillT) * dt * (t ? 1.3 : 4)); if (reduce) o.fillT = t; live = true; } } else o.fillT = 0;
      fields.push(o);
    }
    n = 0;
    for (let fi = fields.length - 1; fi >= 0; fi--) { const o = fields[fi];
      const c = o.c, r = o.r, f = o.fly; let y = T / 2 + o.j + o.h, tile = o.tile;
      if (f && f.p > 0) { if (f.p > .06 && o.fillT > 0) { y -= 1.45 * (1 - io(o.fillT)); tile = o.ftile; } else continue; }
      const nb = [topAt(r, c + 1), topAt(r, c - 1), topAt(r + 1, c), topAt(r - 1, c)], fl = io(o.f), up = Math.sin(fl * Math.PI); 
      put(c + .5, y + up * 1.5, r + .5, 1, 1, 1, o.rx + o.tx, o.ry, o.rz + o.tz, -fl * Math.PI, tile, o.ink, .95, o.rnd, o.lead && tile === o.tile ? 2 : 0, up > .02 ? null : nb);
    }
    // 飞行中 / 已落版
    groups.forEach(g => { if (!g.t || g.y1 < z0 - 9 || g.y0 > z1 + 9) return; g.items.forEach(f => { const p = f.p; if (p <= 0) return; const h = f.home; place(f.px, f.py, f.top, tmp);
      let ex = tmp.x, ez = tmp.z, mo, fl, y, sc, arc; const sE = f.s * tmp.k, yE = f.top - f.hgt / 2, y0 = T / 2 + (h.j || 0), hx = h.c + .5, hz = h.r + .5;
      if (g.stamp) { // 盖印：飞到纸上 → 压下 → 抬起放到一边
        const a = io(clamp((p - .1) / .4)), dn = ss(.5, .58, p) * (1 - ss(.63, .74, p)), b = io(clamp((p - .66) / .34)); const mx = mix(hx, f.ix, a), mz = mix(hz, f.iy, a); mo = a; fl = io(clamp((p - .1) / .3)); 
        ex = mix(mx, ex, b); ez = mix(mz, ez, b); const hov = T + 2.6, pr = T + .09 + f.hgt / 2; y = mix(mix(mix(y0, hov, ss(0, .3, p)), pr, dn), yE, ss(.72, 1, p)); sc = mix(1, sE, a);
        put(ex, y, ez, sc, mix(1, f.sy, mo), sc, .05 * (1 - dn), 0, .25 * Math.sin(b * Math.PI), Math.PI * fl, f.tile, h.ink || 0, 1, f.r, f.red); if (p > .52 && !g.done) { g.done = 1; thump(f.ix, f.iy, 9, 7); } if (p < .4) g.done = 0; return; }
      const li = 1 - Math.pow(1 - clamp(p / .34), 3); mo = io(clamp((p - .16) / .66)); fl = io(clamp((p - .2) / .5)); arc = (2.0 + f.s * .55) * li * (1 - ss(.66, .97, p)); sc = mix(1, sE, mo);
      const dir = Math.sign(ex - hx) || 1, dn = p > .82 ? Math.sin((p - .82) / .18 * Math.PI) * -.05 : 0; y = mix(y0, yE, mo) + arc + dn;
      put(mix(hx, ex, mo), y, mix(hz, ez, mo), sc, mix(1, f.sy, mo), sc, f.tilt * mo, dir * .22 * Math.sin(mo * Math.PI) + (f.r - .5) * .03 * mo, -dir * .30 * Math.sin(mo * Math.PI), Math.PI * fl, f.tile, h.ink || 0, .98, f.r, f.red);
    }); });
    // 首屏三枚
    if (SY < H * 1.7) hero.items.forEach((f, i) => { const p = clamp((hero.t - i * .26) / 1.45), S = hero.s, sy = 1.7, hg = T * sy, li = 1 - Math.pow(1 - clamp(p / .4), 3), fl = io(clamp((p - .17) / .55)), dn = ss(.6, 1, p), end = T + S * (wide() ? .24 + i * .17 : .62 - i * .19), y = mix(mix(T, T + S * .95, li), end, dn) - hg / 2 * mix(1, 1, p) + (reduce ? 0 : .05 * Math.sin(now * 1.1 + i * 1.7) * dn), sk = S / (HX * 2) * .985;
      if (p > .97 && !f.hit) { f.hit = 1; thump(f.x, f.z, 3.2, S * 1.5); }
      put(f.x, y, f.z, sk, sy, sk, .13 * dn + .10 * Math.sin(p * Math.PI), 0, 0, Math.PI * fl, f.tile, .12, 1, f.r, 0); });
    sorts.count = n; [sorts.instanceMatrix, aTile, aLook, aNb].forEach(a => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; });
    // 大字模
    blocks.forEach(k => {
      const vis = k.z > z0 - 8 && k.z < z1 + 8; k.m.visible = vis; if (!vis) return; const t = k.hov && k.s < 0 ? .5 : 0; k.vy += ((t - k.y) * 120 - k.vy * 13) * dt; k.y += k.vy * dt; if (Math.abs(t - k.y) + Math.abs(k.vy) > .002) live = true; else { k.y = t; k.vy = 0; }
      const hx = k.hov && P.on ? clamp((P.x - k.x) / k.w, -.5, .5) : 0, hz = k.hov && P.on ? clamp((P.z - k.z) / k.d, -.5, .5) : 0, e = 1 - Math.exp(-dt * 9); if (Math.abs(hx * .16 - k.tz) + Math.abs(hz * .2 - k.tx) > .001) live = true; k.tz = mix(k.tz, hx * .16, e); k.tx = mix(k.tx, hz * .2, e);
      const base = T + .42; let x, z, y = base - .8 + k.y; place(k.x, k.z, base, tmp); x = tmp.x; z = tmp.z; let sk = tmp.k, rz = -k.tz, rx = k.tx + .0;
      if (k.s >= 0) { k.s += dt / 1.35; live = true; const p = k.s, go = io(clamp(p / .38)) * (1 - io(clamp((p - .6) / .4))), dn = ss(.36, .45, p) * (1 - ss(.52, .64, p)), up = ss(0, .2, p) * (1 - ss(.82, 1, p)); place(proofRect.cx, proofRect.cy, T + 1.7, tmp); x = mix(x, tmp.x, go); z = mix(z, tmp.z, go); y = mix(y + up * 2.1, T + .09 + .8, dn); rz = -.16 * Math.sin(clamp(p / .36) * Math.PI); 
        if (p > .46 && !k.hit) { k.hit = 1; thump(tmp.x, tmp.z, 11, 9); TT.showProof(k.i); } if (p > .56) document.getElementById('proof').classList.remove('wet'); if (p >= 1) k.s = -1; }
      k.m.position.set(x, y, z); k.m.scale.set(sk, 1, sk); k.m.rotation.set(0, 0, 0); k.m.quaternion.setFromEuler(eu.set(rx, 0, rz)).multiply(q2.setFromAxisAngle(X, Math.PI));
    });
    papers.forEach(p => p.m.visible = p.z0 < z1 + 5 && p.z0 + p.h > z0 - 5);

    // 影子相机：贴着可见范围走，按纹素取整避免滚动时抖动
    const lx = (x0 + x1) / 2, lz = (z0 + z1) / 2; lc.position.set(lx, T, lz).addScaledVector(L, 36); lc.up.set(0, 0, -1); lc.lookAt(lx, T, lz); lc.updateMatrixWorld();
    lc.matrixWorldInverse.copy(lc.matrixWorld).invert(); let mx = 0; [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(c => { v3.set(c[0], T, c[1]).applyMatrix4(lc.matrixWorldInverse); mx = Math.max(mx, Math.abs(v3.x), Math.abs(v3.y)); });
    const ext = Math.ceil(mx * 2 / 2) * 2, tx = ext / SMS; v3.set(0, 0, 0).applyMatrix4(lc.matrixWorldInverse); const ox = v3.x - Math.round(v3.x / tx) * tx, oy = v3.y - Math.round(v3.y / tx) * tx;
    lc.left = -ext / 2 + ox; lc.right = ext / 2 + ox; lc.top = ext / 2 + oy; lc.bottom = -ext / 2 + oy; lc.updateProjectionMatrix();
    G.uExt.value = ext; G.uRange.value = lc.far - lc.near; G.uLR.value.setFromMatrix4(lc.matrixWorldInverse); G.uSM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(lc.projectionMatrix).multiply(lc.matrixWorldInverse);
    return live;
  }

  TT.pick = i => { const k = blocks[i]; if (reduce || !k || dead || blocks.some(b => b.s >= 0)) { TT.showProof(i); return; } k.i = i; k.s = 0; k.hit = 0; document.getElementById('proof').classList.add('wet'); proofRect = rectOf(document.querySelector('.proof .pn')); need = 2; };

  let settle = 0, resize = false, last = 0, lvl = 0, qual = 1, acc = 0, cnt = 0, lastSY = -1;
  function draw() {
    meshes.forEach(m => m.material = m.userData.ms[1]); sorts.geometry = sorts.userData.geo[1]; G.uSD.value = null; R.setRenderTarget(rt); R.clear(); R.render(scene, lc);
    // NVIDIA 驱动 + MSAA 画布：两遍渲染挤在同一批命令里时，约四成载入会有一帧只写了纸的深度、没写颜色。在换遍处断开批次即消失。
    R.getContext().flush(); G.uSD.value = rt.depthTexture; meshes.forEach(m => m.material = m.userData.ms[0]); sorts.geometry = sg; R.setRenderTarget(null); R.render(scene, cam);
  }
  function frame(t) {
    if (dead) return; requestAnimationFrame(frame); if (document.hidden) { last = 0; return; }
    const raw = last ? (t - last) / 1000 : 1 / 60, dt = Math.min(raw, .09); last = t;
    if (scrollY !== lastSY) { lastSY = scrollY; need = Math.max(need, 2); } if (need <= 0) { cnt = 0; acc = 0; if (settle && t > settle) { settle = 0; need = 1; } else return; } else settle = t + 260;
    if (resize) { resize = false; const base = Math.min(devicePixelRatio || 1, 1.75); if (base * qual > .87) { qual = Math.max(.86 / base, qual * .84); dpr = base * qual; R.setPixelRatio(dpr); R.setSize(W, H + ov * 2, true); G.uRes.value.set(cv.width, cv.height); } need = 3; }
    need--; setCam(); if (step(dt, t / 1000)) need = Math.max(need, 1); draw();
    // 跑不动就降一档
    if (raw < .2) { acc += raw; cnt++; } if (acc > .7 && cnt > 6) { const f = acc / cnt; cnt = acc = 0; if (f > .023 && lvl < 6) { lvl++; if (lvl === 1) { G.uSub.value = 2; G.uTaps.value = 9; } else if (lvl === 2) { G.uPom.value = 6; G.uTaps.value = 8; } else resize = true; } }
  }
  const drawAll = () => { lo.draw(); hi.draw(); blocks.forEach(k => k.dirty = true); drawBlocks(); need = 3; };
  R.setClearColor(0x000000, 0); R.autoClear = true;
  const ready = document.fonts.load('900 64px "Noto Serif SC"', loChars.join('') + hiChars.join('')), go = Promise.race([ready, new Promise(r => setTimeout(r, 1300))]);
  let started = false; const start = () => { if (started) return; started = true; layout(); drawAll(); requestAnimationFrame(frame);
    let rt0; const re = () => { clearTimeout(rt0); rt0 = setTimeout(() => { if (Math.abs(root.clientWidth - W) > 1 || Math.abs(document.body.scrollHeight / U - pageRowsPx) > .02 || Math.abs(innerHeight - H) > 130) { layout(); pageRowsPx = document.body.scrollHeight / U; } }, 160); };
    let pageRowsPx = document.body.scrollHeight / U; addEventListener('resize', re); new ResizeObserver(re).observe(document.getElementById('main')); };
  go.then(start, start); let late = false; ready.then(() => { if (late) drawAll(); }); go.then(() => { late = true; });
  document.addEventListener('visibilitychange', () => { last = 0; need = 3; });
})();
