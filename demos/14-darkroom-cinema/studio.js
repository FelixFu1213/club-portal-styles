/* 暗房 · 摄影棚：把小型 3D 场景用"多次曝光"累积成一张真正有景深、软阴影、环境遮蔽的黑白底片，
   再经过放大机（光晕 / 反差曲线 / 颗粒 / 划痕）印成照片，写进一张 2D 纹理数组。
   R = 成片  G = 中模糊  B = 极模糊 —— 三个尺度给"从噪点显影"用。 */
(function () {
  const T = window.THREE;
  const D = (window.DARK = window.DARK || {});
  if (!T) return;

  /* ---------- 小工具 ---------- */
  const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
    new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));

  /* ---------- 场景搭建器：同材质合批，灰度写进顶点色 ---------- */
  const matCache = new Map();
  function stdMat(k, o) {
    let m = matCache.get(k);
    if (!m) {
      m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.r ?? 0.8, metalness: o.m ?? 0, side: o.d ? T.DoubleSide : T.FrontSide, envMapIntensity: o.env ?? (o.m ? 1 : 0) });
      if (o.e) { m.emissive.setScalar(1); m.emissiveIntensity = o.e; }
      matCache.set(k, m);
    }
    return m;
  }
  class Set3 {
    constructor() { this.g = new Map(); this.scene = new T.Scene(); this.scene.fog = new T.FogExp2(0x000000, 0); this.trash = []; }
    add(geo, mat, mtx) {
      if (Array.isArray(geo)) { for (const [g, m, mm] of geo) this.add(g, m, mm ? (mtx ? mtx.clone().multiply(mm) : mm) : mtx); return this; }
      const o = typeof mat === 'number' ? { a: mat } : mat;
      const k = `${o.r ?? 0.8}|${o.m ?? 0}|${o.e ?? 0}|${o.d ?? 0}|${o.env ?? ''}`;
      if (!this.g.has(k)) this.g.set(k, { o, list: [] });
      this.g.get(k).list.push([geo, o.a ?? 0.5, mtx || new T.Matrix4()]);
      return this;
    }
    box(w, h, d, mat, x, y, z, rx, ry, rz) { return this.add(BOX, mat, M(x, y, z, rx, ry, rz, w, h, d)); }
    tex(canvas, w, h, mtx, o = {}) {
      const t = new T.CanvasTexture(canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
      const mat = o.lit ? new T.MeshStandardMaterial({ map: t, roughness: o.r ?? 0.85, side: T.DoubleSide, envMapIntensity: 0, transparent: !!o.alpha })
        : new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, transparent: !!o.alpha });
      if (o.gain) mat.color.setScalar(o.gain);
      const me = new T.Mesh(o.geo || new T.PlaneGeometry(w, h), mat); me.applyMatrix4(mtx); me.castShadow = !!o.cast; me.receiveShadow = !!o.lit;
      this.scene.add(me); this.trash.push(t, mat, me.geometry); return me;
    }
    /* 菲涅尔玻璃 / 光柱：叠加混合 */
    glass(geo, mtx, o = {}) {
      const mat = new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: o.shaft ? T.DoubleSide : (o.back ? T.BackSide : T.FrontSide),
        uniforms: { k: { value: o.k ?? 1 }, p: { value: o.p ?? 3 }, b: { value: o.b ?? 0.01 }, s: { value: o.shaft ? 1 : 0 } },
        vertexShader: 'varying vec3 n;varying vec3 v;varying vec2 u;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
        fragmentShader: 'uniform float k,p,b,s;varying vec3 n;varying vec3 v;varying vec2 u;void main(){float a;if(s>.5){float e=smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x);a=k*e*pow(u.y,p);}else{float f=1.-abs(dot(normalize(n),normalize(v)));a=k*pow(f,p)+b;vec3 h=normalize(normalize(v)+vec3(-.5,.7,.4));a+=k*.9*pow(max(0.,dot(normalize(n),h)),90.);}gl_FragColor=vec4(vec3(a),1.);}'
      });
      const me = new T.Mesh(geo, mat); me.applyMatrix4(mtx || new T.Matrix4()); this.scene.add(me); this.trash.push(mat, geo); return me;
    }
    lines(pts, v) {
      const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      const m = new T.LineBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false }); m.color.setScalar(v);
      const l = new T.LineSegments(g, m); this.scene.add(l); this.trash.push(g, m); return l;
    }
    bake() {
      for (const [k, { o, list }] of this.g) {
        let nv = 0, ni = 0;
        for (const [g] of list) { const c = g.attributes.position.count; nv += c; ni += g.index ? g.index.count : c; }
        const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni);
        let v = 0, ii = 0; const nm = new T.Matrix3();
        for (const [g, a, m] of list) {
          const e = m.elements, p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color && g.attributes.color.array, cnt = g.attributes.position.count;
          nm.getNormalMatrix(m); const h = nm.elements;
          for (let i = 0; i < cnt; i++) {
            const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], j = (v + i) * 3;
            P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
            const nx = n[i * 3], ny = n[i * 3 + 1], nz = n[i * 3 + 2];
            let X = h[0] * nx + h[3] * ny + h[6] * nz, Y = h[1] * nx + h[4] * ny + h[7] * nz, Z = h[2] * nx + h[5] * ny + h[8] * nz; const l = Math.hypot(X, Y, Z) || 1;
            N[j] = X / l; N[j + 1] = Y / l; N[j + 2] = Z / l;
            C[j] = C[j + 1] = C[j + 2] = c ? c[i * 3] * a : a;
          }
          const flip = m.determinant() < 0;
          if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { I[ii++] = v + ix[i]; I[ii++] = v + ix[i + (flip ? 2 : 1)]; I[ii++] = v + ix[i + (flip ? 1 : 2)]; } }
          else for (let i = 0; i < cnt; i += 3) { I[ii++] = v + i; I[ii++] = v + i + (flip ? 2 : 1); I[ii++] = v + i + (flip ? 1 : 2); }
          v += cnt;
        }
        const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setAttribute('color', new T.BufferAttribute(C, 3)); G.setIndex(new T.BufferAttribute(I, 1));
        const me = new T.Mesh(G, stdMat(k, o)); me.castShadow = !(o.e > 0.5); me.receiveShadow = true; me.frustumCulled = false; this.scene.add(me); this.trash.push(G);
      }
      this.g.clear();
    }
    dispose() { this.trash.forEach((t) => t.dispose()); this.scene.clear(); }
  }

  /* ---------- 通用几何 ---------- */
  const BOX = new T.BoxGeometry(1, 1, 1);
  const cyl = (r1, r2, h, s = 24, open = false) => new T.CylinderGeometry(r1, r2, h, s, 1, open);
  const sph = (r = 1, a = 20, b = 14) => new T.SphereGeometry(r, a, b);
  const lathe = (pts, s = 40) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), s);
  const rbox = (w, h, d, r = 0.02, s = 2) => new T.RoundedBoxGeometry(w, h, d, s, r);
  const tube = (pts, r, seg = 40, rs = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V(...p)))), seg, r, rs, false);
  const UP = V(0, 1, 0);
  function between(a, b) { const d = b.clone().sub(a), l = d.length() || 1e-5; const m = new T.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(UP, d.divideScalar(l)), V(1, 1, 1)); m.len = l; return m; }
  function merge(list) { /* [[geo, albedo, mtx]] -> 带顶点色的单个几何 */
    const s = new Set3(); let nv = 0, ni = 0;
    for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    for (const [g, a, m] of list) s.add(g, { a }, m); s.bake(); return s.scene.children[0].geometry;
  }
  /* 沿路径放样的椭圆截面 [{p, x, z}] */
  function loft(rs, n = 14) {
    const P = [], N = [], I = [];
    rs.forEach((r, i) => {
      const a = rs[Math.max(0, i - 1)].p, b = rs[Math.min(rs.length - 1, i + 1)].p; const t = b.clone().sub(a).normalize();
      const q = new T.Quaternion().setFromUnitVectors(UP, t);
      for (let k = 0; k <= n; k++) { const w = (k / n) * Math.PI * 2; const c = Math.cos(w), s = Math.sin(w); const v = V(c * r.x, 0, s * r.z).applyQuaternion(q).add(r.p); const u = V(c / r.x, 0, s / r.z).normalize().applyQuaternion(q); P.push(v.x, v.y, v.z); N.push(u.x, u.y, u.z); }
    });
    for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  /* SDF → 网格（surface nets），用来做手、头像这类有机体 */
  function sdfMesh(f, lo, hi, step) {
    const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1), [nx, ny, nz] = n; const F = new Float32Array(nx * ny * nz);
    const B = 5, rad = step * B * 0.87 * 1.35; /* 分块剔除：离表面远的块不细算 */
    for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I0 = 0; I0 < nx; I0 += B) {
      const c = (B - 1) / 2, dc = f(lo[0] + (I0 + c) * step, lo[1] + (J + c) * step, lo[2] + (K + c) * step), far = Math.abs(dc) > rad;
      for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I0; i < Math.min(nx, I0 + B); i++) F[i + nx * (j + ny * k)] = far ? dc : f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
    }
    const id = new Int32Array(F.length).fill(-1), P = [], N = [], I = []; const at = (i, j, k) => i + nx * (j + ny * k); const e = step * 0.6;
    const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const v = C.map((c) => F[at(i + c[0], j + c[1], k + c[2])]); let x = 0, y = 0, z = 0, m = 0;
      for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += C[a][0] + (C[b][0] - C[a][0]) * t; y += C[a][1] + (C[b][1] - C[a][1]) * t; z += C[a][2] + (C[b][2] - C[a][2]) * t; m++; }
      if (!m) continue; x = lo[0] + (i + x / m) * step; y = lo[1] + (j + y / m) * step; z = lo[2] + (k + z / m) * step;
      const X = f(x + e, y, z) - f(x - e, y, z), Y = f(x, y + e, z) - f(x, y - e, z), Z = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(X, Y, Z) || 1;
      id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(X / l, Y / l, Z / l);
    }
    const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = F[at(i, j, k)] < 0;
      if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
      if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
      if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  }
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const cap = (x, y, z, a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); };
  const ell = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; const k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]) || 1e-6; return (k0 * (k0 - 1)) / k1; };

  /* ---------- 人 ---------- */
  /* pose: stand walk sit floor reach look */
  function person(o = {}) {
    const R = rng((o.seed ?? 1) * 7919 + 13), L = [], sg = o.hi ? 11 : o.lo ? 4 : 6, pose = o.pose || 'stand';
    const cloth = o.cloth ?? 0.03 + R() * R() * 0.5, pant = o.pant ?? 0.03 + R() * 0.12, skin = o.skin ?? 0.42, hair = o.hair ?? 0.02 + R() * 0.03, k = o.hi ? 1 : 0.7;
    const limb = (a, b, ra, rb, al) => { const m = between(a, b); L.push([cyl(rb, ra, m.len, sg, true), al, m]); if (!o.lo) L.push([sph(rb, sg, Math.ceil(sg * k)), al, M(b.x, b.y, b.z)]); };
    const ball = (p, r, al, sx = 1, sy = 1, sz = 1) => L.push([sph(r, sg + 3, sg), al, M(p.x, p.y, p.z, 0, 0, 0, sx, sy, sz)]);
    const seat = pose === 'sit', flo = pose === 'floor'; const hipY = seat ? 0.5 : flo ? 0.13 : 0.92; const lean = o.lean ?? (seat ? 0.16 : flo ? -0.12 : 0.02 + R() * 0.03);
    const hip = V(0, hipY, 0), neck = V(o.side ?? 0, hipY + 0.55 - Math.abs(lean) * 0.25, lean), mid = hip.clone().lerp(neck, 0.5); mid.z -= seat ? 0.05 : 0.0;
    const w = o.w ?? 0.95 + R() * 0.15, chest = hip.clone().lerp(neck, 0.78); chest.z -= seat ? 0.03 : 0;
    L.push([loft([{ p: hip.clone().add(V(0, -0.09, 0)), x: 0.13 * w, z: 0.1 }, { p: hip, x: 0.17 * w, z: 0.125 }, { p: mid, x: 0.16 * w, z: 0.12 }, { p: chest, x: 0.188 * w, z: 0.128 }, { p: hip.clone().lerp(neck, 0.88), x: 0.2 * w, z: 0.108 }, { p: hip.clone().lerp(neck, 0.96), x: 0.13 * w, z: 0.085 }, { p: neck, x: 0.055, z: 0.06 }], sg + 5), cloth]);
    const nod = o.nod ?? (seat ? 0.07 : 0.02), head = neck.clone().add(V((o.side ?? 0) * 0.3, 0.17 - nod * 0.4, 0.02 + nod));
    limb(neck.clone().add(V(0, -0.03, 0)), head, 0.05, 0.045, skin * 0.8);
    ball(head, 0.1, skin, 0.82, 1.12, 0.95); ball(head.clone().add(V(0, 0.028, -0.022)), 0.112, hair, 0.86, 1.0, 0.95);
    if (R() > 0.55) ball(head.clone().add(V(0, -0.04, -0.06)), 0.1, hair, 0.86, 1.3, 0.6);
    if (o.hi) ball(head.clone().add(V(0, -0.01, 0.1)), 0.018, skin, 0.8, 1.6, 1);
    const sh = 0.168 * w;
    const arms = o.arms || {};
    for (const s of [-1, 1]) {
      const a = neck.clone().add(V(s * sh, -0.088, 0)); let el, wr;
      const ov = s < 0 ? arms.l : arms.r;
      if (ov) { wr = V(...ov); el = a.clone().lerp(wr, 0.5).add(V(s * 0.05, -0.08, 0)); }
      else if (seat) { el = a.clone().add(V(s * 0.07, -0.24, 0.12)); wr = el.clone().add(V(-s * 0.1, 0.03, 0.25)); }
      else if (flo) { el = a.clone().add(V(s * 0.05, -0.24, 0.08)); wr = el.clone().add(V(-s * 0.12, 0.05, 0.22)); }
      else { const sw = pose === 'walk' ? s * 0.16 : (R() - 0.5) * 0.08; el = a.clone().add(V(s * 0.05, -0.27, sw * 0.6)); wr = el.clone().add(V(-s * 0.01, -0.24, sw + 0.05)); }
      limb(a.clone().add(V(-s * 0.05, 0.02, 0)), a, 0.05, 0.057, cloth); limb(a, el, 0.056, 0.044, cloth); limb(el, wr, 0.044, 0.034, cloth); ball(wr.clone().add(wr.clone().sub(el).normalize().multiplyScalar(0.05)), 0.04, skin, 0.8, 1.2, 0.8);
      const h = hip.clone().add(V(s * 0.09, -0.05, 0)); let kn, an;
      if (seat) { kn = h.clone().add(V(s * 0.05, 0.03, 0.42)); an = kn.clone().add(V(0, -0.42, s * 0.05)); }
      else if (flo) { kn = h.clone().add(V(s * 0.08, 0.36, 0.3)); an = kn.clone().add(V(-s * 0.02, -0.4, 0.2)); if (s > 0 && R() > 0.5) { kn = h.clone().add(V(0.06, 0.05, 0.42)); an = kn.clone().add(V(0.02, -0.03, 0.42)); } }
      else { const st = pose === 'walk' ? s * 0.2 : (R() - 0.5) * 0.06; kn = h.clone().add(V(s * 0.01, -0.4, -st * 0.4 + (pose === 'walk' ? 0.05 : 0.01))); an = V(h.x + s * 0.01, 0.07, -st * 1.1); }
      limb(h, kn, 0.088, 0.06, pant); limb(kn, an, 0.058, 0.04, pant); L.push(o.hi ? [sph(1, 12, 8), 0.03, M(an.x, an.y - 0.03, an.z + 0.06, 0, 0, 0, 0.05, 0.05, 0.14)] : [BOX, 0.03, M(an.x, an.y - 0.035, an.z + 0.05, 0, 0, 0, 0.085, 0.07, 0.24)]);
    }
    if (o.coat) L.push([loft([{ p: V(0, 0.42, -0.02), x: 0.27, z: 0.2 }, { p: V(0, 0.75, 0), x: 0.215, z: 0.165 }, { p: V(0, 1.02, 0), x: 0.19, z: 0.145 }, { p: chest.clone(), x: 0.2 * w, z: 0.145 }, { p: hip.clone().lerp(neck, 0.89), x: 0.205 * w, z: 0.12 }, { p: hip.clone().lerp(neck, 0.97), x: 0.13, z: 0.095 }, { p: neck.clone().add(V(0, 0.05, 0)), x: 0.075, z: 0.075 }], 20), cloth]);
    return merge(L);
  }
  const crowdCache = {};
  function crowd(pose, i, lo) { const k = pose + (i % 14) + !!lo; return crowdCache[k] || (crowdCache[k] = person({ pose, lo, seed: (i % 14) + 3 })); }

  /* ---------- 摄影棚 ---------- */
  const FSQ = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  class Studio {
    constructor(renderer, w, h, layers) {
      this.r = renderer; this.W = w; this.H = h;
      const hf = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
      this.shot = new T.WebGLRenderTarget(w, h, { ...hf, depthBuffer: true }); this.acc = new T.WebGLRenderTarget(w, h, hf);
      const q = (d) => [0, 1].map(() => new T.WebGLRenderTarget(Math.round(w / d), Math.round(h / d), hf)); this.q4 = q(4); this.q16 = q(14);
      this.pr = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
      this.out = new T.WebGLArrayRenderTarget(w, h, layers, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
      this.out.texture.anisotropy = 4; this.out.texture.generateMipmaps = true;
      this.cam = new T.PerspectiveCamera(30, w / h, 0.1, 200); this.ortho = new T.Camera(); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad);
      const sm = (u, f, x = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader: FSQ, fragmentShader: 'varying vec2 u;' + f, depthTest: false, depthWrite: false, ...x });
      this.mAdd = sm({ t: { value: null }, k: { value: 1 } }, 'uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(24.))*k,1.);}', { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
      this.mBlur = sm({ t: { value: null }, d: { value: new T.Vector2() }, k: { value: 1 }, c: { value: 0 } }, 'uniform sampler2D t;uniform vec2 d;uniform float k,c;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-8;i<=8;i++){float x=float(i)/8.;float g=exp(-x*x*3.);s+=min(max(texture2D(t,u+d*x).rgb*k-c,0.),vec3(3.))*g;w+=g;}gl_FragColor=vec4(s/w,1.);}');
      this.mPrint = sm({ t: { value: null }, b: { value: null }, ex: { value: 1 }, ct: { value: 1 }, bl: { value: 0.1 }, vg: { value: 0.4 }, seed: { value: 0 }, li: { value: 0 } }, `
        uniform sampler2D t,b;uniform float ex,ct,bl,vg,seed,li;
        float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){
          float x=dot(texture2D(t,u).rgb,vec3(.333))+dot(texture2D(b,u).rgb,vec3(.333))*bl; x*=ex;
          vec2 c=u-.5; x*=1.-vg*smoothstep(.12,.62,dot(c,c)*1.5); x+=li;
          x=pow(1.-exp(-1.35*max(x,0.)),1./2.1);
          x=mix(x,x*x*(3.-2.*x),ct);                                   /* 相纸反差 */
          x=clamp(x,0.,1.); vec2 p=u*vec2(1152.,768.)+seed*91.7;
          float g=(vn(p*.62)+vn(p*.33+7.)+h(p)*.7)/2.7-.5; x+=g*.2*(.22+sqrt(x)*(1.-x)*1.5);
          vec2 s=u*vec2(7.,5.)+seed*3.1; vec2 si=floor(s); float r=h(si+.5); vec2 o=vec2(h(si+3.),h(si+9.));
          if(r>.86){float d=length((fract(s)-o)*vec2(1.,.93)); x+=smoothstep(.012*r,.002,d)*.5;}
          float sx=h(vec2(seed,4.)); x+=smoothstep(.0009,.0002,abs(u.x-sx-.004*vn(vec2(u.y*6.,seed))))*.07*step(.5,vn(vec2(u.y*3.,seed+2.)));
          gl_FragColor=vec4(vec3(clamp(x,0.,1.)),1.);
        }`);
      this.mPack = sm({ a: { value: null }, b: { value: null }, c: { value: null } }, 'uniform sampler2D a,b,c;void main(){gl_FragColor=vec4(texture2D(a,u).r,texture2D(b,u).r,texture2D(c,u).r,1.);}');
      const mk = (sz) => { const l = new T.SpotLight(0xffffff, 1, 0, 0.5, 0.5, 2); l.castShadow = true; l.shadow.mapSize.set(sz, sz); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; l.shadow.camera.near = 0.2; l.shadow.camera.far = 80; return l; };
      this.sz = 512; this.sp = [mk(768), mk(768)]; this.sun = new T.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(this.sz, this.sz); this.sun.shadow.bias = -0.001; this.sun.shadow.normalBias = 0.03;
      this.env = this.makeEnv(); this.job = null;
    }
    makeEnv() { /* 影棚：几块柔光箱，给金属反射 */
      const s = new T.Scene(), m = (v) => { const x = new T.MeshBasicMaterial({ side: T.DoubleSide }); x.color.setScalar(v); return x; };
      s.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), m(0.012)));
      for (const [x, y, z, w, h, v] of [[-7, 4, 2, 2, 9, 9], [7, 3, -4, 1.2, 8, 6], [0, 9, 0, 7, 2, 5], [3, -3, 8, 5, 1, 1.2]]) { const q = new T.Mesh(new T.PlaneGeometry(w, h), m(v)); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); }
      const g = new T.PMREMGenerator(this.r), e = g.fromScene(s, 0.02).texture; g.dispose(); return e;
    }
    pass(mat, target, layer) { this.quad.material = mat; this.r.setRenderTarget(target, layer || 0); this.r.render(this.qs, this.ortho); }
    begin(layer, recipe, samples) {
      const s = new Set3(), R = rng(layer * 31 + 5), c = recipe(s, R); s.bake(); const sc = s.scene; sc.fog.density = c.fog || 0; sc.environment = this.env; sc.environmentIntensity = c.env ?? 1;
      sc.add(this.sun, this.sun.target); this.sp.forEach((l) => sc.add(l, l.target));
      this.job = { s, sc, c, layer, n: samples, i: 0, R: rng(layer * 77 + 9) }; const r = this.r; r.setRenderTarget(this.acc); r.setClearColor(0, 1); r.clear();
      const cm = this.cam, k = c.cam; cm.fov = k[6]; cm.near = c.near || 0.1; cm.far = c.far || 120; cm.position.set(k[0], k[1], k[2]); cm.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); if (c.up) cm.up.set(...c.up); cm.lookAt(k[3], k[4], k[5]); cm.updateMatrixWorld();
      this.base = cm.position.clone(); this.right = V(1, 0, 0).applyQuaternion(cm.quaternion); this.upv = V(0, 1, 0).applyQuaternion(cm.quaternion); this.focus = k[8] || V(k[3], k[4], k[5]).distanceTo(this.base); this.ap = k[7] || 0;
    }
    sample() {
      const j = this.job, { c, R, i, n } = j, r = this.r, cm = this.cam, ls = c.lights || [];
      const disc = (k, a) => { const rr = Math.sqrt((k + 0.5) / n), th = k * 2.39996 + a; return [rr * Math.cos(th), rr * Math.sin(th)]; };
      const [lx, ly] = disc((i * 7) % n, 1).map((v) => v * this.ap);
      cm.position.copy(this.base).addScaledVector(this.right, lx).addScaledVector(this.upv, ly); cm.updateMatrixWorld(); cm.updateProjectionMatrix();
      const e = cm.projectionMatrix.elements; e[8] += (-e[0] * lx) / this.focus * 1 + ((R() - 0.5) * 2.2) / this.W; e[9] += (-e[5] * ly) / this.focus + ((R() - 0.5) * 2.2) / this.H; cm.projectionMatrixInverse.copy(cm.projectionMatrix).invert();
      this.sp.forEach((l, k) => {
        const m = Math.max(2, ls.length), d = ls[(i * 2 + k) % m]; if (!d) { l.intensity = 0; l.position.set(0, 50, 0); return; }
        const [dx, dy] = disc((i * 5 + 3) % n, 2 + k), sz = d.size ?? 0.15; l.position.set(d.p[0] + dx * sz, d.p[1] + dy * sz * 0.5, d.p[2] + dy * sz); l.target.position.set(...d.t); l.target.updateMatrixWorld();
        const L = V(...d.p).distanceTo(l.target.position); l.angle = d.ang ?? 0.6; l.penumbra = d.pen ?? 0.6; l.intensity = d.i * L * L * (m / 2) * Math.PI; l.shadow.camera.near = d.near ?? 0.1;
      });
      const dm = c.dome || { i: 0.05 }, [ux, uz] = disc((i * 11 + 1) % n, 0), rad = dm.r || 6, C = dm.c || [0, 0, 0]; let up = Math.sqrt(Math.max(0.03, 1 - ux * ux - uz * uz)); const dir = V(ux + (dm.x || 0), up, uz + (dm.z || 0)).normalize().multiplyScalar(rad * 3);
      this.sun.position.copy(dir).add(V(...C)); this.sun.target.position.set(...C); this.sun.target.updateMatrixWorld(); this.sun.intensity = dm.i * Math.PI; const sc = this.sun.shadow.camera; sc.left = sc.bottom = -rad; sc.right = sc.top = rad; sc.near = 0.1; sc.far = rad * 7; sc.updateProjectionMatrix();
      const ae = r.shadowMap.enabled; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setRenderTarget(this.shot); const bg = c.bg || 0; r.setClearColor(new T.Color(bg, bg, bg), 1); r.clear(); r.render(j.sc, cm); r.shadowMap.enabled = ae;
      this.mAdd.uniforms.t.value = this.shot.texture; this.mAdd.uniforms.k.value = 1; const ac = r.autoClear; r.autoClear = false; this.pass(this.mAdd, this.acc); r.autoClear = ac; j.i++; return j.i >= n;
    }
    blur(src, pair, rad, k = 1, c = 0) { const a = this.W / this.H, u = this.mBlur.uniforms; u.t.value = src; u.k.value = k; u.c.value = c; u.d.value.set(rad, 0); this.pass(this.mBlur, pair[0]); u.t.value = pair[0].texture; u.k.value = 1; u.c.value = 0; u.d.value.set(0, rad * a); this.pass(this.mBlur, pair[1]); return pair[1].texture; }
    print() {
      const j = this.job, c = j.c, g = 1 / j.i, ex = (c.ex ?? 1) * g; const b = this.blur(this.acc.texture, this.q4, c.halo ?? 0.035, g, 0.12); const u = this.mPrint.uniforms;
      u.t.value = this.acc.texture; u.b.value = b; u.ex.value = ex; u.bl.value = (c.bloom ?? 0.35) * j.i; u.ct.value = c.ct ?? 0.75; u.vg.value = c.vg ?? 0.75; u.seed.value = j.layer; u.li.value = c.lift || 0; this.pass(this.mPrint, this.pr);
      const f = this.blur(this.pr.texture, this.q4, 0.016), e = this.blur(this.blur(f, this.q16, 0.05), [this.q16[0], this.q16[1]], 0.05); const p = this.mPack.uniforms; p.a.value = this.pr.texture; p.b.value = f; p.c.value = e; this.pass(this.mPack, this.out, j.layer); this.r.setRenderTarget(null);
    }
    end() { const s = this.job.s; this.job.sc.remove(this.sun, this.sun.target); this.sp.forEach((l) => this.job.sc.remove(l, l.target)); s.dispose(); this.job = null; }
  }
  Object.assign(D, { Studio, kit: { rng, V, M, BOX, cyl, sph, lathe, rbox, tube, between, merge, loft, sdfMesh, smin, cap, ell, person, crowd } });
})();
