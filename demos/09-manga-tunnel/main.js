/* 镜头调度：隧道（封面 + 八话）与贴着 DOM 走的分镜窗（通知 / 人物 / 预告 / 版权页） */
(function () {
  const PAGE = window.PAGE, { C } = window.MANGA, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const back = x => { x = clamp(x); const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sect = -1, renderer; try { if (!window.INK || !document.createElement('canvas').getContext('webgl2')) throw 0; renderer = new window.THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }); } catch (e) { PAGE.flat(); spy(); return; }
  const { T, G, Panel, redraws, COMMON } = window.INK, SC = window.SCENES;
  renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(0, 0);
  $('#gl').addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; PAGE.flat(); });

  const FOV = 45, D = 10, S = 20, HERO = 1.15, EPL = .95; let W, H, asp, mob, dead = false, dirty = true;
  const cam = new T.PerspectiveCamera(FOV, 1, .1, 140), scene = new T.Scene(), vis = 2 * D * Math.tan(FOV * Math.PI / 360);
  const pcam = new T.PerspectiveCamera(30, 1, 50, 6000), pscene = new T.Scene();

  /* ---------- 隧道背景与四壁 ---------- */
  const sky = new Panel(scene).free(), skyBg = sky.bg(1, C.paper, '#C9C3B1', '#ffffff', { z: -90, seed: 5, size: [26, 20] }); skyBg.scale.set(210, 140, 1); skyBg.renderOrder = 9; // 由近到远画，被挡住的像素不再着色
  const walls = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const x = cv.getContext('2d'), tex = new T.CanvasTexture(cv), W = [...'咚轰哐嗡哒滋咔嚓啪嘭！？唰叮噔哗'];
    const draw = () => { x.clearRect(0, 0, 1024, 1024); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; W.forEach((c, i) => { x.save(); x.translate(128 + i % 4 * 256, 132 + (i >> 2) * 256); x.rotate((i % 3 - 1) * .12); x.font = '400 200px "ZCOOL KuaiLe","Noto Sans SC",sans-serif'; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeText(c, 0, 0); x.fillText(c, 0, 0); x.restore(); }); tex.needsUpdate = true; }; draw(); redraws.push(draw);
    const N = 60, g = new T.InstancedBufferGeometry(); const pg = new T.PlaneGeometry(1, 1, 6, 1); g.index = pg.index; g.setAttribute('position', pg.attributes.position); g.setAttribute('uv', pg.attributes.uv); g.instanceCount = N;
    const A = new Float32Array(N * 4), M = []; const rnd = i => { const s = Math.sin(i * 78.233 + 1.7) * 43758.5; return s - Math.floor(s); };
    for (let i = 0; i < N; i++) { A.set([Math.floor(rnd(i) * 5), rnd(i + 200) * 9, Math.floor(rnd(i + 400) * 6), Math.floor(rnd(i + 600) * 16)], i * 4); M.push({ a: i * 2.399 + rnd(i) * .5, r: 6.8 + rnd(i + 50) * 4, z: -7 - i * (S * 8 + 26) / N, w: 3.4 + rnd(i + 90) * 3.4, h: 3 + rnd(i + 130) * 2.6, t: (rnd(i + 170) - .5) * .7 }); }
    g.setAttribute('iA', new T.InstancedBufferAttribute(A, 4)); const im = new T.InstancedBufferAttribute(new Float32Array(N * 16), 16); g.setAttribute('iM', im);
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uInv: { value: new T.Matrix4() }, uCl: { value: new T.Vector3() }, uE: { value: Array.from({ length: 6 }, () => new T.Vector3()) }, uOn: { value: 0 }, uDis: { value: 0 }, uDot: G.uDot, uT: G.uT, map: { value: tex }, uV: G.uK },
      vertexShader: `attribute vec4 iA; attribute mat4 iM; varying vec2 vU; varying vec4 vA; varying vec3 vW; varying float vD; varying float vAs; uniform float uV,uT; void main(){ vU=uv; vA=iA; vec3 p=position; p.x+=p.y*(.12+.2*fract(iA.y)); p.z+=(p.x*p.x)*.7+sin(uT*1.3+iA.y*4.)*.05+sin(uT*20.+iA.y*9.+p.x*6.)*.05*uV; vec4 w=iM*vec4(p,1.); vW=w.xyz; vAs=length(iM[0].xyz)/length(iM[1].xyz); vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `${COMMON} varying vec2 vU; varying vec4 vA; varying float vD; varying float vAs; uniform sampler2D map;
        vec3 pal(float i){ return i<.5?vec3(1.,.816,.157):i<1.5?vec3(.941,.204,.173):i<2.5?vec3(.063):i<3.5?vec3(1.,.99,.96):i<4.5?vec3(.137,.788,.839):vec3(1.,.99,.96); }
        void main(){ float f=smoothstep(30.,58.,vD)+smoothstep(2.6,1.2,vD); if(f>0.){ vec2 g=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(uDot*1.6); if(length(fract(g)-.5)<f*.76) discard; }
          vec2 e=min(vU,1.-vU)*vec2(vAs,1.); vec3 a=pal(vA.z), ink=vec3(.063), b=vA.z>1.5&&vA.z<2.5?vec3(.96,.95,.91):ink; vec3 c=a; vec2 q=vU-.5; q.x*=vAs;
          if(vA.x<.5) c=mix(a,b,ht(smoothstep(.45,-.6,q.y)*.6)); 
          else if(vA.x<1.5){ float r=length(q),k=(atan(q.y,q.x)/6.28318+.5)*46.; float n=fract(sin(floor(k)*127.1+vA.y)*43758.5); float w=n*.5*smoothstep(.16+n*.2,.7,r); c=mix(a,b,smoothstep(w+.08,w-.08,abs(fract(k)-.5))); }
          else if(vA.x<2.5){ float y=(q.y+q.x*.2)*22.; float n=fract(sin(floor(y)*91.7+vA.y)*43758.5); c=mix(a,b,step(abs(fract(y)-.5),n*.34*smoothstep(-.6,.6,q.x))); }
          else { float t=texture2D(map,(vec2(mod(vA.w,4.),3.-floor(vA.w/4.))+clamp(vec2(q.x/max(1.,vAs)*1.1*max(1.,vAs)+.5,vU.y*1.1-.05),.01,.99))*.25).a; c=mix(a,ink,ht(smoothstep(.1,.9,length(q))*.4)); c=mix(c,vA.z>.5&&vA.z<2.5?vec3(1.,.99,.96):ink,t); }
          if(min(e.x,e.y)<.045) c=ink; if(!gl_FrontFacing) c=mix(vec3(.96,.95,.91),ink,ht(.2)); gl_FragColor=vec4(c,1.); }` });
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; scene.add(mesh);
    const o = new T.Object3D(); mesh.userData.layout = () => { const kx = clamp(asp * .72, .5, 1.25), ks = mob ? .62 : 1; M.forEach((m, i) => { o.position.set(Math.cos(m.a) * m.r * kx, Math.sin(m.a) * m.r * .8, m.z); o.lookAt(0, 0, m.z + 7); o.rotateZ(m.t); o.scale.set(m.w * ks, m.h * ks, 1); o.updateMatrix(); o.matrix.toArray(im.array, i * 16); }); im.needsUpdate = true; }; return mesh;
  })();

  /* ---------- 版面（0–1 视口坐标，四角即斜切） ---------- */
  const LAY = {
    hero: { main: [[.455, -.03], [1.03, -.03], [1.03, 1.03], [.335, 1.03]], button: [[-.03, .105], [.235, .105], [.215, .40], [-.03, .435]], fan: [[.248, .105], [.437, .105], [.415, .372], [.228, .398]], eyes: null },
    heroM: { main: [[-.05, .235], [1.05, .175], [1.05, .605], [-.05, .665]], button: [[-.05, .078], [.44, .078], [.40, .200], [-.05, .226]], fan: [[.465, .078], [1.05, .078], [1.05, .164], [.425, .199]], eyes: null },
    ep: [[[.37, .04], [1.03, -.03], [1.03, .93], [.29, .87]], [[-.03, .11], [.66, .03], [.60, .93], [-.03, .86]], [[.44, .03], [1.03, .09], [1.03, .90], [.31, .93]], [[-.03, .12], [1.03, -.03], [1.03, .74], [-.03, .88]], [[.33, -.03], [1.03, -.03], [1.03, 1.03], [.43, 1.03]], [[-.03, -.03], [1.03, .11], [1.03, .90], [-.03, .76]], [[-.03, -.03], [.70, -.03], [.58, 1.03], [-.03, 1.03]], [[.38, .10], [.97, .04], [.93, .93], [.33, .90]]],
    epM: i => i % 2 ? [[-.05, .10], [1.05, .075], [1.05, .60], [-.05, .555]] : [[-.05, .075], [1.05, .10], [1.05, .555], [-.05, .60]]
  };
  const hero = {}, eps = [], wins = [], jobs = [];
  const place = (P, poly, z, fw, fh) => { P.setPoly(poly.map(([x, y]) => [(x - .5) * vis * asp, (.5 - y) * vis]), mob ? .06 : .1); const b = P.box, k = Math.min(b.w / fw, b.h / fh); P.home = { x: b.x, y: b.y, k }; P.content.scale.setScalar(k); P.content.position.set(b.x, b.y, 0); P.z = z; keep(P, b.x, k, vis * asp, D); };
  // 封面立刻建，其余分帧建
  ['button', 'fan', 'main'].forEach((n, i) => { const P = new Panel(scene); P.hero = SC.HERO[n](P); P.dir = [[-1, .5], [-.4, 1], [.5, .12]][i]; P.dl = [.02, .18, .36][i]; P.fitS = [[4.6, 3.7], [4.6, 3.9], [7.9, 7.3]][i]; P.v = RM ? 1 : 0; P.vv = 0; hero[n] = P; });
  SC.EP.forEach((f, i) => jobs.push(() => { const P = new Panel(scene); f(P); P.dir = [i % 2 ? -1 : 1, i % 3 ? .25 : -.2]; P.v = 0; P.vv = 0; eps[i] = P; layEp(i); }));
  // 拟声词可以冲出格子，但不冲出屏幕
  const keep = (P, cx, k, vw, dist) => P.sfxs.forEach(m => { const u = m.userData; if (u.x == null) u.x = m.position.x; const p = dist / Math.max(dist * .4, dist - m.position.z * k), half = (vw / 2 - 8 * vw / W) / p - u.sx * k * .5; m.position.x = half < 0 ? -cx / k : clamp(cx + u.x * k, -half, half) / k - cx / k; });
  const layEp = i => { const P = eps[i]; if (!P) return; place(P, mob ? LAY.epM(i) : LAY.ep[i], -(i + 1) * S, i === 6 ? 8.2 : 8.8, i === 4 ? 8.2 : i === 6 ? 8.6 : 7.7); };

  const slant = (w, h, s, g) => [[s + g, 0], [w + s - g, 0], [w - s - g, h], [-s + g, h]];
  const win = (el, make, poly, fw, fh, o) => jobs.push(() => { const P = new Panel(pscene); make(P); P.el = el; P.poly = poly; P.fw = fw; P.fh = fh; P.o = o || {}; P.v = 0; P.vv = 0; wins.push(P); if (o && o.on) o.on(P); });
  win($('.n-stage'), SC.NOTICE, (w, h) => mob ? [[-10, h * .16], [w + 10, h * .06], [w + 10, h * .88], [-10, h * .97]] : [[-20, h * .12], [w * .9, h * .05], [w * .78, h * .93], [-20, h * .97]], 7.4, 7.6, { on: P => { notice = P; } }); let notice;
  PAGE.strips.forEach((s, i) => win(s, SC.CAST[s.getAttribute('href')], (w, h) => mob ? [[-10, 4 + (i % 2 ? 0 : 12)], [w + 10, 4 + (i % 2 ? 12 : 0)], [w + 10, h - 4 + (i % 2 ? 0 : 12)], [-10, h - 4 + (i % 2 ? 12 : 0)]] : slant(w, h, 30, 5), 4.6, 6.9, { strip: i }));
  $$('.cut').forEach((el, i) => win(el, SC.NEWS[i], (w, h) => mob ? [[-10, i % 2 ? 0 : 24], [w + 10, i % 2 ? 24 : 0], [w + 10, h - 8 - (i % 2 ? 0 : 24)], [-10, h - 8 - (i % 2 ? 24 : 0)]] :
    [[[-10, 0], [w * 1.0, 0], [w * .92, h * .955], [-10, h * 1.05]], [[w * .10, 0], [w + 10, 0], [w + 10, h * .925], [w * -.02, h * 1.015]], [[-10, h * .075], [w * .955, h * -.045], [w * .86, h + 20], [-10, h + 20]], [[w * .068, h * .072], [w + 10, h * -.005], [w + 10, h + 20], [w * -.005, h + 20]]][i], 8.4, 6.9, { news: i }));
  win($('.f-stage'), P => { P.free(); SC.FOOT(P); }, (w, h) => [[0, 0], [w, 0], [w, h], [0, h]], 5.2, 5.4, { free: 1 });

  // 自适应分辨率：核显吃力时降内部像素，文字层不受影响
  let scaleQ = 1, acc = 0, cnt = 0, good = 0; const adapt = dt => { acc += dt; if (++cnt < 24) return; const ms = acc / cnt * 1000; acc = cnt = 0; let q = scaleQ; if (ms > 21) { q = Math.max(clamp(.8 / Math.min(devicePixelRatio || 1, 1.75), .5, .8), q * (ms > 32 ? .8 : .9)); good = 0; } else if (ms < 17.4 && ++good > 14) { q = Math.min(1, q * 1.08); good = 0; } if (Math.abs(q - scaleQ) > .01) { scaleQ = q; setRes(); } };
  const setRes = () => { const dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75) * scaleQ; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); G.uDot.value = Math.max(3.6, (mob ? 4.6 : 6) * dpr); };
  function resize() {
    W = document.documentElement.clientWidth; H = $('#gl').clientHeight; const sh = $('.stage').clientHeight; asp = W / sh; mob = W < 760; setRes(); cam.aspect = asp; cam.updateProjectionMatrix(); SH = sh;
    pcam.aspect = W / H; const PD = 1500; pcam.fov = 2 * Math.atan(H / 2 / PD) * 180 / Math.PI; pcam.position.set(0, 0, PD); pcam.updateProjectionMatrix(); pcam.updateMatrixWorld();
    const L = mob ? LAY.heroM : LAY.hero; ['main', 'button', 'fan'].forEach(n => place(hero[n], L[n], 0, ...hero[n].fitS)); if (mob) hero.main.home.k *= 1.06; eps.forEach((_, i) => layEp(i)); walls.userData.layout(); dirty = true;
  } let SH = 1; resize(); let rw = innerWidth, rh = innerHeight; addEventListener('resize', () => { if (innerWidth !== rw || Math.abs(innerHeight - rh) > 120) { rw = innerWidth; rh = innerHeight; resize(); } });

  /* ---------- 输入 ---------- */
  const mouse = [0, 0]; let touched = false; addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse[0] = e.clientX; mouse[1] = e.clientY; touched = true; } }, { passive: true });
  const lookAt = (x, y) => touched ? [clamp((mouse[0] - x) / W * 2.4, -1, 1), clamp((mouse[1] - y) / H * 2.4, -1, 1)] : [Math.sin(time * .9) * .5, Math.cos(time * .7) * .25];
  const FUN = ['happy', 'star', 'dizzy', 'shade', 'panic', 'love', 'wink', 'fire']; let fi = 0, poked = 0;
  $$('.poke').forEach((b, i) => b.addEventListener('click', () => { const m = i ? notice && notice.mascots[0] : hero.main.mascots[0]; if (!m) return; m.set(FUN[fi++ % FUN.length]); poked = performance.now(); (i ? notice : hero.main).vv = 9; dirty = true; }));
  const stage = $('.stage'), tun = $('.tunnel'), heroEl = $('#hero'), epEls = $$('.ep'), epBtn = $$('.epnav button'), bubs = $$('.bub'); let bubFocus = null;
  epBtn.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: tun.offsetTop + (HERO + i * EPL) * SH, behavior: RM ? 'auto' : 'smooth' })));
  bubs.forEach(b => { ['pointerenter', 'focus'].forEach(e => b.addEventListener(e, () => bubFocus = b)); ['pointerleave', 'blur'].forEach(e => b.addEventListener(e, () => bubFocus = null)); });

  const spring = (P, to, dt) => { if (RM) { P.v = to; return; } const n = Math.max(1, Math.ceil(dt / .012)); for (let i = 0; i < n; i++) { const h = dt / n; P.vv += ((to - P.v) * 190 - P.vv * 15) * h; P.v += P.vv * h; } };
  let time = 0, last = 0, t0 = 0, f = null, vel = 0, cur = -2, mood = '';

  function tunnel(dt, rect, off) {
    const y = clamp(-off, 0, tun.offsetHeight - SH) / SH; let g = y < HERO ? -1 + y / HERO : (y - HERO) / EPL; if (RM) g = Math.round(g); if (f === null || RM) f = g; const pf = f; f += (g - f) * (1 - Math.exp(-dt * 9)); vel = lerp(vel, clamp(Math.abs(f - pf) / Math.max(dt, .004) * .5), .2);
    const k = Math.floor(f), u = f - k, last = k >= 7, e = last ? 0 : k < 0 ? ss((u - .06) / .82) : ss((u - .24) / .52), F = k + e; const it = time - t0;
    cam.position.set(Math.sin(F * 1.7) * .25 * Math.min(1, e * (1 - e) * 4), 0, D - (F + 1) * S - (RM ? 0 : (u - (k < 0 ? 0 : .5)) * (e > .02 && e < .98 ? 0 : 0)));
    const l = lookAt(W / 2, H / 2), par = RM ? 0 : mob ? .12 : .3; camP[0] += (l[0] * par - camP[0]) * (1 - Math.exp(-dt * 5)); camP[1] += (-l[1] * par * .7 - camP[1]) * (1 - Math.exp(-dt * 5)); cam.position.x += camP[0]; cam.position.y += camP[1];
    const shake = RM ? 0 : Math.max(0, 1 - Math.abs(it - .78) * 5) * .12; cam.position.x += Math.sin(it * 90) * shake; cam.position.y += Math.cos(it * 77) * shake;
    cam.rotation.set(-camP[1] * .06, camP[0] * .06, RM ? 0 : Math.sin(e * Math.PI) * .09 * (k % 2 ? 1 : -1)); cam.updateMatrixWorld();
    sky.group.position.copy(cam.position); sky.group.rotation.copy(cam.rotation); skyBg.material.uniforms.cB.value.set('#C9C3B1').lerp(inkC, clamp(vel * 1.1)); G.uK.value = vel;
    const move = (P, q, a, z) => { // q 离场 0–1，a 到场 0–1
      const g = P.group, [dx, dy] = P.dir; g.visible = q < 1; if (!g.visible) return; const b = P.box, w = 1 - a;
      g.position.set(dx * q * q * 10 + w * dx * -3, dy * q * q * 8 - w * 1.5, z + q * 6.5); g.rotation.set(-dy * q * 1.1 + w * .55, -dx * q * 1.65 + w * -dx * 1.0, dx * q * .5 + w * .35 * dx);
      P.u.uDis.value = clamp(1 - a * 3.4); if (P.u.uDis.value >= 1) g.visible = false;
    };
    const look = lookAt(W * .68, H * .45);
    for (const n of ['button', 'fan', 'main']) { const P = hero[n], i = RM ? 1 : clamp((it - P.dl) / (n === 'main' ? .5 : .34)), dl = n === 'main' ? .1 : n === 'fan' ? .05 : 0; const q = F >= 0 ? 1 : clamp((F + 1 - dl) / .4);
      move(P, q, 1, 0); if (!P.group.visible) continue; if (i < 1) { const z = 1 - back(i); if (n === 'main') { P.group.position.z -= z * 34; P.group.rotation.x += z * .9; P.group.rotation.z += z * -.7; } else { P.group.position.z += z * 9.5; P.group.rotation.y += z * 1.4 * (n === 'fan' ? -1 : 1); P.group.rotation.z += z * .8; } }
      spring(P, it > P.dl + .34 || RM ? 1 : 0, dt); draw(P, dt, look, cam, 1 + q * (n === 'main' ? 2.0 : 0), n === 'main' ? 2.6 : 1); }
    eps.forEach((P, i) => { const a = clamp(F - (i - 1)), q = i === 7 ? 0 : clamp((F - i) / .42); P.group.visible = a > 0 && q < 1; if (!P.group.visible) { P.v = P.vv = 0; return; } move(P, q, ss(a * 1.15), P.z); if (!P.group.visible) return; spring(P, a > .72 ? 1 : 0, dt); draw(P, dt, look, cam, 1 + q * .8, 2.2); });
    // 文字层
    const hq = clamp((F + 1) / .22), on = F < -.55 ? -1 : Math.abs(F - Math.round(F)) < .26 ? Math.round(F) : -2;
    heroEl.style.transform = RM ? '' : `translate3d(${-hq * 30}vw,${hq * 6}vh,0) rotate(${-hq * 9}deg) scale(${1 + hq * .5})`; heroEl.style.opacity = hq < .6 ? 1 : 1 - (hq - .6) / .4; heroEl.style.visibility = hq >= 1 ? 'hidden' : '';
    if (on !== cur) { cur = on; epEls.forEach((el, i) => el.classList.toggle('on', i === on)); tun.classList.toggle('in', F > -.4); } const near = clamp(Math.round(F), 0, 7); epBtn.forEach((b, i) => { if ((i === near) !== b.hasAttribute('aria-current')) b.toggleAttribute('aria-current', i === near); });
    renderer.setViewport(0, H - SH - rect.top, W, SH); renderer.setScissor(0, H - SH - rect.top, W, SH); renderer.render(scene, cam);
  }
  const camP = [0, 0], inkC = new T.Color(C.ink);
  function draw(P, dt, look, c, zoom, pop) { // pop：主角跃出格子的距离
    const h = P.home, v = P.v; P.content.position.set(h.x, h.y, (v - 1) * pop * h.k); P.content.scale.setScalar(h.k); P.mascots.forEach(m => { const s = m.base.s * (.72 + .28 * v) * (1 + (zoom - 1) * .22); m.g.scale.setScalar(s); m.g.position.z = m.base.p.z + (zoom - 1) * 1.5; m.g.rotation.z = m.base.r.z + (1 - v) * .35; m.update(time, dt, look, RM); });
    P.pop(v, time, RM); if (P.tick) P.tick(RM ? .6 : time, v); P.sync(c.position);
  }
  function windows(dt) {
    let any = false; const act = PAGE.active;
    for (const P of wins) {
      const r = P.el.getBoundingClientRect(), o = P.o; const vis = P.group.visible = r.bottom > -160 && r.top < H + 160; if (!vis) { P.v = P.vv = 0; continue; } any = true;
      if (P.pw !== r.width || P.ph !== r.height) { P.pw = r.width; P.ph = r.height; P.setPoly(P.poly(r.width, r.height).map(([x, y]) => [x - r.width / 2, r.height / 2 - y]), mob ? 5 : 7, 26); const b = P.box; let k = Math.min(b.w / P.fw, b.h / P.fh); if (o.strip != null) k = mob ? Math.max(b.h / 9.2, Math.min(b.h / 6.6, 47)) : b.h / 7.6; if (o.news != null) k = Math.max(k, b.h / 8.4) * P.fit; if (o.free) k = Math.min(b.w / 5, b.h / 5.2); P.home = { x: b.x, y: b.y, k }; keep(P, r.left + r.width / 2 - W / 2 + b.x + (o.news === 0 && !mob ? .8 : P === notice && mob ? -.9 : 0) * k, k, W, 1500); }
      P.group.position.set(r.left + r.width / 2 - W / 2, H / 2 - r.top - r.height / 2, 0); const seen = r.top < H * .72, h = P.home; let ox = 0, oy = 0, z = 1;
      if (o.strip != null) { const on = act === o.strip; spring(P, on ? 1 : .0, dt); const v = P.v, hop = on && !RM ? Math.max(0, 1 - (performance.now() - PAGE.called) / 420) : 0; z = 1 + v * .06; if (mob) { ox = lerp(W * .24, W * .1, v) / h.k; oy = lerp(-.8, .75, v); } else { ox = v * 1.3; oy = v * .6 - .1; } oy += Math.sin(hop * Math.PI) * .8; P.content.position.set(h.x + ox * h.k, h.y + oy * h.k, (v * 2.7 - 2.9) * h.k); P.content.scale.setScalar(h.k * z); if (P.bgm) { P.bgm.position.x = -ox * .8; } P.tick && P.tick(RM ? .6 : time * (on ? 1.25 : .7), 1); P.sync(pcam.position); continue; }
      if (o.news != null) { if (mob) oy = 1.5; else if (o.news !== 1) oy = .55; else oy = 1.0; if (o.news === 0 && !mob) ox = .8; } if (P === notice && mob) ox = -.9;
      spring(P, seen || RM ? 1 : 0, dt); const look = lookAt(r.left + r.width / 2, r.top + r.height * .45); draw(P, dt, look, pcam, 1, 1.8); P.content.position.x += ox * h.k; P.content.position.y += oy * h.k; P.sync(pcam.position);
    }
    if (notice && notice.group.visible && performance.now() - poked > 2600) { let b = bubFocus; if (!b) { let d = 1e9; bubs.forEach(x => { const r = x.getBoundingClientRect(), q = Math.abs(r.top + r.height / 2 - H * .5); if (q < d) { d = q; b = x; } }); } notice.mascots[0].set(b.dataset.expr); }
    if (any) { renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.clearDepth(); renderer.render(pscene, pcam); }
  }
  let sy = -1, lb = 0;
  function frame(now) {
    if (dead) return; requestAnimationFrame(frame); if (document.hidden) { last = now; return; } const raw = (now - last) / 1000, dt = Math.min(.05, raw || .016); last = now; if (!RM && !jobs.length && raw > 0 && raw < .25) adapt(raw);
    if (RM) { if (jobs.length) { jobs.shift()(); dirty = true; } if (scrollY === sy && !dirty && now - lb < 400) return; dirty = false; lb = now; } else time += dt; sy = scrollY; G.uT.value = time;
    if (!RM && jobs.length && time - t0 > 1.0 || (jobs.length && scrollY > 40)) jobs.shift()();
    if (hero.main.mascots[0].expr !== 'fire' && now - poked > 2600) hero.main.mascots[0].set('fire');
    renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true); const r = tun.getBoundingClientRect(); if (r.bottom > 0) tunnel(dt, { top: r.top > 0 ? r.top : Math.min(0, r.bottom - SH) }, r.top); windows(dt);
    if (now - lb > 90) { lb = now; const m = vel > .55 ? 'dizzy' : ['fire', 'happy', 'shout', 'star', 'wink', 'calm'][sect + 1]; if (m !== mood || Math.floor(time) % 3 === 0) { mood = m; PAGE.bust(m, { t: time, blink: Math.sin(time * 2.3) > .96 ? 1 : 0 }); } }
  }
  function spy() { const ids = ['timeline', 'notices', 'projects', 'news'].map(i => document.getElementById(i)); const run = () => { let s = -1; ids.forEach((e, i) => { if (e.getBoundingClientRect().top < innerHeight * .45) s = i; }); if (s !== sect || s < 0) { sect = s; PAGE.nav(s); } }; addEventListener('scroll', run, { passive: true }); run(); }
  spy();
  tunnel(.016, { top: 0 }, tun.getBoundingClientRect().top); requestAnimationFrame(n => { last = n; frame(n); });
  // 字体到位后重画拟声词
  const txt = '轰咔哒嗡嘿咻报废叮咚热噗握哇还在运行入围跑起来失败欢迎通知咚哐滋嚓啪嘭唰噔哗！？…—×?17'; Promise.all(['ZCOOL KuaiLe', 'Smiley Sans'].map(n => document.fonts.load(`400 60px "${n}"`, txt))).then(() => { fontsReady = true; redraws.forEach(d => d()); dirty = true; }).catch(() => { }); let fontsReady = false;
  window.__fly = i => scrollTo({ top: tun.offsetTop + (HERO + i * EPL) * SH, behavior: 'instant' });
})();
