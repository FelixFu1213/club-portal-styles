/* 织机着色器：每根线都是一条真实的管状几何体，路径由「意匠图」（tDraft）决定谁在上、谁在下。 */
window.LOOM_GLSL = (function () {
const common = /* glsl */`
precision highp float; precision highp sampler2D;
uniform sampler2D tDraft, tPick, tField;
uniform vec2 uN;            // 经线数, 纬线数
uniform float uE, uSelv;    // 每束经线根数, 布边根数
uniform float uFront, uTime, uSel, uL;
uniform vec4 uRope;         // 起, 止, 过渡, 绳半径
uniform float uEnd;
uniform float uCol[6], uSurf[6], uRow[16];
const float AMP = .34;
varying vec3 vP, vN, vT;
varying vec3 vColA, vColB;
varying vec4 vI;            // ang, 沿线长度, 局部高度(ao), 高光倍率
varying vec2 vD;            // 明暗/选中倍率, 捻度

float bundle(float i){ return floor((i - uSelv) / uE); }
bool inB(float b){ return b > -.5 && b < 5.5; }
float overAt(float i, float j, out float bump){
  bump = 0.;
  if (j < 0. || j >= uN.y || i < 0. || i >= uN.x) return 0.;
  vec4 d = texelFetch(tDraft, ivec2(int(i), int(j)), 0);
  float r = d.r; bump = d.g;
  float b = bundle(i);
  if (inB(b)) {
    float k = mod(i - uSelv - b * uE, 3.);
    float s = uSurf[int(b)] * (1. - step(.5, abs(k - 1.))) * step(.5, mod(j, 9.)) * (1. - d.b);
    r = max(r, s); bump = max(bump, s * 1.5);
  }
  return r * 2. - 1.;
}
float present(float j){
  if (j < 0. || j >= uN.y) return 0.;
  return texelFetch(tPick, ivec2(int(j), 0), 0).b * smoothstep(0., 3.5, uFront - j);
}
float ropeG(float y){
  float g = smoothstep(uRope.x, uRope.x + uRope.z, y) * (1. - smoothstep(uRope.y - uRope.z, uRope.y, y));
  return max(g, .92 * smoothstep(uEnd - 1., uEnd + 7., y));
}
vec3 fieldAt(float x, float y){
  vec2 g = vec2(textureSize(tField, 0));
  vec2 uv = vec2(x / uN.x + .5, clamp(y / uL, 0., 1.));
  return texture2D(tField, (uv * (g - 1.) + .5) / g).xyz;
}
// 布面整体形变：f 为张力网位移（在外面只采样一次，邻近位置用导数外推）
vec3 macroF(float x, float y, float cloth, vec3 f){
  // 抽紧的线会把旁边的布收出细褶
  float pk = cloth * (.26 * min(abs(f.x), 5.) * sin(x * .52 + y * .16) + .24 * min(abs(f.y), 5.) * sin(y * .50 + x * .12));
  float drape = .75 * sin(x * .055 + uTime * .33 + y * .02) * sin(y * .047 - uTime * .21) + .35 * sin(x * .13 - y * .06 + uTime * .5);
  return vec3(x + f.x, -(y + f.y), f.z + pk + drape);
}
`;

const warpPath = /* glsl */`
float ropeCx(float b){ return uSelv + (b + .5) * uE - .5 - (uN.x - 1.) * .5; }
// h/bump/pres/field 已知时，纯算术求路径
vec3 path(float i, float x0, float b, float y, float h, float bump, float pres, vec3 f, out float g){
  g = b > -.5 && b < 5.5 ? ropeG(y) : 0.;
  float z = AMP * h + bump * .55;
  float d = max(0., y - uFront);       // 未织入的经线张开梭口：单双数分两层
  float shed = (mod(i, 2.) * 2. - 1.) * min(d * .16, 3.2) * (1. - g) * smoothstep(0., 6., uRope.x - y + 1000. * step(uRope.y, y));
  if (g <= 0.) return macroF(x0, y, pres, f) + vec3(0., 0., z + shed);
  float k = i - uSelv - b * uE, cx = ropeCx(b);
  float R = uRope.w * (1. - .35 * smoothstep(uEnd - 1., uEnd + 30., y));
  float a = 3.14159 - 6.28318 * (k + .5) / uE + (y - uRope.x) * .30 * mix(1., .55, step(uEnd - 2., y));
  vec3 M0 = macroF(x0, y, pres, f), M1 = macroF(cx, y, 0., f); M1.x += x0 - cx; vec3 P = mix(M0, M1, g);
  return P + vec3((cx + R * cos(a) - x0) * g, 0., mix(z, R * sin(a), g) + shed);
}
`;

const warpV = /* glsl */`
attribute float aI;         // 实例：第几根经线
uniform float uY0, uYspan;
uniform vec3 uCA[8], uCB[8];
uniform float uThin; uniform vec3 uWC[8];
${common}${warpPath}
void main(){
  float i = aI, y = uY0 + position.y * uYspan;
  float yMax = uEnd + 34. + 5. * fract(sin(i * 12.9898) * 43758.5);
  float b = bundle(i); bool ok = inB(b);
  if (!ok) yMax = uEnd - 1.4;
  float cut = step(yMax, y); y = min(y, yMax);
  float x0 = i - (uN.x - 1.) * .5, j = floor(y), ff = y - j, sm = ff * ff * (3. - 2. * ff), ds = 6. * ff * (1. - ff);
  float b0, b1; float h0 = overAt(i, j, b0), h1 = overAt(i, j + 1., b1), p0 = present(j), p1 = present(j + 1.);
  h0 *= p0; h1 *= p1; b0 *= p0; b1 *= p1;
  float hh = mix(h0, h1, sm), bm = mix(b0, b1, sm), pres = mix(p0, p1, sm), dh = (h1 - h0) * ds, db = (b1 - b0) * ds;
  float gx = ok ? mix(x0, ropeCx(b), smoothstep(0., .8, ropeG(y))) : x0;
  vec3 F = fieldAt(gx, y), Fy = (fieldAt(gx, y + 1.2) - F) / 1.2, Fd = fieldAt(x0 - 3.5, y - 3.5);
  float g, g2; const float e = .34;
  vec3 P = path(i, x0, b, y, hh, bm, pres, F, g);
  vec3 P0 = path(i, x0, b, y - e, hh - dh * e, bm - db * e, pres, F - Fy * e, g2), P1 = path(i, x0, b, y + e, hh + dh * e, bm + db * e, pres, F + Fy * e, g2);
  float h = mix(hh, 0., g), lit = max(max(b0, b1), max(1. - pres, g));
  float dye = smoothstep(.15, .5, lit);
  vec3 T = normalize(P1 - P0 + vec3(0., -1e-4, 0.));
  float dz = (F.z + Fy.z * -3.5 - Fd.z) / 3.5;
  vec3 N = normalize(cross(vec3(1., 0., dz), T)); if (N.z < 0.) N = -N;
  vec3 S = normalize(cross(N, T)); if (S.x < 0.) S = -S;
  float pr = ff < .5 ? p0 : p1;
  float rx = mix(.36, mix(.40, .60, smoothstep(-.4, .8, h)), pr), rz = mix(.36, .38, pr);
  rx = mix(rx, .58, g); rz = mix(rz, .56, g);
  rx *= uThin; rz *= uThin;
  rx *= 1. - cut; rz *= 1. - cut;
  float a = position.x * mix(1.75, 2.0, g);
  P += S * rx * sin(a) + N * rz * cos(a);
  vN = normalize(S * sin(a) / rx + N * cos(a) / rz + 1e-5);
  vT = T; vP = P;
  int ci = ok ? int(b) : 6;
  vec4 pk = y > 0. && y < uN.y - 1. ? texelFetch(tPick, ivec2(int(y + .5), 0), 0) : vec4(0.); vec3 bindC = uWC[int(pk.r * 255. + .5)] * .62; vColA = mix(bindC, uCA[ci], dye); vColB = mix(bindC, uCB[ci], dye); // 地纹里的接结点染成茄色，颜色只在有关联时翻到正面
  float ao = mix(mix(.75, .55 + .45 * smoothstep(-1., .8, h), pr), 1., g);
  if (g > 0.) { // 绳股背面更暗
    float cxz = macroF(gx, y, 0., F).z; ao = mix(ao, smoothstep(-uRope.w * .9, uRope.w * .75, P.z - cxz) * .9 + .1, g);
  }
  ao *= mix(1., .5, step(.5, mod(i + 1., 2.)) * (1. - pr) * (1. - g) * step(uFront, y));
  ao *= 1. - .55 * smoothstep(.4, 3., Fd.z - F.z);
  float act = ok ? uCol[int(b)] : 0.;
  float dim = mix(1., mix(.24, 1.2, act), uSel);
  vD = vec2(dim, 1.);
  vI = vec4(a / 1.75, y + i * .37, ao, mix(1., 1.25, act * uSel));
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
}`;

const weftV = /* glsl */`
attribute float aI;         // 实例：第几根纬线
uniform vec3 uWC[8];
${common}
vec3 path(float x, float j, float h, float pr, vec3 f){
  vec3 P = macroF(x, j, 1., f); P.y -= (1. - pr) * 5.; P.z -= AMP * h * pr; return P;
}
void main(){
  float j = aI;
  vec4 pk = (j < 0. || j >= uN.y) ? vec4(0.) : texelFetch(tPick, ivec2(int(j), 0), 0);
  float half_ = uN.x * .5 + .1;
  float ins = clamp((uFront - j + 5.) / 5., 0., 1.);          // 投梭进度
  float gPr = smoothstep(0., 3.5, uFront - j);
  float dir = mod(j, 2.) * 2. - 1.;
  float x = position.y * half_;
  x = dir > 0. ? min(x, -half_ + 2. * half_ * ins) : max(x, half_ - 2. * half_ * ins);
  float xi = x + (uN.x - 1.) * .5, i = floor(xi), ff = xi - i, sm = ff * ff * (3. - 2. * ff), bb;
  float h0 = overAt(i, j, bb), h1 = overAt(i + 1., j, bb), ho = mix(h0, h1, sm), dh = (h1 - h0) * 6. * ff * (1. - ff);
  vec3 F = fieldAt(x, j), Fx = (fieldAt(x + 1.2, j) - F) / 1.2, Fd = fieldAt(x - 3.5, j - 3.5); const float e = .34;
  vec3 P = path(x, j, ho, gPr, F), P0 = path(x - e, j, ho - dh * e, gPr, F - Fx * e), P1 = path(x + e, j, ho + dh * e, gPr, F + Fx * e);
  float h = -ho;
  vec3 T = normalize(P1 - P0 + vec3(1e-4, 0., 0.));
  float dz = (F.z - Fx.z * 3.5 - Fd.z) / 3.5;
  vec3 N = normalize(cross(T, vec3(0., 1., -dz))); if (N.z < 0.) N = -N;
  vec3 S = normalize(cross(N, T)); if (S.y < 0.) S = -S;
  float kind = floor(pk.r * 255. + .5), row = floor(pk.g * 255. + .5) - 1.;
  float show = step(.5, pk.b) * step(.002, ins);
  float rx = mix(.40, .58, smoothstep(-.4, .8, h)) * show, rz = .37 * show;
  float a = position.x * 1.75;
  P += S * rx * sin(a) + N * rz * cos(a);
  vN = normalize(S * sin(a) / max(rx, .01) + N * cos(a) / max(rz, .01) + 1e-5);
  vT = T; vP = P;
  vColA = uWC[int(kind)]; vColB = vColA;
  if (kind == 6.) { vColA = uWC[3]; vColB = uWC[1]; }
  float ao = .50 + .50 * smoothstep(-1., .8, h);
  ao *= 1. - .55 * smoothstep(.4, 3., Fd.z - F.z);
  float act = row >= 0. ? uRow[int(row)] : 0.;
  vD = vec2(mix(1., mix(.36, 1.06, act), uSel), 1.);
  vI = vec4(a / 1.75, x + j * .53, ao, mix(1., 1.2, act * uSel));
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
}`;

/* 从布边伸到正文标题下面的那一截线头：两股合捻 */
const tailV = /* glsl */`
attribute vec4 aA;   // 布边 x, 布边 y(纬), 目标 x, 目标 y(世界)
attribute vec2 aC;   // 正文右端的过渡点（世界）
attribute vec4 aB;   // 股序号, 行号, 张力, 长出比例
${common}
uniform vec3 uWC[8];
vec3 path(float t){
  float x0 = aA.x, y0 = aA.y;
  vec3 f = fieldAt(x0, y0);
  vec3 A = vec3(x0 + f.x, -(y0 + f.y), f.z);
  vec3 B = vec3(aA.z + f.x * .8, aA.w, .4);
  float tm = (aC.x - x0) / (aA.z - x0), u = clamp((t - tm) / (1. - tm), 0., 1.), e = smoothstep(0., tm, t);
  vec3 P = vec3(mix(A.x, B.x, t), mix(A.y, mix(aC.y, aA.w, u), e), mix(A.z, B.z, e));
  float slack = (1. - aB.z);
  P.y += slack * (-.4 * sin(3.14159 * t) + .12 * sin(t * 13. + uTime * .9 + aB.y) * t);
  P.z += slack * .8 * sin(t * 9. - uTime * .7 + aB.y * 2.);
  float a = t * abs(aA.z - aA.x) * 1.35 + aB.x * 3.14159;
  P += vec3(0., cos(a), sin(a)) * .27;
  return P;
}
void main(){
  float t = min(position.y, aB.w);
  vec3 P = path(t), P0 = path(t - .002), P1 = path(t + .002);
  vec3 T = normalize(P1 - P0);
  vec3 N = normalize(vec3(0., 0., 1.) - T * T.z), S = normalize(cross(N, T));
  float a = position.x * 1.9, r = .33 * step(.01, aB.w) * (1. - step(aB.w, position.y - .0001));
  P += (S * sin(a) + N * cos(a)) * r;
  vN = S * sin(a) + N * cos(a); vT = T; vP = P;
  int row = int(aB.y);
  float act = uRow[row];
  vColA = uWC[1]; vColB = uWC[1];
  float aa = t * abs(aA.z - aA.x) * 1.35 + aB.x * 3.14159;
  vD = vec2(mix(1., mix(.45, 1.15, act), uSel), 1.);
  vI = vec4(a / 1.9, t * abs(aA.z - aA.x) * 1.0, .62 + .38 * sin(aa), 1.);
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.);
}`;

const frag = /* glsl */`
precision highp float;
uniform vec3 uCam, uLight, uFog;
uniform vec2 uFogR;
uniform float uDetail; uniform vec4 uShut;
varying vec3 vP, vN, vT, vColA, vColB;
varying vec4 vI; varying vec2 vD;
uniform sampler2D tFib;
void main(){
  vec3 N = normalize(vN), T = normalize(vT), B = normalize(cross(N, T));
  float ang = vI.x, s = vI.y;
  // 捻度：两股合一，斜纹沿线爬升
  float tw = s * .78 + ang * .62;
  float fw = fwidth(tw);
  float det = uDetail * (1. - smoothstep(.16, .5, fw));
  float ph = fract(tw), tri = abs(ph - .5) * 2.;
  float groove = 1. - smoothstep(.0, .42, 1. - tri);
  float slope = (ph - .5) * 2.;
  vec3 perp = normalize(B * .62 + T * .5);
  N = normalize(N + perp * slope * .62 * det);
  // 单纤维
  float fz = texture2D(tFib, vec2(tw * .5, (s * .5 - ang * .3) / 32.)).r - .5;
  float f2 = 1. - smoothstep(.02, .09, fw);
  vec3 Tf = normalize(T - B * (.55 + fz * .35 * f2) * mix(.35, 1., det));
  vec3 alb = mix(vColA, vColB, smoothstep(.44, .56, abs(fract(tw * .5) - .5) * 2.) );
  alb *= 1. + fz * .28 * f2;
  vec3 V = normalize(uCam - vP), L = normalize(uLight), H = normalize(L + V);
  float nl = dot(N, L), tl = dot(Tf, L), th = dot(Tf, H);
  float wrap = clamp((nl + .35) / 1.35, 0., 1.);
  float diff = wrap * (.35 + .65 * sqrt(max(0., 1. - tl * tl)));
  float sh = sqrt(max(0., 1. - th * th));
  float sp1 = pow(sh, 130.) * smoothstep(0., .5, nl), sp2 = pow(sh, 22.) * wrap;
  float edge = pow(max(0., cos(ang * 1.45)), .55);
  vec3 gr = mix(vec3(1.), alb * .55 + .12, groove * det * .9);   // 缝里透出丝线本色，不是死黑
  float ao = vI.z * mix(.26, 1., edge);
  vec2 sd = (vP.xy - uShut.xy - vec2(1.6, -2.2)) / vec2(10.5, 2.6); ao *= 1. - .62 * uShut.w * exp(-dot(sd, sd) * 1.6);
  float rim = pow(1. - max(0., dot(N, V)), 3.) * .22;
  vec3 warm = normalize(alb + .02) ; vec3 c = alb * (diff * 1.42 + .16);
  c += alb * mix(vec3(1.), warm * 1.5, .4) * sp2 * .95 * vI.w;
  c += mix(alb * 1.6, vec3(1., .92, .82), .34 + .22 * dot(alb, vec3(.33))) * sp1 * (.62 + fz * .9 * f2) * vI.w;
  c += alb * rim * vec3(.9, .8, 1.2);
  c *= ao * gr * vD.x;
  float fog = smoothstep(uFogR.x, uFogR.y, length(uCam - vP));
  c = mix(c, uFog, fog);
  c = c / (1. + max(0., max(c.r, max(c.g, c.b)) - .82) * .75);
  c = clamp(c, 0., 1.); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)), 1.);
}`;
return { warpV, weftV, tailV, frag };
})();
