/* 绘画引擎：Canvas2D 画矢量形状 → GPU 一次性烘焙成「喷枪颗粒」插画 → 贴回普通 canvas，由合成器滚动。
   每个物体带一个 ID 色；着色器按噪声把采样点随机推开，明暗交界被打散成喷溅颗粒，但不会越过物体轮廓。 */
(function () {
  const A = (window.ART = {});
  A.rng = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const TAU = Math.PI * 2;

  /* ---------- 路径 ---------- */
  A.poly = pts => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); return p; };
  A.curve = (pts, closed = true, t = 0.5, p = new Path2D()) => { // Catmull-Rom
    const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = t / 5.2;
      p.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]);
    }
    if (closed) p.closePath(); return p;
  };
  A.ell = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
  A.rr = (x, y, w, h, r = 0) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  A.wob = (x, y, rx, ry, seed = 1, jit = .25, n = 9, rot = 0) => { const r = A.rng(seed), pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = 1 - jit / 2 + r() * jit; const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k; pts.push([x + px * Math.cos(rot) - py * Math.sin(rot), y + px * Math.sin(rot) + py * Math.cos(rot)]); } return A.curve(pts, true, .95); };
  A.ridge = (pts, bottom) => { const p = A.curve(pts, false, .9); p.lineTo(pts[pts.length - 1][0], bottom); p.lineTo(pts[0][0], bottom); p.closePath(); return p; };
  A.svg = d => new Path2D(d);
  A.move = (p, x, y, s = 1, r = 0, sy = s) => { const q = new Path2D(); q.addPath(p, new DOMMatrix().translate(x, y).rotate(r).scale(s, sy)); return q; };

  /* ---------- 画师 ---------- */
  class Painter {
    constructor(W, H, S) {
      this.W = W; this.H = H; this.S = S;
      const mk = () => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * S)); c.height = Math.max(1, Math.round(H * S)); const x = c.getContext('2d'); x.scale(S, S); return x; };
      this.f = mk(); this.b = mk(); this.id = 0;
    }
    lg(x0, y0, x1, y1, ...st) { const g = this.f.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => Array.isArray(c) ? g.addColorStop(c[0], c[1]) : g.addColorStop(st.length < 2 ? 0 : i / (st.length - 1), c)); return g; }
    rg(x, y, r0, r1, ...st) { const g = this.f.createRadialGradient(x, y, r0, x, y, r1); st.forEach((c, i) => Array.isArray(c) ? g.addColorStop(c[0], c[1]) : g.addColorStop(i / (st.length - 1), c)); return g; }
    nid() { this.id++; const i = this.id * 37; return `rgb(${40 + (i * 7) % 211},${40 + (i * 13) % 199},${40 + (i * 29) % 193})`; }
    /* 物体：独立轮廓，内部可继续涂明暗 */
    obj(path, col, fn, a = 1) {
      const { f, b } = this; b.fillStyle = this.nid(); b.fill(path);
      f.save(); f.globalAlpha = a; f.fillStyle = col; f.fill(path); f.restore();
      if (fn) { f.save(); f.clip(path); fn(f, this); f.restore(); }
      return path;
    }
    line(path, col, w, cap = 'round') { for (const [c, s] of [[this.b, this.nid()], [this.f, col]]) { c.save(); c.lineCap = cap; c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = s; c.stroke(path); c.restore(); } }
    /* 涂抹：不新建轮廓，边缘会被打散 */
    dab(path, col, a = 1, blur = 0) { const f = this.f; f.save(); f.globalAlpha *= a; if (blur) f.filter = `blur(${blur * this.S}px)`; f.fillStyle = col; f.fill(path); f.restore(); }
    text(s, x, y, font, col, al = 'center') { for (const [c, k] of [[this.b, this.nid()], [this.f, col]]) { c.font = font; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = k; c.fillText(s, x, y); } }
    at(x, y, s, r, fn, sy = s) { for (const c of [this.f, this.b]) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, sy); } fn(this); this.f.restore(); this.b.restore(); }
  }
  A.Painter = Painter;

  /* ---------- 烘焙着色器 ---------- */
  let gl, prog, U, tex = [], cv;
  const FS = `precision highp float;varying vec2 v;uniform sampler2D F,B;uniform vec2 R;uniform float S,amp,cell,fine,speck,dens,guard,seed;
  float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec2 h2(vec2 p){float n=h1(p);return vec2(n,h1(p+n+3.1));}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  float bn(vec2 p){return (vn(p)*.62+vn(p*2.13+7.)*.38-.5)*2.6;}
  void main(){vec2 p=v*R/S+seed*17.;
    float m=smoothstep(.28,.72,vn(p/130.)*.7+vn(p/47.+9.)*.3);
    vec2 d=vec2(bn(p/cell),bn(p/cell+31.7))*amp*(.12+.88*m);
    vec2 cel=floor(p*1.05);vec2 h=h2(cel)*2.-1.;d+=h*abs(h.yx)*fine*(.3+.7*vn(p/70.+3.));
    vec2 o=d*S/R;vec4 i0=texture2D(B,v),c;
    if(guard<.5||distance(i0,texture2D(B,v+o))<.012)c=texture2D(F,v+o);
    else{o=h*fine*.3*S/R;c=distance(i0,texture2D(B,v+o))<.012?texture2D(F,v+o):texture2D(F,v);}
    float g=h1(floor(p*1.02)+.5);
    c.rgb*=1.-speck*step(1.-dens,g)*(.55+.45*h1(cel+9.));
    c.rgb+=c.a*(h1(cel+2.)-.5)*.022;
    gl_FragColor=c;}`;
  function initGL() {
    cv = document.createElement('canvas');
    gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) return false;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    U = n => gl.getUniformLocation(prog, n);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (let i = 0; i < 2; i++) { tex[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); const f = i ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    gl.uniform1i(U('F'), 0); gl.uniform1i(U('B'), 1);
    return true;
  }
  let ok = null;
  const DEF = { amp: 8, cell: 5, fine: 9, speck: .16, dens: .05, guard: 1, seed: 1 };
  A.bake = function (dst, W, H, S, draw, opt = {}) {
    const g = new Painter(W, H, S); draw(g, W, H);
    const w = g.f.canvas.width, h = g.f.canvas.height;
    if (ok === null) { try { ok = initGL(); } catch (e) { ok = false; } }
    dst.width = w; dst.height = h; const x = dst.getContext('2d');
    if (!ok || gl.isContextLost()) { x.drawImage(g.f.canvas, 0, 0); return dst; }
    if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g.f.canvas);
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g.b.canvas);
    gl.uniform2f(U('R'), w, h); gl.uniform1f(U('S'), S);
    const o = Object.assign({}, DEF, opt); for (const k in DEF) gl.uniform1f(U(k), o[k]);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    x.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
    g.f.canvas.width = g.b.canvas.width = 0;
    return dst;
  };
})();
