/* 梯度山水 · 场景与镜头 */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement, C = window.CLUB, T = window.THREE, S = window.GL_SRC;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = () => innerWidth <= 820;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let seed = 20190901; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- 不依赖 WebGL 的交互 ---------- */
const secs = $$('[data-sec]'), navA = $$('#nav a[data-s]');
let active = -1;
const tagA = $$('#p-tags a'), notes = $$('.note');
[0, 5, 2, 7, 1, 4].forEach((d, i) => tagA[i] && tagA[i].parentNode.style.setProperty('--dy', d));
function setActive(i) { if (i === active) return; active = i; tagA.forEach((a, k) => { a.classList.toggle('on', k === i); a.toggleAttribute('aria-current', k === i); }); notes.forEach((n, k) => n.classList.toggle('on', k === i)); }
const top = el => el.getBoundingClientRect().top + scrollY;
const projY = i => { const p = $('#projects'), len = p.offsetHeight - innerHeight; return top(p) + len * (.1 + .9 * (i + .5) / C.projects.length); };
tagA.forEach((a, i) => a.addEventListener('click', e => { if (root.classList.contains('nogl')) return; e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); scrollTo({ top: projY(i), behavior: reduce ? 'auto' : 'smooth' }); }));
const goto = { timeline: () => top($('#y2019')) + innerHeight * .1, notices: () => top($('.stele')) - (small() ? 74 : innerHeight * .07), projects: () => projY(0), news: () => top($('.colophon')) - innerHeight * (small() ? .3 : .32) };
navA.forEach(a => a.addEventListener('click', e => { if (root.classList.contains('nogl')) return; e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); scrollTo({ top: goto[a.dataset.s](), behavior: reduce ? 'auto' : 'smooth' }); }));
$('#h-hot').addEventListener('click', e => { if (root.classList.contains('nogl')) return; e.preventDefault(); scrollTo({ top: goto.notices(), behavior: reduce ? 'auto' : 'smooth' }); });
function navState() { let c = ''; const m = innerHeight * .55; for (const s of secs) if (s.getBoundingClientRect().top < m) c = s.dataset.sec; navA.forEach(a => a.classList.toggle('on', a.dataset.s === c)); return c; }

function fail(why) { root.classList.add('nogl'); addEventListener('scroll', navState, { passive: true }); navState(); if (why) console.info('[梯度山水] 静态版：' + why); }
if (!T || !S) return fail('three 未载入');
let R;
try {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe || !probe.getExtension('EXT_color_buffer_float')) return fail('WebGL2 float 不可用');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  R = new T.WebGLRenderer({ canvas: $('#ink'), antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
} catch (e) { return fail('WebGL 创建失败'); }
R.autoClear = false; R.debug.checkShaderErrors = true;

/* ---------- 1. 损失曲面 ---------- */
const HS = 44, HN = 640, TX = 2 * HS / HN, lite = small() || Math.min(screen.width, screen.height) < 700;
// 八个驻点：[x, 高, z]，从最高峰到湖心
const ST = [[-1.2, 15.2, -26], [2.8, 11.3, -20.2], [-2.8, 9.3, -14.2], [3.6, 7.5, -7.8], [-3.2, 5.7, -1.2], [3.4, 3.9, 5.4], [-2.2, 2.0, 12.2], [1.4, -.42, 20.5]].map(a => new T.Vector3(...a));
const cr = new T.CatmullRomCurve3(ST.map(v => new T.Vector3(v.x, 0, v.z)), false, 'catmullrom', .55), NS = 85, path = [];
for (let i = 0; i < NS; i++) { const k = i / (NS - 1) * 7, a = Math.min(6, Math.floor(k)), f = k - a, p = cr.getPoint(k / 7); p.y = lerp(ST[a].y, ST[a + 1].y, .72 * (f * f * (3 - 2 * f)) + .28 * f); path.push(p); }
const E = z => { if (z <= path[0].z) return path[0].y; for (let i = 0; i < NS - 1; i++) if (z < path[i + 1].z) return lerp(path[i].y, path[i + 1].y, (z - path[i].z) / (path[i + 1].z - path[i].z)); return path[NS - 1].y; };
// 群峰 [x, z, 半径, 峰顶]
const PK = [[-1.2, -27.4, 3.0, 15.5], [-4.8, -29.0, 2.0, 13.4], [2.9, -29.6, 1.9, 13.9], [-8.6, -26.5, 1.9, 10.4], [7.4, -27.2, 2.3, 11.6], [11.6, -29.5, 2.6, 13.0], [-13.4, -30, 3.0, 12.6],
  [-8.4, -17.5, 1.7, 11.0], [9.4, -18.2, 1.9, 11.4], [-13.5, -14, 2.4, 11.6], [14.5, -11.5, 2.5, 11.2], [10.2, -5.6, 1.6, 9.6], [-9.6, -6.2, 1.9, 10.2], [-15.5, -1.5, 2.6, 10.4], [16.5, 1.5, 2.7, 9.8],
  [10.6, 5.0, 1.9, 8.2], [-10.8, 4.4, 1.8, 7.6], [-17, 11, 2.7, 8.6], [17.5, 13.5, 2.8, 7.6], [22.5, 5, 3, 9.6], [-23, 2, 3.1, 10.6],
  // 六亭所在的小山
  [10.6, 15, 1.35, 2.9], [7.4, 21.4, 1.2, 1.25], [5.4, 11.8, 1.1, 2.7], [-5.6, 18.6, 1.15, 1.15], [-8.0, 12.2, 1.35, 3.1], [-11.6, 19.4, 1.5, 2.1],
  [-19, 25, 2.2, 4.4], [18.5, 25.5, 2.3, 3.6], [13.5, 31, 1.6, 1.5], [-13, 32, 1.5, 1.2]];
const PAV = [[10.6, 15], [7.4, 21.4], [5.4, 11.8], [-5.6, 18.6], [-8.0, 12.2], [-11.6, 19.4]];
while (PK.length < 56) { const x = (rnd() < .5 ? -1 : 1) * (19 + rnd() * 23), z = -42 + rnd() * 70; PK.push([x, z, 1.8 + rnd() * 1.9, Math.max(1.8, E(z) + 1.2 + rnd() * 4.2)]); }

const N256 = 256, nd = new Uint8Array(N256 * N256 * 4); for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 256;
const tN = new T.DataTexture(nd, N256, N256, T.RGBAFormat); tN.wrapS = tN.wrapT = T.RepeatWrapping; tN.magFilter = T.LinearFilter; tN.minFilter = T.LinearFilter; tN.needsUpdate = true;
const uTime = { value: 0 }, uCam = { value: new T.Vector3() }, U0 = { tN: { value: tN }, uT: uTime, uCam };
const fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsQ = new T.Mesh(new T.PlaneGeometry(2, 2)), fsS = new T.Scene(); fsQ.frustumCulled = false; fsS.add(fsQ);
const pass = (mat, rt) => { fsQ.material = mat; R.setRenderTarget(rt); R.render(fsS, fsCam); };
const SM = (vs, fs, u, o) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U0, u), depthTest: true, depthWrite: true }, o));
const FS = (fs, u) => SM(S.QUAD_VS, fs, u, { depthTest: false, depthWrite: false });

const rtH = new T.WebGLRenderTarget(HN, HN, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
pass(FS(S.HEIGHT(PK.length, NS), { uHS: { value: HS }, uPk: { value: PK.map(p => new T.Vector4(...p)) }, uPath: { value: path } }), rtH);
const buf = new Float32Array(HN * HN * 4); R.readRenderTargetPixels(rtH, 0, 0, HN, HN, buf);
if (!(buf[HN * HN * 2] === buf[HN * HN * 2]) || buf.every(v => v === 0)) { R.dispose(); return fail('高度场读回失败'); }
const Hh = new Float32Array(HN * HN), He = new Float32Array(HN * HN); for (let i = 0; i < HN * HN; i++) { Hh[i] = buf[i * 4]; He[i] = buf[i * 4 + 1]; }

const rtG = new T.WebGLRenderTarget(1024, 1024, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 4 });
pass(FS(S.NORMAL, { tH: { value: rtH.texture }, uHN: { value: HN }, uTx: { value: TX } }), rtG);
const LN = lite ? 1536 : 3072, rtL = new T.WebGLRenderTarget(LN, LN, { minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 4 });
pass(FS(S.STROKE, { tG: { value: rtG.texture }, uLN: { value: LN }, uHS: { value: HS } }), rtL); R.setRenderTarget(null);

// CPU 上的同一张曲面：三次 B 样条，一阶导连续，梯度下降用的就是它
const wB = (f, w) => { const g = 1 - f; w[0] = g * g * g / 6; w[1] = (3 * f * f * f - 6 * f * f + 4) / 6; w[2] = (-3 * f * f * f + 3 * f * f + 3 * f + 1) / 6; w[3] = f * f * f / 6; }, w1 = [0, 0, 0, 0], w2 = [0, 0, 0, 0];
function H(x, z, A = Hh) { const u = clamp((x / HS * .5 + .5) * HN - .5, 1, HN - 3), v = clamp((z / HS * .5 + .5) * HN - .5, 1, HN - 3), i = Math.floor(u), j = Math.floor(v); wB(u - i, w1); wB(v - j, w2); let s = 0; for (let b = 0; b < 4; b++) { const o = (j + b - 1) * HN + i - 1; s += w2[b] * (w1[0] * A[o] + w1[1] * A[o + 1] + w1[2] * A[o + 2] + w1[3] * A[o + 3]); } return s; }
const grad = (x, z, o) => { const e = .06; o[0] = (H(x + e, z) - H(x - e, z)) / (2 * e); o[1] = (H(x, z + e) - H(x, z - e)) / (2 * e); return o; };
const surf = (x, z) => Math.max(H(x, z), 0);
const LMIN = H(ST[7].x, ST[7].z), loss = h => Math.max(0, (h - LMIN) * .42) + .021;

/* ---------- 2. 梯度下降（重球动量法） ---------- */
const ETA = .045, BETA = .9, CLIP = .45; // 学习率、动量、梯度裁剪
function descend(x, z, max, eps = .0016) { const tr = [], g = [0, 0]; let vx = 0, vz = 0, still = 0; for (let k = 0; k < max; k++) { grad(x, z, g); const h = H(x, z), n = Math.hypot(g[0], g[1]); tr.push({ x, z, h, n }); const c = Math.min(1, CLIP / (n + 1e-6)); vx = BETA * vx - ETA * g[0] * c; vz = BETA * vz - ETA * g[1] * c; x = clamp(x + vx, -HS + 2, HS - 2); z = clamp(z + vz, -HS + 2, HS - 2); still = Math.hypot(vx, vz) < eps ? still + 1 : 0; if (still > 12) break; } return tr; }
const s0 = path[1], trace = descend(s0.x, s0.z, 4000);
const stepAt = ST.map((s, i) => { let b = 0, bd = 1e9; trace.forEach((p, k) => { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < bd - 1e-4) { bd = d; b = k; } }); return i ? b : 0; });
// 末段截到真正到达湖心
stepAt[7] = trace.findIndex(p => Math.hypot(p.x - trace.at(-1).x, p.z - trace.at(-1).z) < .12); if (stepAt[7] < stepAt[6]) stepAt[7] = trace.length - 1;
const at = s => { s = clamp(s, 0, trace.length - 1.001); const i = Math.floor(s), f = s - i, a = trace[i], b = trace[i + 1]; return { x: lerp(a.x, b.x, f), z: lerp(a.z, b.z, f), h: lerp(a.h, b.h, f), n: lerp(a.n, b.n, f) }; };
window.__q = () => quality; window.__gd = { steps: trace.length, stepAt, end: trace.at(-1), miss: ST.map((s, i) => { const p = trace[stepAt[i]]; return +Math.hypot(p.x - s.x, p.z - s.z).toFixed(2); }) };

/* ---------- 3. 山 ---------- */
const scene = new T.Scene(), cam = new T.PerspectiveCamera(33, 1, .3, 220);
let terra, trees; const uProbe = { value: new T.Vector4(0, 0, 0, 0) }, uDot = { value: new T.Vector3() };
{
  const nx = lite ? 280 : 400, nz = lite ? 280 : 390, pos = new Float32Array((nx + 1) * (nz + 1) * 3), ae = new Float32Array((nx + 1) * (nz + 1)), idx = new Uint32Array(nx * nz * 6); let o = 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, x = (HS - .4) * (.5 * u + .5 * u * u * u), z = (HS - .4) * (1 - j / nz * 2); pos[o * 3] = x; pos[o * 3 + 1] = surf(x, z); pos[o * 3 + 2] = z; ae[o++] = E(z); }
  o = 0; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx[o++] = a; idx[o++] = a + 1; idx[o++] = b; idx[o++] = b; idx[o++] = a + 1; idx[o++] = b + 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aE', new T.BufferAttribute(ae, 1)); g.setIndex(new T.BufferAttribute(idx, 1));
  const m = new T.Mesh(g, SM(S.TERRAIN_VS, S.TERRAIN_FS, { uHS: { value: HS }, tG: { value: rtG.texture }, tL: { value: rtL.texture }, uProbe, uDot })); m.frustumCulled = false; scene.add(m);
  // 由近及远排布，镜头身后的行不画
  terra = z => { const r = clamp(Math.floor((1 - z / (HS - .4)) * .5 * nz) - 2, 0, nz - 1); g.setDrawRange(r * nx * 6, (nz - r) * nx * 6); };
}
[[-58, 17, .26, 1.7], [-74, 25, .19, 4.1], [-96, 36, .13, 7.7]].forEach(([z, t, k, s]) => { const m = new T.Mesh(new T.PlaneGeometry(260, 90), SM(S.FAR_VS, S.FAR_FS, { uSeed: { value: s }, uTop: { value: t }, uInk: { value: k } })); m.position.set(0, 0, z); m.renderOrder = 3; scene.add(m); });

/* 树：Canvas 画的八种墨点/松/杂树 */
{
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'); c.lineCap = 'round';
  const dab = (x, y, w, h, r, a) => { c.save(); c.translate(x, y); c.rotate(r); c.globalAlpha = a; c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, 7); c.fill(); c.restore(); };
  const st = (x0, y0, x1, y1, w, a = 1) => { c.globalAlpha = a; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (rnd() - .5) * 14, (y0 + y1) / 2 + (rnd() - .5) * 8, x1, y1); c.stroke(); };
  for (let k = 0; k < 8; k++) {
    c.save(); c.beginPath(); c.rect(k % 4 * 256, (k >> 2) * 256, 256, 256); c.clip(); c.translate(k % 4 * 256 + 128, (k >> 2) * 256 + 244);
    if (k < 3) { // 松
      const lean = (k - 1) * 22; for (let i = 0; i < 5; i++) st(lean * i / 5, -i * 40, lean * (i + 1) / 5, -(i + 1) * 40, 13 - i * 2);
      for (let i = 0; i < 8; i++) { const y = -62 - i * 21, w = (96 - i * 9) * (.7 + rnd() * .5), sd = i % 2 ? 1 : -1, cx = lean * (-y / 200) + sd * w * .34; st(lean * (-y / 200), y + 10, cx + sd * w * .3, y - 2, 4); for (let j = 0; j < 46; j++) { const u = (rnd() - .5) * w, v = -Math.abs(rnd()) * 13 * (1 - Math.abs(u) / w); st(cx + u, y + v + 4, cx + u + (rnd() - .5) * 9, y + v - 9, 3.4, .95); } }
    } else if (k < 5) { // 杂树
      st(0, 0, 6, -120, 11); st(3, -70, -42, -140, 6); st(4, -84, 46, -150, 6); for (let j = 0; j < 150; j++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 74; dab(Math.cos(a) * r * 1.05, -150 + Math.sin(a) * r * .8, 8 + rnd() * 7, 4 + rnd() * 4, (rnd() - .5) * .9, .95); }
    } else if (k === 5) { // 枯枝
      const br = (x, y, a, l, w) => { if (l < 13) return; const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; st(x, y, X, Y, w); br(X, Y, a - .3 - rnd() * .4, l * .72, w * .66); br(X, Y, a + .3 + rnd() * .4, l * .7, w * .66); }; br(0, 0, -1.5, 66, 11);
    } else { // 苔点、丛树
      for (let j = 0; j < (k === 6 ? 9 : 34); j++) dab((rnd() - .5) * (k === 6 ? 130 : 190), -12 - rnd() * rnd() * (k === 6 ? 60 : 130), 15 + rnd() * 12, 10 + rnd() * 9, (rnd() - .5) * .5, 1);
    }
    c.restore();
  }
  const tA = new T.CanvasTexture(cv); tA.generateMipmaps = true; tA.minFilter = T.LinearMipmapLinearFilter; tA.anisotropy = 4;
  const n = lite ? 2000 : 3900, P = [], Q = [], g = [0, 0]; let guard = 0;
  while (P.length < n * 4 && guard++ < 160000) {
    const wide = rnd() < .45, x = wide ? (rnd() * 2 - 1) * 40 : (rnd() + rnd() - 1) * 19, z = -40 + rnd() * 76, h = H(x, z); if (h < .12 || h < E(z) - 1.6 + (z > 10 ? 9 : 0) * 0) continue;
    grad(x, z, g); const sl = Math.hypot(g[0], g[1]), cv2 = h - (H(x + .7, z) + H(x - .7, z) + H(x, z + .7) + H(x, z - .7)) / 4; if (sl > 1.9 && rnd() < .93) continue; if (cv2 < .1 && rnd() < .88) continue;
    const cl = Math.sin(x * .9 + Math.sin(z * .7) * 2) + Math.sin(z * 1.3 + x * .4); if (cl < .2 && rnd() < .93) continue;
    let near = 1e9; for (let i = 0; i < NS; i += 1) near = Math.min(near, Math.hypot(x - path[i].x, z - path[i].z)); if (near < 1.05 || Math.hypot(x + 1, z + 25) < 2.6 && z > -26.4) continue;
    if (PAV.some(p => Math.hypot(p[0] - x, p[1] - z) < .75)) continue;
    const steep = sl > 1.1, r = rnd(), cell = steep || r < .34 ? (rnd() < .5 ? 6 : 7) : r < .7 ? Math.floor(rnd() * 3) : r < .93 ? 3 + Math.floor(rnd() * 2) : 5;
    P.push(x, h - .03, z, cell > 5 ? .16 + rnd() * .2 : .26 + rnd() * rnd() * .5); Q.push(cell % 4 + (cell < 4 ? 4 : 0), E(z), rnd() < .5 ? 1 : -1, .42 + rnd() * .62);
  }
  const q = new T.PlaneGeometry(1, 1), ig = new T.InstancedBufferGeometry(); ig.index = q.index; ig.setAttribute('position', q.attributes.position); ig.setAttribute('aP', new T.InstancedBufferAttribute(new Float32Array(P), 4)); ig.setAttribute('aQ', new T.InstancedBufferAttribute(new Float32Array(Q), 4)); ig.instanceCount = ig.total = P.length / 4; trees = ig;
  const m = new T.Mesh(ig, SM(S.TREE_VS, S.TREE_FS, { tA: { value: tA } }, { side: T.DoubleSide })); m.frustumCulled = false; scene.add(m);
}

/* 亭 */
const pavs = [];
{
  const parts = [], add = (g, ink) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.setAttribute('aInk', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(ink), 1)); parts.push(g); };
  add(new T.CylinderGeometry(.62, .7, .14, 6).translate(0, .07, 0), .35); add(new T.CylinderGeometry(.52, .54, .06, 6).translate(0, .17, 0), .15);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; add(new T.CylinderGeometry(.032, .036, .66, 6).translate(Math.sin(a) * .44, .5, Math.cos(a) * .44), .86); }
  add(new T.CylinderGeometry(.47, .47, .05, 6, 1, true).translate(0, .8, 0), .8);
  const roof = [], RS = 48, RR = 8, pt = (r, i) => { const a = i / RS * Math.PI * 2, q = (a * 3 / Math.PI) % 1, c = Math.abs(q - .5) * 2, hex = .866 / Math.cos((q - .5) * Math.PI / 3); const rad = r * .82 * (hex + .16 * Math.pow(c, 6) * r * r), y = .82 + .56 * Math.pow(1 - r, 1.75) + .16 * Math.pow(c, 5) * r * r; return [Math.sin(a + Math.PI / 6 * 0) * rad, y, Math.cos(a) * rad]; };
  for (let j = 0; j < RR; j++) for (let i = 0; i < RS; i++) { const a = pt(j / RR, i), b = pt((j + 1) / RR, i), c = pt((j + 1) / RR, i + 1), d = pt(j / RR, i + 1); roof.push(...a, ...b, ...c, ...a, ...c, ...d); }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(new Float32Array(roof), 3)); rg.computeVertexNormals(); add(rg, 1);
  add(new T.SphereGeometry(.065, 8, 6).translate(0, 1.43, 0), 1);
  const geo = T.mergeGeometries ? T.mergeGeometries(parts) : T.BufferGeometryUtils.mergeGeometries(parts);
  PAV.forEach(([x, z], i) => { // 找到附近最平的高处
    let bx = x, bz = z, bh = -9; for (let a = -1; a <= 1; a += .1) for (let b = -1; b <= 1; b += .1) { const h = H(x + a, z + b); if (h > bh) { bh = h; bx = x + a; bz = z + b; } }
    const m = new T.Mesh(geo, SM(S.SOLID_VS, S.SOLID_FS, { uOn: { value: 0 } }, { side: T.DoubleSide })); m.position.set(bx, bh - .1, bz); m.rotation.y = i * 1.1; m.scale.setScalar(1.12); scene.add(m); pavs.push(m); m.userData.top = new T.Vector3(bx, bh + 1.5, bz);
  });
}

/* 朱砂轨迹 */
const uRes = { value: new T.Vector2(1, 1) }, uPx = { value: 5 };
function ribbon(tr, px, cap) {
  const n = cap || tr.length, pos = new Float32Array(n * 6), nx = new Float32Array(n * 6), sd = new Float32Array(n * 4), idx = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aN', new T.BufferAttribute(nx, 3)); g.setAttribute('aS', new T.BufferAttribute(sd, 2)); g.setIndex(idx);
  const m = new T.Mesh(g, SM(S.RIBBON_VS, S.RIBBON_FS, { uRes, uPx: px, uHead: { value: 0 }, uA: { value: 1 } }, { side: T.DoubleSide })); m.frustumCulled = false; scene.add(m);
  m.fill = tr => { const k = Math.min(n, tr.length); for (let i = 0; i < k; i++) { const a = tr[i], b = tr[Math.min(k - 1, i + 1)], c = i === k - 1 && i ? tr[i - 1] : null, y = Math.max(a.h, 0) + .05; let bx = b.x, by = Math.max(b.h, 0) + .05, bz = b.z; if (c) { bx = 2 * a.x - c.x; by = 2 * y - Math.max(c.h, 0) - .05; bz = 2 * a.z - c.z; } for (let s = 0; s < 2; s++) { const o = i * 6 + s * 3; pos[o] = a.x; pos[o + 1] = y; pos[o + 2] = a.z; nx[o] = bx; nx[o + 1] = by; nx[o + 2] = bz; sd[i * 4 + s * 2] = i; sd[i * 4 + s * 2 + 1] = s ? 1 : -1; } } g.setDrawRange(0, Math.max(0, k - 1) * 6); for (const q in g.attributes) g.attributes[q].needsUpdate = true; };
  if (tr) m.fill(tr); return m;
}
// 主轨迹抽稀到均匀弧长，保留 step 作参数
const main = (() => { const out = [], ks = []; let l = null; trace.forEach((p, i) => { if (!l || Math.hypot(p.x - l.x, p.z - l.z) > .09) { out.push(p); ks.push(i); l = p; } }); const m = ribbon(out, uPx); m.ks = ks; m.head = s => { let i = ks.findIndex(k => k > s); if (i < 0) i = ks.length; const a = ks[i - 1], b = ks[i] ?? a + 1; return i - 1 + clamp((s - a) / (b - a), 0, 1); }; return m; })();
const uPx2 = { value: 3 }, thin = tr => { const o = []; let l = null; for (const p of tr) if (!l || Math.hypot(p.x - l.x, p.z - l.z) > .07) { o.push(p); l = p; } return o; };
const branch = pavs.map(m => { const p = m.position, d = new T.Vector2(ST[7].x - p.x, ST[7].z - p.z).normalize(), tr = thin(descend(p.x + d.x * .85, p.z + d.y * .85, 1600, .012)), r = ribbon(tr, uPx2); r.len = tr.length; r.visible = false; return r; });
const mkDot = () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), SM(S.DOT_VS, S.DOT_FS, { uP: { value: new T.Vector3() }, uRes, uPx: { value: 8 }, uA: { value: 1 } }, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return m; };
const dot = mkDot();

/* ---------- 4. 成画 ---------- */
let rtS; const comp = FS(S.PAPER, { tS: { value: null }, tA: { value: null }, tB: { value: null }, uR: { value: new T.Vector2() }, uS: { value: 1 }, uReveal: { value: reduce ? 2 : 0 }, uFlood: { value: 0 }, uNavF: { value: .8 }, uFC: { value: new T.Vector2() }, uV: { value: Array.from({ length: 8 }, () => new T.Vector4(-9e3, 0, 0, 0)) }, uVA: { value: [0, 0, 0, 0, 0, 0, 0, 0] } });
const weak = (() => { const g = R.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return /Intel|Mali|Adreno|PowerVR|llvmpipe|SwiftShader/i.test(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''); })();
let W = 0, HH = 0, dpr = 1, quality = 1, sd = 1, good = 0, ups = 0, gA, gB; // 画布始终满分辨率；自适应只降"山"那一层
function sceneRT() {
  if (rtS) rtS.dispose(); sd = dpr * quality; const w = Math.round(W * sd), h = Math.round(HH * sd);
  rtS = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: quality < .7 ? 0 : weak || quality < 1 ? 2 : 4, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  trees.instanceCount = Math.round(trees.total * (quality < .7 ? .55 : 1)); comp.uniforms.tS.value = rtS.texture; uRes.value.set(w, h); uPx.value = (small() ? 4.2 : 5.4) * sd; uPx2.value = 3.6 * sd;
}
const grainM = [0, 1].map(b => FS(S.GRAIN(b), { uCss: { value: new T.Vector2() } }));
function size() {
  W = innerWidth; HH = $('#ink').clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.75); R.setPixelRatio(dpr); R.setSize(W, HH, false);
  const w = Math.round(W * dpr), h = Math.round(HH * dpr); gA?.dispose(); gB?.dispose(); [gA, gB] = grainM.map(m => { m.uniforms.uCss.value.set(W, HH); const t = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); pass(m, t); return t; }); R.setRenderTarget(null);
  comp.uniforms.tA.value = gA.texture; comp.uniforms.tB.value = gB.texture; comp.uniforms.uR.value.set(w, h); comp.uniforms.uS.value = dpr; cam.aspect = W / HH; sceneRT(); anchors();
}

/* ---------- 5. 镜头：高远 → 深远 → 平远 ---------- */
const V = (x, y, z) => new T.Vector3(x, y, z);
// 每个驻点：相机相对朱砂点的偏移
const OFF = [[4.4, -.3, 11.5, -.5], [-4.5, 2.2, 11.5, .9], [5.0, 2.6, 11.5, .8], [-5, 2.9, 12, .8], [5.2, 2.8, 12, .9], [-4.6, 3.0, 12.5, .9], [4.6, 3.4, 13, .8], [-1.2, 5.6, 14.5, .6]];
let aY = [], sec = {}, tagX = [.9, .75, .6, .42, .26, .1];
function anchors() {
  const vh = innerHeight; tagX = tagA.map(a => { const r = a.getBoundingClientRect(); return (r.left + r.width / 2) / innerWidth; }); aY = $$('.stop').map(s => top(s) + vh * .12); const g = id => { const e = $(id); return { t: top(e), h: e.offsetHeight }; };
  sec = { notices: g('#notices'), projects: g('#projects'), news: g('#news'), foot: g('#foot'), stele: g('.stele'), end: root.scrollHeight - vh };
}
const catm = (a, k, j) => { const i = clamp(Math.floor(k), 0, 6), f = clamp(k - i, 0, 1), q = f * f * (3 - 2 * f); return lerp(a[i][j], a[i + 1][j], q); };
function follow(k, d) { const m = small(), z = m ? 1.32 : 1, i = Math.round(k), side = Math.cos(k * Math.PI); return { p: V(d.x * .8 + catm(OFF, k, 0), Math.max(d.h, 0) + catm(OFF, k, 1) + (m ? 1.4 : 0), d.z + catm(OFF, k, 2) * z), t: V(d.x, Math.max(d.h, 0) + catm(OFF, k, 3), d.z - 1), sx: m ? 0 : .155 * side, sy: m ? .13 : -.015, f: m ? 40 : 33 }; }
const mix = (a, b, t) => { t = t * t * (3 - 2 * t); return { p: a.p.clone().lerp(b.p, t), t: a.t.clone().lerp(b.t, t), sx: lerp(a.sx, b.sx, t), sy: lerp(a.sy, b.sy, t), f: lerp(a.f, b.f, t) }; };
function shot(y) {
  const m = small(), vh = innerHeight, d0 = at(0), hero = m ? { p: V(4.4, 11.2, -3.4), t: V(-.8, 11.2, -26), sx: .17, sy: .03, f: 42 } : { p: V(5.6, 9.4, -4.6), t: V(-.6, 10.6, -26), sx: .16, sy: -.02, f: 36 };
  if (y <= aY[0]) return { s: mix(hero, follow(0, d0), clamp(y / aY[0], 0, 1)), k: 0 };
  for (let i = 0; i < 7; i++) if (y < aY[i + 1]) { const k = i + (y - aY[i]) / (aY[i + 1] - aY[i]); return { s: follow(k, at(stepK(k))), k }; }
  const last = follow(7, at(stepAt[7])), nt = { p: m ? V(-1, 4.2, 38) : V(-3.4, 3.1, 36), t: V(1, m ? 3 : 3.4, 6), sx: 0, sy: m ? 0 : .06, f: m ? 44 : 34 };
  const over = m ? { p: V(1, 13, 47), t: V(0, 1.6, 12), sx: 0, sy: .04, f: 42 } : { p: V(.6, 9.6, 43.5), t: V(-.3, 2.6, 12), sx: 0, sy: -.03, f: 33 };
  const pv = i => { const q = pavs[i].position, r = 1; const a = { p: V(q.x * .72 + 1, q.y + 3.0, q.z + (m ? 14 : 9.5)), t: V(q.x, q.y + (m ? .4 : .8), q.z), sx: 0, sy: m ? .04 : .06, f: m ? 40 : 33 }; return m ? a : { p: over.p.clone().lerp(a.p, r), t: over.t.clone().lerp(a.t, r), sx: clamp(.5 - tagX[i], -.27, .27), sy: -.03, f: 33 }; };
  const nw = { p: V(-5, m ? 2.6 : 2.1, 41), t: V(1.5, m ? 3.2 : 3.4, 0), sx: 0, sy: m ? .2 : .2, f: m ? 40 : 30 }, ft = m ? { p: V(3, 20, 60), t: V(0, 6.2, -6), sx: 0, sy: .1, f: 34 } : { p: V(8, 14.6, 49), t: V(0, 5.6, -4), sx: .1, sy: .035, f: 35 };
  const P = sec.projects, len = P.h - vh, K = [[aY[7], last], [aY[7] + vh * .25, last], [sec.stele.t - vh * .1, nt], [sec.stele.t + sec.stele.h - vh * .8, nt], [P.t - vh * .1, over], [P.t + len * .07, over]];
  for (let i = 0; i < 6; i++) { const a = P.t + len * (.1 + .9 * i / 6), w = len * .15; K.push([a + w * .32, pv(i)], [a + w * .85, pv(i)]); }
  K.push([sec.news.t - vh * .05, nw], [sec.news.t + sec.news.h - vh * .85, nw], [sec.foot.t + sec.foot.h - vh * 1.02, ft]);
  for (let i = 0; i < K.length - 1; i++) if (y < K[i + 1][0]) return { s: mix(K[i][1], K[i + 1][1], clamp((y - K[i][0]) / Math.max(1, K[i + 1][0] - K[i][0]), 0, 1)), k: 7 };
  return { s: K.at(-1)[1], k: 7 };
}
const stepK = k => { const i = clamp(Math.floor(k), 0, 6); return lerp(stepAt[i], stepAt[i + 1], clamp(k - i, 0, 1)); };

/* ---------- 6. HUD / 标记 ---------- */
const CW = 220, CH = 56, LM = loss(trace[0].h), end = stepAt[7], cx = s => s / end * CW, cyy = s => 3 + (1 - loss(at(s).h) / LM) * (CH - 6); const pathD = n => { let d = ''; const e = Math.max(1, n); for (let i = 0; i <= 90; i++) { const s = e * i / 90; d += (i ? 'L' : 'M') + cx(s).toFixed(1) + ' ' + cyy(s).toFixed(1); } return d; };
$('#curveAll').setAttribute('d', pathD(end));
const marks = C.timeline.map((e, i) => { const s = document.createElement('span'); s.textContent = window.CN_YEAR(e.year); $('#marks').append(s); const p = trace[stepAt[i]]; return { el: s, p: V(p.x, Math.max(p.h, 0) + .25, p.z), i }; });
const tmp = V(0, 0, 0); const proj = v => { tmp.copy(v).project(cam); return { x: (tmp.x * .5 + .5) * W, y: (-tmp.y * .5 + .5) * HH, z: tmp.z }; };
const seen = v => { const c = cam.position; for (let i = 1; i < 40; i++) { const t = i / 40 * .985, x = lerp(c.x, v.x, t), z = lerp(c.z, v.z, t); if (Math.abs(x) < HS && Math.abs(z) < HS && surf(x, z) > lerp(c.y, v.y, t) + .12) return false; } return true; };
const leads = $('#leads'), leadP = tagA.map(() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); leads.append(p); return p; });
const veils = $$('[data-veil]');

/* ---------- 7. 探针与落子 ---------- */
const ptr = { x: 0, y: 0, on: false, sx: 0, sy: 0 }, ray = new T.Raycaster(), ndc = new T.Vector2();
function hit(x, y) { ndc.set(x / W * 2 - 1, -(y / HH * 2 - 1)); ray.setFromCamera(ndc, cam); const o = ray.ray.origin, d = ray.ray.direction; let t = 1, pt = 0; for (let i = 0; i < 260; i++) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (Math.abs(x) < HS - 1 && Math.abs(z) < HS - 1) { if (y < surf(x, z)) { let a = pt, b = t; for (let j = 0; j < 9; j++) { const m = (a + b) / 2; if (o.y + d.y * m < surf(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; } return V(o.x + d.x * b, o.y + d.y * b, o.z + d.z * b); } } pt = t; t += .06 + t * .012; if (t > 95) break; } return null; }
const isText = e => e.closest && e.closest('a,button,h1,h2,h3,p,article.bang,.note,dl,#nav');
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = !isText(e.target); }, { passive: true }); document.addEventListener('pointerleave', () => ptr.on = false);
const drops = [];
addEventListener('click', e => { if (isText(e.target) || getSelection()?.toString()) return; const p = hit(e.clientX, e.clientY); if (p) release(p.x, p.z); });
function release(x, z) {
  const tr = descend(x, z, 1500, .01), th = thin(tr); if (th.length < 2) th.push({ ...th[0], x: th[0].x + .01 });
  if (drops.length >= 7) kill(drops[0]);
  const r = ribbon(th, uPx2), m = mkDot(); m.material.uniforms.uPx.value = 7.5 * sd; m.material.uniforms.uA.value = 0; const el = document.createElement('div'); el.className = 'drop'; el.style.opacity = 0; document.body.append(el);
  drops.push({ r, m, el, th, last: tr.at(-1), head: reduce ? th.length : 0, age: 0, done: false });
}
function kill(d) { drops.splice(drops.indexOf(d), 1); for (const o of [d.r, d.m]) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } d.el.remove(); }

/* ---------- 8. 循环 ---------- */
let cur = null, sY = scrollY, last = 0, acc = 0, slow = 0, fr = 0, hidden = false, negState = null, dirty = true, frames = 0;
function frame(now) {
  if (!hidden) requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; if (!rtS) return;
  if (reduce) { if (!dirty && !drops.some(d => d.age < 5)) return; dirty = false; }
  uTime.value += reduce ? 0 : dt; const ez = r => reduce ? 1 : 1 - Math.exp(-dt * r);
  if (Math.abs(scrollY - sY) > innerHeight * 3) { sY = scrollY; cur = null; } sY += (scrollY - sY) * ez(9);
  const { s, k } = shot(sY), step = stepK(k), d = at(step);
  if (!cur) cur = s; else { const q = ez(7); cur.p.lerp(s.p, q); cur.t.lerp(s.t, q); for (const n of ['sx', 'sy', 'f']) cur[n] += (s[n] - cur[n]) * q; }
  ptr.sx += ((ptr.x / W - .5) * (ptr.x ? 1 : 0) - ptr.sx) * ez(3); ptr.sy += ((ptr.y / HH - .5) * (ptr.y ? 1 : 0) - ptr.sy) * ez(3);
  cam.position.copy(cur.p); cam.position.x += ptr.sx * 1.5; cam.position.y -= ptr.sy * .7; const gy = Math.abs(cam.position.x) < HS && Math.abs(cam.position.z) < HS ? surf(cam.position.x, cam.position.z) : 0; cam.position.y = Math.max(cam.position.y, gy + .9);
  cam.fov = cur.f; cam.lookAt(cur.t); cam.setViewOffset(W, HH, cur.sx * W, cur.sy * HH, W, HH); cam.updateMatrixWorld(); uCam.value.copy(cam.position);
  const dy = Math.max(d.h, 0); uDot.value.set(d.x, dy, d.z); dot.material.uniforms.uP.value.set(d.x, dy + .09 + .16 * (1 - clamp(sY / innerHeight, 0, 1)), d.z); dot.material.uniforms.uPx.value = (small() ? 13 : 17) * sd * (1 + .75 * (1 - ss(0, innerHeight * .9, sY))); main.material.uniforms.uHead.value = main.head(step);
  const ds = proj(dot.material.uniforms.uP.value);

  // 分段状态
  const vh = innerHeight, st = sec.stele, flood = ss(st.t - vh * 1.35, st.t - vh * .5, sY) * (1 - ss(st.t + st.h - vh * .18, st.t + st.h + vh * .42, sY)); comp.uniforms.uFlood.value = flood;
  const nf = comp.uniforms.uNavF.value = small() ? .62 : .78, neg = flood * 2.1 - .18 > nf; if (neg !== negState) { root.classList.toggle('neg', neg); negState = neg; } root.style.setProperty('--neg', ss(.55, .8, flood).toFixed(3));
  if (uTime.value > .02 || reduce) comp.uniforms.uReveal.value = reduce ? 2 : Math.min(2, comp.uniforms.uReveal.value + dt * (comp.uniforms.uReveal.value < .3 ? 1.1 : .62));
  if (!(frames % 3)) { if (ds.z < 1) comp.uniforms.uFC.value.set(clamp(ds.x, 0, W), HH - clamp(ds.y, 0, HH)); navState(); }
  const P = sec.projects, pt = (sY - P.t) / (P.h - vh), inP = pt > -.03 && pt < 1.02; setActive(pt < .07 && !small() ? -1 : clamp(Math.floor((pt - .1) / .9 * 6), 0, 5));
  pavs.forEach((m, i) => { const u = m.material.uniforms.uOn; u.value += ((inP && i === active ? 1 : 0) - u.value) * ez(8); const b = branch[i], hd = b.material.uniforms.uHead; b.visible = sY > P.t - vh && sY < sec.news.t + vh * 3; const go = pt > .1 + .9 * (i + .1) / 6; hd.value = reduce ? (go ? b.len : 0) : go ? Math.min(b.len + 9, hd.value + dt * b.len * .7) : Math.max(0, hd.value - dt * b.len * 2); if (hd.value <= 0) b.visible = false; });
  // 题签牵线
  if (inP) { const sr = leads.getBoundingClientRect(); leadP.forEach((el, i) => { if (small() && i !== active) { el.setAttribute('d', ''); return; } const a = tagA[i].getBoundingClientRect(), q = proj(pavs[i].userData.top), x = a.left + a.width / 2, y0 = a.bottom - sr.top, y1 = q.y - sr.top; el.classList.toggle('on', i === active); el.setAttribute('d', q.z > 1 || y1 < y0 + 6 || Math.abs(q.x - x) > (i === active ? 9e9 : 170) ? '' : `M${x} ${y0}C${x} ${lerp(y0, y1, .6)} ${q.x} ${lerp(y0, y1, .35)} ${q.x} ${y1}`); }); }
  // 留白
  let n = 0; const veilR = []; const uv = comp.uniforms.uV.value, ua = comp.uniforms.uVA.value; for (const v of veils) { if (n > 7) break; if (v.matches('.note:not(.on),#hud.off')) continue; const r = v.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80 || !r.width) continue; veilR.push(r); uv[n].set(r.left + r.width / 2, HH - r.top - r.height / 2, r.width / 2 - 8, r.height / 2 - 8); ua[n++] = Math.min(1, +v.dataset.veil); } while (n < 8) ua[n++] = 0;
  // 年份
  const pano = ss(sec.foot.t - vh * .5, sec.foot.t, sY); if (!(frames % 2)) marks.forEach(m => { let o = 0; if ((k >= m.i + .35 && k < 7) || pano > .5) { const q = proj(m.p); if (q.z < 1 && q.x > 90 * (small() ? .1 : 1) && q.x < W - 20 && q.y > 70 && q.y < HH - 10 && (pano > .5 || k - m.i < 4) && !veilR.some(r => q.x > r.left - 30 && q.x < r.right + 30 && q.y > r.top - 20 && q.y < r.bottom + 90) && seen(m.p)) { o = 1; m.el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-100%)`; } } m.el.style.opacity = o; });
  // 读数
  const hud = $('#hud'); hud.classList.toggle('off', sY > aY[7] + vh * .55 || (small() && sY < vh * .35)); if (!(frames % 2) && sY < aY[7] + vh) { $('#hLoss').textContent = loss(d.h).toFixed(3); $('#hGrad').textContent = d.n.toFixed(3); $('#hStep').textContent = Math.round(step); $('#curveDone').setAttribute('d', pathD(step)); const kx = hud.clientWidth / CW, ky = (small() ? 30 : 56) / CH; $('#curveDot').style.transform = `translate(${cx(step) * kx}px,${cyy(step) * ky}px)`; }
  // 探针
  const pr = $('#probe'); let h = null; if (ptr.on && !neg && !(frames % 2)) h = hit(ptr.x, ptr.y); if (!(frames % 2)) ptr.h = h; h = ptr.h; if (h && ptr.on) { uProbe.value.x = h.x; uProbe.value.y = h.y; uProbe.value.z = h.z; const g = grad(h.x, h.z, [0, 0]); pr.textContent = `loss ${loss(H(h.x, h.z)).toFixed(3)}  ‖∇L‖ ${Math.hypot(g[0], g[1]).toFixed(2)}`; pr.style.transform = `translate(${Math.min(ptr.x + 20, W - 230)}px,${ptr.y + 18}px)`; } pr.style.opacity = h && ptr.on ? 1 : 0; uProbe.value.w += ((h && ptr.on ? 1 : 0) - uProbe.value.w) * ez(6);
  // 落子
  for (const o of [...drops]) { o.age += dt; o.head = Math.min(o.th.length + 9, o.head + dt * Math.max(26, o.th.length * .38)); o.r.material.uniforms.uHead.value = o.head; const q = o.th[Math.min(o.th.length - 1, Math.floor(o.head))], w = o.m.material.uniforms.uP.value.set(q.x, Math.max(q.h, 0) + .1, q.z), sc = proj(w); if (o.head >= o.th.length && !o.done) { o.done = true; o.age = 0; o.el.textContent = Math.hypot(o.last.x - ST[7].x, o.last.z - ST[7].z) < 1.5 ? '到湖心了，全局最优' : `停在局部极小，loss ${loss(o.last.h).toFixed(2)}`; } if (o.done) { o.el.style.transform = `translate(${clamp(sc.x + 14, 8, W - 210)}px,${clamp(sc.y - 12, 60, HH - 40)}px)`; o.el.style.opacity = o.age < 5 && sc.z < 1 ? 1 : 0; } }

  terra(cam.position.z); R.setRenderTarget(rtS); R.setClearColor(0, 1); const gl = R.getContext(); R.clear(true, true, false); gl.clearBufferfv(gl.COLOR, 0, [0, 400, 0, 0]); R.render(scene, cam); pass(comp, null); frames++;
  // 自适应分辨率
  if (!reduce && now > 4000) { acc += dt; fr++; if (acc > 1.5) { const f = fr / acc; if (f < 42 && quality > .6 && ++slow > 1) { quality = quality > .9 ? .8 : .6; slow = 0; sceneRT(); } else if (f > 56 && quality < 1 && ups < 3 && ++good > 5) { quality = quality < .7 ? .8 : 1; good = 0; ups++; sceneRT(); } else if (f < 56) good = 0; acc = 0; fr = 0; } }
}
document.addEventListener('visibilitychange', () => { hidden = document.hidden; if (!hidden) { last = performance.now(); acc = fr = 0; requestAnimationFrame(frame); } });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (lite && innerWidth === W && Math.abs(innerHeight - HH) < 140) { anchors(); return; } size(); dirty = true; }, 120); });
addEventListener('scroll', () => { dirty = true; }, { passive: true });
$('#ink').addEventListener('webglcontextlost', e => { e.preventDefault(); hidden = true; fail('上下文丢失'); });
document.fonts && document.fonts.ready.then(() => { anchors(); dirty = true; });
size(); requestAnimationFrame(frame);
if (location.hash && goto[location.hash.slice(1)]) setTimeout(() => scrollTo(0, goto[location.hash.slice(1)]()), 60);
})();
