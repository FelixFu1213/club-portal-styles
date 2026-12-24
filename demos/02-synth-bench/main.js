(function () {
  const C = window.CLUB, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ss = t => t * t * t * (t * (6 * t - 15) + 10), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CN = ['一', '二', '三', '四', '五', '六'];

  /* ───────── 内容 ───────── */
  $('.mark b').textContent = C.name; $('.mark i').textContent = C.en; $('h1').textContent = C.name;
  $('.slogan').textContent = C.slogan; $('.intro').textContent = C.intro;
  $('.try').textContent = '这台机器能用手拧。先试试那只滚花大旋钮。';
  const urgent = C.notices.find(n => n.level === 'urgent') || C.notices[0]; $('.alert').textContent = urgent.title;
  const evs = $('.events'); C.timeline.forEach((e, i) => evs.append(el(`<li><button type="button" data-i="${i}"><span class="y">${e.year}</span><span class="t">${e.title}</span></button><div class="d"><p><span><time>${e.date}</time>${e.text}</span></p></div></li>`)));
  const tapes = $('.tapes'); C.notices.forEach((n, i) => tapes.append(el(`<li class="${n.level}"><button type="button" class="tape" aria-expanded="false" data-i="${i}">${n.title}<time>${n.date.slice(5)}</time></button><div class="d"><p><span>${n.text}</span></p></div></li>`)));
  const chs = $('.channels'); C.projects.forEach((p, i) => chs.append(el(`<li><a href="${p.url}" data-i="${i}"><b>${p.name}</b><span>${p.type}</span><em>${p.year} · ${p.desc}</em></a></li>`)));
  const slip = $('.slip'); C.news.forEach((n, i) => { const a = el(`<article><a href="#news-${i + 1}" id="news-${i + 1}"><div class="h"><span>${n.date}</span><span>${n.tag}</span></div><h3>${n.title}</h3><p>${n.text}</p></a></article>`); const c = TEX.dither(i, innerWidth <= 860 ? Math.round((Math.min(350, innerWidth - 24) - 48) / 2) : Math.round((Math.min(580, innerWidth * .42) - 80) / 2)); c.setAttribute('aria-hidden', 'true'); a.firstChild.insertBefore(c, $('h3', a)); slip.append(a); a.firstChild.addEventListener('click', e => { e.preventDefault(); a.classList.toggle('open'); snd.print(); S.feed = .6; }); });
  slip.append(el('<div class="bars" aria-hidden="true"></div>'));
  $('.foot').innerHTML = `<p class="big">${C.contact.place}</p><a class="mail" href="mailto:${C.contact.mail}">${C.contact.mail}</a><p>${C.contact.time}</p><a class="back" href="../../index.html">← 返回风格图册</a>`;

  /* ───────── 状态 ───────── */
  const S = { yearF: 7, year: 7, temp: .1, lr: .42, layers: 4 / 7, thr: .56, pow: 0, power: true, tog: C.notices.map(n => n.level === 'urgent'), ch: 0, feed: 0, mode: 'idle', drag: null, touched: false, layMotor: null };
  window.__synth = S;
  const layN = () => 1 + S.layers * 7, lrTxt = () => { const v = Math.pow(10, -5 + S.lr * 4), e = Math.floor(Math.log10(v)); return `${(v / Math.pow(10, e)).toFixed(0)}e${e}`; }, tempTxt = () => (S.temp * 2).toFixed(2);

  /* ───────── 声音（默认关） ───────── */
  const snd = (() => { let ac, out, on = false, nb;
    const boot = () => { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; const cp = ac.createDynamicsCompressor(); out.connect(cp).connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };
    const burst = (f, q, dur, v) => { if (!on) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .5, dur); };
    const tone = i => { if (!on) return; const t = ac.currentTime, f = 130.81 * Math.pow(2, [0, 3, 5, 7, 10, 12, 15, 17][i] / 12), g = ac.createGain(), L = Math.round(layN()), re = new Float32Array(L + 2), im = new Float32Array(L + 2); for (let h = 1; h <= L; h++) im[h] = 1 / h; const o = ac.createOscillator(); o.setPeriodicWave(ac.createPeriodicWave(re, im)); o.frequency.value = f; o.detune.value = (Math.random() - .5) * S.temp * 120; const lp = ac.createBiquadFilter(); lp.frequency.setValueAtTime(400 + 5000 * (1 - S.thr), t); lp.frequency.exponentialRampToValueAtTime(200, t + .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.32, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + 1.1); o.connect(lp).connect(g).connect(out); o.start(t); o.stop(t + 1.2); };
    return { toggle() { on = !on; if (on && !ac) boot(); if (on) { ac.resume(); setTimeout(() => tone(4), 60); } return on; }, tick: () => burst(3400, 3, .022, .7), clack: () => { burst(1700, 2, .04, 1.2); burst(420, 3, .06, 1.2); }, jack: () => { burst(2400, 5, .03, 1.2); burst(260, 2, .09, 1.6); }, print: () => { for (let i = 0; i < 9; i++) setTimeout(() => burst(2100 + (i % 2) * 700, 7, .04, .6), i * 48); }, tone }; })();
  const buzz = n => { try { navigator.vibrate && S.touched && navigator.vibrate(n); } catch (e) { } };
  $('.snd').addEventListener('click', e => { e.currentTarget.setAttribute('aria-pressed', snd.toggle()); });

  /* ───────── 动作（DOM 与 3D 共用） ───────── */
  let bump = 0, act = 1; // act：阴影需要刷新
  const T_ = { dirty: true };
  function setYear(i, quiet) { if (i === S.year && !quiet) return; S.year = i; $$('.events li').forEach((l, k) => { l.classList.toggle('on', k === i); $('button', l).setAttribute('aria-expanded', k === i); }); S.layMotor = i / 7; if (!quiet) { snd.tick(); snd.tone(i); buzz(6); bump = 1; } T_.dirty = true; act = 1; }
  function setTog(i, v, quiet) { S.tog[i] = v; const l = tapes.children[i]; l.classList.toggle('on', v); $('button', l).setAttribute('aria-expanded', v); if (v || quiet) S.lastTog = i; else { const k = S.tog.indexOf(true); S.lastTog = k; } T_.tick = true; act = 1; if (!quiet) { snd.clack(); buzz(10); bump = .8; } }
  const patched = $('.patched'), tag = $('.tag');
  function setCh(i, quiet) { const p = C.projects[i]; S.ch = i; S.landed = false; $$('.channels a').forEach((a, k) => { a.classList.toggle('on', k === i); a.setAttribute('aria-current', k === i); }); patched.innerHTML = `<h3>${p.name}</h3><div><div class="m">${p.en} · ${p.type} · ${p.year}</div><p>${p.desc}</p></div><a class="go" href="${p.url}">打开项目</a>`; $('.go', patched).addEventListener('click', e => { e.preventDefault(); openTag(i); }); T_.dirty = true; if (!quiet) act = 1; }
  function openTag(i) { const p = C.projects[i], ev = C.timeline.find(e => e.year === p.year), nw = C.news.filter(n => (n.title + n.text).includes(p.name)); tag.hidden = true; void tag.offsetWidth;
    tag.innerHTML = `<h3 tabindex="-1">${p.name}</h3><p>${p.desc}</p><dl><dt>接在</dt><dd>${i + 1} 号插孔</dd><dt>同一年，社团在做</dt><dd>${ev.title}</dd>${nw.length ? `<dt>最近的消息</dt><dd>${nw[0].title}</dd>` : ''}</dl><button type="button">收起</button>`; tag.hidden = false; $('button', tag).onclick = () => { tag.hidden = true; const g = $('.go'); g && g.focus({ preventScroll: true }); }; $('h3', tag).focus({ preventScroll: true }); history.replaceState(null, '', p.url); snd.jack(); }
  addEventListener('keydown', e => { if (e.key === 'Escape') tag.hidden = true; if (/^[1-8]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) press(+e.key - 1); });
  $$('.channels a').forEach((a, i) => { a.addEventListener('mouseenter', () => i !== S.ch && setCh(i)); a.addEventListener('focus', () => i !== S.ch && setCh(i)); a.addEventListener('click', e => { e.preventDefault(); setCh(i); openTag(i); }); });
  $$('.tape').forEach((b, i) => b.addEventListener('click', () => setTog(i, !S.tog[i])));
  $$('.events button').forEach((b, i) => b.addEventListener('click', () => gotoYear(i)));
  const secT = $('#timeline'); const tlRange = () => [secT.offsetTop, secT.offsetHeight - innerHeight];
  function gotoYear(i, smooth = true) { const [a, r] = tlRange(); if (inTL()) scrollTo({ top: a + r * i / 7 + (i === 0 ? 1 : i === 7 ? -1 : 0), behavior: smooth && !calm ? 'smooth' : 'instant' }); else { S.manual = i; } }
  const inTL = () => { const [a, r] = tlRange(); return scrollY >= a - innerHeight * .35 && scrollY <= a + r + innerHeight * .35; };
  function press(i) { S.keyDown = S.keyDown || []; S.keyDown[i] = 1; S.mode0 = 'year'; if (i === S.year) { snd.tone(i); bump = .6; } gotoYear(i); act = 1; }

  setYear(7, true); S.layMotor = null; C.notices.forEach((n, i) => setTog(i, S.tog[i], true)); S.lastTog = S.tog.indexOf(true); setCh(0, true);

  /* ───────── 导航高亮 ───────── */
  const secs = ['timeline', 'notices', 'projects', 'news']; const navUpd = () => { let cur = ''; secs.forEach(s => { if ($('#' + s).getBoundingClientRect().top < innerHeight * .5) cur = s; }); if ($('#contact').getBoundingClientRect().top < innerHeight * .5) cur = ''; $$('.bar nav a').forEach(a => a.classList.toggle('on', a.dataset.s === cur)); }; addEventListener('scroll', navUpd, { passive: true }); navUpd();

  /* ───────── WebGL ───────── */
  const T = window.THREE, cv = $('#gl'); let R;
  try { if (/nogl/.test(location.search)) throw 0; R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { document.body.classList.add('flat'); $$('.events li').forEach(l => l.classList.add('on')); return; }
  document.body.classList.add('gl');
  const small = Math.min(innerWidth, innerHeight) < 600;
  R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .5, 120), TAN = Math.tan(13 * Math.PI / 180);

  // 摄影棚：一块大柔光箱、两条灯带、黑旗
  { const e = new T.Scene(), b = (x, y, z, w, h, d, c, i) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); o.position.set(x, y, z); e.add(o); };
    const room = new T.Mesh(new T.BoxGeometry(40, 40, 30), new T.MeshBasicMaterial({ color: new T.Color(.42, .425, .42), side: T.BackSide })); room.position.z = 8; e.add(room);
    b(-7, 8, 19, 15, 9, .2, 0xffffff, 3.6); b(12, -3, 17, 3, 16, .2, 0xfff4e6, 3.4); b(-17, -5, 7, .2, 16, 5, 0xffffff, 3); b(3, 18, 6, 26, .2, 3.5, 0xffffff, 3.6); b(17, 6, 5, .2, 12, 8, 0x111111, 1); b(2, 0, 21, 5, 18, .2, 0x161616, 1); b(-4, -18, 6, 20, .2, 6, 0x1b1b1b, 1); b(0, -17, 1.5, 30, .2, 5, 0xffffff, 1.5);
    const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(e, .02).texture; scene.environmentIntensity = .72; pm.dispose(); }
  const key = new T.DirectionalLight(0xfff8ee, 2.15); key.position.set(-9, 11, 17); key.castShadow = true; key.shadow.mapSize.setScalar(small ? 1536 : 2048); Object.assign(key.shadow.camera, { left: -13, right: 13, top: 11, bottom: -12, near: 4, far: 45 }); key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.radius = 3.2; key.shadow.intensity = .82; scene.add(key);
  const M = buildMachine(scene, C, small);

  /* 字体就绪后重刷所有丝印 */
  function paint() { TEX.face(M.tex.face.image, C); TEX.keycaps(M.tex.keys.image, C); TEX.slipHead(M.paper.canvas, C); [M.tex.face, M.tex.keys, M.paper.tex].forEach(t => t.needsUpdate = true);
    const g = M.tex.brand.image.getContext('2d'); g.clearRect(0, 0, 1024, 96); g.fillStyle = '#2a2b2a'; g.font = '900 62px "Noto Sans SC"'; g.textBaseline = 'middle'; g.fillText(C.name, 6, 50); g.font = '500 44px "Space Grotesk"'; g.fillText(C.en, 230, 52); M.tex.brand.needsUpdate = true; T_.dirty = T_.tick = T_.title = true; act = 1; }
  const all = JSON.stringify(C) + '年份温度学习率层数阈值越过慢快走纸电源通知上拨展开信号一二三四未打印中接通已开机点阵';
  paint(); Promise.all(['900 40px "Noto Sans SC"', '700 40px "Noto Sans SC"', '500 40px "Noto Sans SC"', '700 40px "Space Grotesk"', '500 40px "Space Grotesk"', '700 40px "JetBrains Mono"', '500 40px "JetBrains Mono"', '12px "Fusion Pixel 12px Proportional SC"'].map(f => document.fonts.load(f, all))).then(paint).catch(() => { });

  /* ── 信号：全机共用的一条波 ── */
  const N = 256, W = new Float32Array(N), wHalf = new Uint8Array(N * 4), A = new Float32Array(9);
  const SPEC = [[1, 0, 0, 0, 0, 0, 0, 0], [.9, 0, .45, 0, 0, 0, 0, 0], [.8, .35, .1, .4, 0, 0, 0, 0], [.55, .6, 0, .2, .35, 0, 0, 0], [.7, .1, .55, 0, .3, .25, 0, 0], [.5, .4, .2, .45, .1, .35, .3, 0], [.6, .25, .4, .2, .35, .15, .3, .25], [.75, .5, .42, .36, .31, .27, .24, .2]];
  let ph = 0, over = 0;
  function signal(dt, t) { ph += dt * lerp(.12, 5.2, S.lr * S.lr); const y0 = clamp(Math.floor(S.yearF), 0, 7), y1 = Math.min(7, y0 + 1), f = S.yearF - y0, L = layN(); let sum = 0;
    for (let h = 1; h <= 8; h++) { A[h] = (lerp(SPEC[y0][h - 1], SPEC[y1][h - 1], f) + .22 / h + (h > 1 ? .1 : 0)) * clamp(L - h + 1); sum += A[h] * A[h]; }
    const n = 1 / (Math.sqrt(sum) * 1.55), tn = Math.floor(t * 24), am = S.pow; let mx = -9;
    for (let i = 0; i < N; i++) { const x = i / (N - 1) * Math.PI * 2 * 1.25; let v = 0; for (let h = 1; h <= 8; h++) if (A[h] > .001) v += A[h] * Math.sin(x * h + h * h * .7 + ph * (.5 + h * .22));
      v *= n; const r = Math.sin(i * 91.7 + tn * 47.3) * 43758.5, q = (r - Math.floor(r)) * 2 - 1; v += q * S.temp * S.temp * .75 + Math.sin(i * .9 + t * 21) * S.temp * .07; W[i] = v * am; if (W[i] > mx) mx = W[i]; const e = clamp(W[i] * .25 + .5) * 65535 | 0; wHalf[i * 4] = e >> 8; wHalf[i * 4 + 1] = e & 255; wHalf[i * 4 + 3] = 255; }
    over = mx > S.thr * 2 - 1 ? 1 : 0; waveTex.needsUpdate = true; }
  const waveTex = new T.DataTexture(wHalf, N, 1); waveTex.minFilter = waveTex.magFilter = T.NearestFilter;

  /* ── 巨字：信号漫过社团名 ── */
  const tc = TEX.mk(16, 16), tt = new T.CanvasTexture(tc); tt.minFilter = T.LinearFilter; tt.generateMipmaps = false;
  const title = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tx: { value: tt }, wv: { value: waveTex }, rect: { value: new T.Vector4() }, H: { value: 1 }, dpr: { value: 1 }, thr: { value: .5 }, lay: { value: 4 }, heat: { value: 0 }, tm: { value: 0 }, pow: { value: 0 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,.99999,1.);}',
    fragmentShader: `uniform sampler2D tx,wv;uniform vec4 rect;uniform float H,dpr,thr,lay,heat,tm,pow;
      float hs(vec2 p){return fract(sin(dot(p,vec2(12.989,78.233)))*43758.545);}
      float w1(float i){vec4 c=texture2D(wv,vec2((i+.5)/256.,.5));return ((c.r*255.*256.+c.g*255.)/65535.-.5)*4.;}
      float wav(float x){float f=clamp(x,0.,1.)*255.,i=floor(f);return mix(w1(i),w1(min(255.,i+1.)),f-i);}
      void main(){vec2 p=vec2(gl_FragCoord.x/dpr,H-gl_FragCoord.y/dpr),u=(p-rect.xy)/rect.zw;if(u.y<0.||u.y>1.)discard;
      float bd=floor(p.y/5.),h2=heat*heat;u.x+=(hs(vec2(bd,floor(tm*14.)))-.5)*h2*.16*step(.35,hs(vec2(floor(bd/7.),floor(tm*9.))));
      if(u.x<0.||u.x>1.)discard;float a=texture2D(tx,vec2(u.x,1.-u.y)).a;
      if(a<.004)discard;float b=1.-(.1+thr*.62+wav(u.x)*.2),d=(b-u.y)*rect.w;vec3 col=mix(vec3(.078,.082,.078),vec3(1.,.302,0.),clamp(d+.5,0.,1.));
      float wy=b*rect.w-u.y*rect.w;float gap=rect.w*.058,lw=max(1.6,rect.w*.0085);for(float k=0.;k<8.;k++){float o=clamp(lay-k,0.,1.);float q=wy-k*gap;a*=1.-o*pow*clamp(lw*.5*o+.5-abs(q),0.,1.);}
      gl_FragColor=vec4(col,a);}`.replace(/\*pow\*/g, '*pw*').replace('tm,pow;', 'tm,pw;') }));
  title.material.uniforms.pw = title.material.uniforms.pow; title.frustumCulled = false; title.renderOrder = -10; scene.add(title);
  const h1 = $('h1'); let h1r = { w: 1, h: 1, x: 0, y: 0 };
  function sizeTitle() { const r = h1.getBoundingClientRect(); h1r = { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }; const d = R.getPixelRatio(); tc.width = Math.ceil(r.width * d); tc.height = Math.ceil(r.height * d); const g = tc.getContext('2d'), fs = parseFloat(getComputedStyle(h1).fontSize) * d; g.font = `900 ${fs}px "Noto Sans SC"`; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; const m = g.measureText(C.name); g.fillText(C.name, (tc.width - m.width) / 2, (tc.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); tt.dispose(); tt.needsUpdate = true; }

  /* ── 示波屏：文字层只在变化时重画，波形由着色器逐像素算 ── */
  const sc = M.screen, sg = sc.getContext('2d'), SW = sc.width, SH = sc.height, GR = '#4dffa6', OR = '#ff6a1f', Y0 = 170, Y1 = SH - 72, MID = (Y0 + Y1) / 2 + 26, AMP = (Y1 - Y0) * .42;
  const rows = new Float32Array(N * 8), wt8 = new T.DataTexture(rows, N, 8, T.RedFormat, T.FloatType); const hist = []; let hT = 0, scrKey = '';
  const SU = { wv8: { value: wt8 }, sL: { value: 4 }, sThr: { value: .5 }, sPow: { value: 0 }, sGR: { value: new T.Color(GR) }, sOR: { value: new T.Color(OR) } };
  M.screenMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, SU); const f = v => v.toFixed(1);
    sh.fragmentShader = `uniform sampler2D wv8;uniform float sL,sThr,sPow;uniform vec3 sGR,sOR;
      float sm(float x,int l){float f=clamp(x,0.,1.)*255.;int i=int(f);return mix(texelFetch(wv8,ivec2(i,l),0).r,texelFetch(wv8,ivec2(min(i+1,255),l),0).r,fract(f));}
      ` + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec2 p=vec2(vEmissiveMapUv.x*${f(SW)},(1.-vEmissiveMapUv.y)*${f(SH)});float fw=max(fwidth(p.y),.6);vec3 c=totalEmissiveRadiance;
        if(p.y>146.){ for(int l=7;l>=1;l--){float a=clamp(sL-float(l),0.,1.);if(a<=0.)continue;float o=float(l)*.012,s=1./((1.-2.*o)*${f(SW - 64)}),t=((p.x-${f(SW)}*o)/(1.-2.*o)-32.)/${f(SW - 64)};if(t<0.||t>1.)continue;
            float w=sm(t,l),k=(sm(t+s,l)-w)*${f(AMP * .92)},y=${f(MID)}-float(l)*15.-w*${f(AMP * .92)},d=abs(p.y-y)/sqrt(1.+k*k);c*=1.-.55*a*smoothstep(-1.,1.,p.y-y)*step(p.y,${f(Y1 + 16)});c+=sGR*(.6-float(l)*.055)*a*smoothstep(1.+fw,.6,d)*1.; }
          float t=(p.x-32.)/${f(SW - 64)},ty=${f(MID)}-(sThr*2.-1.)*${f(AMP)};
          if(t>=0.&&t<=1.){ float w=sm(t,0),k=(sm(t+1./${f(SW - 64)},0)-w)*${f(AMP)},y=${f(MID)}-w*${f(AMP)},d=abs(p.y-y)/sqrt(1.+k*k);vec3 q=mix(sGR,sOR,smoothstep(1.,-1.,p.y-ty));
            c=mix(c,q,smoothstep(1.7+fw,1.1,d));c+=q*(exp(-d*d/60.)*.34+exp(-d/13.)*.13);
            c=mix(c,sOR,smoothstep(.8+fw,.5,abs(p.y-ty))*step(fract(p.x/18.),.56)*.9); } }
        totalEmissiveRadiance=c*sPow; }`); };
  function drawScreen(t) { if (t - hT > .055) { hT = t; hist.unshift(Float32Array.from(W)); if (hist.length > 36) hist.pop(); } rows.set(W, 0); for (let l = 1; l < 8; l++) rows.set(hist[Math.min(hist.length - 1, l * 5)] || W, l * N); wt8.needsUpdate = true; SU.sL.value = layN(); SU.sThr.value = S.thr; SU.sPow.value = S.pow;
    const L = Math.round(layN()), k = [S.mode, S.year, S.ch, S.lastTog, tempTxt(), lrTxt(), L, S.thr.toFixed(2), S.hot, over].join(); if (k === scrKey && !T_.dirty) return; scrKey = k; T_.dirty = false;
    const g = sg; g.fillStyle = '#04100a'; g.fillRect(0, 0, SW, SH);
    g.strokeStyle = 'rgba(80,255,170,.11)'; g.lineWidth = 1; g.beginPath(); for (let x = 32; x <= SW - 32; x += 60) { g.moveTo(x + .5, Y0 - 8); g.lineTo(x + .5, Y1 + 14); } for (let y = Y0 - 8; y <= Y1 + 14; y += 48) { g.moveTo(32, y + .5); g.lineTo(SW - 32, y + .5); } g.stroke();
    g.textBaseline = 'alphabetic'; const e = C.timeline[S.year], pr = C.projects[S.ch];
    const head = (big, a, b, f = '"Space Grotesk"') => { g.fillStyle = GR; g.textAlign = 'left'; g.font = `700 104px ${f}`; g.fillText(big, 34, 122); const x = 34 + g.measureText(big).width + 30; let fs = 40; g.font = `700 ${fs}px "Noto Sans SC"`; while (g.measureText(b).width > SW - x - 34 && fs > 22) g.font = `700 ${--fs}px "Noto Sans SC"`; g.fillText(b, x, 120); g.font = '500 28px "Space Grotesk","Noto Sans SC"'; g.globalAlpha = .75; g.fillText(a, x, 66); g.globalAlpha = 1; };
    if (S.mode === 'year') head(String(e.year), e.date, e.title); else if (S.mode === 'project') head(pr.name, `${S.ch + 1} 号插孔已接通`, pr.type, '"Noto Sans SC"'); else if (S.mode === 'notice') { const n = C.notices[Math.max(0, S.lastTog)]; head(n.date.slice(5), n.level === 'urgent' ? '紧急通知' : '通知', n.title); } else if (S.mode === 'news') head('新闻', '打印中', C.news[0].title, '"Noto Sans SC"'); else head(C.name, C.en, C.slogan, '"Noto Sans SC"');
    g.font = '500 25px "JetBrains Mono","Noto Sans SC"'; [`温度 ${tempTxt()}`, `学习率 ${lrTxt()}`, `层数 ${L}`, `阈值 ${S.thr.toFixed(2)}`].forEach((s, i) => { g.fillStyle = S.hot === i ? OR : GR; g.fillText(s, 34 + i * 222, SH - 26); }); if (over) { g.fillStyle = OR; g.textAlign = 'right'; g.fillText('越过', SW - 34, SH - 26); }
    M.tex.screen.needsUpdate = true; }

  /* ── 机位 ── */
  let vw, vh, mob, st = {}, keys = [], cur = null; const D = s => vh / (2 * TAN * s), rad = Math.PI / 180;
  const slotP = M.paper.o; let px1 = 200;
  function layout() { vw = innerWidth; vh = innerHeight; mob = vw <= 860; R.setSize(vw, vh, false); cam.aspect = vw / vh;
    const fit = (tx, ty, w, h, rx, ry, rw, rh, pitch, yaw, tz = 0) => { const s = Math.min(rw / w, rh / (h * Math.cos(pitch * rad))); return { tx, ty, tz, pitch: pitch * rad, yaw: yaw * rad, D: D(s), sx: rx + rw / 2, sy: ry + rh / 2 }; };
    const bar = mob ? 50 : 56;
    if (mob) { st.top = fit(-1.2, .3, 13.4, 11, -10, vh * .205, vw + 20, vh * .5, 40, -24); st.timeline = fit(-1.7, 1.7, 11.6, 6.4, -6, bar + 4, vw + 12, vh * .47 - bar, 22, 0); st.notices = fit(3.8, -.45, 7.7, 1.6, 0, vh * .165 - 40, vw, 80, 26, 0); st.projects = fit(3.72, -3.1, 8.35, 3.2, 0, bar + 84, vw, vh * .4 - bar, 24, 0); }
    else { st.top = fit(0, .1, 18.6, 14.6, vw * .25, vh * .4, vw * .73, vh * .6, 44, -19); st.timeline = fit(-1.9, 1.35, 12, 7.3, vw * .37, bar, vw * .63, vh - bar, 27, 9); st.notices = fit(3.8, -.6, 7.9, 3.4, vw * .03, bar, vw * .53, vh - bar, 34, -13); st.projects = fit(3.8, -2.75, 8.2, 4.4, Math.max(170, vw * .16), bar, Math.min(vw * .68, 1100), vh * .56 - bar, 27, 0); }
    // 新闻：正对纸面，纸宽 = DOM 宽，出纸口贴着视口下沿
    const sw = mob ? Math.min(350, vw - 24) : Math.min(580, vw * .42), sx = mob ? vw / 2 : vw * .56, sy = vh * (mob ? .8 : .83); px1 = sw / M.paper.W; document.documentElement.style.setProperty('--sx', (sx / vw * 100) + '%'); document.documentElement.style.setProperty('--sw', sw + 'px');
    st.news = { tx: slotP.x, ty: slotP.y + .205, tz: .56, pitch: 66 * rad, yaw: 0, D: D(px1), sx, sy };
    st.contact = mob ? fit(0, 0, 17.5, 12, -30, vh * .1, vw + 60, vh * .42, 58, 32) : fit(0, 0, 19, 13, vw * .37, vh * .1, vw * .66, vh * .8, 57, 34);
    const top = id => $('#' + id).offsetTop, h = id => $('#' + id).offsetHeight, mx = document.documentElement.scrollHeight - vh;
    keys = [[0, vh * .22, 'top'], [top('timeline') - 2, top('timeline') + h('timeline') - vh, 'timeline'], [top('notices') - 2, top('notices') + h('notices') - vh, 'notices'], [top('projects') - 2, top('projects') + h('projects') - vh, 'projects'], [top('news') - vh * .12, top('news') + h('news') - vh * 1.08, 'news'], [Math.min(top('contact'), mx) - 4, 1e9, 'contact']];
    sizeTitle(); T_.lay = true; }
  const K = ['tx', 'ty', 'tz', 'pitch', 'yaw', 'D', 'sx', 'sy'], want = {}; let near = 'top', wNear = 1, wN = {};
  function goal() { const y = scrollY; wN = {}; for (let i = 0; i < keys.length; i++) { const [a, b, n] = keys[i]; if (y <= b || i === keys.length - 1) { if (y >= a || i === 0) { K.forEach(k => want[k] = st[n][k]); near = n; wNear = 1; wN[n] = 1; return; } const [, pb, pn] = keys[i - 1], t = ss(clamp((y - pb) / Math.max(1, a - pb))); K.forEach(k => want[k] = k === 'D' ? Math.exp(lerp(Math.log(st[pn].D), Math.log(st[n].D), t)) * (1 + .1 * Math.sin(t * Math.PI)) : lerp(st[pn][k], st[n][k], t)); near = t > .5 ? n : pn; wNear = Math.max(t, 1 - t); wN[n] = t; wN[pn] = 1 - t; return; } } }
  const qz = new T.Quaternion(), qx = new T.Quaternion(), ZA = new T.Vector3(0, 0, 1), XA = new T.Vector3(1, 0, 0), v3 = new T.Vector3(); let mxs = 0, mys = 0, mxT = 0, myT = 0;
  function place(dt) { if (!cur) { cur = { ...want }; } const k = calm ? 60 : 7.5; K.forEach(q => cur[q] = damp(cur[q], want[q], k, dt)); mxs = damp(mxs, mxT, 4, dt); mys = damp(mys, myT, 4, dt); const f = calm ? 0 : 1 - (wN.news || 0);
    qz.setFromAxisAngle(ZA, cur.yaw + mxs * .075 * f); qx.setFromAxisAngle(XA, cur.pitch + mys * .05 * f); cam.quaternion.copy(qz).multiply(qx); v3.set(0, 0, cur.D).applyQuaternion(cam.quaternion); cam.position.set(cur.tx + v3.x, cur.ty + v3.y, cur.tz + v3.z); cam.setViewOffset(vw, vh, vw / 2 - cur.sx, vh / 2 - cur.sy, vw, vh); cam.updateMatrixWorld(); }
  const proj = (x, y, z) => { v3.set(x, y, z).applyMatrix4(M.group.matrixWorld).project(cam); return [(v3.x * .5 + .5) * vw, (.5 - v3.y * .5) * vh]; };

  /* ── 键盘替身：每个 3D 控件一个真正可聚焦的元素 ── */
  const L = LAYOUT, px = $('#proxies'), prox = [];
  const slider = (id, label, k, r, get, set, step, txt, home) => { const e = el(`<div role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="1"></div>`); px.append(e); const up = () => { e.setAttribute('aria-valuenow', get().toFixed(2)); e.setAttribute('aria-valuetext', txt()); e.dataset.tip = `${label} ${txt()} · 方向键调节`; }; up(); e.addEventListener('focus', up);
    e.addEventListener('keydown', ev => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 3, PageDown: -3 }[ev.key]; if (d || ev.key === 'Home' || ev.key === 'End') { ev.preventDefault(); set(d ? clamp(get() + d * step) : ev.key === 'Home' ? 0 : 1); act = 1; snd.tick(); up(); } }); prox.push({ e, k, r, home, up }); };
  const button = (label, k, r, fn, home, sw) => { const e = el(`<button type="button" aria-label="${label}" ${sw ? 'role="switch"' : ''} data-tip="${label}"></button>`); px.append(e); e.addEventListener('click', () => fn()); const up = () => sw && e.setAttribute('aria-checked', sw()); up(); prox.push({ e, k, r, home, up }); return e; };
  slider('year', '年份', L.year, 1.35, () => S.yearF / 7, v => { const i = Math.round(v * 7); S.mode0 = 'year'; gotoYear(i, true); if (inTL()) return; setYear(i); }, 1 / 7, () => String(C.timeline[S.year].year), 'timeline');
  const setP = (k, h) => v => { S[k] = v; S.hot = h; hotT = 1.6; if (k === 'layers') S.layMotor = null; };
  let hotT = 0; slider('temp', '温度', L.knobs[0], .62, () => S.temp, setP('temp', 0), .05, tempTxt, 'timeline'); slider('lr', '学习率', L.knobs[1], .62, () => S.lr, setP('lr', 1), .05, lrTxt, 'timeline'); slider('layers', '层数', L.knobs[2], .62, () => S.layers, setP('layers', 2), 1 / 7, () => String(Math.round(layN())), 'timeline'); slider('thr', '阈值', L.fader, .9, () => S.thr, setP('thr', 3), .04, () => S.thr.toFixed(2), 'timeline');
  const kb = C.timeline.map((e, i) => { const b = button(`${e.year} 年键`, { x: L.keys.x0 + i * L.keys.dx, y: L.keys.y }, .5, () => press(i), 'timeline'); b.tabIndex = i ? -1 : 0; b.addEventListener('keydown', ev => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (d) { ev.preventDefault(); kb[(i + d + 8) % 8].focus(); } }); return b; });
  button('走纸', L.feed, .3, () => feed(), 'timeline'); button('电源', L.power, .3, () => power(), 'timeline', () => S.power);
  C.notices.forEach((n, i) => button(`通知拨杆${CN[i]}：${n.title}`, L.toggles[i], .42, () => setTog(i, !S.tog[i]), 'notices', () => S.tog[i]));
  prox.forEach(p => p.e.addEventListener('focus', () => { if (!p.e.matches(':focus-visible')) return; const [x, y] = proj(p.k.x, p.k.y, .3); if (x < 0 || x > vw || y < 60 || y > vh) { const s = $('#' + p.home); scrollTo({ top: s.offsetTop + 2, behavior: calm ? 'instant' : 'smooth' }); } }));
  function feed() { S.feed = Math.min(3, S.feed + 1.1); S.feedP = 1; snd.print(); buzz([8, 20, 8, 20, 8]); act = 1; }
  function power() { S.power = !S.power; S.powP = 1; snd.clack(); act = 1; }

  /* ── 指针 ── */
  const ray = new T.Raycaster(), ndc = new T.Vector2(); const pick = (x, y) => { ndc.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(M.hits, false); return h.length ? h[0].object.userData.ctrl : null; };
  const KN = { temp: L.knobs[0], lr: L.knobs[1], layers: L.knobs[2], year: L.year }; let v0 = 0; const plane = new T.Plane(ZA.clone(), -1.1), hitP = new T.Vector3(), plugT = new T.Vector3(L.jacks[0].x, L.jacks[0].y, 0);
  function down(x, y, id) { const c = pick(x, y); if (!c) return false; S.touched = true; const d = { c, id, x, y, moved: 0 };
    if (KN[c]) { const [cx, cy] = proj(KN[c].x, KN[c].y, .5), [ex] = proj(KN[c].x + (c === 'year' ? 1.2 : .5), KN[c].y, .5); d.cx = cx; d.cy = cy; d.R = Math.abs(ex - cx); d.lin = Math.hypot(x - cx, y - cy) < d.R * .34; d.v = c === 'year' ? S.yearF / 7 : S[c]; if (c === 'year') S.mode0 = 'year'; if (c === 'layers') S.layMotor = null; }
    else if (c === 'thr') d.v = S.thr; else if (c.startsWith('key')) { S.keyDown = S.keyDown || []; S.keyHold = +c.slice(3); press(S.keyHold); } else if (c.startsWith('tog')) { const i = +c.slice(3); setTog(i, !S.tog[i]); d.t0 = S.tog[i]; } else if (c.startsWith('jack')) { setCh(+c.slice(4)); } else if (c === 'feed') feed(); else if (c === 'power') power();
    S.drag = d; act = 1; document.body.style.cursor = 'grabbing'; return true; }
  function move(x, y) { const d = S.drag; if (!d) return; const dx = x - d.x, dy = y - d.y; d.x = x; d.y = y; d.moved += Math.abs(dx) + Math.abs(dy); act = 1;
    if (KN[d.c]) { let dv; if (d.lin) dv = (dx - dy) / 190; else { const rx = x - d.cx, ry = y - d.cy, r = Math.max(d.R * .5, Math.hypot(rx, ry)); dv = (rx * dy - ry * dx) / (r * Math.max(r, 1)) / (270 * rad); if (Math.hypot(rx, ry) > d.R * 2.6) dv = (dx - dy) / 260; }
      d.v = clamp(d.v + dv); if (d.c === 'year') { S.manual = d.v * 7; if (inTL()) { const [a, r] = tlRange(); scrollTo({ top: a + r * d.v, behavior: 'instant' }); } } else { const o = Math.floor(S[d.c] * 10), oL = Math.round(layN()); S[d.c] = d.v; S.hot = { temp: 0, lr: 1, layers: 2 }[d.c]; hotT = 1.6; if (d.c === 'layers' ? Math.round(layN()) !== oL : Math.floor(S[d.c] * 10) !== o) { snd.tick(); buzz(4); } } }
    else if (d.c === 'thr') { const [, a] = proj(L.fader.x, L.fader.y - L.fader.len / 2, .2), [, b] = proj(L.fader.x, L.fader.y + L.fader.len / 2, .2); d.v = clamp(d.v + dy / (b - a)); S.thr = d.v; S.hot = 3; hotT = 1.6; }
    else if (d.c === 'plug' && d.moved > 5) { S.free = true; ndc.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(ndc, cam); if (ray.ray.intersectPlane(plane, hitP)) plugT.set(clamp(hitP.x, .3, 8.5), clamp(hitP.y, -6, 0), .85); S.nearJ = nearest(); } }
  const nearest = () => { let b = -1, bd = 1.1; L.jacks.forEach((j, i) => { const q = Math.hypot(plugT.x - j.x, (plugT.y - j.y) * .7); if (q < bd) { bd = q; b = i; } }); return b; };
  function upp() { const d = S.drag; if (!d) return; S.drag = null; S.keyHold = -1; document.body.style.cursor = ''; if (d.c === 'plug') { if (S.free) { S.free = false; const i = nearest(); setCh(i < 0 ? S.ch : i); } S.nearJ = -1; }
    if (d.c === 'year') { const i = Math.round(d.v * 7); if (inTL()) gotoYear(i); else S.manual = i; } if (d.c === 'layers') S.layers = Math.round(d.v * 7) / 7; act = 1; }
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; if (e.pointerType !== 'touch' && down(e.clientX, e.clientY, e.pointerId)) { cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mxT = e.clientX / vw * 2 - 1; myT = e.clientY / vh * 2 - 1; if (S.drag) move(e.clientX, e.clientY); else if (e.target === cv) { const c = pick(e.clientX, e.clientY); S.hover = c; cv.style.cursor = c ? (KN[c] || c === 'thr' || c === 'plug' ? 'grab' : 'pointer') : ''; } else S.hover = null; });
  addEventListener('pointerup', e => { if (e.pointerType !== 'touch') upp(); }); addEventListener('pointercancel', e => { if (e.pointerType !== 'touch') upp(); });
  // 触摸：只有按在控件上才拦住滚动
  cv.addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (!S.drag && down(t.clientX, t.clientY, t.identifier)) e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { if (!S.drag) return; e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === S.drag.id) move(t.clientX, t.clientY); }, { passive: false });
  cv.addEventListener('touchend', upp); cv.addEventListener('touchcancel', upp);

  /* ── 引线 ── */
  const leads = $('#leads'); let leadKey = '';
  const chA = $$('.channels a'), pinP = $('#projects .pin'), pinN = $('#notices .pin'), fade = { timeline: $('#timeline .panel'), notices: $('#notices .panel'), projects: pinP, news: slip, side: $('.side'), contact: $('.foot') }; Object.values(fade).forEach(f => f.classList.add('fade'));
  function overlay() { const settled = Math.abs(cur.D - want.D) / want.D < .02 && Math.abs(cur.sx - want.sx) + Math.abs(cur.sy - want.sy) < 26 && Math.abs(cur.pitch - want.pitch) < .04;
    for (const n in fade) { const w = wN[n === 'side' ? 'news' : n] || 0; fade[n].classList.toggle('show', w > .86 && settled); }
    let s = '';
    if ((wN.projects || 0) > .5) { const pr = pinP.getBoundingClientRect(); const e0 = proj(L.jacks[0].x, -5.36, .1), e5 = proj(L.jacks[5].x, -5.36, .1), gap = (e5[0] - e0[0]) / 5, ty = Math.max(e0[1], e5[1]) + (mob ? 26 : 40);
      const cu = $('.channels'); cu.style.top = (ty - pr.top) + 'px'; cu.style.setProperty('--tl', (e0[0] - gap * (mob ? .5 : .62)) + 'px'); cu.style.setProperty('--tr', (vw - e5[0] - gap * (mob ? .5 : .62)) + 'px'); $('#projects h2').style.setProperty('--ty', (ty - pr.top) + 'px'); chA.forEach((a, i) => { const p = proj(L.jacks[i].x, -5.36, .1); a.style.left = p[0] + 'px'; a.style.setProperty('--w', Math.max(40, gap - 8) + 'px'); if ((wN.projects) > .86 && settled && Math.abs(pr.top) < 3) { const j = i === S.ch ? proj(L.jacks[i].x, L.jacks[i].y - 1.28, 0) : p; s += `<path class="${i === S.ch ? 'hot' : ''}" d="M${j[0].toFixed(1)} ${j[1].toFixed(1)}L${p[0].toFixed(1)} ${p[1].toFixed(1)}L${p[0].toFixed(1)} ${ty.toFixed(1)}"/>`; } }); }
    if ((wN.notices || 0) > .86 && settled && !mob && Math.abs(pinN.getBoundingClientRect().top) < 3) S.tog.forEach((on, i) => { if (!on) return; const p = proj(L.toggles[i].x, L.toggles[i].y, .75), r = tapes.children[i].firstChild.getBoundingClientRect(), y = r.top + r.height / 2; s += `<path class="hot" d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${p[0].toFixed(1)} ${y.toFixed(1)}L${(r.left - 6).toFixed(1)} ${y.toFixed(1)}"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4"/>`; });
    if (s !== leadKey) { leads.innerHTML = s; leadKey = s; }
    if (document.activeElement && px.contains(document.activeElement)) { const p = prox.find(q => q.e === document.activeElement), a = proj(p.k.x, p.k.y, .2), b = proj(p.k.x + p.r, p.k.y, .2), r = Math.hypot(b[0] - a[0], b[1] - a[1]); p.e.style.cssText += `;width:${r * 2}px;height:${r * 2}px;transform:translate(${a[0] - r}px,${a[1] - r}px)`; p.up(); } }

  /* ── 主循环 ── */
  const plugP = plugT.clone().add(new T.Vector3(0, 0, .6)), plugV = new T.Vector3(), tmp = new T.Vector3(); let last = 0, T0 = 0, running = true, tickOff = 0, tickW = 200, flat = 1, kd = new Float32Array(8), tg = S.tog.map(v => v ? 1 : 0), btnA = [0, 0], over2 = 0, bumpV = 0, ledA = 0;
  const detent = v => { const r = Math.round(v), w = v - r; return r + Math.sign(w) * Math.pow(Math.abs(w) * 2, 2.1) / 2; };
  // 掉帧就自动降一点渲染分辨率，不牺牲交互
  let slow = 0, fast = 0, q0 = R.getPixelRatio(), q = q0; const govern = raw => { if (raw > .2) return; slow = raw > .0235 ? slow + raw : Math.max(0, slow - raw * .6); if (slow > 1.1 && q > Math.max(.8, q0 * .62)) { q = Math.max(.8, q * .86); slow = 0; R.setPixelRatio(q); T_.title = true; } };
  function frame(now) { if (!running) return; requestAnimationFrame(frame); const t = now / 1000; if (last && t - T0 > 1.5) govern(t - last); if (!T0) T0 = t; const dt = Math.min(.05, last ? t - last : .016); last = t; const up = t - T0, wt = calm ? 1.3 : t; let moving = act > 0; act = 0;
    goal(); place(dt);
    // 年份：滚动、旋钮、按键三者同源
    const [a, r] = tlRange(), p = (scrollY - a) / r; let yv; const inSec = p > -.02 && p < 1.02; if (inSec) { yv = clamp(p) * 7; S.manual = null; S.mode0 = null; } else if (S.manual != null) yv = S.manual; else yv = scrollY < a ? (scrollY < vh * .3 ? 7 : 0) : 7;
    const yT = detent(yv), oy = S.yearF; S.yearF = damp(S.yearF, yT, calm ? 60 : (S.drag && S.drag.c === 'year' ? 30 : 10), dt); if (Math.abs(oy - S.yearF) > .0005) moving = true; const yi = clamp(Math.round(S.yearF), 0, 7); if (yi !== S.year) setYear(yi);
    if (S.layMotor != null && !(S.drag && S.drag.c === 'layers')) { S.layers = damp(S.layers, S.layMotor, 7, dt); moving = true; if (Math.abs(S.layers - S.layMotor) < .002) { S.layers = S.layMotor; S.layMotor = null; } }
    hotT -= dt; if (hotT < 0) S.hot = -1; S.mode = near === 'timeline' ? 'year' : near === 'notices' ? 'notice' : near === 'projects' ? 'project' : near === 'news' ? 'news' : (S.mode0 || 'idle');
    // 开机
    const bootK = calm ? 1 : clamp((up - .25) / .5), fl = up < .9 && !calm ? (Math.sin(up * 70) > -.2 ? 1 : .3) : 1; S.pow = damp(S.pow, S.power ? bootK * fl : 0, 16, dt);
    signal(calm ? 0 : dt, wt); drawScreen(t);
    // 控件姿态
    const AR = 135 * rad, ang = v => AR - 2 * AR * v; M.year.rotation.z = ang(S.yearF / 7); M.knobs[0].rotation.z = ang(S.temp); M.knobs[1].rotation.z = ang(S.lr); M.knobs[2].rotation.z = ang(S.layers); M.fader.position.y = L.fader.y - L.fader.len / 2 + L.fader.len * S.thr; M.faderHit.position.y = L.fader.y;
    for (let i = 0; i < 8; i++) { const hold = S.keyHold === i, bootP = !calm && up > .35 && up < 1.5 ? Math.max(0, 1 - Math.abs(up - .5 - i * .075) * 9) : 0; if (S.keyDown && S.keyDown[i] && !hold) S.keyDown[i] = Math.max(0, S.keyDown[i] - dt * 6); const d = Math.max(hold ? 1 : 0, S.keyDown && S.keyDown[i] ? 1 : 0, bootP, S.hover === 'key' + i ? .18 : 0); if (Math.abs(kd[i] - d) > .002) moving = true; kd[i] = damp(kd[i], d, 28, dt); M.keys[i].position.z = -.19 * kd[i]; M.keyLed[i](S.pow * Math.max(i === S.year ? 1 : 0, bootP)); }
    M.toggles.forEach((g, i) => { const q = S.tog[i] ? 1 : 0; if (Math.abs(tg[i] - q) > .002) moving = true; tg[i] = damp(tg[i], q, 22, dt); g.rotation.x = lerp(.44, -.44, tg[i]); const n = C.notices[i], bl = n.level === 'urgent' ? (calm || t % 1.1 < .55 ? 1 : .12) : S.tog[i] ? 1 : n.level === 'important' ? .5 : .32; M.toggleLed[i](S.pow * bl); });
    S.feedP = damp(S.feedP || 0, 0, 7, dt); S.powP = damp(S.powP || 0, 0, 7, dt); M.feed.position.z = -.08 * S.feedP; M.power.position.z = -.08 * S.powP; if (S.feedP + S.powP > .01) moving = true;
    over2 = damp(over2, over, 14, dt); M.ledThr(over2 * S.pow); M.ledPow(S.pow);
    // 点阵走字
    if (T_.tick) { const k = S.lastTog, n = C.notices[k < 0 ? 0 : k]; tickW = TEX.ticker(M.matrixCanvas, `${n.title}    `); tickW = Math.max(80, tickW); M.matrix.uniforms.w.value = tickW; M.tex.matrix.needsUpdate = true; tickOff = -10; T_.tick = false; }
    tickOff += calm ? 0 : dt * 13; M.matrix.uniforms.off.value = Math.max(0, tickOff) % tickW; M.matrix.uniforms.on.value = S.pow;
    // 插头：抬起 → 平移 → 插入
    if (!S.free) { const j = L.jacks[S.ch], dxy = Math.hypot(plugP.x - j.x, plugP.y - j.y); plugT.set(j.x, j.y, dxy > .07 ? .95 : 0); if (dxy > .07 && plugP.z < .45) { plugT.x = plugP.x; plugT.y = plugP.y; } if (!S.landed && dxy < .07 && plugP.z < .06) { S.landed = true; if (up > 2) { snd.jack(); buzz(12); bump = 1; M.cable.kick(.03); } } }
    if (calm) plugP.copy(plugT); else { tmp.subVectors(plugT, plugP).multiplyScalar(S.free ? 320 : 210); plugV.addScaledVector(tmp, dt).multiplyScalar(Math.exp(-(S.free ? 26 : 23) * dt)); plugP.addScaledVector(plugV, dt); if (plugP.z < 0) { plugP.z = 0; plugV.z = 0; } }
    M.plugB.position.copy(plugP); M.plugHit.position.set(plugP.x, plugP.y, plugP.z + .85); M.jackLed.forEach((l, i) => l(S.pow * (S.free ? (S.nearJ === i ? 1 : .15) : i === S.ch && S.landed ? 1 : 0)));
    if (M.cable.energy > 2e-6 || plugV.lengthSq() > 1e-5 || S.free || moving || up < 3) { const oe = M.cable.energy; M.cable.step(M.plugA.position, plugP, up < .1 ? .033 : dt); if (up < .1) for (let i = 0; i < 50; i++) M.cable.step(M.plugA.position, plugP, .033); if (oe > 2e-6) moving = true; }
    // 纸
    S.feed = damp(S.feed, 0, S.feed > .8 ? .25 : .5, dt); const wn = wN.news || 0, rs = slip.getBoundingClientRect(), slotY = cur.sy, domFlat = Math.max(.6, (slotY - rs.top) / px1), idle = lerp(.62, 1.25, calm ? 1 : clamp((up - .5) * 1.4)) + S.feed; const nf = lerp(idle, Math.min(domFlat, vh / px1 + 1.4), wn > .5 ? 1 : ss(wn * 2)); const of = flat; flat = damp(flat, nf, wn > .95 ? 40 : 9, dt); if (Math.abs(of - flat) > .0004 || (!calm && wn < .5)) { M.paper.set(flat, calm ? 0 : Math.sin(t * .9) * .25 * (1 - wn), 1); if (Math.abs(of - flat) > .0004) moving = true; }
    if (wn > .3) slip.style.clipPath = `inset(0 -10px ${Math.max(0, rs.bottom - slotY + 4)}px -10px)`;
    document.documentElement.style.setProperty('--foot', (wN.contact || 0).toFixed(3));
    // 机身对点击的回弹
    if (bump) { bumpV -= bump * .5; bump = 0; } bumpV += -M.group.position.z * 900 * dt; bumpV *= Math.exp(-22 * dt); M.group.position.z += bumpV * dt; if (wn > .5 || calm) { M.group.position.z = 0; bumpV = 0; }
    // 巨字
    const ty = h1r.y - scrollY; title.visible = ty + h1r.h > 0; if (T_.title) { sizeTitle(); T_.title = false; } const u = title.material.uniforms; u.rect.value.set(h1r.x, ty, h1r.w, h1r.h); u.H.value = vh; u.dpr.value = R.getPixelRatio(); u.thr.value = S.thr; u.lay.value = layN(); u.heat.value = S.temp; u.tm.value = wt; u.pow.value = S.pow;
    M.wire.visible = scrollY > keys[3][1]; overlay(); if (moving || up < 2.5) R.shadowMap.needsUpdate = true; const still = !moving && !S.drag && Math.abs(cur.D - want.D) + Math.abs(cur.sx - want.sx) + Math.abs(cur.sy - want.sy) < .5 && Math.abs(mxs - mxT) + Math.abs(mys - myT) < .02; if (q < q0 && still && (odd = !odd)) return; R.render(scene, cam); }
  let odd = false;
  addEventListener('resize', () => { layout(); act = 1; }); new ResizeObserver(() => layout()).observe($('main'));
  document.addEventListener('visibilitychange', () => { const v = !document.hidden; if (v && !running) { running = true; last = 0; requestAnimationFrame(frame); } else if (!v) running = false; });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); running = false; document.body.classList.remove('gl'); document.body.classList.add('flat'); });
  layout(); requestAnimationFrame(frame);
  window.__dbg = { M, S, cam, proj, R, st };
})();
