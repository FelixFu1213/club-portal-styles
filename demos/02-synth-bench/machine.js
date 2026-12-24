/* 机器本体。面板在 z=0，x 右 y 上，z 朝外。 */
window.buildMachine = function (scene, club, mobile) {
  const T = THREE, U = T.BufferGeometryUtils, L = LAYOUT, M = { hits: [], tex: {} };
  const g = new T.Group(); scene.add(g); M.group = g;
  const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 6; return t; };
  const S = o => new T.MeshStandardMaterial(o), P = o => new T.MeshPhysicalMaterial(o);

  /* —— 材质 —— */
  const grain = tex(TEX.noise(256, 120), false); grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(1.2, 1.2);
  M.tex.face = tex(TEX.mk(mobile ? 2816 : 4096, mobile ? 1755 : 2553));
  const m = {
    alu: S({ color: 0xcdd0cc, metalness: .92, roughness: .46, bumpMap: grain, bumpScale: .35 }),
    tub: S({ color: 0x262826, roughness: .72, metalness: .1 }),
    dark: S({ color: 0x0c0d0c, roughness: .9 }),
    plate: S({ map: M.tex.face, roughness: .66 }),
    plateBlk: S({ map: M.tex.face, roughness: .74 }),
    turned: P({ color: 0xd9dbd7, metalness: 1, roughness: .3, anisotropy: .85 }),
    knurl: S({ color: 0xc4c7c3, metalness: 1, roughness: .34, flatShading: true }),
    chrome: S({ color: 0xe6e8e4, metalness: 1, roughness: .14 }),
    nut: S({ color: 0xb9bcb8, metalness: 1, roughness: .32 }),
    orange: S({ color: 0xff5500, roughness: .74 }),
    black: S({ color: 0x161716, roughness: .5 }),
    white: S({ color: 0xeeeee9, roughness: .48 }),
    green: S({ color: 0x08794a, roughness: .48 }),
    rubber: S({ color: 0xff5500, roughness: .72 })
  }; M.mat = m;

  /* —— 工具 —— */
  const rr = (x, y, w, h, r, C = T.Shape) => { const s = new C(), a = x - w / 2, b = y - h / 2; s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.absarc(a + w - r, b + r, r, -Math.PI / 2, 0); s.lineTo(a + w, b + h - r); s.absarc(a + w - r, b + h - r, r, 0, Math.PI / 2); s.lineTo(a + r, b + h); s.absarc(a + r, b + h - r, r, Math.PI / 2, Math.PI); s.lineTo(a, b + r); s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5); return s; };
  const slab = (shape, top, thick, bev, seg = 3, curve = 8) => { // 顶面在 top 的倒角板
    let e = new T.ExtrudeGeometry(shape, { depth: thick - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelOffset: -bev, bevelSegments: seg, curveSegments: curve });
    e.translate(0, 0, top - thick + bev); return U.toCreasedNormals(e, .6); };
  const planar = geo => { const p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, ...L.uv(p.getX(i), p.getY(i))); return geo; };
  const lathe = (pts, seg = 48) => { const q = new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg); q.rotateX(Math.PI / 2); return q; };
  const add = (geo, mat, par = g, x = 0, y = 0, z = 0, cast = true) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; par.add(o); return o; };
  const hit = (x, y, z, w, h, d, ctrl) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), HM); o.position.set(x, y, z + d / 2); o.userData.ctrl = ctrl; g.add(o); M.hits.push(o); return o; };
  const HM = new T.MeshBasicMaterial({ visible: false });

  /* —— 机壳：铝上盖 + 接缝 + 炭黑下壳（楔形）—— */
  const BW = 16.5, BH = 10.7;
  M.tableZ = y => -.92 - (y + BH / 2) / BH * .95; M.tableTilt = Math.atan(.95 / BH);
  const top = rr(0, 0, BW, BH, .75); top.holes.push(rr(0, 0, 15.5, 9.7, .32, T.Path)); add(slab(top, .13, .72, .075, 4, 14), m.alu);
  add(slab(rr(0, 0, BW - .22, BH - .22, .68), -.5, .3, .02, 1, 12), m.dark); // 接缝里的黑
  const tub = slab(rr(0, 0, BW - .04, BH - .04, .74), -.65, 1, .1, 3, 14), tp = tub.attributes.position;
  for (let i = 0; i < tp.count; i++) { const z = tp.getZ(i), k = (-.65 - z) / 1; tp.setZ(i, -.65 - k * (M.tableZ(tp.getY(i)) + .1 - -.65) * -1); } tub.computeVertexNormals(); add(tub, m.tub);
  for (const x of [-7, 7]) for (const y of [-4.4, 4.4]) { const f = add(new T.CylinderGeometry(.42, .46, .16, 24), m.dark, g, x, y, M.tableZ(y) + .06); f.rotation.x = Math.PI / 2; }
  // 侧面散热槽与前沿铭牌
  for (let i = 0; i < 14; i++) { const v = add(new T.BoxGeometry(.05, .07, .3), m.dark, g, BW / 2 - .005, 2 + i * .15, -.24, false); }
  { const c = TEX.mk(1024, 96); M.tex.brand = tex(c); const b = add(new T.PlaneGeometry(4.6, .43), new T.MeshBasicMaterial({ map: M.tex.brand, transparent: true }), g, -5.4, -BH / 2 - .004, -.24, false); b.rotation.x = Math.PI / 2; b.receiveShadow = false; }

  /* —— 面板 —— */
  const box = (x0, x1, y0, y1, r = .1) => rr((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, r);
  add(new T.PlaneGeometry(15.5, 9.7), m.dark, g, 0, 0, -.16, false);
  const s1 = box(-7.68, 3.93, .5, 4.78, .2); s1.holes.push(rr(L.screen.x, L.screen.y, L.screen.w, L.screen.h, .22, T.Path)); add(planar(slab(s1, 0, .16, .022, 2)), m.plate);
  add(planar(slab(box(3.98, 7.68, .5, 4.78, .2), 0, .16, .022, 2)), m.plate);
  const s2 = box(-7.68, -.13, -4.78, .45, .2); s2.holes.push(rr(L.keys.x0 + 3.15, L.keys.y, 7.28, 2.02, .1, T.Path)); s2.holes.push(rr(L.fader.x, L.fader.y, .13, L.fader.len + .34, .06, T.Path)); add(planar(slab(s2, 0, .16, .022, 2)), m.plate);
  add(planar(slab(box(-.08, 7.68, -1.47, .45, .14), 0, .16, .022, 2)), m.plate);
  add(planar(slab(box(-.08, 7.68, -4.78, -1.52, .2), 0, .16, .022, 2)), m.plateBlk);

  /* —— 内六角螺丝 —— */
  const scr = [[-7.45, 4.55], [3.7, 4.55], [-7.45, .73], [3.7, .73], [4.2, 4.55], [7.45, 4.55], [4.2, .73], [7.45, .73], [-7.45, .22], [-.36, .22], [-7.45, -4.55], [-.36, -4.55], [.14, -4.55], [7.45, -4.55], [.14, -1.75], [7.45, -1.75]];
  const sg = lathe([[0, .012], [.052, .012], [.052, .05], [.1, .05], [.118, .03], [.118, 0], [.14, -.01]].reverse(), 20), si = new T.InstancedMesh(sg, m.nut, scr.length), hx = new T.InstancedMesh(new T.CircleGeometry(.056, 6), m.dark, scr.length), mx = new T.Matrix4();
  scr.forEach((s, i) => { mx.makeRotationZ(i * 1.3).setPosition(s[0], s[1], 0); si.setMatrixAt(i, mx); mx.setPosition(s[0], s[1], .053); hx.setMatrixAt(i, mx); }); si.castShadow = true; g.add(si, hx);

  /* —— 示波屏 —— */
  const sw = 1024, sh = Math.round(sw * L.screen.h / L.screen.w); M.screen = TEX.mk(sw, sh); M.tex.screen = tex(M.screen); 
  const bez = rr(L.screen.x, L.screen.y, L.screen.w, L.screen.h, .22); bez.holes.push(rr(L.screen.x, L.screen.y, L.screen.w - .34, L.screen.h - .34, .16, T.Path)); add(slab(bez, .07, .2, .035, 3), m.black);
  M.screenMat = S({ color: 0x010201, roughness: .2, emissive: 0xffffff, emissiveMap: M.tex.screen, emissiveIntensity: 1.05, envMap: scene.environment, envMapIntensity: .3 });
  M.scr = add(new T.PlaneGeometry(L.screen.w - .3, L.screen.h - .3), M.screenMat, g, L.screen.x, L.screen.y, -.07, false);

  /* —— 年份大旋钮：菱形滚花 —— */
  const yk = new T.Group(); yk.position.set(L.year.x, L.year.y, 0); g.add(yk); M.year = yk;
  add(lathe([[1.33, 0], [1.33, .05], [1.3, .08], [1.1, .08]], 96), m.black, g, L.year.x, L.year.y);
  { const nT = mobile ? 72 : 104, cols = nT * 2, rows = 14, R = 1.2, A = .034, z0 = .12, z1 = .74, pos = [], idx = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const a = i / cols * Math.PI * 2, edge = j === 0 || j === rows, r = R + (((i + j) % 2 === 0) && !edge ? A : 0); pos.push(Math.cos(a) * r, Math.sin(a) * r, z0 + (z1 - z0) * j / rows); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; (i + j) % 2 === 0 ? idx.push(a, b, c, b, d, c) : idx.push(a, b, d, a, d, c); }
    const k = new T.BufferGeometry(); k.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); k.setIndex(idx); k.computeVertexNormals(); add(k, m.knurl, yk); }
  add(U.toCreasedNormals(lathe([[1, .06], [1.12, .09], [1.2, .12]], 96), .5), m.turned, yk);
  add(U.toCreasedNormals(lathe([[1.2, .74], [1.2, .78], [1.12, .86], [1.0, .86], [.98, .82], [.9, .8], [.45, .775], [.001, .77]], 128), .6), m.turned, yk);
  { const b = add(new T.RoundedBoxGeometry(.1, .62, .07, 3, .03), m.orange, yk, 0, .84, .85); }

  /* —— 小旋钮：直纹软胶 + 铝盖 —— */
  const fl = (R, n, d) => { const s = new T.Shape(), N = n * 6; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = R - d * Math.pow(.5 + .5 * Math.cos(a * n), 3); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } return s; };
  const kg = slab(fl(.5, 26, .035), .66, .58, .055, 3, 1);
  M.knobs = L.knobs.map((k, i) => { const o = new T.Group(); o.position.set(k.x, k.y, 0); g.add(o); add(kg, [m.orange, m.black, m.white][i], o);
    add(lathe([[.56, .0], [.56, .05], [.52, .08], [.3, .08]], 48), m.black, o);
    add(U.toCreasedNormals(lathe([[.39, .65], [.38, .675], [.36, .69], [.33, .675], [.001, .672]], 64), .4), m.turned, o);
    add(new T.RoundedBoxGeometry(.06, .3, .05, 2, .02), i === 2 ? m.orange : m.white, o, 0, .35, .665); return o; });

  /* —— 推子 —— */
  add(new T.BoxGeometry(.05, L.fader.len + .2, .02), m.nut, g, L.fader.x, L.fader.y, -.1, false);
  const fd = new T.Group(); g.add(fd); M.fader = fd; fd.position.set(L.fader.x, L.fader.y, 0);
  { const s = new T.Shape(); s.moveTo(-.24, 0); s.lineTo(-.2, .3); s.quadraticCurveTo(-.17, .37, -.1, .34); s.quadraticCurveTo(0, .27, .1, .34); s.quadraticCurveTo(.17, .37, .2, .3); s.lineTo(.24, 0); s.closePath();
    let e = new T.ExtrudeGeometry(s, { depth: .56, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 10 }); e.translate(0, 0, -.28); e = U.toCreasedNormals(e, .6); e.rotateX(Math.PI / 2); e.rotateZ(Math.PI / 2); e.translate(0, 0, .09); add(e, m.black, fd);
    add(new T.BoxGeometry(.6, .035, .02), m.orange, fd, 0, 0, .395); add(new T.BoxGeometry(.08, .3, .2), m.nut, fd, 0, 0, 0); }

  /* —— LED —— */
  const gc = TEX.mk(64, 64); { const q = gc.getContext('2d'), G = q.createRadialGradient(32, 32, 2, 32, 32, 32); G.addColorStop(0, 'rgba(255,255,255,.95)'); G.addColorStop(.3, 'rgba(255,255,255,.4)'); G.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = G; q.fillRect(0, 0, 64, 64); } const glow = tex(gc);
  const lg = lathe([[.001, .09], [.04, .083], [.065, .055], [.07, 0]].reverse(), 20), lr = lathe([[.07, .0], [.07, .035], [.1, .035], [.115, 0]].reverse(), 24);
  const led = (x, y, z, col, par = g) => { const mat = S({ color: 0x1a1a18, roughness: .25, emissive: col, emissiveIntensity: 0 }); const o = add(lg, mat, par, x, y, z, false); add(lr, m.chrome, par, x, y, z, false);
    const sp = new T.Mesh(new T.PlaneGeometry(.95, .95), new T.MeshBasicMaterial({ map: glow, color: col, transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); sp.position.set(x, y, z + .02); par.add(sp);
    const base = new T.Color(col).multiplyScalar(.12); mat.color.copy(base); return v => { mat.emissiveIntensity = v * 2.4; sp.material.opacity = v * .85; }; };
  M.ledThr = led(-.5, -.02, 0, 0xff4a00);
  M.ledPow = led(L.power.x + .42, L.power.y, 0, 0x12d67f);

  /* —— 圆按钮 —— */
  const btn = (k, mat) => { add(lathe([[.21, .0], [.21, .06], [.25, .06], [.28, 0]].reverse(), 32), m.nut, g, k.x, k.y); return add(U.toCreasedNormals(lathe([[.001, .15], [.12, .155], [.17, .17], [.195, .15], [.2, 0]].reverse(), 32), .5), mat, g, k.x, k.y); };
  M.feed = btn(L.feed, m.white); M.power = btn(L.power, m.orange);

  /* —— 八枚年份键 —— */
  add(new T.PlaneGeometry(7.4, 2.1), m.dark, g, L.keys.x0 + 3.15, L.keys.y, -.15, false);
  M.tex.keys = tex(TEX.mk(8 * 192, 192)); const kGeo = slab(rr(0, 0, .845, 1.92, .1), .3, .42, .055, 4, 5), kTop = slab(rr(0, 0, .69, 1.72, .08), .312, .03, .012, 2, 5);
  const kwt = S({ color: 0xe6e7e2, roughness: .55 }), kor = m.orange; M.keys = []; M.keyLed = [];
  for (let i = 0; i < 8; i++) { const o = new T.Group(); o.position.set(L.keys.x0 + i * L.keys.dx, L.keys.y, 0); g.add(o); add(kGeo, i === 7 ? kor : kwt, o); add(kTop, i === 7 ? kor : m.white, o);
    const pg = new T.PlaneGeometry(.62, .62), u = pg.attributes.uv; for (let j = 0; j < 4; j++) u.setX(j, (u.getX(j) + i) / 8); add(pg, new T.MeshStandardMaterial({ map: M.tex.keys, transparent: true, roughness: .6 }), o, 0, -.48, .315, false);
    const lm = S({ color: 0x3b3d3a, emissive: 0xff4a00, emissiveIntensity: 0, roughness: .3 }); add(new T.RoundedBoxGeometry(.3, .075, .03, 2, .014), lm, o, 0, .66, .315, false); M.keyLed.push(v => { lm.emissiveIntensity = v * 2.6; lm.color.setHex(v > .3 ? 0xff4a00 : (i === 7 ? 0x5e1a00 : 0x9da09a)); }); M.keys.push(o); }

  /* —— 通知：点阵屏 + 四只拨杆 —— */
  const D = { cols: 78, rows: 19 }; M.matrixCanvas = TEX.mk(1024, D.rows); M.tex.matrix = new T.CanvasTexture(M.matrixCanvas); M.tex.matrix.magFilter = M.tex.matrix.minFilter = T.NearestFilter; M.tex.matrix.generateMipmaps = false;
  add(slab(rr(L.matrix.x, L.matrix.y, L.matrix.w, L.matrix.h, .09), .06, .1, .03, 3), m.black);
  M.matrix = new T.ShaderMaterial({ uniforms: { t: { value: M.tex.matrix }, off: { value: 0 }, w: { value: 200 }, on: { value: 1 }, col: { value: new T.Color(1, .36, .04) }, dim: { value: new T.Vector2(D.cols, D.rows) } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t;uniform float off,w,on;uniform vec3 col;uniform vec2 dim;varying vec2 u;
      void main(){vec2 p=u*dim,c=floor(p),f=fract(p)-.5;float x=mod(c.x+floor(off),w);float v=texture2D(t,vec2((x+.5)/1024.,(c.y+.5)/dim.y)).r;v=step(.45,v)*on;
      float fw=fwidth(p.x);float d=smoothstep(.42+fw*.5,.42-fw*.5,length(f));d=mix(d,.62,smoothstep(.45,1.1,fw));float gl=exp(-dot(f,f)*5.)*v*.35;
      vec3 k=mix(vec3(.022,.024,.022),mix(vec3(.075,.07,.062),col*1.25,v),d)+col*gl;gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }` });
  add(new T.PlaneGeometry(L.matrix.w - .16, L.matrix.h - .14), M.matrix, g, L.matrix.x, L.matrix.y, .063, false);
  const hexN = (r, h) => { const s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } s.closePath(); return slab(s, h, h, .025, 2, 1); };
  const nutG = hexN(.24, .1), colG = lathe([[.07, .17], [.12, .17], [.14, .15], [.14, 0]].reverse(), 24), batG = lathe([[.001, .78], [.05, .775], [.085, .74], [.092, .69], [.06, .3], [.055, 0]].reverse(), 24);
  M.toggles = L.toggles.map((k, i) => { const n = add(nutG, m.nut, g, k.x, k.y); n.rotation.z = i * .4; add(colG, m.chrome, g, k.x, k.y); const p = new T.Group(); p.position.set(k.x, k.y, .1); g.add(p); add(batG, m.chrome, p); return p; });
  M.toggleLed = club.notices.map((n, i) => led(L.toggles[i].x, -1.2, 0, n.level === 'urgent' ? 0xff4a00 : n.level === 'important' ? 0xffa21a : 0x12d67f));

  /* —— 插孔 —— */
  const jN = hexN(.29, .09), jR = lathe([[.12, -.02], [.12, .13], [.14, .15], [.19, .15], [.21, .12], [.21, 0]].reverse(), 32), jH = new T.CircleGeometry(.125, 24);
  const jack = (k, i) => { const n = add(jN, m.nut, g, k.x, k.y); n.rotation.z = i * .7; add(jR, m.chrome, g, k.x, k.y); add(jH, m.dark, g, k.x, k.y, .012, false); };
  jack(L.out, 0); L.jacks.forEach((k, i) => jack(k, i + 1)); M.jackLed = L.jacks.map(k => led(k.x, -1.95, 0, 0xff4a00));

  /* —— 插头与跳线 —— */
  const plug = () => { const o = new T.Group(); g.add(o); add(lathe([[.001, -.42], [.05, -.38], [.085, -.3], [.06, -.24], [.1, -.2], [.1, .12]], 20), m.chrome, o);
    add(U.toCreasedNormals(lathe([[.1, .15], [.2, .15], [.215, .18], [.215, .3], [.195, .32], [.195, .36], [.215, .38], [.215, .5], [.195, .52], [.195, .56], [.215, .58], [.2, .8], [.12, 1.02], [.09, 1.12], [.001, 1.12]], 28), .5), m.rubber, o); return o; };
  M.plugA = plug(); M.plugA.position.set(L.out.x, L.out.y, 0); M.plugB = plug();
  M.cable = new Cable(26, mobile ? 6 : 8, .085, m.rubber, g, M);

  /* —— 打印口与热敏纸 —— */
  { const p = L.printer, s = rr(p.x, p.y, p.w, p.h, .16); s.holes.push(rr(p.x, p.y + .05, 2.86, .16, .07, T.Path)); add(slab(s, .34, .34, .06, 4), m.black); add(new T.PlaneGeometry(3, .3), m.dark, g, p.x, p.y + .05, .02, false);
    const z = new T.Shape(), n = 44, w = 2.9; z.moveTo(-w / 2, 0); for (let i = 0; i < n; i++) { z.lineTo(-w / 2 + w * (i + .5) / n, .09); z.lineTo(-w / 2 + w * (i + 1) / n, .02); } z.lineTo(w / 2, -.12); z.lineTo(-w / 2, -.12); z.closePath();
    const c = add(new T.ExtrudeGeometry(z, { depth: .025, bevelEnabled: false }), m.chrome, g, p.x, p.y - .1, .43); c.rotation.x = Math.PI / 2 - .35; }
  M.paper = new Paper(g, mobile); M.tex.slip = M.paper.tex;

  /* —— 台面：阴影、电源线与散件 —— */
  const table = new T.Group(); table.position.set(0, -BH / 2, -.92); table.rotation.x = -M.tableTilt; g.add(table); M.table = table;
  const sm = new T.ShadowMaterial({ opacity: .3, color: 0x14120e }); const gp = new T.Mesh(new T.PlaneGeometry(90, 70), sm); gp.receiveShadow = true; table.add(gp);
  M.tex.contact = tex(TEX.contact(TEX.mk(512, 340))); const cp = new T.Mesh(new T.PlaneGeometry(BW / .72, BH / .72), new T.MeshBasicMaterial({ map: M.tex.contact, transparent: true, depthWrite: false, toneMapped: false })); cp.position.set(0, BH / 2, .004); table.add(cp);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  M.wire = new T.Group(); table.add(M.wire); add(new T.TubeGeometry(new T.CatmullRomCurve3([V(-5.6, 10.6, .55), V(-5.6, 11.5, .5), V(-6.6, 13, .16), V(-10.5, 13.4, .13), V(-12.4, 10, .13), V(-10.8, 6.8, .13), V(-12.6, 3.2, .13), V(-19, 2, .13), V(-32, 5, .13), V(-60, 16, .13)]), 160, .13, 10), m.black, M.wire);
  add(new T.RoundedBoxGeometry(.62, .9, .34, 3, .08), m.black, M.wire, -5.6, 10.95, .55);
  { const s = new T.Group(); s.position.set(-10.6, .9, 0); table.add(s); add(kg, m.green, s, 0, 0, -.08); add(U.toCreasedNormals(lathe([[.39, .65], [.38, .675], [.36, .69], [.33, .675], [.001, .672]], 64), .4), m.turned, s, 0, 0, -.08); add(new T.RoundedBoxGeometry(.06, .3, .05, 2, .02), m.white, s, 0, .35, .585); s.rotation.z = .8; s.scale.setScalar(1.1); }
  for (const [x, y, r] of [[-11.9, .5, .4], [-12.5, 1.5, 2], [-11.8, 2.3, 1]]) { const s = add(sg, m.nut, table, x, y, .02); s.scale.set(1.8, 1.8, 3); add(new T.CircleGeometry(.1, 6), m.dark, table, x, y, .175, false).rotation.z = r; }

  /* —— 命中区 —— */
  hit(L.year.x, L.year.y, 0, 3, 3, .9, 'year'); L.knobs.forEach((k, i) => hit(k.x, k.y, 0, 1.4, 1.4, .7, ['temp', 'lr', 'layers'][i]));
  M.faderHit = hit(L.fader.x, L.fader.y, 0, 1.3, 2, .4, 'thr'); for (let i = 0; i < 8; i++) hit(L.keys.x0 + i * L.keys.dx, L.keys.y, 0, .88, 2, .35, 'key' + i);
  L.toggles.forEach((k, i) => hit(k.x, -.5, 0, .84, 1.8, .6, 'tog' + i)); L.jacks.forEach((k, i) => hit(k.x, -3.1, 0, 1, 2.8, .2, 'jack' + i));
  hit(L.feed.x + .3, L.feed.y, 0, 1.3, .6, .25, 'feed'); hit(L.power.x - .1, L.power.y, 0, 1.4, .6, .25, 'power');
  M.plugHit = new T.Mesh(new T.BoxGeometry(.7, .7, 1.4), HM); M.plugHit.userData.ctrl = 'plug'; g.add(M.plugHit); M.hits.push(M.plugHit);
  return M;

  /* —— 软跳线：Verlet —— */
  function Cable(n, rad, r, mat, par, M) {
    const seg = 6.9 / (n - 1), p = [], o = [], SUB = 3, rings = (n - 1) * SUB + 1; for (let i = 0; i < n; i++) { p.push(new T.Vector3(L.out.x + i * .1, L.out.y - .2, 1.2)); o.push(p[i].clone()); }
    const geo = new T.BufferGeometry(), pos = new Float32Array(rings * (rad + 1) * 3), nor = new Float32Array(pos.length), idx = [];
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + 1, c = a + rad + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setIndex(idx); const mesh = new T.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; par.add(mesh);
    const d = new T.Vector3(), q = new T.Vector3(), t = new T.Vector3(), N = new T.Vector3(), Bn = new T.Vector3(), prev = new T.Vector3(); this.p = p; this.energy = 1;
    const con = (a, b, len, wa, wb, push) => { d.subVectors(b, a); const l = d.length() || 1e-5; if (push && l > len) return; const k = (l - len) / l; a.addScaledVector(d, k * wa); b.addScaledVector(d, -k * wb); };
    const pin = (A, B) => { p[0].set(A.x, A.y, A.z + 1.05); p[1].set(A.x, A.y, A.z + 1.05 + seg); p[n - 1].set(B.x, B.y, B.z + 1.05); p[n - 2].set(B.x, B.y, B.z + 1.05 + seg); };
    this.step = (A, B, dt) => { let e = 0; for (let s = 0; s < 2; s++) { const h = Math.min(dt, .033) / 2;
        for (let i = 2; i < n - 2; i++) { q.copy(p[i]); t.subVectors(p[i], o[i]).multiplyScalar(.955); e += t.lengthSq(); p[i].add(t); p[i].y -= 13 * h * h; p[i].z -= 26 * h * h; o[i].copy(q); }
        for (let k = 0; k < 14; k++) { pin(A, B); for (let i = 1; i < n - 2; i++) con(p[i], p[i + 1], seg, i === 1 ? 0 : (i + 1 === n - 2 ? 1 : .5), i + 1 === n - 2 ? 0 : (i === 1 ? 1 : .5));
          for (let i = 0; i < n - 2; i++) con(p[i], p[i + 2], seg * 1.86, i < 2 ? 0 : .5, i + 2 > n - 3 ? 0 : .5, true);
          for (let i = 2; i < n - 2; i++) { const inX = p[i].x < 8.2, inY = p[i].y > -5.3, lo = inX && inY ? (p[i].y > -4.85 ? r + .01 : r + .14) : M.tableZ(p[i].y) + r; if (p[i].z < lo) { p[i].z = lo; o[i].x += (p[i].x - o[i].x) * .3; o[i].y += (p[i].y - o[i].y) * .3; } } } }
      this.energy = e; this.mesh(); };
    this.kick = v => { for (let i = 2; i < n - 2; i++) { o[i].z -= v * (.5 + Math.random()); o[i].x += v * (Math.random() - .5); } this.energy = 1; };
    this.mesh = () => { prev.set(1, 0, .01); let R = 0;
      for (let i = 0; i < n - 1; i++) for (let s = 0; s < (i === n - 2 ? SUB + 1 : SUB); s++, R++) { const u = s / SUB, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(n - 1, i + 2)], u2 = u * u, u3 = u2 * u;
          const f = k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u3), df = k => .5 * ((c[k] - a[k]) + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u + 3 * (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u2);
          const x = f('x'), y = f('y'), z = f('z'); t.set(df('x'), df('y'), df('z')).normalize(); N.copy(prev).addScaledVector(t, -prev.dot(t)).normalize(); prev.copy(N); Bn.crossVectors(t, N);
          for (let j = 0; j <= rad; j++) { const a2 = j / rad * Math.PI * 2, cs = Math.cos(a2), sn = Math.sin(a2), o3 = (R * (rad + 1) + j) * 3, nx = N.x * cs + Bn.x * sn, ny = N.y * cs + Bn.y * sn, nz = N.z * cs + Bn.z * sn; nor[o3] = nx; nor[o3 + 1] = ny; nor[o3 + 2] = nz; pos[o3] = x + nx * r; pos[o3 + 1] = y + ny * r; pos[o3 + 2] = z + nz * r; } }
      geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true; };
  }

  /* —— 纸：出纸口一段平直，末端回卷 —— */
  function Paper(par) {
    const W = this.W = 2.7, A = this.A = 24 * Math.PI / 180, nx = 40, ns = 70, C = 2.5, RR = .62, HEAD = 2.9;
    const geo = new T.PlaneGeometry(1, 1, nx, ns), pos = geo.attributes.position, uv = geo.attributes.uv, c = TEX.mk(512, 550); this.canvas = c; this.tex = tex(c);
    const mat = S({ map: this.tex, roughness: .82, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: this.tex, emissiveIntensity: .56 }); this.mat = mat; const mesh = add(geo, mat, par, L.printer.x, L.printer.y + .03, .1); this.mesh = mesh; mesh.frustumCulled = false; this.o = new T.Vector3(L.printer.x, L.printer.y + .03, .1);
    const dy = Math.sin(A), dz = Math.cos(A);
    this.set = (flat, sway = 0, curl = 1) => { // flat = 平直段长度
      const total = flat + C; let i = 0;
      for (let j = 0; j <= ns; j++) { const v = j / ns, s = v < .3 ? flat * v / .3 : flat + C * (v - .3) / .7; let a = 0, b = 0; // a 沿纸，b 向后
        if (s <= flat) { a = s; b = -sway * s * s * .02; } else { const th = (s - flat) / RR * curl; a = flat + Math.sin(th) * RR / curl; b = (1 - Math.cos(th)) * RR / curl * (1 - .16 * (s - flat) / C) - sway * flat * flat * .02; }
        for (let k = 0; k <= nx; k++, i++) { const x = k / nx - .5, tooth = j === ns ? (k % 2) * .05 : 0; pos.setXYZ(i, x * W, a * dy + b * dz, a * dz - b * dy - tooth); uv.setXY(i, x + .5, 1 - (total - s) / HEAD); } }
      pos.needsUpdate = uv.needsUpdate = true; geo.computeVertexNormals(); };
    this.set(1);
  }
};
