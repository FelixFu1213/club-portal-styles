/* 织机引擎：意匠图 → 经纬几何体；一张弹性网负责张力。 */
window.createLoom = function (canvas, opt) {
  const T = window.THREE, G = window.LOOM_GLSL;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('need webgl2');
  let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  const BG = new T.Color(opt.bg); renderer.setClearColor(BG, 1);
  const scene = new T.Scene(), FOV = 26, cam = new T.PerspectiveCamera(FOV, 1, 1, 2000);
  const lin = h => { const c = new T.Color(h); return new T.Vector3(c.r, c.g, c.b); };

  const U = {
    tDraft: { value: null }, tPick: { value: null }, tField: { value: null },
    uN: { value: new T.Vector2() }, uE: { value: 14 }, uSelv: { value: 2 }, uFront: { value: 0 }, uTime: { value: 0 }, uSel: { value: 0 }, uL: { value: 1 },
    uRope: { value: new T.Vector4() }, uEnd: { value: 0 },
    uCol: { value: new Array(6).fill(0) }, uSurf: { value: new Array(6).fill(0) }, uRow: { value: new Array(16).fill(0) },
    uY0: { value: 0 }, uYspan: { value: 100 }, uThin: { value: 1 },
    uCA: { value: opt.warpA.map(lin) }, uCB: { value: opt.warpB.map(lin) }, uWC: { value: opt.weft.map(lin) },
    uCam: { value: new T.Vector3() }, uLight: { value: new T.Vector3(-.5, .6, .7) }, uFog: { value: lin(opt.bg) }, uFogR: { value: new T.Vector2(1e4, 2e4) }, uDetail: { value: 1 }, uShut: { value: new T.Vector4(0, 0, 0, 0) }
  };
  { // 单纤维纹理：沿捻向拉长的噪声，带 mipmap，远处自动糊平不闪
    const n = 64, d = new Uint8Array(n * n * 4), a = [], b = []; for (let i = 0; i < n * n; i++) { a.push(Math.random()); b.push(Math.random()); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const g = (A, X, Y) => A[((Y % n) + n) % n * n + ((X % n) + n) % n], v = .5 + ((g(a, x >> 1, y) + g(a, x >> 1, y - 1) + g(a, x >> 1, y + 1)) / 3 - .5) * 1.1 + (g(b, x, y >> 1) - .5) * .45; d.set([v * 255, v * 255, v * 255, 255].map(q => Math.max(0, Math.min(255, q))), (y * n + x) * 4); }
    const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; U.tFib = { value: t };
  }
  const mat = v => new T.ShaderMaterial({ vertexShader: v, fragmentShader: G.frag, uniforms: U, side: T.DoubleSide });
  const mWarp = mat(G.warpV), mWeft = mat(G.weftV), mTail = mat(G.tailV);
  let warp, weft, tail, L = null;
  /* 梭子：黄杨木船形，肚子里躺着一管纬线 */
  const shuttle = new T.Group(); {
    const pts = 40, rad = 20, pos = [], ix = [];
    for (let a = 0; a <= pts; a++) { const u = a / pts * 2 - 1, r = Math.pow(1 - Math.pow(Math.abs(u), 2.4), .62), up = Math.pow(Math.abs(u), 5) * .5;
      for (let b = 0; b <= rad; b++) { const q = b / rad * Math.PI * 2; let y = Math.cos(q) * r * 1.75, z = Math.sin(q) * r * 1.05; if (z > .5 * r) z = .5 * r + (z - .5 * r) * .35; if (Math.abs(u) < .5 && Math.abs(y) < 1.0 && z > 0) z = -.35; pos.push(u * 9.5, y, z + up); } }
    for (let a = 0; a < pts; a++) for (let b = 0; b < rad; b++) { const i = a * (rad + 1) + b, j = i + rad + 1; ix.push(i, j, i + 1, j, j + 1, i + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
    const wc = document.createElement('canvas'); wc.width = 256; wc.height = 64;
    const m = new T.MeshPhysicalMaterial({ color: '#c98a45', roughness: .38, clearcoat: .6, clearcoatRoughness: .25, side: T.DoubleSide });
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat gq = sin((vO.y + sin(vO.x * .35) * .5) * 9. + vO.z * 5.) * .5 + .5; diffuseColor.rgb *= mix(.68, 1.1, gq * .5 + .5 * fract(sin(floor(vO.y * 14. + sin(vO.x * .5))) * 43.7));'); };
    shuttle.add(new T.Mesh(g, m));
    const coil = new T.CylinderGeometry(.72, .72, 8, 20, 90); const cp = coil.attributes.position; for (let i = 0; i < cp.count; i++) { const y = cp.getY(i), f = (1 + .10 * Math.sin(y * 17)) * (1 - .35 * Math.pow(Math.abs(y / 4), 3)); cp.setX(i, cp.getX(i) * f); cp.setZ(i, cp.getZ(i) * f); } coil.computeVertexNormals(); coil.rotateZ(Math.PI / 2);
    const cm = new T.Mesh(coil, new T.MeshPhysicalMaterial({ color: '#f1e4cb', roughness: .5, sheen: 1, sheenColor: '#ffffff' })); cm.position.z = .15; shuttle.add(cm);
    const tipG = new T.ConeGeometry(.5, 1.7, 16), tm = new T.MeshPhysicalMaterial({ color: '#e9dcc4', metalness: .9, roughness: .25 }); for (const s of [-1, 1]) { const o = new T.Mesh(tipG, tm); o.rotation.z = -s * Math.PI / 2; o.position.set(s * 9.7, 0, .5); shuttle.add(o); }
    scene.add(shuttle); const dl = new T.DirectionalLight('#fff1dd', 3.4); dl.position.set(-40, 80, 90); scene.add(dl, dl.target, new T.HemisphereLight('#f6d9ff', '#40203a', 1.5));
  }
  function setShuttle(x, y, z, s, rot) { shuttle.visible = s > .01; shuttle.position.set(x, -y, z); shuttle.scale.setScalar(Math.max(.01, s)); shuttle.rotation.z = rot; U.uShut.value.set(x, -y, z, s); }

  function strip(segs, rad) { // position.x: 截面 -1..1, position.y: 0..1 沿线
    const p = [], ix = [];
    for (let s = 0; s <= segs; s++) for (let r = 0; r <= rad; r++) p.push(r / rad * 2 - 1, s / segs, 0);
    for (let s = 0; s < segs; s++) for (let r = 0; r < rad; r++) { const a = s * (rad + 1) + r, b = a + rad + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
  }
  const seq = n => new T.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1);
  const add = (g, m) => { const o = new T.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; };

  /* ---------- 弹性网 ---------- */
  const S = { gx: 25, gy: 10 };
  function simInit() {
    S.gx = 25; S.gy = Math.ceil(L.len / 2.4) + 1; const n = S.gx * S.gy;
    for (const k of ['ux', 'uy', 'uz', 'vx', 'vy', 'vz', 'w', 'tx', 'ty', 'tz']) S[k] = new Float32Array(n);
    S.open = new Float32Array(S.gy);
    S.sx = L.N / (S.gx - 1); S.sy = L.len / (S.gy - 1);
    for (let j = 0; j < S.gy; j++) { const y = j * S.sy; S.open[j] = (y > L.rope[0] + 6 && y < L.rope[1] - 6) || y > L.end ? 1 : 0; }
    S.data = new Uint16Array(n * 4);
    U.tField.value && U.tField.value.dispose();
    const t = new T.DataTexture(S.data, S.gx, S.gy, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; U.tField.value = t;
  }
  let acc = 0;
  function simStep(dt, j0, j1) {
    const h = 1 / 120; acc = Math.min(acc + dt, 5 * h); const { gx, gy, ux, uy, uz, vx, vy, vz, w, tx, ty, tz, open } = S;
    j0 = Math.max(1, Math.floor(j0 / S.sy)); j1 = Math.min(gy - 2, Math.ceil(j1 / S.sy));
    const frontJ = U.uFront.value / S.sy;
    while (acc >= h) {
      acc -= h;
      for (let j = j0; j <= j1; j++) {
        const loose = open[j] || j > frontJ, cx = loose ? 2 : 230, cy = open[j] ? 900 : 260, k = open[j] ? 9 : 34, d = open[j] ? 1.5 : 4.2;
        for (let i = 0; i < gx; i++) {
          const a = j * gx + i, l = i ? a - 1 : a, r = i < gx - 1 ? a + 1 : a, u = a - gx, b = a + gx, ww = w[a];
          vx[a] += h * (cx * (ux[l] + ux[r] - 2 * ux[a]) + cy * (ux[u] + ux[b] - 2 * ux[a]) - k * ux[a] - d * vx[a] + ww * (tx[a] - ux[a]));
          vy[a] += h * (cx * (uy[l] + uy[r] - 2 * uy[a]) + cy * (uy[u] + uy[b] - 2 * uy[a]) - k * uy[a] - d * vy[a] + ww * (ty[a] - uy[a]));
          vz[a] += h * (cx * .5 * (uz[l] + uz[r] - 2 * uz[a]) + cy * .6 * (uz[u] + uz[b] - 2 * uz[a]) - k * uz[a] - d * vz[a] + ww * (tz[a] - uz[a]));
        }
      }
      for (let a = j0 * gx, e = (j1 + 1) * gx; a < e; a++) { ux[a] += h * vx[a]; uy[a] += h * vy[a]; uz[a] += h * vz[a]; }
    }
    const H = T.DataUtils.toHalfFloat, D = S.data;
    for (let a = j0 * gx, e = (j1 + 1) * gx; a < e; a++) { D[a * 4] = H(ux[a]); D[a * 4 + 1] = H(uy[a]); D[a * 4 + 2] = H(uz[a]); }
    U.tField.value.needsUpdate = true;
  }
  const xToI = x => (x / L.N + .5) * (S.gx - 1);
  function sample(x, y) {
    const i = Math.max(0, Math.min(S.gx - 1, Math.round(xToI(x)))), j = Math.max(0, Math.min(S.gy - 1, Math.round(y / S.sy))), a = j * S.gx + i;
    return [S.ux[a], S.uy[a], S.uz[a]];
  }
  function clearTargets() { S.w.fill(0); S.tx.fill(0); S.ty.fill(0); S.tz.fill(0); }
  function target(i, j, w, x, y, z) { // 权重叠加，目标取加权平均
    if (i < 0 || j < 0 || i >= S.gx || j >= S.gy || w <= .01) return; const a = j * S.gx + i, W = S.w[a] + w;
    S.tx[a] = (S.tx[a] * S.w[a] + x * w) / W; S.ty[a] = (S.ty[a] * S.w[a] + y * w) / W; S.tz[a] = (S.tz[a] * S.w[a] + z * w) / W; S.w[a] = W;
  }
  function impulse(x, y, rx, ry, ix, iy, iz) {
    const ci = xToI(x), cj = y / S.sy, ri = rx / S.sx, rj = ry / S.sy;
    for (let j = Math.max(0, Math.floor(cj - 2 * rj)); j <= Math.min(S.gy - 1, cj + 2 * rj); j++) for (let i = Math.max(0, Math.floor(ci - 2 * ri)); i <= Math.min(S.gx - 1, ci + 2 * ri); i++) {
      const g = Math.exp(-(((i - ci) / ri) ** 2) - (((j - cj) / rj) ** 2)), a = j * S.gx + i; S.vx[a] += ix * g; S.vy[a] += iy * g; S.vz[a] += iz * g;
    }
  }

  /* ---------- 意匠图 ---------- */
  function glyphMask(ch, w, h, font) {
    const Q = 8, c = document.createElement('canvas'); c.width = w * Q; c.height = h * Q; const x = c.getContext('2d', { willReadFrequently: true });
    x.font = font; x.textAlign = 'left'; const m = x.measureText(ch), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    x.scale(c.width / gw, c.height / gh); x.fillText(ch, m.actualBoundingBoxLeft, m.actualBoundingBoxAscent);
    const d = x.getImageData(0, 0, c.width, c.height).data, out = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let a = 0; for (let v = 0; v < Q; v++) for (let u = 0; u < Q; u++) a += d[((j * Q + v) * c.width + i * Q + u) * 4 + 3]; out[j * w + i] = a / (Q * Q * 255) > .5 ? 1 : 0; }
    return out;
  }
  function layout(o) {
    // o: {E, selv, len, rows:[{y,h,kind,cells:[type|0]*6}], rope:[ya,yb], end, glyphs:[{ch,i,j,w,h}], font, mobile, win}
    const N = o.E * 6 + o.selv * 2, Np = Math.ceil(o.end); L = { ...o, N, Np };
    const D = new Uint8Array(N * Np * 4), P = new Uint8Array(Np * 4);
    for (let j = 0; j < Np; j++) {
      P[j * 4 + 2] = (j > o.rope[0] && j < o.rope[1]) ? 0 : 255; P[j * 4 + 3] = 255;
      for (let i = 0; i < N; i++) D[(j * N + i) * 4] = ((i * 3 + j) % 8 === 0) ? 255 : 0;
    }
    for (const g of o.glyphs) {
      const m = glyphMask(g.ch, g.w, g.h, o.font);
      for (let v = 0; v < g.h; v++) for (let u = 0; u < g.w; u++) if (m[v * g.w + u]) { const i = g.i + u, j = g.j + v, a = (j * N + i) * 4; if (j >= Np) continue; const bind = (i * 3 + j) % 8 === 4; D[a] = bind ? 0 : 255; D[a + 1] = 150; }
      else { const a = ((g.j + v) * N + g.i + u) * 4; D[a] = 0; }
    }
    (o.demo || []).forEach(d => { // 图例旁边先织的四小段样子
      const a0 = Math.round(d.y - d.h / 2); for (let j = a0; j < a0 + d.h; j++) { P[j * 4] = 2; for (let i = 0; i < N; i++) { const a = (j * N + i) * 4; if (d.t === 'none' || i < o.selv + 1 || i >= N - o.selv - 1) { D[a] = 0; continue; } const u = i, v = j - a0;
        const on = d.t === 'satin' ? (i * 3 + j) % 8 !== 4 : d.t === 'twill' ? (u + v) % 6 < 4 : (Math.floor(u / 2) + Math.floor(v / 2)) % 2 === 0; D[a] = on ? 255 : 0; D[a + 1] = on ? 170 : 0; } } });
    o.rows.forEach((r, ri) => {
      const a0 = Math.round(r.y - r.h / 2), a1 = a0 + r.h;
      for (let j = a0; j < a1; j++) { if (j < 0 || j >= Np) continue; const e = Math.min(j - a0, a1 - 1 - j); P[j * 4] = r.kind[Math.min(e, r.kind.length - 1)]; P[j * 4 + 1] = ri + 1; for (let i = 0; i < N; i++) if (e < 2) D[(j * N + i) * 4] = 0; }
      r.cells.forEach((t, b) => {
        if (!t) return; const m = 1, i0 = o.selv + b * o.E + m, i1 = i0 + o.E - 2 * m;
        for (let j = a0 + 2; j < a1 - 2; j++) for (let i = i0; i < i1; i++) {
          if (j < 0 || j >= Np) continue; const a = (j * N + i) * 4, u = i - i0, v = j - a0; let on;
          if (t === 'satin') on = (i * 3 + j) % 8 !== 4; else if (t === 'twill') on = ((u + v) % 6) < 4; else on = ((Math.floor(u / 2) + Math.floor(v / 2)) % 2) === 0;
          D[a] = on ? 255 : 0; D[a + 1] = on ? (t === 'satin' ? 255 : 170) : 0; D[a + 2] = 255;
        }
      });
    });
    const tex = (d, w, h) => { const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
    U.tDraft.value && U.tDraft.value.dispose(); U.tPick.value && U.tPick.value.dispose();
    U.tDraft.value = tex(D, N, Np); U.tPick.value = tex(P, Np, 1);
    U.uN.value.set(N, Np); U.uE.value = o.E; U.uSelv.value = o.selv; U.uL.value = o.len; U.uEnd.value = o.end;
    U.uRope.value.set(o.rope[0], o.rope[1], o.ropeEase, .55 / Math.sin(Math.PI / o.E) * .98);
    for (const m of [warp, weft, tail]) if (m) { scene.remove(m); m.geometry.dispose(); }
    const win = o.win, rad = 4, seg = 2; L.rad = rad; L.seg = seg;
    const gw = strip(Math.round(win * seg), rad); gw.setAttribute('aI', seq(N)); gw.instanceCount = N; warp = add(gw, mWarp);
    const gf = strip(Math.round(N * seg), rad); gf.setAttribute('aI', seq(win)); gf.instanceCount = win; weft = add(gf, mWeft);
    // weft 的沿线参数需要 -1..1
    const pp = gf.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, pp.getY(i) * 2 - 1);
    if (o.tails) { const gt = strip(150, 5); const n = o.tails * 2; gt.setAttribute('aA', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); gt.setAttribute('aB', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); gt.setAttribute('aC', new T.InstancedBufferAttribute(new Float32Array(n * 2), 2)); gt.instanceCount = n; tail = add(gt, mTail); } else tail = null;
    simInit(); size();
  }
  function setTail(k, x0, y0, x1, y1, tension, grow, mx, my) {
    if (!tail) return; const a = tail.geometry.attributes.aA, b = tail.geometry.attributes.aB, c = tail.geometry.attributes.aC;
    for (let s = 0; s < 2; s++) { a.setXYZW(k * 2 + s, x0, y0, x1, y1); b.setXYZW(k * 2 + s, s, k, tension, grow); c.setXY(k * 2 + s, mx, my); } c.needsUpdate = a.needsUpdate = b.needsUpdate = true;
  }

  let W = 1, H = 1;
  function size() { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), v2 = new T.Vector2(), hit = new T.Vector3(), tgt = new T.Vector3();
  function unproject(px, py) { v2.set(px / W * 2 - 1, 1 - py / H * 2); ray.setFromCamera(v2, cam); return ray.ray.intersectPlane(plane, hit) ? [hit.x, -hit.y] : null; }
  const pv = new T.Vector3(); function project(x, y, z) { pv.set(x, -y, z).project(cam); return [(pv.x + 1) * W / 2, (1 - pv.y) * H / 2]; }
  function view(v) { // ppu, cx(布中心相对画面中心, px), y(纬), tilt, yaw, roll
    const d = H / (2 * v.ppu * Math.tan(FOV * Math.PI / 360)); tgt.set(-v.cx / v.ppu, -v.y, 0);
    const ct = Math.cos(v.tilt), st = Math.sin(v.tilt), cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
    cam.position.set(tgt.x + d * sy * ct, tgt.y - d * st, d * cy * ct); cam.up.set(Math.sin(v.roll), Math.cos(v.roll), 0); cam.lookAt(tgt);
    cam.near = d * .2; cam.far = d * 4; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    U.uCam.value.copy(cam.position); U.uFogR.value.set(d * v.fog[0], d * v.fog[1]);
    // 只画看得见的那一段布
    let top = 1e9, bot = -1e9; for (const [x, y] of [[0, 46], [W, 46], [0, H], [W, H]]) { const p = unproject(x, y); if (p) { top = Math.min(top, p[1]); bot = Math.max(bot, p[1]); } }
    top = 2 * Math.floor((top - 7) / 2); bot = Math.min(Math.ceil(bot + 7), top + L.win); U.uY0.value = top; U.uYspan.value = L.win;
    warp.geometry.setDrawRange(0, Math.ceil((Math.min(bot, L.end + 40) - top) * L.seg) * L.rad * 6);
    const ia = weft.geometry.attributes.aI, f = U.uFront.value; let n = 0;
    for (let j = Math.max(0, top); j < Math.min(bot, L.Np); j++) if (j < f + 5 && !(j > L.rope[0] && j < L.rope[1])) ia.array[n++] = j;
    weft.geometry.instanceCount = n; weft.visible = n > 0; ia.needsUpdate = true;
    return [top, bot];
  }
  return {
    U, S, scene, layout, view, size, setShuttle, unproject, project, setTail, simStep, sample, clearTargets, target, impulse, xToI, get L() { return L; },
    render() { renderer.render(scene, cam); },
    setDpr(x) { dpr = x; size(); }, get dpr() { return dpr; }, info: renderer.info,
    colX(b) { return L.selv + (b + .5) * L.E - .5 - (L.N - 1) / 2; }
  };
};
