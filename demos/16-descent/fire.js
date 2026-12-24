/* 烟花：粉笔质感的射线，在球面上均匀散开后透视投影；湖面同步画出倒影 */
window.Fire = function (canvas) {
  const x = canvas.getContext('2d'); const live = []; let W = 1, H = 1, S = 1, water = 1e9, u = 1;
  const PAL = [[[70, 170, 160], [236, 232, 176]], [[226, 110, 130], [255, 224, 196]], [[108, 126, 230], [198, 226, 255]], [[240, 160, 80], [255, 240, 180]], [[170, 110, 220], [255, 196, 226]]]; let ci = 0;
  const grains = Array.from({ length: 512 }, () => Math.random());
  function burst(X, Y, R) { const n = 46, rays = [], ga = Math.PI * (3 - Math.sqrt(5)); const tilt = Math.random() * 1.2; for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * ga; let vx = Math.cos(a) * r, vy = y, vz = Math.sin(a) * r; const c = Math.cos(tilt), s = Math.sin(tilt); [vy, vz] = [vy * c - vz * s, vy * s + vz * c]; rays.push([vx, vy, vz, .82 + Math.random() * .3, Math.random() * 512 | 0]); } live.push({ k: 1, t: 0, X, Y, R, rays, c: PAL[ci++ % PAL.length] }); }
  const seg = (px, py, w, c, a) => { x.globalAlpha = a; x.fillStyle = c; x.fillRect(px, py, w, w); if (py < water && a > .12) { const ry = water * 2 - py; if (ry < H) { x.globalAlpha = a * .22; x.fillRect(px + Math.sin(ry * .08 + performance.now() * .002) * 4, ry, w * 1.6, w * .8); } } };
  return {
    size(w, h, s, wy, un) { W = w; H = h; S = s; water = wy; u = un; canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); },
    launch(X, Y, R) { if (live.length > 7) return; live.push({ k: 0, t: 0, X, Y, R: R || (140 + Math.random() * 70) * u, x0: X + (Math.random() - .5) * 120 * u, d: .85 + Math.random() * .25 }); }, get n() { return live.length; },
    frame(dt) {
      x.setTransform(S, 0, 0, S, 0, 0); x.clearRect(0, 0, W, H);
      for (let i = live.length - 1; i >= 0; i--) { const f = live[i]; f.t += dt;
        if (!f.k) { const q = f.t / f.d; if (q >= 1) { live.splice(i, 1); burst(f.X, f.Y, f.R); continue; } const e = 1 - Math.pow(1 - q, 2.2); for (let j = 0; j < 90; j++) { const b = j / 90, ee = e - b * .34 * (1 - q * .5); if (ee < 0) continue; const py = water + (f.Y - water) * ee, px = f.x0 + (f.X - f.x0) * ee + Math.sin(ee * 2.6) * 22 * u, g = grains[(j * 7 + (f.t * 60 | 0)) % 512]; seg(px + (g - .5) * 11 * (1 - b) * b * 3 * u, py, (1 + (1 - b) * 2.2) * u, b < .2 ? '#eaf6ff' : '#8fb9d0', (1 - b) * .85); } continue; }
        const q = f.t / 2.5; if (q >= 1) { live.splice(i, 1); continue; }
        const ex = 1 - Math.pow(1 - Math.min(1, q * 1.7), 3), back = Math.pow(Math.min(1, q * 1.25), 2.4), fade = q > .62 ? 1 - (q - .62) / .38 : 1;
        for (const r of f.rays) { for (let j = 0; j < 44; j++) { const b = j / 43, s = b * ex * r[3]; if (b < back * .9 + .08) continue; const z = 1 + r[2] * s * .34, g = grains[(r[4] + j * 13) % 512], g2 = grains[(r[4] + j * 29 + 7) % 512]; if (g2 > fade * 1.1) continue; const px = f.X + r[0] * s * f.R * z, py = f.Y + (r[1] * s + .30 * s * s * q * 1.6) * f.R * z; const m = Math.pow(b, 1.3), c = f.c, col = `rgb(${c[0][0] + (c[1][0] - c[0][0]) * m | 0},${c[0][1] + (c[1][1] - c[0][1]) * m | 0},${c[0][2] + (c[1][2] - c[0][2]) * m | 0})`; const w = (1.4 + 4.1 * Math.sin(Math.min(1, b * 1.06) * 2.9)) * u; seg(px + (g - .5) * w * 1.6, py + (g2 - .5) * w * 1.6, w * (.6 + g * .7), col, (.35 + .65 * b) * fade); } } }
      x.globalAlpha = 1;
    }
  };
};
