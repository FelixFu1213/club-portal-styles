/* 海中三维层：鱼群（避让指针）、气泡、漂流瓶（折射 + 视差内景）与钻瓶镜头 */
window.Sea3D = function (canvas, small) {
  const T = THREE; let R; try { R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { return null; }
  R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0, 0);
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(40, 1.6, .02, 60); cam.position.z = 12; const VH = 24 * Math.tan(Math.PI / 9);
  const NO = `float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
  const mouse = new T.Vector3(99, 99, 0); let asp = 1.6;

  /* —— 鱼 —— */
  const fg = new T.BufferGeometry(); { const pos = [], nor = [], idx = []; const s = new T.SphereGeometry(1, 18, 12), p = s.attributes.position, n = s.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const k = 1 - .35 * Math.max(0, -x); pos.push(x * .52, p.getY(i) * .3 * k, p.getZ(i) * .13 * k); nor.push(n.getX(i), n.getY(i), n.getZ(i) * 1.6); } idx.push(...s.index.array);
    const tri = (a) => { const b = pos.length / 3; a.forEach(q => { pos.push(...q); nor.push(0, .3, 1); }); for (let i = 1; i < a.length - 1; i++) idx.push(b, b + i, b + i + 1); };
    tri([[-.44, 0, 0], [-.6, .12, 0], [-.84, .3, 0], [-.78, .1, 0], [-.7, 0, 0]]); tri([[-.44, 0, 0], [-.7, 0, 0], [-.78, -.1, 0], [-.82, -.28, 0], [-.6, -.12, 0]]); tri([[.12, .26, 0], [-.02, .46, 0], [-.22, .42, 0], [-.3, .2, 0]]); tri([[.02, -.24, 0], [-.12, -.42, 0], [-.22, -.34, 0], [-.2, -.2, 0]]); tri([[.1, -.02, .14], [-.12, -.02, .2], [-.18, -.16, .2], [-.02, -.14, .16]]);
    fg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); fg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); fg.setIndex(idx); }
  const FN = small ? 26 : 54, fish = [], ph = new Float32Array(FN), c1 = new Float32Array(FN * 3), PAL = ['#f7bfa3', '#b7a4f6', '#ffcf73', '#8fe3cf', '#ff9f8f']; const col = new T.Color();
  for (let i = 0; i < FN; i++) { const g = i % 4; ph[i] = Math.random() * 9; col.setStyle(PAL[(g + (i % 7 === 0 ? 2 : 0)) % 5], T.LinearSRGBColorSpace).toArray(c1, i * 3); fish.push({ g, p: new T.Vector3((Math.random() - .5) * 14, (Math.random() - .5) * 7, -Math.random() * 7), v: new T.Vector3(i % 2 ? .6 : -.6, 0, 0), o: new T.Vector3((Math.random() - .5) * 3.4, (Math.random() - .5) * 1.9, (Math.random() - .5) * 2.4), s: (.26 + Math.random() * .34) * (small ? .62 : 1) }); }
  fg.setAttribute('ph', new T.InstancedBufferAttribute(ph, 1)); fg.setAttribute('c1', new T.InstancedBufferAttribute(c1, 3));
  const fm = new T.ShaderMaterial({ side: 2, uniforms: { t: { value: 0 }, fogc: { value: new T.Vector3(.5, .78, .95) } }, vertexShader: `attribute float ph;attribute vec3 c1;uniform float t;varying vec3 c,l,n;varying float d;void main(){c=c1;l=position;vec3 p=position;float w=max(0.,.35-p.x);p.z+=sin(t*7.+ph-p.x*4.)*.13*w*w*2.;vec4 m=modelViewMatrix*instanceMatrix*vec4(p,1.);d=-m.z;n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `precision highp float;varying vec3 c,l,n;varying float d;uniform vec3 fogc;${NO}void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);float g=h(floor(gl_FragCoord.xy/1.2));float k=N.y*.5+.5+l.y*.5+(g-.5)*.3;vec3 o=mix(c*vec3(.66,.6,.86),c,smoothstep(.34,.5,k));o=mix(o,mix(c,vec3(1.),.55),smoothstep(.8,.95,k));
    float st=smoothstep(.02,.0,abs(fract(l.x*2.6+.2)-.5)-.13)*step(l.x,.2)*step(-.45,l.x);o=mix(o,mix(c,vec3(1.),.4),st*.5);float e=length(vec2(l.x-.34,l.y-.06));o=mix(o,vec3(.98),smoothstep(.075,.06,e)*step(.0,abs(l.z)-.02));o=mix(o,vec3(.08,.1,.3),smoothstep(.05,.036,e)*step(.0,abs(l.z)-.02));
    o=mix(o,fogc,clamp((d-9.)*.075,0.,.62));gl_FragColor=vec4(o,1.);}` });
  const fim = new T.InstancedMesh(fg, fm, FN); fim.frustumCulled = false; sc.add(fim); const mat = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sv = new T.Vector3();

  /* —— 气泡 —— */
  const BN = small ? 46 : 96, bp = new Float32Array(BN * 3), bs = new Float32Array(BN * 2), bg = new T.BufferGeometry(); for (let i = 0; i < BN; i++) { const col = i % 6; bp.set([col < 4 ? [-6.9, -5.9, 5.9, 7.1][col] + (Math.random() - .5) * .8 : (Math.random() - .5) * 15, Math.random(), -Math.random() * 6 + 1.5], i * 3); bs.set([Math.pow(Math.random(), 2.4) * 46 + 7, .5 + Math.random()], i * 2); }
  bg.setAttribute('position', new T.BufferAttribute(bp, 3)); bg.setAttribute('s', new T.BufferAttribute(bs, 2)); bg.boundingSphere = new T.Sphere(new T.Vector3(), 99);
  const bm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, y: { value: 0 }, px: { value: 1 }, m: { value: mouse }, ax: { value: 1 }, burst: { value: 0 } }, vertexShader: `attribute vec2 s;uniform float t,y,px,ax,burst;uniform vec3 m;varying float a;void main(){vec3 p=position;p.x*=ax;float u=fract(p.y+t*.045*s.y+y*(.09+.02*p.z));p.y=(u-.5)*13.;p.x+=sin(t*1.4*s.y+position.y*40.)*.14;vec2 d=p.xy-m.xy;float l=length(d);p.xy+=d/(l+.01)*.9*smoothstep(1.8,.0,l);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float gr=.45+.55*u;gl_PointSize=s.x*px*gr*12./-q.z;a=smoothstep(0.,.08,u)*smoothstep(1.,.93,u);}`,
    fragmentShader: `precision highp float;varying float a;${NO}void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float g=h(floor(gl_FragCoord.xy/1.2));float rim=smoothstep(.55,1.,r+(g-.5)*.25);float hi=smoothstep(.34,.2,length(p-vec2(.38,-.36))+(g-.5)*.12)+.7*smoothstep(.16,.08,length(p-vec2(.1,-.62)));float lo=smoothstep(.5,.2,length(p-vec2(-.35,.45))+(g-.5)*.3)*.35;float al=.2+rim*.42+hi*.7+lo;gl_FragColor=vec4(vec3(.84,.95,1.),clamp(al,0.,.95)*a*smoothstep(1.,.95,r)*.85);}` });
  const bub = new T.Points(bg, bm); bub.frustumCulled = false; sc.add(bub);

  /* —— 漂流瓶 —— */
  const B = new T.Group(); sc.add(B); let far = null, near = null;
  const prof = [[0, -1.72], [.5, -1.74], [.72, -1.7], [.84, -1.56], [.87, -1.3], [.87, .5], [.84, .78], [.72, 1.02], [.48, 1.2], [.34, 1.32], [.3, 1.46], [.3, 2.0]].map(p => new T.Vector2(...p));
  const pc = new T.SplineCurve(prof).getPoints(70), lathe = new T.LatheGeometry(pc, 56);
  const U = { F: { value: null }, N: { value: null }, face: { value: 0 }, bury: { value: -99 }, t: { value: 0 }, res: { value: new T.Vector2(1, 1) }, vl: { value: new T.Vector3() } };
  const gv = `varying vec3 l,n,w,e;void main(){l=position;n=normalize(normalMatrix*normal);vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;vec4 q=viewMatrix*m;e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`;
  const bury = `float s=bury+(vn(gl_FragCoord.xy/26.)-.5)*.16+sin(w.x*2.1)*.09+(h(floor(gl_FragCoord.xy/1.3))-.5)*.07;if(w.y<s)discard;`;
  const glass = new T.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: gv, fragmentShader: `precision highp float;varying vec3 l,n,w,e;uniform sampler2D F,N;uniform float face,bury,t;uniform vec2 res;uniform vec3 vl;${NO}
    vec4 sc(vec2 u){vec2 a=(u-.5)*.86+.5;vec4 f=texture2D(F,clamp(a+vl.yx*vec2(.10,-.05),.003,.997));vec4 g=texture2D(N,clamp(a+vl.yx*vec2(.02,-.012),.003,.997));return vec4(mix(f.rgb,g.rgb/max(g.a,.001),g.a),1.);}
    void main(){${bury}vec3 K=normalize(n);float v=max(dot(K,normalize(e)),0.),g=h(floor(gl_FragCoord.xy/1.2));
      vec2 u=vec2((l.y+1.62)/2.86,.5-l.x/1.66);vec2 r=vec2(K.y*.0,K.y);u.y+=(u.y-.5)*-.16*(1.-v*v);u+=vec2(K.x*.05,0.)*(1.-v);
      vec3 a=sc(u).rgb;vec2 sp=gl_FragCoord.xy/res;vec3 b=sc(vec2(1.-sp.x,sp.y)+K.xy*.22).rgb;float body=smoothstep(1.26,.98,l.y+(g-.5)*.06);vec3 c=mix(a,b,smoothstep(.35,.85,face));
      float edge=1.-v;vec3 gl=vec3(.80,.91,.95);float al=mix(.34,1.,body);c=mix(gl,c,body*.98);
      float rim=smoothstep(.50,.74,edge+(g-.5)*.07);c=mix(c,mix(vec3(.62,.78,.88),vec3(.90,.96,.98),smoothstep(-.7,.7,K.y+K.x*-.4)),rim*.92);al=mix(al,.94,rim);
      float ln=smoothstep(.07,.02,abs(edge-.50));c=mix(c,vec3(.50,.68,.80),ln*.4*(1.-face));
      float hi=smoothstep(.12,.03,abs(dot(K,normalize(vec3(-.18,.86,.46)))-.985)*7.+(g-.5)*.08)*step(.12,fract(l.y*.62+.2));float h2=smoothstep(.965,.99,dot(K,normalize(vec3(-.5,.72,.42)))+(g-.5)*.012);c=mix(c,vec3(1.),clamp(hi*.62+h2*.8,0.,.92));al=max(al,clamp(hi+h2,0.,.9));
      float cau=smoothstep(.1,.0,abs(vn(vec2(l.y*3.+t*.25,l.x*4.))-.5))*.05;c+=cau*vec3(.7,.9,1.)*(1.-rim);
      c=mix(c,c*vec3(.55,.62,.86),smoothstep(-.35,-.95,K.y+(g-.5)*.4)*.55);gl_FragColor=vec4(c,al);}` });
  const inner = new T.ShaderMaterial({ transparent: true, side: T.BackSide, depthWrite: false, uniforms: U, vertexShader: gv, fragmentShader: `precision highp float;varying vec3 l,n,w,e;uniform float face,bury,t;${NO}void main(){float a=atan(l.z,l.x),k=clamp((l.y-1.2)/.9,0.,1.),g=h(floor(gl_FragCoord.xy/1.2));float s=vn(vec2(a*5.+l.y*2.,l.y*3.-t*.4))*.6+vn(vec2(a*17.,l.y*1.6))*.4;vec3 c=mix(vec3(.93,.62,.30),vec3(.45,.72,.88),smoothstep(.0,.62,k+(s-.5)*.5));c=mix(c,vec3(.95,.99,1.),smoothstep(.60,.78,s+(g-.5)*.16));c=mix(c,vec3(.13,.40,.66),smoothstep(.40,.24,s+(g-.5)*.16)*.75);gl_FragColor=vec4(c,smoothstep(.25,.6,face)*.96);}` });
  const tube = new T.Mesh(new T.LatheGeometry([[.47, 1.2], [.335, 1.32], [.295, 1.46], [.295, 2.08]].map(p => new T.Vector2(...p)), 56), inner), body = new T.Mesh(lathe, glass);
  const lip = new T.Mesh(new T.TorusGeometry(.34, .062, 14, 56), new T.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: gv, fragmentShader: `precision highp float;varying vec3 l,n,w,e;uniform float bury;${NO}void main(){${bury}vec3 K=normalize(n);float g=h(floor(gl_FragCoord.xy/1.2)),k=dot(K,normalize(vec3(-.4,.7,.6)))+(g-.5)*.3;vec3 c=mix(vec3(.42,.66,.82),vec3(.80,.92,.97),smoothstep(-.4,.2,k));c=mix(c,vec3(1.),smoothstep(.55,.8,k));gl_FragColor=vec4(c,.96);}` })); lip.rotation.x = Math.PI / 2; lip.position.y = 2.03;
  const cork = new T.Mesh(new T.CylinderGeometry(.3, .27, .78, 26), new T.ShaderMaterial({ uniforms: U, vertexShader: gv, fragmentShader: `precision highp float;varying vec3 l,n,w,e;uniform float bury;${NO}void main(){${bury}vec3 K=normalize(n);float g=h(floor(gl_FragCoord.xy/1.2)),k=K.y*.6-K.x*.3+(g-.5)*.4;vec3 c=mix(vec3(.45,.20,.09),vec3(.76,.42,.22),smoothstep(-.5,.2,k));c=mix(c,vec3(.92,.62,.38),smoothstep(.5,.7,k));float a=atan(l.z,l.x);c=mix(c,vec3(.34,.14,.07),smoothstep(.72,.8,vn(vec2(a*6.,l.y*9.)))*.8);gl_FragColor=vec4(c,1.);}` })); cork.position.y = 2.16;
  B.add(cork); cork.renderOrder = 1; tube.renderOrder = 2; body.renderOrder = 3; lip.renderOrder = 4; B.add(tube, body, lip);
  const qA = new T.Quaternion().setFromEuler(new T.Euler(.16, .1, -1.285, 'YXZ')), qB = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), qM = new T.Quaternion().setFromEuler(new T.Euler(1.05, .55, -.75, 'YXZ'));
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
  const P = new T.Vector3(), out = { rx: 0, ry: 0, x: 0, y: 0, on: 0, bx: 0, by: 0 };
  let W = 1, H = 1; const dz = .2;
  return {
    size(w, h, d) { W = w; H = h; asp = w / h; R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = asp; cam.updateProjectionMatrix(); bm.uniforms.px.value = d * (h / 900) * (small ? .8 : 1); bm.uniforms.ax.value = Math.min(1, asp / 1.6); U.res.value.set(w * d, h * d); },
    pointer(x, y) { mouse.set((x / W - .5) * VH * asp, (.5 - y / H) * VH, 0); },
    textures(f, n) { for (const [k, c] of [['F', f], ['N', n]]) { const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.premultiplyAlpha = false; U[k].value = t; } },
    /* p: 钻瓶进度 0..1；depth: 下潜距离（屏）；bot: 瓶子是否出现（0..1 沿 y 进入） */
    frame(dt, t, p, depth, botY, rest) {
      fm.uniforms.t.value = bm.uniforms.t.value = U.t.value = t; bm.uniforms.y.value = depth;
      const ax = Math.min(1, asp / 1.5), qk = ss(0, .3, p), dk = ss(1.2, 2.6, depth); fm.uniforms.fogc.value.set(lerp(.50, .14, dk), lerp(.80, .45, dk), lerp(.95, .80, dk));
      for (let i = 0; i < FN; i++) { const f = fish[i], g = f.g, T0 = t * (.13 + g * .02) + g * 1.7; const cx = Math.sin(T0) * 6.6 * ax, cy = [.2, -1.9, -.7, 2.2][g] * lerp(1, 1, dk) - (1 - dk) * .8 + Math.sin(T0 * 1.7 + g) * 1.1, cz = -1.5 - g * 1.5 + Math.cos(T0) * 1.6;
        v.set(cx + f.o.x - f.p.x, cy + f.o.y - f.p.y, cz + f.o.z - f.p.z).multiplyScalar(.5); const dx = f.p.x - mouse.x, dy = f.p.y - mouse.y, d2 = dx * dx + dy * dy; if (d2 < 4.4) { const k = (1 - d2 / 4.4) * 9 / Math.sqrt(d2 + .05); v.x += dx * k; v.y += dy * k; }
        f.v.lerp(v, 1 - Math.exp(-dt * 2.2)); const L = f.v.length(); if (L > 3.4) f.v.multiplyScalar(3.4 / L); f.p.addScaledVector(f.v, dt);
        e.set(0, Math.atan2(-f.v.z, f.v.x) * .75 + (f.v.x < 0 ? -.4 : .3) * .6, Math.atan2(f.v.y, Math.hypot(f.v.x, f.v.z) + .4) * .8, 'YXZ'); q.setFromEuler(e); mat.compose(f.p, q, sv.setScalar(f.s * (1 - .6 * qk))); fim.setMatrixAt(i, mat); }
      fim.instanceMatrix.needsUpdate = true; fim.visible = p < .5;
      out.on = 0;
      B.visible = botY < 1.2 && p < .985 && !!U.F.value;
      if (B.visible) {
        const lift = ss(.1, .42, p), turn = ss(.16, .56, p), rush = Math.pow(ss(.4, 1, p), 1.35), k = VH / 900;
        const rx = rest.x * VH * asp, ry = rest.y * VH, S = rest.s;
        P.set(lerp(rx, 0, ss(.14, .56, p)), lerp(ry + Math.sin(t * 1.2) * .03, 0, ss(.12, .56, p)) + Math.sin(lift * Math.PI) * .5 - botY * VH, 0);
        const endZ = 12 - 1.0 * S; P.z = lerp(0, 3.4, ss(.2, .56, p)) ; P.z = lerp(P.z, endZ, rush); B.position.copy(P);
        if (turn < .5) B.quaternion.copy(qA).slerp(qM, turn * 2); else B.quaternion.copy(qM).slerp(qB, turn * 2 - 1); const eT = turn; if (eT > 0 && eT < 1) { const a = qA.clone().slerp(qM, eT), b = qM.clone().slerp(qB, eT); B.quaternion.copy(a).slerp(b, eT); }
        B.rotateY(Math.sin(t * .7) * .04 * (1 - turn)); B.scale.setScalar(S); B.updateMatrixWorld(true);
        const cp = ss(.07, .2, p); cork.position.set(cp * .5, 2.16 + cp * 3.4, 0); cork.rotation.set(cp * 5, 0, cp * 7); cork.visible = cp < 1;
        U.bury.value = p > .2 ? -99 : ry - .62 * S - botY * VH - lift * 2.2;
        const ax1 = v.set(0, 1, 0).applyQuaternion(B.quaternion); U.face.value = Math.max(0, ax1.z); U.vl.value.set(0, 0, 12).sub(B.position).normalize().applyQuaternion(q.copy(B.quaternion).invert());
        // 瓶口内圈的投影 → 沙漠层的裁剪圆
        const c = P.set(0, 1.34, 0).applyMatrix4(B.matrixWorld), z = 12 - c.z; const fx = U.face.value; if (fx > .5) { if (z < .06) { out.on = 1; out.rx = out.ry = 9999; out.x = W / 2; out.y = H / 2; } else { const pr = H / (VH * z / 12), rad = .335 * S * pr; out.on = Math.min(1, (fx - .5) / .2); out.x = W / 2 + c.x * pr; out.y = H / 2 - c.y * pr; out.rx = rad * Math.max(.2, 1 - Math.abs(ax1.x) * .55); out.ry = rad * Math.max(.2, 1 - Math.abs(ax1.y) * .55); } }
        const mth = P.set(0, 2.05, 0).applyMatrix4(B.matrixWorld), zz = Math.max(.3, 12 - mth.z), p2 = H / (VH * zz / 12); out.bx = W / 2 + mth.x * p2; out.by = H / 2 - mth.y * p2;
      } else if (p >= .985) { out.on = 1; out.rx = out.ry = 9999; out.x = W / 2; out.y = H / 2; }
      R.render(sc, cam); return out;
    }
  };
};
