/* 场景：着色器、阴影、昼夜波、镜头、动画。对外暴露 window.SCENE.start(api) */
(function () {
  'use strict';
  const { Vol, mesh, geometry, bake, blocked, hash } = VOX;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}`;

  const TM = `vec3 TM(vec3 c){ float m=max(c.r,max(c.g,c.b)); if(m>.72){ float k=.72+.28*(1.-exp(-(m-.72)/.5)); c=mix(c*(k/m),vec3(k),smoothstep(1.2,4.5,m)*.55); } return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); }`;
  // 每个体素面只算一次光：阴影、烘焙灯光、昼夜波都在顶点阶段按“面心”求值，片元只做描边与色调
  const VS = dyn => `
    ${dyn ? '#define DYN' : ''}
    precision highp float; precision highp sampler2D;
    in vec4 aN; in vec4 aC; in vec4 aD;
    #ifndef DYN
    in vec4 aL0; in vec4 aL1; in vec4 aL2;
    #endif
    uniform vec3 uLC[12]; uniform vec3 uLP[12]; uniform float uLR[12]; uniform float uVis[12]; uniform float uOn[16]; uniform float uT;
    uniform vec3 uSw,uSunDir,uHi0,uHi1; uniform float uR,uFrom,uTo,uHi,uFlash; uniform mat4 uSM; uniform sampler2D uShadow,uShadow2; uniform float uGlow;
    out vec3 vP; out float vAO; flat out vec3 vNL; flat out vec3 vA; flat out vec3 vB; flat out vec3 vG;
    ${NOISE}
    const float EG[15]=float[15](0.,1.,1.05,1.5,1.9,.62,1.8,1.3,1.15,.95,1.0,.68,1.25,1.15,.72);
    float sh(vec3 p){ vec4 q=uSM*vec4(p,1.); vec3 c=q.xyz*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 1.; return step(c.z-.0016,min(textureLod(uShadow,c.xy,0.).r,textureLod(uShadow2,c.xy,0.).r)); }
    void main(){
      vec3 n=sign(aN.xyz)*step(.5,abs(aN.xyz)); vec3 N=normalize(mat3(modelMatrix)*n); vNL=n; vP=position; vAO=.52+.48*aD.x;
      int k=int(aN.w*127./30.+.5); float a=(k==1||k==2)?1.:-1., b=k>=2?1.:-1.;
      vec3 off=n.x>.5?vec3(0,a,b):n.x<-.5?vec3(0,b,a):n.y>.5?vec3(b,0,a):n.y<-.5?vec3(a,0,b):n.z>.5?vec3(a,b,0):vec3(b,a,0);
      vec4 w4=modelMatrix*vec4(position,1.); vec3 F=(modelMatrix*vec4(position-off*.5,1.)).xyz; vec3 cw=F-N*.5, sp=F+N*.65;
      gl_Position=projectionMatrix*viewMatrix*w4;
      vec3 al=pow(aC.rgb,vec3(2.2)); float sk=mix(.42,1.,aD.y);
      int g=int(aD.z*255.+.5); float ph=aD.w*255., E=0., Ed=0.;
      if(g>0){ float bl=1.; if(ph>0.){ if(g==6) bl=.55+.45*sin(uT*1.7+ph*1.9); else bl=step(.32,fract(ph*.137+uT*(.35+fract(ph*.311)*1.3))); } E=uOn[g]*(.12+.88*bl)*EG[g]*(g==10?1.+uOn[15]:1.); Ed=g==13?1.:(g==14?0.:(g==10?.55+uOn[15]:g==8?.55:.35*bl)); }
      vA=vec3(0.); vB=vec3(0.); if(uGlow>.5){ vG=al*E*mix(uFrom,uTo,step(distance(cw,uSw),uR)); return; }
      if(uHi>0.&&all(greaterThan(cw,uHi0))&&all(lessThan(cw,uHi1))) al=mix(al,al*1.18+vec3(.10,.085,.03),uHi*(.65+.35*sin(uT*5.)));
      float ndl=max(dot(N,uSunDir),0.), s=0.;
      if(ndl>0.){ vec3 t=normalize(cross(uSunDir,vec3(0,1,0))), q=cross(uSunDir,t); s=(sh(sp+t*.42+q*.18)+sh(sp-t*.42-q*.18)+sh(sp-t*.18+q*.42)+sh(sp+t*.18-q*.42))*.25; }
      float h=h31(floor(cw)); float wv=smoothstep(0.,1.,(uR-distance(cw,uSw)-h*9.)/3.5), nt=mix(uFrom,uTo,wv), band=wv*(1.-wv)*4.*uFlash;
      vec3 hemi=mix(vec3(1.02,.90,.80),vec3(.80,.86,.86),N.y*.5+.5); float face=N.y>.5?1.:(abs(N.z)>abs(N.x)?.93:.78);
      vec3 A=vec3(0.),B=vec3(0.);
      if(nt<1.){ A+=al*hemi*(sk*face*.86)*(1.-nt); B+=al*(vec3(1.,.88,.66)*(ndl*s*.92)+Ed*.5)*(1.-nt); }
      if(nt>0.){
        vec3 L=vec3(0.);
        #ifdef DYN
          for(int i=0;i<12;i++){ if(uVis[i]<.01) continue; vec3 d=uLP[i]-F; float q=dot(d,d); float nl=dot(normalize(d),N)*.7+.3; L+=uLC[i]*max(nl,0.)*uVis[i]/(1.+q/(uLR[i]*uLR[i])); }
        #else
          vec4 l0=aL0*aL0,l1=aL1*aL1,l2=aL2*aL2;
          L=uLC[0]*l0.x+uLC[1]*l0.y+uLC[2]*l0.z+uLC[3]*l0.w+uLC[4]*l1.x+uLC[5]*l1.y+uLC[6]*l1.z+uLC[7]*l1.w+uLC[8]*l2.x+uLC[9]*l2.y+uLC[10]*l2.z+uLC[11]*l2.w;
        #endif
        vec3 r=cw+uSunDir*(max(0.,cw.x+1.)/max(.001,-uSunDir.x)); float win=step(20.,r.y)*step(r.y,50.)*step(18.,r.z)*step(r.z,53.); float inside=step(-.5,cw.x)*step(-.5,cw.z)*step(-.5,cw.y);
        float moon=ndl*s*mix(.35,win,inside);
        A+=al*(vec3(.030,.074,.088)*sk*(.7+.3*N.y)+L*.8)*nt; B+=al*(L*.2+vec3(.30,.62,.66)*moon*.95+E*1.25)*nt;
      }
      B+=mix(vec3(.05,.55,.5),vec3(1.4,.9,.25),step(uTo,.5))*band*(.35+.65*h);
      vA=A; vB=B; vG=al*E*nt;
    }`;
  const FS = () => `
    precision highp float;
    in vec3 vP; in float vAO; flat in vec3 vNL; flat in vec3 vA; flat in vec3 vB; flat in vec3 vG; uniform float uPx,uGlow; out vec4 o;
    ${TM}
    void main(){
      if(uGlow>.5){ o=vec4(vG,1.); return; }
      vec2 f=abs(vNL.x)>.5?vP.yz:(abs(vNL.y)>.5?vP.xz:vP.xy); f=min(fract(f),1.-fract(f));
      float ln=(1.-smoothstep(uPx*.2,uPx*1.3,min(f.x,f.y)))*clamp(1.1-uPx*4.2,0.,1.);
      o=vec4(TM((vA*vAO+vB)*(1.-ln*.13)),1.);
    }`;
  const DVS = `in vec4 aN; void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`;

  const SKYF = `precision highp float; in vec2 vU; out vec4 o; uniform vec2 uRes; uniform float uT,uCell,uNight,uAz,uGlow; ${TM} 
    ${NOISE}
    float bay(vec2 p){ ivec2 i=ivec2(mod(p,4.)); int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i.x+i.y*4])+.5)/16.; }
    vec3 G(vec3 c){return pow(c,vec3(2.2));}
    float cloud(vec2 p,float sp,float y0,float seed){ float x=p.x+uT*sp; float k=floor(x/90.); float u=mod(x,90.); float r=h31(vec3(k,seed,1.)); if(r<.35) return 0.; float cx=45.; float yy=p.y-(y0+r*26.); float s=0.; for(int i=0;i<4;i++){ float f=float(i); float a=h31(vec3(k,f,seed)); vec2 q=vec2(u-cx-(f-1.5)*9.,yy-a*3.); q=floor(q/2.)*2.; s=max(s,step(abs(q.x),7.+a*5.)*step(abs(q.y-a*2.),2.+a*4.)); } return s*step(0.,yy+2.); }
    void main(){
      vec2 p=floor(gl_FragCoord.xy*(uGlow>.5?4.:1.)/uCell); vec2 R=floor(uRes/uCell); float v=p.y/R.y; float b=bay(p);
      float q=floor(v*7.+b)/7.;
      vec3 day=mix(G(vec3(.80,.95,.86)),G(vec3(.42,.83,.80)),q);
      float c=uNight>.99||uGlow>.5?0.:max(cloud(p,1.2,R.y*.62,1.),cloud(p+vec2(37.,0.),2.1,R.y*.80,2.)); day=mix(day,G(vec3(.95,1.,.97)),c*.8);
      vec3 ni=mix(G(vec3(.075,.215,.235)),G(vec3(.025,.075,.105)),q);
      float st=h31(vec3(p,7.)); float tw=.6+.4*sin(uT*2.+st*900.); ni+=step(.9972,st)*tw*vec3(.8,.95,.85)*smoothstep(.35,.7,v);
      vec2 mc=vec2(R.x*.5+min(R.x*.42,R.y*.72)-6.,R.y*.80); float md=length(floor((p-mc))+.5); float mo=step(md,9.5)*step(8.5,length(p-mc-vec2(5.,3.)));
      if(uGlow>.5){ o=vec4(mo*vec3(.8,.66,.34)*uNight,1.); return; } ni+=mo*vec3(1.05,.92,.55); ni+=vec3(.05,.075,.05)*step(md+b*6.,20.)+vec3(.025,.04,.03)*step(md+b*8.,34.);
      for(int L=0;L<2;L++){ float l=float(L); float x=p.x+floor(uAz*(26.+l*34.))+l*400.; float bw=11.+l*4.; float k=floor(x/bw); float u=mod(x,bw); float ht=floor((.09+.13*h31(vec3(k,l,3.))-l*.05)*R.y*1.15); 
        if(p.y<ht&&u<bw-step(.6,h31(vec3(k,l,9.)))*2.){ day=mix(day,G(l<.5?vec3(.62,.89,.82):vec3(.52,.83,.77)),1.); ni=l<.5?G(vec3(.06,.165,.19)):G(vec3(.04,.115,.145)); vec2 wq=vec2(mod(u,3.),mod(p.y,4.)); float wi=step(1.,wq.x)*step(2.,wq.y)*step(.80,h31(vec3(floor(x/3.),floor(p.y/4.),l)))*step(p.y,ht-2.); ni+=wi*vec3(.75,.46,.14)*(.35+.4*l); } }
      o=vec4(TM(mix(day,ni,uNight)),1.); }`;
  const QV = 'out vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const BLUR = 'precision highp float; in vec2 vU; out vec4 o; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture(t,vU).rgb*.227; c+=(texture(t,vU+d*1.385).rgb+texture(t,vU-d*1.385).rgb)*.316; c+=(texture(t,vU+d*3.231).rgb+texture(t,vU-d*3.231).rgb)*.0703; o=vec4(c,1.); }';
  const MIXF = 'precision highp float; in vec2 vU; out vec4 o; uniform sampler2D a,b,c; uniform float k; void main(){ vec2 q=vU-.5; vec3 g=texture(a,vU).rgb*.42+texture(b,vU).rgb*.62+texture(c,vU).rgb*.75; g=1.-exp(-g*k); g=pow(g,vec3(.72)); o=vec4(g*.8,1.); }';

  function start(api) {
    const { canvas, reduced, mobile } = api, R = ROOM, E = R.E;
    const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false });
    gl.autoClear = false; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping;
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900), sunCam = new THREE.OrthographicCamera(-112, 112, 92, -92, 10, 420);
    const SMS = mobile ? 1024 : 2048, smT = new THREE.WebGLRenderTarget(SMS, SMS, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const smD = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    for (const t of [smT, smD]) { t.depthTexture = new THREE.DepthTexture(t.width, t.width, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; }

    const swPos = new THREE.Vector3(1, 30, 75);
    const U = { uLC: { value: R.LIGHTS.map(() => new THREE.Vector3()) }, uLP: { value: R.LIGHTS.map(l => { const a = l.s.reduce((p, s) => [p[0] + s[0], p[1] + s[1], p[2] + s[2]], [0, 0, 0]).map(x => x / l.s.length); return new THREE.Vector3(...a); }) }, uLR: { value: R.LIGHTS.map(l => l.r * 1.1) }, uOn: { value: new Array(16).fill(0) }, uT: { value: 0 }, uSw: { value: swPos }, uSunDir: { value: new THREE.Vector3(-.5, .8, .3).normalize() }, uHi0: { value: new THREE.Vector3() }, uHi1: { value: new THREE.Vector3() }, uHi: { value: 0 }, uR: { value: 999 }, uFrom: { value: 0 }, uTo: { value: 0 }, uPx: { value: .15 }, uFlash: { value: 1 }, uGlow: { value: 0 }, uSM: { value: new THREE.Matrix4() }, uShadow: { value: smT.depthTexture }, uShadow2: { value: smD.depthTexture } };
    U.uLP.value[5].set(60, 60, 30); U.uLR.value[5] = 46;
    const mat = (dyn, extra = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS(dyn), fragmentShader: FS(), uniforms: Object.assign({}, U, extra), side: THREE.FrontSide });
    const depthMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: DVS, fragmentShader: 'precision lowp float; out vec4 o; void main(){o=vec4(1.);}', side: THREE.DoubleSide });

    /* 静态房间 */
    const room = api.vol, M = mesh(room, false), G = geometry(M), Ls = [0, 1, 2].map(() => new Uint8Array(M.n * 16));
    Ls.forEach((a, i) => G.setAttribute('aL' + i, new THREE.BufferAttribute(a, 4, true)));
    const roomMesh = new THREE.Mesh(G, mat(false)); roomMesh.frustumCulled = false; scene.add(roomMesh);
    const baker = bake(room, M, R.LIGHTS, Ls); let baked = false;
    const stepBake = ms => { if (baked) return; const t = performance.now(); let r; do { r = baker.next(); } while (!r.done && performance.now() - t < ms); if (r.done) { baked = true; Ls.forEach((_, i) => { G.getAttribute('aL' + i).needsUpdate = true; }); } };

    /* 天空 */
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: true, depthWrite: false, vertexShader: 'out vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: SKYF, uniforms: { uRes: { value: new THREE.Vector2() }, uT: U.uT, uCell: { value: 4 }, uNight: { value: 0 }, uAz: { value: 0 }, uGlow: U.uGlow } }));
    sky.frustumCulled = false; sky.renderOrder = 3; scene.add(sky);

    /* 动态物体：每个角色一份可见性 */
    const actors = [];
    const actor = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); const vis = { value: new Array(12).fill(0) }; const m = mat(true, { uVis: vis }); g.userData = { vis, m, last: -9 }; scene.add(g); actors.push(g); return g; };
    const part = (a, parent, vol, x, y, z) => { const me = new THREE.Mesh(vol.geo || (vol.geo = geometry(mesh(vol, true, 0))), a.userData.m); me.position.set(x, y, z); me.frustumCulled = false; parent.add(me); return me; };
    const refreshVis = (a, t) => { if (t - a.userData.last < .15) return; a.userData.last = t; const p = a.position, v = a.userData.vis.value; for (let i = 0; i < 12; i++) { const l = U.uLP.value[i], RR = R.LIGHTS[i].R * 1.1, d = Math.hypot(l.x - p.x, l.y - p.y - 12, l.z - p.z); let k = 0; if (d < RR || i === 5) { k = i === 5 ? .55 : (1 - (d / RR) ** 2) * (blocked(room, p.x + 4, p.y + 26, p.z + 4, l.x + 4, l.y + 22, l.z + 4) ? .3 : 1); } v[i] = t < .3 ? k : lerp(v[i], k, .4); } };

    const P = R.C, cast = api.cast, people = {};
    function mk(id, opt, x, y, z, ry, pose) {
      const a = actor(x, y, z), p = R.person(opt), g = new THREE.Group(); a.add(g); const h = pose === 'sit' ? 2 : 5; const u = { a, g, pose, ry, home: [x, y, z, ry], hop: 0, h };
      u.body = part(a, g, p.body, 0, h, 0); u.head = part(a, g, p.head, 0, h + 7, 0); u.al = part(a, g, p.arm, -4, h + 6, 0); u.ar = part(a, g, p.arm, 4, h + 6, 0); p.arm.geo && 0; u.ll = part(a, g, p.leg, -2, h, 0); u.lr = part(a, g, p.leg, 1, h, 0);
      if (pose === 'sit') { u.ll.rotation.x = u.lr.rotation.x = -1.45; } a.rotation.y = ry; people[id] = u; return u;
    }
    const PI = Math.PI;
    mk('admin', cast.admin, 15, 0, 20, PI * .25); mk('host', cast.host, 111, 0, 55, PI * .25); mk('queue', cast.queue, 38, 0, 20, PI * .9); mk('reader', cast.reader, 15, 0, 47, PI * .3);
    mk('coder', cast.coder, 55, 7, 22, PI, 'sit'); mk('live', cast.live, 79, 7, 22, PI, 'sit'); mk('mimic', cast.mimic, 62, 0, 44, PI * .5); mk('gamer', cast.gamer, 36, 7, 84, PI, 'sit'); mk('walker', cast.walker, 40, 0, 32, 0);
    people.gamer.home = [47, 7, 84, PI];
    { const u = people.host; part(u.a, u.g, R.banner(), 5, 0, 2); u.ar.rotation.x = -1.2; }
    { const u = people.reader; u.bk = part(u.a, u.g, R.book(), 0, 9, 5); u.al.rotation.x = u.ar.rotation.x = -1.1; }
    const cat = actor(43, 2, 53), catB = part(cat, cat, R.cat(), 0, 0, 0); const tail = []; { let par = cat; for (let i = 0; i < 4; i++) { const v = new Vol(2, 4, 2, 1, 0, 1); v.box(-1, 0, -1, 2, 3, 2, i > 1 ? '#1b2430' : '#fffaf0'); const me = part(cat, par, v, 0, i ? 2.6 : 1, i ? 0 : -4.6); par = me; tail.push(me); } }
    const bot = actor(43, 0, 53); part(bot, bot, R.roomba(), 0, 0, 0);
    const lin = actor(84, 0, 60); part(lin, lin, R.robot(), 0, 0, 0);
    // 机械臂
    const arm = actor(80, 11, 44), AP = R.armParts(); part(arm, arm, AP.base, 0, 0, 0); const aYaw = new THREE.Group(); aYaw.position.y = 5; arm.add(aYaw); const a1 = part(arm, aYaw, AP.l1, 0, 1, 0), a2 = part(arm, a1, AP.l2, 0, 13, 0), a3 = part(arm, a2, AP.hand, 0, 11, 0);
    // 指示物
    const bangs = [2, 1, 0, 0].map((k, i) => { const b = actor(0, 0, 0); part(b, b, R.bang(k), 0, 0, 0); return b; }), ptr = actor(0, 0, 0); part(ptr, ptr, R.arrow(), 0, 0, 0);
    // 挂钟指针
    const hands = [2.4, 3.6].map((L, i) => { const a = actor(37.5, 46.5, 1.3), v = new Vol(1, 4, 1, 0, 0, 0); v.box(0, 0, 0, 1, Math.round(L), 1, i ? P.ink : P.cobalt); part(a, a, v, -.5, 0, -.4); return a; });
    // 小颗粒：气泡、蒸汽、Zzz、水滴、声波
    const puffs = []; { const v = new Vol(2, 2, 2, 1, 1, 1); v.box(-1, -1, -1, 2, 2, 2, '#ffffff'); const v2 = new Vol(2, 2, 2, 1, 1, 1); v2.box(-1, -1, -1, 2, 2, 2, '#8dff5a', E.on); const v3 = new Vol(2, 2, 2, 1, 1, 1); v3.box(-1, -1, -1, 2, 2, 2, '#5fc8ee');
      const add = (vol, fn) => { const a = actor(0, -50, 0); part(a, a, vol, 0, 0, 0); puffs.push({ a, fn }); };
      for (let i = 0; i < 6; i++) add(v2, (t, a, N) => { const sp = api.fx.pot > 0 ? 2.4 : .55, k = (t * sp + i / 6) % 1, r = hash(i, Math.floor(t * sp + i / 6), 4), q = hash(i, Math.floor(t * sp + i / 6), 8); a.position.set(74 + (r - .5) * 8, 8 + k * (12 + 20 * (sp > 1)), 76 + (q - .5) * 8); a.scale.setScalar((1 - k) * 1.1 * (.5 + r)); });
      for (let i = 0; i < 4; i++) add(v, (t, a) => { const k = (t * .32 + i / 4) % 1; a.position.set((i % 2 ? 36.5 : 100.5) + Math.sin(k * 5 + i) * 1.2, (i % 2 ? 11 : 4) + k * 11, i % 2 ? 63.5 : 89.5); a.scale.setScalar(Math.sin(k * PI) * .55); });
      add(v3, (t, a) => { const k = (t * .6) % 1; a.position.set(7, 47, 90); if (k < .8) { a.position.set(10 + k * 7, 47 - k * k * 62, 91 + k * 2); a.scale.setScalar(.5); } else a.scale.setScalar(.001); });
      for (let i = 0; i < 3; i++) add(v, (t, a, N) => { const k = (t * .35 + i / 3) % 1; a.position.set(51 - k * 4 + Math.sin(k * 6), 14 + k * 14, 84); a.scale.setScalar(N > .5 ? (.4 + k * .8) * (1 - k * k) : .001); });
    }
    const ringM = new THREE.MeshBasicMaterial({ color: 0x5b8cff, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }); const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 4, 1, PI / 4), ringM.clone()); m.rotation.x = -PI / 2; m.position.set(66.5, 14.6, 93.5); m.renderOrder = 5; scene.add(m); return m; });

    /* 屏幕 */
    let qk = 0, qn = 0; const screens = [], SVS = 'out vec2 vU; out vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
    const SFS = `precision highp float; uniform float uGlow; ${TM} in vec2 vU; in vec3 vW; out vec4 o; uniform sampler2D uTex; uniform float uLit,uR,uFrom,uTo; uniform vec3 uSw; void main(){ vec3 t=pow(texture(uTex,vU).rgb,vec3(2.2)); float w=step(distance(vW,uSw),uR); float n=mix(uFrom,uTo,w); o=vec4(uGlow>.5?t*uLit*n*.7:TM(t*mix(.92,uLit*1.5+.02,n)),1.); }`;
    const screen = (x, y, z, w, h, axis, lit, draw, pw = 3) => { const c = document.createElement('canvas'); c.width = w * pw; c.height = h * pw; const tx = new THREE.CanvasTexture(c); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; const l = { value: 0 }; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SVS, fragmentShader: SFS, uniforms: { uTex: { value: tx }, uGlow: U.uGlow, uLit: l, uR: U.uR, uFrom: U.uFrom, uTo: U.uTo, uSw: U.uSw } })); if (axis === 'x') m.rotation.y = PI / 2; m.position.set(x, y, z); scene.add(m); screens.push({ g: c.getContext('2d'), w: c.width, h: c.height, tx, l, lit, draw, m }); };
    const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
    screen(54.5, 19.5, 6.08, 15, 9, 'z', 1, (g, w, h, t) => { px(g, '#0f1f24', 0, 0, w, h); px(g, '#24444b', 0, 0, w, 3); px(g, '#ff5a3c', 1, 1); px(g, '#ffc72e', 3, 1); px(g, '#37c871', 5, 1); const o = Math.floor(t * 3); for (let r = 0; r < 7; r++) { const k = r + o; let x = 2 + Math.floor(hash(k, 1, 1) * 4) * 2; for (let s = 0; s < 4; s++) { const L = 2 + Math.floor(hash(k, s, 2) * 7); if (x + L > w - 2) break; px(g, ['#7dffea', '#ffc72e', '#ffffff', '#ff8a70', '#7ddc5a'][Math.floor(hash(k, s, 3) * 5)], x, 5 + r * 3, L, 1); x += L + 2; } } });
    screen(68.5, 21, 5.08, 7, 12, 'z', 1, (g, w, h, t) => { px(g, '#0b1a1e', 0, 0, w, h); for (let i = 0; i < h; i += 6) px(g, '#1c3a40', 0, i, w, 1); const o = t * 2; for (let i = 0; i < w - 2; i++) { const s = i + Math.floor(o), k = (s % 60) / 60; const y = 4 + (1 - Math.exp(-k * 4)) * 24 + (hash(s, 1, 1) - .5) * 5; px(g, '#ff5a3c', 1 + i, y, 1, 2); const y2 = 32 - (1 - Math.exp(-k * 3)) * 20 + (hash(s, 2, 1) - .5) * 3; px(g, '#37ff8b', 1 + i, y2, 1, 1); } });
    screen(79.5, 18.5, 7.08, 9, 7, 'z', 1, (g, w, h, t) => { px(g, '#fff1d2', 0, 0, w, h); px(g, '#2447ff', 0, 0, w, 3); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = .5 + .5 * Math.sin(t * 1.4 + i * 1.7 + j * 2.3); px(g, a > .7 ? '#ff5a3c' : a > .4 ? '#ffc72e' : '#ffdfae', 2 + i * 3, 5 + j * 3, 2, 2); } for (let i = 0; i < 5; i++) px(g, i === 0 ? '#ff5a3c' : '#8a7a63', 16, 5 + ((i * 3 + Math.floor(t * 2) * 3) % 15), 4 + hash(i + Math.floor(t * 2), 1, 1) * 5, 1); });
    screen(37.5, 21.5, 7.08, 7, 6, 'z', 1, (g, w, h, t) => { px(g, '#12211b', 0, 0, w, h); const D = ['757', '262', '717', '717', '571', '747', '747', '711', '757', '757'], F = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] }; if (api.fx.queue > 2.4 && !qk) { qk = 1; qn++; people.queue.hop = 1; } if (api.fx.queue <= 0) qk = 0; const n = String(1 + (qn + Math.floor(t / 2.5)) % 128).padStart(3, '0'); [...n].forEach((d, i) => F[d].forEach((r, y) => { for (let x = 0; x < 3; x++) if (r >> (2 - x) & 1) px(g, '#ffb52e', 3 + i * 5 + x + (i > 1 ? 0 : 0), 4 + y * 2, 1, 2); })); for (let i = 0; i < 8; i++) px(g, (t * 1.5 | 0) % 8 > i ? '#37ff8b' : '#24443a', 2 + i * 2, 15, 1, 2); });

    /* 玻璃 */
    const noGlow = []; const glassM = new THREE.MeshBasicMaterial({ color: 0xdffcf4, transparent: true, opacity: .16, depthWrite: false }); const glass = (x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassM); m.position.set(x + w / 2, y + h / 2, z + d / 2); m.renderOrder = 4; scene.add(m); noGlow.push(m); };
    glass(102, 5, 63, 14, 21, 14); glass(101.4, 16, .8, 9.2, 9, 8.6);
    const shine = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, depthWrite: false }); for (const [x, y, z, w, h, r] of [[108, 17, 77.1, 2, 13, 0], [111, 15, 77.1, 1, 9, 0], [103, 20.5, 9.5, 1, 6, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), shine); m.position.set(x, y, z); m.rotation.z = -.35; m.renderOrder = 6; scene.add(m); noGlow.push(m); }

    /* 辉光：1/4 分辨率只画发光体 → 三级模糊 → 滤色叠回 */
    const RT = d => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: d }), g0 = RT(true), g1 = [RT(false), RT(false)], g2 = [RT(false), RT(false)], g3 = [RT(false), RT(false)];
    const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    const qm = (f, u, x = {}) => new THREE.ShaderMaterial(Object.assign({ glslVersion: THREE.GLSL3, vertexShader: QV, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }, x));
    const blurM = qm(BLUR, { t: { value: null }, d: { value: new THREE.Vector2() } }), mixM = qm(MIXF, { a: { value: g1[1].texture }, b: { value: g2[1].texture }, c: { value: g3[1].texture }, k: { value: 1 } }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor });
    const blur = (src, dst, x, y) => { quad.material = blurM; blurM.uniforms.t.value = src.texture; blurM.uniforms.d.value.set(x / dst.width, y / dst.height); gl.setRenderTarget(dst); gl.render(qs, qc); };
    noGlow.push(...rings);
    function render() {
      if (mixN > .01) { U.uGlow.value = 1; const v = noGlow.map(o => o.visible); noGlow.forEach(o => { o.visible = false; }); gl.setRenderTarget(g0); gl.clear(); gl.render(scene, cam); noGlow.forEach((o, i) => { o.visible = v[i]; }); U.uGlow.value = 0;
        let src = g0; for (const g of [g1, g2, g3]) { blur(src, g[0], 1, 0); blur(g[0], g[1], 0, 1); blur(g[1], g[0], 1.6, 0); blur(g[0], g[1], 0, 1.6); src = g[1]; } }
      gl.setRenderTarget(null); gl.clear(); gl.render(scene, cam); if (mixN > .01) { mixM.uniforms.k.value = 2.1 * mixN; quad.material = mixM; gl.render(qs, qc); }
    }
    /* 镜头 */
    let W = 1, H = 1, dpr = 1, dprCap = mobile ? 1.5 : 1.75;
    const cur = { x: 60, y: 14, z: 48, az: 45, el: 33, s: 175, fx: .5, fy: .5 }, tgt = Object.assign({}, cur); let first = true, drag = 0, mx = 0, my = 0, smx = 0, smy = 0;
    const resize = () => { W = innerWidth; H = api.height(); dpr = Math.min(devicePixelRatio || 1, dprCap); gl.setPixelRatio(dpr); gl.setSize(W, H, false); canvas.style.height = H + 'px'; { const w = Math.ceil(W * dpr / 4), h = Math.ceil(H * dpr / 4); g0.setSize(w, h); g1.forEach(t => t.setSize(w, h)); g2.forEach(t => t.setSize(w >> 1, h >> 1)); g3.forEach(t => t.setSize(w >> 2, h >> 2)); } sky.material.uniforms.uRes.value.set(W * dpr, H * dpr); sky.material.uniforms.uCell.value = Math.round((W < 700 ? 3 : 4) * dpr); dirty = 3; };
    const view = v => { Object.assign(tgt, v); if (first || reduced) { Object.assign(cur, tgt); first = false; } dirty = 3; };
    const dir = new THREE.Vector3(), T3 = new THREE.Vector3(); let dirty = 3;
    function camera(dt) {
      const k = reduced ? 1 : 1 - Math.exp(-dt * 3.6); for (const q in cur) cur[q] = lerp(cur[q], tgt[q], k); smx = lerp(smx, mx, k); smy = lerp(smy, my, k); if (!dragging) drag = lerp(drag, 0, 1 - Math.exp(-dt * .5));
      const az = clamp(cur.az + smx * 3.5 + drag, 9, 81) * PI / 180, el = clamp(cur.el + smy * 2, 12, 62) * PI / 180; dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      T3.set(cur.x, cur.y, cur.z); cam.position.copy(T3).addScaledVector(dir, 380); cam.lookAt(T3);
      const upp = cur.s / 900, vw = upp * W / 2, vh = upp * H / 2, ox = (.5 - cur.fx) * W * upp, oy = (cur.fy - .5) * H * upp; cam.left = -vw + ox; cam.right = vw + ox; cam.top = vh + oy; cam.bottom = -vh + oy; cam.updateProjectionMatrix(); U.uPx.value = upp / dpr; sky.material.uniforms.uAz.value = az * 2;
    }

    /* 昼夜 */
    let night = 0, mixN = 0, tog = -99, now = 0; const daySun = new THREE.Vector3(-.60, 1, .52).normalize(), moonD = new THREE.Vector3(-1, .82, -.06).normalize();
    // 关灯后各设备的苏醒时间与闪烁
    const boot = [.55, .85, .4, 1.9, .7, 1.25, 1.55, 1.0, 2.35, 1.4, .3, 1.7];
    const flick = (t, i) => { if (t < 0) return 0; if (i === 3) { if (t < .08) return 1; if (t < .2) return .05; if (t < .27) return .8; if (t < .52) return .08; if (t < .6) return 1.5; if (t < .72) return .3; return 1 + .5 * Math.exp(-(t - .72) * 4); } if (i === 5) return ss(0, .8, t); if (i === 0 || i === 1) return t < .06 ? 1.6 : t < .14 ? .2 : 1; return ss(0, .22, t) * (1 + .5 * Math.exp(-t * 5)); };
    const swap = n => { // 熄灯的一瞬间，所有人换了位置
      const g = people.gamer; if (n) { cat.position.set(14, 43, 7); cat.rotation.y = PI * .25; g.a.position.set(36, 8.6, 85); g.g.rotation.set(-PI / 2, 0, -PI / 2); g.head.rotation.set(0, 0, 0); g.ll.rotation.x = g.lr.rotation.x = 0; g.al.rotation.x = g.ar.rotation.x = 0; g.a.rotation.y = 0; } else { g.a.position.set(...g.home.slice(0, 3)); g.g.rotation.set(0, 0, 0); g.a.rotation.y = PI; g.ll.rotation.x = g.lr.rotation.x = -1.45; } };
    function toggle(n, instant) { if (n === undefined) n = night ? 0 : 1; if (n === night) return; while (!baked) stepBake(50); U.uFrom.value = night; U.uTo.value = n; night = n; tog = instant || reduced ? now - 60 : now; U.uR.value = 0; swapped = false; dirty = 200; api.onNight(!!n); }
    let swapped = true;
    function lights(dt) {
      const t = now - tog, D = 1.15; const r = clamp(t / D); U.uR.value = r >= 1 ? 999 : r * r * (3 - 2 * r) * 172; U.uFlash.value = reduced ? 0 : 1; if (r > .45 && !swapped) { swapped = true; swap(night); }
      mixN = night ? ss(0, 1.3, t) : 1 - ss(0, 1.3, t); const sn = night ? ss(0, 1.6, t) : 1 - ss(0, 1.6, t);
      U.uSunDir.value.copy(daySun).lerp(moonD, sn).normalize(); sky.material.uniforms.uNight.value = mixN; 
      for (let i = 0; i < 12; i++) { let v = night ? flick(t - boot[i], i) : 1 - clamp(t / 1.1); if (i === 3 && night && t > 4) { const q = (now * .21) % 1; if (q > .985) v = .45; } if (i === 7) v *= .85 + .15 * Math.sin(now * 5) * Math.sin(now * 3.1); if (i === 0) v *= .94 + .06 * Math.sin(now * 9); if (i === 9) v *= .8 + .2 * Math.sin(now * 2.2); if (i === 11) v *= .75 + .25 * Math.sin(now * 4); if (i === 2) v *= .9 + .1 * Math.sin(now * 7) * Math.sin(now * 2.3);
        const L = R.LIGHTS[i]; U.uOn.value[i + 1] = v; U.uLC.value[i].set(L.c[0], L.c[1], L.c[2]).multiplyScalar(L.k * v * 1.22); }
      U.uOn.value[E.on] = 1; U.uOn.value[15] = Math.min(1, api.fx.brain) * (.6 + .4 * Math.sin(now * 14)) * 1.6; U.uOn.value[E.win] = night ? ss(.5, 1.6, t) : 1 - clamp(t);
      screens.forEach((s, i) => { s.l.value = U.uOn.value[i === 2 ? 2 : i === 3 ? 3 : 1]; }); glassM.opacity = lerp(.11, .08, mixN); shine.opacity = lerp(.5, .16, mixN);
    }
    function shadow() { const c = new THREE.Vector3(58, 10, 48); sunCam.position.copy(c).addScaledVector(U.uSunDir.value, 200); sunCam.up.set(0, 1, 0); sunCam.lookAt(c); sunCam.updateMatrixWorld(); sunCam.matrixWorldInverse.copy(sunCam.matrixWorld).invert(); U.uSM.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse); const hid = [sky, ptr, ...bangs, ...noGlow, ...screens.map(q => q.m)], vis = scene.children.map(o => o.visible), pass = (rt, only) => { scene.children.forEach((o, i) => { o.visible = vis[i] && !hid.includes(o) && (o === roomMesh) === only; }); gl.setRenderTarget(rt); gl.clear(); gl.render(scene, sunCam); };
      scene.overrideMaterial = depthMat; if (sunLast.distanceToSquared(U.uSunDir.value) > 1e-7) { sunLast.copy(U.uSunDir.value); pass(smT, true); } pass(smD, false); gl.setRenderTarget(null); scene.overrideMaterial = null; scene.children.forEach((o, i) => { o.visible = vis[i]; }); }
    const sunLast = new THREE.Vector3();

    /* 动画 */
    const along = (pts, d) => { let L = 0; const seg = []; for (let i = 0; i < pts.length - 1; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); L += l; } let q = d % (2 * L), back = q > L; if (back) q = 2 * L - q; for (let i = 0; i < seg.length; i++) { if (q <= seg[i] || i === seg.length - 1) { const k = Math.min(1, q / seg[i]), a = pts[i], b = pts[i + 1], s = back ? -1 : 1; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2((b[0] - a[0]) * s, (b[1] - a[1]) * s)]; } q -= seg[i]; } };
    const turn = (o, a, dt) => { let d = (a - o.rotation.y + PI * 3) % (2 * PI) - PI; o.rotation.y += d * (1 - Math.exp(-dt * 7)); };
    const WALK = [[34, 30], [66, 31], [102, 28], [104, 42], [102, 56], [66, 56], [65, 66]], LIN = [[86, 58], [97, 58], [97, 74], [86, 74], [84, 66]]; let focusNpc = null, ptrOn = null, walkD = 0, linD = 0, botA = 0; const fx = api.fx;
    function animate(t, dt) {
      const N = night && now - tog > .5 ? 1 : 0;
      for (const id in people) { const u = people[id], k = id.length + id.charCodeAt(0); u.hop = Math.max(0, u.hop - dt * 1.7); const hy = u.hop > 0 ? Math.abs(Math.sin(u.hop * PI * 2)) * 6 : 0; if (!(id === 'gamer' && N)) { u.g.position.y = hy; const br = Math.sin(t * 2 + k); u.head.position.y = u.h + 7 + (br > .3 ? .25 : 0); u.head.rotation.y = Math.sin(t * .5 + k) * .28; } }
      for (const id of ['coder', 'live']) { const u = people[id]; u.al.rotation.x = -1.35 + Math.max(0, Math.sin(t * 13)) * .22; u.ar.rotation.x = -1.35 + Math.max(0, Math.sin(t * 11 + 2)) * .22; } { const u = people.live; if (Math.sin(t * .7) > .6) { u.ar.rotation.x = -2.6; u.ar.rotation.z = Math.sin(t * 9) * .3; } else u.ar.rotation.z = 0; }
      const w = people.walker; { const near = Math.sin(t * .23) > .8; const sp = near ? 0 : 9; walkD += dt * sp; const p = along(WALK, walkD); w.a.position.set(p[0], 0, p[1]); if (sp) turn(w.a, p[2], dt); const s = sp ? Math.sin(t * 8) * .7 : 0; w.ll.rotation.x = s; w.lr.rotation.x = -s; w.al.rotation.x = -s * .8; w.ar.rotation.x = s * .8; }
      linD += dt * (fx.lin > 0 ? 24 : 7); { const p = along(LIN, linD); lin.position.set(p[0], fx.lin > 0 ? Math.abs(Math.sin(t * 9)) * 6 : Math.abs(Math.sin(t * 7)) * .7, p[1]); turn(lin, p[2], dt); lin.rotation.z = Math.sin(t * 7) * .05; }
      // 机械臂与模仿者：人先动，机械臂慢半拍学
      const wav = q => { const c = q % 9; const up = ss(0, .8, c) * (1 - ss(7.6, 8.6, c)); return [up, up * Math.sin(q * 5.2) * ss(.8, 1.4, c)]; }, sp = fx.arm > 0 ? t * 1.9 : t; const m0 = wav(sp), m1 = wav(sp - .55), mi = people.mimic; mi.al.rotation.x = -2.5 * m0[0]; mi.al.rotation.z = m0[1] * .5; mi.ar.rotation.x = -1.2 * m0[0];
      aYaw.rotation.y = -PI / 2 + Math.sin(sp * .4) * .12; a1.rotation.x = .85 - m1[0] * .78; a2.rotation.x = 1.0 - m1[0] * .72 + m1[1] * .12; a2.rotation.z = m1[1] * .55; a3.rotation.x = .4 - m1[0] * .3; a3.rotation.z = m1[1] * .5;
      // 扫地机与猫
      botA += dt * (N ? 0 : .42); { const c = Math.cos(botA), s = Math.sin(botA), pw = v => Math.sign(v) * Math.pow(Math.abs(v), .55), bx = 42.5 + pw(c) * 15.6, bz = 63 + pw(s) * 13; const ox = bot.position.x, oz = bot.position.z; bot.position.set(bx, 1, bz); if (Math.hypot(bx - ox, bz - oz) > .001) turn(bot, Math.atan2(bx - ox, bz - oz), dt); if (!N) { cat.position.set(bx, 3 + (fx.cat > 0 ? Math.abs(Math.sin(t * 8)) * 7 : 0), bz); cat.rotation.y = bot.rotation.y; } else cat.position.y = 43 + (fx.cat > 0 ? Math.abs(Math.sin(t * 8)) * 7 : 0); }
      tail.forEach((s, i) => { s.rotation.x = (i ? .32 : -1.1) + Math.sin(t * 2.1 - i * .7) * .12; s.rotation.z = Math.sin(t * 2.6 - i * .8) * .32; });
      hands[0].rotation.z = -(N ? 3 : 10.15) / 12 * PI * 2; hands[1].rotation.z = -((N ? 0 : 10 / 60) + t / 240) * PI * 2;
      puffs.forEach(p => p.fn(t, p.a, N)); rings.forEach((r, i) => { const k = (t * (fx.echo > 0 ? 1.8 : .5) + i / 3) % 1; r.scale.setScalar(3 + k * (fx.echo > 0 ? 18 : 9)); r.material.opacity = (1 - k) * .75; });
      ['admin', 'host', 'queue', 'reader'].forEach((id, i) => { const b = bangs[i], p = people[id].a.position, f = focusNpc === i; b.visible = api.mode() === 'notice' || api.mode() === 'home' && i === 0; b.position.set(p.x, 22 + Math.abs(Math.sin(t * (i ? 2 : 4) + i)) * (f ? 3 : 1.2) + people[id].g.position.y, p.z); b.rotation.y = PI / 4; b.scale.setScalar(f ? 1.05 : .7); turn(people[id].a, f ? PI / 4 : people[id].home[3], dt); });
      ptr.visible = !!ptrOn; if (ptrOn) { const p = ptrOn === 'lin' ? [lin.position.x, 20, lin.position.z] : ptrOn; ptr.position.set(p[0], p[1] + 2 + Math.abs(Math.sin(t * 3.2)) * 3.5, p[2]); ptr.rotation.y = PI / 4; }
      for (const k in fx) fx[k] = Math.max(0, fx[k] - dt); actors.forEach(a => refreshVis(a, now));
    }

    /* 循环 */
    let lastT = 0, frame = 0, scrT = 0, slow = 0, hiT = 0, dragging = false, acc = 0, cnt = 0;
    function tick(ms) {
      requestAnimationFrame(tick); if (document.hidden) { lastT = 0; return; } const dt = lastT ? Math.min(.1, (ms - lastT) / 1000) : .016; const raw = lastT ? ms - lastT : 16; lastT = ms; now += dt; frame++;
      if (!baked && frame > 3) { stepBake(9); } else if (baked && !reduced) { acc += raw; if (++cnt === 45) { const a = acc / 45; acc = cnt = 0; if (a > 24 && dprCap > .8) { if (++slow > 1) { dprCap = Math.max(.8, Math.min(dpr, dprCap) * .8); slow = 0; resize(); } } else slow = 0; } }
      if (reduced && dirty <= 0 && frame > 6) { return; } dirty--;
      U.uT.value = reduced ? 3 : now; U.uHi.value = lerp(U.uHi.value, hiT, 1 - Math.exp(-dt * 10)); lights(dt); animate(reduced ? 3 : now, dt); if (now - scrT > .12 || frame < 3) { scrT = now; screens.forEach(s => { s.draw(s.g, s.w, s.h, reduced ? 20 : now + 20); s.tx.needsUpdate = true; }); }
      camera(dt); scene.updateMatrixWorld(); if (frame % 2 || now - tog < 2 || reduced) shadow(); render(); api.onFrame(project);
    }
    const pv = new THREE.Vector3(); const project = (x, y, z) => { pv.set(x, y, z).project(cam); return [(pv.x * .5 + .5) * W, (-pv.y * .5 + .5) * H]; };

    /* 拾取 */
    const ray = new THREE.Raycaster(), box = new THREE.Box3(), nd = new THREE.Vector2(), hitP = new THREE.Vector3();
    const dynBox = () => { const q = []; for (const id in people) { const p = people[id].a.position; q.push(['p:' + id, [p.x - 5, p.y, p.z - 5, p.x + 5, p.y + 20, p.z + 5]]); } let p = cat.position; q.push(['cat', [p.x - 5, p.y, p.z - 6, p.x + 5, p.y + 13, p.z + 6]]); p = lin.position; q.push(['robot', [p.x - 6, 0, p.z - 5, p.x + 6, 17, p.z + 5]]); return q; };
    function pick(cx, cy) { nd.set(cx / W * 2 - 1, -(cy / H) * 2 + 1); ray.setFromCamera(nd, cam); let best = null, bd = 1e9; const test = (k, b) => { box.min.set(b[0], b[1], b[2]); box.max.set(b[3], b[4], b[5]); const h = ray.ray.intersectBox(box, hitP); if (h) { const d = h.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = { k, b }; } } }; dynBox().forEach(q => test(...q)); for (const k in R.HOT) if (k !== 'robot') test(k, R.HOT[k].b); return best; }
    const highlight = b => { if (b) { U.uHi0.value.set(b[0], b[1], b[2]); U.uHi1.value.set(b[3], b[4], b[5]); hiT = 1; } else hiT = 0; dirty = Math.max(dirty, 20); };

    resize(); addEventListener('resize', resize); gl.compile(scene, cam);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.onLost(); });
    const S = { view, toggle, pick, highlight, project, get night() { return night; }, hop: id => { if (people[id]) people[id].hop = 1; }, npc: i => { if (focusNpc !== i && i !== null) people[['admin', 'host', 'queue', 'reader'][i]].hop = .5; focusNpc = i; dirty = 20; }, pointer: p => { ptrOn = p; dirty = 20; }, mouse: (x, y) => { mx = x; my = y; }, drag: (d, on) => { dragging = on; drag = clamp(drag + d, -38, 38); dirty = 3; }, stats: { faces: M.n } };
    requestAnimationFrame(tick); return S;
  }
  window.SCENE = { start };
})();
