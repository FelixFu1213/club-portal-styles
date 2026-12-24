/* 印版：每张画布的 R / G / B 通道 = 朱红版 / 群青版 / 黑版 的油墨覆盖率。
   真正的叠色、套印偏移、纸纹都在着色器里完成；这里只负责制版。 */
(function () {
  const C = window.CLUB;
  const SERIF = '"Noto Serif SC"', SANS = '"Noto Sans SC"', NUM = '"Anton"', MONO = '"JetBrains Mono"';
  const R = [1, 0, 0], B = [0, 1, 0], K = [0, 0, 1];
  const css = (i, a = 1) => `rgb(${i.map(v => Math.round(v * a * 255)).join(',')})`;
  const inv = i => `rgb(${i.map(v => (v ? 0 : 255)).join(',')})`;

  class Plate {
    constructor(w, h, scale) {
      this.w = w; this.h = h; this.s = scale;
      this.c = document.createElement('canvas');
      this.c.width = Math.round(w * scale); this.c.height = Math.round(h * scale);
      this.x = this.c.getContext('2d', { alpha: false });
      this.x.fillStyle = '#000'; this.x.fillRect(0, 0, this.c.width, this.c.height);
      this.x.scale(this.c.width / w, this.c.height / h);
      this.x.globalCompositeOperation = 'lighter';
      this.x.textBaseline = 'alphabetic';
    }
    mode(ink, ko) { const x = this.x; if (ko) { x.globalCompositeOperation = 'multiply'; return inv(ink); } x.globalCompositeOperation = 'lighter'; return css(ink); }
    rect(x, y, w, h, ink, ko) { this.x.fillStyle = this.mode(ink, ko); this.x.fillRect(x, y, w, h); }
    line(x0, y0, x1, y1, ink = K, lw = 1, dash) {
      const c = this.x; c.strokeStyle = this.mode(ink); c.lineWidth = lw; c.setLineDash(dash || []);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
    }
    text(s, x, y, o) {
      const c = this.x; c.font = o.font; c.textAlign = o.align || 'left'; c.letterSpacing = (o.ls || 0) + 'px';
      c.fillStyle = this.mode(o.ink || K, o.ko);
      if (o.sx) { c.save(); c.translate(x, y); c.scale(o.sx, o.sy || 1); c.fillText(s, 0, 0); c.restore(); } else c.fillText(s, x, y);
      const w = c.measureText(s).width; c.letterSpacing = '0px'; return w;
    }
    wrap(s, w, font) {
      const c = this.x; c.font = font; const out = []; let cur = '';
      const tk = s.match(/[A-Za-z0-9.\-:]+|\s|[^A-Za-z0-9\s]/g) || [];
      for (const t of tk) {
        if (c.measureText(cur + t).width > w && cur && !/[，。、；：！？」》）]/.test(t)) {
          let carry = ''; const m = cur.match(/[「《（]$/); if (m) { carry = m[0]; cur = cur.slice(0, -1); }
          out.push(cur.trimEnd()); cur = carry + (t === ' ' ? '' : t);
        } else cur += t;
      }
      if (cur) out.push(cur); return out;
    }
    wrapB(s, w, font) { // 标题：行数不变的前提下让末行别只剩一个字
      const a = this.wrap(s, w, font); if (a.length < 2) return a; let best = a;
      if (a[a.length - 1].length < 4) for (let q = w; q > w * .5; q -= 8) { const b = this.wrap(s, q, font); if (b.length > a.length) break; best = b; } for (let i = 0; i < best.length - 1; i++) if (/[^第]一$/.test(best[i])) { best = best.slice(); best[i] = best[i].slice(0, -1); best[i + 1] = '一' + best[i + 1]; } return best;
    }
    para(s, x, y, w, lh, o) { const l = /^900/.test(o.font) ? this.wrapB(s, w, o.font) : this.wrap(s, w, o.font); l.forEach((t, i) => this.text(t, x, y + i * lh, o)); return y + l.length * lh; }
    /* 调幅网点：fn(u,v) 返回 0–1 色调 */
    dots(x, y, w, h, fn, ink, pitch = 7, ang = 45, target) {
      const c = target || this.x, a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      if (!target) c.fillStyle = this.mode(ink); else c.fillStyle = '#fff';
      const cx = x + w / 2, cy = y + h / 2, n = Math.ceil(Math.hypot(w, h) / 2 / pitch) + 1;
      c.beginPath();
      for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
        const px = cx + (i * ca - j * sa) * pitch, py = cy + (i * sa + j * ca) * pitch;
        if (px < x - pitch || px > x + w + pitch || py < y - pitch || py > y + h + pitch) continue;
        const t = Math.max(0, Math.min(1, fn((px - x) / w, (py - y) / h))); if (t < 0.012) continue;
        const r = t < 0.7 ? pitch * Math.sqrt(t / Math.PI) : pitch * (0.472 + (t - 0.7) / 0.3 * 0.25);
        c.moveTo(px + r, py); c.arc(px, py, r, 0, 6.2832);
      }
      c.fill(); c.restore();
    }
    /* 字形里的网点 */
    dotText(s, x, y, font, box, fn, ink, pitch, ang, align) {
      const t = document.createElement('canvas'); t.width = this.c.width; t.height = this.c.height;
      const c = t.getContext('2d'); c.setTransform(this.x.getTransform());
      this.dots(box[0], box[1], box[2], box[3], fn, ink, pitch, ang, c);
      c.globalCompositeOperation = 'destination-in'; c.font = font; c.textAlign = align || 'left'; c.fillText(s, x, y);
      c.globalCompositeOperation = 'source-in'; c.fillStyle = css(ink); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillRect(0, 0, t.width, t.height); c.restore();
      const m = this.x; m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = 'lighter'; m.drawImage(t, 0, 0); m.restore();
    }
    art(cv, x, y, w, h) { if (!cv) return; this.x.globalCompositeOperation = 'lighter'; this.x.drawImage(cv, x, y, w, h); }
    reg(x, y, r = 7, ink = K) {
      const c = this.x; c.strokeStyle = this.mode(ink); c.lineWidth = 0.9; c.beginPath(); c.arc(x, y, r * 0.62, 0, 6.3);
      c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    }
    bar(x, y, s = 9) { [[R, 1], [R, .5], [B, 1], [B, .5], [[1, 1, 0], 1], [K, 1]].forEach(([i, a], n) => a === 1 ? this.rect(x + n * s, y, s, s, i) : this.dots(x + n * s, y, s, s, () => .4, i, 3, 30)); }
  }

  /* ---------- 用 3D 小场景「拍照」，再过网 ---------- */
  function Camera3D(T) {
    const r = new T.WebGLRenderer({ antialias: false, alpha: false });
    r.setPixelRatio(1); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace;
    const mats = {};
    const mat = (t = 1, red = 0, k = 0) => {
      const key = [t, red, k].join();
      return mats[key] || (mats[key] = new T.ShaderMaterial({
        lights: true, side: T.DoubleSide,
        uniforms: T.UniformsUtils.merge([T.UniformsLib.lights, { m: { value: new T.Vector3(t, red, k) } }]),
        vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vN;
void main(){
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vN=normalize(transformedNormal);}`,
        fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 m; varying vec3 vN;
void main(){ vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); vec3 L=directionalLights[0].direction;
float nl=max(dot(n,L),0.); float s=getShadowMask(); float up=dot(n,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)*.5+.5;
float l=m.x*(.10+.20*up+.92*nl*s);
gl_FragColor=vec4(m.y*(m.x>.99?1.:.72+.28*(1.-l)),clamp(1.-l,0.,1.),m.z,1.);}`
      }));
    };
    const sT = { value: null }, sP = { value: 10 }, sR = { value: new T.Vector2() }, sC = { value: 1 };
    const screen = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
      uniforms: { t: sT, p: sP, res: sR, con: sC }, depthTest: false,
      vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D t; uniform float p,con; uniform vec2 res; varying vec2 u;
float spot(vec2 q,float a){ float c=cos(a),s=sin(a); q=mat2(c,s,-s,c)*q/p*6.28318; return (cos(q.x)+cos(q.y))*.25+.5; }
float ht(float v,float s){ float th=1.-s; return v<.02?0.:v>.985?1.:smoothstep(-.09,.09,v*1.04-.02-th); }
void main(){ vec2 q=u*res; vec3 c=texture2D(t,u).rgb; float b=clamp((c.g-.5)*con+.5,0.,1.); 
float r=clamp(c.r,0.,1.);
gl_FragColor=vec4(ht(r,spot(q,.262)),ht(b*b*(3.-2.*b)*.94,spot(q,.785)),ht(c.b,spot(q,1.31)),1.); }`
    })); screen.frustumCulled = false;
    const sSc = new T.Scene(); sSc.add(screen); const sCam = new T.Camera();
    const box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 28), sph = new T.SphereGeometry(1, 22, 14), cap = new T.CapsuleGeometry(1, 1.6, 6, 12);

    function make(build, w, h, pitch) {
      const sc = new T.Scene(), cam = new T.PerspectiveCamera(30, w / h, .1, 200);
      const L = new T.DirectionalLight(0xffffff, 1); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.radius = 1.2; L.shadow.normalBias = .03;
      sc.add(L, L.target);
      const add = (g, t, red, k, x, y, z, sx, sy, sz, parent) => { const o = new T.Mesh(g, mat(t, red, k)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; (parent || sc).add(o); return o; };
      const h3 = {
        T, sc, cam, L, w, h, aspect: w / h,
        box: (x, y, z, sx, sy, sz, t = .95, red = 0, k = 0, p) => add(box, t, red, k, x, y, z, sx, sy, sz, p),
        cyl: (x, y, z, r1, hh, t = .95, red = 0, k = 0, p) => add(cyl, t, red, k, x, y, z, r1, hh, r1, p),
        ball: (x, y, z, r1, t = .95, red = 0, k = 0, p) => add(sph, t, red, k, x, y, z, r1, r1, r1, p),
        floor: (t = 1, red = 0) => { const o = add(new T.PlaneGeometry(1, 1), t, red, 0, 0, 0, 0, 120, 120, 1); o.rotation.x = -Math.PI / 2; return o; },
        wall: (z, t = 1, red = 0) => add(new T.PlaneGeometry(1, 1), t, red, 0, 0, 0, z, 120, 120, 1),
        person: (x, z, s = 1, t = .7, red = 0, k = 0) => { const g = new T.Group(); add(cap, t, red, k, 0, .52 * s, 0, .2 * s, .2 * s, .15 * s, g); add(sph, .95, 0, 0, 0, 1.08 * s, 0, .15 * s, .15 * s, .15 * s, g); g.position.set(x, 0, z); sc.add(g); return g; },
        crowd: (pts, s, t = .6, red = 0) => {
          const b = new T.InstancedMesh(cap, mat(t, red), pts.length), hd = new T.InstancedMesh(sph, mat(t, red), pts.length), m = new T.Matrix4();
          pts.forEach(([x, z], i) => { const q = s * (.9 + (i * 37 % 10) / 50); m.makeScale(.2 * q, .2 * q, .16 * q).setPosition(x, .52 * q, z); b.setMatrixAt(i, m); m.makeScale(.15 * q, .15 * q, .15 * q).setPosition(x, 1.08 * q, z); hd.setMatrixAt(i, m); });
          b.castShadow = hd.castShadow = b.receiveShadow = true; sc.add(b, hd);
        },
        inst: (n, t, red) => { const o = new T.InstancedMesh(box, mat(t, red), n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; sc.add(o); return o; },
        look: (px, py, pz, tx, ty, tz, fov = 30) => { cam.fov = fov; cam.position.set(px, py, pz); cam.lookAt(tx, ty, tz); cam.updateProjectionMatrix(); },
        light: (x, y, z, r2 = 7) => { L.position.set(x, y, z); const c = L.shadow.camera; c.left = c.bottom = -r2; c.right = c.top = r2; c.near = .1; c.far = 80; c.updateProjectionMatrix(); },
        con: 1.15
      };
      build(h3);
      const rt = new T.WebGLRenderTarget(w, h, { samples: 4 }); r.setSize(w, h, false);
      r.setRenderTarget(rt); r.setClearColor(0x000000, 1); r.render(sc, cam);
      r.setRenderTarget(null); sT.value = rt.texture; sP.value = pitch; sR.value.set(w, h); sC.value = h3.con; r.render(sSc, sCam);
      const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(r.domElement, 0, 0);
      rt.dispose(); L.shadow.map && L.shadow.map.dispose(); return out;
    }
    return { make, dispose: () => r.dispose() };
  }

  /* ---------- 八年的八张「照片」 + 新闻主图 ---------- */
  function server(q, x, y, z, s) { // 那台旧服务器
    const g = new q.T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); q.sc.add(g);
    q.box(0, 1.5, 0, 1.5, 3, 1.7, .82, .0, 0, g);
    q.box(0, 1.5, .87, 1.34, 2.84, .06, .5, 0, 0, g);
    for (let i = 0; i < 5; i++) { q.box(0, 2.62 - i * .3, .92, 1.16, .23, .08, .92, i === 1 ? 1 : 0, 0, g); q.box(.42, 2.62 - i * .3, .97, .16, .07, .04, .3, 0, 1, g); }
    for (let i = 0; i < 9; i++) q.box(0, 1.02 - i * .095, .92, 1.1, .045, .07, .95, 0, 0, g);
    q.ball(-.48, 1.18, .93, .055, 1, 1, 0, g); q.ball(-.32, 1.18, .93, .055, 1, 1, 0, g);
    for (const a of [-1, 1]) for (const b of [-1, 1]) q.cyl(a * .55, -.08, b * .62, .12, .16, .3, 0, .6, g);
    for (let i = 0; i < 7; i++) q.box(.76, 2.5 - i * .16, 0, .03, .07, 1.1, .35, 0, 0, g);
    return g;
  }
  function arm(q, x, y, z, s, ry, a, red) { // 六轴机械臂
    const T = q.T, base = new T.Group(); base.position.set(x, y, z); base.scale.setScalar(s); base.rotation.y = ry; q.sc.add(base);
    q.cyl(0, .12, 0, .62, .24, .55, 0, 0, base); q.cyl(0, .42, 0, .44, .4, .9, red, 0, base);
    const J = (p, yy, rz) => { const g = new T.Group(); g.position.y = yy; g.rotation.z = rz; p.add(g); const c = q.cyl(0, 0, 0, .34, .62, .95, red, 0, g); c.rotation.x = Math.PI / 2; const d = q.cyl(0, 0, 0, .2, .72, .25, 0, .8, g); d.rotation.x = Math.PI / 2; return g; };
    const j1 = J(base, .85, a[0]); q.box(0, .85, 0, .42, 1.5, .4, .95, red, 0, j1); q.box(0, .85, .22, .16, 1.1, .03, .4, 0, .8, j1);
    const j2 = J(j1, 1.75, a[1]); q.box(0, .75, 0, .34, 1.35, .34, .55, 0, 0, j2); q.box(.19, .75, 0, .04, 1, .14, .4, 0, .8, j2);
    const j3 = J(j2, 1.5, a[2]); j3.scale.setScalar(.8); q.cyl(0, .5, 0, .2, .5, .5, 0, 0, j3);
    q.box(0, .8, 0, .95, .16, .3, .95, red, 0, j3);
    for (const d of [-1, 1]) { const f = q.box(d * .4, 1.12, 0, .13, .62, .24, .9, 0, 0, j3); f.rotation.z = -d * .18; q.box(d * .32, 1.48, 0, .1, .3, .24, .3, 0, .8, j3); }
    return base;
  }
  const ART = {
    2019(q) { // 七个人与一台旧服务器
      const w = q.aspect > 1; q.floor(1, .0); q.wall(-3.2, 1, 1); server(q, 0, .16, -.7, 1);
      const P = w ? [[-2.3, .1, 0], [-1.75, 1.3, 0], [-1, 2.1, 0], [0, 1.5, 0], [.9, 2.2, 0], [1.65, 1.2, 0], [2.2, .1, 0]] : [[-1.62, .15, 0], [-1.5, 1.6, 0], [-.75, 2.6, 0], [.1, 1.5, 0], [.72, 2.75, 0], [1.42, 1.5, 0], [1.72, .1, 0]];
      P.forEach(([x, z], i) => q.person(x, z, 1.02 + (i % 3) * .05, i % 2 ? .32 : .92, i === 2 || i === 5 ? 1 : 0));
      for (let i = 0; i < 12; i++) q.ball(-.85 - i * .15, .06, -1.1 - Math.sin(i * .7) * .3, .06, .25, 0, .7);
      q.light(-4, 8, 6, 6); q.look(.9, 5.6, w ? 9 : 13.5, 0, w ? 1.35 : 1.35, .3, w ? 27 : 23); q.con = 1.25;
    },
    2020(q) { // 线上读论文：注意力矩阵 + 400 位听众
      q.floor(1, 0); const n = 9, s = .42;
      q.box(0, .1, .9, 5, .18, 2.6, .85, 0, 0); for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) q.box(-2.1 + c * .38, .23, .15 + r * .36, .3, .08, .28, r === 3 && c > 3 && c < 8 ? .9 : .55, 0, 0);
      const g = new q.T.Group(); g.position.set(0, .2, -.45); g.rotation.x = -.16; q.sc.add(g);
      q.box(0, 1.95, -.08, 5, 4, .14, .3, 0, .5, g); 
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = Math.exp(-Math.abs(i - j) * .75) + (Math.sin(i * 12.9 + j * 78.2) * .5 + .5) * .5 * (j < i ? 1 : .35); q.box((j - (n - 1) / 2) * s, 1.95 + ((n - 1) / 2 - i) * .4, .02 + v * .09, s * .9, .36, .1 + v * .2, 1 - Math.min(.85, v * .2), Math.min(1, v), 0, g); }
      const pts = []; for (let i = 0; i < 400; i++) { const a = i * 2.39996, r = 4 + Math.sqrt(i) * .42; pts.push([Math.cos(a) * r, Math.sin(a) * r * .9 + .5]); } const ok = pts.filter(p => !(Math.abs(p[0]) < 2.9 && p[1] < 2.6 && p[1] > -1.2)); q.crowd(ok.filter((_, i) => i % 9), .8, .16, 0); q.crowd(ok.filter((_, i) => !(i % 9)), .8, .98, 1);
      q.light(-6, 8, 5, 13); q.look(0, 8.5, 12.5, 0, q.aspect > 1.2 ? 1.35 : 1.4, .3, q.aspect > 1.2 ? 32 : 42); q.con = 1.2;
    },
    2021(q) { // 18 支队伍，24 小时
      q.floor(.95, 0); let n = 0;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) {
        const x = (c - 1) * 2.7 + (r % 2) * .25, z = (r - 2.5) * 1.9, red = (n * 7) % 5 === 0 ? 1 : 0; n++;
        q.box(x, .7, z, 2, .08, .95, .97, red); for (const a of [-.9, .9]) q.box(x + a, .35, z, .07, .7, .8, .5);
        for (let i = 0; i < 3; i++) { const lx = x - .62 + i * .62; q.box(lx, .76, z + .1, .4, .03, .28, .5); const s = q.box(lx, .92, z - .06, .4, .3, .03, (n + i) % 3 ? .2 : 1, 0, (n + i) % 3 ? .9 : 0); s.rotation.x = -.22; const p = q.person(lx, z + .72, .86, (n + i) % 4 ? .2 : .98, (n * 3 + i) % 7 === 0 ? 1 : 0); p.rotation.x = -.18; }
      }
      q.light(-6, 11, -3, 10); q.look(7.5, 10.5, 9.5, .1, .2, 0, q.aspect > 1 ? 34 : 42); q.con = 1.25;
    },
    2022(q) { // 《握手》
      q.floor(1, 0); q.wall(-3, 1, 0);
      const sun = q.cyl(.4, 3.5, -2.9, 2.35, .1, 1, 1); sun.rotation.x = Math.PI / 2;
      q.box(0, .2, 0, 9, .4, 3, .9, 0, 0);
      if (q.aspect > 1.1) { arm(q, -2.75, .4, 0, 1.12, 0, [.12, -1.25, -.5], 0); arm(q, 2.95, .4, 0, 1.12, Math.PI, [.12, -1.25, -.5], 1); q.look(1, 3.6, 12.5, .1, 2.3, 0, 27); }
      else { arm(q, -1.5, .4, 0, 1.25, 0, [.32, -1.15, -.75], 1); q.look(1.6, 3.6, 12.5, 0, 2.7, 0, 27); }
      q.light(-4, 7, 7, 7); q.con = 1.3;
    },
    2023(q) { // 8 张显卡
      q.floor(1, 1); q.wall(-6, 1, 1);
      for (let i = 0; i < 8; i++) {
        const c = i % 4, r = i >> 2, g = new q.T.Group(); g.position.set((c - 1.5) * 1.5, 1.1 + r * 2.5, r * -.4); g.rotation.y = -.55; q.sc.add(g);
        q.box(0, 0, 0, .52, 2.15, 3.6, .55, 0, 0, g); q.box(.29, 0, 0, .08, 2.05, 3.5, .9, 0, 0, g);
        for (const z of [-.85, .85]) { const f = q.cyl(.34, 0, z, .78, .1, .2, 0, .85, g); f.rotation.z = Math.PI / 2; const hb = q.cyl(.42, 0, z, .2, .12, .95, 1, 0, g); hb.rotation.z = Math.PI / 2; for (let k = 0; k < 9; k++) { const b = q.box(.41, Math.sin(k * .698) * .46, z + Math.cos(k * .698) * .46, .03, .15, .5, .9, 0, 0, g); b.rotation.x = -k * .698 + .5; } }
      }
      for (const y of [0, 2.42]) q.box(0, y - .08, -.2, 7.6, .14, 4, .7);
      q.light(6, 8, 7, 7); q.look(6.6, 5.4, 11.5, .1, q.aspect > 1 ? 2.2 : 2.35, 0, q.aspect > 1 ? 30 : 36); q.con = 1.3;
    },
    2024(q) { // 凌晨三点的走廊
      q.floor(.9, 0); q.box(-2.1, 2, -14, .2, 4, 40, .75); q.box(0, 4.05, -14, 4.4, .1, 40, .35); q.box(0, 2, -33, 4.4, 4, .2, 1, 1);
      for (let i = 0; i < 9; i++) { const z = 3 - i * 3.7; q.box(2.1, 2, z, .2, 4, 2.1, .6); q.box(2.1, 3.55, z - 1.85, .2, .95, 1.7, .6); q.box(-1.96, 1.45, z - 1, .08, 2.8, 1.3, .3, 0, .3); q.box(-1.9, 1.4, z - .55, .1, .1, .1, 1, 1); q.box(0, 3.98, z, 1.3, .06, .3, 1, 0); }
      [[1.1, -.2, .9], [-1.2, -3.4, .4], [.9, -6.6, .9], [-.6, -10, .4], [.9, -14, .9], [1.25, -7.2, .5], [-1.3, -4.2, .8], [.2, -19, .5]].forEach(([x, z, t], i) => { const p = q.person(x, z, 1.55, t, i % 3 === 0 ? 1 : 0); if (i % 2) p.rotation.z = .1; });
      q.box(1.55, .3, -4.5, .5, .5, .5, .9, 1); q.box(-1.6, .2, .4, .5, .35, .7, .9, 0);
      q.light(9, 6.2, -4, 26); q.L.target.position.set(0, 0, -10); q.look(-.35, 1.75, 7, 0, 1.75, -8, q.aspect > 1 ? 38 : 50); q.con = 1.35;
    },
    2025(q) { // 一百个人站成 100
      q.floor(1, 0); const c = document.createElement('canvas'), wd = q.aspect > 1; c.width = 150; c.height = 90; const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 74px "Archivo Black", "Noto Sans SC"'; x.fillText('100', 75, 48);
      const d = x.getImageData(0, 0, 150, 90).data, P = [], A = [];
      const S0 = 4.1, dz = wd ? -2.1 : 0; for (let j = 0; j < 90; j += S0) for (let i = 0; i < 150; i += S0) { if (d[((j | 0) * 150 + (i | 0)) * 4] > 120) (P.length % 9 === 4 && A.length < P.length / 7 ? A : P).push([(i - 75) / 9 + Math.sin(i * 7 + j) * .05, (j - 45) / 8 + Math.sin(i + j * 5) * .05 + dz]); }
      q.crowd(P, .7, .16, 0); q.crowd(A, .7, .98, 1);
      for (let i = 0; i < 9; i++) q.crowd([[Math.sin(i * 5.1) * 9, 3 + Math.cos(i * 3.7) * 3.4]], .7, i % 3 ? .16 : .98, i % 3 ? 0 : 1);
      q.light(-4, 9, -3, 11); q.look(0, 21, wd ? 9 : 8, 0, 0, .1, wd ? 33 : 48); q.con = 1.2;
    },
    2026(q) { // 玻璃柜里还在运行
      q.floor(1, 0); q.wall(-5, .85, 0); q.box(0, .45, 0, 3, .9, 2.7, .95, 1); server(q, 0, 1.06, 0, .8);
      const e = (x, y, z, a, b, c) => q.box(x, y, z, a, b, c, .15, 0, .9);
      for (const a of [-1.4, 1.4]) for (const b of [-1.25, 1.25]) e(a, 2.35, b, .06, 2.9, .06);
      for (const y of [.93, 3.8]) { for (const b of [-1.25, 1.25]) e(0, y, b, 2.86, .06, .06); for (const a of [-1.4, 1.4]) e(a, y, 0, .06, .06, 2.56); }
      const N = 46; for (let i = 0; i < N; i++) { const a = i / N * 6.283 + .1, r = 4.1 + (i % 3) * 1.05; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 2.2 && Math.abs(x) < 1.5 && i % 3 === 0) continue; const s = .34 + (i * 7 % 5) * .07; q.box(x, s * .7, z, s, s * 1.4, s, i % 2 ? .95 : .5, i % 5 === 0 ? 1 : 0); }
      [[-2.3, 2.6], [2.5, 2.2], [-3.1, .4], [3, -.6], [.9, 3.2]].forEach(([x, z], i) => q.person(x, z, 1.25, i % 2 ? .4 : .85, i === 1 ? 1 : 0));
      q.light(-5, 9, 5, 8); q.look(3.2, 6, 13, 0, 1.7, 0, q.aspect > 1 ? 30 : 34); q.con = 1.25;
    },
    glass(q) { // 《透明脑》：走进神经元激活
      q.floor(1, 1); const n = 24, sp = .3, I = [[], []];
      const f = (x, z) => 2.9 * Math.exp(-((x + 1.8) ** 2 + (z + .9) ** 2) / 1.2) + 2.2 * Math.exp(-((x - 1.9) ** 2 + (z + 1.4) ** 2) / .9) + 1.4 * Math.exp(-((x - 1.8) ** 2 + (z - 1.7) ** 2) / .6) + 1 * Math.exp(-((x + 2) ** 2 + (z - 1.9) ** 2) / .5) + .14;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i - n / 2 + .5) * sp, z = (j - n / 2 + .5) * sp; if (Math.abs(x - Math.sin(z * 1.1) * .5) < .36) continue; const h = f(x, z); I[h > 1.45 ? 1 : 0].push([x, h, z]); }
      q.box(0, .02, 0, n * sp + .3, .05, n * sp + .3, 1, 0);
      I.forEach((a, r) => { const m = q.inst(a.length, .99, r ? .985 : 0), M = new q.T.Matrix4(); a.forEach(([x, h, z], i) => m.setMatrixAt(i, M.makeScale(.23, h, .23).setPosition(x, h / 2, z))); });
      const s = n * sp / 2 + .15, e = (x, y, z, a, b, c) => { q.box(x, y, z, a, b, c, .15, 0, .95).castShadow = false; }; // 玻璃罩只画棱，不投影
      for (const a of [-s, s]) for (const b of [-s, s]) e(a, 1.75, b, .055, 3.5, .055); for (const b of [-s, s]) { e(0, 3.5, b, s * 2, .055, .055); e(b, 3.5, 0, .055, .055, s * 2); }
      q.person(.45, 2.9, .8, .16, 0); q.person(-.05, .6, .72, .16, 0); q.person(.3, 4.7, .85, .16, 0);
      q.light(-6, 6, 4, 7); q.look(2.6, 8.2, 10.6, 0, .8, .2, q.aspect > 1.3 ? 36 : 43); q.con = 1.3;
    }
  };

  /* ---------- 海报面：社名 + 口号，一行印满整张长纸 ---------- */
  const LINE = [...(C.name + C.slogan)];
  function poster(p, L, W, scale, mob) {
    const g = new Plate(mob ? W : L, mob ? L : W, scale);
    if (p === 17) return cover(g, mob);
    if (mob) { // 竖排：一折一字
      const ch = LINE[p], f = `900 316px ${SERIF}`;
      if (p < 3) {
        g.dotText(ch, W / 2 + 10, 283, f, [0, 0, W, L], (u, v) => .25 + .55 * v, R, 7, 15, 'center');
        g.text(ch, W / 2 - 3, 275, { font: f, ink: B, align: 'center' });
      } else if (ch) {
        g.dots(0, 0, W, L, (u, v) => p % 2 ? .4 * v : .4 * (1 - v), B, 8, 45);
        g.text(ch, W / 2, 275, { font: f, ink: R, align: 'center' });
      } else g.dots(0, 0, W, L, (u, v) => .5 + .45 * Math.sin((v + p) * 3.1), p % 2 ? R : B, 10, 30);
      g.text(C.en, 14, 22, { font: `700 12px ${MONO}`, ls: 3 }); g.reg(W - 18, 18);
      return g;
    }
    const c = g.x, adv = L * 17 / 13, X0 = 0, fs = Math.min(W * .955, adv * 1.02), f = `900 ${fs}px ${SERIF}`, by = W * .85;
    const off = -p * L;
    c.save(); c.translate(off, 0);
    // 阈值线：群青自下而上涌起，越过一条线后变成朱红
    const x0 = p * L;
    if (p >= 5) g.dots(x0, 0, L, W, (u, v) => { const x = (p + u - 5) / 12, y = 1 - v; const h = .16 + .3 * Math.sin(x * 9.5 + .4) * x + .22 * x; return Math.max(0, Math.min(.62, (h - y) * 1.9 + .12)); }, B, 11, 45);
    c.restore();
    for (let i = 0; i < 13; i++) {
      const cx = X0 + (i + .5) * adv; if (cx + adv < x0 - 60 || cx - adv > x0 + L + 60) continue;
      const lx = cx - x0;
      if (i < 3) {
        g.dotText(LINE[i], lx + 17, by + 12, f, [0, 0, L, W], (u, v) => .12 + .75 * v, R, 10, 15, 'center');
        g.text(LINE[i], lx - 4, by, { font: f, ink: B, align: 'center' });
      } else {
        const last = i === 12 || LINE[i] === '，';
        g.dotText(LINE[i], lx + 13, by + 10, f, [0, 0, L, W], () => .3, K, 9, 70, 'center');
        g.text(LINE[i], lx, by, { font: f, ink: last ? B : R, align: 'center' });
      }
    }
    g.text(`${C.en}  /  ${C.kind}`, 20, 30, { font: `700 13px ${MONO}, ${SANS}`, ls: 1 });
    g.text(String(p + 1).padStart(2, '0'), L - 20, 30, { font: `700 13px ${MONO}`, align: 'right' });
    g.reg(L / 2, W - 20, 9); if (p % 3 === 0) g.bar(20, W - 26, 11);
    return g;
  }
  function cover(g, mob) {
    const { w, h } = g; const m = Math.min(w, h);
    g.rect(0, 0, w, h, R);
    g.dots(0, h * .3, w, h * .7, (u, v) => .95 * v * v, B, 8, 45);
    const cx = w / 2, fs = mob ? 84 : 128;
    if (mob && h < 400) { g.text(C.name, cx, h * .5, { font: `900 ${fs}px ${SERIF}`, align: 'center', ink: R, ko: 1 }); g.text('折页计划 / 社刊', cx, h * .5 + 40, { font: `700 18px ${SANS}`, align: 'center', ink: R, ko: 1 }); return g; }
    [...C.name].forEach((c, i) => { const y = h * .06 + fs * (i + .92); g.dotText(c, w - fs - 26 + 8, y + 7, `900 ${fs}px ${SERIF}`, [0, 0, w, h], () => .55, B, 6, 45); g.text(c, w - fs - 26, y, { font: `900 ${fs}px ${SERIF}`, ink: R, ko: 1 }); });
    const c = g.x; c.save(); c.translate(w - fs - 74, h * .07); c.rotate(Math.PI / 2); g.text('折页计划　社刊', 0, 0, { font: `700 20px ${SANS}`, ink: R, ko: 1, ls: 4 }); c.restore();
    g.text(`${C.founded}—2026`, w - 28, h - 34, { align: 'right', font: `400 54px ${NUM}`, ink: R, ko: 1 }); 
    c.globalCompositeOperation = 'multiply'; g.text(`${C.founded}—2026`, w - 28, h - 34, { align: 'right', font: `400 54px ${NUM}`, ink: B, ko: 1 });
    return g;
  }

  /* ---------- 大事记：八个对开页，四种版式轮换 ---------- */
  const yy = e => String(e.year).slice(2);
  const VAR = [0, 1, 2, 3, 1, 4, 3, 0];
  function photo(i, L, W, scale, mob, cam) { const v = VAR[i], w = mob ? W : v % 2 ? L * 2 : L, h = mob ? L : v === 1 ? Math.round(W * .6) : W; return cam.make(ART[C.timeline[i].year], Math.round(w * scale), Math.round(h * scale), (mob ? 3.9 : 4.5) * scale); }
  function spread(i, L, W, scale, mob, pic) { // -> [上/左页, 下/右页]
    const e = C.timeline[i], P = [0, 1].map(() => new Plate(mob ? W : L, mob ? L : W, scale));
    const pj = C.projects.filter(p => p.year === e.year).map(p => `《${p.name}》`).join('');
    const art = () => pic;
    const [a, b] = P;
    if (mob) {
      const w = W, h = L, flip = i % 2, solid = i === 2 || i === 5 ? (i === 2 ? R : B) : null;
      a.art(art(w, h), 0, 0, w, h);
      const ink = i % 3 === 1 ? B : R;
      if (solid) b.rect(0, 0, w, h, solid);
      const ko = !!solid, I = solid || K;
      const f = `400 128px ${NUM}`;
      if (ko) b.text(yy(e), w - 16, 126, { font: f, align: 'right', ink: solid, ko }); else { b.dotText(yy(e), w - 10, 131, f, [0, 0, w, 150], (u, v) => .65 - .5 * v, ink === R ? B : R, 5, 45, 'right'); b.text(yy(e), w - 16, 126, { font: f, align: 'right', ink }); }
      b.text(e.date, 18, 40, { font: `700 17px ${MONO}`, ink: I, ko }); b.text(`第 ${i + 1} 折 / 8`, 18, 64, { font: `500 15px ${SANS}`, ink: I, ko });
      const tf = `900 29px ${SERIF}`, y = b.para(e.title, 18, 170, w - 34, 37, { font: tf, ink: I, ko });
      const y2 = b.para(e.text, 18, y + 2, w - 34, 27, { font: `${ko ? 700 : 500} 17px ${SANS}`, ink: I, ko });
      if (pj && y2 < h - 14) b.text(`夹着书签 ${pj}`, 18, h - 14, { font: `700 14px ${SANS}`, ink: ko ? I : B, ko });
      return P;
    }
    const v = VAR[i], body = { font: `500 20px ${SANS}` };
    const tag = (g, x, y, ink = K, ko) => { if (!pj) return; g.text('夹着书签', x, y, { font: `500 16px ${SANS}`, ink, ko }); g.text(pj, x + 74, y, { font: `900 19px ${SERIF}`, ink: ko ? ink : B, ko }); };
    const folio = (g, n, right, ink = K, ko) => { g.text(`${C.name}社刊`, right ? L - 24 : 24, W - 20, { font: `500 13px ${SANS}`, align: right ? 'right' : 'left', ink, ko }); g.text(String(n).padStart(2, '0'), right ? L - 100 : 100, W - 20, { font: `700 13px ${MONO}`, align: right ? 'right' : 'left', ink, ko }); };
    if (v === 0) { // 左图满版，右侧巨大年份
      a.art(art(L, W), 0, 0, L, W);
      b.dotText(yy(e), 26, 356, `400 330px ${NUM}`, [0, 30, L, 360], (u, t) => .12 + .75 * t, B, 8, 45);
      b.text(yy(e), 16, 346, { font: `400 330px ${NUM}`, ink: R });
      b.text(e.date, L - 24, 44, { font: `700 20px ${MONO}`, align: 'right' }); b.text(`第 ${i + 1} 折`, L - 24, 70, { font: `500 16px ${SANS}`, align: 'right' });
      const y = b.para(e.title, 24, 424, L - 48, 52, { font: `900 42px ${SERIF}` });
      b.para(e.text, 24, y - 4, L - 56, 34, body); tag(b, 24, W - 52); folio(b, i * 2 + 2, 1); b.bar(24, 26, 10);
    } else if (v === 1) { // 图跨折缝，文字在下
      const h = Math.round(W * .6), im = art(L * 2, h); a.art(im, 0, 0, L * 2, h); b.art(im, -L, 0, L * 2, h);
      const col = i === 1 ? B : R, oth = i === 1 ? R : B;
      a.dotText(yy(e), 30, W - 22, `400 250px ${NUM}`, [0, h - 60, L, W - h + 60], (u, t) => .7 - .55 * t, oth, 7, 45); a.text(yy(e), 20, W - 30, { font: `400 250px ${NUM}`, ink: col });
      a.text(e.date, L - 22, h + 44, { font: `700 20px ${MONO}`, align: 'right' }); a.text(`第 ${i + 1} 折`, L - 22, h + 70, { font: `500 16px ${SANS}`, align: 'right' }); a.reg(L - 32, W - 30);
      const y = b.para(e.title, 20, h + 62, L - 40, 50, { font: `900 42px ${SERIF}` });
      b.para(e.text, 20, y - 4, L - 46, 33, body); tag(b, 20, W - 48); folio(b, i * 2 + 2, 1);
    } else if (v === 2 || v === 4) { // 实地满版反白字 + 右图满版
      const s = v === 2 ? R : B, o = v === 2 ? B : R;
      a.rect(0, 0, L, W, s); a.dots(0, W * .45, L, W * .55, (u, t) => .5 * t * t, o, 9, 45);
      a.text(yy(e), 18, 330, { font: `400 310px ${NUM}`, ink: s, ko: 1 });
      a.text(e.date, L - 24, 44, { font: `700 20px ${MONO}`, align: 'right', ink: s, ko: 1 }); a.text(`第 ${i + 1} 折`, L - 24, 70, { font: `700 16px ${SANS}`, align: 'right', ink: s, ko: 1 });
      const white = (fn) => { fn(s, 1); };
      let y; const T = { font: `900 41px ${SERIF}` }, lines = a.wrapB(e.title, L - 44, T.font), bl = a.wrap(e.text, L - 52, `700 20px ${SANS}`);
      const top = 366; a.rect(0, top, L, 26 + lines.length * 50 + bl.length * 34 + 24, o, 1);
      white((q, ko) => { y = a.para(e.title, 24, top + 50, L - 44, 50, { ...T, ink: q, ko }); y = a.para(e.text, 24, y - 2, L - 52, 34, { font: `700 20px ${SANS}`, ink: q, ko }); });
      b.art(art(L, W), 0, 0, L, W);
      if (pj) { b.rect(0, W - 64, 270, 44, [1, 1, 1], 1); [R, B, K].forEach(q => b.rect(0, W - 64, 270, 44, q, 1)); tag(b, 18, W - 36); }
    } else { // 整张照片跨页，文字压在挖白的标签上
      const im = art(L * 2, W); a.art(im, 0, 0, L * 2, W); b.art(im, -L, 0, L * 2, W);
      const bh = 232, bw = L - 34, by = W - bh - 26; [R, B, K].forEach(q => b.rect(0, by, bw, bh, q, 1));
      b.text(e.date, 22, by + 38, { font: `700 20px ${MONO}` }); b.text(`第 ${i + 1} 折`, bw - 20, by + 38, { font: `500 16px ${SANS}`, align: 'right' });
      const y = b.para(e.title, 22, by + 92, bw - 40, 48, { font: `900 42px ${SERIF}` }); const y2 = b.para(e.text, 22, y - 8, bw - 44, 33, body); if (y2 < by + bh - 4) tag(b, 22, by + bh - 18);
      [R, B, K].forEach(q => a.rect(24, 24, 176, 150, q, 1)); a.text(yy(e), 34, 164, { font: `400 142px ${NUM}`, ink: i === 3 ? R : B });
    }
    return P;
  }
  /* 首折：社团自述与数字 */
  function intro(L, W, scale, mob) {
    const g = new Plate(mob ? W : L, mob ? L : W, scale), w = g.w, h = g.h, k = mob ? .74 : 1;
    g.rect(0, 0, w, h, B); g.dots(0, h * .5, w, h * .5, (u, v) => .6 * v * v, R, 9, 15);
    C.stats.forEach((s, i) => { const x = (mob ? 18 + (i % 2) * w * .5 : 26 + (i % 2) * w * .48), y = mob ? 108 + (i >> 1) * 118 : 190 + (i >> 1) * 200; g.text(String(s.value), x, y, { font: `400 ${mob ? 84 : 140}px ${NUM}`, ink: B, ko: 1 }); g.text(s.label, x + 2, y + 30 * k, { font: `700 ${mob ? 16 : 20}px ${SANS}`, ink: B, ko: 1 }); });
    return g;
  }
  /* 封底：版权页 */
  function colophon(L, W, scale, mob) {
    const g = new Plate(mob ? W : L, mob ? L : W, scale), w = g.w, h = g.h, c = C.contact;
    if (mob) {
      g.text('找到我们', 18, 58, { font: `900 38px ${SERIF}`, ink: B });
      g.line(18, 80, w - 18, 80, K, 1.5);
      g.text(c.place, 18, 122, { font: `900 27px ${SERIF}` }); g.text(c.time, 18, 158, { font: `500 17px ${SANS}` });
      g.rect(18, 184, w - 36, 54, R); g.text(c.mail, w / 2, 218, { font: `700 20px ${MONO}`, ink: R, ko: 1, align: 'center' });
      g.dots(0, 256, w, h - 256, (u, v) => .15 + .7 * v, B, 8, 45); return g;
    }
    g.text('找到', 24, 128, { font: `900 104px ${SERIF}`, ink: B }); g.text('我们', 24, 240, { font: `900 104px ${SERIF}`, ink: B });
    g.dotText('找到', 34, 136, `900 104px ${SERIF}`, [0, 0, w, 280], () => .5, R, 6, 15); g.dotText('我们', 34, 248, `900 104px ${SERIF}`, [0, 0, w, 280], () => .5, R, 6, 15);
    g.line(26, 286, w - 26, 286, K, 2);
    g.text(c.place, 26, 340, { font: `900 36px ${SERIF}` }); g.text(c.time, 26, 382, { font: `500 20px ${SANS}` });
    g.rect(26, 416, w - 52, 66, R); g.text(c.mail, w / 2, 458, { font: `700 25px ${MONO}`, ink: R, ko: 1, align: 'center' });
    g.dots(0, 520, w, h - 520, (u, v) => .1 + .8 * v, B, 9, 45); g.bar(26, 34, 0); g.reg(w - 30, 34);
    return g;
  }

  /* ---------- 通知：四联回执 ---------- */
  const when = n => (n.text.match(/截止\s*(\d+ 月 \d+ 日)/) || n.text.match(/(\d+ 月 \d+ 日)(?=前)/) || n.text.match(/\d+ 月 \d+ 日 \d+:\d+/) || n.text.match(/\d+:\d+/) || [''])
  const stubInfo = n => { const m = when(n), s = m[1] || m[0]; const verb = /截止/.test(n.text) ? '截止' : /前提交/.test(n.text) ? '截止' : /停机/.test(n.text) ? '停机' : '开始'; const d = s.match(/(\d+) 月 (\d+) 日/); const t = s.match(/\d+:\d+/); return { big: d ? `${d[1]}.${d[2]}` : t[0], small: d && t ? `${t[0]} 起${verb}` : (d ? verb : `周三${verb}`) }; };
  function ticket(i, w, h, cut, scale, mob) {
    const n = C.notices[i], g = new Plate(w, h, scale), urgent = n.level === 'urgent', imp = n.level === 'important', ko = urgent ? 1 : 0, ink = urgent ? R : K, s = stubInfo(n), sw = w - cut;
    if (urgent) { g.rect(0, 0, w, h, R); if (!mob) g.dots(cut * .82, 0, cut * .18, h, (u, v) => .5 * u * v, B, 8, 45); }
    if (imp) { g.dots(cut, 0, sw, h, () => 1, B, 8, 45); g.rect(0, 0, mob ? 7 : 14, h, B); }
    const kb = imp ? 1 : ko, ib = imp ? B : ink;
    if (mob) {
      const lab = urgent ? '紧急' : imp ? '重要' : '通知';
      g.text(lab, 18, 32, { font: `900 16px ${SANS}`, ink, ko }); g.text(n.date, 58, 32, { font: `500 14px ${MONO}`, ink, ko });
      const y = g.para(n.title, 18, urgent ? 66 : 60, cut - 26, 30, { font: `900 ${urgent ? 23 : 21}px ${SERIF}`, ink, ko });
      g.para(n.text, 18, y - (urgent ? 0 : 3), cut - 30, urgent ? 26 : 22.5, { font: `${urgent ? 700 : 500} ${urgent ? 17 : 15.2}px ${SANS}`, ink, ko });
      const c = cut + sw / 2; g.text(s.big, c, h / 2 + 12, { font: `400 ${s.big.length > 4 ? 32 : 38}px ${NUM}`, align: 'center', ink: ib, ko: kb });
      g.text(s.small, c, h / 2 + 36, { font: `700 ${s.small.length > 4 ? 12.5 : 14}px ${SANS}`, align: 'center', ink: ib, ko: kb }); g.text('撕下回执', c, 26, { font: `700 13px ${SANS}`, align: 'center', ink: ib, ko: kb });
      return g;
    }
    const pad = 34;
    if (urgent) {
      g.text('紧急', pad, 92, { font: `900 74px ${SERIF}`, ink, ko }); g.text(n.date, w - sw - 28, 48, { font: `700 18px ${MONO}`, ink, ko, align: 'right' });
      g.text(n.title, pad, 172, { font: `900 56px ${SERIF}`, ink, ko }); g.para(n.text, pad, 220, cut - 60, 34, { font: `700 22px ${SANS}`, ink, ko });
    } else {
      g.text(n.date, pad, 40, { font: `500 17px ${MONO}` }); if (imp) g.text('重要', pad + 130, 41, { font: `900 19px ${SANS}`, ink: B });
      g.text(n.title, pad, 86, { font: `900 36px ${SERIF}`, ink: imp ? B : K }); g.para(n.text, pad, 122, cut - 60, 30, { font: `500 19px ${SANS}` });
    }
    const x = cut + sw / 2; g.text('撕下回执', x, 32, { font: `700 15px ${SANS}`, align: 'center', ink: ib, ko: kb, ls: 2 });
    g.text(s.big, x, h / 2 + (urgent ? 50 : 32), { font: `400 ${urgent ? 118 : 70}px ${NUM}`, align: 'center', ink: ib, ko: kb });
    g.text(s.small, x, h - (urgent ? 30 : 14), { font: `700 ${urgent ? 19 : 16}px ${SANS}`, align: 'center', ink: ib, ko: kb }); 
    return g;
  }

  /* ---------- 项目：书签带 ---------- */
  const RB = [[R, 1], [B, 1], [K, 0], [R, 0], [K, 1], [B, 0]]; // [油墨, 满版?]
  function ribbon(i, len, ext, h, scale, mob) {
    const p = C.projects[i], g = new Plate(len + ext, h, scale), [ink, solid] = RB[i], ko = solid;
    if (solid) g.rect(0, 0, len + ext, h, ink); else { g.rect(0, 0, len + ext, mob ? 5 : 7, ink); g.rect(0, h - (mob ? 5 : 7), len + ext, mob ? 5 : 7, ink); }
    // 藏在书里的一截：对应哪一折
    g.text(String(p.year), mob ? 14 : 20, h / 2 + (mob ? 2 : 6), { font: `400 ${mob ? 30 : 42}px ${NUM}`, ink, ko }); if (mob) g.text('翻到这折', 14, h / 2 + 25, { font: `700 14px ${SANS}`, ink, ko });
    if (!mob) g.text('翻到这折 →', 20, h / 2 + 32, { font: `900 17px ${SANS}`, ink, ko });
    if (!solid) g.dots(ext * .92, 0, ext * .13, h, (u) => .4 * (1 - Math.abs(u * 2 - 1)), ink, 6, 45);
    const X = ext;
    if (mob) {
      const nw = g.text(p.name, X + 20, 48, { font: `900 ${p.name.length > 3 ? 33 : 36}px ${SERIF}`, ink, ko });
      g.text(p.type, X + 32 + nw, 46, { font: `700 15px ${SANS}`, ink, ko }); 
      g.text(p.desc, X + 20, h - 16, { font: `${ko ? 700 : 500} 15px ${SANS}`, ink: ko ? ink : K, ko }); return g;
    }
    const nw = g.text(p.name, X + 22, h / 2 + 24, { font: `900 66px ${SERIF}`, ink, ko }), x2 = X + Math.max(nw + 50, 256);
    g.text(p.type, x2, h / 2 - 11, { font: `900 20px ${SANS}`, ink, ko }); g.text(p.en, x2 + p.type.length * 20 + 14, h / 2 - 11, { font: `700 16px ${MONO}`, ink, ko, ls: 2 });
    g.text(p.desc, x2, h / 2 + 24, { font: `${ko ? 700 : 500} 20px ${SANS}`, ink: ko ? ink : K, ko });
    return g;
  }

  /* ---------- 新闻：增刊 ---------- */
  const glass = (w, scale, mob, cam) => cam.make(ART.glass, Math.round((mob ? w : Math.round(w * .56) - 28) * scale), Math.round((mob ? 190 : 292) * scale), (mob ? 3.9 : 4.5) * scale);
  function newsSheet(w, h, scale, mob, pic) {
    const g = new Plate(w, h, scale), N = C.news;
    const art = () => pic;
    if (mob) {
      g.rect(0, 0, w, 52, R); g.text('增刊', 14, 41, { font: `900 38px ${SERIF}`, ink: R, ko: 1 }); g.text('2026 年末号', w - 14, 34, { font: `700 16px ${SANS}`, align: 'right', ink: R, ko: 1 });
      const ah = 190; g.art(art(w, ah), 0, 52, w, ah);
      let y = 52 + ah + 26; const boxes = [];
      N.forEach((n, i) => { const y0 = i ? y - 22 : 52; g.text(n.tag, 14, y, { font: `900 15px ${SANS}`, ink: i % 2 ? B : R }); g.text(n.date, 24 + n.tag.length * 15, y, { font: `500 14px ${MONO}` }); y = g.para(n.title, 14, y + 27, w - 28, 27, { font: `900 ${i ? 19 : 22}px ${SERIF}` }); y = g.para(n.text, 14, y - 1, w - 28, 23, { font: `500 15px ${SANS}` }); boxes.push([0, y0, w, y - 8 - y0]); y += 15; if (i < 3) g.line(14, y - 27, w - 14, y - 27, K, 1); });
      return { g, boxes };
    }
    const M = 28, cw = (w - M * 2);
    g.text('增刊', M - 4, 104, { font: `900 100px ${SERIF}`, ink: R }); g.dotText('增刊', M + 5, 111, `900 100px ${SERIF}`, [0, 0, 260, 130], () => .5, B, 6, 45);
    g.text(`${C.name}新闻`, M + 226, 62, { font: `900 30px ${SERIF}` }); g.text('2026 年末号', M + 226, 100, { font: `500 18px ${SANS}` }); 
    g.text(`${C.contact.place}印发`, w - M, 100, { font: `500 18px ${SANS}`, align: 'right' }); g.bar(w - M - 72, 44, 12);
    g.line(M, 126, w - M, 126, K, 4); g.line(M, 132, w - M, 132, K, 1);
    // 头条：通栏图 + 大标题
    const lw = Math.round(w * .56), ah = 292; g.art(art(lw - M, ah), M, 146, lw - M, ah);
    const a = N[0]; g.text(a.tag, M, 474, { font: `900 19px ${SANS}`, ink: R }); g.text(a.date, M + 52, 474, { font: `500 17px ${MONO}` });
    let y = g.para(a.title, M, 526, lw - M, 52, { font: `900 41px ${SERIF}` }); g.para(a.text, M, y - 6, lw - M, 30, { font: `500 20px ${SANS}` });
    // 右栏上：群青实地，数字开篇
    const rx = lw + 24, rw = w - M - rx, b = N[1]; g.rect(rx, 146, rw, 214, B);
    const big = b.title.match(/\d+/)[0]; g.text(big, rx + 16, 322, { font: `400 172px ${NUM}`, ink: B, ko: 1 }); const bx = rx + 186;
    g.text(b.tag, bx, 182, { font: `900 18px ${SANS}`, ink: B, ko: 1 }); g.text(b.date, bx + 48, 182, { font: `500 16px ${MONO}`, ink: B, ko: 1 });
    y = g.para(b.title, bx, 220, rw - 200, 35, { font: `900 26px ${SERIF}`, ink: B, ko: 1 }); g.para(b.text, bx, y - 2, rw - 204, 26, { font: `700 16px ${SANS}`, ink: B, ko: 1 });
    // 右栏下：两条窄栏，大字开篇
    const cw2 = (rw - 24) / 2; const boxes = [[M, 146, lw - M, h - 160], [rx, 146, rw, 214]];
    [N[2], N[3]].forEach((n, i) => {
      const x = rx + i * (cw2 + 24), num = n.title.match(/SRC-1B|\d+/)[0], c = i ? R : B; g.text(n.tag, x, 396, { font: `900 18px ${SANS}`, ink: c }); g.text(n.date, x + n.tag.length * 18 + 10, 396, { font: `500 16px ${MONO}` });
      g.text(num, x, 474, { font: `400 ${num.length > 3 ? 62 : 74}px ${NUM}`, ink: c }); g.dotText(num, x + 5, 478, `400 ${num.length > 3 ? 62 : 74}px ${NUM}`, [x, 400, cw2, 90], () => .4, i ? B : R, 5, 30);
      y = g.para(n.title, x, 516, cw2, 34, { font: `900 24px ${SERIF}` }); g.para(n.text, x, y - 2, cw2, 28, { font: `500 18px ${SANS}` }); boxes.push([x, 372, cw2, h - 386]);
    });
    g.line(rx + cw2 + 12, 378, rx + cw2 + 12, h - 26, K, 1);
    return { g, boxes };
  }
  function newsBack(w, h, scale) { // 折起来时露在外面的一面
    const g = new Plate(w, h, scale); g.rect(0, 0, w, h, B); g.dots(0, 0, w, h, (u, v) => .15 + .5 * Math.abs(Math.sin(u * 6.28)) * v, R, 9, 15);
    for (const [cx, cy, mx, my] of [[.25, .25, -1, 1], [.25, .75, 1, -1], [.75, .75, 1, -1]]) { const x = g.x, f = Math.min(w * .2, h * .32); x.save(); x.translate(cx * w, cy * h); x.scale(mx, my); g.text('增刊', 0, f * .36, { font: `900 ${f}px ${SERIF}`, align: 'center', ink: B, ko: 1 }); g.text('增刊', 0, f * .36, { font: `900 ${f}px ${SERIF}`, align: 'center', ink: R, ko: 1 }); x.restore(); }
    return g;
  }

  async function fonts(phase) {
    const all = JSON.stringify(C) + '折页计划社刊第夹着书签找到我们紧急重要通知撕下回执起停机截止开始周三翻到这折增刊新闻年末号印发《》—/0123456789.: ';
    const D = document.fonts, L = (f, t) => D.load(f, t);
    if (phase === 0) return Promise.all([L(`900 40px ${SERIF}`, C.name + C.slogan + '折页计划社刊'), L(`400 40px ${NUM}`, '0123456789—'), L(`700 14px ${MONO}`, 'OPEN SOURCE/0123456789'), L(`700 14px ${SANS}`, C.kind + '折页计划社刊'), L(`400 20px "Archivo Black"`, '100')]);
    return Promise.all([L(`900 40px ${SERIF}`, all), L(`500 20px ${SANS}`, all), L(`700 20px ${SANS}`, all), L(`900 20px ${SANS}`, all), L(`500 14px ${MONO}`, all), L(`700 14px ${MONO}`, all), L(`400 14px ${NUM}`, all)]);
  }
  window.PRINT = { Plate, Camera3D, poster, photo, spread, intro, colophon, ticket, ribbon, glass, newsSheet, newsBack, cover, fonts, stubInfo };
})();
