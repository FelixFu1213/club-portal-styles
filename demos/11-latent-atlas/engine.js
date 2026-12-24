/* 地形场 + 刻线批处理 + 星点 + 铭文图集 */
(function () {
  const { N } = window.ATLAS, T3 = window.THREE;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  let seed = 20190901; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd() * .9999)) * Math.cos(6.2831853 * rnd());

  /* ---------- 高度场：词元密度即海拔 ---------- */
  const n2 = (() => { const p = new Uint8Array(512); for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 256; i++) p[i + 256] = p[i]; const g = (h, x, y) => { const a = h * .0245437; return Math.cos(a) * x + Math.sin(a) * y; }; const f = t => t * t * t * (t * (t * 6 - 15) + 10); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; const a = p[(X & 255) + p[Y & 255]], b = p[((X + 1) & 255) + p[Y & 255]], c = p[(X & 255) + p[(Y + 1) & 255]], d = p[((X + 1) & 255) + p[(Y + 1) & 255]]; const u = f(x), v = f(y); return mix(mix(g(a, x, y), g(b, x - 1, y), u), mix(g(c, x, y - 1), g(d, x - 1, y - 1), u), v) * 1.5; }; })();
  const G = 260, EXT = 104, CELL = 2 * EXT / (G - 1), HM = 15, H = new Float32Array(G * G), OWN = new Uint8Array(G * G);
  const SIG = { e: 11.5, n: 10, p: 13.5, w: 11 }, kinds = 'enpw';
  function raw(x, z) {
    const wx = x + n2(x * .05 + 9, z * .05) * 5, wz = z + n2(x * .05, z * .05 + 31) * 5; const m = { e: 1, n: 1, p: 1, w: 1 };
    for (const n of N) { const dx = wx - n.x, dz = wz - n.z, s = SIG[n.kind]; m[n.kind] *= 1 - .96 * Math.exp(-(dx * dx + dz * dz) / (2 * s * s)); }
    let a = 0, b = 0, k = 'e'; for (const q of kinds) { const v = 1 - m[q]; if (v > a) { b = a; a = v; k = q; } else if (v > b) b = v; }
    let f = a - b * .75 + n2(x * .085, z * .085) * .13 + n2(x * .2, z * .2) * .06; f -= ss(86, 99, Math.hypot(x, z)) * 1.2; return [(f - .36) / .64, k];
  }
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = -EXT + i * CELL, z = -EXT + j * CELL; let [g, k] = raw(x, z); let h = g * HM;
    if (g > 0) { const r = 1 - Math.abs(n2(x * .07 + 4, z * .07 + 7)) * 1.9; h = Math.pow(g, 1.25) * HM * (.62 + .55 * r) + Math.min(1, g * 8) * .3; for (const n of N) { const d = Math.hypot(x - n.x, z - n.z); if (d < 7) { n.h0 ??= clamp(Math.pow(Math.max(.05, raw(n.x, n.z)[0]), 1.2) * HM * .92, 5, 14); h = mix(h, n.h0, ss(7, 2.4, d)); } if (d < 18 && (n.kind === 'e' || n.kind === 'p')) { n.h0 ??= clamp(Math.pow(Math.max(.05, raw(n.x, n.z)[0]), 1.2) * HM * .92, 5, 14); h = Math.min(h, n.h0 + Math.max(0, d - (z > n.z ? 11 : 7)) * .8 - (z > n.z ? ss(4, 9, d) * 1.5 : 0)); } } h *= .12 + .88 * ss(0, .16, g); }
    H[j * G + i] = h; OWN[j * G + i] = kinds.indexOf(k);
  }
  const hs = (x, z) => { const u = clamp((x + EXT) / CELL, 0, G - 1.001), v = clamp((z + EXT) / CELL, 0, G - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * G + i; return mix(mix(H[o], H[o + 1], a), mix(H[o + G], H[o + G + 1], a), b); };
  const HC = H.map(v => Math.max(0, v)), hh = (x, z) => { const u = clamp((x + EXT) / CELL, 0, G - 1.001), v = clamp((z + EXT) / CELL, 0, G - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * G + i; /* 与网格三角剖分一致 */ return a + b < 1 ? HC[o] + a * (HC[o + 1] - HC[o]) + b * (HC[o + G] - HC[o]) : HC[o + G + 1] + (1 - a) * (HC[o + G] - HC[o + G + 1]) + (1 - b) * (HC[o + 1] - HC[o + G + 1]); };
  function march(F, lv, cb) { for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) { const o = j * G + i, a = F[o] - lv, b = F[o + 1] - lv, c = F[o + G + 1] - lv, d = F[o + G] - lv; const k = (a > 0) | (b > 0) << 1 | (c > 0) << 2 | (d > 0) << 3; if (!k || k === 15) continue; const p = []; if ((a > 0) !== (b > 0)) p.push([i + a / (a - b), j]); if ((b > 0) !== (c > 0)) p.push([i + 1, j + b / (b - c)]); if ((c > 0) !== (d > 0)) p.push([i + d / (d - c), j + 1]); if ((d > 0) !== (a > 0)) p.push([i, j + a / (a - d)]); for (let q = 0; q + 1 < p.length; q += 2) cb(-EXT + p[q][0] * CELL, -EXT + p[q][1] * CELL, -EXT + p[q + 1][0] * CELL, -EXT + p[q + 1][1] * CELL, o); } }

  // 等值线段首尾相接后抽稀，线更顺，数量减半
  function iso(F, lv, cb, tol = .035) {
    const S = [], M = new Map(), key = (x, z) => Math.round(x * 400) * 100003 + Math.round(z * 400); march(F, lv, (a, b, c, d, o) => { const i = S.length; S.push([a, b, c, d, o, 0]); for (const k of [key(a, b), key(c, d)]) { const v = M.get(k); v ? v.push(i) : M.set(k, [i]); } });
    const walk = (i, x, z, out) => { for (; ;) { const n = (M.get(key(x, z)) || []).find(j => !S[j][5]); if (n === undefined) return; const s = S[n]; s[5] = 1; if (key(s[0], s[1]) === key(x, z)) { x = s[2]; z = s[3]; } else { x = s[0]; z = s[1]; } out.push([x, z, s[4]]); } };
    for (let i = 0; i < S.length; i++) { const s = S[i]; if (s[5]) continue; s[5] = 1; const f = [], b = []; walk(i, s[2], s[3], f); walk(i, s[0], s[1], b); const p = [...b.reverse(), [s[0], s[1], s[4]], [s[2], s[3], s[4]], ...f]; let a = 0; for (let k = 1; k < p.length; k++) { let ok = k + 1 < p.length && k + 1 - a < 9; if (ok) { const [x1, z1] = p[a], [x2, z2] = p[k + 1], L = Math.hypot(x2 - x1, z2 - z1) || 1; for (let q = a + 1; q <= k && ok; q++) ok = Math.abs((x2 - x1) * (p[q][1] - z1) - (z2 - z1) * (p[q][0] - x1)) / L < tol && L > .01; } if (!ok) { cb(p[a][0], p[a][1], p[k][0], p[k][1], p[a][2]); a = k; } } }
  }

  /* ---------- 刻线批 ---------- */
  const U = { uLift: { value: 0 }, uRes: { value: new T3.Vector2(1, 1) }, uPx: { value: 1 }, uPpu: { value: 1 }, uD: { value: 500 }, uFog: { value: 0 }, uReveal: { value: 0 }, uDim: { value: 0 }, uFig: { value: new Float32Array(16) }, uFigA: { value: new Float32Array(16).fill(1) }, uFigC: { value: Array.from({ length: 16 }, () => new T3.Vector4()) }, uTime: { value: 0 }, uText: { value: 0 }, uSkyT: { value: 0 }, uQ: { value: 1 } };
  const INK = 'vec3(.082,.133,.243)', VERM = 'vec3(.831,.255,.078)', PAPER = 'vec3(.949,.918,.843)';
  const COMMON = `uniform float uLift,uPpu,uD,uFog,uReveal,uDim,uTime,uPx,uText,uQ;uniform vec2 uRes;uniform float uFig[16];uniform float uFigA[16];uniform vec4 uFigC[16];
    vec3 turn(vec3 p,int g){vec4 c=uFigC[g];float s=sin(c.w),k=cos(c.w);vec2 d=p.xz-c.xz;return vec3(c.x+d.x*k+d.y*s,p.y,c.z-d.x*s+d.y*k);}
    float wl(vec2 p){float k=clamp(length(p)/105.,0.,1.);return smoothstep(k*.42,k*.42+.58,uLift);}
    float rev(vec2 p){float k=clamp(length(p)/130.,0.,1.);return smoothstep(k*.7,k*.7+.3,uReveal);}`;
  const CAP = { };
  class Lines {
    constructor() { this.d = []; }
    // a,b: 平铺坐标; c,d: 立起坐标
    add(a, b, c, d, w1, w2, al = 1, col = 0, grp = -1, lod = 0) { this.d.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2], w1, w2, al, col, grp, lod); }
    flat(x1, z1, x2, z2, w1, w2, al, col, lod, y = 0) { const a = [x1, y, z1], b = [x2, y, z2]; this.add(a, b, a, b, w1, w2, al, col, -1, lod); }
    drape(x1, z1, x2, z2, w1, w2, al, col, lod) { this.add([x1, .02, z1], [x2, .02, z2], [x1, hh(x1, z1) + .09, z1], [x2, hh(x2, z2) + .09, z2], w1, w2, al, col, -1, lod); }
    build(max) {
      const n = this.d.length / 18, cap = max || n, arr = new Float32Array(cap * 18); arr.set(this.d); this.d = null; const ib = new T3.InstancedInterleavedBuffer(arr, 18); if (max) ib.setUsage(T3.DynamicDrawUsage);
      const g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      [['iA', 3, 0], ['iB', 3, 3], ['iC', 3, 6], ['iD', 3, 9], ['iS', 4, 12], ['iG', 2, 16]].forEach(([k, s, o]) => g.setAttribute(k, new T3.InterleavedBufferAttribute(ib, s, o))); g.instanceCount = n;
      const m = new T3.Mesh(g, Lines.mat()); m.frustumCulled = false; m.renderOrder = 5; m.userData = { ib, n }; return m;
    }
    // 按 6×6 分块、按细部等级拆批，逐帧剔除看不见或太远的细线
    tiles() {
      const src = this.d, m = new Map(), g = new T3.Group(); for (let o = 0; o < src.length; o += 18) { const lod = src[o + 17], big = src[o + 16] > -.5 || src[o + 14] > 1.5; const x = (src[o] + src[o + 3]) / 2, z = (src[o + 2] + src[o + 5]) / 2; const k = big ? 'fig' : Math.floor((x + 108) / 36) + ',' + Math.floor((z + 108) / 36) + ',' + (lod >= 10 ? 10 : lod >= 6 ? 6 : lod >= 1.4 ? 1.4 : 0); let a = m.get(k); if (!a) m.set(k, a = []); for (let i = 0; i < 18; i++) a.push(src[o + i]); }
      this.d = null; for (const [k, a] of m) { const L = new Lines(); L.d = a; const me = L.build(), bx = new T3.Box3(), v = new T3.Vector3(); for (let o = 0; o < a.length; o += 18) for (let q = 0; q < 12; q += 3) bx.expandByPoint(v.set(a[o + q], a[o + q + 1], a[o + q + 2])); me.userData.sp = bx.getBoundingSphere(new T3.Sphere()); me.userData.lod = k === 'fig' ? 0 : +k.split(',')[2]; g.add(me); }
      return g;
    }
    static mat() {
      return Lines._m ??= new T3.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T3.DoubleSide, vertexShader: COMMON + `
      attribute vec3 iA,iB,iC,iD;attribute vec4 iS;attribute vec2 iG;varying float vS,vH,vA,vL;varying float vC;
      void main(){ int g=int(iG.x+.5); float la,lb,al=1.; if(iG.x<-.5){la=wl(iA.xz);lb=wl(iB.xz);}else{la=lb=uFig[g];al=uFigA[g];}
        bool rg=iG.x<-2.5;if(iG.x<-1.5){al=1.;la=lb=1.;}
        vec3 C=iC,Dd=iD;if(iG.x>-.5){C=turn(C,g);Dd=turn(Dd,g);}vec3 a=mix(iA,C,la),b=mix(iB,Dd,lb); vec4 va=modelViewMatrix*vec4(a,1.),vb=modelViewMatrix*vec4(b,1.);
        float nr=-1.5; if(va.z>nr&&vb.z>nr){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(va.z>nr)va=mix(va,vb,(nr-va.z)/(vb.z-va.z)); else if(vb.z>nr)vb=mix(vb,va,(nr-vb.z)/(va.z-vb.z));
        float dep=-mix(va.z,vb.z,position.x); float ppu=uPpu/max(1.,-(va.z+vb.z)*.5);
        float lod=iG.y<=0.?1.:smoothstep(iG.y,iG.y*1.5,ppu*uQ);
        float bias=.12+.0003*dep; va.xyz*=1.-bias/max(2.,-va.z); vb.xyz*=1.-bias/max(2.,-vb.z);
        vec4 pa=projectionMatrix*va,pb=projectionMatrix*vb; vec2 sa=pa.xy/pa.w*uRes*.5,sb=pb.xy/pb.w*uRes*.5; vec2 dir=sb-sa; float len=length(dir); dir=len>1e-4?dir/len:vec2(1,0);
        float w=mix(iS.x,iS.y,position.x)*uPx*clamp(pow(ppu/3.3,.34),.62,1.75)*lod; w*=.92+.16*sin(iA.x*3.1+iA.z*2.3);
        float r=iG.x<-1.5&&!rg?1.:rev(iA.xz); w*=r;
        float near=smoothstep(uD*mix(.22,.42,uFog),uD*mix(.45,.72,uFog),dep);if(rg)near=mix(1.,smoothstep(uD*.85,uD*1.05,dep),uFog); float fog=1.-uFog*.86*smoothstep(uD*1.12,uD*1.12+95.,dep);
        vA=iS.z*al*near*fog*min(1.,lod*2.)*r; if(iG.x>-1.5&&mod(iS.w,2.)<.5)vA*=1.-uDim*.45;
        if(vA<.004||w<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
        vH=w*.5; vS=position.y*(vH+.8); vL=position.x*length(b-a)+floor(dot(iA,vec3(1.)))*0.; vC=iS.w;
        vec4 p=mix(pa,pb,position.x); p.xy+=(vec2(-dir.y,dir.x)*vS+dir*(position.x*2.-1.)*min(.4,vH*.5))/(uRes*.5)*p.w; gl_Position=p; }`,
        fragmentShader: `varying float vS,vH,vA,vL,vC; void main(){ if(vC>1.5&&fract(vL*.62)>.55)discard; float a=clamp(vH-abs(vS)+.5,0.,min(1.,vH*2.)); vec3 c=mod(vC,2.)>.5?${VERM}:${INK}; gl_FragColor=vec4(c,a*vA); }` });
    }
  }

  /* ---------- 纸 ---------- */
  function noiseTex() { const S = 256, c = new Uint8Array(S * S * 4); const oct = (f, sd) => { const g = []; let s = sd; for (let i = 0; i < f * f; i++) { s = (s * 16807) % 2147483647; const a = s / 2147483647 * 6.28318; g.push([Math.cos(a), Math.sin(a)]); } const q5 = t => t * t * t * (t * (t * 6 - 15) + 10); return (x, y) => { x = x / S * f; y = y / S * f; const i = x | 0, j = y | 0, u = x - i, v = y - j, d = (p, q) => { const e = g[((j + q) % f) * f + (i + p) % f]; return e[0] * (u - p) + e[1] * (v - q); }; return mix(mix(d(0, 0), d(1, 0), q5(u)), mix(d(0, 1), d(1, 1), q5(u)), q5(v)) * 1.4; }; }; const o = [oct(5, 11), oct(11, 77), oct(23, 501), oct(47, 913), oct(90, 317)]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; c[k] = 255 * clamp(.5 + .5 * (o[0](x, y) * .62 + o[1](x, y) * .32 + o[2](x, y) * .18 + o[3](x, y) * .09)); c[k + 1] = 255 * clamp(.5 + .5 * (o[3](x, y) * .5 + o[4](x, y) * .5)); c[k + 2] = 255 * rnd(); c[k + 3] = 255; } const t = new T3.DataTexture(c, S, S); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
  const PAPERF = `uniform sampler2D uN; vec3 paper(vec2 p){ vec4 a=texture2D(uN,p*.006),b=texture2D(uN,p*.05); return ${PAPER}*(1.-.022*(a.r-.5)*2.-.07*(b.g-.5)); }`;

  /* ---------- 铭文图集 ---------- */
  class Atlas {
    constructor() { this.c = document.createElement('canvas'); this.c.width = 2048; this.c.height = 2048; this.x = this.c.getContext('2d', { willReadFrequently: false }); this.x.fillStyle = '#000'; this.x.fillRect(0, 0, 2048, 2048); this.px = 4; this.py = 4; this.rh = 0; this.m = {}; }
    put(str, font, size, halo = 7) { const key = font + size + str; if (this.m[key]) return this.m[key]; const x = this.x; x.font = font.replace('$', size + 'px'); const w = Math.ceil(x.measureText(str).width) + halo * 2 + 4, h = Math.ceil(size * 1.28) + halo; if (this.px + w > 2044) { this.px = 4; this.py += this.rh + 4; this.rh = 0; } this.rh = Math.max(this.rh, h); if (this.py + h > 2044) return this.m[key] = null; const bx = this.px + halo + 2, by = this.py + h * .5; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter'; x.strokeStyle = '#0f0'; x.fillStyle = '#0f0'; x.lineWidth = halo * 2; x.strokeText(str, bx, by); x.fillText(str, bx, by); x.fillStyle = '#f00'; x.fillText(str, bx, by); const r = { u: this.px / 2048, v: 1 - (this.py + h) / 2048, w: w / 2048, h: h / 2048, a: w / h, k: h / size }; this.px += w + 4; return this.m[key] = r; }
    tex() { const t = new T3.CanvasTexture(this.c); t.generateMipmaps = true; t.minFilter = T3.LinearMipmapLinearFilter; t.anisotropy = 8; t.colorSpace = T3.NoColorSpace; return t; }
  }
  class Texts { // mode 0: 平放世界中; 1: 面向屏幕
    constructor() { this.d = []; }
    lay(r, p, ux, vz, size, al = 1, col = 0, py = null, lod = 0) { if (r) this.d.push(p[0], p[1], p[2], p[0], py ?? p[1], p[2], ux[0], ux[1], ux[2], vz[0], vz[1], vz[2], r.u, r.v, r.w, r.h, size * r.k * r.a, size * r.k, al, col, 0, lod); }
    bill(r, p0, p1, px, al = 1, col = 0, lod = 0) { if (r) this.d.push(...p0, ...p1, 0, 0, 0, 0, 0, 0, r.u, r.v, r.w, r.h, px * r.k * r.a, px * r.k, al, col, 1, lod); }
    build(tex) {
      const n = this.d.length / 22, ib = new T3.InstancedInterleavedBuffer(new Float32Array(this.d), 22), g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      [['iA', 3, 0], ['iC', 3, 3], ['iX', 3, 6], ['iY', 3, 9], ['iU', 4, 12], ['iS', 4, 16], ['iM', 2, 20]].forEach(([k, s, o]) => g.setAttribute(k, new T3.InterleavedBufferAttribute(ib, s, o))); g.instanceCount = n;
      const m = new T3.Mesh(g, new T3.ShaderMaterial({ uniforms: { ...U, uT: { value: tex } }, transparent: true, depthWrite: false, side: T3.DoubleSide, vertexShader: COMMON + `attribute vec3 iA,iC,iX,iY;attribute vec4 iU,iS;attribute vec2 iM;varying vec2 vU;varying float vA,vC;
        void main(){ vec3 c=mix(iA,iC,wl(iA.xz)); vec4 v; vec4 cv=modelViewMatrix*vec4(c,1.); float dep=-cv.z; float ppu=uPpu/max(1.,dep); float a=iS.z*uText;
          if(iM.x<.5){ v=modelViewMatrix*vec4(c+iX*position.x*iS.x+iY*position.y*iS.y,1.); v.xyz*=1.-(.25+.0004*dep)/max(2.,-v.z); gl_Position=projectionMatrix*v; }
          else { cv.xyz*=1.-.6/max(2.,dep); gl_Position=projectionMatrix*cv; vec2 o=vec2(position.x*iS.x,position.y*iS.y)*uPx*clamp(ppu/20.,.92,1.2); o.y-=iS.y*uPx*.62; gl_Position.xy+=o/(uRes*.5)*gl_Position.w; }
          a*=iM.y<=0.?1.:smoothstep(iM.y,iM.y*1.35,ppu); a*=smoothstep(uD*.42,uD*.68,dep); a*=1.-uFog*.9*smoothstep(uD*1.1,uD*1.1+70.,dep); a*=1.-uDim*.5; if(a<.01||dep<1.)gl_Position=vec4(2.,2.,2.,1.);
          vA=a;vC=iS.w;vU=iU.xy+(position.xy+.5)*iU.zw; }`,
        fragmentShader: `uniform sampler2D uT;varying vec2 vU;varying float vA,vC;void main(){vec4 t=texture2D(uT,vU);float k=smoothstep(.18,.55,t.r),h=smoothstep(.15,.6,t.g)*.86;vec3 c=mix(${PAPER},vC>.5?${VERM}:${INK},k);float a=max(k,h)*vA;if(a<.01)discard;gl_FragColor=vec4(c,a);}` }));
      m.frustumCulled = false; m.renderOrder = 7; return m;
    }
  }
  window.ENG = { clamp, mix, ss, rnd, gauss, n2, G, EXT, CELL, H, OWN, hs, hh, march, iso, U, Lines, Atlas, Texts, noiseTex, PAPERF, COMMON, INK, VERM, PAPER, HM };
})();
