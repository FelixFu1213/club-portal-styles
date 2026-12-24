/* 放映机：胶片带、显影着色器、幽灵幕布、印样。滚动是过片，不接管滚轮。 */
(function () {
  const T = window.THREE, D = window.DARK, C = window.CLUB, root = document.documentElement;
  const $ = (s, p) => (p || document).querySelector(s), $$ = (s, p) => [...(p || document).querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const E = { hero: $('#top'), reel: $('#timeline'), bill: $('#notices'), list: $('#projects'), mag: $('#news'), end: $('#contact') };
  let vw = innerWidth, vh = innerHeight, G = {}, mobile = vw <= 820;
  const measure = () => { vw = root.clientWidth; vh = innerHeight; mobile = vw <= 820; for (const k in E) { const r = E[k].getBoundingClientRect(); G[k] = { t: r.top + scrollY, h: r.height }; } };

  /* ============ 与 WebGL 无关的交互 ============ */
  const yearY = (i) => { const r = E.reel.getBoundingClientRect(); return r.top + scrollY + ((i + 0.5) / 8) * (r.height - innerHeight); };
  const go = (y) => scrollTo({ top: y, behavior: 'instant' });
  let gl = false;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href');
    if (a.dataset.i != null && a.closest('.ruler')) { e.preventDefault(); go(yearY(+a.dataset.i)); }
    else if (a.dataset.l && h.startsWith('#y') && gl) { e.preventDefault(); go(yearY(a.dataset.l - 1)); }
    else if (a.dataset.n != null) { e.preventDefault(); $$('.mag article')[a.dataset.n].scrollIntoView({ block: 'center' }); }
    else if (a.dataset.p != null || a.closest('.films')) { e.preventDefault(); openShow(+(a.dataset.p ?? a.dataset.i), a); }
    else if (h === '#timeline' && gl) { e.preventDefault(); closeShow(); go(yearY(0)); }
    else closeShow();
  });
  const show = $('#show'); let showing = -1, back = null, active = 0;
  function openShow(i, from) {
    const n = C.projects.length; i = (i + n) % n; const p = C.projects[i]; showing = i; if (from) back = from; show.hidden = false; document.body.classList.add('showing');
    $('.sm b', show).textContent = p.en; const m = $$('.sm i', show); m[0].textContent = p.type; m[1].textContent = p.year; $('h3', show).textContent = p.name; $('.sd', show).textContent = p.desc;
    history.replaceState(null, '', p.url); if (from) $('[data-a=next]', show).focus({ preventScroll: true }); setActive(i);
  }
  function closeShow() { if (showing < 0) return; showing = -1; show.hidden = true; document.body.classList.remove('showing'); history.replaceState(null, '', location.pathname + location.search); if (back) back.focus({ preventScroll: true }); back = null; }
  show.addEventListener('click', (e) => { const a = e.target.dataset.a; if (a === 'close') closeShow(); else if (a) openShow(showing + (a === 'next' ? 1 : -1)); });
  addEventListener('keydown', (e) => {
    if (showing < 0) return; if (e.key === 'Escape') closeShow(); if (e.key === 'ArrowRight') openShow(showing + 1); if (e.key === 'ArrowLeft') openShow(showing - 1);
    if (e.key === 'Tab') { const b = $$('button', show), k = b.indexOf(document.activeElement); e.preventDefault(); b[(k + (e.shiftKey ? 2 : 1) + b.length) % b.length].focus(); }
  });
  let showY = 0; addEventListener('scroll', () => { if (showing < 0) showY = scrollY; else if (Math.abs(scrollY - showY) > vh * 0.35) closeShow(); }, { passive: true });
  const films = $$('.films a'); let hoverT = -1e9;
  function setActive(i) { active = i; films.forEach((f, k) => f.classList.toggle('on', k === i)); }
  films.forEach((f, i) => { f.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { setActive(i); hoverT = performance.now(); } }); f.addEventListener('focus', () => { setActive(i); hoverT = performance.now(); }); }); setActive(0);
  const evs = $$('.events li'), yrs = $$('.years b'), rul = $$('.ruler a'); let curEv = -1;
  function setEvent(i) { if (i === curEv) return; curEv = i; [evs, yrs, rul].forEach((l) => l.forEach((e, k) => e.classList.toggle('on', k === i))); rul.forEach((r, k) => (k === i ? r.setAttribute('aria-current', 'true') : r.removeAttribute('aria-current'))); }
  setEvent(0);
  const navs = $$('#nav a'); function setNav() { const y = scrollY + vh * 0.45; let on = null; for (const a of navs) { const t = document.querySelector(a.getAttribute('href')); if (t.offsetTop <= y) on = a; } navs.forEach((a) => (a === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }
  /* 油性铅笔圈选 */
  function grease() {
    const sv = $('.grease'), sh = $('#sheet').getBoundingClientRect(); let d = ''; const R = (k) => { const x = Math.sin(k * 127.1) * 43758.5; return x - Math.floor(x); };
    const box = (l) => { const b = $(`#sheet a[data-l="${l}"]`).getBoundingClientRect(); return [b.left - sh.left, b.top - sh.top, b.width, b.height]; };
    [1, 9, 17].forEach((l) => { const [x, y, w, h] = box(l), n = 44; for (let i = 0; i <= n; i++) { const a = -2.2 + (i / n) * 7.1, k = 1.04 + i * 0.0022 + (R(l + (i >> 3)) - 0.5) * 0.04; d += (i ? 'L' : 'M') + (x + w / 2 + Math.cos(a) * w * 0.545 * k).toFixed(1) + ' ' + (y + h / 2 + Math.sin(a) * h * 0.585 * k).toFixed(1); } });
    [5, 13].forEach((l) => { const [x, y, w, h] = box(l); d += `M${x + w * 0.76} ${y + h * 0.16}q${w * 0.04} ${h * 0.12} ${w * 0.055} ${h * 0.17}q${w * 0.05} ${-h * 0.26} ${w * 0.15} ${-h * 0.36}`; }); sv.innerHTML = `<path d="${d}"/>`;
  }

  /* ============ WebGL ============ */
  let R; try { if (!T || !D || !D.Studio || !D.scenes) throw 0; const cv = $('#gl'); const cx = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!cx || !cx.getExtension('EXT_color_buffer_half_float') && !cx.getExtension('EXT_color_buffer_float')) throw 0; R = new T.WebGLRenderer({ canvas: cv, context: cx, alpha: true, antialias: true }); } catch (e) { R = null; }
  if (!R) { root.classList.add('nogl'); measure(); setNav(); addEventListener('scroll', setNav, { passive: true }); addEventListener('resize', measure); return; }
  gl = true; let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.25); R.setPixelRatio(dpr); R.setClearColor(0, 0); R.autoClear = false; R.info.autoReset = true;
  const LAY = 19, st = new D.Studio(R, mobile || vw < 900 ? 720 : 1020, mobile || vw < 900 ? 480 : 680, LAY);

  /* 噪声：R,G 高斯白噪声；B,A 平滑可平铺噪声 */
  const noise = (() => {
    const n = 256, d = new Uint8Array(n * n * 4), rr = D.kit.rng(77), g = () => clamp(((rr() + rr() + rr() + rr() - 2) * 0.62 + 0.5)) * 255;
    const lat = [4, 8, 16, 32].map((k) => [k, Float32Array.from({ length: k * k * 2 }, rr)]); const sm = (x, y, c) => { let v = 0, a = 0.5; for (const [k, l] of lat) { const X = (x / n) * k, Y = (y / n) * k, i = X | 0, j = Y | 0; let u = X - i, w = Y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const q = (p, r) => l[((r % k) * k + (p % k)) * 2 + c]; v += a * lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), w); a *= 0.5; } return clamp((v / 0.9375 - 0.5) * 1.7 + 0.5) * 255; };
    for (let y = 0, p = 0; y < n; y++) for (let x = 0; x < n; x++) { d[p++] = g(); d[p++] = g(); d[p++] = sm(x, y, 0); d[p++] = sm(x, y, 1); }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();

  const DEV = `
    precision highp float; precision highp sampler2DArray;
    uniform sampler2DArray uT; uniform sampler2D uN; uniform float uTime;
    float gs(vec2 p){return texture(uN,p).r;}
    /* 反向扩散：先是纯噪声，低频轮廓在步进中凝聚，最后细节与颗粒落定 */
    float develop(vec2 uv,float L,float t){
      vec2 g=vec2(1.5,1.);
      if(t>=.999){float x=texture(uT,vec3(uv,L)).r;return x;}
      float lo=texture(uN,uv*g*.55+L*.37).b;
      float tl=clamp(t*1.6-lo*.6,0.,1.),n=1.-tl;
      float k=floor(t*24.);
      vec2 w=(texture(uN,uv*g*.7+L*.17+k*.031).ba-.5)*.22*n*n;
      vec3 s=texture(uT,vec3(clamp(uv+w,0.,1.),L)).rgb;
      float x0=mix(s.b,s.g,smoothstep(.12,.46,tl)); x0=mix(x0,s.r,smoothstep(.42,.86,tl));
      vec2 q=uv*g; vec2 j=vec2(fract(k*.618),fract(k*.414));
      float c1=gs(q*.42+L*.21),c2=gs(q*.42+j),f1=gs(q*1.05+L*.13),f2=gs(q*1.05-j);
      float e=mix(mix(f1,f2,.55),mix(c1,c2,.45),smoothstep(.15,.95,n))-.5;
      float a=sin(tl*1.5708),b=cos(tl*1.5708);
      return clamp(.42+(x0-.42)*a*(1.+.35*b)+e*3.2*b*(1.-.25*tl),0.,1.);
    }
    vec3 silver(float x){return mix(vec3(.036,.032,.029),vec3(.955,.93,.885),x);}
    vec3 safe(float x){vec3 c=mix(vec3(.045,.012,.01),vec3(.86,.16,.10),smoothstep(0.,.72,x));return mix(c,vec3(1.,.66,.52),smoothstep(.6,1.,x));}
    vec3 duo(float x){vec3 c=mix(vec3(.032,.012,.011),vec3(.60,.085,.06),smoothstep(.02,.62,x));return mix(c,vec3(.965,.94,.895),smoothstep(.42,.86,x));}
    float crv(float x){x=clamp((x-.055)*1.09,0.,1.);return mix(x,x*x*(3.-2.*x),.45);}
    float grain(vec2 p){float k=floor(uTime*14.);return gs(p+vec2(fract(k*.618),fract(k*.379)))-.5;}
  `;
  const U = { uT: { value: st.out.texture }, uN: { value: noise }, uTime: { value: 0 } };
  const ready = new Uint8Array(LAY), dev = new Float32Array(LAY);

  /* —— 胶片 —— */
  const P = 2.12, HW = 2.06, NS = 230, LEN = 13, NX = 5;
  const edge = (() => { /* 片边印字：每格一段 */
    const c = document.createElement('canvas'), rows = 20; c.width = 64; c.height = rows * 128; const x = c.getContext('2d'), t = new T.CanvasTexture(c); t.anisotropy = 4;
    const draw = () => { x.clearRect(0, 0, 64, c.height); x.fillStyle = '#fff'; for (let i = 0; i < rows; i++) { x.save(); x.translate(32, i * 128 + 64); x.rotate(-Math.PI / 2); x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '36px Anton'; x.fillText(String(i).padStart(2, '0'), -60, 2); x.font = i % 2 ? '900 26px "Noto Serif SC"' : '24px Anton'; x.fillText(i % 2 ? '开源社' : 'OPEN SOURCE', i % 2 ? -14 : -22, 2); x.restore(); } t.needsUpdate = true; }; draw(); t.draw = draw; return t;
  })();
  const fg = new T.BufferGeometry(), fp = new Float32Array((NS + 1) * (NX + 1) * 3), fn = new Float32Array(fp.length), fa = new Float32Array((NS + 1) * (NX + 1) * 2), fi = [];
  for (let i = 0; i <= NS; i++) for (let j = 0; j <= NX; j++) { const q = i * (NX + 1) + j; fa[q * 2] = lerp(-HW, HW, j / NX); fa[q * 2 + 1] = lerp(-LEN, LEN, i / NS); if (i < NS && j < NX) fi.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1); }
  fg.setAttribute('position', new T.BufferAttribute(fp, 3).setUsage(T.DynamicDrawUsage)); fg.setAttribute('normal', new T.BufferAttribute(fn, 3).setUsage(T.DynamicDrawUsage)); fg.setAttribute('a', new T.BufferAttribute(fa, 2)); fg.setIndex(fi);
  const fm = new T.ShaderMaterial({
    glslVersion: T.GLSL3, side: T.DoubleSide, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { ...U, uF: { value: 0 }, uV: { value: 0 }, uDev: { value: dev }, uE: { value: edge }, uHero: { value: 1 }, uHm: { value: 1 }, uLamp: { value: 1 }, uFog: { value: new T.Vector2(6, 16) }, uGate: { value: 1 } },
    vertexShader: 'in vec2 a;out vec2 v;out vec3 n;out vec3 p;void main(){v=a;vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
    fragmentShader: DEV + `
      in vec2 v;in vec3 n;in vec3 p;out vec4 o;
      uniform float uF,uV,uHero,uHm,uLamp,uGate;uniform float uDev[${LAY}];uniform sampler2D uE;uniform vec2 uFog;
      float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
      vec2 pic(float X,float s){ /* x: 影像  y: 是否在画幅内 */
        float f=uF-s/${P.toFixed(2)}; float i=floor(f+.5); float y=(i-f)*${P.toFixed(2)};
        float d=box(vec2(X,y),vec2(1.5,1.),.06); float aa=fwidth(X)*.8+.002; float m=1.-smoothstep(-aa,aa,d);
        if(m<=0.||i<-.5||i>${LAY - 1}.5) return vec2(0.,m*step(-.5,i));
        return vec2(develop(vec2(X/3.+.5,y/2.+.5),i,uDev[int(i)]),m);
      }
      void main(){
        float X=v.x,s=v.y; float f=uF-s/${P.toFixed(2)};
        vec3 N=normalize(n); if(!gl_FrontFacing)N=-N; vec3 Vw=normalize(-p);
        /* 齿孔 */
        float hy=(fract(f*4.)-.5)*${(P / 4).toFixed(3)}; float hd=box(vec2(abs(X)-1.69,hy),vec2(.085,.13),.045); float aw=fwidth(X)*.9+.001; float hole=smoothstep(-aw,aw,hd);
        float al=hole*smoothstep(0.,aw*2.,${HW.toFixed(2)}-abs(X)); if(al<.02)discard;
        vec3 lum; vec2 a=pic(X,s); float gate=mix(1.,smoothstep(1.75,.75,abs(s)),uGate);
        if(abs(uV)>.35){ /* 过片：沿片向拖影 + 色散 */
          float w=clamp(uV*.045,-.5,.5); vec3 acc=vec3(0.),ws=vec3(0.); float jit=gs(gl_FragCoord.xy/256.)*.9-.45;
          for(int i=0;i<7;i++){float t=(float(i)+jit)/6.-.5;vec2 q=pic(X,s+t*w);vec3 c=vec3(1.-smoothstep(-.5,.35,t),1.-abs(t)*1.5,smoothstep(-.35,.5,t))+.12;acc+=q.x*q.y*c;ws+=c;}
          lum=acc/ws; a.y=1.;
        } else lum=vec3(a.x*a.y);
        float fine=grain(vec2(X,s-uF*${P.toFixed(2)})*1.55);
        vec3 x=lum; x=vec3(crv(x.r),crv(x.g),crv(x.b)); x+=fine*(.07+.16*sqrt(x)*(1.-x));
        vec3 cs=vec3(silver(clamp(x.r,0.,1.)).r,silver(clamp(x.g,0.,1.)).g,silver(clamp(x.b,0.,1.)).b);
        vec3 cr=safe(clamp(x.g,0.,1.)); vec3 cd=duo(clamp(x.g,0.,1.));
        vec3 img=mix(cr*.62,cs*(.94+.06*uLamp),gate); img=mix(img,mix(cr*vec3(.62,.5,.45),cd,uHero),uHm);
        vec3 base=vec3(.074,.040,.034); float ex=abs(X); float rim=(1.-smoothstep(.0,.022,hd))+(1.-smoothstep(.0,.02,2.06-ex)); base+=vec3(.50,.13,.07)*rim*(1.-.5*uHm);
        /* 片边：印字 / 光学声带 */
        if(ex>1.80){ float ed=0.; if(X>0.){vec2 e=vec2((X-1.815)/.21,1.-fract((floor(f+.5)+.5-(floor(f+.5)-f)+.0)/20.+.0));
              float r=(f+.5); ed=texture(uE,vec2(clamp((X-1.815)/.22,0.,1.),1.-r/20.)).a*step(0.,r)*step(r,20.);}
            else{float wv=.018+.05*abs(sin(f*63.)*sin(f*13.3)+.6*sin(f*171.)*sin(f*7.1)); ed=1.-smoothstep(wv-.006,wv+.006,abs(ex-1.93));ed*=.62;}
            base=mix(base,mix(vec3(.85,.22,.12),vec3(1.,.62,.36),gate*.5),ed*.85);}
        vec3 c=mix(base,img,a.y*(1.-step(1.5+aw,ex)));
        /* 胶片光泽：安全灯在曲面上滑过 */
        vec3 H1=normalize(Vw+normalize(vec3(-.6,.75,.35))),H2=normalize(Vw+normalize(vec3(.8,-.35,.15)));
        float sp=pow(max(dot(N,H1),0.),46.)*.55+pow(max(dot(N,H2),0.),18.)*.12; sp*=1.-uHm;
        float fr=pow(1.-abs(dot(N,Vw)),3.); c+=vec3(.95,.20,.12)*(sp+fr*.22*(1.-uHm));
        float fog=smoothstep(uFog.x,uFog.y,-p.z); c*=1.-fog*.93;
        o=vec4(c*al,al);
      }`
  });
  const film = new T.Mesh(fg, fm); film.frustumCulled = false; const scene = new T.Scene(); scene.add(film); const cam = new T.PerspectiveCamera(30, 1, 0.1, 80);
  /* 可展带：只弯、只扭，不拉伸 —— 像真的片基 */
  const bump = (u, a, b) => { const t = clamp((u - a) / (b - a)); return Math.sin(t * Math.PI) ** 2; };
  const TT = new T.Vector3(), NN = new T.Vector3(), BB = new T.Vector3(), PP = new T.Vector3(), tmp = new T.Vector3();
  function bend(k, v, time) { /* k: 0 平展(片头) → 1 完整弯绕 */
    const h = LEN / (NS / 2), av = Math.min(3, Math.abs(v));
    for (const dir of [1, -1]) {
      TT.set(0, 1, 0); NN.set(0, 0, 1); BB.set(1, 0, 0); PP.set(0, 0, 0);
      for (let i = 0; i <= NS / 2; i++) {
        const u = i * h, up = dir > 0; const row = NS / 2 + i * dir;
        for (let j = 0; j <= NX; j++) { const q = (row * (NX + 1) + j) * 3, X = fa[(row * (NX + 1) + j) * 2], cz = -0.035 * X * X * k; fp[q] = PP.x + BB.x * X + NN.x * cz; fp[q + 1] = PP.y + BB.y * X + NN.y * cz; fp[q + 2] = PP.z + BB.z * X + NN.z * cz; const e = 0.07 * X * k; tmp.copy(NN).addScaledVector(BB, e).normalize(); fn[q] = tmp.x; fn[q + 1] = tmp.y; fn[q + 2] = tmp.z; }
        const wob = Math.sin(u * 1.3 - time * 0.5 * dir + (up ? 0 : 2)) * 0.045 * ss(1.2, 3, u) + Math.sin(u * 2.4 - time * 17 * Math.sign(v || 1)) * av * 0.07 * ss(0.8, 3, u);
        let kn, tw; if (up) { kn = -0.92 * bump(u, 1.0, 4.4) + 1.15 * bump(u, 3.9, 7.8) - 0.9 * bump(u, 7.6, 12); tw = 0.32 * bump(u, 2.2, 7) - 0.3 * bump(u, 7, 12); }
        else { kn = -0.80 * bump(u, 1.0, 4.2) + 1.25 * bump(u, 3.8, 7.6) - 1.2 * bump(u, 7.4, 12); tw = 0.42 * bump(u, 1.8, 6) - 0.3 * bump(u, 6.5, 12); }
        kn = (kn * (1 + av * 0.12) + wob) * k; tw *= k; const a = kn * h, b = tw * h;
        tmp.copy(TT); PP.addScaledVector(TT, h * dir * 1); /* 在 T-N 面内弯 */
        TT.multiplyScalar(Math.cos(a)).addScaledVector(NN, Math.sin(a) * dir); NN.multiplyScalar(Math.cos(a)).addScaledVector(tmp, -Math.sin(a) * dir);
        tmp.copy(NN); NN.multiplyScalar(Math.cos(b)).addScaledVector(BB, Math.sin(b)); BB.multiplyScalar(Math.cos(b)).addScaledVector(tmp, -Math.sin(b)); TT.normalize(); NN.normalize(); BB.normalize();
      }
    }
    fg.attributes.position.needsUpdate = fg.attributes.normal.needsUpdate = true;
  }

  /* —— 幽灵幕布 —— */
  const sm = new T.ShaderMaterial({
    glslVersion: T.GLSL3, transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { ...U, uA: { value: 9 }, uB: { value: 9 }, uD: { value: 0 }, uM: { value: new T.Vector3(0, 0, 0) }, uFull: { value: 0 }, uW: { value: 1 }, uLeft: { value: 0.3 } },
    vertexShader: `out vec2 v;out float sh;uniform float uTime,uFull,uW;uniform vec3 uM;
      void main(){v=uv;vec3 p=position;float w=1.-uFull*.85;float h=sin(p.x*2.1+uTime*.9)*.07+sin(p.x*4.3-uTime*.7+p.y*1.7)*.035+sin(p.y*2.6+uTime*.5)*.03;
      float d=distance(p.xy,uM.xy);h+=sin(d*9.-uTime*7.)*exp(-d*2.2)*.1*uM.z;h*=w*uW;p.z+=h;
      sh=(cos(p.x*2.1+uTime*.9)*.147+cos(p.x*4.3-uTime*.7+p.y*1.7)*.15+cos(d*9.-uTime*7.)*exp(-d*2.2)*.5*uM.z)*w*uW;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: DEV + `in vec2 v;in float sh;out vec4 o;uniform float uA,uB,uD,uFull,uLeft;
      void main(){ /* 换片：旧片先加噪退回，再从同一片噪声里显出新片 */
        float t=uD<.22?1.-uD/.22:(uD-.22)/.78; float x=develop(v,uD<.22?uA:uB,clamp(t,0.,1.)); x=crv(x);
        x+=grain(v*vec2(4.6,3.1))*(.07+.18*sqrt(x)*(1.-x)); x=clamp(x,0.,1.);
        float dn=smoothstep(.45,1.,uD); vec3 dd=mix(vec3(.032,.012,.011),vec3(.74,.11,.075),smoothstep(.0,.6,x)); dd=mix(dd,vec3(.985,.955,.90),smoothstep(.4,1.,x)); vec3 c=mix(safe(x),mix(dd,silver(x),uFull),dn);
        c*=clamp(1.+sh*.6,.8,1.2); vec2 e=min(v,1.-v); float m=smoothstep(0.,uLeft,v.x)*smoothstep(0.,.12,1.-v.x)*smoothstep(0.,.16,e.y); m=mix(m,1.,uFull);
        c=mix(max(c-vec3(.032,.012,.011),0.),c,uFull); o=vec4(c*m,m*uFull);}` /* 幕布是投上去的光：叠加，不遮挡 */
  });
  const screen = new T.Mesh(new T.PlaneGeometry(3, 2, 48, 32), sm); screen.frustumCulled = false; const scene2 = new T.Scene(); scene2.add(screen);
  const mask = $('.list-mask'); let scA = 9, scB = 9, scD = 0, scFull = 0, scReady = false;

  /* —— 印到 DOM 画布 —— */
  const pm = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { ...U, uL: { value: 0 }, uD: { value: 1 }, uR: { value: new T.Vector4(0, 0, 1, 1) }, uS: { value: 1 }, uG: { value: 1 } }, vertexShader: 'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: DEV + 'in vec2 v;out vec4 o;uniform float uL,uD,uS,uG;uniform vec4 uR;void main(){vec2 u=uR.xy+v*uR.zw;float x=crv(develop(u,uL,uD));x+=(gs(u*vec2(4.6,3.1))-.5)*uG*(.05+.16*sqrt(x)*(1.-x));x=clamp(x,0.,1.);o=vec4(mix(safe(x),silver(x),uS),1.);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)o=vec4(.03,.02,.02,1.);}' });
  const buf = new T.Vector2();
  function paint(cv, layer, d, rect) {
    R.getDrawingBufferSize(buf); let w = cv.width, h = cv.height; const k = Math.min(1, buf.x / w, buf.y / h); w = Math.floor(w * k); h = Math.floor(h * k); const u = pm.uniforms; u.uL.value = layer; u.uD.value = d; u.uS.value = ss(0.55, 0.98, d); rect ? u.uR.value.set(...rect) : u.uR.value.set(0, 0, 1, 1);
    R.setRenderTarget(null); R.setViewport(0, 0, w / dpr, h / dpr); st.pass(pm, null); cv.getContext('2d').drawImage(R.domElement, 0, buf.y - h, w, h, 0, 0, cv.width, cv.height); R.setViewport(0, 0, vw, vh); usedMain = true;
  }
  let usedMain = false;
  const prints = $$('canvas[data-layer]').map((c, i) => ({ c, l: +c.dataset.layer, d: 0, vis: false, small: !!c.closest('.strip'), wait: c.closest('.strip') ? (i % 6) * 0.05 : 0 }));
  const io = new IntersectionObserver((es) => es.forEach((e) => { const p = prints.find((q) => q.c === e.target); p.vis = e.isIntersecting; }), { threshold: 0.12 }); prints.forEach((p) => io.observe(p.c));
  function sizePrints() { for (const p of prints) { const w = Math.round(Math.min(1020, p.c.clientWidth * Math.min(1.5, devicePixelRatio || 1))), h = Math.round(w / 1.5); if (w && Math.abs(p.c.width - w) > 2) { p.c.width = w; p.c.height = h; if (p.d > 0) p.d = Math.min(p.d, 0.98); } } }

  /* —— 放大镜 —— */
  const loupe = $('#loupe'), lc = $('canvas', loupe), sheet = $('#sheet'); let lp = null;
  sheet.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; lp = [e.clientX, e.clientY]; }); sheet.addEventListener('pointerleave', () => { lp = null; loupe.hidden = true; });
  let lpKey = '';
  function drawLoupe() {
    if (!lp) return; const sh = sheet.getBoundingClientRect(); loupe.hidden = false; loupe.style.transform = `translate(${lp[0] - sh.left}px,${lp[1] - sh.top}px)`;
    const a = $$('a', sheet).find((q) => { const b = q.getBoundingClientRect(); return lp[0] >= b.left && lp[0] <= b.right && lp[1] >= b.top && lp[1] <= b.bottom; }); if (!a) { loupe.hidden = true; return; } const l = +a.dataset.l, b = a.getBoundingClientRect(), k = lp.join() + l; if (k === lpKey || !ready[l]) return; lpKey = k;
    const u = (lp[0] - b.left) / b.width, v = 1 - (lp[1] - b.top) / b.height, zw = 0.42; paint(lc, l, 1, [u - zw / 2, v - (zw * 1.5) / 2, zw, zw * 1.5]);
  }

  /* —— 冲印队列：离视线近的先冲 —— */
  let fontsOK = false; const F = (f, t) => document.fonts.load(f, t).catch(() => 0);
  Promise.race([Promise.all([F('40px Anton', '0123456789THRESOLDIN-B'), F('900 40px "Noto Serif SC"', '开源社握手一二三四五号服务器第十八次训练'), F('400 40px "LXGW WenKai"', '你好我是小源从零开始，。losstep'), F('700 40px "LXGW WenKai"', '你好，我是小源。')]), new Promise((r) => setTimeout(r, 2500))]).then(() => { fontsOK = true; edge.draw(); });
  /* 两遍冲印：先四次曝光的小样（几帧之内就能看），再在空闲时补足曝光。 */
  const FINE = mobile ? 13 : 18, lvl = new Uint8Array(LAY); let left = LAY * 2, ema = 16, skip = 0, urgent = false;
  function want() {
    if (!lvl[0]) return 0; if (!fontsOK) return lvl[0] < 2 ? 0 : -1; const near = [], y = scrollY; if (y < G.bill.t - vh * 0.5) { const f = Math.round(film3.F); near.push(f, f + 1, f - 1, f + 2); } if (y > G.bill.t - vh && y < G.mag.t) near.push(9 + active, 9 + ((active + 1) % 6), 9 + ((active + 5) % 6)); if (y > G.list.t + G.list.h * 0.5) near.push(15, 16, 17, 18);
    for (let q = 0; q < 2; q++) { for (const i of near) if (i >= 0 && i < LAY && lvl[i] === q) { urgent = q === 0; return i; } if (q === 0 && lvl[0] < 2 && y < vh * 0.3 && heroT > 0.4 && lvl.indexOf(0) > 5) return 0; for (let i = 0; i < LAY; i++) if (lvl[i] === q) { urgent = false; return i; } } return -1;
  }
  function bake(dt) {
    if (!left) return; const first = !lvl[0]; if (!st.job) { const i = want(); if (i < 0) return; const fine = lvl[i] > 0; st.begin(i, D.scenes[i], fine ? (i === 0 ? FINE + 8 : FINE) : i === 0 ? 5 : 4); st.job.fine = fine; if (!first) return; }
    const j = st.job; if (j.fine && dt > 0.024 && skip++ < 1) return; skip = 0; let k = first ? 5 : j.fine ? 1 : urgent ? 3 : 2;
    while (k-- && st.job) if (st.sample()) { st.print(); lvl[j.layer]++; ready[j.layer] = 1; st.end(); left--; }
    R.setRenderTarget(null); R.setClearColor(0, 0);
  }

  /* ============ 镜头 / 过片 ============ */
  const film3 = { F: 0, v: 0, ph: 0 }; const mouse = { x: 0, y: 0, tx: 0, ty: 0, e: 0 };
  addEventListener('pointermove', (e) => { mouse.tx = (e.clientX / vw) * 2 - 1; mouse.ty = 1 - (e.clientY / vh) * 2; if (e.pointerType === 'mouse') mouse.e = 1; }, { passive: true });
  const tan = 2 * Math.tan((15 * Math.PI) / 180); const poseOf = (H, x, y, rx, ry, rz) => ({ H, x, y, rx, ry, rz });
  const mix = (a, b, t) => { const o = {}; for (const k in a) o[k] = k === 'H' ? Math.exp(lerp(Math.log(a.H), Math.log(b.H), t)) : lerp(a[k], b[k], t); return o; };
  let last = 0, time = 0, heroT = 0, dirty = true, hidden = false;
  const els = { step: $('#devStep'), bar: $('#devBar'), txt: $('#devTxt') }; let lastStep = -1;

  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { last = now; return; }
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw || 0.016); last = now; time += dt; ema += (raw * 1000 - ema) * 0.05; U.uTime.value = calm ? 0 : time; usedMain = false;
    bake(raw);
    const y = scrollY, asp = vw / vh; mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 5)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 5));
    /* —— DOM 相片 —— */
    let budget = 18; for (const p of prints) { if (!p.vis || !ready[p.l] || budget <= 0) continue; if (p.d >= 1) { if (p.lv !== lvl[p.l]) { p.lv = lvl[p.l]; paint(p.c, p.l, 1); budget--; } continue; } p.lv = lvl[p.l]; if (p.wait > 0) { p.wait -= dt; continue; } p.d = calm ? 1 : Math.min(1, p.d + dt / (p.small ? 0.8 : 1.8)); paint(p.c, p.l, 1 - Math.pow(1 - p.d, 1.5)); budget--; }
    drawLoupe();
    /* —— 胶片 —— */
    const rl = G.reel, span = rl.h - vh, rr = clamp((y - rl.t) / span) * 8; let Ft;
    if (y < rl.t) Ft = ss(0.55, 1, y / rl.t); else { /* 间歇运动：停—拉—停 */ const q = clamp(rr, 0, 7.999), i = Math.floor(q), f = q - i; Ft = 1 + Math.min(7, i + ss(0.62, 1, f)); }
    const over = y - (rl.t + span); if (over > 0) Ft = 8 + clamp(over / (vh + G.bill.h)) * 9;
    const F0 = film3.F, df = Ft - film3.F; film3.F += calm ? df : clamp(df * (1 - Math.exp(-dt * 7.5)), -14 * dt, 14 * dt); const v = clamp((film3.F - F0) / Math.max(dt, 0.004), -14, 14); film3.v += (v - film3.v) * (1 - Math.exp(-dt * 12)); if (Math.abs(film3.v) < 0.01) film3.v = 0;
    setEvent(clamp(Math.round(film3.F) - 1, 0, 7));
    const vis = y < G.bill.t + G.bill.h && showing < 0;
    if (ready[0]) heroT += dt;
    for (let i = 0; i < LAY; i++) { const d = Math.abs(i - film3.F); let tg = d < 0.55 ? 1 : d < 1.7 ? 0.46 : 0.3; if (!ready[i]) tg = 0; if (i === 0) { dev[0] = calm ? 1 : ready[0] ? 0.06 + 0.94 * (1 - Math.pow(1 - clamp(heroT / 3.6), 1.55)) : 0.0; if (dev[0] > 0.9995) dev[0] = 1; } else if (calm) dev[i] = ready[i] ? 1 : 0; else if (dev[i] < tg) dev[i] = Math.min(tg, dev[i] + dt / 1.55); else if (d > 1.7) dev[i] = Math.max(tg, dev[i] - dt * 0.5); }
    const step = Math.floor(dev[0] * 24); if (step !== lastStep) { lastStep = step; els.step.textContent = String(step).padStart(2, '0') + '/24'; els.bar.style.transform = `scaleX(${step / 24})`; els.txt.textContent = step >= 24 ? '已显影' : step < 2 ? '纯噪声' : '去噪显影中'; }
    let any = false;
    if (vis) {
      any = true; const vHero = Math.min(2, 3 / asp) * 0.975; const hx = mobile ? -0.6 : asp < 1.5 ? -(3 - vHero * asp) * 0.42 : 0;
      const A = poseOf(vHero, hx, mobile ? -0.13 : -(2 - vHero) * 0.2, 0, 0, 0);
      const B = mobile ? poseOf(3 / 0.95 / asp, 0, 0.2 * (3 / 0.95 / asp), 0.0, -0.1, -0.035) : poseOf(Math.max(2 / 0.68, 3 / 0.46 / asp), 0.234 * asp * Math.max(2 / 0.68, 3 / 0.46 / asp), 0.0, 0.03, -0.27, -0.045);
      const Cc = mobile ? poseOf(9.5, 2.55, 1.2, 0.1, -0.9, 0.16) : poseOf(5.4, 0.372 * asp * 5.4, 0.1, 0.06, -0.62, 0.11);
      const pull = ss(0.02, 0.98, y / rl.t), h = calm ? (y > rl.t * 0.5 ? 1 : 0) : pull; let q = mix(A, B, h);
      q.ry += Math.sin(h * Math.PI) * 0.35; q.rz += Math.sin(h * Math.PI) * -0.1; const outT = ss(-0.45, 0.75, over / vh); q = mix(q, Cc, outT);
      if (!mobile || h < 0.5) q.x += 0; const mv = h * (1 - outT * 0.5); if (!calm) { q.ry += mouse.x * (0.012 + 0.07 * mv); q.rx -= mouse.y * (0.008 + 0.045 * mv); }
      const exit = clamp((y - (G.bill.t + G.bill.h - vh)) / vh); q.y += mobile ? (Math.max(0, y - G.bill.t) / vh) * q.H : exit * q.H * 1.15; if (!mobile) q.x += exit * q.H * asp * 0.42; if (y > G.bill.t && !mobile) q.y += Math.sin(time * 0.4) * 0.03;
      const wv = calm ? 0 : (Math.sin(time * 31) * 0.0011 + Math.sin(time * 47) * 0.0007) * (0.3 + h); /* 片门抖动 */
      film.position.set(q.x, q.y + wv, -q.H / tan); film.rotation.set(q.rx, q.ry, q.rz, 'YXZ'); const k = ss(0.0, 0.55, h); bend(k, calm ? 0 : film3.v * 0.28, calm ? 0 : time);
      const u = fm.uniforms; u.uF.value = film3.F; u.uV.value = calm ? 0 : film3.v; u.uHero.value = ss(0.3, 0.92, dev[0]); u.uHm.value = 1 - ss(0.45, 0.95, h); u.uGate.value = k; u.uLamp.value = calm ? 1 : Math.sin(time * 60) > 0.2 ? 1 : 0.4; u.uFog.value.set(q.H / tan + 1.2, q.H / tan + 9.5);
    }
    /* —— 幕布 —— */
    const li = G.list, inList = y > li.t - vh && y < li.t + li.h, full = showing >= 0; scFull += ((full ? 1 : 0) - scFull) * (calm ? 1 : 1 - Math.exp(-dt * 6)); if (scFull < 0.002 && !full) scFull = 0;
    if (inList && !full && now - hoverT > 2500) { let b = 1e9, bi = active; if (mobile || !mouse.e) films.forEach((f, i) => { const r = f.getBoundingClientRect(), d = Math.abs(r.top + r.height * 0.5 - vh * (mobile ? 0.55 : 0.46)); if (d < b) { b = d; bi = i; } }); if (bi !== active) setActive(bi); }
    const seeScreen = inList || full || scFull > 0;
    if (seeScreen) {
      any = true; const tgt = 9 + active; if (tgt !== scB && ready[tgt]) { if (scD > 0.4) { scA = scB; scD = scReady ? 0 : 0.22; } else if (scD > 0.22) { scA = scB; scD = 0.22 * (1 - (scD - 0.22) / 0.78); } scB = tgt; } if (!scReady && ready[scB]) { scReady = true; scA = scB; scD = 0.22; }
      if (scReady) scD = calm ? 1 : Math.min(1, scD + dt / 1.75); const H = 2, W = H * asp; const mr = mobile && mask.getBoundingClientRect(); const s0 = mobile ? { s: W / 3, x: 0, y: H / 2 - ((mr.top + mr.height / 2) / vh) * H } : { s: (W * 0.7) / 3, x: W * 0.17, y: 0 }; const s1 = { s: Math.max(W / 3, mobile ? (H * 0.62) / 2 : H / 2) * 1.02, x: 0, y: mobile ? 0.3 : 0 }; const stick = full || mobile ? 0 : (Math.max(0, li.t - y) + Math.min(0, li.t + li.h - vh - y)) / vh; const e = scFull * scFull * (3 - 2 * scFull);
      const s = lerp(s0.s, s1.s, e); screen.scale.set(s, s, s); screen.position.set(lerp(s0.x, s1.x, e), lerp(s0.y, s1.y, e) - stick * H * (1 - e), -H / tan); screen.rotation.set(0, calm || mobile ? 0 : (-0.1 + mouse.x * 0.05) * (1 - e), 0); const u = sm.uniforms; u.uA.value = scA; u.uB.value = scB; u.uD.value = scReady ? scD : 0.22; u.uFull.value = e; u.uW.value = calm ? 0 : 1; u.uLeft.value = mobile ? 0.04 : 0.34; u.uM.value.set(((mouse.x * W) / 2 - screen.position.x) / s, ((mouse.y * H) / 2 - screen.position.y) / s, mouse.e * (1 - e));
      if (e > 0) screen.position.z += 0;
    }
    if (any || dirty || usedMain) { R.setRenderTarget(null); R.clear(); if (vis) R.render(scene, cam); if (seeScreen) R.render(scene2, cam); dirty = any; }
    const hid = !any; if (hid !== hidden) { hidden = hid; R.domElement.style.visibility = hid ? 'hidden' : 'visible'; }
  }
  function resize() { measure(); R.setPixelRatio(dpr); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix(); sizePrints(); grease(); setNav(); dirty = true; }
  addEventListener('resize', () => { if (mobile && root.clientWidth === vw && Math.abs(innerHeight - vh) < 130) return; resize(); }); addEventListener('scroll', setNav, { passive: true });
  R.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.add('nogl'); gl = false; });
  new ResizeObserver(() => { measure(); grease(); }).observe(document.body); resize(); if (document.fonts) document.fonts.ready.then(() => { measure(); grease(); });
  const hp = C.projects.findIndex((p) => p.url === location.hash); if (hp >= 0) openShow(hp);
  D.debug = { film3, dev, ready, lvl, get left() { return left; }, get ema() { return ema; } }; requestAnimationFrame((t) => { last = t; frame(t); });
})();
