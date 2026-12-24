/* 304 号机的脸与二维头像：全部用 Canvas 画，3D 贴图、导航头像、无 WebGL 版本共用 */
(function () {
  const C = { paper: '#F5F2E8', ink: '#101010', yel: '#FFD028', red: '#F0342C', cyan: '#23C9D6', white: '#FFFDF6', pink: '#FF8F7A' };
  const TAU = Math.PI * 2;

  // 表情表：bg 屏幕底色 / eye / brow[角度,高度] / mouth / ex 附加符号
  const EXPR = {
    idle:   { bg: C.yel, eye: 'dot', mouth: 'smile', ex: ['blush'] },
    fire:   { bg: C.yel, eye: 'fire', brow: [.42, -78], mouth: 'grin', ex: [] },
    happy:  { bg: C.yel, eye: 'arc', mouth: 'open', ex: ['blush'] },
    cry:    { bg: C.white, eye: 'big', brow: [-.4, -84], mouth: 'wave', ex: ['tears'] },
    teach:  { bg: C.white, eye: 'glass', brow: [.12, -84], mouth: 'cat', ex: [] },
    hot:    { bg: '#FF7A4D', eye: 'spiral', brow: [-.3, -84], mouth: 'tongue', ex: ['sweat'] },
    star:   { bg: C.white, eye: 'star', mouth: 'open', ex: ['blush'] },
    shade:  { bg: C.yel, eye: 'shade', mouth: 'smirk', ex: ['gleam'] },
    tired:  { bg: '#E6E1D2', eye: 'half', brow: [-.16, -72], mouth: 'zigsoft', ex: ['bags'] },
    calm:   { bg: C.yel, eye: 'closed', mouth: 'smile', ex: ['blush'] },
    panic:  { bg: C.white, eye: 'tiny', brow: [-.5, -92], mouth: 'zig', ex: ['gloom', 'sweat'] },
    shout:  { bg: C.red, eye: 'fire', brow: [.5, -80], mouth: 'shout', ex: ['vein'] },
    greedy: { bg: C.yel, eye: 'bolt', brow: [.3, -92], mouth: 'drool', ex: [] },
    wink:   { bg: C.yel, eye: 'wink', mouth: 'open', ex: ['blush'] },
    sleep:  { bg: '#1b1b1b', eye: 'closed', mouth: 'o', ex: ['zzz'], ink: C.yel },
    dizzy:  { bg: C.cyan, eye: 'spiral', mouth: 'wave', ex: [] },
    love:   { bg: C.white, eye: 'heart', mouth: 'cat', ex: ['blush'] }
  };

  function drawFace(ctx, W, H, name, o) {
    o = o || {};
    const e = EXPR[name] || EXPR.idle, ink = e.ink || C.ink;
    const lx = o.lx || 0, ly = o.ly || 0, bl = o.blink || 0, t = o.t || 0;
    ctx.save();
    ctx.setTransform(W / 448, 0, 0, H / 336, W / 2, H / 2);
    ctx.fillStyle = e.bg; ctx.fillRect(-226, -170, 452, 340);
    // 屏幕暗角网点
    ctx.fillStyle = e.ink ? '#2c2c2c' : 'rgba(16,16,16,.2)';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 34; x++) {
      const r = (y / 9) * 5.2; ctx.beginPath(); ctx.arc(-222 + x * 13.6 + (y % 2) * 6.8, 108 + y * 7.6, r, 0, TAU); ctx.fill();
    }
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = ink; ctx.fillStyle = ink;
    const st = (w, c) => { ctx.lineWidth = w; ctx.strokeStyle = c || ink; ctx.stroke(); };
    const el = (x, y, rx, ry, a) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a || 0, 0, TAU); };
    const fl = c => { ctx.fillStyle = c; ctx.fill(); };
    const px = lx * 17, py = ly * 13;

    const eye = (s) => { // s = -1 左 / 1 右
      const x = s * 92, y = -22; let k = e.eye; if (k === 'wink') k = s < 0 ? 'big' : 'arc';
      ctx.save(); ctx.translate(x, y);
      if (bl > .5 && !['arc', 'closed', 'spiral', 'shade', 'star', 'heart', 'bolt'].includes(k)) {
        ctx.beginPath(); ctx.moveTo(-40, 4); ctx.quadraticCurveTo(0, 20, 40, 4); st(15); ctx.restore(); return;
      }
      if (k === 'dot') {
        el(px, py, 30, 46); fl(ink); el(px - 9, py - 18, 11, 14); fl('#fff'); el(px + 9, py + 18, 6, 7); fl('#fff');
      } else if (k === 'big') {
        el(0, 0, 58, 66); fl('#fff'); st(13);
        el(px * 1.2, py + 6, 32, 38); fl(ink); el(px * 1.2 - 11, py - 9, 13, 15); fl('#fff'); el(px * 1.2 + 12, py + 22, 7, 8); fl('#fff');
      } else if (k === 'tiny') {
        el(0, 0, 60, 64); fl('#fff'); st(12); const j = Math.sin(t * 40 + s) * 3; el(px * 1.3 + j, py, 9, 10); fl(ink);
      } else if (k === 'fire') {
        ctx.save(); ctx.scale(s, 1);
        ctx.beginPath(); ctx.moveTo(-62, -2); ctx.lineTo(54, -52); ctx.quadraticCurveTo(76, 40, 22, 56); ctx.quadraticCurveTo(-42, 62, -62, -2); ctx.closePath();
        fl('#fff'); ctx.save(); ctx.clip();
        el(px * s - 2, py + 8, 31, 40); fl(ink); el(px * s - 2, py + 22, 18, 20); fl(C.red);
        el(px * s - 12 * s, py - 8, 12, 14); fl('#fff'); el(px * s + 12 * s, py + 24, 6, 7); fl('#fff');
        ctx.restore(); st(13);
        ctx.beginPath(); ctx.moveTo(-66, -4); ctx.lineTo(62, -58); st(24); // 上眼睑
        ctx.restore();
      } else if (k === 'arc') {
        ctx.beginPath(); ctx.moveTo(-46, 22); ctx.quadraticCurveTo(0, -56, 46, 22); st(18);
      } else if (k === 'closed') {
        ctx.beginPath(); ctx.moveTo(-44, -6); ctx.quadraticCurveTo(0, 42, 44, -6); st(16);
      } else if (k === 'spiral') {
        el(0, 0, 58, 58); fl('#fff'); st(11); ctx.beginPath();
        for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 2.6 + t * 5 * s, r = i / 60 * 46; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } st(9);
      } else if (k === 'star' || k === 'heart' || k === 'bolt') {
        const z = 1 + Math.sin(t * 6 + s) * .06; ctx.scale(z, z); ctx.beginPath();
        if (k === 'star') for (let i = 0; i < 10; i++) { const r = i % 2 ? 31 : 68, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        else if (k === 'heart') { ctx.moveTo(0, 54); ctx.bezierCurveTo(-96, -10, -50, -74, 0, -30); ctx.bezierCurveTo(50, -74, 96, -10, 0, 54); }
        else { [[14, -66], [-40, 10], [-6, 10], [-18, 66], [42, -14], [6, -14]].forEach(p => ctx.lineTo(p[0], p[1])); }
        ctx.closePath(); fl(k === 'star' ? C.yel : C.red); st(12);
        if (k !== 'bolt') { el(-17, -14, 8, 10); fl('#fff'); }
      } else if (k === 'half') {
        el(0, 6, 56, 54); fl('#fff'); st(12);
        el(px, 20, 17, 19); fl(ink);
        ctx.save(); el(0, 6, 56, 54); ctx.clip(); ctx.fillStyle = e.bg; ctx.fillRect(-70, -70, 140, 72); ctx.restore();
        ctx.beginPath(); ctx.moveTo(-58, 2); ctx.lineTo(58, 2); st(16);
        ctx.strokeStyle = C.red; ctx.beginPath(); ctx.moveTo(-46, 22); ctx.lineTo(-28, 26); ctx.lineTo(-34, 36); ctx.moveTo(46, 24); ctx.lineTo(30, 30); st(4, C.red);
      } else if (k === 'glass') {
        el(px * .7, py * .7, 17, 24); fl(ink); el(0, 0, 66, 64); ctx.save(); ctx.clip();
        ctx.fillStyle = 'rgba(35,201,214,.35)'; ctx.fillRect(-70, -70, 140, 140);
        el(px * .7, py * .7, 17, 24); fl(ink);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-66, 10); ctx.lineTo(-10, -70); ctx.lineTo(18, -70); ctx.lineTo(-52, 34); ctx.fill(); ctx.restore();
        el(0, 0, 66, 64); st(15);
      }
      ctx.restore();
    };
    eye(-1); eye(1);
    if (e.eye === 'glass') { ctx.beginPath(); ctx.moveTo(-27, -26); ctx.quadraticCurveTo(0, -42, 27, -26); st(13); }
    if (e.eye === 'shade') {
      ctx.beginPath(); ctx.moveTo(-196, -76); ctx.lineTo(196, -76); ctx.lineTo(178, -8); ctx.quadraticCurveTo(150, 42, 82, 36); ctx.quadraticCurveTo(28, 30, 16, -34);
      ctx.lineTo(-16, -34); ctx.quadraticCurveTo(-28, 30, -82, 36); ctx.quadraticCurveTo(-150, 42, -178, -8); ctx.closePath(); fl(ink); st(10);
      const g = ((t * .35) % 1.6) * 150 - 40; ctx.save(); ctx.clip(); ctx.fillStyle = '#fff';
      [-150, 44].forEach(x => { ctx.beginPath(); ctx.moveTo(x + g * .3, 40); ctx.lineTo(x + 50 + g * .3, -80); ctx.lineTo(x + 76 + g * .3, -80); ctx.lineTo(x + 26 + g * .3, 40); ctx.fill(); }); ctx.restore();
    }
    if (e.brow) [-1, 1].forEach(s => {
      ctx.save(); ctx.translate(s * 94, e.brow[1] - 12); ctx.scale(s, 1); ctx.rotate(-e.brow[0]);
      ctx.beginPath(); ctx.moveTo(-54, 6); ctx.lineTo(48, -7); ctx.lineTo(52, 9); ctx.lineTo(-50, 14); ctx.closePath(); fl(ink); st(9); ctx.restore();
    });
    // 嘴
    ctx.save(); ctx.translate(lx * 7, 84 + ly * 4); const m = e.mouth, sh = Math.sin(t * 22) * 3;
    ctx.beginPath();
    if (m === 'smile') { ctx.moveTo(-44, -8); ctx.quadraticCurveTo(0, 38, 44, -8); st(14); }
    else if (m === 'open') {
      ctx.moveTo(-66, -24); ctx.lineTo(66, -24); ctx.quadraticCurveTo(58, 58, 0, 58); ctx.quadraticCurveTo(-58, 58, -66, -24); ctx.closePath(); fl(ink); ctx.save(); ctx.clip();
      el(0, 52, 40, 30); fl(C.red); ctx.restore(); st(12);
    } else if (m === 'grin') {
      ctx.moveTo(-104, -30); ctx.quadraticCurveTo(0, -4, 104, -34); ctx.quadraticCurveTo(92, 62, 8, 62); ctx.quadraticCurveTo(-84, 62, -104, -30); ctx.closePath(); fl('#fff');
      ctx.save(); ctx.clip(); ctx.beginPath(); ctx.moveTo(-110, 14); ctx.quadraticCurveTo(0, 32, 110, 10); st(8);
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 28, -40); ctx.lineTo(i * 25, 70); st(7); } ctx.restore();
      ctx.beginPath(); ctx.moveTo(-104, -30); ctx.quadraticCurveTo(0, -4, 104, -34); ctx.quadraticCurveTo(92, 62, 8, 62); ctx.quadraticCurveTo(-84, 62, -104, -30); ctx.closePath(); st(13);
    } else if (m === 'shout') {
      ctx.moveTo(-88, -26 + sh); ctx.quadraticCurveTo(0, -42, 88, -26 + sh); ctx.quadraticCurveTo(86, 70, 0, 68); ctx.quadraticCurveTo(-86, 70, -88, -26 + sh); ctx.closePath(); fl(ink); ctx.save(); ctx.clip();
      ctx.fillStyle = '#fff'; ctx.fillRect(-90, -44, 180, 28 + sh); el(0, 66, 52, 32); fl('#ff9a86'); ctx.restore(); st(12);
    } else if (m === 'wave' || m === 'zigsoft') { ctx.moveTo(-56, 8); for (let i = 1; i <= 24; i++) ctx.lineTo(-56 + i * 112 / 24, 8 + Math.sin(i * 1.05 + (m === 'wave' ? t * 9 : 0)) * 11); st(13); }
    else if (m === 'zig') { ctx.rect(-74, -20, 148, 58); fl('#fff'); st(12); ctx.beginPath(); for (let i = 0; i <= 8; i++) ctx.lineTo(-74 + i * 18.5, 9 + (i % 2 ? 13 : -13) + sh * .6); st(8); }
    else if (m === 'cat') { ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-24, 34, 0, 0); ctx.quadraticCurveTo(24, 34, 46, 0); st(13); }
    else if (m === 'smirk') { ctx.moveTo(-46, 20); ctx.quadraticCurveTo(30, 34, 78, -18); st(15); ctx.beginPath(); ctx.moveTo(64, -26); ctx.lineTo(90, -8); st(11); }
    else if (m === 'tongue') { ctx.moveTo(-60, -10); ctx.quadraticCurveTo(0, 14, 60, -10); ctx.quadraticCurveTo(44, 36, 0, 36); ctx.quadraticCurveTo(-44, 36, -60, -10); ctx.closePath(); fl(ink); st(12);
      ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(44, 14); ctx.quadraticCurveTo(52, 74, 20, 76); ctx.quadraticCurveTo(-6, 74, -6, 18); fl(C.red); st(10); }
    else if (m === 'drool') { ctx.moveTo(-70, -14); ctx.quadraticCurveTo(0, 16, 70, -14); ctx.quadraticCurveTo(50, 44, 0, 44); ctx.quadraticCurveTo(-50, 44, -70, -14); ctx.closePath(); fl('#fff'); st(13);
      ctx.beginPath(); ctx.moveTo(46, 18); ctx.quadraticCurveTo(66, 58 + sh * 2, 50, 66 + sh * 2); ctx.quadraticCurveTo(34, 58, 46, 18); fl(C.cyan); st(7); }
    else if (m === 'o') { el(0, 8, 15, 18 + sh); st(11); }
    ctx.restore();
    // 附加符号
    (e.ex || []).forEach(k => {
      if (k === 'blush') { [-1, 1].forEach(s => { for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(s * 168 + i * 15 + 7, 38); ctx.lineTo(s * 168 + i * 15 - 7, 66); st(8, C.red); } }); }
      if (k === 'tears') [-1, 1].forEach(s => { const w = Math.sin(t * 8) * 4; ctx.beginPath(); ctx.moveTo(s * 72, 40); ctx.bezierCurveTo(s * 60, 90, s * (74 + w), 130, s * 66, 176); ctx.lineTo(s * 132, 176); ctx.bezierCurveTo(s * (142 + w), 130, s * 124, 90, s * 124, 34); ctx.closePath(); fl(C.cyan); st(8);
        ctx.beginPath(); ctx.moveTo(s * 98, 62); ctx.lineTo(s * 100, 150); st(8, '#fff'); });
      if (k === 'sweat') { const d = (t * 40) % 30; ctx.beginPath(); ctx.moveTo(188, -96 + d); ctx.quadraticCurveTo(216, -46 + d, 188, -40 + d); ctx.quadraticCurveTo(160, -46 + d, 188, -96 + d); fl(C.cyan); st(8);
        ctx.beginPath(); ctx.moveTo(-192, -30 + d); ctx.quadraticCurveTo(-170, 10 + d, -192, 14 + d); ctx.quadraticCurveTo(-214, 10 + d, -192, -30 + d); fl(C.cyan); st(7); }
      if (k === 'bags') [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * 92 - 40, 50); ctx.quadraticCurveTo(s * 92, 70, s * 92 + 40, 50); st(8); ctx.beginPath(); ctx.moveTo(s * 92 - 26, 66); ctx.quadraticCurveTo(s * 92, 78, s * 92 + 26, 66); st(5); });
      if (k === 'gloom') { for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-216 + i * 20, -170); ctx.lineTo(-216 + i * 20, -138 + (i * 37 % 40) - i * 4); st(6); } }
      if (k === 'vein') { ctx.save(); ctx.translate(176, -122); const z = 1 + Math.sin(t * 14) * .12; ctx.scale(z, z); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(8, 30); ctx.quadraticCurveTo(8, 8, 30, 8); st(9); } ctx.restore(); }
      if (k === 'gleam') { ctx.save(); ctx.translate(92, 58); const z = .8 + Math.abs(Math.sin(t * 2)) * .5; ctx.scale(z, z); ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 6 : 26; ctx.lineTo(Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r); } ctx.closePath(); fl('#fff'); st(5); ctx.restore(); }
      if (k === 'zzz') { ctx.font = '900 54px "Archivo Black",sans-serif'; ctx.fillStyle = C.yel; const u = Math.sin(t * 2) * 4; ctx.fillText('Z', 120, -70 + u); ctx.font = '900 36px "Archivo Black",sans-serif'; ctx.fillText('z', 166, -110 - u); }
    });
    // 屏幕反光
    ctx.fillStyle = e.ink ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.moveTo(-204, -98); ctx.quadraticCurveTo(-206, -150, -152, -152); ctx.lineTo(-136, -152); ctx.quadraticCurveTo(-188, -140, -190, -98); ctx.fill();
    ctx.restore();
  }

  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  // 二维胸像（导航头像、手机气泡、无 WebGL 版本）
  const tmp = document.createElement('canvas'); tmp.width = 224; tmp.height = 168;
  function drawBust(cv, name, o) {
    const ctx = cv.getContext('2d'), W = cv.width, H = cv.height, s = Math.min(W / 300, H / 300);
    drawFace(tmp.getContext('2d'), 224, 168, name, o);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, W / 2, H / 2 + 14 * s); ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = C.ink; ctx.lineWidth = 9;
    ctx.fillStyle = C.yel; ctx.beginPath(); [[-4, -108], [-22, -138], [6, -136], [-4, -160], [40, -126], [14, -128], [24, -106]].forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
    [-1, 1].forEach(k => { ctx.fillStyle = C.red; rr(ctx, k * 126 - 14, -56, 28, 62, 10); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(-122, -92); ctx.quadraticCurveTo(-122, -108, -104, -108); ctx.lineTo(104, -108); ctx.quadraticCurveTo(122, -108, 122, -92); ctx.lineTo(112, 122); ctx.lineTo(-112, 122); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.ink; rr(ctx, -106, -92, 212, 160, 24); ctx.fill();
    ctx.save(); rr(ctx, -96, -82, 192, 140, 18); ctx.clip(); ctx.drawImage(tmp, -96, -84, 192, 144); ctx.restore();
    ctx.fillStyle = C.red; rr(ctx, -124, 74, 248, 34, 14); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, 92); ctx.lineTo(128, 124); ctx.lineTo(104, 138); ctx.lineTo(48, 110); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  window.MANGA = { C, EXPR, drawFace, drawBust };
})();
