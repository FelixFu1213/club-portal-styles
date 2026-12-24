/* 模型工具箱：几何合批、石膏材质(软阴影 PCSS)、环境遮蔽、贴字图集 */
(function () {
  'use strict';
  const T = window.THREE;
  if (!T) return;
  const C = {
    W: '#f7f7f3', W2: '#e9ece7', G1: '#cdd4cf', G2: '#97a5a1', G3: '#5b6a6a', INK: '#223033',
    CU: '#176b61', CU2: '#569b8a', CU3: '#a9cfc1', OR: '#ff612b', OR2: '#ffb294', BA: '#e9dabd', BA2: '#cdb88f'
  };
  const FH = 3.3;
  /* ---------- 随机 ---------- */
  let seed = 7;
  const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = a => a[Math.floor(rnd() * a.length)];
  const reseed = s => { seed = s; };

  /* ---------- 模板 ---------- */
  function mk(geo, ang) {
    const g = geo; let e = [], ix = geo.index ? geo.index.array : null;
    if (!ix) { ix = new Uint32Array(g.attributes.position.count); for (let i = 0; i < ix.length; i++) ix[i] = i; }
    if (ang) e = new T.EdgesGeometry(geo, ang).attributes.position.array;
    return { p: g.attributes.position.array, n: g.attributes.normal.array, i: ix, e };
  }
  const cache = {};
  const tp = (k, f) => cache[k] || (cache[k] = f());
  const boxT = () => tp('box', () => mk(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), 20));
  const cylT = (ratio, seg, open) => { ratio = Math.round(ratio * 20) / 20; return tp('c' + ratio + '_' + seg, () => mk(new T.CylinderGeometry(ratio, 1, 1, seg).translate(0, .5, 0), 50)); };
  const sphT = seg => tp('s' + seg, () => mk(new T.SphereGeometry(1, seg, Math.max(5, seg * .7 | 0)), 0));
  const rgbC = {};
  const rgb = h => rgbC[h] || (rgbC[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);

  /* ---------- 图集 ---------- */
  const atlas = { s: 2048, x: 4, y: 4, rowH: 0, items: [], cv: document.createElement('canvas') };
  atlas.cv.width = atlas.cv.height = atlas.s;
  atlas.tex = new T.CanvasTexture(atlas.cv);
  atlas.tex.generateMipmaps = true; atlas.tex.minFilter = T.LinearMipmapLinearFilter; atlas.tex.anisotropy = 8;
  atlas.keys = {};
  function alloc(key, w, h, draw) {
    if (atlas.keys[key]) return atlas.keys[key];
    if (atlas.x + w + 6 > atlas.s) { atlas.x = 4; atlas.y += atlas.rowH + 6; atlas.rowH = 0; }
    const it = { x: atlas.x, y: atlas.y, w, h, draw };
    if (it.y + h > atlas.s) console.warn('atlas full', key);
    atlas.x += w + 6; atlas.rowH = Math.max(atlas.rowH, h); atlas.items.push(it);
    return atlas.keys[key] = it;
  }
  function paintAtlas() {
    const c = atlas.cv.getContext('2d'); c.clearRect(0, 0, atlas.s, atlas.s);
    for (const i of atlas.items) {
      c.save(); c.beginPath(); c.rect(i.x, i.y, i.w, i.h); c.clip(); c.translate(i.x, i.y);
      c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.textBaseline = 'middle'; c.textAlign = 'center';
      i.draw(c, i.w, i.h); c.restore();
    }
    atlas.tex.needsUpdate = true;
  }
  const NUM = '"Big Shoulders Display"', HAN = '"Noto Sans SC"';
  const text = (s, w, h, font, size) => alloc('t:' + s + font + size, w, h, (c, W, H) => {
    c.font = `900 ${size}px ${font}, ${HAN}, sans-serif`;
    const m = c.measureText(s).width; const k = Math.min(1, W * .98 / m);
    c.translate(W / 2, H / 2 + size * .04); c.scale(k, 1); c.fillText(s, 0, 0);
  });

  /* ---------- 合批袋 ---------- */
  const _v = new T.Vector3(), _n = new T.Vector3(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  class Bag {
    constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.lp = []; this.la = []; this.ix = []; this.gi = []; this.gp = []; this.gn = []; this.gc = []; this.d = []; this.st = [new T.Matrix4()]; this.sw = null; this.ph = 0; }
    get m() { return this.st[this.st.length - 1]; }
    at(x, y, z, ry, fn, s) {
      const m = new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry || 0, 0)), _s.setScalar(s || 1)).premultiply(this.m);
      this.st.push(m); fn(this); this.st.pop(); return this;
    }
    put(t, x, y, z, sx, sy, sz, col, o) {
      o = o || {};
      const m = new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.ord || 'XYZ')), _s.set(sx, sy, sz)).premultiply(this.m);
      const nm = new T.Matrix3().getNormalMatrix(m), c = rgb(col);
      const P = o.glass ? this.gp : this.p, N = o.glass ? this.gn : this.n, K = o.glass ? this.gc : this.c;
      const I = o.glass ? this.gi : this.ix, b0 = P.length / 3; for (let i = 0; i < t.i.length; i++) I.push(t.i[i] + b0);
      for (let i = 0; i < t.p.length; i += 3) {
        _v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); _n.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(nm).normalize();
        P.push(_v.x, _v.y, _v.z); N.push(_n.x * 127, _n.y * 127, _n.z * 127, 0); K.push(c[0], c[1], c[2], o.glass ? (o.a || .16) * 255 : 255);
        if (!o.glass) {
          const cut = o.cut ? (o.cut === true || o.cut(_v, _n)) : false;
          const sw = this.sw === null ? 0 : Math.max(0, Math.min(1, (_v.y - this.sw) / 2.2));
          this.f.push(cut ? 255 : 0, Math.min(255, (o.e || 0) * 127), (o.ph === undefined ? this.ph : o.ph) * 255, sw * 255);
        }
      }
      const la = (o.l === undefined ? .55 : o.l) * 255;
      if (la > 0) for (let i = 0; i < t.e.length; i += 3) { _v.set(t.e[i], t.e[i + 1], t.e[i + 2]).applyMatrix4(m); this.lp.push(_v.x, _v.y, _v.z); this.la.push(la, o.lo ? 255 : 0, 0, 0); }
      return this;
    }
    /* y 为底面 */
    box(w, h, d, x, y, z, c, o) { return this.put(boxT(), x, y, z, w, h, d, c || C.W, o); }
    cyl(rt, rb, h, x, y, z, c, o) {
      if (rt > rb) { o = Object.assign({}, o); const seg = o.seg || 16; const k = 'ci' + Math.round(rb / rt * 20) + '_' + seg; const t = tp(k, () => mk(new T.CylinderGeometry(1, rb / rt, 1, seg).translate(0, .5, 0), 50)); return this.put(t, x, y, z, rt, h, rt * (o.fz || 1), c || C.W, o); }
      return this.put(cylT(rt / rb, (o && o.seg) || 16), x, y, z, rb, h, rb * ((o && o.fz) || 1), c || C.W, o);
    }
    sph(r, x, y, z, c, o) { return this.put(sphT((o && o.seg) || 12), x, y, z, r * ((o && o.fx) || 1), r * ((o && o.fy) || 1), r, c || C.W, o); }
    geo(g, c, o, ang) { return this.put(mk(g, ang === undefined ? 30 : ang), 0, 0, 0, 1, 1, 1, c, o); }
    tube(pts, r, c, o) {
      const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', (o && o.ten) || .3);
      return this.geo(new T.TubeGeometry(cv, (o && o.n) || pts.length * 6, r, 6), c, o, 0);
    }
    /* 两点之间的杆 */
    rod(a, b, r, c, o) {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q);
      return this.cyl(r, r, L, a[0], a[1], a[2], c, Object.assign({ seg: 8, l: 0 }, o, { rx: e.x, ry: e.y, rz: e.z }));
    }
    ln(x1, y1, z1, x2, y2, z2, a, or) {
      _v.set(x1, y1, z1).applyMatrix4(this.m); this.lp.push(_v.x, _v.y, _v.z); _v.set(x2, y2, z2).applyMatrix4(this.m); this.lp.push(_v.x, _v.y, _v.z);
      const k = (a === undefined ? .4 : a) * 255; this.la.push(k, or ? 255 : 0, 0, 0, k, or ? 255 : 0, 0, 0); return this;
    }
    glass(w, h, d, x, y, z, o) { return this.box(w, h, d, x, y, z, (o && o.c) || C.CU3, Object.assign({ glass: true, l: .6 }, o)); }
    decal(it, w, h, x, y, z, face, col) {
      const u0 = it.x / atlas.s, u1 = (it.x + it.w) / atlas.s, v1 = 1 - it.y / atlas.s, v0 = 1 - (it.y + it.h) / atlas.s;
      const Q = [[-.5, -.5, u0, v0], [.5, -.5, u1, v0], [.5, .5, u1, v1], [-.5, -.5, u0, v0], [.5, .5, u1, v1], [-.5, .5, u0, v1]], c = rgb(col || C.INK);
      for (const q of Q) {
        const a = q[0] * w, b = q[1] * h;
        if (face === 'floor') { _v.set(x + a, y + .012, z - b); _n.set(0, 1, 0); }
        else if (face === 'x') { _v.set(x + .012, y + b, z - a); _n.set(1, 0, 0); }
        else { _v.set(x + a, y + b, z + .012); _n.set(0, 0, 1); }
        _v.applyMatrix4(this.m); _n.transformDirection(this.m);
        this.d.push([_v.x, _v.y, _v.z, _n.x, _n.y, _n.z, q[2], q[3], c]);
      }
      return this;
    }
    build(parent, hiRef) {
      const out = [];
      const add = (o, layer, ro) => { o.layers.set(layer); o.renderOrder = ro; if (hiRef) o.onBeforeRender = () => { const u = o.material.uniforms.uHi; if (u) { u.value = hiRef.hi; o.material.uniformsNeedUpdate = true; } }; parent.add(o); out.push(o); };
      if (this.p.length) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(this.ix), 1)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.n), 4, true));
        g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aFx', new T.BufferAttribute(new Uint8Array(this.f), 4, true));
        add(new T.Mesh(g, mats.clay), 0, 0);
      }
      if (this.lp.length) {
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.lp, 3)); g.setAttribute('aA', new T.BufferAttribute(new Uint8Array(this.la), 4, true));
        add(new T.LineSegments(g, mats.line), 1, 2);
      }
      if (this.d.length) {
        const g = new T.BufferGeometry(), P = [], N = [], U = [], K = [];
        for (const v of this.d) { P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[6], v[7]); K.push(v[8][0] / 255, v[8][1] / 255, v[8][2] / 255, 1); }
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(K, 4));
        add(new T.Mesh(g, mats.decal), 1, 1);
      }
      if (this.gp.length) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(this.gp, 3)); g.setIndex(this.gi); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.gn), 4, true)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(this.gc), 4, true));
        add(new T.Mesh(g, mats.glass), 1, 3);
      }
      return out;
    }
  }

  /* ---------- 着色 ---------- */
  const lin = h => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); };
  const SUN = new T.Vector3(-.85, .78, .56).normalize();
  const U = {
    uTime: { value: 0 }, uJit: { value: 0 }, uSun: { value: SUN }, uSM: { value: null }, uLM: { value: new T.Matrix4() }, uLSize: { value: 40 }, uLRange: { value: 160 }, uTexel: { value: 1 / 2048 },
    uPaper: { value: lin('#edf0eb') }, uFogY: { value: -100 }, uFogA: { value: 0 }, uLineK: { value: 1 }, uPitch: { value: 5 }, uMap: { value: atlas.tex }, uSway: { value: 1 }
  };
  const withHi = () => Object.assign({ uHi: { value: 0 } }, U);
  const VERT = `
    attribute vec4 color; varying vec4 vC; varying vec3 vN,vW,vL;
    #ifdef FX
    attribute vec4 aFx; varying vec4 vFx;
    #endif
    #ifdef MAP
    varying vec2 vUv;
    #endif
    uniform float uTime,uSway;
    void main(){
      vec3 p=position; vC=color; vec3 n=normal;
      #ifdef FX
      vFx=aFx; float w=aFx.w; if(w>0.){ float a=uTime*1.1+aFx.z*40.; p.x+=sin(a)*.05*w*uSway; p.z+=cos(a*.8+1.)*.035*w*uSway; }
      #endif
      #ifdef MAP
      vUv=uv;
      #endif
      vL=p; mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix;
      #endif
      vec4 wp=m*vec4(p,1.); vW=wp.xyz; vN=normalize(mat3(m)*n); gl_Position=projectionMatrix*viewMatrix*wp;
    }`;
  const FRAG = `
    precision highp float; varying vec4 vC; varying vec3 vN,vW,vL;
    #ifdef FX
    varying vec4 vFx;
    #endif
    #ifdef MAP
    varying vec2 vUv; uniform sampler2D uMap;
    #endif
    uniform float uPitch,uTime,uJit,uLSize,uLRange,uTexel,uFogY,uFogA,uHi; uniform vec3 uSun,uPaper; uniform sampler2D uSM; uniform mat4 uLM;
    float ign(vec2 p){return fract(52.9829189*fract(dot(p+uJit,vec2(.06711056,.00583715))));}
    float shadow(vec3 wp,vec3 n,float ndl){
      vec3 c=(uLM*vec4(wp+n*.025,1.)).xyz*.5+.5;
      if(c.x<.002||c.y<.002||c.x>.998||c.y>.998||c.z>.999||c.z<.001) return 1.;
      float a=ign(gl_FragCoord.xy)*6.2832, slope=min(sqrt(1.-ndl*ndl)/max(ndl,.12),3.);
      float search=.42/uLSize, sum=0., cnt=0.;
      for(int i=0;i<7;i++){ float f=(float(i)+.5)/7.; float r=sqrt(f)*search; float t=a+float(i)*2.39996; float d=texture2D(uSM,c.xy+vec2(cos(t),sin(t))*r).r; if(d<c.z-(.012+r*uLSize*slope)/uLRange){sum+=d;cnt+=1.;} }
      if(cnt<.5) return 1.;
      float gap=(c.z-sum/cnt)*uLRange; float R=clamp(gap*.055/uLSize,uTexel*1.2,.55/uLSize); float s=0.;
      float bz=c.z-(.012+R*uLSize*slope)/uLRange;
      for(int i=0;i<4;i++){ float t=a+float(i)*1.5708; s+=step(bz,texture2D(uSM,c.xy+vec2(cos(t),sin(t))*R).r); }
      if(cnt>6.5&&s<.5) return 0.; if(s>3.5&&cnt<1.5) return 1.;
      for(int i=0;i<8;i++){ float f=(float(i)+.5)/9.; float r=sqrt(f)*R; float t=a+float(i)*2.39996+1.; float d=texture2D(uSM,c.xy+vec2(cos(t),sin(t))*r).r; s+=step(c.z-(.012+r*uLSize*slope)/uLRange,d); }
      return s/12.;
    }
    void main(){
      vec3 N=normalize(vN);
      vec3 alb=pow(vC.rgb,vec3(2.2)); float al=vC.a;
      #ifdef MAP
      al=texture2D(uMap,vUv).a; if(al<.02) discard;
      #endif
      float ndl=dot(N,uSun), sh=0.; if(ndl>.0) sh=shadow(vW,N,ndl);
      #ifdef GROUND
        float far=smoothstep(95.,40.,length(vW.xz-vec2(16.,0.)));
        gl_FragColor=vec4(sqrt(mix(uPaper,uPaper*vec3(.5,.575,.6),(1.-sh)*far)),1.); return;
      #endif
      #ifdef FX
        float hatch=vFx.x;
        if(hatch>.5){
          vec3 an=abs(N); float u=an.y>.6?vL.x+vL.z:(an.x>.6?vL.z+vL.y:vL.x+vL.y);
          u*=uPitch; float w=fwidth(u); float t=abs(fract(u)-.5); float k=1.-smoothstep(.19-w*.6,.19+w*.6,t); k=mix(k,.4,smoothstep(.6,1.4,w));
          alb=mix(vec3(.96,.93,.88),vec3(1.,.105,.018),k);
        }
      #endif
      vec3 amb=mix(vec3(.40,.415,.41),vec3(.52,.565,.585),N.y*.5+.5);
      amb+=vec3(.06,.05,.035)*max(N.x,0.)+vec3(.075,.07,.06)*max(N.z,0.);
      vec3 c=alb*(amb+vec3(.86,.80,.71)*max(ndl,0.)*sh);
      #ifdef FX
        float e=vFx.y*2.; if(e>0.){ float b=vFx.z>0.?.55+.45*sin(uTime*(1.5+vFx.z*5.)+vFx.z*60.):1.; c=mix(c,alb*1.45+.04,clamp(e*b,0.,1.)); }
      #endif
      c=mix(c,c*vec3(1.05,.82,.7)+vec3(.05,.01,0.),uHi*.35);
      float fog=smoothstep(0.,9.,uFogY-vW.y)*uFogA; c=mix(c,uPaper,fog);
      #ifdef MAP
        gl_FragColor=vec4(sqrt(c),al*(1.-fog*.6));
      #else
        gl_FragColor=vec4(sqrt(min(c,vec3(1.))),al);
      #endif
    }`;
  const mats = {
    clay: new T.ShaderMaterial({ uniforms: withHi(), vertexShader: VERT, fragmentShader: FRAG, defines: { FX: 1 }, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    decal: new T.ShaderMaterial({ uniforms: withHi(), vertexShader: VERT, fragmentShader: FRAG, defines: { MAP: 1 }, transparent: true, depthWrite: false }),
    glass: new T.ShaderMaterial({ uniforms: withHi(), vertexShader: VERT, fragmentShader: `precision highp float; varying vec4 vC; varying vec3 vN,vW,vL; uniform float uFogY,uFogA; void main(){ float f=vN.y>.5?.7:(vN.z>.5?1.25:.9); float s=smoothstep(.0,.02,fract((vL.x+vL.y+vL.z)*.33)-.86); gl_FragColor=vec4(mix(vC.rgb,vec3(1.),.35+s*.5),(vC.a*f+s*.12)*(1.-smoothstep(0.,9.,uFogY-vW.y)*uFogA)); }`, transparent: true, depthWrite: false }),
    ground: new T.ShaderMaterial({ uniforms: withHi(), vertexShader: VERT, fragmentShader: FRAG, defines: { GROUND: 1 } }),
    line: new T.ShaderMaterial({
      uniforms: withHi(), transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aA; varying float vA,vO,vY; void main(){ vA=aA.x; vO=aA.y; vec4 w=modelMatrix*vec4(position,1.); vY=w.y; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `precision highp float; varying float vA,vO,vY; uniform float uLineK,uHi,uFogY,uFogA; void main(){ float f=1.-smoothstep(0.,9.,uFogY-vY)*uFogA; vec3 c=mix(vec3(.13,.19,.2),vec3(1.,.36,.16),max(vO,uHi*.8)); gl_FragColor=vec4(c,min(1.,vA*mix(uLineK,1.,vO))*f); }`
    }),
    depth: new T.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 aFx; uniform float uTime,uSway; void main(){ vec3 p=position; float w=aFx.w; if(w>0.){ float a=uTime*1.1+aFx.z*40.; p.x+=sin(a)*.05*w*uSway; p.z+=cos(a*.8+1.)*.035*w*uSway; } mat4 m=modelMatrix;
      #ifdef USE_INSTANCING
      m=modelMatrix*instanceMatrix;
      #endif
      gl_Position=projectionMatrix*viewMatrix*m*vec4(p,1.); }`, fragmentShader: `void main(){ gl_FragColor=vec4(1.); }`, side: T.DoubleSide })
  };

  /* ---------- 渲染管线 ---------- */
  class Pipe {
    constructor(canvas) {
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
      r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = true; const pc = new T.Color('#edf0eb'); r.setClearColor(new T.Color(Math.sqrt(pc.r), Math.sqrt(pc.g), Math.sqrt(pc.b)), 1);
      const S = this.S = 2048;
      this.sm = new T.WebGLRenderTarget(S, S, { depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
      this.sm.depthTexture = new T.DepthTexture(S, S, T.UnsignedShortType); U.uSM.value = this.sm.depthTexture; U.uTexel.value = 1 / S;
      this.lc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 160); this.lc.layers.set(0);
      this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const V = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
      this.uA = { tD: { value: null }, uV: { value: new T.Vector2() }, uPx: { value: new T.Vector2() }, uRange: { value: 1 }, uK: { value: 1 }, uJit: U.uJit };
      this.mA = new T.ShaderMaterial({
        uniforms: this.uA, depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D tD; uniform vec2 uV,uPx; uniform float uRange,uK,uJit;
        float Z(vec2 u){return texture2D(tD,u).r*uRange;} vec3 P(vec2 u){vec2 r=2./uPx; u=(floor(u*r)+.5)/r; return vec3((u-.5)*uV,-Z(u));}
        float ign(vec2 p){return fract(52.9829189*fract(dot(p+uJit,vec2(.06711056,.00583715))));}
        void main(){ float d=texture2D(tD,v).r; if(d>.85){gl_FragColor=vec4(1.,0.,0.,1.);return;} vec3 p=P(v);
          vec3 r=P(v+vec2(uPx.x,0.))-p,l=p-P(v-vec2(uPx.x,0.)),t=P(v+vec2(0.,uPx.y))-p,b=p-P(v-vec2(0.,uPx.y));
          vec3 dx=abs(r.z)<abs(l.z)?r:l, dy=abs(t.z)<abs(b.z)?t:b; vec3 n=normalize(cross(dx,dy)); float a=ign(gl_FragCoord.xy)*6.2832,o=0.;
          for(int i=0;i<9;i++){ float f=(float(i)+.5)/9.; float R=mix(.06,1.9,f*f)+.04; float g=a+float(i)*2.39996; vec3 q=P(v+vec2(cos(g),sin(g))*R/uV)-p; float dd=dot(q,q); o+=max(dot(q,n)-.03,0.)/(dd+.05)*sqrt(dd)*smoothstep(3.2,1.2,sqrt(dd)); }
          gl_FragColor=vec4(clamp(1.-o/9.*uK,0.,1.),d,0.,1.); }` });
      this.uB = { t: { value: null }, uD: { value: new T.Vector2() }, uRange: { value: 1 } };
      this.mB = new T.ShaderMaterial({ uniforms: this.uB, depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D t; uniform vec2 uD; uniform float uRange; void main(){ vec4 c=texture2D(t,v); float s=c.r,w=1.; for(int i=-3;i<=3;i++){ if(i==0) continue; vec4 q=texture2D(t,v+uD*float(i)); float k=exp(-float(i*i)*.12)*step(abs(q.g-c.g)*uRange,.35); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }` });
      this.vp = new T.Matrix4(); this.n = 0;
      this.uT = { tC: { value: null }, tA: { value: null }, tD: { value: null }, tH: { value: null }, uR: { value: new T.Vector2() }, uInv: { value: new T.Matrix4() }, uPrev: { value: new T.Matrix4() }, uA: { value: 1 } };
      /* 时间累积：抖动取样 + 重投影，静止时收敛成干净的软影与细线 */
      this.mT = new T.ShaderMaterial({ uniforms: this.uT, depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D tC,tA,tD,tH; uniform vec2 uR; uniform mat4 uInv,uPrev; uniform float uA;
        void main(){ vec3 c=texture2D(tC,v).rgb,lo=c,hi=c; vec2 p=1./uR;
          for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ if(x==0&&y==0) continue; vec3 q=texture2D(tC,v+vec2(float(x),float(y))*p).rgb; lo=min(lo,q); hi=max(hi,q); }
          float a=texture2D(tA,v).r; vec3 k=sqrt(mix(vec3(.30,.37,.40),vec3(1.),a)); c*=k;
          vec4 w=uInv*vec4(v*2.-1.,texture2D(tD,v).r*2.-1.,1.); vec4 q=uPrev*vec4(w.xyz/w.w,1.); vec2 u=q.xy/q.w*.5+.5;
          vec3 h=texture2D(tH,u).rgb; h=clamp(h,lo*k*.955-.004,hi*min(k*1.045,vec3(1.))+.004);
          float m=length((u-v)*uR), al=mix(.09,.2,clamp(m*.12,0.,1.)); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) al=1.; al=max(al,uA);
          gl_FragColor=vec4(mix(h,c,al),1.); }` });
      this.uC = { tC: { value: null }, uR: this.uT.uR };
      this.mC = new T.ShaderMaterial({ uniforms: this.uC, depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D tC; uniform vec2 uR;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){ vec3 c=texture2D(tC,v).rgb; vec2 p=1./uR; vec3 b=(texture2D(tC,v+vec2(p.x,0.)).rgb+texture2D(tC,v-vec2(p.x,0.)).rgb+texture2D(tC,v+vec2(0.,p.y)).rgb+texture2D(tC,v-vec2(0.,p.y)).rgb)*.25; c=clamp(c+(c-b)*.55,0.,1.); c*=c; vec3 s=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); s+=(h(gl_FragCoord.xy)-.5)*.012; gl_FragColor=vec4(s,1.); }` });
    }
    size(w, h, dpr) {
      this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
      const W = Math.max(2, Math.floor(w * dpr)), H = Math.max(2, Math.floor(h * dpr)), w2 = W >> 1, h2 = H >> 1;
      ['rt', 'a1', 'a2', 'ha', 'hb'].forEach(k => { if (this[k]) { if (this[k].depthTexture) this[k].depthTexture.dispose(); this[k].dispose(); } });
      this.rt = new T.WebGLRenderTarget(W, H, { depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); this.rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType);
      this.a1 = new T.WebGLRenderTarget(w2, h2, { type: T.HalfFloatType, format: T.RGFormat, depthBuffer: false }); this.a2 = this.a1.clone(); this.ha = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: false }); this.hb = this.ha.clone(); this.fresh = true; this.uT.uR.value.set(W, H);
      this.uA.uPx.value.set(1 / w2, 1 / h2); this.W = W; this.H = H; this.w2 = w2; this.h2 = h2;
    }
    pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
    render(scene, cam, focus, lsize, skipShadow, blend) {
      const lc = this.lc, r = this.r; const h = lsize / 2;
      if (!skipShadow) { lc.left = -h; lc.right = h; lc.top = h; lc.bottom = -h; lc.near = 0; lc.far = 160;
      lc.position.copy(focus).addScaledVector(SUN, 90); lc.lookAt(focus); lc.updateProjectionMatrix(); lc.updateMatrixWorld();
      U.uLM.value.multiplyMatrices(lc.projectionMatrix, lc.matrixWorldInverse); U.uLSize.value = lsize;
      scene.overrideMaterial = mats.depth; r.setRenderTarget(this.sm); r.render(scene, lc); scene.overrideMaterial = null; }
      const hal = (i, b) => { let f = 1, q = 0; while (i > 0) { f /= b; q += f * (i % b); i = Math.floor(i / b); } return q - .5; };
      const vw = cam.right - cam.left, vh = cam.top - cam.bottom, k = this.n++ % 16 + 1, jx = hal(k, 2) * vw / this.W, jy = hal(k, 3) * vh / this.H; U.uJit.value = (this.n % 16) * 5.588;
      this.uT.uPrev.value.copy(this.vp); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.uT.uInv.value.copy(this.vp).invert();
      cam.left += jx; cam.right += jx; cam.top += jy; cam.bottom += jy; cam.updateProjectionMatrix();
      r.setRenderTarget(this.rt); r.render(scene, cam);
      const range = cam.far - cam.near; this.uA.uRange.value = range; this.uB.uRange.value = range;
      this.uA.tD.value = this.rt.depthTexture; this.uA.uV.value.set(vw, vh); this.pass(this.mA, this.a1);
      this.uB.t.value = this.a1.texture; this.uB.uD.value.set(1 / this.w2, 0); this.pass(this.mB, this.a2);
      this.uB.t.value = this.a2.texture; this.uB.uD.value.set(0, 1 / this.h2); this.pass(this.mB, this.a1);
      const t = this.uT; t.tC.value = this.rt.texture; t.tA.value = this.a1.texture; t.tD.value = this.rt.depthTexture; t.tH.value = this.ha.texture; t.uA.value = this.fresh ? 1 : blend || 0; this.fresh = false; this.pass(this.mT, this.hb);
      this.uC.tC.value = this.hb.texture; this.pass(this.mC, null); const q = this.ha; this.ha = this.hb; this.hb = q;
    }
  }
  window.KIT = { T, C, FH, Bag, Pipe, mats, U, SUN, atlas, alloc, text, paintAtlas, rnd, rr, pick, reseed, NUM, HAN };
})();
