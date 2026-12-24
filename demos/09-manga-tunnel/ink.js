/* 墨线工具箱：几何拼装 → 单网格烘焙；网点着色；分镜"窗口"裁切；304 号机骨架 */
(function () {
  const T = window.THREE, { C, drawFace } = window.MANGA;
  T.ColorManagement.enabled = false;
  const G = { uT: { value: 0 }, uDot: { value: 6 }, uK: { value: 0 }, uRes: { value: new T.Vector2(1, 1) } };

  /* ---------- 几何 ---------- */
  const cache = {};
  const geo = (k, f) => cache[k] || (cache[k] = prep(f()));
  function prep(g) { // 按位置合并出平滑法线，用于外扩描边
    const p = g.attributes.position, n = g.attributes.normal, map = new Map(), sn = new Float32Array(p.count * 3), key = [];
    for (let i = 0; i < p.count; i++) {
      const k = Math.round(p.getX(i) * 2000) + ',' + Math.round(p.getY(i) * 2000) + ',' + Math.round(p.getZ(i) * 2000); key.push(k);
      let a = map.get(k); if (!a) map.set(k, a = [0, 0, 0, []]);
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      if (a[3].some(m => m[0] * nx + m[1] * ny + m[2] * nz > .98)) continue; a[3].push([nx, ny, nz]); a[0] += nx; a[1] += ny; a[2] += nz;
    }
    for (let i = 0; i < p.count; i++) { const a = map.get(key[i]), l = Math.hypot(a[0], a[1], a[2]) || 1; sn[i * 3] = a[0] / l; sn[i * 3 + 1] = a[1] / l; sn[i * 3 + 2] = a[2] / l; }
    g.setAttribute('aSn', new T.BufferAttribute(sn, 3)); return g;
  }
  const V = (a) => new T.Vector3(a[0], a[1], a[2]);
  const Prim = {
    box: (w, h, d, r) => geo(`b${w},${h},${d},${r}`, () => r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d)),
    sph: (r, q) => geo(`s${r},${q}`, () => new T.SphereGeometry(r, q || 18, Math.round((q || 18) * .7))),
    cyl: (a, b, h, q, open) => geo(`c${a},${b},${h},${q},${open}`, () => new T.CylinderGeometry(a, b, h, q || 20, 1, !!open)),
    cap: (r, h, q) => geo(`p${r},${h},${q}`, () => new T.CapsuleGeometry(r, h, 4, q || 10)),
    tor: (R, r, arc, q) => geo(`t${R},${r},${arc},${q}`, () => new T.TorusGeometry(R, r, 8, q || 24, arc || Math.PI * 2)),
    tube: (pts, r, seg) => prep(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V)), seg || 16, r, 8, false)),
    ext: (pts, d, bev) => prep(new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), { depth: d, bevelEnabled: !!bev, bevelSize: bev || 0, bevelThickness: bev || 0, bevelSegments: 1, steps: 1 })),
    lathe: (pts, q) => prep(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), q || 22))
  };
  const star = (n, R, r) => { const a = []; for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r : R, t = Math.PI / 2 + i * Math.PI / n; a.push([Math.cos(t) * q, Math.sin(t) * q]); } return a; };
  const BOLT = [[-.02, 0], [-.26, .42], [.06, .4], [-.1, .8], [.5, .3], [.16, .3], [.3, 0]];

  const _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3(), _p = new T.Vector3();
  function mat(p, r, s) {
    _p.set(...(p || [0, 0, 0])); _q.setFromEuler(_e.set(...(r || [0, 0, 0]))); s = s == null ? 1 : s; Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s);
    return new T.Matrix4().compose(_p, _q, _s);
  }
  class Bag { // 把很多小零件烘焙成一个网格：只要两次绘制（填色 + 描边）
    constructor() { this.items = []; this.m = new T.Matrix4(); }
    at(p, r, s, fn) { const o = this.m; this.m = o.clone().multiply(mat(p, r, s)); fn(this); this.m = o; return this; }
    atM(m, fn) { const o = this.m; this.m = o.clone().multiply(m); fn(this); this.m = o; return this; }
    add(g, c, p, r, s, o) { this.items.push({ g, c, m: this.m.clone().multiply(mat(p, r, s)), w: (o && o.wob) || [0, 0], l: o && o.line != null ? o.line : 1 }); return this; }
    build() {
      let nv = 0, ni = 0; this.items.forEach(({ g }) => { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; });
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), S = new Float32Array(nv * 3), K = new Float32Array(nv * 3), W = new Float32Array(nv * 3), I = new Uint32Array(ni);
      let v = 0, k = 0; const a = new T.Vector3(), nm = new T.Matrix3(), col = new T.Color();
      for (const { g, c, m, w, l } of this.items) {
        const p = g.attributes.position, n = g.attributes.normal, sn = g.attributes.aSn; nm.getNormalMatrix(m); col.set(c); const flip = m.determinant() < 0, v0 = v;
        for (let i = 0; i < p.count; i++, v++) {
          a.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, v * 3); a.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, v * 3);
          a.fromBufferAttribute(sn, i).applyMatrix3(nm).normalize().toArray(S, v * 3); K[v * 3] = col.r; K[v * 3 + 1] = col.g; K[v * 3 + 2] = col.b; W[v * 3] = w[0]; W[v * 3 + 1] = w[1]; W[v * 3 + 2] = l;
        }
        const cnt = g.index ? g.index.count : p.count; for (let i = 0; i < cnt; i += 3) { const x = j => v0 + (g.index ? g.index.getX(j) : j); I[k++] = x(i); I[k++] = x(flip ? i + 2 : i + 1); I[k++] = x(flip ? i + 1 : i + 2); }
      }
      const g = new T.BufferGeometry(); const A = (n, d) => g.setAttribute(n, new T.BufferAttribute(d, 3)); A('position', P); A('normal', N); A('aSn', S); A('color', K); A('aWob', W); g.setIndex(new T.BufferAttribute(I, 1)); return g;
    }
  }

  /* ---------- 着色器 ---------- */
  const PORTAL_V = `varying vec3 vW;`;
  const COMMON = `
    precision highp float; varying vec3 vW; uniform mat4 uInv; uniform vec3 uCl; uniform vec3 uE[6]; uniform float uOn,uDis,uDot,uT,uAll,uBd;
    float grid(vec2 fc){ vec2 p=mat2(.7071,-.7071,.7071,.7071)*fc/uDot; return length(fract(p)-.5); }
    float ht(float v){ if(v<=.015) return 0.; float r=sqrt(clamp(v,0.,1.))*.74, aa=.75/uDot; return smoothstep(r+aa,r-aa,grid(gl_FragCoord.xy)); }
    void portal(){
      if(uDis>0.){ if(uDis>=1.) discard; vec2 p=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(uDot*2.2); if(length(fract(p)-.5)<uDis*.76) discard; }
      if(uOn<.5) return; vec3 p=(uInv*vec4(vW,1.)).xyz; if(p.z>0.&&uAll<.5) return; if(uCl.z<0.||p.z>=uCl.z) discard;
      vec2 q=mix(uCl.xy,p.xy,uCl.z/(uCl.z-p.z)); float m=1e5; for(int i=0;i<6;i++) m=min(m,dot(uE[i].xy,q)+uE[i].z); if(m<uAll*uBd) discard; }`;
  const INK_V = `
    attribute vec3 aSn; attribute vec3 color; attribute vec3 aWob; varying vec3 vC; varying vec3 vN; varying vec3 vV; ${PORTAL_V} uniform float uT,uLine;
    void main(){ vec3 p=position; vec3 n=normal;
      #ifdef RIB
        float u=aWob.x; p.y+=sin(u*5.5-uT*9.)*.2*u; p.z+=cos(u*4.2-uT*7.)*.16*u;
      #else
        if(aWob.y>0.) p.y+=abs(sin(uT*4.6+aWob.x))*aWob.y; else if(aWob.y<0.) p.y+=sin(uT*1.6+aWob.x)*aWob.y;
      #endif
      vec4 mv=modelViewMatrix*vec4(p,1.); 
      #ifdef LINE
        float s=length(modelViewMatrix[0].xyz); float j=.78+.42*sin(dot(position,vec3(3.1,2.3,2.7))+floor(uT*7.)*1.9);
        mv.xyz+=normalize(normalMatrix*aSn)*uLine*s*j*aWob.z;
      #endif
      vC=color; vN=normalize(normalMatrix*n); vV=mv.xyz; vW=(mv.xyz-viewMatrix[3].xyz)*mat3(viewMatrix); gl_Position=projectionMatrix*mv; }`;
  const INK_F = `${COMMON} varying vec3 vC; varying vec3 vN; varying vec3 vV; uniform float uAmb;
    void main(){ portal();
      #ifdef LINE
        gl_FragColor=vec4(.063,.063,.063,1.);
      #else
      vec3 n=normalize(vN); float d=dot(n,normalize(vec3(-.45,.72,.55)))*.5+.5; vec3 c=vC; float lum=dot(c,vec3(.3,.59,.11));
      if(lum<.16){ float h=dot(n,normalize(vec3(-.42,.62,.66))); c=mix(c,vec3(.96,.95,.9),smoothstep(.955,.965,h)); c=mix(c,vec3(.96,.95,.9),ht(smoothstep(.84,1.,h)*.3)); }
      else { float s=smoothstep(.60+uAmb,.18,d); bool y=c.r>.9&&c.g>.7&&c.b<.45; bool w=c.b>.72; vec3 sh=y?vec3(.94,.42,.08):(w?vec3(.063):c*.18);
        c=mix(c,sh,ht(s*(w?.42:.8))); float h=dot(n,normalize(vec3(-.42,.62,.66))); if(!w) c=mix(c,vec3(1.,.99,.95),smoothstep(.975,.98,h)*.95); }
      gl_FragColor=vec4(c,1.);
      #endif
    }`;
  const TEX_V = `varying vec2 vU; ${PORTAL_V} void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FACE_F = `${COMMON} varying vec2 vU; uniform sampler2D map; void main(){ portal(); vec2 q=abs(vU-.5)*vec2(1.33,1.); vec2 k=max(q-vec2(.545,.38),0.); if(length(k)>.115) discard; gl_FragColor=vec4(texture2D(map,vU).rgb,1.); }`;
  const SFX_F = `${COMMON} varying vec2 vU; uniform sampler2D map; void main(){ portal(); vec4 c=texture2D(map,vU); if(c.a<.01) discard; gl_FragColor=c; }`;
  const GLASS_V = `varying vec3 vN; varying vec3 vV; ${PORTAL_V} void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=mv.xyz; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*mv; }`;
  const GLASS_F = `${COMMON} varying vec3 vN; varying vec3 vV; void main(){ portal(); vec3 n=normalize(vN); float f=1.-abs(dot(n,normalize(-vV))); float a=0.; vec3 c=vec3(.063); if(f>.74) a=1.; else { float h=dot(n,normalize(vec3(-.55,.6,.6))); if(h>.9&&h<.955){c=vec3(1.);a=1.;} else if(ht(f*.22)>.5){c=vec3(.137,.788,.839);a=1.;} } if(a<.5) discard; gl_FragColor=vec4(c,1.); }`;
  const BG_F = `${COMMON} varying vec2 vU; uniform vec2 uSz; uniform vec3 cA,cB,cC; uniform float uM,uS,uK; uniform vec2 uO;
    float h1(float n){ return fract(sin(n*127.1+uS*3.7)*43758.5453); }
    float rays(vec2 q,float N,float r0,float wd,float sd){ float r=length(q),a=atan(q.y,q.x)/6.28318+.5; float x=a*N,id=floor(x); float tk=floor(uT*9.); float rn=h1(id+sd), rj=h1(id+sd+tk*.37);
      float st=r0*(.55+rn*.9+rj*.12); float w=wd*(.25+rn*.75)*smoothstep(st,st*2.6+.4,r); float px=fwidth(q.x)+fwidth(q.y); float aa=N/(6.28318*max(r,.05))*px*.6; return smoothstep(w+aa,w-aa,abs(fract(x)-.5))*step(st,r); }
    void main(){ portal(); vec2 p=(vU-.5)*uSz; vec3 c=cA; 
      if(uM<.5){ c=mix(cA,cB,ht(smoothstep(4.5,-5.5,p.y+p.x*.25)*.85)); }
      else if(uM<1.5){ vec2 q=(p-uO)*vec2(.82,1.); float r=length(q); c=mix(cA,cC,ht(smoothstep(2.,9.,r)*.55)); c=mix(c,cB,max(rays(q,150.,3.1,.42,0.),rays(q,61.,3.9,.40,9.))); }
      else if(uM<2.5){ vec2 q=mat2(.985,-.174,.174,.985)*p; float y=q.y*3.4; float id=floor(y); float rn=h1(id); float x=q.x*.16+uT*(1.2+rn*2.4)+rn*17.; float n=fract(x); float len=.25+rn*.5; float w=.46*rn*smoothstep(0.,.12,n)*smoothstep(len,len*.2,n); float aa=fwidth(y); c=mix(cA,cC,ht(smoothstep(5.,-6.,p.y)*.6)); c=mix(c,cB,smoothstep(w+aa,w-aa,abs(fract(y)-.5))*step(.35,rn)); }
      else if(uM<3.5){ vec2 q=p-uO; float r=length(q),a=atan(q.y,q.x); float k=a/6.28318+.5; float N=22.; float id=floor(k*N); float f=abs(fract(k*N)-.5)*2.; float R=3.3+h1(id)*1.5+sin(uT*5.+id)*.08; float e=mix(R+1.4,R-.9,f); float aa=fwidth(r)*1.2; c=mix(cB,cC,ht(smoothstep(11.,3.,r)*.5)); c=mix(c,vec3(.063),smoothstep(e+.32+aa,e+.32,r)); c=mix(c,cA,smoothstep(e+aa,e,r)); }
      else if(uM<4.5){ c=mix(cA,cB,ht(smoothstep(3.5,-4.5,p.y)*.7)); vec2 g=floor(p*1.1); vec2 f=fract(p*1.1)-.5; float h=h1(g.x*7.+g.y*31.); float s=(.5+.5*sin(uT*3.+h*40.))*.16*step(.8,h); vec2 o=vec2(h1(h*99.),h1(h*55.))*.5-.25; vec2 z=abs(f-o); if(p.y>-1.5&&(z.x+z.y+min(z.x,z.y)*4.)<s) c=cC; }
      else { vec2 q=p-uO; c=mix(cA,cB,ht(.10+.5*smoothstep(1.,9.,length(q)))); }
      gl_FragColor=vec4(c,1.); }`;
  const RING_V = `${PORTAL_V} void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const RING_F = `${COMMON} uniform vec3 uC; void main(){ portal(); vec3 c=uC; if(uC.r>.5) c=mix(c,vec3(.063),ht(.14)); gl_FragColor=vec4(c,1.); }`;

  const boxG = new T.PlaneGeometry(1, 1);
  const faceG = (() => { const g = new T.PlaneGeometry(1.79, 1.34, 16, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .895, y = p.getY(i) / .67; p.setZ(i, .13 * (1 - x * x) * (1 - y * y)); } return g; })();

  const redraws = []; // 字体到位后重画所有文字贴图
  function sfxTexture(txt, o) {
    const cv = document.createElement('canvas'), n = [...txt].length, fs = 190; cv.width = Math.min(1024, Math.round(fs * n * .98 + 120)); cv.height = 320; const x = cv.getContext('2d');
    const tex = new T.CanvasTexture(cv); tex.anisotropy = 4;
    const draw = () => {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const chars = [...txt], step = (cv.width - 120) / n;
      [[46, C.ink, 9], [24, o.edge || '#fff', 0], [0, o.color || C.red, 0]].forEach(([lw, c, off]) => chars.forEach((ch, i) => {
        const r = Math.sin(i * 12.9 + n * 3) * .5; x.save(); x.translate(60 + step * (i + .5) + off, 160 + r * 26 + off); x.rotate(r * .24); x.transform(1, 0, -.16, 1, 0, 0);
        const k = 1 + (o.grow || 0) * (i / Math.max(1, n - 1) - .5) + r * .12; x.scale(k * (o.wide || 1), k); x.font = `${o.w || 400} ${/[！？!?…—]/.test(ch) ? fs * .9 : fs}px "${o.font || 'ZCOOL KuaiLe'}","Smiley Sans","Noto Sans SC",sans-serif`;
        if (lw) { x.lineWidth = lw; x.strokeStyle = c; x.strokeText(ch, 0, 0); } else { x.fillStyle = c; x.fillText(ch, 0, 0); if (o.heavy !== false) { x.lineWidth = 7; x.strokeStyle = c; x.strokeText(ch, 0, 0); } }
        x.restore();
      })); tex.needsUpdate = true;
    };
    draw(); redraws.push(draw); return { tex, w: cv.width / 320, h: 1 };
  }

  /* ---------- 分镜格 ---------- */
  class Panel {
    constructor(parent) {
      this.u = { uInv: { value: new T.Matrix4() }, uCl: { value: new T.Vector3() }, uE: { value: Array.from({ length: 6 }, () => new T.Vector3(0, 0, 1e5)) }, uOn: { value: 1 }, uDis: { value: 0 }, uT: G.uT, uDot: G.uDot, uAll: { value: 0 }, uBd: { value: 0 } };
      this.group = new T.Group(); this.content = new T.Group(); this.group.add(this.content); parent.add(this.group); this.mascots = []; this.sfxs = [];
      const M = (v, f, u, x) => new T.ShaderMaterial(Object.assign({ vertexShader: v, fragmentShader: f, uniforms: Object.assign({}, this.u, u || {}) }, x || {})); this.M = M;
      this.fill = M(INK_V, INK_F, { uLine: { value: 0 }, uAmb: { value: 0 } }); this.line = M(INK_V, INK_F, { uLine: { value: .05 }, uAmb: { value: 0 } }, { side: T.BackSide, defines: { LINE: 1 } });
      this.rib = M(INK_V, INK_F, { uLine: { value: 0 }, uAmb: { value: 0 } }, { defines: { RIB: 1 } }); this.ribL = M(INK_V, INK_F, { uLine: { value: .05 }, uAmb: { value: 0 } }, { side: T.BackSide, defines: { RIB: 1, LINE: 1 } });
      const all = { uAll: { value: 1 } }; this.fillIn = M(INK_V, INK_F, Object.assign({ uLine: { value: 0 }, uAmb: { value: 0 } }, all)); this.lineIn = M(INK_V, INK_F, Object.assign({ uLine: { value: .05 }, uAmb: { value: 0 } }, all), { side: T.BackSide, defines: { LINE: 1 } });
      const off = { uOn: { value: 0 } };
      this.ring = new T.Mesh(new T.BufferGeometry(), M(RING_V, RING_F, Object.assign({ uC: { value: new T.Color(C.ink) } }, off), { side: T.DoubleSide })); this.ring.frustumCulled = false;
      this.back = new T.Mesh(new T.BufferGeometry(), M(RING_V, RING_F, Object.assign({ uC: { value: new T.Color(C.paper) } }, off), { side: T.BackSide })); this.back.frustumCulled = false;
      this.group.add(this.ring, this.back);
    }
    free() { this.u.uOn.value = 0; this.ring.visible = this.back.visible = false; return this; }
    setPoly(pts, b, depth) { this.u.uBd.value = b;
      let ar = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar < 0) pts = pts.slice().reverse();
      const n = pts.length, E = []; for (let i = 0; i < 6; i++) { if (i >= n) { this.u.uE.value[i].set(0, 0, 1e5); continue; } const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, a = -dy / l, c = dx / l; const e = [a, c, -(a * p[0] + c * p[1])]; E.push(e); this.u.uE.value[i].set(...e); }
      const inset = d => pts.map((_, i) => { const a = E[(i + n - 1) % n], c = E[i], k = a[0] * c[1] - a[1] * c[0], ra = d - a[2], rc = d - c[2]; return [(ra * c[1] - a[1] * rc) / k, (a[0] * rc - ra * c[0]) / k]; });
      const o = inset(-b * .12), q = inset(b), z = -(depth == null ? .3 : depth), P = [], tri = (...v) => v.forEach(w => P.push(...w));
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = [...o[i], .01], B = [...o[j], .01], c = [...q[j], .01], D = [...q[i], .01], A2 = [...o[i], z], B2 = [...o[j], z], c2 = [...q[j], z], D2 = [...q[i], z]; tri(A, B, c, A, c, D, A2, B2, B, A2, B, A, D, c, c2, D, c2, D2); }
      this.ring.geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const K = []; for (let i = 1; i < n - 1; i++) [o[0], o[i], o[i + 1]].forEach(v => K.push(v[0], v[1], z)); this.back.geometry.setAttribute('position', new T.Float32BufferAttribute(K, 3));
      this.pts = pts; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); this.box = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }; return this;
    }
    bg(mode, a, b, c, o) {
      o = o || {}; const s = o.size || [46, 34]; const m = new T.Mesh(boxG, this.M(TEX_V, BG_F, { uM: { value: mode }, cA: { value: new T.Color(a) }, cB: { value: new T.Color(b) }, cC: { value: new T.Color(c || b) }, uS: { value: o.seed || Math.random() * 9 }, uO: { value: new T.Vector2(...(o.o || [0, 0])) }, uSz: { value: new T.Vector2(...s) }, uK: G.uK }));
      m.scale.set(s[0], s[1], 1); m.position.set(0, 0, o.z || -5); m.renderOrder = 2; this.content.add(m); this.bgm = m; return m;
    }
    mesh(bag, parent, o) {
      const g = bag.build ? bag.build() : bag, r = new T.Group(), rib = o && o.rib, inn = o && o.in; const a = new T.Mesh(g, rib ? this.rib : inn ? this.fillIn : this.fill), b = new T.Mesh(g, rib ? this.ribL : inn ? this.lineIn : this.line); a.frustumCulled = b.frustumCulled = false; b.renderOrder = 1; r.add(a, b); (parent || this.content).add(r); return r;
    }
    props(fn, parent) { const b = new Bag(); fn(b); return this.mesh(b, parent); }
    inside(fn) { const b = new Bag(); fn(b); return this.mesh(b, null, { in: 1 }); }
    glass(g, p, s) { const m = new T.Mesh(g, this.M(GLASS_V, GLASS_F, {}, { side: T.DoubleSide })); m.position.set(...p); if (s) m.scale.setScalar(s); m.frustumCulled = false; this.content.add(m); return m; }
    sfx(txt, o) { // o: p,s,rot,color,edge,font
      const t = sfxTexture(txt, o), m = new T.Mesh(boxG, this.M(TEX_V, SFX_F, { map: { value: t.tex }, uOn: { value: 0 } }, { transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 20;
      const k = o.s || 1.6; m.position.set(...(o.p || [0, 0, 1])); m.rotation.set(o.rx || 0, o.ry || 0, o.rot || 0); m.userData = { sx: k * t.w, sy: k, rot: o.rot || 0, ph: Math.random() * 6, d: o.d || 0 }; m.scale.set(k * t.w, k, 1); this.content.add(m); this.sfxs.push(m); return m;
    }
    mascot(o) { const m = new Mascot(this, o); this.mascots.push(m); return m; }
    sync(camPos) { this.group.updateMatrixWorld(true); this.u.uInv.value.copy(this.group.matrixWorld).invert(); this.u.uCl.value.copy(camPos).applyMatrix4(this.u.uInv.value); }
    pop(v, t, still) { this.sfxs.forEach(m => { const u = m.userData, k = Math.max(.001, v) * (still ? 1 : 1 + Math.sin(t * 9 + u.ph) * .025); m.scale.set(u.sx * k, u.sy * k, 1); m.rotation.z = u.rot + (1 - v) * .8 + (still ? 0 : Math.sin(t * 11 + u.ph) * .012); }); }
  }

  /* ---------- 304 号机 ---------- */
  function hand(b, kind) { // 手腕在原点，指向 +Y，掌心朝 +Z
    const W = C.white, B = Prim; b.add(B.cyl(.3, .36, .24, 14), W, [0, .06, 0]); b.add(B.tor(.335, .05, 0, 18), C.red, [0, 0, 0], [Math.PI / 2, 0, 0]);
    if (kind === 'open') {
      b.add(B.box(.66, .6, .36, .16), W, [0, .46, 0]);
      [-.24, 0, .24].forEach((x, i) => b.add(B.cap(.125, .34), W, [x * 1.35, .96 - Math.abs(x) * .3, .02], [0, 0, -x * 1.3]));
      b.add(B.cap(.12, .28), W, [-.46, .5, .06], [0, 0, 1.05]);
    } else {
      b.add(B.box(.84, .66, .6, .2), W, [0, .45, -.04]);
      for (let i = 0; i < 4; i++) b.add(B.box(.24, .52, .56, .11), W, [-.345 + i * .23, .68 - Math.abs(i - 1.4) * .03, .1], [.1, 0, 0]);
      if (kind === 'thumb') b.add(B.cap(.13, .34), W, [-.42, .56, .1], [0, 0, 1.25]);
      else if (kind === 'point') { b.add(B.cap(.135, .56), W, [-.33, 1.14, .08]); b.add(B.cap(.12, .3), W, [-.5, .5, .2], [0, 0, .75]); }
      else b.add(B.cap(.12, .36), W, [-.06, .3, .42], [0, 0, 1.35]);
    }
  }
  function shoe(b) {
    b.add(Prim.cyl(.21, .25, .2, 14), C.white, [0, .16, -.08]); b.add(Prim.box(.62, .44, .98, .2), C.red, [0, -.1, .14]); b.add(Prim.box(.7, .16, 1.1, .07), C.white, [0, -.34, .16]); [-.3, 0, .3].forEach(z => b.add(Prim.box(.54, .05, .13, 0), C.ink, [0, -.42, .16 + z], null, null, { line: 0 })); b.add(Prim.sph(.24, 12), C.white, [0, -.14, .52], null, [1.1, .7, .7]);
    [0, .17].forEach(z => b.add(Prim.box(.34, .06, .07, .02), C.white, [0, .13 - z * .1, .1 + z], null, null, { line: .5 }));
  }
  const LEGS = {
    stand: [{ k: [-.62, -1.75, .05], f: [-.62, -2.25, .1], r: [0, -.25, 0] }, { k: [.62, -1.75, .05], f: [.62, -2.25, .1], r: [0, .25, 0] }],
    jump: [{ k: [-.95, -1.55, 1.0], f: [-.95, -2.25, .55], r: [.35, -.3, .1] }, { k: [.95, -1.75, -.1], f: [1.5, -2.15, -.7], r: [1.0, .5, .3] }],
    run: [{ k: [-.7, -1.6, 1.0], f: [-.7, -2.25, 1.25], r: [-.35, 0, 0] }, { k: [.6, -1.7, -.3], f: [.7, -1.75, -1.2], r: [1.35, 0, 0] }],
    sit: [{ k: [-.7, -1.2, .9], f: [-.85, -1.25, 1.55], r: [-1.2, -.35, 0] }, { k: [.7, -1.2, .9], f: [.85, -1.25, 1.55], r: [-1.2, .35, 0] }],
    kick: [{ k: [-.7, -1.6, .6], f: [-1.0, -1.95, 1.0], r: [-.7, -.3, .1] }, { k: [.7, -1.5, .8], f: [1.1, -1.5, 1.5], r: [-1.1, .4, 0] }],
    wide: [{ k: [-.9, -1.7, .1], f: [-1.2, -2.25, .15], r: [0, -.5, 0] }, { k: [.9, -1.7, .1], f: [1.2, -2.25, .15], r: [0, .5, 0] }]
  };
  class Mascot {
    constructor(P, o) {
      this.o = o; this.g = new T.Group(); this.sq = new T.Group(); this.g.add(this.sq); (o.parent || P.content).add(this.g); this.g.position.set(...(o.p || [0, 0, 0])); this.g.rotation.set(...(o.r || [0, 0, 0])); this.g.scale.setScalar(o.s || 1);
      this.base = { p: this.g.position.clone(), r: this.g.rotation.clone(), s: o.s || 1 }; this.ph = Math.random() * 9;
      const B = Prim, b = new Bag();
      // 机身
      b.add(B.box(2.36, 2.62, 1.62, .2), C.white, [0, 0, 0]);
      b.add(B.box(2.06, 1.6, .26, .16), C.ink, [0, .37, .76]);
      b.add(B.box(2.5, .34, 1.76, .16), C.red, [0, -.56, 0]);
      [-.8, -1.06].forEach((y, i) => { b.add(B.box(1.2, .19, .1, .04), i ? C.ink : '#D9D3C1', [-.38, y - .02, .8], null, null, { line: .6 }); b.add(B.box(.34, .06, .08, .02), i ? C.yel : C.ink, [-.7, y - .02, .87], null, null, { line: .2 }); });
      [[.5, C.cyan], [.72, C.yel], [.94, C.red]].forEach(([x, c]) => b.add(B.sph(.075, 10), c, [x, -.86, .82], null, null, { line: .6 }));
      for (let i = 0; i < 3; i++) b.add(B.box(.42, .045, .06, 0), C.ink, [.72, -1.02 - i * .085, .81], null, null, { line: 0 });
      // 侧面散热孔、背后机箱
      [-1, 1].forEach(s => { b.add(B.cyl(.42, .42, .26, 20), C.red, [s * 1.24, .42, 0], [0, 0, Math.PI / 2]); b.add(B.cyl(.25, .25, .3, 16), C.white, [s * 1.26, .42, 0], [0, 0, Math.PI / 2]); b.add(B.sph(.1, 10), C.ink, [s * 1.42, .42, 0], null, null, { line: 0 }); });
      // 创可贴：救回来的时候就有
      b.at([-1.0, 1.12, .92], [0, 0, 0], 1, b => { b.add(B.box(.62, .2, .07, .03), '#F2A878', [0, 0, 0], [0, 0, .75], null, { line: .7 }); b.add(B.box(.62, .2, .07, .03), '#F2A878', [0, 0, .04], [0, 0, -.75], null, { line: .7 }); });
      // 闪电呆毛
      b.at([-.18, 1.26, .1], [0, .15, .12], 1.25, b => b.add(B.ext(BOLT, .14, .03), C.yel, [0, 0, -.07]));
      const taper = b.build(), tp = taper.attributes.position; for (let i = 0; i < tp.count; i++) { const y = tp.getY(i); tp.setX(i, tp.getX(i) * (1 + .055 * y)); }
      this.body = P.mesh(taper, this.sq);
      // 围巾
      const rb = new Bag(); this.scarf = new T.Group(); this.scarf.position.set(...(o.scarfAt || [.95, -.56, .5])); this.scarf.rotation.set(...(o.scarf || [0, -.5, -.35])); this.sq.add(this.scarf);
      [[1.9, .42, 0, 0], [1.45, .36, -.2, -.45]].forEach(([L, h, y, rz], k) => { const g = new T.BoxGeometry(L, h, .07, 18, 1, 1); g.translate(L / 2, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + p.getX(i) / L * .5)); prep(g); rb.add(g, C.red, [0, y, k * .12], [0, 0, rz]); });
      const rg = rb.build(), rw = rg.attributes.aWob, rp = rg.attributes.position; for (let i = 0; i < rw.count; i++) rw.setX(i, Math.min(1, rp.getX(i) / 1.9)); P.mesh(rg, this.scarf, { rib: 1 });
      P.mesh(new Bag().add(B.box(.34, .42, .3, .12), C.red, [0, 0, .02]), this.scarf);
      // 脸
      const cv = document.createElement('canvas'); cv.width = 448; cv.height = 336; this.ctx = cv.getContext('2d'); this.tex = new T.CanvasTexture(cv); this.tex.anisotropy = 4;
      this.face = new T.Mesh(faceG, P.M(TEX_V, FACE_F, { map: { value: this.tex } })); this.face.position.set(0, .38, .9); this.face.frustumCulled = false; this.sq.add(this.face);
      this.expr = o.expr || 'idle'; this.look = [0, 0]; this.next = 1 + Math.random() * 3; this.last = -1; this.paint(0, 0);
      // 手脚
      this.armL = this.arm(P, -1, o.L || { to: [-1.9, -1.1, .4] }); this.armR = this.arm(P, 1, o.R || { to: [1.9, -1.1, .4] });
      const L = o.legs === null ? null : (Array.isArray(o.legs) ? o.legs : LEGS[o.legs || 'stand']); if (L) { const lb = new Bag(); L.forEach((l, i) => { const h = [i ? .5 : -.5, -1.2, 0]; lb.add(B.tube([h, l.k, [l.f[0], l.f[1] + .1, l.f[2]]], .13), C.ink, null, null, null, { line: .4 }); lb.at(l.f, l.r, 1.02, shoe); }); this.legs = P.mesh(lb, this.sq); }
    }
    arm(P, side, a) { // a: to 手腕位置 / mid / hand / dir / roll / s
      const sh = new T.Vector3(side * 1.12, -.5, .15), to = V(a.to).sub(sh), g = new T.Group(); g.position.copy(sh); this.sq.add(g);
      const mid = a.mid ? V(a.mid).sub(sh) : to.clone().multiplyScalar(.5).add(new T.Vector3(side * .22, -.3, .08)), b = new Bag();
      b.add(Prim.tube([[0, 0, 0], mid.toArray(), to.toArray()], .13, 18), C.ink, null, null, null, { line: .4 }); b.add(Prim.sph(.2, 12), C.ink, null, null, null, { line: .3 });
      const y = a.dir ? V(a.dir).normalize() : to.clone().sub(mid).normalize(); let z = a.palm ? V(a.palm) : new T.Vector3(0, 0, 1); z.sub(y.clone().multiplyScalar(z.dot(y))); if (z.lengthSq() < .01) z.set(0, -1, 0).sub(y.clone().multiplyScalar(-y.y)); z.normalize(); const x = y.clone().cross(z);
      const m = new T.Matrix4().makeBasis(x, y, z).setPosition(to); if (a.roll) m.multiply(new T.Matrix4().makeRotationY(a.roll)); const k = a.s || 1; m.multiply(new T.Matrix4().makeScale(a.mir ? -k : k, k, k)); b.atM(m, b => { hand(b, a.hand || 'fist'); if (a.hold) a.hold(b); }); P.mesh(b, g); return g;
    }
    set(e) { if (e !== this.expr) { this.expr = e; this.last = -1; this.boing = 1; } }
    paint(t, blink) { drawFace(this.ctx, 448, 336, this.expr, { lx: this.look[0], ly: this.look[1], blink, t }); this.tex.needsUpdate = true; }
    update(t, dt, look, still) {
      const o = this.o; if (still) { if (this.last < 0) { this.paint(.4, 0); this.last = 1; } return; }
      const k = 1 - Math.exp(-dt * 7); this.look[0] += (look[0] - this.look[0]) * k; this.look[1] += (look[1] - this.look[1]) * k;
      this.next -= dt; const bl = this.next < .13 ? 1 : 0; if (this.next < 0) this.next = 1.6 + Math.random() * 3.4; const f = Math.floor(t * 14); if (f !== this.last) { this.last = f; this.paint(t, bl); } // 一拍二：14fps 的手绘感
      this.boing = (this.boing || 0) * Math.exp(-dt * 5); const w = Math.sin(t * (o.rate || 2.6) + this.ph), q = 1 + w * .012 * (o.breath || 1) + Math.sin(this.boing * 14) * this.boing * .16;
      this.sq.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); this.sq.position.y = -2.3 * (1 - q) + (o.hover ? Math.sin(t * 2 + this.ph) * o.hover : 0);
      if (o.tilt !== 0) { this.sq.rotation.y += (look[0] * (o.tilt || .22) - this.sq.rotation.y) * k; this.sq.rotation.x += (-look[1] * .12 - this.sq.rotation.x) * k; }
      if (o.wave) { const a = o.wave === 'L' ? this.armL : this.armR; a.rotation.z = Math.sin(t * 6.5) * .22; } else if (o.swing) { this.armL.rotation.z = Math.sin(t * o.swing) * .09; this.armR.rotation.z = -Math.sin(t * o.swing + .6) * .09; }
    }
  }

  window.INK = { T, G, Prim, Bag, Panel, Mascot, hand, shoe, star, BOLT, redraws, mat, boxG, COMMON, TEX_V };
})();
