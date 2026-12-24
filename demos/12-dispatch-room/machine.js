/* 机器本体：几何、材质、可动部件。只负责造，不负责调度。 */
(() => {
const T = window.TEX;
const K = window.DIM = { RUN_Y: 1.78, READY_Y: 1.02, WAIT_Y: .56, READY_Z: 2.55, WAIT_Z: 4.55, PITCH: 3.6, PLATE_Y: 4.55, PLATE_Z: 1.86, PS: 1.3, PRN: 19.5 };

window.buildMachine = (club, small) => {
  const THREE = window.THREE, scene = new THREE.Scene();
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    concrete: S({ map: T.concrete, roughness: .93, color: 0xf0eee6 }),
    wall: S({ map: T.concrete, roughness: .97, color: 0xf7f5ee }),
    dado: S({ map: T.concrete, roughness: .7, color: 0x9fada2 }),
    yellow: S({ map: T.yellow, roughness: .46, metalness: .04 }),
    white: S({ map: T.white, roughness: .5 }),
    iron: S({ map: T.iron, roughness: .5, metalness: .42 }),
    black: S({ map: T.black, roughness: .5, metalness: .25 }),
    steel: S({ map: T.steel, roughness: .34, metalness: .92, color: 0xd5d7d8 }),
    chrome: S({ roughness: .14, metalness: 1, color: 0xe8eaeb }),
    dark: S({ color: 0x1a1c1e, roughness: .75, metalness: .2 }),
    hazard: S({ map: T.hazard, roughness: .55 }),
    rubber: S({ color: 0x16171a, roughness: .9 }),
    red: S({ color: 0xc91d16, roughness: .45 })
  };
  M.bolt = M.steel.clone(); M.bolt.color.set(0xb9bcbe); const noCast = new Set([M.bolt, M.wall, M.dado]);

  /* ---------- 批处理：同材质合并 ---------- */
  const norm = (g, s = .22) => { // 世界尺度盒投影 UV
    if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups(); const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); q.copy(b).sub(a).cross(c.clone().sub(a)); const X = Math.abs(q.x), Y = Math.abs(q.y), Z = Math.abs(q.z);
      [a, b, c].forEach((v, j) => { const k = (i + j) * 2; if (X >= Y && X >= Z) { uv[k] = v.z * s; uv[k + 1] = v.y * s; } else if (Y >= Z) { uv[k] = v.x * s; uv[k + 1] = v.z * s; } else { uv[k] = v.x * s; uv[k + 1] = v.y * s; } });
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
  };
  class Batch {
    constructor() { this.m = new Map(); }
    add(g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = .22) {
      g = g.clone(); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); g = norm(g, mat === M.hazard ? .55 : s);
      if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
    }
    box(w, h, d, mat, x, y, z, r = .05, rx = 0, ry = 0, rz = 0) { return this.add(r ? new THREE.RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); }
    cyl(r, h, mat, x, y, z, rx = 0, rz = 0, r2 = r, seg = 28) { return this.add(new THREE.CylinderGeometry(r2, r, h, seg), mat, x, y, z, rx, 0, rz); }
    bolt(x, y, z, r = .075, ax = 'z') { const g = new THREE.CylinderGeometry(r, r, r * 1.1, 6, 1); return this.add(g, M.bolt, x, y, z, ax === 'z' ? Math.PI / 2 : 0, 0, ax === 'x' ? Math.PI / 2 : 0); }
    done(parent = scene, cast = true) { const out = new THREE.Group(); this.m.forEach((gs, mat) => { const me = new THREE.Mesh(THREE.BufferGeometryUtils.mergeGeometries(gs), mat); me.castShadow = cast && !noCast.has(mat); me.receiveShadow = true; out.add(me); }); parent.add(out); return out; }
  }
  const face = (w, h, t, x, y, z, parent = scene, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), S({ map: t, roughness: .55, metalness: .05, ...o })); m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; };
  const decal = (w, d, t, x, z, y = .012, op = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), S({ map: t, transparent: true, depthWrite: false, roughness: .85, opacity: op, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); return m; };
  const softT = T.soft(), blob = (w, d, x, z, op = .8, y = .02) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: softT, transparent: true, depthWrite: false, opacity: op })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 2; scene.add(m); };

  /* ---------- 厂房 ---------- */
  { const g = new THREE.PlaneGeometry(130, 60); g.rotateX(-Math.PI / 2); const f = new THREE.Mesh(norm(g, .13), M.concrete); f.position.set(0, 0, 16); f.receiveShadow = true; scene.add(f);
    const b = new Batch(), WZ = -6.5;
    b.box(130, 40, .4, M.wall, 0, 20, WZ - .2, 0); b.box(130, 2.7, .06, M.dado, 0, 1.35, WZ + .03, 0); b.box(130, .09, .08, M.dark, 0, 2.74, WZ + .04, 0);
    for (let x = -62; x < 62; x += 7) { b.box(.05, 40, .03, M.dado, x + 1.7, 20, WZ + .005, 0); for (let y = 5; y < 20; y += 3.4) b.cyl(.09, .05, M.dado, x + 3.2, y, WZ + .01, Math.PI / 2).cyl(.09, .05, M.dado, x + 7.2, y, WZ + .01, Math.PI / 2); }
    for (let y = 7.2; y < 30; y += 5.2) b.box(130, .05, .03, M.dado, 0, y, WZ + .005, 0);
    // 墙上管线
    [[11.9, .2], [12.5, .13], [12.95, .13]].forEach(([y, r]) => { b.add(new THREE.CylinderGeometry(r, r, 130, 16), r > .15 ? M.yellow : M.iron, 0, y, WZ + .45, 0, 0, Math.PI / 2); for (let x = -60; x < 60; x += 6) b.box(.16, r * 2.6, .5, M.dark, x, y, WZ + .3, .02); });
    // 配电柜
    [[-10.2, 2.6], [11.6, 2.1], [13.9, 2.1]].forEach(([x, w]) => { b.box(w, 4.2, 1, M.iron, x, 2.3, WZ + .7, .06).box(w - .3, 3.8, .06, M.black, x, 2.3, WZ + 1.22, .03).box(.1, .6, .12, M.steel, x + w / 2 - .35, 2.3, WZ + 1.3, .03); for (let i = 0; i < 5; i++) b.box(w - .9, .06, .05, M.dark, x, 3.2 + i * .15, WZ + 1.26, 0); });
    b.done(scene, true);
    const n304 = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 5.6), S({ map: T.stencil('304', 1024, 600, '#2e3236', { num: 1 }), transparent: true, opacity: .82, roughness: .95 })); n304.position.set(17.4, 8.6, WZ + .06); n304.receiveShadow = true; scene.add(n304);
    // 地面喷漆
    const ln = (w, d, x, z) => { const c = T.cv(256, 256), k = c[1]; k.fillStyle = '#efb900'; k.fillRect(0, 0, 256, 256); k.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { k.globalAlpha = T.rand() * .6; const s = T.rand() * 9; k.fillRect(T.rand() * 256, T.rand() * 256, s, s); } const t = T.tex(c[0], true, true); t.repeat.set(w / 3, d / 3); decal(w, d, t, x, z); };
    ln(120, .22, 0, 8.6); ln(120, .22, 0, 9.15); 
    const hz = T.hazard.clone(); hz.repeat.set(36, 1); hz.needsUpdate = true; decal(18, .5, hz, 0, 6.4, .014, .92);
    decal(9, 1.9, T.stencil('越线前先停机', 1400, 296, '#e9b400'), -1.2, 7.55, .015, .95);
    blob(17, 11, 0, 1.6, .95); blob(9, 8, K.PRN, 1.4, .9);
  }

  /* ---------- 机座与三条轨道 ---------- */
  { const b = new Batch();
    b.box(11.6, .5, 3.6, M.iron, 0, .25, 0, .09).box(6.2, 1.2, 2.5, M.iron, 0, 1, 0, .1).box(3.5, .16, 1.9, M.steel, 0, 1.63, 0, .04);
    for (let i = -5; i <= 5; i++) b.bolt(i * 1.05, .52, 1.62, .1, 'y');
    for (let i = -4; i <= 4; i++) if (Math.abs(i) < 3) b.box(.14, .9, .16, M.iron, i * 1.2, .98, 1.3, .03);
    // 运行轨：贯穿整个车间
    [-.44, .44].forEach(z => b.box(84, .2, .2, M.steel, 0, 1.68, z, .025).box(84, .34, .1, M.iron, 0, 1.42, z, .01));
    for (let x = -40; x <= 40; x += 2.7) if (Math.abs(x) > 5) b.box(.34, 1.3, .3, M.iron, x, .65, -.42, .03).box(.34, 1.3, .3, M.iron, x, .65, .42, .03).box(.5, .14, 1.5, M.iron, x, 1.24, 0, .02).box(.8, .1, 1.7, M.iron, x, .05, 0, .02).bolt(x, .5, .58).bolt(x, .9, .58);
    // 就绪轨 / 等待轨
    [[K.READY_Z, K.READY_Y], [K.WAIT_Z, K.WAIT_Y]].forEach(([z, y]) => {
      [-.42, .42].forEach(o => b.box(16.6, .16, .2, M.steel, 0, y - .08, z + o, .025).box(16.6, y - .2, .1, M.iron, 0, (y - .16) / 2, z + o, .01).box(16.6, .06, .26, M.iron, 0, .04, z + o, .01));
      for (let x = -7.7; x <= 7.8; x += 1.1) b.box(.24, .12, 1.02, M.iron, x, y - .26, z, .02).bolt(x, y - .28, z + .5, .06);
      [-8.35, 8.35].forEach(x => { const s = Math.sign(x); b.box(.5, y + 1, 1.5, M.black, x, (y + 1) / 2, z, .05).box(.06, .7, 1.4, M.hazard, x - s * .27, y + .5, z, .01).box(.54, .7, .04, M.hazard, x, y + .5, z + .76, .01); [-.35, .35].forEach(o => { b.cyl(.12, .3, M.steel, x - s * .42, y + .42, z + o, 0, Math.PI / 2).cyl(.19, .1, M.rubber, x - s * .6, y + .42, z + o, 0, Math.PI / 2); }); });
    });
    b.done();
    [['就绪', K.READY_Z, K.READY_Y], ['等待', K.WAIT_Z, K.WAIT_Y]].forEach(([t, z, y]) => { [-8.35, 8.35].forEach(x => { const m = face(1.5, .62, T.sign(t, 512, 212, { bg: '#f1bb00', fg: '#17191b', border: 9, size: 128, space: 20, wear: 60 }), x, y + 1.1, z + .2); m.rotation.x = -.95; m.position.y = y + 1.16; const k = new THREE.Mesh(new THREE.BoxGeometry(1.6, .72, .08), M.dark); k.position.copy(m.position); k.rotation.copy(m.rotation); k.translateZ(-.05); k.castShadow = true; scene.add(k); }); });
  }

  /* ---------- 龙门 ---------- */
  { const b = new Batch();
    [-1, 1].forEach(s => { const x = s * 3.6;
      b.box(1.5, 5.95, 2.7, M.yellow, x, 3.45, 0, .1).box(1.72, 1.0, 2.95, M.iron, x, .98, 0, .08).box(1.54, .85, .05, M.hazard, x, 2.02, 1.355, .01).box(.05, .85, 2.6, M.hazard, x + s * .755, 2.95 + .5, 0, .01);
      // 门洞
      b.box(.06, 1.75, 1.66, M.dark, x + s * .757, 2.5, 0, .01).box(.12, .14, 1.95, M.iron, x + s * .8, 3.43, 0, .02).box(.12, 1.8, .14, M.iron, x + s * .8, 2.5, .9, .02).box(.12, 1.8, .14, M.iron, x + s * .8, 2.5, -.9, .02);
      b.box(.06, 1.75, 1.66, M.dark, x - s * .757, 2.5, 0, .01);
      // 正面加强筋 + 检修门
      b.box(.98, 2.3, .07, M.yellow, x, 4.75, 1.37, .03); [-.4, .4].forEach(o => [3.78, 4.75, 5.72].forEach(y => b.bolt(x + o, y, 1.42)));
      b.box(.62, .5, .05, M.black, x, 5.2, 1.42, .02).box(.5, .06, .05, M.steel, x, 4.15, 1.44, .01).box(.5, .06, .05, M.steel, x, 4.3, 1.44, .01).box(.5, .06, .05, M.steel, x, 4.45, 1.44, .01);
      // 导柱
      b.cyl(.17, 4.7, M.chrome, s * 2.35, 4.05, -.55).cyl(.17, 4.7, M.chrome, s * 2.35, 4.05, .55).cyl(.27, .3, M.iron, s * 2.35, 1.85, .55).cyl(.27, .3, M.iron, s * 2.35, 1.85, -.55);
      // 红牌托架
      b.box(.95, .3, .75, M.iron, s * 3.35, K.PLATE_Y - 2.34, 1.78, .04).box(.34, .8, .5, M.iron, s * 3.5, K.PLATE_Y - 2.62, 1.6, .04).box(.86, .08, .7, M.rubber, s * 3.35, K.PLATE_Y - 2.16, 1.86, .02);
      // 侧面电缆
      b.cyl(.09, 5.4, M.rubber, x + s * .82, 4.4, -1.05).cyl(.07, 5.4, M.red, x + s * .82, 4.4, -.82);
    });
    b.box(9.4, 1.55, 3, M.yellow, 0, 7.17, 0, .12).box(9.5, .16, 3.1, M.iron, 0, 6.42, 0, .03).box(9.5, .16, 3.1, M.iron, 0, 7.96, 0, .03);
    for (let i = -8; i <= 8; i++) { b.bolt(i * .56, 6.62, 1.51); b.bolt(i * .56, 7.74, 1.51); }
    b.box(2.6, .5, 2.1, M.iron, 0, 6.2, 0, .06);
    b.box(.18, 1.2, .1, M.yellow, -4.2, 7.18, 1.52, .03).box(.18, 1.2, .1, M.yellow, 4.2, 7.18, 1.52, .03);
    // 飞轮轴承座
    b.box(1.6, .5, 1, M.iron, 5, 4.9, -.35, .08).box(.7, 3.1, .5, M.iron, 5.75, 3.4, -.95, .05).box(1.5, .3, 1.4, M.iron, 5.75, .15, -.95, .05).box(.7, 1.8, .5, M.iron, 5.75, .9, -.95, .05).cyl(.42, .6, M.iron, 5.75, 4.9, -.4, Math.PI / 2);
    // 电机
    b.cyl(.62, 1.5, M.black, 7.92, 3.35, -.75, Math.PI / 2).box(1.1, 2.8, 1.2, M.iron, 7.92, 1.4, -.8, .06); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b.box(.06, .16, 1.3, M.black, 7.92 + Math.cos(a) * .64, 3.35 + Math.sin(a) * .64, -.75, 0, 0, 0, a - 1.57); }
    b.done();
    const t = face(6.7, .92, T.sign('中央处理工位　一次只运行一件', 1640, 225, { bg: '#17191b', fg: '#f3eee2', border: 8, size: 104, wear: 120 }), 0, 7.18, 1.525); t.castShadow = false;
    face(.52, .4, T.sign('8', 160, 128, { bg: '#17191b', fg: '#f6bd00', num: 1, size: 116 }), 3.6, 5.2, 1.452); face(.52, .4, T.sign('128', 160, 128, { bg: '#17191b', fg: '#f6bd00', num: 1, size: 106 }), -3.6, 5.2, 1.452);
  }

  /* ---------- 铸铁大字「开源社」 ---------- */
  const letters = [];
  { const E = 3.02, face_ = S({ map: T.black, roughness: .42, metalness: .3 });
    [...club.name].forEach((ch, i, arr) => {
      let g = new THREE.ExtrudeGeometry(T.glyph(ch, small ? 170 : 240), { depth: .3, bevelEnabled: true, bevelThickness: .012, bevelSize: .007, bevelSegments: 2, steps: 1 });
      g.computeBoundingBox(); const lo = g.boundingBox.min.y; g.translate(0, -lo, -.15); g.scale(E, E, E); g = norm(g, .3);
      const m = new THREE.Mesh(g, face_); m.castShadow = m.receiveShadow = true; const G = new THREE.Group(); G.add(m); G.position.set((i - (arr.length - 1) / 2) * 3.0, 8.04, 0); scene.add(G);
      letters.push({ g: G, y: 0, v: 0, r: 0, rv: 0, base: 8.04 });
    });
  }

  /* ---------- 冲头 ---------- */
  const ram = new THREE.Group(); { const b = new Batch();
    b.box(4.4, .62, 1.9, M.iron, 0, .85, 0, .07).box(2.5, .56, 1.7, M.black, 0, .28, 0, .06).box(2.54, .22, 1.74, M.hazard, 0, .16, 0, .02).cyl(.46, 2.3, M.chrome, 0, 2.25, 0).cyl(.62, .3, M.iron, 0, 1.28, 0);
    [-1, 1].forEach(s => [-.55, .55].forEach(z => b.cyl(.32, .8, M.steel, s * 2.35 * .97, .86, z)));
    for (let i = -3; i <= 3; i++) b.bolt(i * .55, .88, .97); b.done(ram); scene.add(ram); }

  /* ---------- 飞轮（齿圈）与小齿轮 ---------- */
  const gear = (r, h, n, hole, depth) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = i / n * 6.28318, w = 6.28318 / n;[[0, r], [.28, r], [.38, r + h], [.68, r + h], [.78, r]].forEach(([k, q], j) => { const x = Math.cos(a + w * k) * q, y = Math.sin(a + w * k) * q; i + j ? s.lineTo(x, y) : s.moveTo(x, y); }); } s.closePath(); if (hole) { const p = new THREE.Path(); p.absarc(0, 0, hole, 0, 6.2832, true); s.holes.push(p); } const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1, curveSegments: 40 }); g.translate(0, 0, -depth / 2); return g; };
  const wheel = new THREE.Group(), pinion = new THREE.Group();
  { const b = new Batch(); b.add(gear(2.02, .15, 54, 1.62, .5), M.iron); const ring = new THREE.Shape(); ring.absarc(0, 0, 1.9, 0, 6.2832); const h = new THREE.Path(); h.absarc(0, 0, 1.56, 0, 6.2832, true); ring.holes.push(h); const rg = new THREE.ExtrudeGeometry(ring, { depth: .66, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, curveSegments: 48 }); rg.translate(0, 0, -.33); b.add(rg, M.yellow);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; b.box(1.3, .3, .26, M.iron, Math.cos(a) * 1, Math.sin(a) * 1, 0, .06, 0, 0, a).box(1.3, .1, .4, M.iron, Math.cos(a) * 1, Math.sin(a) * 1, 0, .03, 0, 0, a); }
    b.cyl(.46, .8, M.iron, 0, 0, 0, Math.PI / 2).cyl(.22, 1.05, M.steel, 0, 0, .02, Math.PI / 2); for (let i = 0; i < 6; i++) b.bolt(Math.cos(i * 1.047 + .5) * .34, Math.sin(i * 1.047 + .5) * .34, .42, .06);
    // 配重：一段黑漆轮缘，让转动看得见
    [0, 1, 2].forEach(k => { const s = new THREE.Shape(), a0 = k * .34, a1 = a0 + .17; s.absarc(0, 0, 1.91, a0, a1, false); s.absarc(0, 0, 1.55, a1, a0, true); const g = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, .355); b.add(g, M.dark); });
    b.done(wheel); wheel.position.set(5.75, 4.9, .55); scene.add(wheel);
    const p = new Batch(); p.add(gear(.52, .15, 14, 0, .56), M.steel).cyl(.2, .8, M.iron, 0, 0, 0, Math.PI / 2); p.done(pinion); 
    const dx = 2.67; pinion.position.set(5.75 + dx * Math.cos(-.62), 4.9 + dx * Math.sin(-.62), .55); scene.add(pinion);
    const sh = new Batch(); sh.cyl(.2, 1.6, M.steel, pinion.position.x, pinion.position.y, -.1, Math.PI / 2).box(.9, .7, .6, M.iron, pinion.position.x, pinion.position.y - .1, -.6, .05); sh.done();
  }

  /* ---------- 工位灯、警灯 ---------- */
  const lamp = S({ color: 0x2a2010, emissive: 0xffc56b, emissiveIntensity: 2.4 }); [-1.55, 1.55].forEach(x => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .08, 20), lamp); m.position.set(x, 6.3, 1.2); scene.add(m); });
  const stackMats = ['#d31f17', '#f6bd00', '#e9f0e2'].map(c => S({ color: c, emissive: c, emissiveIntensity: .1, roughness: .3, transparent: true, opacity: .95 }));
  { const b = new Batch(); [-1, 1].forEach(s => b.cyl(.07, .5, M.steel, s * 5.0, 7.35, .9).box(.5, .1, .5, M.iron, s * 4.85, 7.1, .9, .02)); b.done(); }
  const beacons = [-1, 1].map(s => { const G = new THREE.Group(); G.position.set(s * 5.0, 7.62, .9); const base = new THREE.Mesh(new THREE.CylinderGeometry(.34, .38, .16, 24), M.dark); const dome = new THREE.Mesh(new THREE.CapsuleGeometry(.27, .26, 6, 20), S({ color: 0xd3170f, emissive: 0xff2010, emissiveIntensity: .12, roughness: .22, transparent: true, opacity: .92 })); dome.position.y = .34; G.add(base, dome); scene.add(G); return { G, dome }; });

  /* ---------- 红牌与铁链 ---------- */
  const plate = new THREE.Group(); { const b = new Batch(); b.box(5.86, 3.26, .2, M.iron, 0, 0, 0, .05); [-1, 1].forEach(s => b.box(.6, .5, .26, M.iron, s * 2.1, 1.75, 0, .05).box(.16, 3.3, .3, M.steel, s * 2.9, 0, 0, .03)); b.done(plate); [-1, 1].forEach(s => [-1, 1].forEach(q => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .08, 6), M.steel); m.rotation.x = Math.PI / 2; m.position.set(s * 2.62, q * 1.42, .15); plate.add(m); })); }
  const plateFace = face(5.62, 3.13, null, 0, 0, .106, plate, { roughness: .85, color: 0x8a8a8a, emissive: 0xffffff, emissiveIntensity: .52 }); plate.scale.setScalar(K.PS); plate.position.set(0, 20, K.PLATE_Z); plate.visible = true; scene.add(plate);
  const NL = 46, chain = new THREE.InstancedMesh(new THREE.TorusGeometry(.13, .045, 5, 9).scale(1, 1.5, 1), M.steel, NL * 2); chain.castShadow = true; chain.frustumCulled = false; scene.add(chain);

  /* ---------- 年份车厢 ---------- */
  const cars = club.timeline.map((ev) => { const G = new THREE.Group(), b = new Batch(); b.box(1.62, 1.18, 1.36, M.iron, 0, .72, 0, .06).box(1.7, .16, 1.44, M.black, 0, .1, 0, .03).box(1.7, .1, 1.44, M.black, 0, 1.3, 0, .03); [-.62, .62].forEach(x => { b.box(.1, 1.2, 1.46, M.black, x * 1.24, .7, 0, .02); }); b.done(G); const on = T.car(ev, true), off = T.car(ev, false); const f = face(1.4, 1.06, off, 0, .72, .69, G, { roughness: .5 }); scene.add(G); return { G, f, on, off, y: 0, v: 0 }; });

  /* ---------- 项目方块：六台各自会动的小机器 ---------- */
  const glow = (c, i = .15) => S({ color: c, emissive: c, emissiveIntensity: i, roughness: .4 });
  const EMB = [
    (g) => { // 握手：小机械臂
      const mk = (b, p) => { const q = new THREE.Group(); b.done(q); p.add(q); return q; };
      mk(new Batch().cyl(.3, .16, M.iron, 0, .08, 0).cyl(.2, .22, M.yellow, 0, .24, 0), g); const a = mk(new Batch().box(.17, .52, .2, M.yellow, 0, .24, 0, .05).cyl(.13, .28, M.iron, 0, 0, 0, Math.PI / 2).cyl(.11, .26, M.iron, 0, .48, 0, Math.PI / 2), g); a.position.y = .36; const c = mk(new Batch().box(.14, .44, .16, M.yellow, 0, .2, 0, .04).cyl(.08, .22, M.iron, 0, .42, 0, Math.PI / 2), a); c.position.y = .48; const h = mk(new Batch().box(.26, .07, .12, M.iron, 0, .05, 0, .02).box(.05, .2, .1, M.steel, -.1, .16, 0, .01).box(.05, .2, .1, M.steel, .1, .16, 0, .01), c); h.position.y = .44;
      return (t, k) => { a.rotation.z = -.35 + Math.sin(t * 2.1) * .3 * k; c.rotation.z = 1.35 + Math.sin(t * 2.1 + 1) * .4 * k; h.rotation.z = .5 + Math.sin(t * 6) * .5 * k; };
    },
    (g) => { // 小源：一层层叠起来的模型
      const L = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.RoundedBoxGeometry(.98, .085, .8, 2, .02), i === 5 ? glow(0xf6bd00, .1) : i % 2 ? M.white : M.black); m.castShadow = true; g.add(m); L.push(m); } const b = new Batch();[[-.4, -.3], [.4, -.3], [-.4, .3], [.4, .3]].forEach(([x, z]) => b.cyl(.035, .95, M.steel, x, .47, z)); b.done(g);
      return (t, k) => L.forEach((m, i) => { m.position.y = .1 + i * .145 + Math.max(0, Math.sin(t * 5 - i * .9)) * .05 * k; });
    },
    (g) => { // 透明脑：玻璃箱里的激活
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, .86, .84), S({ color: 0xcfe0dc, transparent: true, opacity: .24, roughness: .05, metalness: .1, depthWrite: false })); m.position.y = .47; m.renderOrder = 3; g.add(m); const b = new Batch(); b.box(1.06, .06, .9, M.black, 0, .03, 0, .01).box(1.06, .05, .9, M.black, 0, .91, 0, .01);[[-.5, -.42], [.5, -.42], [-.5, .42], [.5, .42]].forEach(([x, z]) => b.box(.05, .86, .05, M.black, x, .47, z, .01)); const N = []; const P = []; [3, 4, 3].forEach((n, l) => { for (let i = 0; i < n; i++) P.push([(l - 1) * .32, .47 + (i - (n - 1) / 2) * .2, (i % 2 - .5) * .22, l]); }); P.forEach(p => { const s = new THREE.Mesh(new THREE.SphereGeometry(.062, 12, 10), glow(0xe8391f, .3)); s.position.set(p[0], p[1], p[2]); g.add(s); N.push(s); }); P.forEach(p => P.forEach(q => { if (q[3] === p[3] + 1) { const a = new THREE.Vector3(...p.slice(0, 3)), c = new THREE.Vector3(...q.slice(0, 3)), d = c.clone().sub(a), l = d.length(), cy = new THREE.CylinderGeometry(.009, .009, l, 5); cy.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const mid = a.add(c).multiplyScalar(.5); b.add(cy, M.iron, mid.x, mid.y, mid.z); } })); b.done(g);
      return (t, k) => N.forEach((s, i) => { const v = Math.max(0, Math.sin(t * 4 - P[i][3] * 1.3 + i * .7)); s.material.emissiveIntensity = .15 + v * 1.6 * k; s.scale.setScalar(.85 + v * .5 * k); });
    },
    (g) => { // 排队侠：八个插销轮流上
      const L = []; new Batch().box(1.1, .14, .84, M.black, 0, .07, 0, .02).done(g); for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .5, 16), i ? M.steel : M.steel); const c = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, .1, 16), glow(0xf6bd00, .1)); c.position.y = .27; m.add(c); m.castShadow = true; m.position.set((i % 4 - 1.5) * .26, .3, i < 4 ? -.2 : .2); g.add(m); L.push([m, c]); }
      return (t, k) => L.forEach(([m, c], i) => { const o = [0, 1, 2, 3, 7, 6, 5, 4][i], p = (t * 3 - o + 80) % 8, v = p < 1 ? Math.sin(p * Math.PI) : 0; m.position.y = .28 + v * .3 * k; c.material.emissiveIntensity = .08 + v * 1.4 * k; });
    },
    (g) => { // 课表炼金术：翻动的课表格
      const L = []; const G = new THREE.Group(); G.position.set(0, .5, 0); G.rotation.x = -.3; g.add(G); new Batch().box(1.14, .92, .08, M.black, 0, 0, -.06, .02).box(.9, .12, .5, M.iron, 0, -.44, -.08, .02).done(G); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const on = r && (r * 7 + c * 3) % 4; const m = new THREE.Mesh(new THREE.BoxGeometry(.17, .15, .07), !r ? M.iron : on ? glow(0xf6bd00, .08) : M.white); m.position.set((c - 2) * .21, .3 - r * .2, .02); m.castShadow = true; G.add(m); if (r) L.push([m, r, c]); }
      return (t, k) => L.forEach(([m, r, c]) => { const p = (t * .9 - (r + c) * .08) % 2; m.rotation.x = (p < .4 && p > 0 ? p / .4 * Math.PI : 0) * k; });
    },
    (g) => { // 回声：号角与声圈
      const G = new THREE.Group(); G.position.set(0, .5, -.1); G.rotation.x = -.12; g.add(G); const pr = [[.08, -.32], [.1, -.1], [.17, .1], [.3, .26], [.46, .36], [.48, .37]].map(p => new THREE.Vector2(p[0], p[1])); const horn = new THREE.Mesh(new THREE.LatheGeometry(pr, 36), S({ color: 0xc91d16, roughness: .35, side: THREE.DoubleSide })); horn.rotation.x = Math.PI / 2; horn.castShadow = true; G.add(horn); new Batch().cyl(.16, .3, M.black, 0, 0, -.36, Math.PI / 2).box(.12, .5, .12, M.iron, 0, -.3, -.2, .02).box(.6, .08, .5, M.iron, 0, -.46, -.1, .02).done(G); const R = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(.2 + i * .11, .018, 6, 32), M.steel); G.add(m); R.push(m); }
      return (t, k) => R.forEach((m, i) => { m.position.z = .3 + i * .03 + Math.sin(t * 9 - i) * .05 * k; });
    }
  ];
  const blocks = club.projects.map((p, i) => { const G = new THREE.Group(), body = new THREE.Group(); G.add(body); const b = new Batch(); b.box(1.62, .78, 1.24, M.white, 0, .5, 0, .07).box(1.7, .2, 1.3, M.black, 0, .1, 0, .04).box(1.3, .07, 1.0, M.black, 0, .91, 0, .02);[-.74, .74].forEach(x => [-.52, .52].forEach(z => b.cyl(.05, .06, M.steel, x, .91, z))); b.done(body); face(1.42, .66, T.block(p), 0, .52, .628, body, { roughness: .5 }); const e = new THREE.Group(); e.position.y = .94; body.add(e); const anim = EMB[i](e); anim(0, 0); const pick = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.75, 1.3), new THREE.MeshBasicMaterial({ visible: false })); pick.position.y = .87; pick.userData.block = i; G.add(pick); scene.add(G); return { i, G, body, anim, pick }; });

  /* ---------- 落点指示 ---------- */
  const target = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.5), new THREE.MeshBasicMaterial({ color: 0xf6bd00, transparent: true, opacity: 0, depthWrite: false })); target.rotation.x = -Math.PI / 2; target.renderOrder = 4; scene.add(target);

  /* ---------- 确认台 ---------- */
  const ack = new THREE.Group(); const cap = new THREE.Group(); let capMat, ringMat;
  { const b = new Batch(); b.box(1.5, .16, 1.3, M.iron, 0, .08, 0, .03).box(.56, 1.7, .5, M.black, 0, .95, 0, .05); b.done(ack); [-.6, .6].forEach(x => [-.5, .5].forEach(z => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .08, 6), M.steel); m.position.set(x, .19, z); ack.add(m); }));
    const head = new THREE.Group(); head.position.set(0, 2.05, .1); head.rotation.x = .62; ack.add(head); new Batch().box(1.86, .62, 1.86, M.iron, 0, 0, 0, .09).box(1.7, .05, 1.7, M.hazard, 0, .32, 0, .02).cyl(.72, .16, M.dark, 0, .4, 0).cyl(.66, .12, M.steel, 0, .46, 0).done(head);
    ringMat = S({ color: 0x301008, emissive: 0xff3018, emissiveIntensity: 0, roughness: .4 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(.7, .055, 10, 48), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = .5; head.add(ring);
    capMat = S({ color: 0xc8170f, emissive: 0xff2a10, emissiveIntensity: .05, roughness: .32 }); const pr = [[0, .3], [.4, .29], [.56, .23], [.6, .14], [.6, .02], [.5, 0], [.34, -.1]].map(p => new THREE.Vector2(p[0], p[1])).reverse(); const c = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), capMat); c.castShadow = true; cap.add(c); const lb = new THREE.Mesh(new THREE.PlaneGeometry(.82, .4), new THREE.MeshBasicMaterial({ map: (() => { const [cc, x] = T.cv(328, 160); x.fillStyle = '#fff8ea'; x.font = '900 150px "Big Shoulders Display","Noto Sans SC"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ACK', 164, 88); return T.tex(cc); })(), transparent: true, depthWrite: false })); lb.rotation.x = -Math.PI / 2; lb.position.y = .305; cap.add(lb); cap.position.y = .56; head.add(cap);
    const pk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.2, 1.9), new THREE.MeshBasicMaterial({ visible: false })); pk.position.y = .4; pk.userData.ack = true; head.add(pk); ack.userData.pick = pk; ack.position.set(4.9, 0, 6.2); ack.rotation.y = -.28; scene.add(ack); blob(3, 2.8, 4.9, 6.2, .8);
  }

  /* ---------- 打印机 ---------- */
  const prn = { drums: [] }; { const G = new THREE.Group(); G.position.set(K.PRN, 0, 1.6); scene.add(G); const b = new Batch();
    [-1, 1].forEach(s => { const x = s * 2.55; b.box(.5, 3.9, 3.0, M.yellow, x, 1.95, -.3, .12).box(.62, .5, 3.3, M.iron, x, .25, -.3, .06).box(.05, 1.4, 1.6, M.black, x + s * .26, 2.2, -.3, .02).box(.52, .42, .05, M.hazard, x, .78, 1.22, .01); [[.9, 1.24], [3.5, 1.24]].forEach(([y, z]) => b.bolt(x - .13, y + .3, z - .03).bolt(x + .13, y + .3, z - .03)); });
    b.box(4.6, .5, 2.6, M.iron, 0, .5, -.4, .05).box(4.6, 1.3, .3, M.iron, 0, 1.35, -.6, .05).box(4.62, .34, .9, M.black, 0, 3.86, -.9, .05).cyl(.07, 4.8, M.chrome, 0, 3.2, .52, 0, Math.PI / 2).cyl(.07, 4.8, M.chrome, 0, 3.42, .42, 0, Math.PI / 2);
    // 纸盘
    b.box(5.4, .12, 2.7, M.iron, 0, .42, 2.5, .03).box(5.4, .5, .12, M.iron, 0, .62, 3.85, .03).box(.12, .5, 2.7, M.iron, -2.68, .62, 2.5, .03).box(.12, .5, 2.7, M.iron, 2.68, .62, 2.5, .03); [-2.4, 2.4].forEach(x => [1.6, 3.5].forEach(z => b.box(.16, .4, .16, M.dark, x, .2, z, .02)));
    b.done(G); face(3.2, .3, T.sign('行式打印机　新纸在上', 1000, 94, { bg: '#17191b', fg: '#f3eee2', size: 60, wear: 20 }), 0, 3.86, -.44, G);
    const drum = (r, y, z, mat, ribs) => { const d = new THREE.Group(), q = new Batch(); q.cyl(r, 4.55, mat, 0, 0, 0, 0, Math.PI / 2); if (ribs) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; q.box(4.5, .05, .05, M.steel, 0, Math.cos(a) * r, Math.sin(a) * r, 0, a); } q.done(d); d.position.set(0, y, z); G.add(d); prn.drums.push([d, r]); };
    drum(.62, 2.5, -.1, M.rubber, 1); drum(.24, 1.72, .72, M.steel, 0);
    // 纸带路径
    const pts = [[4.6, -1.2], [3.6, -.95], [3.14, -.35], [3.13, .05], [2.86, .5], [2.45, .72], [1.9, 1.05], [1.35, 1.55], [.98, 2.15], [.86, 2.75], [.84, 3.6]].map(p => new THREE.Vector3(0, p[0], p[1])); const cu = new THREE.CatmullRomCurve3(pts), NN = 80, W = 3.9, pos = [], uv = [], ix = [], L = cu.getLength(); for (let i = 0; i <= NN; i++) { const p = cu.getPointAt(i / NN); pos.push(-W / 2, p.y, p.z, W / 2, p.y, p.z); const v = 1 - i / NN * L / 7.8; uv.push(0, v, 1, v); if (i < NN) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const pt = T.paper(club.news); prn.tex = pt; const pm = new THREE.Mesh(g, S({ map: pt, roughness: .9, side: THREE.DoubleSide })); pm.castShadow = pm.receiveShadow = true; G.add(pm);
    const st = new Batch(); for (let i = 0; i < 9; i++) st.box(3.92, .024, 1.9, M.white, (T.rand() - .5) * .05, .5 + i * .032, 2.65 + (T.rand() - .5) * .05, 0); st.done(G);
    const head = new THREE.Group(); new Batch().box(.62, .5, .42, M.black, 0, 0, 0, .05).box(.3, .1, .44, M.hazard, 0, .16, .01, .01).done(head); head.position.set(0, 3.3, .56); G.add(head); prn.head = head; }

  /* ---------- 灯光 ---------- */
  const sun = new THREE.DirectionalLight(0xfff6ea, 3.1); sun.position.set(-11, 16, 12); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = -16; sc.right = 16; sc.top = 14; sc.bottom = -12; sc.near = 1; sc.far = 60; sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 2.4; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xfffaf0, 0x9f978a, .6); scene.add(hemi);
  const warm = new THREE.PointLight(0xffb65c, 0, 9, 1.6); warm.position.set(0, 5.4, 1.9); scene.add(warm);
  const sweep = new THREE.SpotLight(0xff1a08, 0, 60, .42, .9, .6); sweep.position.set(0, 8.6, 1.4); scene.add(sweep, sweep.target);
  scene.background = new THREE.Color(0xdcd8cd); scene.fog = new THREE.Fog(0xdcd8cd, 48, 110);

  /* ---------- 尘土 ---------- */
  const ND = small ? 110 : 220, dp = new Float32Array(ND * 3), da = new Float32Array(ND * 2), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('a', new THREE.BufferAttribute(da, 2)); const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { H: { value: 900 }, C: { value: new THREE.Color(0xbdb4a2) } }, vertexShader: 'attribute vec2 a;uniform float H;varying float o;void main(){o=a.y;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=a.x*H*projectionMatrix[1][1]*.5/-m.z;}', fragmentShader: 'varying float o;uniform vec3 C;void main(){vec2 p=gl_PointCoord-.5;float d=smoothstep(.5,.05,length(p));if(o<.004)discard;gl_FragColor=vec4(C*(1.-p.y*.25),d*o);\n#include <colorspace_fragment>\n}' }); const dust = new THREE.Points(dg, dm); dust.frustumCulled = false; dust.renderOrder = 6; scene.add(dust);
  const D = Array.from({ length: ND }, () => ({ l: 0 })); let di = 0;
  const puff = (x, y, z, w, n, pow) => { for (let i = 0; i < n; i++) { const d = D[di++ % ND], s = Math.random() - .5; Object.assign(d, { x: x + s * w, y: y + Math.random() * .1, z: z + (Math.random() - .5) * .5, vx: s * 5 * pow, vy: (.5 + Math.random() * 1.6) * pow, vz: (.6 + Math.random() * 2) * pow, l: 1, k: .75 + Math.random() * .9, s: .35 + Math.random() * .6 }); } };
  const stepDust = (dt) => { D.forEach((d, i) => { if (d.l > 0) { d.l -= dt * d.k; const f = Math.exp(-3.4 * dt); d.vx *= f; d.vy *= f; d.vz *= f; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; dp[i * 3] = d.x; dp[i * 3 + 1] = d.y; dp[i * 3 + 2] = d.z; da[i * 2] = d.s * (1 + (1 - d.l) * 2.4); da[i * 2 + 1] = Math.max(0, d.l) ** 1.5 * .42; } else da[i * 2 + 1] = 0; }); dg.attributes.position.needsUpdate = dg.attributes.a.needsUpdate = true; };

  return { scene, M, letters, ram, wheel, pinion, lamp, beacons, plate, plateFace, chain, NL, cars, blocks, target, ack, cap, capMat, ringMat, prn, sun, hemi, warm, sweep, dm, puff, stepDust };
};
})();
