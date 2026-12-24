/* 旅伴「零四」：从报废清单里救回来的旧服务器。three.js 小画布，喷枪颗粒卡通着色；随场景换装。 */
window.airbrush = function (base, shade, light, o = {}) {
  const C = c => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace);
  return new THREE.ShaderMaterial({
    side: o.side || THREE.FrontSide, transparent: !!o.a, depthWrite: !o.a,
    uniforms: { b: { value: C(base) }, s: { value: C(shade) }, l: { value: C(light || base) }, a: { value: o.a || 1 }, L: { value: new THREE.Vector3(-.45, .75, .55).normalize() } },
    vertexShader: 'varying vec3 n;varying vec3 p;void main(){n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `precision highp float;varying vec3 n;varying vec3 p;uniform vec3 b,s,l,L;uniform float a;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);vec2 c=floor(gl_FragCoord.xy/1.25);float g=h(c),k=dot(N,L)*.5+.5+(g-.5)*.2;
      vec3 col=mix(s,b,smoothstep(.40,.50,k));col=mix(col,l,smoothstep(.80,.92,k));col=mix(col,s,.35*smoothstep(.30,.12,k));
      col*=1.-.09*step(.95,h(c+7.));gl_FragColor=vec4(col,a);}`
  });
};
window.Buddy = function (canvas) {
  const T = THREE; let R;
  try { R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (e) { return null; }
  R.outputColorSpace = T.LinearSRGBColorSpace;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1.2, .1, 60); cam.position.set(0, .4, 11.5); cam.lookAt(0, 0, 0);
  const M = airbrush, m = {
    body: M('#f1e6d2', '#b59c94', '#fffaf0'), dark: M('#262d57', '#151a3a', '#4a5590'), red: M('#ee5d4b', '#b23344', '#ff9d7d'), cream: M('#fbeed3', '#cda98f', '#ffffff'),
    brown: M('#8a5638', '#54301f', '#b97f55'), steel: M('#a9b4cc', '#67708f', '#eef3ff'), scarf: M('#5fcdb4', '#2f8f8c', '#c2f5e2'), yel: M('#f6bd4c', '#c47c2c', '#ffe59a'), glass: M('#a8e4f7', '#5fb3dd', '#ffffff'),
    wood: M('#b5733f', '#6e3d24', '#e0a362'), blue: M('#3f7fc4', '#26508f', '#7fb8ee'), straw: M('#f0cf85', '#b98c45', '#fff0bd')
  };
  const eye = new T.MeshBasicMaterial({ color: new T.Color().setStyle('#8dffd0', T.LinearSRGBColorSpace) }), led2 = new T.MeshBasicMaterial({ color: new T.Color().setStyle('#ff8a6b', T.LinearSRGBColorSpace) });
  const add = (par, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) => { const q = new T.Mesh(geo, mat); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); if (s) Array.isArray(s) ? q.scale.set(...s) : q.scale.setScalar(s); par.add(q); return q; };
  const box = (w, h, d, r = .08) => new T.RoundedBoxGeometry(w, h, d, 3, r), cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), sph = (r, n = 20) => new T.SphereGeometry(r, n, Math.round(n * .7)), cap = (r, h) => new T.CapsuleGeometry(r, h, 5, 12), tor = (r, t, n = 24) => new T.TorusGeometry(r, t, 8, n);
  const G = () => new T.Group();

  /* —— 零四本体（面朝 +z） —— */
  const root = G(); scene.add(root); const bot = G(), body = G(); bot.add(body);
  add(body, box(1.3, 1.5, 1.0, .2), m.body, 0, 0, 0);
  add(body, box(1.06, .56, .12, .13), m.dark, 0, .33, .47);
  const eL = add(body, sph(.085), eye, -.24, .34, .54, 0, 0, 0, [1, 1.35, .4]), eR = add(body, sph(.085), eye, .24, .34, .54, 0, 0, 0, [1, 1.35, .4]);
  add(body, tor(.1, .022, 12), eye, 0, .2, .535, 0, 0, 0, [1, .55, 1]); add(body, box(.24, .06, .08, .01), m.dark, 0, .27, .535);
  for (let i = 0; i < 2; i++) { add(body, box(.96, .2, .1, .05), m.steel, 0, -.18 - i * .28, .47); add(body, sph(.045), i ? led2 : eye, -.36, -.18 - i * .28, .54); add(body, sph(.045), i ? eye : led2, -.24, -.18 - i * .28, .54); add(body, box(.44, .05, .06, .02), m.dark, .18, -.18 - i * .28, .53); }
  for (const d of [-1, 1]) { add(body, cyl(.13, .13, .14), m.steel, d * .7, .32, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) add(body, box(.04, .06, .5, .01), m.dark, d * .645, -.2 - i * .14, 0); }
  const ant = G(); ant.position.set(.72, .42, 0); body.add(ant); add(ant, cyl(.028, .028, .56, 8), m.steel, .07, .26, 0, 0, 0, -.22); add(ant, sph(.085), led2, .13, .56, 0);
  // 围巾（分节飘动）
  const sc = add(body, tor(.62, .12, 26), m.scarf, 0, -.02, 0, Math.PI / 2, 0, 0, [1.16, .92, 1]); const tail = []; { let p = body; for (let i = 0; i < 6; i++) { const g = G(); g.position.set(i ? -.26 : -.62, i ? 0 : -.02, i ? 0 : -.36); p.add(g); add(g, box(.32, .24 - i * .012, .07, .03), i % 2 ? m.cream : m.scarf, -.13, 0, 0); tail.push(g); p = g; } }
  // 手脚
  const limb = (x, y, z, l) => { const g = G(); g.position.set(x, y, z); body.add(g); add(g, cap(.1, l), m.steel, 0, -l / 2 - .05, 0); return g; };
  const aL = limb(-.72, -.02, .05, .46), aR = limb(.72, -.02, .05, .46), lL = limb(-.32, -.72, 0, .4), lR = limb(.32, -.72, 0, .4);
  for (const a of [aL, aR]) add(a, sph(.15), m.red, 0, -.62, 0); const boots = [lL, lR].map(l => add(l, box(.3, .2, .44, .09), m.brown, 0, -.54, .08));
  // 配件
  const gog = G(); body.add(gog); add(gog, tor(.66, .055, 26), m.brown, 0, .68, 0, Math.PI / 2, 0, 0, [1.04, .82, 1]); for (const d of [-1, 1]) { add(gog, tor(.2, .055, 20), m.yel, d * .24, .72, .52); add(gog, sph(.18), m.glass, d * .24, .72, .5, 0, 0, 0, [1, 1, .35]); }
  const mask = G(); body.add(mask); add(mask, tor(.36, .06, 26), m.yel, 0, .36, .55, 0, 0, 0, [1.5, .86, 1]); add(mask, new T.CylinderGeometry(.055, .055, 1.0, 10), m.red, .66, .72, .3); add(mask, tor(.12, .05, 12), m.red, .56, .2, .42); const fins = [lL, lR].map(l => add(l, box(.4, .06, .95, .03), m.yel, 0, -.58, .3)); const tank = G(); body.add(tank); for (const d of [-1, 1]) add(tank, cap(.2, .7), m.red, d * .24, .05, -.68);
  const hat = G(); body.add(hat); add(hat, cyl(1.02, 1.08, .07, 32), m.straw, 0, .8, 0, -.05); add(hat, cyl(.42, .56, .42, 26), m.straw, 0, 1.0, 0, -.05); add(hat, cyl(.565, .575, .12, 26), m.red, 0, .88, 0, -.05); const pack = G(); body.add(pack); add(pack, box(.9, .9, .46, .16), m.blue, 0, 0, -.7); add(pack, cap(.15, .8), m.yel, 0, .56, -.7, 0, 0, Math.PI / 2); const stick = add(aR, cyl(.045, .045, 1.7, 8), m.wood, 0, -.5, .3, .2);
  const lamp = G(); body.add(lamp); add(lamp, tor(.66, .06, 24), m.dark, 0, .64, 0, Math.PI / 2, 0, 0, [1.04, .82, 1]); add(lamp, cyl(.17, .13, .2), m.yel, 0, .7, .6, Math.PI / 2); add(lamp, sph(.13), new T.MeshBasicMaterial({ color: 0xfff6c8 }), 0, .7, .68, 0, 0, 0, [1, 1, .5]); const beam = add(lamp, new T.ConeGeometry(1.5, 5, 28, 1, true), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){float a=pow(u.y,1.8)*.34;a*=.6+.8*step(.4,h(floor(gl_FragCoord.xy/1.3)));gl_FragColor=vec4(vec3(1.,.9,.6)*a,a);}' }), 0, .7, 3.2, -Math.PI / 2);
  const umb = G(); body.add(umb); add(umb, cyl(.035, .035, 2.3, 8), m.brown, .8, 1.3, .1); add(umb, new T.SphereGeometry(1.5, 24, 8, 0, 7, 0, 1.15), m.red, .8, 1.35, .1, 0, 0, 0, [1, .85, 1]); add(umb, new T.SphereGeometry(1.49, 24, 8, 0, 7, 0, 1.15), M('#c23f48', '#8a2740', '#c23f48', { side: T.BackSide }), .8, 1.35, .1, 0, 0, 0, [1, .85, 1]); add(umb, sph(.09), m.yel, .8, 2.66, .1);

  /* —— 小飞机（机头朝 +x） —— */
  const plane = G(); { const pf = [[0, 0], [.42, .02], [.6, .2], [.66, .7], [.66, 1.5], [.56, 2.4], [.36, 3.4], [.17, 4.2], [0, 4.35]].map(p => new T.Vector2(p[0], p[1])); const L = new T.LatheGeometry(new T.SplineCurve(pf).getPoints(40), 28);
    add(plane, L, m.red, 1.7, 0, 0, 0, 0, Math.PI / 2, [1.05, 1, .95]); add(plane, tor(.56, .14, 26), m.cream, 1.62, 0, 0, 0, Math.PI / 2, 0); add(plane, cyl(.63, .6, .34, 28), m.cream, 1.36, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(plane, cyl(.09, .09, .2, 10), m.dark, 1.36, Math.cos(a) * .64, Math.sin(a) * .62, a); }
    add(plane, box(1.02, .1, 5.0, .05), m.red, .42, -.24, 0, 0, 0, .05); for (const d of [-1, 1]) { add(plane, box(1.04, .12, .5, .05), m.cream, .42, -.24, d * 1.75, 0, 0, .05); add(plane, box(1.03, .115, .16, .04), m.cream, .42, -.24, d * 1.2, 0, 0, .05); }
    add(plane, box(.72, .08, 1.9, .04), m.red, -2.32, .14, 0); add(plane, box(.74, .09, .3, .04), m.cream, -2.32, .14, .82); add(plane, box(.76, 1.02, .1, .05), m.red, -2.36, .54, 0, 0, 0, .3); add(plane, box(.28, 1.0, .105, .05), m.cream, -2.52, .62, 0, 0, 0, .3);
    for (const d of [-1, 1]) { add(plane, cap(.23, 1.9), m.cream, .35, -1.28, d * .8, 0, 0, Math.PI / 2, [1, 1, .9]); add(plane, box(1.7, .06, .3, .03), m.red, .3, -1.08, d * .8); for (const x of [-.25, .9]) add(plane, cyl(.05, .05, .85, 8), m.steel, x, -.76, d * .66, d * .3); }
    add(plane, tor(.5, .08, 24), m.brown, -.28, .56, 0, Math.PI / 2 - .06, 0, 0, [1.12, .92, 1]); add(plane, new T.SphereGeometry(.5, 16, 8, -.9, 1.8, .6, .9), M('#cfeffb', '#8fc9ea', '#ffffff', { a: .6, side: 2 }), .28, .52, 0, 0, 0, 0, [.7, 1, 1]); }
  const prop = G(); prop.position.set(1.86, 0, 0); plane.add(prop); add(prop, sph(.2), m.yel, .04, 0, 0, 0, 0, 0, [1.4, 1, 1]); for (let i = 0; i < 3; i++) { const g = G(); g.rotation.x = i * 2.094; prop.add(g); add(g, box(.07, 1.05, .22, .03), m.wood, 0, .56, 0, 0, .4); } const disc = add(prop, new T.CircleGeometry(1.1, 30), new T.MeshBasicMaterial({ color: 0xfff2d8, transparent: true, opacity: .16, side: 2, depthWrite: false }), .02, 0, 0, 0, Math.PI / 2);
  /* —— 小船 —— */
  const boat = G(); { const s = new T.Shape(); s.moveTo(-1.9, .3); s.quadraticCurveTo(-1.6, -.52, -.7, -.56); s.lineTo(.7, -.56); s.quadraticCurveTo(1.7, -.5, 2.1, .46); s.lineTo(-1.9, .3); const e = new T.ExtrudeGeometry(s, { depth: 1.3, bevelSize: .1, bevelThickness: .12, bevelSegments: 3 }); e.translate(0, 0, -.65); add(boat, e, m.wood); add(boat, box(3.7, .12, .1, .04), m.cream, 0, .3, .8, 0, 0, .03); add(boat, box(.5, .1, 1.3, .03), m.brown, -.9, .3, 0); add(boat, cyl(.04, .04, 1.5, 8), m.brown, 1.7, 1.05, 0); add(boat, box(.26, .34, .26, .06), new T.MeshBasicMaterial({ color: 0xffdf8f }), 1.52, 1.5, 0); add(boat, box(.32, .07, .32, .03), m.dark, 1.52, 1.7, 0); }

  { const w = new T.MeshBasicMaterial({ color: new T.Color().setStyle('#0b1030', T.LinearSRGBColorSpace), transparent: true, opacity: .42, depthWrite: false }); for (const [x, y, sx, sy] of [[.1, -.74, 2.0, .13], [.25, -.98, 1.5, .06], [-.2, -1.16, .9, .035]]) add(boat, new T.CircleGeometry(1, 40), w, x, y, 1.1, 0, 0, 0, [sx, sy, 1]); }
  const rig = G(); root.add(rig); rig.add(plane, boat, bot);
  const show = { fly: [plane, gog, sc], dive: [mask, tank, sc, ...fins], walk: [hat, pack, stick, sc, ...boots], fall: [lamp, umb, sc, ...boots], sit: [boat, sc, gog, ...boots] };
  const all = [plane, boat, gog, mask, tank, ...fins, hat, pack, stick, lamp, umb, ...boots, sc];
  let mode = '', pop = 1, blink = 0, tm = 0, W = 0;
  const set = k => { mode = k; pop = 0; all.forEach(o => (o.visible = show[k].includes(o))); prop.visible = k === 'fly'; };
  set('fly'); pop = 1;
  return {
    get mode() { return mode; }, canvas,
    size(w, h, d) { R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); W = w; },
    frame(dt, s) { // s:{mode,yaw,roll,pitch,speed,look}
      if (s.mode !== mode) set(s.mode); tm += dt; pop = Math.min(1, pop + dt * 2.6); const e = 1 - Math.pow(1 - pop, 3), sp = e + Math.sin(e * Math.PI) * .22; rig.scale.setScalar(Math.max(.01, sp));
      rig.rotation.set(0, 0, 0); rig.position.set(0, 0, 0); bot.position.set(0, 0, 0); bot.rotation.set(0, 0, 0); bot.scale.setScalar(1); body.rotation.set(0, 0, 0);
      blink -= dt; if (blink < -.12) blink = 2 + Math.random() * 3; const ey = blink < 0 ? .12 : 1.35; eL.scale.y = eR.scale.y = ey;
      const w = tm, sw = s.speed || 0;
      ant.rotation.z = Math.sin(w * 5) * .08; tail.forEach((g, i) => { g.rotation.z = Math.sin(w * (mode === 'fly' ? 11 : 3.4) - i * .8) * (mode === 'fly' ? .2 : .13) + (i === 0 ? (mode === 'fly' ? .1 : mode === 'dive' ? .3 : .75) : mode === 'walk' || mode === 'sit' ? .12 : 0); g.rotation.y = Math.sin(w * 5 - i) * .1; });
      aL.rotation.set(0, 0, -.22); aR.rotation.set(0, 0, .22); lL.rotation.set(0, 0, 0); lR.rotation.set(0, 0, 0);
      if (mode === 'fly') { prop.rotation.x += dt * 26; bot.scale.setScalar(.92); bot.position.set(-.3, 1.12, 0); bot.rotation.y = .72 * Math.cos(s.yaw) - s.yaw + (s.look || 0) * .8; lL.visible = lR.visible = false; aL.rotation.set(-1.1, 0, -.1); aR.rotation.set(-1.1, 0, .1); rig.position.y = Math.sin(w * 2.1) * .07 - .15; rig.rotation.set(.1 + Math.sin(w * 1.3) * .05, s.yaw, s.roll + Math.sin(w * 1.7) * .025); }
      else lL.visible = lR.visible = true;
      if (mode === 'dive') { rig.rotation.set(-.15, s.yaw, s.roll * .6 + Math.sin(w * 1.6) * .06); bot.rotation.set(1.05, 0, 0); bot.position.y = Math.sin(w * 1.8) * .1; body.rotation.x = -.25; lL.rotation.x = Math.sin(w * 6) * .5; lR.rotation.x = -Math.sin(w * 6) * .5; aL.rotation.set(-2.3 + Math.sin(w * 2.4) * .5, 0, -.5); aR.rotation.set(-2.3 - Math.sin(w * 2.4) * .5, 0, .5); }
      if (mode === 'walk') { const q = w * (3.2 + sw * 5); rig.rotation.y = s.yaw; bot.position.y = Math.abs(Math.sin(q)) * .1 - .1; bot.rotation.z = Math.sin(q) * .06; lL.rotation.x = Math.sin(q) * .7; lR.rotation.x = -Math.sin(q) * .7; aL.rotation.x = -Math.sin(q) * .6; aR.rotation.set(-.6 + Math.sin(q) * .3, 0, .25); }
      if (mode === 'fall') { rig.rotation.set(0, s.yaw, Math.sin(w * 1.3) * .13); bot.scale.setScalar(.86); bot.position.set(-.3, -.75 + Math.sin(w * 1.7) * .08, 0); aR.rotation.set(-.3, 0, 2.6); lL.rotation.x = Math.sin(w * 2) * .25 - .2; lR.rotation.x = -Math.sin(w * 2.2) * .25; body.rotation.x = .1; }
      if (mode === 'sit') { rig.rotation.set(Math.sin(w * .9) * .03 + .06, s.yaw, Math.sin(w * 1.1) * .035); rig.position.y = -.5 + Math.sin(w * 1.1) * .06; bot.scale.setScalar(.84); bot.position.set(.1, .92, 0); bot.rotation.y = s.look || 0; lL.rotation.x = lR.rotation.x = -1.3; const wv = Math.max(0, Math.sin(w * .6)) ** 4; aR.rotation.set(0, 0, .3 + wv * (2.3 + Math.sin(w * 9) * .3)); }
      R.render(scene, cam);
    }
  };
};
