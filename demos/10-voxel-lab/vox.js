/* 体素核心：体积 → 剔面网格（带 AO、天空开放度、12 组灯光烘焙）+ 等距像素画师 */
(function () {
  'use strict';
  const hex = c => typeof c === 'number' ? c : parseInt(c.slice(1), 16);
  const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  class Vol {
    constructor(nx, ny, nz, ox = 0, oy = 0, oz = 0) {
      Object.assign(this, { nx, ny, nz, ox, oy, oz });
      this.c = new Uint32Array(nx * ny * nz);   // 0 = 空，否则 0x1rrggbb
      this.e = new Uint8Array(nx * ny * nz);    // 发光分组（0 = 不发光）
      this.p = new Uint8Array(nx * ny * nz);    // 闪烁相位（0 = 常亮）
    }
    i(x, y, z) { x += this.ox; y += this.oy; z += this.oz; return (x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz) ? -1 : x + this.nx * (z + this.nz * y); }
    set(x, y, z, c, e = 0, p = 0) { const i = this.i(x | 0, y | 0, z | 0); if (i < 0) return this; if (c === null) { this.c[i] = 0; return this; } this.c[i] = 0x1000000 | hex(c); this.e[i] = e; this.p[i] = p; return this; }
    has(x, y, z) { const i = this.i(x, y, z); return i >= 0 && this.c[i] !== 0; }
    /** 实心盒；c 可为颜色或 (x,y,z)=>颜色|null（null 跳过） */
    box(x, y, z, w, h, d, c, e = 0, p = 0) {
      const f = typeof c === 'function';
      for (let k = 0; k < h; k++) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
        const v = f ? c(i, k, j) : c; if (v === null || v === undefined) { if (!f) this.set(x + i, y + k, z + j, null); continue; }
        this.set(x + i, y + k, z + j, v, e, p);
      }
      return this;
    }
    cyl(cx, y, cz, r, h, c, e = 0) { for (let k = 0; k < h; k++) for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if ((i + .0) ** 2 + (j + .0) ** 2 <= r * r + .3) this.set(cx + i, y + k, cz + j, c, e); return this; }
    /** 贴在 z 面上的像素画：rows 自上而下，pal 是字符→颜色 */
    artZ(x, yTop, z, rows, pal, e = 0) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) this.set(x + i, yTop - j, z, c, e); } }); return this; }
    /** 贴在 x 面上的像素画（从 +x 看，左→右 = +z→-z） */
    artX(x, yTop, zLeft, rows, pal, e = 0) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) this.set(x, yTop - j, zLeft - i, c, e); } }); return this; }
  }

  /** 把文字按像素字体栅格化成字符画 */
  const tc = document.createElement('canvas'); tc.width = 256; tc.height = 16;
  const tg = tc.getContext('2d', { willReadFrequently: true });
  function glyphs(text, ch = '#') {
    tg.clearRect(0, 0, 256, 16); tg.font = '12px "Fusion Pixel 12px Proportional SC","Noto Sans SC",sans-serif'; tg.textBaseline = 'alphabetic'; tg.fillStyle = '#000';
    tg.fillText(text, 0, 11); const w = Math.min(256, Math.ceil(tg.measureText(text).width)); const d = tg.getImageData(0, 0, Math.max(1, w), 14).data; const rows = [];
    for (let y = 0; y < 14; y++) { let s = ''; for (let x = 0; x < w; x++) s += d[(y * w + x) * 4 + 3] > 110 ? ch : ' '; rows.push(s); }
    while (rows.length && !rows[0].trim()) rows.shift(); while (rows.length && !rows[rows.length - 1].trim()) rows.pop();
    return rows;
  }

  const DIRS = [
    { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }, { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] }, { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] }, { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] }
  ];
  // 每个法线的半球采样方向
  const HEMI = DIRS.map(({ n, u, v }) => { const out = []; for (let k = 0; k < 14; k++) { const r = Math.sqrt((k + .5) / 14) * .97, a = k * 2.39996, h = Math.sqrt(1 - r * r), c = Math.cos(a) * r, s = Math.sin(a) * r; out.push([0, 1, 2].map(i => n[i] * h + u[i] * c + v[i] * s)); } return out; });

  /** 生成网格数据；all=false 时只保留 +x +y +z 三个朝向（固定象限的等距相机永远看不到其它面） */
  function mesh(vol, all, skyLen = 24) {
    const { nx, ny, nz, c, e, p } = vol, sx = 1, sz = nx, sy = nx * nz;
    const occ = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz && c[x + nx * (z + nz * y)] !== 0;
    let n = 0; const nd = all ? 6 : 3, F = [];
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) { const i = x + sz * z + sy * y; if (!c[i]) continue; for (let d = 0; d < nd; d++) { const q = DIRS[d].n; if (!occ(x + q[0], y + q[1], z + q[2])) { F.push(x, y, z, d); n++; } } }
    const pos = new Float32Array(n * 12), nor = new Int8Array(n * 16), col = new Uint8Array(n * 16), dat = new Uint8Array(n * 16), idx = new Uint32Array(n * 6), ao = [0, 0, 0, 0];
    for (let f = 0; f < n; f++) {
      const x = F[f * 4], y = F[f * 4 + 1], z = F[f * 4 + 2], d = F[f * 4 + 3], { n: q, u, v } = DIRS[d], i = x + sz * z + sy * y;
      const px = x + q[0], py = y + q[1], pz = z + q[2];
      for (let k = 0; k < 4; k++) {
        const a = (k === 1 || k === 2) ? 1 : -1, b = k >= 2 ? 1 : -1;
        const s1 = occ(px + u[0] * a, py + u[1] * a, pz + u[2] * a), s2 = occ(px + v[0] * b, py + v[1] * b, pz + v[2] * b);
        const cr = occ(px + u[0] * a + v[0] * b, py + u[1] * a + v[1] * b, pz + u[2] * a + v[2] * b);
        ao[k] = s1 && s2 ? 0 : 3 - (s1 + s2 + cr);
        const o = (f * 4 + k) * 3;
        for (let m = 0; m < 3; m++) pos[o + m] = [x, y, z][m] + .5 + (q[m] + u[m] * a + v[m] * b) * .5 - [vol.ox, vol.oy, vol.oz][m];
      }
      // 天空开放度
      let open = 0; const H = HEMI[d]; if (skyLen) { for (let r = 0; r < 14; r++) { const w = H[r]; let hit = 1; for (let t = 1; t < skyLen; t += 1.6) { const X = Math.floor(px + .5 + w[0] * t), Y = Math.floor(py + .5 + w[1] * t), Z = Math.floor(pz + .5 + w[2] * t); if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) break; const j = X + sz * Z + sy * Y; if (c[j] && !e[j]) { hit = t / skyLen * .7; break; } } open += hit; } open /= 14; } else open = 1;
      const h = hash(x, y, z), jit = e[i] ? 0 : (h - .5) * 9, C = c[i];
      for (let k = 0; k < 4; k++) {
        const o = (f * 4 + k) * 4;
        nor[o] = q[0] * 127; nor[o + 1] = q[1] * 127; nor[o + 2] = q[2] * 127; nor[o + 3] = k * 30;
        col[o] = Math.max(0, Math.min(255, (C >> 16 & 255) + jit)); col[o + 1] = Math.max(0, Math.min(255, (C >> 8 & 255) + jit)); col[o + 2] = Math.max(0, Math.min(255, (C & 255) + jit)); col[o + 3] = 255;
        dat[o] = ao[k] * 85; dat[o + 1] = open * 255; dat[o + 2] = e[i]; dat[o + 3] = p[i];
      }
      const b = f * 4, t = f * 6; const fl = ao[0] + ao[2] < ao[1] + ao[3];
      idx.set(fl ? [b + 1, b + 2, b + 3, b + 1, b + 3, b] : [b, b + 1, b + 2, b, b + 2, b + 3], t);
    }
    return { n, pos, nor, col, dat, idx, F };
  }

  function geometry(m) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('aN', new THREE.BufferAttribute(m.nor, 4, true));
    g.setAttribute('aC', new THREE.BufferAttribute(m.col, 4, true)); g.setAttribute('aD', new THREE.BufferAttribute(m.dat, 4, true));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1)); return g;
  }

  /** 体素射线遮挡（发光体素不挡光） */
  function blocked(vol, ax, ay, az, bx, by, bz) {
    const { nx, ny, nz, c, e } = vol, dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.sqrt(dx * dx + dy * dy + dz * dz), n = Math.ceil(L / .9);
    for (let k = 1; k < n; k++) { const t = k / n, X = (ax + dx * t) | 0, Y = (ay + dy * t) | 0, Z = (az + dz * t) | 0; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue; const j = X + nx * (Z + nz * Y); if (c[j] && !e[j]) return true; }
    return false;
  }

  /** 分片烘焙 12 组灯光 → 3 个 vec4 属性 */
  function* bake(vol, m, groups, out) {
    const { ox, oy, oz } = vol, F = m.F; let budget = 0;
    const S = groups.map(g => g.s.map(s => ({ x: s[0] + ox, y: s[1] + oy, z: s[2] + oz, d: s[3], w: 1 / (g.norm || g.s.length) })));
    for (let f = 0; f < m.n; f++) {
      const q = DIRS[F[f * 4 + 3]].n, x = F[f * 4] + .5 + q[0] * .56, y = F[f * 4 + 1] + .5 + q[1] * .56, z = F[f * 4 + 2] + .5 + q[2] * .56;
      for (let g = 0; g < groups.length; g++) {
        const G = groups[g]; let sum = 0;
        for (const s of S[g]) {
          const dx = s.x - x, dy = s.y - y, dz = s.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > G.R * G.R) continue;
          const d = Math.sqrt(d2) + .001, nl = (dx * q[0] + dy * q[1] + dz * q[2]) / d; if (nl <= -.1) continue;
          let I = (nl * .85 + .15) / (1 + d2 / (G.r * G.r)) * (1 - d2 / (G.R * G.R)) * s.w;
          if (s.d) { const k = -(dx * s.d[0] + dy * s.d[1] + dz * s.d[2]) / d; I *= Math.max(0, k * .8 + .2); }
          if (I < .002) continue; budget += d; if (blocked(vol, x, y, z, s.x, s.y, s.z)) continue; sum += I;
        }
        if (sum > 0) { const v = Math.min(255, Math.sqrt(sum) * 255), A = out[g >> 2], b = f * 16 + (g & 3); A[b] = A[b + 4] = A[b + 8] = A[b + 12] = v; }
      }
      if (budget > 60000) { budget = 0; yield f / m.n; }
    }
  }

  /** 2D 等距像素画师：物品图标、头像、无 WebGL 时的整间房 */
  function sprite(vol, s = 4, opt = {}) {
    const { nx, ny, nz, c } = vol, hs = s / 2, W = (nx + nz) * s, H = (nx + nz) * hs + ny * s, cv = document.createElement('canvas'); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    cv.width = W; cv.height = H + 2; const g = cv.getContext('2d'); const sh = (C, k) => `rgb(${Math.min(255, (C >> 16 & 255) * k) | 0},${Math.min(255, (C >> 8 & 255) * k) | 0},${Math.min(255, (C & 255) * k) | 0})`;
    const O = (x, y, z) => x < nx && y < ny && z < nz && c[x + nx * (z + nz * y)] !== 0;
    for (let t = 0; t <= nx + ny + nz - 3; t++) for (let y = Math.max(0, t - nx - nz + 2); y <= Math.min(ny - 1, t); y++) for (let z = Math.max(0, t - y - nx + 1); z <= Math.min(nz - 1, t - y); z++) {
      const x = t - y - z, C = c[x + nx * (z + nz * y)]; if (!C) continue; const T = !O(x, y + 1, z), R = !O(x + 1, y, z), L = !O(x, y, z + 1); if (!(T || R || L)) continue;
      const X = (x - z + nz) * s, Y = (x + z) * hs + (ny - y - 1) * s; x0 = Math.min(x0, X - s); x1 = Math.max(x1, X + s); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y + s * 2);
      const q = (a, k) => { g.fillStyle = sh(C, k); g.beginPath(); g.moveTo(X + a[0], Y + a[1]); g.lineTo(X + a[2], Y + a[3]); g.lineTo(X + a[4], Y + a[5]); g.lineTo(X + a[6], Y + a[7]); g.fill(); };
      if (T) q([0, 0, s, hs, 0, s, -s, hs], 1.04); if (L) q([-s, hs, 0, s, 0, s * 2, -s, s + hs], .86); if (R) q([s, hs, 0, s, 0, s * 2, s, s + hs], .68);
    }
    if (opt.crop === false) return cv; const o = document.createElement('canvas'); o.width = Math.max(1, x1 - x0); o.height = Math.max(1, y1 - y0); o.getContext('2d').drawImage(cv, -x0, -y0); return o;
  }
  window.VOX = { Vol, glyphs, mesh, geometry, bake, blocked, sprite, hash };
})();
