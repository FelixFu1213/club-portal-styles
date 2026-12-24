/* 首屏地球：真正的球面投影。行星表面一次性画进 4096×2048 贴图（噪声喷溅大陆 + A 通道云层），每帧只做两次采样。 */
window.Globe = function (canvas, small) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const mk = f => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; };
  const N = `precision highp float;varying vec2 v;
  float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fb(vec3 p){return n3(p)*.52+n3(p*2.03+7.)*.27+n3(p*4.1+3.)*.14+n3(p*8.3)*.07;}`;
  const TW = small ? 2048 : 4096, TH = TW / 2;
  const paint = mk(N + `
  float cap(vec3 P,vec3 c,float r){return smoothstep(r+.004,r-.004,distance(P,normalize(c)));}
  void main(){float lo=(v.x-.5)*6.2831853,la=(v.y-.5)*3.14159265;vec3 P0=vec3(cos(la)*sin(lo),sin(la),cos(la)*cos(lo));
    // 喷溅：大团撕裂 + 细颗粒，强弱按区域变化
    float zone=smoothstep(.36,.66,n3(P0*3.1+4.));
    vec3 b=vec3(n3(P0*95.),n3(P0*95.+31.),n3(P0*95.+57.))*.65+vec3(n3(P0*210.+9.),n3(P0*210.+3.),n3(P0*210.+71.))*.35-.5;
    vec2 cel=floor(v*vec2(${TW}.,${TH}.)*.8);vec3 g=vec3(h1(cel),h1(cel+17.),h1(cel+43.))-.5;
    b=b*.8+(vec3(n3(P0*42.+5.),n3(P0*42.+81.),n3(P0*42.+17.))-.5)*.55;vec3 P=P0+b*(.03+.26*zone)+g*g*g*(.08+.16*zone);
    float e=fb(P*1.55+vec3(2.3,.4,1.1)),n2=fb(P*2.1+11.),n4=fb(P*1.3+23.),n5=fb(P*2.6+41.);
    vec3 sea=mix(vec3(.275,.588,.745),vec3(.365,.655,.765),smoothstep(.35,.7,n2));sea=mix(sea,vec3(.25,.53,.70),smoothstep(.56,.62,n5));
    vec3 land=mix(vec3(.66,.785,.46),vec3(.875,.855,.52),smoothstep(.45,.56,n2));land=mix(land,vec3(.50,.68,.50),smoothstep(.53,.56,n5));land=mix(land,vec3(.945,.80,.56),smoothstep(.56,.59,n4));land=mix(land,vec3(.42,.655,.63),smoothstep(.57,.6,1.-n4));
    e-=.15*smoothstep(.66,.12,distance(P0,normalize(vec3(-.20,.46,.86))))+.07*smoothstep(.42,.08,distance(P0,normalize(vec3(.80,.22,.56))))-.12*smoothstep(.5,.1,distance(P0,normalize(vec3(.42,.52,.76))))-.10*smoothstep(.34,.08,distance(P0,normalize(vec3(-.74,.36,.56))));e+=.045*P0.x+.05*smoothstep(.3,.9,-P0.y)*P0.x;float L=smoothstep(.482,.488,e);vec3 c=mix(sea,land,L);
    c=mix(c,vec3(.50,.73,.70),(1.-L)*smoothstep(.44,.475,e)*.55);
    // 半透明大圆斑
    c=mix(c,vec3(.83,.87,.67),.62*cap(P0+b*.004,vec3(.06,.26,1.),.17)*(.45+.55*L));c=mix(c,vec3(.80,.86,.68),.55*cap(P0+b*.004,vec3(.30,.10,1.),.19));c=mix(c,vec3(.84,.90,.82),.6*cap(P0+b*.004,vec3(.86,.36,.62),.16));c=mix(c,vec3(.90,.84,.66),.5*cap(P0+b*.004,vec3(.3,-.42,1.),.2));c=mix(c,vec3(.80,.87,.72),.5*cap(P0+b*.004,vec3(-.62,-.2,1.),.13));c=mix(c,vec3(.78,.88,.85),.5*cap(P0,vec3(-.3,-.62,1.),.2));
    // 冰原与晨雾
    float ice=smoothstep(.60,.66,n3(P*3.1+61.)*.62+dot(P0,normalize(vec3(-.62,.70,.30)))*.42-.055);c=mix(c,vec3(.85,.91,.90),ice*.82);
    float w=smoothstep(.60,.80,fb(vec3(P.x*1.5,P.y*4.6,P.z*1.5)+77.))*.7;
    gl_FragColor=vec4(c,w);}`);
  const main = mk(N.replace('precision highp float;', 'precision highp float;uniform sampler2D T;uniform vec2 R,C;uniform float r,S,t,far;uniform mat3 M,K;') + `
  vec2 ll(vec3 P){return vec2(atan(P.x,P.z)/6.2831853+.5,asin(clamp(P.y,-1.,1.))/3.14159265+.5);}
  void main(){vec2 p=vec2(v.x,1.-v.y)*R/S;vec2 q=(p-C)/r;q.y=-q.y;float d=length(q);
    if(d>1.012){gl_FragColor=vec4(0.);return;}
    float z=sqrt(max(0.,1.-min(d*d,1.)));vec3 n=vec3(q,z);
    vec4 a=texture2D(T,ll(M*n)),k=texture2D(T,ll(K*n)),s=texture2D(T,ll(K*normalize(n+vec3(-.018,.03,0.))));
    float g=h1(floor(p*1.02)),g2=h1(floor(p*1.02)+9.);
    vec3 c=a.rgb;c*=1.-.16*s.a;c=mix(c,vec3(.93,.96,.97),k.a*.42);
    // 体积：受光面在左上，明暗交界用颗粒打散
    float li=dot(n,normalize(vec3(-.42,.62,.66)));float sd=smoothstep(.62,-.28,li+(g-.5)*.34);c=mix(c,c*vec3(.44,.55,.86),sd*.55);
    c=mix(c,vec3(.96,.98,.90),smoothstep(.86,1.,li+(g2-.5)*.2)*.16);
    float rim=pow(1.-z,3.2);c=mix(c,vec3(.80,.90,.96),rim*.34*smoothstep(-.3,.5,li));
    c*=1.-.09*step(.955,g);c+=(g2-.5)*.022;
    float al=smoothstep(1.,1.-1.6/r,d);
    float halo=(1.-al)*smoothstep(1.012,1.,d)*.35;
    gl_FragColor=vec4(c*al+vec3(.62,.80,1.)*halo,al+halo);}`);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TW, TH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
  gl.viewport(0, 0, TW, TH); gl.useProgram(paint); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const ex = gl.getExtension('EXT_texture_filter_anisotropic'); if (ex) gl.texParameterf(gl.TEXTURE_2D, ex.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  gl.useProgram(main); const U = {}; for (const n of ['R', 'C', 'r', 'S', 'M', 'K']) U[n] = gl.getUniformLocation(main, n);
  const rot = (yaw, pit) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pit), d = Math.sin(pit); return [a, 0, -b, b * d, c, a * d, b * c, -d, a * c]; };
  return {
    size(w, h, S) { canvas.width = Math.round(w * S); canvas.height = Math.round(h * S); this.S = S; gl.viewport(0, 0, canvas.width, canvas.height); },
    draw(cx, cy, r, yaw, pit, cy2) { // CSS 像素
      gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform1f(U.S, this.S); gl.uniform2f(U.C, cx, cy); gl.uniform1f(U.r, r);
      gl.uniformMatrix3fv(U.M, false, rot(yaw, pit)); gl.uniformMatrix3fv(U.K, false, rot(yaw * 1.8 + cy2, pit * 1.25)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};
