(function () {
  const C = window.CLUB, T = window.THREE, P = window.PRINT, doc = document.documentElement;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lin = (a, b, v) => clamp((v - a) / (b - a));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { }
  if (!renderer || !renderer.getContext()) { doc.classList.add('nogl'); return; }
  doc.classList.add('gl');

  /* ================= 尺寸与版面 ================= */
  const mob = innerWidth < 760, L = mob ? 320 : 460, W = mob ? 350 : 660, N = 18;
  let vw, vh, k, D, pr = 0, prT = 0, slow = 16; const FOV = 26;
  const secs = {}; const ANCH = {};
  const SH = { time: 1.25 + 8 * .8 + 1, note: 2.1, proj: 2.2, news: 2.2, foot: 1.5 }; // 以屏高计
  function layout(first) {
    vw = doc.clientWidth; const nh = innerHeight; if (first || !mob || Math.abs(nh - vh) > 160) vh = nh;
    doc.style.setProperty('--vh', vh + 'px');
    k = mob ? Math.min((vw - 16) / W, (vh - 128) / (L * 2)) : clamp(Math.min((vh - 196) / W, vw * .68 / (L * 2)), .6, 1.5);
    D = vh / 2 / Math.tan(FOV * RAD / 2);
    let y = 0; for (const key in SH) { const el = $(`#s-${key}`); el.style.height = SH[key] * vh + 'px'; secs[key] = { y, h: SH[key] * vh }; y += SH[key] * vh; }
    const A = (id, sec, v) => { const e = document.getElementById(id); e.style.top = v * vh + 'px'; ANCH[id] = secs[sec].y + v * vh; };
    A('top', 'time', 0); A('timeline', 'time', 1.25 + .2); C.timeline.forEach((e, i) => A('y' + e.year, 'time', 1.25 + (i + .22) * .8));
    A('notices', 'note', .45); A('projects', 'proj', .6); A('news', 'news', .65); A('contact', 'foot', .5);
    pr = pr || Math.min(devicePixelRatio || 1, 1.75); renderer.setPixelRatio(pr); renderer.setSize(vw, vh, false);
    cam.aspect = vw / vh; cam.updateProjectionMatrix();
  }

  /* ================= 场景、光、噪声 ================= */
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 120, 16000);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping;
  const sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true; const SM = mob ? 1536 : 2048; sun.shadow.mapSize.set(SM, SM); sun.shadow.radius = 2.2; sun.shadow.normalBias = 2.5; sun.shadow.bias = -.0004; scene.add(sun, sun.target);
  const noise = (() => { // r 细颗粒 g 漏墨针眼 b 滚筒大斑
    const n = 256, d = new Uint8Array(n * n * 4), rnd = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
    const f = (m) => { const g = Array.from({ length: m * m }, rnd); return (x, y) => { x = x / n * m; y = y / n * m; const i = x | 0, j = y | 0, u = x - i, v = y - j, s = t => t * t * (3 - 2 * t), a = (p, q) => g[(q % m) * m + p % m]; return mix(mix(a(i, j), a(i + 1, j), s(u)), mix(a(i, j + 1), a(i + 1, j + 1), s(u)), s(v)); }; };
    const f1 = f(4), f2 = f(9), f3 = f(23), f4 = f(110), f5 = f(60);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d[i] = rnd() * 255; d[i + 1] = clamp((f4(x, y) * .7 + f5(x, y) * .45 - .86) * 7) * 255; d[i + 2] = (f1(x, y) * .5 + f2(x, y) * .3 + f3(x, y) * .2) * 255; d[i + 3] = 255; }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();
  const G = { uNoise: { value: noise }, uL: { value: new T.Vector3(0, 0, 1) }, uBounce: { value: new T.Color(0, 0, 0) }, uTime: { value: 0 } };
  const INK = `const vec3 RED=vec3(.863,.224,.133), BLU=vec3(.125,.247,.639), BLK=vec3(.086,.09,.078);
vec3 toLin(vec3 c){return pow(max(c,0.),vec3(2.2));}`;
  const VS = `#include <common>
#include <shadowmap_pars_vertex>
attribute float ao; attribute float crease; varying vec2 vUv; varying vec3 vWN,vWP; varying float vAo,vC;
void main(){
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vUv=uv; vAo=ao; vC=crease; vWN=mat3(modelMatrix)*normal; vWP=(modelMatrix*vec4(transformed,1.)).xyz; }`;
  const FS = `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform sampler2D map,mapB,uNoise; uniform vec2 uSize,uMR,uMB,uFlip,uCrop; uniform vec3 uPaper,uL,uBounce; uniform float uInk,uHasB,uPerf,uTorn,uTwo,uHi;
varying vec2 vUv; varying vec3 vWN,vWP; varying float vAo,vC;
${INK}
void main(){
  vec2 p=vUv*uSize; vec3 N=normalize(vWN); if(uTwo>.5&&!gl_FrontFacing) N=-N;
  vec4 n1=texture2D(uNoise,p/170.), n2=texture2D(uNoise,p/760.+.37), n3=texture2D(uNoise,p/46.);
  if(uPerf>.5){ float dx=uPerf<1.5?uSize.x-p.x:p.x; float q=mod(p.y,12.)-6.; dx-=uTorn*n1.b*4.*step(3.,abs(q)); if(dx<0.||length(vec2(dx,q))<3.3) discard; }
  vec2 cs=vec2(uCrop.y,1.), co=vec2(uCrop.x,0.); vec3 d; d.r=texture2D(map,(vUv+uMR/uSize)*cs+co,-.6).r; d.g=texture2D(map,(vUv+uMB/uSize)*cs+co,-.6).g; d.b=texture2D(map,vUv*cs+co,-.6).b;
  d*=smoothstep(0.,1.,uInk*2.2-1.2*vUv.x-.0001+(uInk>=1.?1.:0.)); float crack=smoothstep(3.,.4,vC)*(.25+.75*n3.r);
  d.r*=(1.-.55*n1.g)*(1.-.10*smoothstep(.35,.75,n2.b))*(.95+.05*n3.r); d.g*=(1.-.5*n3.g*n1.r)*(1.-.09*smoothstep(.4,.8,n2.b))*(.95+.05*n3.r); d.b*=1.-.10*n3.r;
  d*=1.-.66*crack;
  vec3 c=uPaper*(1.+(n3.r-.5)*.035+(n2.b-.5)*.03);
  if(uHasB>.01){ vec2 bu=mix(vUv,1.-vUv,uFlip); vec3 s=textureLod(mapB,bu,3.5).rgb; c*=1.-uHasB*(vec3(.02,.05,.06)*s.r+vec3(.07,.05,.02)*s.g+.05*s.b); }
  c*=mix(vec3(1.),RED,d.r); c*=mix(vec3(1.),BLU,d.g); c*=mix(vec3(1.),BLK,d.b);
  c=toLin(c);
  float nl=dot(N,uL), sh=getShadowMask();
  float ao=vAo; vec3 li=vec3(.44,.455,.49)*(.82+.18*N.z)*ao + vec3(.79,.765,.71)*max(nl,0.)*sh;
  li+=vec3(.30,.235,.16)*max(-nl,0.)*(1.-.5*max(d.r,d.g))*(.4+.6*ao);
  li+=uBounce*.42*(.5-.5*N.z)*exp(-max(vWP.z,0.)/420.)*(.3+.7*ao);
  li+=(1.-ao)*vec3(.12,.10,.075);
  li=mix(li,1.+(li-1.)*.45,step(1.,li)); li+=uHi*.06;
  gl_FragColor=vec4(c*li,1.);
  #include <colorspace_fragment>
}`;
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  let mc = 0;
  function paperMat(size, o = {}) {
    const a = mc++ * 2.4; const j = o.reg || 1;
    const m = new T.ShaderMaterial({
      lights: true, side: o.side === undefined ? T.DoubleSide : o.side,
      uniforms: Object.assign(T.UniformsUtils.merge([T.UniformsLib.lights, {
        uSize: { value: new T.Vector2(...size) }, uMR: { value: new T.Vector2((1.7 + .5 * Math.sin(a)) * j, (1.2 + .6 * Math.cos(a)) * j) }, uMB: { value: new T.Vector2(-.6 * j, .3 * j) },
        uFlip: { value: new T.Vector2(...(o.flip || [0, 0])) }, uPaper: { value: new T.Color().setRGB(...(o.paper || [.99, .972, .925])) }, uCrop: { value: new T.Vector2(...(o.crop || [0, 1])) }, uHasB: { value: 0 }, uInk: { value: 1 }, uPerf: { value: o.perf || 0 }, uTorn: { value: 0 }, uTwo: { value: o.two ? 1 : 0 }, uHi: { value: 0 }
      }]), { map: { value: blank }, mapB: { value: blank }, uNoise: G.uNoise, uL: G.uL, uBounce: G.uBounce }), vertexShader: VS, fragmentShader: FS
    });
    return m;
  }
  function tex(plate) { const t = new T.CanvasTexture(plate.c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; renderer.initTexture(t); return t; }

  /* 桌面：一张印着色块的大版纸，投影本身就是网点 */
  const BANDS = 5, floorU = { uNoise: G.uNoise, uScroll: { value: 0 }, uVh: { value: 1 }, uB: { value: new Float32Array(BANDS) }, uC: { value: [[1, 0], [0, 1], [0, 0], [1, 0], [0, 0]].map(a => new T.Vector2(...a)) }, uWipe: { value: 0 }, uImp: { value: new T.Vector2() }, uP: { value: 9 }, uRad: { value: .01 }, uGr: { value: 200 } };
  const floor = new T.Mesh(new T.PlaneGeometry(26000, 26000), new T.ShaderMaterial({
    lights: true, uniforms: Object.assign(T.UniformsUtils.merge([T.UniformsLib.lights]), floorU),
    vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vWP; void main(){
#include <beginnormal_vertex>
#include <defaultnormal_vertex>
#include <begin_vertex>
#include <project_vertex>
#include <worldpos_vertex>
#include <shadowmap_vertex>
vWP=(modelMatrix*vec4(transformed,1.)).xyz; }`,
    fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform sampler2D uNoise; uniform float uScroll,uVh,uB[${BANDS}],uWipe,uP,uRad,uGr; uniform vec2 uC[${BANDS}],uImp; varying vec3 vWP;
${INK}
float scr(float t,vec2 q,float a){ float c=cos(a),s=sin(a); q=mat2(c,s,-s,c)*q/uP; vec2 f=fwidth(q); float w=max(f.x,f.y); q*=6.28318; float sp=(cos(q.x)+cos(q.y))*.25+.5;
  float v=t<.012?0.:t>.985?1.:smoothstep(-1.9*w-.02,1.9*w+.02,t*1.03-.015-(1.-sp)); return mix(v,t,smoothstep(.28,.5,w)); }
float tap(vec3 sc,float r,int n){ float s=0.; for(int i=0;i<n;i++){ float fi=float(i); float rr=sqrt((fi+.5)/float(n))*r, th=fi*2.39996; s+=texture(directionalShadowMap[0],vec3(sc.xy+vec2(cos(th),sin(th))*rr,sc.z)); } return s/float(n); }
void main(){
  vec2 q=vec2(vWP.x,uScroll+uVh*.5-vWP.y); 
  vec2 ink=uC[0]; ink.r*=smoothstep(uWipe*1.5-.34,uWipe*1.5,length((vWP.xy-uImp)*vec2(1.,1.15))/3000.+.0001);
  for(int i=1;i<${BANDS};i++) ink=mix(ink,uC[i],smoothstep(uB[i]-uGr,uB[i]+uGr,q.y));
  vec3 sc=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w; sc.z-=.0006; float s=1.;
  if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.&&sc.z<1.) s=tap(sc,uRad,${mob ? 9 : 13})*.72+tap(sc,uRad*.22,3)*.28;
  float sh=1.-s;
  vec4 n1=texture2D(uNoise,q/210.),n2=texture2D(uNoise,q/1100.),n3=texture2D(uNoise,q/52.);
  float r=max(scr(ink.r*.999,q+vec2(1.5,1.),.262),scr(sh*.72*ink.g,q,.262));
  float b=max(scr(ink.g,q,.785),scr(sh*.74*(1.-ink.g),q,.785));
  r*=(1.-.45*n1.g)*(1.-.07*smoothstep(.4,.75,n2.b))*(.95+.05*n3.r); b*=(1.-.45*n3.g*n1.r)*(1.-.07*smoothstep(.4,.8,n2.b));
  vec3 c=vec3(.930,.888,.800)*(1.+(n3.r-.5)*.04+(n2.b-.5)*.03);
  c*=mix(vec3(1.),RED,r); c*=mix(vec3(1.),BLU,b); c=toLin(c); c*=1.-.24*sh;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`
  })); floor.receiveShadow = true; floor.frustumCulled = false; floor.renderOrder = 5; scene.add(floor); // 最后画，被纸遮住的像素不必再算阴影

  /* ================= 折纸：弧长参数化的可展曲面 =================
     每一折是一段近似直线，折痕是半径有限的圆弧；沿弧长积分切角得到截面，
     再沿宽度方向拉伸成有厚度的纸。相邻两面的夹角直接算出谷底的遮蔽。 */
  class Strip {
    constructor({ lens, c0, c1, vert, front, back, edge, th = 2.2, cr = 5 }) {
      Object.assign(this, { lens, c0, c1, vert, th, cr }); const n = lens.length; this.n = n;
      this.phi = new Float32Array(n); this.bow = new Float32Array(n);
      const T0 = [0, .2, .45, .72, 1]; this.sm = [];
      lens.forEach((l, i) => { const loc = [...T0.map(t => t * cr), l * .12, l * .3, l * .5, l * .7, l * .88, ...T0.map(t => l - (1 - t) * cr)]; loc.forEach(s => this.sm.push([i, s])); });
      this.per = 15; const m = this.sm.length; this.m = m;
      this.a = new Float32Array(m); this.z = new Float32Array(m); this.f = new Float32Array(m);
      const V = m * 8 + 8; this.pos = new Float32Array(V * 3); this.nor = new Float32Array(V * 3); this.ao = new Float32Array(V).fill(1); const uv = new Float32Array(V * 2), cz = new Float32Array(V).fill(50), idx = [];
      const g = this.geo = new T.BufferGeometry(), F = 0, B = m * 2, E0 = m * 4, E1 = m * 6, CAP = m * 8;
      this.sm.forEach(([i, s], j) => {
        const u = s / lens[i], cd = Math.min(i ? s : 99, i < n - 1 ? lens[i] - s : 99);
        for (let c = 0; c < 2; c++) {
          uv.set(vert ? [c, 1 - u] : [u, c], (F + j * 2 + c) * 2); uv.set(vert ? [1 - c, 1 - u] : [1 - u, c], (B + j * 2 + c) * 2);
          cz[F + j * 2 + c] = cz[B + j * 2 + c] = cd;
        }
      });
      const quad = (a, b, c, d) => idx.push(a, b, c, b, d, c); g.clearGroups(); const mats = [];
      const side = (base, set) => { for (let i = 0; i < n; i++) { const st = idx.length; for (let q = 0; q < this.per - 1; q++) { const j = (i * this.per + q) * 2 + base; quad(j, j + 1, j + 2, j + 3); } g.addGroup(st, idx.length - st, mats.length); mats.push(set[i]); } };
      side(F, front); side(B, back); let st = idx.length;
      for (let j = 0; j < m - 1; j++) { quad(E0 + j * 2, E0 + j * 2 + 1, E0 + j * 2 + 2, E0 + j * 2 + 3); quad(E1 + j * 2, E1 + j * 2 + 1, E1 + j * 2 + 2, E1 + j * 2 + 3); }
      quad(CAP, CAP + 1, CAP + 2, CAP + 3); quad(CAP + 4, CAP + 5, CAP + 6, CAP + 7); g.addGroup(st, idx.length - st, mats.length); mats.push(edge);
      g.setIndex(idx); g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('ao', new T.BufferAttribute(this.ao, 1).setUsage(T.DynamicDrawUsage));
      g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('crease', new T.BufferAttribute(cz, 1));
      this.mesh = new T.Mesh(g, mats); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.F = F; this.B = B; this.E0 = E0; this.E1 = E1; this.CAP = CAP;
    }
    solve() {
      const { sm, phi, bow, lens, cr, n, a, z, f, m, per } = this; let x = 0, y = 0, pf = 0;
      for (let j = 0; j < m; j++) {
        const [i, s] = sm[j], l = lens[i], at = q => phi[i] + bow[i] * (q - .5); let v = at(s / l);
        if (s < cr && i) { const pe = phi[i - 1] + bow[i - 1] * .5, u = (s + cr) / (2 * cr), w = u * u * (3 - 2 * u); v = pe + (at(0) - pe) * w; }
        else if (s > l - cr && i < n - 1) { const ns = phi[i + 1] - bow[i + 1] * .5, u = (s - l + cr) / (2 * cr), w = u * u * (3 - 2 * u); v = at(1) + (ns - at(1)) * w; }
        if (j) { const [pi, ps] = sm[j - 1], ds = pi === i ? s - ps : 0, md = (v + pf) / 2; x += Math.cos(md) * ds; y += Math.sin(md) * ds; }
        a[j] = x; z[j] = y; f[j] = v; pf = v;
      }
      return this;
    }
    occl(i, d, side, dir) { // 与相邻面形成的二维谷，对环境光的精确遮蔽
      const j = i + dir; if (j < 0 || j >= this.n) return 0; const dl = dir > 0 ? this.phi[j] - this.phi[i] : this.phi[i] - this.phi[j], o = dl * side; if (o <= .02) return 0;
      const b = Math.PI - Math.min(o, Math.PI - .01), l2 = this.lens[j], tx = l2 * Math.cos(b) - d, ty = l2 * Math.sin(b); return (1 + tx / Math.hypot(tx, ty)) / 2;
    }
    write() {
      const { sm, a, z, f, m, th, c0, c1, vert, pos, nor, ao, lens } = this, h = th / 2;
      const put = (v, al, cr, li, na, nc, nl) => { v *= 3; if (vert) { pos[v] = cr; pos[v + 1] = -al; pos[v + 2] = li; nor[v] = nc; nor[v + 1] = -na; nor[v + 2] = nl; } else { pos[v] = al; pos[v + 1] = cr; pos[v + 2] = li; nor[v] = na; nor[v + 1] = nc; nor[v + 2] = nl; } };
      for (let j = 0; j < m; j++) {
        const s = Math.sin(f[j]), c = Math.cos(f[j]), [i, q] = sm[j], fx = a[j] - s * h, fz = z[j] + c * h, bx = a[j] + s * h, bz = z[j] - c * h;
        const of = 1 - .9 * Math.min(1, this.occl(i, Math.max(3, q), 1, -1) + this.occl(i, Math.max(3, lens[i] - q), 1, 1)), ob = 1 - .9 * Math.min(1, this.occl(i, Math.max(3, q), -1, -1) + this.occl(i, Math.max(3, lens[i] - q), -1, 1));
        for (let e = 0; e < 2; e++) { const cr = e ? c1 : c0, F = this.F + j * 2 + e, B = this.B + j * 2 + e; put(F, fx, cr, fz, -s, 0, c); put(B, bx, cr, bz, s, 0, -c); ao[F] = of; ao[B] = ob; const E = (e ? this.E1 : this.E0) + j * 2, nc = e ? 1 : -1; put(E, fx, cr, fz, 0, nc, 0); put(E + 1, bx, cr, bz, 0, nc, 0); }
      }
      for (let e = 0; e < 2; e++) { const j = e ? m - 1 : 0, s = Math.sin(f[j]), c = Math.cos(f[j]), sg = e ? 1 : -1; for (let q = 0; q < 4; q++) { const t = q & 1 ? -h : h; put(this.CAP + e * 4 + q, a[j] - s * t, q & 2 ? c1 : c0, z[j] + c * t, c * sg, 0, s * sg); } }
      const A = this.geo.attributes; A.position.needsUpdate = A.normal.needsUpdate = A.ao.needsUpdate = true;
    }
    at(i, s) { // 面 i 上弧长 s 处
      const b = i * this.per; for (let q = 0; q < this.per - 1; q++) { const s0 = this.sm[b + q][1], s1 = this.sm[b + q + 1][1]; if (s <= s1 + 1e-3) { const t = s1 > s0 ? (s - s0) / (s1 - s0) : 0; return [mix(this.a[b + q], this.a[b + q + 1], t), mix(this.z[b + q], this.z[b + q + 1], t), this.f[b + q]]; } }
      const e = b + this.per - 1; return [this.a[e], this.z[e], this.f[e]];
    }
    local(i, s, cr, out) { const [a, z] = this.at(i, s); return this.vert ? out.set(cr, -a, z) : out.set(a, cr, z); }
  }

  /* ================= 主角：十八折的长纸 ================= */
  const psz = mob ? [W, L] : [L, W];
  const mFront = Array.from({ length: N }, () => paperMat(psz, { flip: [1, 0] })), mBack = Array.from({ length: N }, () => paperMat(psz, { flip: [1, 0], reg: 1.5 }));
  const edge = paperMat([800, 800], { paper: [.93, .90, .83] });
  const book = new Strip({ lens: Array(N).fill(L), c0: -W / 2, c1: W / 2, vert: mob, front: mFront, back: mBack, edge });
  const bookG = new T.Group(); bookG.add(book.mesh); scene.add(bookG);
  const al = Array.from({ length: N }, () => ({ v: 89.3, d: 0 })), hd = Array.from({ length: N }, () => ({ v: 0, d: 0 }));
  const HEAD = mob ? Array(N).fill(0) : [0, -2, -4, 0, 14, 40, 70, 100, 130, 152, 164, 168, 166, 164, 168, 172, 172, 172].map((v, i, a) => -a[17 - i]);
  const HALF = mob ? 27 : 31;
  const DEG = [1.2, 61, 80, 86, 87.6, 88.3, 88.6, 88.8, 88.9, 89]; const degAt = d => { const i = Math.min(8, Math.floor(d)), t = clamp(d - i); return mix(DEG[i], DEG[i + 1], i === 0 ? t * (2 - t) : t); };

  /* ================= 通知：一条四联回执 ================= */
  const TW = mob ? 352 : 1050, CUT = mob ? 264 : 806, TH = mob ? [188, 160, 160, 160] : [262, 144, 144, 144];
  const noteMat = TH.map(h => paperMat([CUT, h], { perf: 1, crop: [0, CUT / TW] })), stubMat = TH.map(h => paperMat([TW - CUT, h], { perf: 2, crop: [CUT / TW, 1 - CUT / TW] }));
  const tBack = TH.map(h => paperMat([CUT, h], { perf: 0 }));
  const slip = new Strip({ lens: TH, c0: -TW / 2, c1: -TW / 2 + CUT, vert: true, front: noteMat, back: tBack, edge, th: 1.6, cr: 4 });
  const slipG = new T.Group(); slipG.add(slip.mesh); scene.add(slipG);
  class Patch { // 可任意弯曲的小纸片
    constructor(nx, ny, mat) {
      this.nx = nx; this.ny = ny; const g = this.geo = new T.PlaneGeometry(1, 1, nx, ny); const n = (nx + 1) * (ny + 1); g.setAttribute('ao', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('crease', new T.BufferAttribute(new Float32Array(n).fill(50), 1));
      this.mesh = new T.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.p = g.attributes.position; this.v = new T.Vector3();
    }
    set(fn) { const { nx, ny, p, v } = this; for (let j = 0, i = 0; j <= ny; j++) for (let q = 0; q <= nx; q++, i++) { fn(q / nx, j / ny, v); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; this.geo.computeVertexNormals(); }
  }
  const stubs = TH.map((h, i) => { const s = new Patch(8, 10, stubMat[i]); stubMat[i].uniforms.uTwo.value = 1; slipG.add(s.mesh); return Object.assign(s, { rip: 0, fly: 0, tRip: 0, on: false, hov: 0, th: 0 }); });
  const REST = mob ? [[14, -10, -7], [8, -6, 9], [16, -4, -12], [4, 4, 8]] : [[78, -4, -8], [104, 10, 13], [60, -6, -17], [112, 6, 8]];

  /* ================= 项目：合上的社刊 + 六条书签带 ================= */
  const BW = mob ? 330 : 450, BH = mob ? 600 : 650, LEAF = 9.5, RL = mob ? 322 : 866, RE = mob ? 92 : 214, RH = mob ? 92 : 92, RG = mob ? 8 : 17;
  const projG = new T.Group(); scene.add(projG); const leaves = [];
  const coverMat = paperMat([BW, BH], { reg: 1.6 }), leafMat = [paperMat([400, 400], { paper: [.95, .925, .865] }), paperMat([400, 400], { paper: [.86, .83, .765] })];
  for (let i = 0; i < 9; i++) {
    const g = new T.BoxGeometry(BW, BH, LEAF - 1.4), n = g.attributes.position.count; g.setAttribute('ao', new T.BufferAttribute(new Float32Array(n).fill(1), 1)); g.setAttribute('crease', new T.BufferAttribute(new Float32Array(n).fill(50), 1)); g.translate(BW / 2, 0, 0);
    const e = leafMat[i % 2], ms = new T.Mesh(g, [e, e, e, e, i === 8 ? coverMat : leafMat[0], leafMat[0]]); ms.castShadow = ms.receiveShadow = true; ms.position.z = LEAF * (i + .5); projG.add(ms); leaves.push(ms);
  }
  const ribs = C.projects.map((p, i) => {
    const nx = 90, m = paperMat([RL + RE, RH], { two: true, reg: 1.3 }), r = new Patch(nx, 2, m); m.uniforms.uTwo.value = 1; projG.add(r.mesh); const uv = r.geo.attributes.uv, tot = RL + RE, notch = mob ? 16 : 30;
    r.a = []; for (let j = 0, q = 0; j <= 2; j++) for (let x = 0; x <= nx; x++, q++) { const end = tot - (j === 1 ? notch : 0), a = x / nx * end; r.a.push(a); uv.setXY(q, a / tot, 1 - j / 2); }
    return Object.assign(r, { i, pull: { v: 0, d: 0 }, hov: { v: 0, d: 0 }, open: false, h: 0, yr: p.year, tilt: (mob ? [.5, -.6, .3, -.4, .6, -.3] : [.8, -.5, .4, -.7, .3, -.5])[i] * RAD, len: (mob ? [4, 0, 8, 2, 6, 0] : [14, 0, 46, 22, 36, 8])[i] });
  });

  /* ================= 新闻：十字折增刊 ================= */
  const NW = mob ? 352 : 1190, NH = mob ? 700 : 690;
  const newsF = paperMat([NW, NH], { side: T.FrontSide }), newsB = paperMat([NW, NH], { side: T.BackSide, two: true });
  const newsP = new Patch(40, 40, newsF), newsBack = new T.Mesh(newsP.geo, newsB); newsBack.frustumCulled = false; newsBack.receiveShadow = true; newsBack.castShadow = true;
  { // 折线附近加密
    const w = t => { t = t * 2 - 1; const s = Math.sign(t), a = Math.abs(t); return (s * (a < .35 ? a / .35 * .05 : .05 + (a - .35) / .65 * .95) + 1) / 2; }; newsP.w = w; const uv = newsP.geo.attributes.uv, cz = newsP.geo.attributes.crease; for (let j = 0, i = 0; j <= 40; j++) for (let q = 0; q <= 40; q++, i++) { const u = w(q / 40), v = w(j / 40); uv.setXY(i, u, 1 - v); cz.setX(i, Math.min(Math.abs(u - .5) * NW, Math.abs(v - .5) * NH)); }
  }
  const newsG = new T.Group(); newsG.add(newsP.mesh, newsBack); scene.add(newsG); let newsBoxes = []; const nf = { a: { v: 1, d: 0 }, b: { v: 1, d: 0 } };
  function bend(x, A, c) { // x<0 的一侧绕折线翻起
    if (x >= 0 || A < .002) return [x, 0, 0]; const s = -x, R = c / A; if (s < c) { const th = A * s / c; return [-R * Math.sin(th), R * (1 - Math.cos(th)), th]; }
    const e = s - c; return [-R * Math.sin(A) - Math.cos(A) * e, R * (1 - Math.cos(A)) + Math.sin(A) * e, A];
  }
  function newsShape(A, B) {
    const w = newsP.w, ha = A * Math.PI * .985, hb = B * Math.PI * .985; newsP.set((uu, vv, o) => {
      const x = (w(uu) - .5) * NW, y = (.5 - w(vv)) * NH; const [y1, z1, t1] = bend(y, hb, 20); const wave = (Math.sin(uu * 9 + vv * 4) * 1.6 + 2.2) * (1 - B), z = z1 + wave * Math.cos(t1);
      const [x2, z2, t2] = bend(x, ha, 52); o.set(x2 + Math.sin(t2) * z, y1, z2 + Math.cos(t2) * z);
    });
    const ao = newsP.geo.attributes.ao, cz = newsP.geo.attributes.crease; for (let i = 0; i < ao.count; i++) ao.setX(i, 1 - .1 * Math.exp(-cz.getX(i) / 16)); ao.needsUpdate = true;
  }

  /* ================= 印刷排程 ================= */
  const PS = mob ? 1.7 : 1.35, TS = 2; let shots = null; const jobs = [];
  const inking = []; // 刚印好的面：油墨扫过纸面
  const bindBack = i => { const f = mFront[i].uniforms, b = mBack[i].uniforms; f.mapB.value = b.map.value; b.mapB.value = f.map.value; f.uInk.value = 0; f.t = 0; b.t = 0; inking.push([f, b]); f.uHasB.value = b.uHasB.value = 0; };
  const setMap = (m, pl) => { m.uniforms.map.value = tex(pl); };
  function queue() {
    jobs.push(() => { shots = P.Camera3D(T); });
    C.timeline.forEach((e, i) => { let pic, pl; jobs.push(() => { pic = P.photo(i, L, W, TS, mob, shots); }, () => { pl = P.spread(i, L, W, TS, mob, pic); }, () => { setMap(mFront[2 * i + 1], pl[0]); bindBack(2 * i + 1); }, () => { setMap(mFront[2 * i + 2], pl[1]); bindBack(2 * i + 2); pic = pl = null; }); });
    jobs.splice(1, 0, () => { setMap(mFront[0], P.intro(L, W, TS, mob)); bindBack(0); });
    C.notices.forEach((n, i) => jobs.push(() => { const t = tex(P.ticket(i, TW, TH[i], CUT, TS, mob)); noteMat[i].uniforms.map.value = t; stubMat[i].uniforms.map.value = t; }));
    jobs.push(() => setMap(coverMat, P.cover(new P.Plate(BW, BH, TS), mob)));
    C.projects.forEach((p, i) => jobs.push(() => setMap(ribs[i].mesh.material, P.ribbon(i, RL, RE, RH, TS, mob))));
    let glass; jobs.push(() => { glass = P.glass(NW, TS, mob, shots); }, () => { const r = P.newsSheet(NW, NH, TS, mob, glass); newsBoxes = r.boxes; setMap(newsF, r.g); setMap(newsB, P.newsBack(NW, NH, 1)); newsF.uniforms.mapB.value = newsB.uniforms.map.value; newsF.uniforms.uHasB.value = .35; });
    jobs.push(() => { setMap(mFront[17], P.colophon(L, W, TS, mob)); bindBack(17); shots.dispose(); doc.dataset.printed = 1; });
  }

  /* ================= 交互 ================= */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, inside: false, moved: 0 }; let hoverPanel = -1, drag = null, squeeze = 0;
  const ray = new T.Raycaster(), ndc = new T.Vector2();
  const pick = (x, y) => { ndc.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(ndc, cam); book.geo.computeBoundingSphere(); const h = bookG.visible && ray.intersectObject(book.mesh)[0]; return h ? h.face.materialIndex % N : -1; };
  addEventListener('pointermove', e => { ptr.tx = e.clientX / vw * 2 - 1; ptr.ty = e.clientY / vh * 2 - 1; ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.moved = 1; ptr.over = e.target; wake(); if (drag) { squeeze = clamp((e.clientX - drag.x) / vw * -70 * (mob ? 1.3 : 1), -26, 46); if (Math.abs(e.clientX - drag.x) > 6) drag.did = true; } }, { passive: true });
  doc.addEventListener('pointerleave', () => { ptr.tx = ptr.ty = 0; ptr.cx = -1; hoverPanel = -1; wake(); });
  const free = e => !e.target.closest('a,button');
  addEventListener('pointerdown', e => { if (e.button || !free(e)) return; if (scrollY < vh * .5 && pick(e.clientX, e.clientY) >= 0) { drag = { x: e.clientX, did: false }; } });
  const drop = () => { if (drag) { drag = null; squeeze = 0; wake(); } }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  addEventListener('click', e => { if (!free(e) || region !== 'time' || scrollY < vh * 1.1) return; const p = pick(e.clientX, e.clientY); if (p < 1 || p > 16) return; const i = (p - 1) >> 1; if (i !== cur) go('y' + C.timeline[i].year); });
  const go = id => scrollTo({ top: ANCH[id], behavior: calm ? 'instant' : 'smooth' });
  let toastT; const toast = s => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };
  function openRib(i, v) { ribs.forEach((r, j) => { r.open = j === i ? v : false; const a = $$('.rib')[j], b = $$('.jump')[j]; a.setAttribute('aria-expanded', r.open); b.tabIndex = r.open ? 0 : -1; }); wake(); }
  $$('.rib').forEach((a, i) => {
    a.addEventListener('click', e => { e.preventDefault(); const v = !ribs[i].open; openRib(i, v); history.replaceState(null, '', v ? a.getAttribute('href') : '#projects'); });
    const h = v => () => { ribs[i].h = v; wake(); }; a.addEventListener('pointerenter', h(1)); a.addEventListener('pointerleave', h(0)); a.addEventListener('focus', () => { h(1)(); near('projects'); }); a.addEventListener('blur', h(0));
  });
  const near = id => { if (Math.abs(scrollY - ANCH[id]) > vh * .55) go(id); };
  $$('.nw').forEach((a, i) => { a.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', a.hash); toast(`${C.news[i].date}　${C.news[i].tag}　${C.news[i].text}`); }); a.addEventListener('focus', () => near('news')); });
  $$('.stub').forEach((b, i) => {
    const s = stubs[i]; let d = null; b.addEventListener('pointerenter', () => { s.th = 1; wake(); }); b.addEventListener('pointerleave', () => { s.th = 0; wake(); }); b.addEventListener('focus', () => near('notices'));
    const done = v => { s.on = v; b.setAttribute('aria-pressed', v); const q = P.stubInfo(C.notices[i]); toast(v ? `回执已撕下：${q.big} ${q.small}` : '回执已贴回'); wake(); };
    b.addEventListener('pointerdown', e => { d = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => { if (!d || s.on) return; s.tRip = clamp(Math.hypot(e.clientX - d.x, e.clientY - d.y) / 150); if (s.tRip > .05) d.did = true; if (s.tRip >= 1) { d = null; b.skip = 1; done(true); } wake(); });
    const up = () => { if (d && d.did) b.skip = 1; d = null; if (!s.on) s.tRip = 0; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', () => { d = null; if (!s.on) s.tRip = 0; });
    b.addEventListener('click', () => { if (b.skip) { b.skip = 0; return; } done(!s.on); });
  });
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return; const id = a.hash.slice(1); if (ANCH[id] === undefined) return; e.preventDefault(); history.replaceState(null, '', a.hash); go(id); });

  /* ================= 每帧 ================= */
  const spring = (s, target, dt, K = 90, z = .62) => { const c = 2 * z * Math.sqrt(K); s.d += ((target - s.v) * K - s.d * c) * dt; s.v += s.d * dt; };
  const stageTop = (s, sc) => sc < s.y ? s.y - sc : sc > s.y + s.h - vh ? s.y + s.h - vh - sc : 0;
  const prog = (s, sc) => clamp((sc - s.y) / (s.h - vh)); // 钉住期间的进度
  let region = 'time', cur = 0, t0 = -1, born = 0, last = 0, awake = 90, fs = 0, hp = 0, camS = null; const wake = () => { awake = 70; };
  const q0 = new T.Quaternion(), e0 = new T.Euler(), v0 = new T.Vector3(), v1 = new T.Vector3(), Rm = new T.Matrix4();
  const hots = { year: $$('.year'), note: $$('.note'), stub: $$('.stub'), rib: $$('.rib'), jump: $$('.jump'), nw: $$('.nw'), colo: $$('.colo'), mail: $$('.mail') };
  const navA = $$('nav a'), yearA = $$('.years a'), heroEl = $('.hero'), noteH = $('#s-note h2'), idxEl = $('.index'), idxPath = $('.years path');
  const park = el => { if (el._p !== 1) { el._p = 1; el.style.transform = 'translate(-3000px,0)'; el.style.width = el.style.height = '40px'; el.style.pointerEvents = 'none'; } };
  function pin(el, w, h, pts, top) { // 把 DOM 单应变换到纸面四角
    const s = pts.map(p => { v1.copy(p).project(cam); return [(v1.x + 1) / 2 * vw, (1 - v1.y) / 2 * vh - top]; }); const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = s; // 左上 右上 左下 右下
    const dx1 = x1 - x3, dx2 = x2 - x3, dy1 = y1 - y3, dy2 = y2 - y3, sx = x0 - x1 + x3 - x2, sy = y0 - y1 + y3 - y2, d = dx1 * dy2 - dx2 * dy1; if (Math.abs(d) < 40) return park(el);
    const g = (sx * dy2 - dx2 * sy) / d, H = (dx1 * sy - sx * dy1) / d, a = x1 - x0 + g * x1, b = x2 - x0 + H * x2, c = y1 - y0 + g * y1, e = y2 - y0 + H * y2; el._p = 0;
    if (el._w !== w || el._h !== h || el.style.width === '40px') { el._w = w; el._h = h; el.style.width = w + 'px'; el.style.height = h + 'px'; } el.style.pointerEvents = '';
    el.style.transform = `matrix3d(${[a / w, c / w, 0, g / w, b / h, e / h, 0, H / h, 0, 0, 1, 0, x0, y0, 0, 1].map(v => v.toFixed(7)).join(',')})`;
  }
  const pt = Array.from({ length: 4 }, () => new T.Vector3());

  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    const raw = now - last, dt = Math.min(.034, raw / 1000 || .016); last = now; const sc = scrollY; if (sc !== frame.sc) { frame.sc = sc; wake(); }
    const tt = now / 1000; if (t0 < 0) t0 = tt; const life = tt - t0;
    if (jobs.length && (life > 1.5 || sc > vh * .22 || calm)) { let n = sc > vh * .22 ? 6 : 1; while (n-- && jobs.length) { const q = performance.now(); jobs.shift()(); (window.__jt = window.__jt || []).push(Math.round(performance.now() - q)); } wake(); }
    for (let i = inking.length; i--;) { const q = inking[i], v = calm || sc > vh * .22 ? 1 : Math.min(1, q[0].uInk.value + dt * 2.2); q[0].uInk.value = v; q[0].uHasB.value = q[1].uHasB.value = v; if (v >= 1) inking.splice(i, 1); wake(); }
    const hero = sc < vh * 1.6; if (hero && !calm) awake = Math.max(awake, 2); if (awake <= 0) return; awake--;
    G.uTime.value = tt; ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 6); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 6);

    const S = secs, rt = stageTop(S.time, sc), rn = stageTop(S.note, sc), rp = stageTop(S.proj, sc), rw = stageTop(S.news, sc), rf = stageTop(S.foot, sc);
    const vis = v => Math.abs(v) < vh * 1.15; const foot = sc > S.news.y + vh * .8; const reg = foot ? 'foot' : 'time', jump = reg !== region && region; region = reg;

    /* --- 长纸 --- */
    const hpT = clamp(sc / (vh * 1.25)); hp = calm ? hpT : hp + (hpT - hp) * Math.min(1, dt * 9); if (jump) hp = hpT;
    const x = clamp((sc - vh * 1.25) / (vh * .8), 0, 7.999), kf = Math.floor(x), fT = foot ? 8 : Math.min(7, kf + ss(.52, 1, x - kf));
    cur = Math.min(7, Math.round(fT)); bookG.visible = vis(foot ? rf : rt);
    let f = fT; const gather = ss(0, .4, hp), fall = foot ? 1 : (h => h * h * (1.9 - .9 * h))(mob ? lin(.3, .78, hp) : lin(.54, .84, hp)), open = foot ? 1 : ss(.66, 1, hp), turn = foot ? 1 : ss(.22, .62, hp);
    if (ptr.moved && ptr.cx >= 0 && !mob) { ptr.moved = 0; hoverPanel = hero && !drag || region === 'time' ? pick(ptr.cx, ptr.cy) : -1; const ov = ptr.over && ptr.over.closest && ptr.over.closest('a,button'); if (!ov) document.body.style.cursor = hoverPanel < 0 ? '' : hp < .3 ? 'grab' : ((hoverPanel - 1) >> 1) !== cur && hoverPanel > 0 && hoverPanel < 17 ? 'pointer' : ''; }
    if (drag) document.body.style.cursor = 'grabbing';
    const sub = 2; let energy = 0;
    if (bookG.visible) {
      for (let j = 0; j < N; j++) {
        const pr = Math.floor((j - 1) / 2), dd = Math.abs(f - pr);
        let hA = HALF + squeeze + (calm ? 0 : 1.1 * Math.sin(tt * .8 + j * .42)), hH = HEAD[j];
        if (hoverPanel >= 0 && hp < .3 && !drag) hA -= 17 * Math.exp(-((Math.floor((hoverPanel - 1) / 2) - pr) ** 2) * .8);
        if (!foot && life < .3 + (mob ? j : 17 - j) * .042 && !calm && hp < .05) { hA = 89.2; hH = 0; }
        let tA = degAt(dd); if (hoverPanel > 0 && hp > .9 && dd > .6 && Math.floor((hoverPanel - 1) / 2) === pr) tA -= 7;
        const A = mix(mix(clamp(hA, 3, 88), mob ? 78 : 84, gather), tA, open), H = hH * (1 - gather);
        const a = al[j], h = hd[j]; if (jump || calm) { a.v = A; a.d = 0; h.v = H; h.d = 0; }
        else for (let s = 0; s < sub; s++) { const nb = ((al[j - 1] || a).d + (al[j + 1] || a).d) / 2 - a.d; a.d += nb * dt * 2; spring(a, A, dt / sub, hp > .9 || foot ? 120 : 62, hp > .9 || foot ? .72 : .5); spring(h, H, dt / sub, 46, .74); if (a.v > 89.3) { a.v = 89.3; a.d *= -.2; } if (a.v < .5) { a.v = .5; a.d *= -.24; } }
        energy += Math.abs(a.d) + Math.abs(h.d); const sg = j % 2 ? 1 : -1;
        book.phi[j] = (a.v * sg + h.v) * RAD; book.bow[j] = clamp(-a.d * sg * .0021, -.55, .55) + (sg * .05) * (a.v < 20 ? 1 : .4);
      }
      if (energy > .6) wake();
      book.solve().write();
      const ctr = p => { if (p > 7) return book.at(17, L / 2)[0]; const o = book.at(2 * p + 1, L)[0]; return o; }; const fb = Math.floor(Math.min(f, 7.999)), c = mix(ctr(fb), ctr(fb + 1), f - fb);
      const th = mob ? (1 - fall) * Math.PI : (1 - fall) * Math.PI / 2; e0.set(mob ? 0 : th, mob ? th : 0, mob ? 0 : (1 - turn) * Math.PI, 'ZXY'); q0.setFromEuler(e0); bookG.quaternion.copy(q0); bookG.scale.setScalar(k);
      let mn = 1e9; const cs = Math.cos(th), sn = Math.sin(th); for (let j = 0; j < book.m; j++) { const z = book.z[j]; mn = Math.min(mn, mob ? z * cs - W / 2 * Math.abs(sn) : z * cs - W / 2 * Math.abs(sn)); }
      const lay = ss(.12, .85, hp), X0 = POSE.x, Y0 = POSE.y; const top = foot ? rf : rt, footX = foot && !mob ? L * .62 * k : 0;
      if (mob) bookG.position.set(0, mix(Y0, c * k, foot ? 1 : lay) - top + (foot ? -70 : 6), -mn * k + 1); else { // 以纸上的一个参照点落位：起初是社名那一端，翻过来后是当前折的中缝
        const w = foot ? 1 : ss(.18, .7, hp), e = book.m - 1; v0.set(mix(book.a[e], c, w), 0, mix(book.z[e], 0, w)).applyQuaternion(q0).multiplyScalar(-k); bookG.position.set(v0.x + mix(X0, 0, w) + (foot ? 0 : Math.sin(Math.PI * w) * 620 * k) + footX, v0.y + mix(Y0, 8, w) + (foot ? 0 : Math.sin(Math.PI * w) * 380 * k) - top, -mn * k + 1); }
      bookG.updateMatrixWorld();
    }

    /* --- 回执 --- */
    slipG.visible = vis(rn);
    if (slipG.visible) {
      const pg = lin(-.62 * vh, .3 * vh, sc - S.note.y); const hTot = TH.reduce((a, b) => a + b); slipG.scale.setScalar(kN);
      for (let j = 0; j < 4; j++) { const u = ss(j * .14, .55 + j * .15, pg), a = mix(86, 2.4, u); slip.phi[j] = (j % 2 ? -1 : 1) * a * RAD; slip.bow[j] = (j % 2 ? 1 : -1) * (.05 + .5 * u * (1 - u)); } // 第一折向上翘起
      slip.solve().write(); let mn = 0; for (let j = 0; j < slip.m; j++) mn = Math.min(mn, slip.z[j]); slipG.position.set(mob ? 0 : 34, hTot / 2 * kN - rn + (mob ? -34 : -18), -mn * kN + 1.2); slipG.updateMatrixWorld();
      stubs.forEach((s, i) => {
        const on = s.on ? 1 : 0; if (s.on) s.tRip = 1; else if (s.fly > .02) s.tRip = 0; const sp = calm ? 1 : dt; s.rip = calm ? s.tRip : s.rip + clamp(s.tRip - s.rip, -sp * 3.4, sp * 3.4); const flyT = on && s.rip > .985 ? 1 : 0; s.fly = calm ? on : s.fly + clamp(flyT - s.fly, -dt * 2.2, dt * 1.7); s.hov += (s.th * (1 - on) - s.hov) * Math.min(1, dt * 10);
        if (Math.abs(s.tRip - s.rip) > .001 || Math.abs(flyT - s.fly) > .001 || s.hov > .01 && s.hov < .99) wake(); stubMat[i].uniforms.uTorn.value = noteMat[i].uniforms.uTorn.value = s.rip > .01 ? 1 : 0;
        const w = TW - CUT, h = TH[i], x0 = -TW / 2 + CUT, R = REST[i], fe = s.fly * s.fly * (3 - 2 * s.fly), arc = Math.sin(Math.PI * s.fly), rz = (R[2] * fe - 5 * s.rip * (1 - fe)) * RAD, cz = Math.cos(rz), sz = Math.sin(rz), [cy, czz] = slip.at(i, h / 2);
        s.set((u, v, o) => {
          const S0 = v * h, [a, z] = slip.at(i, S0); const free = clamp((s.rip * 1.15 - v) / .3 + 0, 0, 1) * (s.rip > 0 ? 1 : 0), curl = (Math.max(free, 0) * (1 - fe) * .55 + s.hov * .10 * u); const lx = u * w, ang = curl; // 从上往下撕开，撕开的部分先卷起
          let px = x0 + (ang > .001 ? Math.sin(ang * u) / Math.max(ang, .001) * w : lx) + free * (1 - fe) * 12, py = -a, pz = z + (ang > .001 ? (1 - Math.cos(ang * u)) / Math.max(ang, .001) * w : 0) * 1.6 + free * (1 - fe) * 22;
          const qx = px - (x0 + w / 2), qy = py + cy, m = Math.min(1, s.rip * .6 + fe); px = x0 + w / 2 + mix(qx, qx * cz - qy * sz, m) + R[0] * fe; py = -cy + mix(qy, qx * sz + qy * cz, m) + R[1] * fe; pz = mix(pz, 20 + i * 1.5 + 5 * (u - .5) ** 2, fe) + arc * 150 + arc * Math.sin(u * 3 + v * 2 + s.fly * 5) * 16; o.set(px, py, pz);
        });
      });
    }

    /* --- 书签带 --- */
    projG.visible = vis(rp);
    if (projG.visible) {
      const pg = lin(-.65 * vh, .12 * vh, sc - S.proj.y), xb = PX; projG.scale.setScalar(kP); projG.position.set(0, -rp + PY, 0); projG.updateMatrixWorld();
      leaves.forEach((m, j) => { let a = 0; ribs.forEach(r => { if (j > r.yr - 2019) a += (r.hov.v * .035 + (r.open ? .05 : 0)); }); m.userData.a = (m.userData.a || 0) + (a - (m.userData.a || 0)) * Math.min(1, dt * 9); m.position.x = xb - BW; m.rotation.y = -m.userData.a; });
      ribs.forEach((r, i) => {
        const go = ss(i * .09, .52 + i * .09, pg); if (calm) { r.pull.v = go; r.hov.v = r.h; } else { spring(r.pull, go, dt, 60, .7); spring(r.hov, r.open ? 1 : r.h, dt, 110, .5); }
        const op = r.o = calm ? +r.open : (r.o || 0) + ((r.open ? 1 : 0) - (r.o || 0)) * Math.min(1, dt * 8); if (Math.abs(r.pull.d) + Math.abs(r.hov.d) > .004 || Math.abs(op - r.open) > .004) wake();
        const zi = LEAF * (r.yr - 2019 + 1) + .3, yi = ((5 / 2) - i) * (RH + RG), tot = RL + RE, tip = xb + r.pull.v * (RL + r.len) + r.hov.v * (mob ? 5 : 22) * (1 - op) + op * RE * .97, ten = clamp(r.hov.v * .8), ct = Math.cos(r.tilt), st = Math.sin(r.tilt); r.zi = zi; r.yi = yi; r.tip = tip; let n = 0; const lift = leaves[8].userData.a;
        r.surf = (a, cv) => { let px = tip - tot + a; const o = px - xb; if (o < -BW + 26) px = xb - BW + 26; const w = ss(0, mob ? 120 : 230, o), wob = (.5 + .5 * Math.sin(a * .0165 + i * 1.7 + r.pull.v * 5)) * (1 - ten * .75) * w; const z = zi * (1 - w) + 2.5 + wob * (mob ? 9 : 17) + r.hov.v * 9 * w; const ox = Math.max(o, 0); return [xb + (o > 0 ? ox * ct - cv * st : Math.max(o, -BW + 26)), yi + cv * ct + ox * st, z]; };
        const e = r.a, p = r.p; for (let j = 0; j <= 2; j++) { const cv = (1 - j) * RH / 2; for (let q = 0; q <= r.nx; q++, n++) { const s = r.surf(e[n], cv); p.setXYZ(n, s[0], s[1], s[2]); } } p.needsUpdate = true; r.geo.computeVertexNormals(); r.mesh.visible = r.pull.v > .01;
      });
    }

    /* --- 增刊 --- */
    newsG.visible = vis(rw);
    if (newsG.visible) {
      const pg = lin(-.6 * vh, .5 * vh, sc - S.news.y), a = 1 - ss(.08, .56, pg), b = 1 - ss(.46, 1, pg); if (calm) { nf.a.v = a; nf.b.v = b; } else { spring(nf.a, a, dt, 70, .8); spring(nf.b, b, dt, 70, .8); } if (Math.abs(nf.a.d) + Math.abs(nf.b.d) > .003) wake();
      newsShape(clamp(nf.a.v), clamp(nf.b.v)); newsG.scale.setScalar(kW); const ca = clamp(nf.a.v), cb = clamp(nf.b.v); newsG.position.set((mob ? 0 : 28) - ca * NW / 4 * kW, -rw - cb * NH / 4 * kW + (mob ? -28 : -12), 1); newsG.rotation.z = (ca * .1 + cb * .04 - .006) * (mob ? .4 : 1); newsG.updateMatrixWorld();
    }

    /* --- 相机：从桌边俯视到正上方 --- */
    const ct = foot ? 1 : ss(.1, .92, hp), intro = calm ? 1 : 1 - Math.pow(1 - clamp(life / 1.9), 4); const tilt = mix(POSE.tilt, .035, ct) + ptr.y * mix(.035, .022, ct), az = mix(POSE.az, 0, ct) + ptr.x * mix(.06, .024, ct), dist = mix(POSE.d * mix(.62, 1, intro), 1, ct) * D;
    e0.set(tilt, 0, az, 'ZXY'); q0.setFromEuler(e0); v0.set(0, 0, dist).applyQuaternion(q0); const Tx = mix(mix(POSE.tx - POSE.ix, POSE.tx, intro), 0, ct), Ty = mix(POSE.ty, 0, ct), Tz = mix(POSE.tz, 0, ct), ry = region === 'time' ? -Math.min(0, rt) * 0 : 0;
    cam.position.set(v0.x + Tx, v0.y + Ty + ry, v0.z + Tz); cam.quaternion.copy(q0); cam.updateMatrixWorld();

    /* --- 光与桌面 --- */
    const Lh = POSE.L; G.uL.value.set(mix(Lh[0], -.5, ct), mix(Lh[1], .47, ct), mix(Lh[2], .73, ct)).normalize(); const half = mix(POSE.sh, mob ? 620 : Math.max(vw, vh) * .78, ct); const sx = mix(POSE.sx, 0, ct), sy = mix(POSE.sy, 0, ct);
    sun.target.position.set(sx, sy, 0); sun.position.copy(G.uL.value).multiplyScalar(half * 2.6).add(sun.target.position); const oc = sun.shadow.camera; oc.left = oc.bottom = -half; oc.right = oc.top = half; oc.near = half * .4; oc.far = half * 5; oc.updateProjectionMatrix(); sun.shadow.normalBias = half / SM * 2.2;
    floorU.uRad.value = mix(26, 13, ct) * k / half; floorU.uScroll.value = sc; floorU.uVh.value = vh; floorU.uP.value = mix(mob ? 9 : 14, mob ? 6.5 : 8.5, ct) * k; floorU.uGr.value = vh * .2; floorU.uWipe.value = ss(.52, 1, hp); floorU.uImp.value.set(0, -W * k * .5);
    const wipe = 1 - floorU.uWipe.value, bcol = sc > S.note.y - vh * .5 && sc < S.proj.y - vh * .5 ? [.03, .06, .34] : sc > S.news.y - vh * .5 && sc < S.foot.y - vh * .5 ? [.62, .06, .02] : [mix(.42, .72, wipe), mix(.38, .05, wipe), mix(.30, .02, wipe)]; G.uBounce.value.setRGB(...bcol);
    renderer.render(scene, cam);
    // 高分屏掉帧时逐级降到 1 倍像素，不低于 1
    if (!jobs.length && raw > 4 && raw < 200) { slow = slow * .97 + raw * .03; if (slow > 24 && pr > 1 && now - prT > 1500) { pr = Math.max(1, pr - .25); prT = now; slow = 16; renderer.setPixelRatio(pr); renderer.setSize(vw, vh, false); } }

    /* --- DOM 贴合 --- */
    const inTime = !foot && hp > .93; hots.year.forEach((el, i) => { if (!inTime || i !== cur || !bookG.visible) return park(el); const g = o => o.applyMatrix4(bookG.matrixWorld); if (mob) { const p = 2 * i + 2; pin(el, W, L, [g(book.local(p, 0, -W / 2, pt[0])), g(book.local(p, 0, W / 2, pt[1])), g(book.local(p, L, -W / 2, pt[2])), g(book.local(p, L, W / 2, pt[3]))], rt); } else { const p = 2 * i + (i === 2 || i === 5 ? 1 : 2); pin(el, L, W, [g(book.local(p, 0, W / 2, pt[0])), g(book.local(p, L, W / 2, pt[1])), g(book.local(p, 0, -W / 2, pt[2])), g(book.local(p, L, -W / 2, pt[3]))], rt); } });
    hots.note.forEach((el, i) => { if (!slipG.visible) return park(el); const g = o => o.applyMatrix4(slipG.matrixWorld), h = TH[i], a = -TW / 2, b = a + CUT; pin(el, CUT, h, [g(slip.local(i, 0, a, pt[0])), g(slip.local(i, 0, b, pt[1])), g(slip.local(i, h, a, pt[2])), g(slip.local(i, h, b, pt[3]))], rn); });
    hots.stub.forEach((el, i) => { if (!slipG.visible) return park(el); const s = stubs[i], p = s.p, n = s.nx, m = s.ny, id = [0, n, m * (n + 1), m * (n + 1) + n]; id.forEach((q, j) => pt[j].fromBufferAttribute(p, q).applyMatrix4(slipG.matrixWorld)); pin(el, TW - CUT, TH[i], pt, rn); });
    ribs.forEach((r, i) => { const A = hots.rib[i], J = hots.jump[i]; if (!projG.visible || r.pull.v < .3) { park(A); park(J); return; } const seg = (el, a0, a1) => { [[a0, 1], [a1, 1], [a0, -1], [a1, -1]].forEach(([a, c], j) => { const s = r.surf(a, c * RH / 2); pt[j].set(s[0], s[1], s[2]).applyMatrix4(projG.matrixWorld); }); pin(el, Math.max(1, Math.round(a1 - a0)), RH, pt, rp); }; seg(A, RE, RL + RE); if (r.open && r.o > .7) seg(J, RE * .04, RE * .98); else park(J); });
    hots.nw.forEach((el, i) => { const b = newsBoxes[i]; if (!newsG.visible || !b || nf.a.v > .06 || nf.b.v > .06) return park(el); [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([u, v], j) => pt[j].set(b[0] + u * b[2] - NW / 2, NH / 2 - b[1] - v * b[3], 3).applyMatrix4(newsG.matrixWorld)); pin(el, b[2], b[3], pt, rw); });
    { const g = o => o.applyMatrix4(bookG.matrixWorld), ok = foot && bookG.visible, R = mob ? [0, 184, W, 54] : [26, 416, L - 52, 66], box = (el, [x, y, w, h]) => { const q = (u, v, o) => mob ? g(book.local(17, v, u - W / 2, o)) : g(book.local(17, u, W / 2 - v, o)); pin(el, w, h, [q(x, y, pt[0]), q(x + w, y, pt[1]), q(x, y + h, pt[2]), q(x + w, y + h, pt[3])], rf); }; if (ok) { box(hots.colo[0], mob ? [0, 0, W, 180] : [0, 0, L, 400]); box(hots.mail[0], R); } else { park(hots.colo[0]); park(hots.mail[0]); } }

    /* --- 界面 --- */
    noteH.style.opacity = mob ? 1 - ss(.2, .5, rn / vh) : 1; // 手机上等上一折让开再露标题
    heroEl.style.opacity = 1 - ss(.05, .25, hp); heroEl.style.transform = `translateY(${hp * -60}px)`; heroEl.style.visibility = hp > .26 ? 'hidden' : ''; idxEl.style.opacity = ss(.72, .95, hp); idxEl.style.visibility = hp < .72 ? 'hidden' : '';
    if (bookG.visible && !foot) { const w = yearA[0].offsetWidth, H = mob ? 16 : 28; let d = `M0 ${H}`; for (let i = 0; i < 8; i++) d += `L${((i + .5) * w).toFixed(1)} ${(H - H * Math.sin(al[2 * i + 1].v * RAD)).toFixed(1)}L${(i + 1) * w} ${H}`; idxPath.setAttribute('d', d); }
    if (frame.cur !== cur) { frame.cur = cur; yearA.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
    const mid = sc + vh * .5, sec = mid > S.foot.y ? -1 : mid > S.news.y ? 3 : mid > S.proj.y ? 2 : mid > S.note.y ? 1 : hp > .6 ? 0 : -1; if (frame.sec !== sec) { frame.sec = sec; navA.forEach((a, i) => i === sec ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }

  /* ================= 起机 ================= */
  let POSE, kN, kP, kW, PX, PY;
  function poses() {
    kN = mob ? Math.min((vw - 14) / TW, (vh - 122) / 668) : Math.min((vh - 150) / 694, (vw - 250) / TW, 1.4); kP = mob ? Math.min((vh - 180) / 600, 1.12) : Math.min((vh - 190) / 650, 1.4); kW = mob ? Math.min((vw - 14) / NW, (vh - 122) / NH) : Math.min((vh - 130) / NH, (vw - 210) / NW, 1.5);
    doc.style.setProperty('--px', Math.round(vw / 2 + (mob ? 0 : Math.max(-vw / 2 / kP + 366, -660) * kP) + 4) + 'px'); PX = mob ? -vw / 2 / kP + 26 : Math.max(-vw / 2 / kP + 366, -660); PY = mob ? -26 : -46;
    POSE = mob ? { tilt: .5, az: -.2, d: 1.36, tx: 30 * k, ty: -100 * k, tz: 0, ix: 0, x: 0, y: 340 * k, L: [-.55, .5, .62], sh: 1100 * k, sx: 0, sy: -300 * k }
      : { tilt: 1.06, az: -.22, d: 2.62, tx: 830 * k, ty: 665 * k, tz: 0, ix: 520 * k, x: -330 * k, y: 0, L: [-.72, -.42, .6], sh: 3000 * k, sx: 1500 * k, sy: 1100 * k };
  }
  function resize(first) { if (!first && (innerWidth < 760) !== mob) { location.reload(); return; } layout(first); poses(); floorU.uB.value.set([0, secs.note.y, secs.proj.y, secs.news.y, secs.foot.y]); wake(); }
  resize(true); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); }); document.addEventListener('visibilitychange', wake);
  queue();
  P.fonts(0).then(async () => {
    for (let i = 0; i < N; i++) { setMap(mBack[i], P.poster(mob ? i : 17 - i, L, W, PS, mob)); }
    P.fonts(1).then(() => { frame.fonts = 1; }); const hold = jobs.slice(); jobs.length = 0; P.fonts(1).then(() => { jobs.push(...hold); wake(); });
    const h = location.hash.slice(1), pi = C.projects.findIndex(p => p.url === '#' + h); if (pi >= 0) { scrollTo(0, ANCH.projects); openRib(pi, true); } else if (ANCH[h]) scrollTo(0, ANCH[h]);
    renderer.compile(scene, cam); doc.dataset.t = Math.round(performance.now()); requestAnimationFrame(t => { last = t; frame(t); });
  });
  window.__z = { renderer, scene, floor, sun, HEAD, hd, set POSE(v) { POSE = v; }, get k() { return k; }, cam, book, al, jobs, go, get POSE() { return POSE; }, wake, openRib, stubs };
})();
