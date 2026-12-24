/* 机房夜班 · 图形底座：共享着色器、几何拼装、走廊、地面反射、后处理 */
(function () {
  'use strict';
  const NS = (window.NS = window.NS || {});
  const T = window.THREE;
  if (!T) return;
  const NL = (NS.NL = 6);
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  const V4 = (x, y, z, w) => new T.Vector4(x, y, z, w);
  const lin = (hex, k = 1) => { const c = new T.Color(hex); return V3(c.r * k, c.g * k, c.b * k); };
  NS.lin = lin;
  let seed = 304;
  const rnd = (NS.rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; });
  NS.PAL = { G: '#B6FF3B', A: '#FFB000', R: '#FF4B3E', W: '#E4F2D0', K: '#060807' };

  /* 走廊尺寸（米） */
  const DIM = (NS.DIM = { half: 1.8, top: 2.95, z0: 6.5, z1: -46, pitch: 0.7 });

  /* ---------- 共享 uniform ---------- */
  const U = (NS.U = {
    uTime: { value: 0 }, uLP: { value: [] }, uLC: { value: [] }, uLN: { value: [] },
    uLM: { value: null }, uNoise: { value: null }, uFront: { value: 999 }, uRefl: { value: 0 }, uAll: { value: 1 },
    uRed: { value: 0 }, uAmb: { value: 1 }
  });
  for (let i = 0; i < NL; i++) { U.uLP.value.push(V4(0, 0, 0, 0)); U.uLC.value.push(V3(0, 0, 0)); U.uLN.value.push(V4(0, 0, 1, 1)); }

  /* 公共 GLSL：直接光、体积散射、雾 */
  const COMMON = (NS.COMMON = `
  #define NL ${NL}
  uniform float uTime,uFront,uRefl,uAll,uAmb;
  uniform vec4 uLP[NL]; uniform vec3 uLC[NL]; uniform vec4 uLN[NL];
  uniform sampler2D uLM,uNoise;
  float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
  float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float alive(float z){return uAll*smoothstep(uFront+.25,uFront-.25,z);}
  vec3 lm(float x,float z,float lod){return textureLod(uLM,vec2((x+1.8)/3.6,(${DIM.z0.toFixed(1)}-z)/${(DIM.z0 - DIM.z1).toFixed(1)}),lod).rgb*alive(z);}
  float at(float x){float a=abs(x);float r=a>1.?1.5708-a/(a*a+.28):a/(1.+.28*a*a);return x<0.?-r:r;}
  void direct(vec3 P,vec3 N,vec3 V,float gloss,out vec3 D,out vec3 S){
    D=vec3(0.);S=vec3(0.);
    for(int i=0;i<NL;i++){
      if(uLC[i].x+uLC[i].y<=0.) break;
      vec3 L=uLP[i].xyz-P;float d2=dot(L,L);L*=inversesqrt(d2);
      float lb=max(dot(-L,uLN[i].xyz),0.)+.015; float lobe=uLN[i].w==1.?lb:pow(lb,uLN[i].w);
      vec3 c=uLC[i]*(lobe/(d2+uLP[i].w));
      D+=c*max(dot(N,L)*.85+.15,0.);
      S+=c*pow(max(dot(N,normalize(L+V)),0.),gloss);
    }
  }
  vec3 airlight(vec3 ro,vec3 rd,float t){
    vec3 s=vec3(0.);
    for(int i=0;i<NL;i++){
      if(uLC[i].x+uLC[i].y<=0.) break;
      vec3 q=ro-uLP[i].xyz;float b=dot(rd,q);
      float h=inversesqrt(max(dot(q,q)+.06-b*b,.004));
      s+=uLC[i]*h*(at((t+b)*h)-at(b*h))*smoothstep(.9,3.2,length(q));
    }
    return s;
  }
  #ifdef VLIT
  varying vec3 vAir,vD,vS;
  #endif
  vec3 fogged(vec3 col,vec3 P,float air){
    vec3 rd=P-cameraPosition;float t=length(rd);rd/=t;
    float e=exp(-t*.052);
    float g=smoothstep(uFront+3.,uFront-7.,P.z)*uAll;
    vec3 fc=vec3(.0062,.0108,.0058)*(.25+.75*g);
    col=col*e+fc*(1.-e);
    #ifdef VLIT
    col+=vAir*air;
    #else
    if(uRefl<.5) col+=airlight(cameraPosition,rd,t)*.0019*air;
    #endif
    return col;
  }`);
  const shared = (o) => Object.assign({}, U, o);

  /* ---------- 几何拼装器 ---------- */
  class Builder {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.g = []; }
    tri(a, b, c, na, nb, nc, ua, ub, uc, col, ga, gb, gc) {
      const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
      const cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x;
      const flip = cx * (na[0] + nb[0] + nc[0]) + cy * (na[1] + nb[1] + nc[1]) + cz * (na[2] + nb[2] + nc[2]) < 0;
      const L = flip ? [[a, na, ua, ga], [c, nc, uc, gc], [b, nb, ub, gb]] : [[a, na, ua, ga], [b, nb, ub, gb], [c, nc, uc, gc]];
      for (const [p, n, u, g] of L) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u[0], u[1]); this.c.push(col[0], col[1], col[2]); this.g.push(g || 0); }
    }
    quad(a, b, c, d, n, col, uv, g) {
      const u = uv || NS.WHITE; const U4 = [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]];
      this.tri(a, b, c, n, n, n, U4[0], U4[1], U4[2], col, g, g, g); this.tri(a, c, d, n, n, n, U4[0], U4[2], U4[3], col, g, g, g);
    }
    /* uv: 只贴在 +z 面；faces 默认去掉背面 */
    box(x, y, z, w, h, d, col, uv, faces = 'flrtb', g = 0) {
      const X0 = x - w / 2, X1 = x + w / 2, Y0 = y - h / 2, Y1 = y + h / 2, Z0 = z - d / 2, Z1 = z + d / 2;
      if (faces.includes('f')) this.quad([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1], [0, 0, 1], col, uv, g);
      if (faces.includes('l')) this.quad([X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0], [-1, 0, 0], col, null, g);
      if (faces.includes('r')) this.quad([X1, Y0, Z0], [X1, Y0, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [1, 0, 0], col, null, g);
      if (faces.includes('t')) this.quad([X0, Y1, Z0], [X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [0, 1, 0], col, null, g);
      if (faces.includes('b')) this.quad([X0, Y0, Z0], [X0, Y0, Z1], [X1, Y0, Z1], [X1, Y0, Z0], [0, -1, 0], col, null, g);
      if (faces.includes('k')) this.quad([X0, Y0, Z0], [X1, Y0, Z0], [X1, Y1, Z0], [X0, Y1, Z0], [0, 0, -1], col, null, g);
      return this;
    }
    tube(pts, r, col, sides = 5) {
      const P = pts.map((p) => V3(...p)); let prev = null;
      for (let i = 0; i < P.length; i++) {
        const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
        const up = Math.abs(t.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0);
        const a = V3().crossVectors(t, up).normalize(), b = V3().crossVectors(t, a);
        const ring = [];
        for (let k = 0; k <= sides; k++) { const f = (k / sides) * 6.2832; const n = a.clone().multiplyScalar(Math.cos(f)).addScaledVector(b, Math.sin(f)); ring.push([P[i].clone().addScaledVector(n, r).toArray(), n.toArray()]); }
        if (prev) for (let k = 0; k < sides; k++) {
          const w = [NS.WHITE[0], NS.WHITE[1]];
          this.tri(prev[k][0], ring[k][0], ring[k + 1][0], prev[k][1], ring[k][1], ring[k + 1][1], w, w, w, col);
          this.tri(prev[k][0], ring[k + 1][0], prev[k + 1][0], prev[k][1], ring[k + 1][1], prev[k + 1][1], w, w, w, col);
        }
        prev = ring;
      }
      return this;
    }
    /* 圆角矩形环放样：rings=[{w,h,r,z,g}] */
    loft(rings, col, seg = 5, cx = 0, cy = 0) {
      const mk = (R) => { const out = [], r = Math.min(R.r, R.w / 2, R.h / 2);
        [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i <= seg; i++) { const f = (q + i / seg) * Math.PI / 2, c = Math.cos(f), s = Math.sin(f); out.push([cx + sx * (R.w / 2 - r) + c * r, cy + sy * (R.h / 2 - r) + s * r, R.z, c, s]); } }); return out; };
      const w = [NS.WHITE[0], NS.WHITE[1]];
      for (let i = 0; i + 1 < rings.length; i++) {
        const A = mk(rings[i]), B = mk(rings[i + 1]), ga = rings[i].g || 0, gb = rings[i + 1].g || 0, C = rings[i + 1].col || col;
        const nrm = (a, b) => { const off = (b[0] - a[0]) * a[3] + (b[1] - a[1]) * a[4], dz = b[2] - a[2], l = Math.hypot(off, dz) || 1; return [(a[3] * -dz) / l, (a[4] * -dz) / l, off / l]; };
        for (let k = 0; k < A.length; k++) { const j = (k + 1) % A.length; const n0 = nrm(A[k], B[k]), n1 = nrm(A[j], B[j]);
          this.tri(A[k], B[k], B[j], n0, n0, n1, w, w, w, C, ga, gb, gb); this.tri(A[k], B[j], A[j], n0, n1, n1, w, w, w, C, ga, gb, ga); }
      }
      return this;
    }
    cyl(x, y, z, r, h, col, axis = 'z', sides = 14, g = 0, cap = true) {
      const m = (c, s, t) => axis === 'z' ? [x + c, y + s, z + t] : axis === 'y' ? [x + c, y + t, z + s] : [x + t, y + c, z + s];
      const d = (c, s, t) => axis === 'z' ? [c, s, t] : axis === 'y' ? [c, t, s] : [t, c, s];
      const w = [NS.WHITE[0], NS.WHITE[1]];
      for (let k = 0; k < sides; k++) { const f0 = k / sides * 6.2832, f1 = (k + 1) / sides * 6.2832; const c0 = Math.cos(f0), s0 = Math.sin(f0), c1 = Math.cos(f1), s1 = Math.sin(f1);
        const a = m(c0 * r, s0 * r, 0), b = m(c1 * r, s1 * r, 0), c = m(c1 * r, s1 * r, h), e = m(c0 * r, s0 * r, h), n0 = d(c0, s0, 0), n1 = d(c1, s1, 0);
        this.tri(a, b, c, n0, n1, n1, w, w, w, col, g, g, g); this.tri(a, c, e, n0, n1, n0, w, w, w, col, g, g, g);
        if (cap) { const nn = d(0, 0, 1); this.tri(m(0, 0, h), e, c, nn, nn, nn, w, w, w, col, g, g, g); } }
      return this;
    }
    build() {
      const g = new T.BufferGeometry(), map = new Map(), idx = [], P = [], N = [], U = [], C = []; const n = this.g.length; const b8 = (v, k) => Math.max(-127, Math.min(255, Math.round(v * k)));
      for (let i = 0; i < n; i++) { const a = i * 3, u = i * 2; const nn = [b8(this.n[a], 127), b8(this.n[a + 1], 127), b8(this.n[a + 2], 127), 0], cc = [b8(Math.sqrt(this.c[a]), 255), b8(Math.sqrt(this.c[a + 1]), 255), b8(Math.sqrt(this.c[a + 2]), 255), b8(this.g[i], 127)];
        const key = `${this.p[a].toFixed(5)},${this.p[a + 1].toFixed(5)},${this.p[a + 2].toFixed(5)},${nn},${cc},${this.u[u].toFixed(5)},${this.u[u + 1].toFixed(5)}`; let j = map.get(key); if (j === undefined) { j = map.size; map.set(key, j); P.push(this.p[a], this.p[a + 1], this.p[a + 2]); N.push(...nn); U.push(this.u[u], this.u[u + 1]); C.push(...cc); } idx.push(j); }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('aCol', new T.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(idx);
      return g;
    }
  }
  NS.Builder = Builder;
  NS.WHITE = [0.004, 0.004, 0.006, 0.006];

  /* ---------- 通用实体材质 ---------- */
  const SOLID_VS = `
  #ifdef VLIT
  ${COMMON}
  #endif
  attribute vec4 aCol;
  #ifdef USE_INSTANCING
  attribute vec4 aInst;
  #endif
  varying vec3 vP,vN,vC; varying vec2 vUv; varying float vG; varying vec4 vI;
  void main(){
    mat4 m=modelMatrix;
    #ifdef USE_INSTANCING
    m=modelMatrix*instanceMatrix; vI=aInst;
    #else
    vI=vec4(0.);
    #endif
    vec4 w=m*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(m)*normal); vC=aCol.rgb*aCol.rgb; vUv=uv; vG=aCol.a*2.008;
    #ifdef VLIT
    vec3 rv=vP-cameraPosition; float rt=length(rv); vAir=uRefl<.5?airlight(cameraPosition,rv/rt,rt)*.0019:vec3(0.); direct(vP,vN,-rv/rt,26.,vD,vS);
    #endif
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;
  const SOLID_FS = COMMON + `
  uniform sampler2D uMap,uLed; uniform vec3 uGlow; uniform float uMetal,uSelf;
  varying vec3 vP,vN,vC; varying vec2 vUv; varying float vG; varying vec4 vI;
  vec3 hue(float h){return h<.5?vec3(.42,1.,.07):h<1.5?vec3(1.,.42,.03):vec3(1.,.09,.05);}
  void main(){
    vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
    vec3 alb=vC*texture2D(uMap,vUv).rgb;
    float al=alive(vP.z);
    #ifdef ATLAS
      float lum=dot(alb,vec3(.33)); vec3 dpx=dFdx(vP),dpy=dFdy(vP);
      N=normalize(N-(dpx*dFdx(lum)/max(dot(dpx,dpx),1e-7)+dpy*dFdy(lum)/max(dot(dpy,dpy),1e-7))*.0035);
    #endif
    vec3 D,S;
    #ifdef VLIT
      D=vD*clamp(1.+1.6*dot(N-normalize(vN),vec3(0.,1.,.4)),.4,1.8); S=vS;
    #else
      direct(vP,N,V,26.,D,S);
    #endif
    float side=clamp(vP.x*1.2,-1.35,1.35);
    vec3 near=lm(side,vP.z,1.5),wide=lm(0.,vP.z,3.5);
    float hgt=exp(-abs(vP.y-.9)*.75);
    vec3 amb=(near*max(.35-N.y*.35+.3*abs(N.z),0.)*.9+wide*.75)*hgt+vec3(.010,.014,.009)*(.6+.4*N.y)*uAmb*(.3+.7*al);
    float fr=pow(1.-max(dot(N,V),0.),4.);
    vec3 col=alb*(D+amb)+S*(.05+.35*uMetal)*(.3+lumi(alb))+fr*wide*.10*uMetal;
    vec3 g=uGlow;
    #ifdef USE_INSTANCING
      g=hue(vI.z)*vI.w*al*(.86+.14*sin(uTime*(3.+vI.x*9.)+vI.x*50.));
    #endif
    col+=vG*g*(.25+alb*2.);
    col+=uSelf*alb;
    #ifdef ATLAS
      vec3 led=texture2D(uLed,vUv).rgb;
      vec2 id=floor(vUv*vec2(256.,512.));
      float bl=step(.42,h21(id+floor(uTime*(2.+5.*h11(vI.x*91.+id.y))+vI.x*77.)));
      col+=(led.g*vec3(.35,1.,.05)*(.15+.85*bl)+led.r*vec3(1.,.10,.04)*.8+led.b*vec3(1.,.42,.02)*(.25+.75*step(.5,fract(uTime*.7+vI.x*9.))))*al*2.4;
    #endif
    gl_FragColor=vec4(fogged(col,vP,1.),1.);
  }`.replace('void main(){', 'float lumi(vec3 c){return dot(c,vec3(.3,.6,.1));}\n  void main(){');

  NS.white = (() => { const d = new Uint8Array([255, 255, 255, 255]); const t = new T.DataTexture(d, 1, 1); t.needsUpdate = true; return t; })();
  NS.solid = (o = {}) => new T.ShaderMaterial({ vertexShader: SOLID_VS, fragmentShader: SOLID_FS, defines: Object.assign(o.led ? { ATLAS: 1 } : {}, o.vlit ? { VLIT: 1 } : {}), side: o.double ? T.DoubleSide : T.FrontSide,
    uniforms: shared({ uMap: { value: o.map || NS.white }, uLed: { value: o.led || NS.white }, uGlow: { value: o.glow || V3(0, 0, 0) }, uMetal: { value: o.metal ?? 0.5 }, uSelf: { value: o.self || 0 } }) });

  /* ---------- 小型 CRT 屏（实例化，图集滚动） ---------- */
  const MINI_FS = COMMON + `
  uniform sampler2D uAtlas; varying vec3 vP,vN,vC; varying vec2 vUv; varying float vG; varying vec4 vI;
  vec3 hue(float h){return h<.5?vec3(.42,1.,.07):h<1.5?vec3(1.,.42,.03):vec3(1.,.09,.05);}
  void main(){
    vec2 s=vUv*2.-1.; vec2 c=s*(1.+.10*dot(s,s))/1.10; vec2 q=c*.5+.5;
    float in_=step(abs(c.x),1.)*step(abs(c.y),1.);
    float cell=vI.y; vec2 o=vec2(mod(cell,4.),floor(cell/4.));
    float scr=cell<8.?floor(uTime*(1.+vI.x*3.)+vI.x*40.)/18.:0.;
    float down=fract(1.-q.y+scr); vec2 dx=dFdx(q)/4.,dy=dFdy(q)/4.;
    vec2 uv=vec2((o.x+.02+.96*q.x)/4.,1.-(o.y+.02+.96*down)/4.);
    float t=textureGrad(uAtlas,uv,dx,dy).r;
    float lod=textureLod(uAtlas,uv,4.5).r;
    float fw=fwidth(q.y*110.); float sl=1.-.35*(.5+.5*cos(q.y*110.*6.2832))*smoothstep(.7,.25,fw);
    float roll=.8+.2*smoothstep(.0,.5,abs(fract(q.y+uTime*(.12+vI.x*.1))-.5));
    float al=alive(vP.z);
    vec3 col=hue(vI.z)*(t*1.5*sl+lod*.38+.028)*roll*in_*vI.w*al*(1.-.35*dot(s,s)*.5);
    vec3 V=normalize(cameraPosition-vP); float fr=pow(1.-max(dot(normalize(vN),V),0.),3.);
    col+=lm(0.,vP.z,3.)*(.05+.35*fr)+vec3(.0012,.0014,.0009);
    gl_FragColor=vec4(fogged(col,vP,1.),1.);
  }`;
  NS.miniMat = (atlas) => new T.ShaderMaterial({ defines: { VLIT: 1 }, vertexShader: SOLID_VS, fragmentShader: MINI_FS, uniforms: shared({ uAtlas: { value: atlas } }) });

  /* ---------- 大 CRT 屏 ---------- */
  NS.BARREL = 0.045;
  const CRT_FS = COMMON + `
  uniform sampler2D uMap; uniform vec2 uSize; uniform float uOn,uReveal,uLine,uBeam,uLvl,uGl,uFlash; uniform vec4 uHi,uCur; uniform vec3 uTint,uMag; 
  varying vec3 vP,vN,vC; varying vec2 vUv; varying float vG; varying vec4 vI;
  void main(){
    vec2 s=vUv*2.-1.; float r2=dot(s,s); vec2 c=s*(1.+${NS.BARREL.toFixed(3)}*r2)/(1.+${NS.BARREL.toFixed(3)});
    /* 指针像磁铁一样把电子束拉弯 */
    vec2 dm=(vUv-uMag.xy)*vec2(uSize.x/uSize.y,1.); float mg=uMag.z*exp(-dot(dm,dm)*14.);
    c+=dm*mg*.9; 
    float on=clamp(uOn,0.,1.); float ox=smoothstep(0.,.35,on),oy=max(smoothstep(.3,1.,on),.006);
    c/=vec2(max(ox,.01),oy);
    float gl=uGl*(h11(floor(c.y*26.)+floor(uTime*24.)*7.)-.5); c.x+=gl*.25;
    vec2 q=c*.5+.5; float in_=step(abs(c.x),1.)*step(abs(c.y),1.);
    vec2 px=vec2(q.x,1.-q.y)*uSize;
    vec3 t;
    if(uBeam>.5){
      float N=uBeam; float ln=floor(q.y*N); float ce=(ln+.5)/N; float dy=(q.y*N-ln-.5);
      float ab=.0035+mg*.05+abs(gl)*.05;
      vec3 b=vec3(textureLod(uMap,vec2(q.x+ab,ce),1.).g,textureLod(uMap,vec2(q.x,ce),1.).g,textureLod(uMap,vec2(q.x-ab,ce),1.).g);
      float fw=fwidth(q.y*N);
      vec3 wd=vec3(.05)+b*.34; vec3 edge=smoothstep(wd+.09+fw*.5,wd-.07,vec3(abs(dy)));
      t=mix(edge*(.55+.65*b)*step(.02,b),b*.8,smoothstep(.45,1.1,fw))*uTint;
      t+=uTint*.05*textureLod(uMap,q,5.).g+uTint*.012*(.5+.5*cos(dy*6.2832));
    } else {
      t=texture2D(uMap,q,-.55).rgb;
      float ln=floor(px.y/uLine); float vis=step(ln+1.,uReveal)+step(ln,uReveal)*step(uReveal,ln+1.)*step(px.x,fract(uReveal)*uSize.x);
      vis=min(vis,1.); t*=vis;
      float hi=step(uHi.x,px.y)*step(px.y,uHi.y); t*=mix(1.,mix(uHi.z,1.12,hi),step(.001,uHi.w)); t+=uTint*hi*uHi.w;
      vec2 cu=step(uCur.xy,px)*step(px,uCur.xy+uCur.zw); t=mix(t,uTint,cu.x*cu.y*step(.45,fract(uTime*1.1)));
      float fw=fwidth(px.y/3.); float sl=.5+.5*cos(px.y/3.*6.2832); t*=1.-.20*sl*smoothstep(.75,.3,fw);
      t+=textureLod(uMap,q,4.5).rgb*.045*step(ln,uReveal); t+=uTint*.005;
    }
    t*=1.+uFlash;
    float band=fract(q.y*.9+uTime*.11); t*=1.+.10*smoothstep(.12,0.,abs(band-.5));
    t*=1.-.10*r2; t*=in_*uLvl*(1.+(1.-on)*3.)*step(.001,on)*(.985+.015*sin(uTime*61.));
    vec3 N=normalize(vN),V=normalize(cameraPosition-vP); vec3 D,S; direct(vP,N,V,90.,D,S);
    float fr=pow(1.-max(dot(N,V),0.),3.); vec3 R=reflect(-V,N);
    /* 玻璃上映出的走廊灯管 */
    float tube=smoothstep(.10,.02,abs(R.x*1.0-.18+R.y*.1))*smoothstep(.28,.42,R.y)*smoothstep(.85,.6,R.y);
    vec3 rd=vP-cameraPosition; float dist=length(rd);
    vec3 gls=vec3(.0016,.0020,.0015)+tube*vec3(.03,.04,.026)*uAll*smoothstep(1.3,2.6,dist)+S*.10+lm(0.,vP.z,3.)*fr*.4;
    vec3 col=fogged(t+gls,vP,smoothstep(1.6,4.5,dist)*.8);
    gl_FragColor=vec4(col,1.);
  }`;
  NS.crtMat = (map, w, h, o) => new T.ShaderMaterial({ vertexShader: SOLID_VS, fragmentShader: CRT_FS, uniforms: shared({ uMap: { value: map }, uSize: { value: new T.Vector2(w, h) }, uOn: { value: 0 }, uReveal: { value: 999 }, uLine: { value: o.line || 24 }, uBeam: { value: o.beam || 0 }, uLvl: { value: 1 }, uGl: { value: 0 }, uFlash: { value: 0 }, uHi: { value: V4(0, 0, 1, 0) }, uCur: { value: V4(-9, -9, 0, 0) }, uTint: { value: lin(o.tint || NS.PAL.G) }, uMag: { value: V3(0.5, 0.5, 0) } }) });

  NS.screenGeo = (w, h, bulge, nx = 20, ny = 16) => {
    const g = new T.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2); p.setZ(i, bulge * (1 - 0.5 * (x * x + y * y))); const v = V3((bulge * x) / (w / 2), (bulge * y) / (h / 2), 1).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    const k = p.count; const ca = new Uint8Array(k * 4).fill(255); for (let i = 0; i < k; i++) ca[i * 4 + 3] = 0; g.setAttribute('aCol', new T.BufferAttribute(ca, 4, true)); return g;
  };
  /* CRT 外壳：w,h 为可视屏尺寸 */
  NS.crtShell = (b, w, h, o) => {
    const { bez = 0.05, chin = 0.03, depth = 0.4, bulge = 0.03, col = [0.05, 0.055, 0.05], r = 0.03, seg = 5 } = o; const cy = -chin / 2;
    const dk = [col[0] * 0.35, col[1] * 0.35, col[2] * 0.35];
    b.loft([{ w: w + 0.002, h: h + 0.002, r, z: -0.006, g: 1 }, { w: w + bez * 0.55, h: h + bez * 0.55, r: r * 1.25, z: bulge * 0.5 + 0.016, g: 0.35 }, { w: w + bez * 0.7, h: h + bez * 0.7, r: r * 1.3, z: bulge * 0.5 + 0.019, g: 0.12 }], dk, seg);
    // 前面板（非对称下巴）：用环插值近似
    const F = (ex, ey, z, rr, g) => ({ w: w + ex, h: h + ey, r: rr, z, g });
    const z = bulge * 0.5 + 0.019;
    b.loft([F(bez * 0.7, bez * 0.7, z, r * 1.3, 0.1), F(bez * 2, bez * 2, z, r * 1.1, 0)], col, seg);
    if (chin > 0) b.box(0, -h / 2 - bez - chin / 2 + 0.002, z / 2 - 0.02, w + bez * 2, chin + 0.004, z + 0.04, col, null, 'flrb');
    b.loft([F(bez * 2, bez * 2, z, r * 1.1), F(bez * 2 + 0.012, bez * 2 + 0.012, z - 0.012, r * 1.2), F(bez * 2 + 0.012, bez * 2 + 0.012, -depth * 0.28, r * 1.2), F(bez * 0.4, bez * 0.2, -depth * 0.42, r), F(-w * 0.45, -h * 0.42, -depth, r)], col, seg);
  };

  /* ---------- 地面：活动地板 + 平面反射 ---------- */
  const FLOOR_FS = COMMON + `
  uniform sampler2D uRT; uniform mat4 uTM; varying vec3 vP;
  void main(){
    vec3 V=normalize(cameraPosition-vP); float dist=length(cameraPosition-vP);
    vec2 tc=vP.xz/.6+vec2(.5,0.); vec2 id=floor(tc),f=fract(tc); vec2 e=min(f,1.-f)*.6; float ed=min(e.x,e.y);
    float aa=dist*.0016; float seam=1.-smoothstep(.0022,.0045+aa,ed); seam*=smoothstep(26.,6.,dist);
    float hid=h21(id+3.); vec3 n1=texture2D(uNoise,vP.xz*.21).rgb,n2=texture2D(uNoise,vP.xz*1.7).rgb;
    float smudge=n1.r*.65+n2.g*.35;
    /* 每块地板微微不平，反射在接缝处断开 */
    vec2 tilt=(vec2(h21(id),h21(id+17.))-.5)*.016+(n2.rg-.5)*.010+(n1.gb-.5)*.012;
    float perf=step(.86,hid)*step(abs(id.x),2.); vec2 hc=fract(tc*16.)-.5; float hole=perf*smoothstep(.34,.26,length(hc))*step(.05,e.x)*step(.05,e.y)*smoothstep(9.,3.,dist);
    float rough=clamp(.25+smudge*.8+perf*.2-.1,0.,1.);
    vec4 pr=uTM*vec4(vP,1.); vec2 ruv=pr.xy/pr.w+tilt*vec2(1.,1.6);
    vec3 R=vec3(0.); float w=0.;
    for(int i=0;i<5;i++){float k=float(i)/4.; float g=1.-k*.72; vec2 o=vec2(0.,(k*k)*.085*rough); R+=(textureLod(uRT,ruv+o,rough*3.2+k*1.6).rgb+textureLod(uRT,ruv-o*.6,rough*3.2+k*1.6).rgb)*g; w+=2.*g;}
    R/=w;
    float nv=max(V.y,0.); float F=.13+.85*pow(1.-nv,3.2);
    vec3 N=vec3(0.,1.,0.),D,S; direct(vP,N,V,60.,D,S);
    vec3 alb=vec3(.052,.056,.050)*(.55+.6*smudge)*(1.-.12*hid);
    vec3 col=alb*(D*2.8+lm(vP.x,vP.z,0.)*2.4+lm(0.,vP.z,3.)*.5+vec3(.008));
    col=mix(col,col*.18,max(seam,hole)); 
    col+=R*F*(1.-max(seam*.8,hole*.95))*mix(1.1,.55,smudge);
    float line=smoothstep(.028,.024,abs(abs(vP.x)-1.33)); /* 地面警示线 */
    float worn=smoothstep(.30,.52,n2.b+n1.r*.3); float dash=step(.2,fract(vP.z*.8));
    col+=line*worn*dash*vec3(.30,.20,.02)*(D+lm(vP.x,vP.z,1.)*1.4+.006)*.55;
    gl_FragColor=vec4(fogged(col,vP,1.),1.);
  }`;
  const FLOOR_VS = `varying vec3 vP; void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

  NS.makeFloor = (scene) => {
    const rt = new T.WebGLRenderTarget(512, 512, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
    const mat = new T.ShaderMaterial({ vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS, uniforms: shared({ uRT: { value: rt.texture }, uTM: { value: new T.Matrix4() } }) });
    const g = new T.PlaneGeometry(DIM.half * 2 + 1.2, DIM.z0 - DIM.z1 + 6, 1, 1); g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, mat); m.position.set(0, 0, (DIM.z0 + DIM.z1) / 2); m.renderOrder = 59; scene.add(m);
    const cam = new T.PerspectiveCamera(); const dir = V3(0, 0, 0);
    const bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    return {
      mesh: m, rt,
      render(r, main) {
        cam.position.set(main.position.x, -main.position.y, main.position.z);
        main.getWorldDirection(dir); dir.y *= -1; cam.up.set(0, 1, 0).applyQuaternion(main.quaternion); cam.up.y *= -1;
        cam.lookAt(cam.position.x + dir.x, cam.position.y + dir.y, cam.position.z + dir.z);
        cam.projectionMatrix.copy(main.projectionMatrix); cam.projectionMatrixInverse.copy(main.projectionMatrixInverse);
        cam.updateMatrixWorld();
        mat.uniforms.uTM.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        m.visible = false; U.uRefl.value = 1; r.setRenderTarget(rt); r.clear(); r.render(scene, cam); U.uRefl.value = 0; m.visible = true;
      }
    };
  };

  /* ---------- 后处理：轻量辉光 + 暗角 + 颗粒 ---------- */
  NS.makePost = (r) => {
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2)); const sc = new T.Scene(); sc.add(quad); quad.frustumCulled = false; const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const M = (fs, u) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false });
    const down = M(`uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.)*p;vec3 s=min(texture2D(t,v+o).rgb,vec3(3.));float l=max(s.r,max(s.g,s.b));c+=mix(vec3(1.),vec3(smoothstep(.42,1.05,l)),k)*s;}gl_FragColor=vec4(c*.25,1.);}`, { t: { value: null }, p: { value: new T.Vector2() }, k: { value: 1 } });
    const blur = M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.23).rgb+texture2D(t,v-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}`, { t: { value: null }, d: { value: new T.Vector2() } });
    const comp = M(`uniform sampler2D t,b1,b2,b3;uniform float time,fade,bk;uniform vec2 res;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec2 c=v-.5;float r=dot(c,c);vec2 ca=c*r*.0045;
        vec3 s=texture2D(t,v).rgb;s.r=texture2D(t,v+ca).r;s.b=texture2D(t,v-ca).b;
        s+=(texture2D(b1,v).rgb*.13+texture2D(b2,v).rgb*.13+texture2D(b3,v).rgb*.17)*bk;
        s*=1.-r*.85;
        s*=1.18; float m=max(s.r,max(s.g,s.b)); float k=m<.72?m:.72+.28*(1.-exp(-(m-.72)/.55)); s*=k/max(m,1e-4); s=mix(s,vec3(k),smoothstep(1.1,4.,m)*.45);
        s=mix(1.055*pow(max(s,0.),vec3(1./2.4))-.055,s*12.92,step(s,vec3(.0031308)));
        float g=h(gl_FragCoord.xy+fract(time)*91.);s+=(g-.5)*(.020+.012*(1.-k));
        gl_FragColor=vec4(s*fade,1.);}`, { t: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, time: U.uTime, fade: { value: 1 }, bk: { value: 1 }, res: { value: new T.Vector2() } });
    const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    const main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    const L = [4, 8, 16].map((k) => ({ k, a: new T.WebGLRenderTarget(4, 4, o), b: new T.WebGLRenderTarget(4, 4, o) }));
    const pass = (m, rt) => { quad.material = m; r.setRenderTarget(rt); r.render(sc, cam); };
    return {
      main, comp,
      size(w, h) { main.setSize(w, h); L.forEach((l) => { const a = Math.max(2, Math.round(w / l.k)), b = Math.max(2, Math.round(h / l.k)); l.a.setSize(a, b); l.b.setSize(a, b); }); comp.uniforms.res.value.set(w, h); },
      render() {
        let src = main;
        L.forEach((l, i) => { down.uniforms.t.value = src.texture; down.uniforms.p.value.set(0.6 / src.width * (i ? 1 : 1.6), 0.6 / src.height * (i ? 1 : 1.6)); down.uniforms.k.value = i ? 0 : 1; pass(down, l.a);
          blur.uniforms.t.value = l.a.texture; blur.uniforms.d.value.set(1.1 / l.a.width, 0); pass(blur, l.b); blur.uniforms.t.value = l.b.texture; blur.uniforms.d.value.set(0, 1.1 / l.a.height); pass(blur, l.a); src = l.a; });
        comp.uniforms.t.value = main.texture; comp.uniforms.b1.value = L[0].a.texture; comp.uniforms.b2.value = L[1].a.texture; comp.uniforms.b3.value = L[2].a.texture; pass(comp, null);
      }
    };
  };

  /* 噪声贴图（可平铺） */
  NS.noiseTex = () => {
    const S = 256, d = new Uint8Array(S * S * 4);
    for (let ch = 0; ch < 3; ch++) { const acc = new Float32Array(S * S); let amp = 1, tot = 0;
      for (const f of [4, 8, 16, 32, 64]) { const g = new Float32Array(f * f).map(rnd); tot += amp; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S * f, Y = y / S * f, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = g[j * f + i], b = g[j * f + (i + 1) % f], c = g[((j + 1) % f) * f + i], e = g[((j + 1) % f) * f + (i + 1) % f]; acc[y * S + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v); } amp *= 0.55; }
      for (let i = 0; i < S * S; i++) d[i * 4 + ch] = acc[i] / tot * 255; }
    const t = new T.DataTexture(d, S, S); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  };

  /* ---------- 走廊本体 ---------- */
  NS.buildCorridor = (scene, tex) => {
    const uvOf = (x, y, w, h) => [x / 2048 + 0.0005, 1 - (y + h) / 2048 + 0.0005, (x + w) / 2048 - 0.0005, 1 - y / 2048 - 0.0005];
    const W = 0.7, FW = 0.6, frame = [0.045, 0.049, 0.045], edge = [0.10, 0.11, 0.10], white = [1, 1, 1];
    const cableCols = [[0.10, 0.16, 0.03], [0.22, 0.13, 0.02], [0.06, 0.065, 0.06], [0.16, 0.03, 0.02], [0.12, 0.13, 0.11]];
    const frameOf = (b) => {
      b.box(0, 1.15, -0.32, W, 2.3, 0.5, [0.012, 0.013, 0.012], null, 'f');
      for (const s of [-1, 1]) { b.box(s * 0.325, 1.15, 0, 0.05, 2.3, 0.09, frame); b.box(s * 0.302, 1.15, 0.02, 0.012, 2.2, 0.03, edge); }
      b.box(0, 2.27, 0, W, 0.08, 0.12, frame); b.box(0, 0.05, 0, W, 0.1, 0.1, frame);
    };
    const lows = []; const racks = [0, 1, 2].map((k) => {
      const b = new Builder(), lo = new Builder(); const lo2 = new Builder(); lo2.box(0, 1.15, -0.05, W, 2.3, 0.04, frame, null, 'f'); for (const s of [-1, 1]) lo2.box(s * 0.325, 1.15, 0, 0.05, 2.3, 0.09, frame, null, s < 0 ? 'fr' : 'fl'); let y = 0.11; let i = 0;
      while (y < 2.2) {
        const r = rnd(); const big = r < 0.2 && y < 2.03, one = r > 0.8; const h = big ? 0.176 : one ? 0.044 : 0.088; if (y + h > 2.23) break;
        const z = 0.012 + rnd() * 0.035; let uv;
        if (big) { const c = (rnd() * 4) | 0; uv = uvOf((c % 2) * 1024, 1200 + ((c / 2) | 0) * 300, 1024, 300); } else { const c = (rnd() * 16) | 0; uv = uvOf((c % 2) * 1024, ((c / 2) | 0) * 150, 1024, one ? 75 : 150); }
        b.box(0, y + h / 2, z - 0.1, FW - 0.015, h - 0.005, 0.2, white, uv, 'f'); lo.box(0, y + h / 2, z - 0.1, FW - 0.015, h - 0.005, 0.2, white, uv, 'f'); const sd = [0.05, 0.054, 0.05]; b.box(0, y + h / 2, z - 0.1, FW - 0.015, h - 0.005, 0.2, sd, null, 'lrtb');
        if (!one && rnd() < 0.55) for (const s of [-1, 1]) { b.box(s * 0.272, y + h / 2, z + 0.018, 0.008, h * 0.7, 0.012, [0.16, 0.17, 0.16]); }
        y += h; i++;
      }
      // 垂落的跳线
      const n = k === 1 ? 13 : 5;
      for (let q = 0; q < n; q++) { const x0 = (rnd() - 0.5) * 0.5, x1 = rnd() < 0.6 ? (rnd() < 0.5 ? -0.31 : 0.31) : (rnd() - 0.5) * 0.5, y0 = 0.5 + rnd() * 1.6, y1 = y0 - 0.1 - rnd() * 0.7, sag = 0.05 + rnd() * 0.12, pts = [];
        for (let s = 0; s <= 7; s++) { const t = s / 7; pts.push([x0 + (x1 - x0) * t, y0 + (Math.max(y1, 0.1) - y0) * t - Math.sin(t * Math.PI) * sag, 0.05 + Math.sin(t * Math.PI) * (0.05 + sag * 0.4)]); }
        b.tube(pts, 0.0045, cableCols[(rnd() * 5) | 0], 4); }
      frameOf(b); for (const k of ['p', 'n', 'u', 'c', 'g']) for (const v of lo2[k]) lo[k].push(v); lows.push(lo.build()); return b.build();
    });
    // CRT 架
    const sb = new Builder(); for (let i = 0; i < 4; i++) sb.box(0, 0.16 + i * 0.53, -0.02, W - 0.05, 0.025, 0.36, [0.09, 0.10, 0.09]);
    for (let q = 0; q < 4; q++) { const x = -0.26 + q * 0.17, pts = []; for (let s = 0; s <= 8; s++) pts.push([x + Math.sin(s * 1.3 + q) * 0.015, 2.2 - s * 0.25, -0.09]); sb.tube(pts, 0.007, cableCols[q], 4); }
    frameOf(sb); const shelf = sb.build();
    const cw = 0.42, ch = 0.33, mb = new Builder(); NS.crtShell(mb, cw, ch, { bez: 0.035, chin: 0.022, depth: 0.34, bulge: 0.028, r: 0.022, seg: 3, col: [0.11, 0.115, 0.095] }); mb.box(0.17, -0.21, 0.035, 0.014, 0.01, 0.008, [0.4, 1, 0.1], null, 'flrtb', 2);
    const mlo = new Builder(); NS.crtShell(mlo, cw, ch, { bez: 0.035, chin: 0.022, depth: 0.34, bulge: 0.028, r: 0.022, seg: 1, col: [0.11, 0.115, 0.095] });
    const miniBody = mb.build(), miniScr = NS.screenGeo(cw + 0.012, ch + 0.012, 0.028, 6, 5), bodyLo = mlo.build(), scrLo = NS.screenGeo(cw + 0.012, ch + 0.012, 0.028, 2, 2); const slo = new Builder(); frameOf(slo); for (let i = 0; i < 4; i++) slo.box(0, 0.16 + i * 0.53, -0.02, W - 0.05, 0.025, 0.36, [0.09, 0.10, 0.09], null, 'ft'); const shelfLo = slo.build();

    const slots = []; const N = Math.floor((DIM.z0 - DIM.z1 - 1) / W);
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const z = DIM.z0 - 0.4 - i * W; const crt = (i + (s > 0 ? 2 : 0)) % 4 === 1; slots.push({ s, z, crt, k: (rnd() * 3) | 0 }); }
    const m4 = new T.Matrix4(), q4 = new T.Quaternion(), Y = V3(0, 1, 0), one = V3(1, 1, 1);
    const inst = (geo, mat, list) => { const im = new T.InstancedMesh(geo.clone(), mat, list.length); const a = new Float32Array(list.length * 4); list.forEach((o, i) => { im.setMatrixAt(i, m4.compose(V3(o.x, o.y || 0, o.z), q4.setFromAxisAngle(Y, o.r), one)); a.set(o.i || [rnd(), 0, 0, 1], i * 4); }); im.geometry.setAttribute('aInst', new T.InstancedBufferAttribute(a, 4)); im.frustumCulled = false; scene.add(im); return im; };
    const rackMat = NS.solid({ map: tex.plates, led: tex.leds, metal: 0.8, vlit: 1 });
    // 按 z 分段，配合视锥裁剪减少顶点
    const SEG = 6; const segOf = (z) => Math.floor((DIM.z0 - z) / SEG);
    const groups = {}; const put = (key, o) => (groups[key] = groups[key] || []).push(o);
    const monitors = [];
    slots.forEach((o) => { const base = { x: o.s * (DIM.half + 0.05), z: o.z, r: -o.s * Math.PI / 2 }; put((o.crt ? 'shelf' : 'rack' + o.k) + '|' + segOf(o.z), base);
      if (o.crt) for (let j = 0; j < 4; j++) { if (rnd() < 0.06) continue; const yaw = -o.s * (Math.PI / 2 - 0.62 - rnd() * 0.16); const hue = rnd() < 0.86 ? 0 : 1; const r0 = rnd(), on = r0 < 0.12 || (j === 0 && o.z > 0.6) ? 0 : 0.75 + r0 * 0.45;
        const m = { x: o.s * (DIM.half + 0.02), y: 0.172 + j * 0.53 + 0.225, z: o.z, r: yaw, i: [rnd(), (rnd() * 16) | 0, hue, on], s: o.s }; monitors.push(m); put('mon|' + segOf(o.z), m); } });
    const bodyMat = NS.solid({ metal: 0.25, vlit: 1 }), scrMat = NS.miniMat(tex.atlas); const segs = [];
    Object.entries(groups).forEach(([key, list]) => { const [k, sg] = key.split('|'); const add = (hi, m, lo) => { const im = inst(hi, m, list), lm_ = inst(lo, m, list); segs.push({ im, lo: lm_, z0: DIM.z0 - sg * SEG, z1: DIM.z0 - (+sg + 1) * SEG }); };
      if (k === 'shelf') add(shelf, rackMat, shelfLo); else if (k === 'mon') { add(miniBody, bodyMat, bodyLo); add(miniScr, scrMat, scrLo); } else add(racks[+k.slice(4)], rackMat, lows[+k.slice(4)]); });

    // 静态光斑图：每台小屏在地上投下自己的光
    const lc = document.createElement('canvas'); lc.width = 128; lc.height = 2048; const x = lc.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 2048); x.globalCompositeOperation = 'lighter';
    const zy = (z) => (DIM.z0 - z) / (DIM.z0 - DIM.z1) * 2048, kx = 128 / 3.6, ky = 2048 / (DIM.z0 - DIM.z1);
    monitors.forEach((m) => { if (!m.i[3]) return; const cx = m.x - m.s * (0.35 + m.y * 0.25), cz = m.z + 0.25 + m.y * 0.15, rad = 0.45 + m.y * 0.45, k = 0.42 / (0.5 + m.y) * m.i[3]; const c = m.i[2] ? [255, 130, 20] : [130, 255, 40];
      x.save(); x.translate((cx + 1.8) * kx, zy(cz)); x.scale(rad * kx, rad * ky); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); for (let s = 0; s <= 8; s++) { const t = s / 8, f = Math.pow(1 - t, 2.2) * k; g.addColorStop(t, `rgba(${c.map((v) => v | 0).join()},${f})`); } x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); });

    // 天花：吊顶格、灯管、线槽
    const cb = new Builder(), tubes = new Builder(), dkc = [0.035, 0.038, 0.034];
    cb.box(0, DIM.top + 0.05, (DIM.z0 + DIM.z1) / 2, 5, 0.1, DIM.z0 - DIM.z1 + 4, [0.03, 0.033, 0.03], null, 'b');
    for (const s of [-1, 1]) { cb.box(s * 1.98, 2.6, (DIM.z0 + DIM.z1) / 2, 0.1, 0.72, DIM.z0 - DIM.z1, [0.05, 0.054, 0.048], null, 'lr'); for (let z = DIM.z0; z > DIM.z1; z -= 1.4) cb.box(s * 1.925, 2.6, z, 0.012, 0.66, 0.012, [0.016, 0.017, 0.015], null, 'lrf'); }
    for (let z = DIM.z0; z > DIM.z1; z -= 1.2) cb.box(0, DIM.top - 0.006, z, 4, 0.014, 0.03, [0.09, 0.095, 0.085], null, 'fbk');
    for (const s of [-1.2, -0.6, 0.6, 1.2]) cb.box(s, DIM.top - 0.006, (DIM.z0 + DIM.z1) / 2, 0.03, 0.014, DIM.z0 - DIM.z1, [0.09, 0.095, 0.085], null, 'lrb');
    for (const s of [-1, 1]) { const X = s * 1.42; for (const e of [-0.17, 0.17]) cb.box(X + e, 2.56, (DIM.z0 + DIM.z1) / 2, 0.02, 0.07, DIM.z0 - DIM.z1, [0.15, 0.16, 0.14], null, 'lrbt');
      for (let z = DIM.z0; z > DIM.z1; z -= 0.35) cb.box(X, 2.535, z, 0.34, 0.015, 0.03, [0.13, 0.14, 0.12], null, 'fbk');
      for (let z = DIM.z0; z > DIM.z1; z -= 2.8) for (const e of [-0.17, 0.17]) cb.box(X + e, 2.76, z, 0.012, 0.4, 0.012, dkc);
      for (let c = 0; c < 8; c++) { const pts = []; const ox = X - 0.13 + c * 0.037, f = rnd() * 9; for (let z = DIM.z0; z >= DIM.z1; z -= 0.7) pts.push([ox + Math.sin(z * 0.8 + f) * 0.02, 2.565 + (c % 3) * 0.022 + Math.sin(z * 1.9 + f) * 0.008, z]); cb.tube(pts, 0.015 + rnd() * 0.008, cableCols[c % 5], 5); } }
    // 横跨走廊的下垂线缆
    for (let z = 2; z > DIM.z1 + 3; z -= 5.3) for (let c = 0; c < 3; c++) { const pts = []; const dz = (rnd() - 0.5) * 0.9, sg = 0.03 + rnd() * 0.07; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([-1.4 + 2.8 * t, 2.6 - Math.sin(t * Math.PI) * sg, z + dz * t + c * 0.05]); } cb.tube(pts, 0.008 + rnd() * 0.006, cableCols[(rnd() * 5) | 0], 5); }
    const tubeList = []; let ti = 0;
    for (let z = 3.4; z > DIM.z1 + 4; z -= 4.2, ti++) { const lit = ti % 3 === 1; const w = (ti % 2 ? 1 : -1) * 0.0; cb.box(w, DIM.top - 0.045, z, 0.3, 0.07, 1.3, [0.11, 0.115, 0.10], null, 'fklrb'); for (const e of [-0.07, 0.07]) tubes.box(w + e, DIM.top - 0.092, z, 0.028, 0.022, 1.2, lit ? [1, 1, 1] : [0.03, 0.032, 0.03], null, 'fklrb'); 
      if (lit) { tubeList.push(z); x.save(); x.translate(64, zy(z)); x.scale(1.7 * kx, 2.3 * ky); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(190,215,150,.26)'); g.addColorStop(0.5, 'rgba(190,215,150,.09)'); g.addColorStop(1, 'rgba(190,215,150,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); } }
    // 地上的几根线
    for (let c = 0; c < 9; c++) { const s = c % 2 ? 1 : -1, z0 = 3 - c * 5.1, pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26; pts.push([s * (1.72 - 0.42 * Math.sin(t * Math.PI) - 0.12 * Math.sin(t * 9 + c)), 0.012, z0 - t * 4.2]); } cb.tube(pts, 0.011, cableCols[c % 5], 6); }
    const ceil = new T.Mesh(cb.build(), NS.solid({ metal: 0.5 })); ceil.frustumCulled = false; scene.add(ceil);
    const tubeMat = new T.ShaderMaterial({ vertexShader: SOLID_VS, fragmentShader: COMMON + `varying vec3 vP,vC;void main(){float fl=1.;float id=floor(vP.z/4.2);float n=h11(floor(uTime*17.)+id*3.);fl=h11(id+5.)>.62?mix(1.,.25,step(.86,n)*step(.5,fract(uTime*.13+id*.3))):1.;vec3 c=vC.r>.5?vec3(.86,1.,.66)*1.7*alive(vP.z)*fl:vC;gl_FragColor=vec4(fogged(c,vP,1.),1.);}`, uniforms: shared({}) });
    const tm = new T.Mesh(tubes.build(), tubeMat); tm.frustumCulled = false; scene.add(tm); ceil.renderOrder = 60; tm.renderOrder = 61;
    const lt = new T.CanvasTexture(lc); lt.colorSpace = T.NoColorSpace; lt.generateMipmaps = true; lt.minFilter = T.LinearMipmapLinearFilter; lt.flipY = false; U.uLM.value = lt;
    return { segs, monitors, scrMat };
  };
})();
