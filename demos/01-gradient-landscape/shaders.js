/* 梯度山水 · 着色器
   1. HEIGHT：损失曲面 L(x,z)：主峰、群峰、一条"龙脉"、沿坡面的侵蚀沟壑
   2. NORMAL：法线 / 凹凸
   3. STROKE：皴 = 沿 -∇L 做线积分卷积（LIC）。每一笔都是一条梯度流线
   4. SCENE ：输出 (墨量, 视距, 朱砂, 可见度)
   5. PAPER ：勾线、渗化、纸纹、留白、墨漫成拓 */
window.GL_SRC = (function () {
const NOISE = `
uniform sampler2D tN;
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture2D(tN,(i+f+.5)/256.).r; }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/.9375; }
`;
const QUAD_VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

const HEIGHT = (NP, NS) => `
precision highp float; precision highp int;
varying vec2 vUv;
uniform float uHS; uniform vec4 uPk[${NP}]; uniform vec3 uPath[${NS}];
uint uh(uvec2 v){ v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return v.x^(v.y<<1); }
vec2 h2(vec2 p){ uvec2 u=uvec2(ivec2(floor(p))+4096); return vec2(float(uh(u)>>8),float(uh(u+977u)>>8))/16777216.; }
float vns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h2(i).x,h2(i+vec2(1,0)).x,f.x),mix(h2(i+vec2(0,1)).x,h2(i+vec2(1,1)).x,f.x),f.y); }
float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vns(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
// 最近的龙脉点：x=距离 y=脉高；z=同一 z 处的脉高（云的基准）
vec3 vein(vec2 p){
  float bd=1e9,by=0.,ez=uPath[0].y;
  if(p.y>uPath[${NS - 1}].z) ez=uPath[${NS - 1}].y;
  for(int i=0;i<${NS - 1};i++){
    vec3 a=uPath[i],b=uPath[i+1]; vec2 ab=b.xz-a.xz; float t=clamp(dot(p-a.xz,ab)/dot(ab,ab),0.,1.);
    float d=length(p-a.xz-ab*t); if(d<bd){bd=d;by=mix(a.y,b.y,t);}
    if(p.y>=a.z&&p.y<b.z) ez=mix(a.y,b.y,(p.y-a.z)/(b.z-a.z));
  } return vec3(bd,by,ez); }
float base(vec2 p,vec3 v){
  float E=v.z;
  float h=E-mix(8.2,4.6,smoothstep(-24.,8.,p.y))+(fb(p*.13)-.5)*3.4; h=smax(h,-.22+(fb(p*.3)-.5)*.1,.8);
  vec2 w=vec2(fb(p*.42+9.),fb(p*.42+31.))-.5, w2=vec2(vns(p*1.35+3.),vns(p*1.35+71.))-.5;
  for(int i=0;i<${NP};i++){
    vec4 k=uPk[i]; vec2 q=(p-k.xy)+w*k.z*1.5+w2*k.z*.34;
    float d=length(q*vec2(1.,.86))/k.z; if(d>4.) continue;
    float f=1./(1.+pow(d,3.4)); f=(f-.0089)/.9911;
    h=smax(h,mix(min(h,k.w),k.w+(w2.x)*.7,f),.35);
  }
  float dd=max(0.,v.x-.45);
  float sp=v.y-.95*pow(dd,1.5)*(.55+.95*fb(p*.55+50.));
  return smax(h,sp,.35);
}
vec3 ero(vec2 p,vec2 dir){
  vec2 ip=floor(p),fp=fract(p); vec3 va=vec3(0); float wt=0.;
  for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){ vec2 o=vec2(i,j); vec2 pp=fp+o-h2(ip-o)*.7; float w=exp(-dot(pp,pp)*2.); wt+=w; float m=dot(pp,dir)*6.2831; va+=vec3(cos(m),-sin(m)*dir)*w; }
  return va/wt; }
void main(){
  vec2 p=(vUv*2.-1.)*uHS; vec3 v=vein(p); float e=.22;
  float h0=base(p,v);
  vec2 g=vec2(base(p+vec2(e,0),vein(p+vec2(e,0)))-h0,base(p+vec2(0,e),vein(p+vec2(0,e)))-h0)/e;
  float sl=length(g); float amp=.10+.30*min(sl,4.); vec2 gd=g/(sl+.25);
  float f=.62,a=.62; vec3 acc=vec3(0);
  for(int o=0;o<5;o++){ vec2 q=gd+acc.yz*.42; vec2 dir=vec2(-q.y,q.x)*1.15; vec3 r=ero(p*f+float(o)*17.,dir); acc+=r*a*vec3(1.,f,f); f*=1.95; a*=.52; }
  float land=smoothstep(-.3,.5,h0);
  float h=h0+acc.x*amp*land+(vns(p*3.1)-.5)*.16*land;
  // 龙脉上的浅槽：让真实的梯度下降有路可走
  float gr=v.y+.24*pow(v.x/.62,2.);
  h=mix(gr,h,smoothstep(.42,1.35,v.x));
  float le=length(p-uPath[${NS - 1}].xz); h=mix(-.42+.012*le*le,h,smoothstep(1.,5.,le));
  gl_FragColor=vec4(h,v.z,v.x,1.);
}`;

const NORMAL = `
precision highp float; varying vec2 vUv; uniform sampler2D tH; uniform float uHN,uTx;
float H(ivec2 c){ return texelFetch(tH,clamp(c,ivec2(0),ivec2(int(uHN)-1)),0).r; }
float B(vec2 u){ vec2 x=u*uHN-.5; ivec2 i=ivec2(floor(x)); vec2 f=x-vec2(i); vec4 wx=vec4((1.-f.x)*(1.-f.x)*(1.-f.x),3.*f.x*f.x*f.x-6.*f.x*f.x+4.,-3.*f.x*f.x*f.x+3.*f.x*f.x+3.*f.x+1.,f.x*f.x*f.x)/6., wy=vec4((1.-f.y)*(1.-f.y)*(1.-f.y),3.*f.y*f.y*f.y-6.*f.y*f.y+4.,-3.*f.y*f.y*f.y+3.*f.y*f.y+3.*f.y+1.,f.y*f.y*f.y)/6.;
  float s=0.; for(int a=0;a<4;a++)for(int b=0;b<4;b++) s+=H(i+ivec2(a-1,b-1))*wx[a]*wy[b]; return s; }
void main(){ float e=1./uHN; float c=B(vUv),l=B(vUv-vec2(e,0)),r=B(vUv+vec2(e,0)),d=B(vUv-vec2(0,e)),u=B(vUv+vec2(0,e));
  float e3=e*3.5; float av=(B(vUv+vec2(e3,0))+B(vUv-vec2(e3,0))+B(vUv+vec2(0,e3))+B(vUv-vec2(0,e3)))*.25;
  vec2 g=vec2(r-l,u-d)/(2.*uTx); float sl=length(g);
  gl_FragColor=vec4(g,(av-c)/(.25+.30*sl),c); }`;

const STROKE = `
precision highp float; varying vec2 vUv; uniform sampler2D tG; uniform float uLN,uHS; ${NOISE}
float src(vec2 u,float s){ return texture2D(tN,u*uLN/(256.*s)).g; }
float lic(vec2 u,float s,int n,float st){ float a=0.,w=0.; 
  for(int k=0;k<2;k++){ vec2 q=u; float sg=k==0?1.:-1.;
    for(int i=0;i<40;i++){ if(i>=n) break; vec2 g=texture2D(tG,q).xy; float l=length(g); vec2 d=g/(l+.12); q+=d*sg*st/uLN; float ww=1.-float(i)/float(n); a+=src(q,s)*ww; w+=ww; } }
  return a/w; }
void main(){
  float jit=vn(vUv*uLN*.05);
  float a=lic(vUv,1.6,int(mix(12.,34.,jit)),1.5), b=lic(vUv+.13,4.6,32,3.2);
  a=(a-.5)*3.4+.5; b=(b-.5)*2.5+.5;
  vec4 g=texture2D(tG,vUv); vec2 w=(vUv*2.-1.)*uHS;
  gl_FragColor=vec4(clamp(a,0.,1.),clamp(b,0.,1.),clamp(.5+g.z*.9,0.,1.),clamp(.5+.5*((fbm(w*.23+11.)-.5)*.75+(fbm(w*.55+g.w*vec2(.22,.31)+5.)-.5)*.62),0.,1.)); }`;

const MIST = `
uniform float uT; uniform vec3 uCam;
// 云：脉高之下即是留白
float visAt(vec3 w,float E){
  float n=fbm(w.xz*.17+vec2(uT*.018,-uT*.006)), n2=vn(w.xz*.62-vec2(uT*.03,0.));
  float lake=smoothstep(8.,17.,w.z);
  float up=smoothstep(4.,-26.,w.z); float lv=mix(E-1.9-3.4*up,-1.6,lake)+(n-.5)*(3.2+1.6*up)+(n2-.5)*.7;
  return smoothstep(lv-.15,lv+mix(2.4+1.3*up,1.2,lake),w.y); }
float farK(float d){ return mix(1.,.2,smoothstep(13.,72.,d)); }
`;

const TERRAIN_VS = `attribute float aE; varying vec3 vW; varying float vM,vD; varying vec2 vU; uniform float uHS; ${NOISE} ${MIST}
void main(){ vW=position; vM=visAt(position,aE); vU=position.xz/(2.*uHS)+.5; vec4 m=viewMatrix*vec4(position,1.); vD=length(m.xyz); gl_Position=projectionMatrix*m; }`;
const TERRAIN_FS = `
precision highp float; varying vec3 vW; varying float vM,vD; varying vec2 vU;
uniform sampler2D tG,tL; uniform vec4 uProbe; uniform vec3 uDot; ${NOISE} ${MIST}
void main(){
  vec4 G=texture2D(tG,vU); vec4 L=texture2D(tL,vU);
  vec3 N=normalize(vec3(-G.x,1.,-G.y)); vec3 V=normalize(uCam-vW);
  float sl=length(G.xy), conc=(L.b-.5)*2.;
  float vis=vM;
  if(vW.y<.012){ // 水：只画几笔水纹，别的都空着
    float q=vW.z*2.1+(vn(vW.xz*vec2(.55,.9)+uT*.05)-.5)*3.; float fw=fwidth(q);
    float ln=smoothstep(.10+fw,.02,abs(fract(q)-.5))*smoothstep(.52,.7,vn(vW.xz*vec2(.35,1.4)+vec2(uT*.06,3.)));
    float r=length(vW.xz-uDot.xz); float rq=r*1.5-uT*.32; float ring=smoothstep(.055+fwidth(rq),.0,abs(fract(rq)-.5))*exp(-r*.21)*smoothstep(.35,.0,uDot.y)*smoothstep(.2,.8,r);
    gl_FragColor=vec4((ln*.42*exp(-vD*.012)+ring*.74),vD,0.,.0); return; }
  // 阴阳向背
  float lit=dot(N,normalize(vec3(-.62,.55,.42)));
  float tone=.56-.62*lit+.62*conc+.16*smoothstep(.5,3.,sl)+(L.a-.5)*2.;
  float top=smoothstep(.80,.97,N.y); tone-=top*.22;
  tone=clamp(tone,.0,1.);
  // 皴：以笔触疏密成调，不以灰度成调。近用细笔，远用粗笔
  float k=smoothstep(14.,36.,vD); float br=vn(vec2(vW.x*2.3,vW.z*2.3)+vW.y);
  float li=mix(L.r*.55+L.g*.45,L.g*.8+L.r*.2,k), aa=mix(.035,.10,k);
  float th=1.-tone; 
  float mass=smoothstep(th-aa,th+aa,li*(.84+.30*br));                       // 斧劈：大块浓墨
  float hair=smoothstep(.66-.36*tone,.72-.36*tone+.12*k,mix(L.r,L.g,k*.7)); // 披麻：细长线
  hair*=smoothstep(.12,.5,sl)*(.45+.75*br);
  float wash=(.012+.03*k+tone*tone*.30)*(.5+.9*vn(vW.xz*.9+vW.y*.3))*smoothstep(.1,.6,sl);
  float ink=wash+hair*(.34+.52*tone)*(1.-mass)+mass*(.62+.50*tone);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),5.); ink+=rim*.35;
  // 岸边一线重墨
  ink+=smoothstep(.22,.03,vW.y)*.5*smoothstep(.35,.6,vn(vW.xz*1.7));
  // 探针：把画还原成等高线
  float pd=distance(vW.xz,uProbe.xz)/2.6; float pm=uProbe.w*smoothstep(1.,.82,pd+(vn(vW.xz*3.)-.5)*.12);
  if(pm>.001){ float c=vW.y*3.2; float fw=fwidth(c); float iso=smoothstep(fw*1.5,fw*.4,abs(fract(c-.5)-.5)); float c5=c*.2; float f5=fwidth(c5); float iso5=smoothstep(f5*2.6,f5*.9,abs(fract(c5-.5)-.5)); iso*=smoothstep(1.2,.4,fw); ink=mix(ink,max(iso*.75,iso5*1.15)+.04,pm); vis=mix(vis,1.,pm*.9); }
  float fk=farK(vD);
  gl_FragColor=vec4(ink*vis*fk*1.12,vD,0.,vis*fk);
}`;

const TREE_VS = `
attribute vec4 aP; attribute vec4 aQ; // pos,size | cell,E,flip,ink
varying vec2 vC; varying float vI,vD,vV; ${NOISE} ${MIST}
void main(){ vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  vec3 w=aP.xyz+r*position.x*aP.w*aQ.z+vec3(0,1,0)*(position.y+.44)*aP.w;
  w.x+=sin(uT*.8+aP.x*3.)*.018*aP.w*(position.y+.5);
  vec4 m=viewMatrix*vec4(w,1.); vD=length(m.xyz); vV=visAt(aP.xyz+vec3(0,.25,0),aQ.y); vI=aQ.w;
  float c=aQ.x; vC=(vec2(mod(c,4.),floor(c/4.))+position.xy*.96+.5)/vec2(4.,2.);
  gl_Position=projectionMatrix*m; gl_Position.z-=.0006*gl_Position.w; }`;
const TREE_FS = `precision highp float; varying vec2 vC; varying float vI,vD,vV; uniform sampler2D tA; float farK(float d){ return mix(1.,.2,smoothstep(13.,72.,d)); }
void main(){ float a=texture2D(tA,vC).a; if(a<.36||vV<.22) discard; float k=vV*farK(vD); gl_FragColor=vec4((.45+.55*a)*vI*k*1.1,vD,0.,k); }`;

const FAR_VS = `varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=length(m.xyz); gl_Position=projectionMatrix*m; }`;
const FAR_FS = `precision highp float; varying vec3 vW; varying float vD; uniform float uSeed,uTop,uInk; ${NOISE}
float ridge(float x){ float a=fbm(vec2(x*.045+uSeed,uSeed)); float b=fbm(vec2(x*.16+uSeed*3.,2.)); float c=vn(vec2(x*.9,uSeed)); return uTop*(pow(a,1.5)*1.5+b*.42+c*.035); }
void main(){ float r=ridge(vW.x)-vW.y; if(r<0.) discard;
  float g=exp(-r*.30)*smoothstep(3.5,14.,vW.y+(vn(vec2(vW.x*.12,uSeed))-.5)*5.); float st=vn(vec2(vW.x*1.3+r*.35,r*.22+uSeed)); 
  gl_FragColor=vec4(uInk*(g*.75+g*smoothstep(.42,.75,st)*.6),vD+uSeed,0.,.25*g); }`;

const RIBBON_VS = `attribute vec3 aN; attribute vec2 aS; varying float vK,vSd,vD; uniform vec2 uRes; uniform float uPx,uHead; ${NOISE}
void main(){ vec4 a=projectionMatrix*viewMatrix*vec4(position,1.), b=projectionMatrix*viewMatrix*vec4(aN,1.);
  vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*uRes; d=length(d)>1e-4?normalize(d):vec2(1,0); vec2 n=vec2(-d.y,d.x);
  vD=length((viewMatrix*vec4(position,1.)).xyz); vK=aS.x; vSd=aS.y;
  float w=clamp(uPx*17./vD,uPx*.42,uPx*1.7)*(.62+.75*vn(vec2(aS.x*.045,3.)));
  w*=smoothstep(0.,14.,uHead-aS.x+5.);
  a.xy+=n*aS.y*w/uRes*a.w; a.z-=.0028*a.w; gl_Position=a; }`;
const RIBBON_FS = `precision highp float; varying float vK,vSd,vD; uniform float uHead,uA; ${NOISE}
void main(){ if(vK>uHead) discard; float e=vn(vec2(vK*.35,vSd*2.+5.)); if(abs(vSd)>.62+.5*e) discard; gl_FragColor=vec4(0.,vD,uA*(.8+.35*vn(vec2(vK*.12,vSd*1.5))),1.); }`;

const DOT_VS = `uniform vec3 uP; uniform vec2 uRes; uniform float uPx; varying vec2 vQ; varying float vD;
void main(){ vec4 m=viewMatrix*vec4(uP,1.); vD=length(m.xyz); m.xyz*=1.-.22/vD; vec4 c=projectionMatrix*m; vQ=position.xy*2.;
  float s=max(uPx*2.3,uPx*2.3*13./vD*.9); c.xy+=vQ*s/uRes*c.w; gl_Position=c; }`;
const DOT_FS = `precision highp float; varying vec2 vQ; varying float vD; uniform float uT,uA; ${NOISE}
void main(){ float a=atan(vQ.y,vQ.x),r=length(vQ); float b=(vn(vec2(a*1.6+9.,2.))-.5)*.10+(vn(vQ*5.)-.5)*.06;
  float ph=fract(uT*.42); float ring=smoothstep(.035,.0,abs(r-(.42+ph*.52)))*(1.-ph);
  float core=smoothstep(.45,.41,r+b); if(core<.02&&ring*uA<.12) discard;
  gl_FragColor=vec4(0.,vD,max(core*1.25,ring*.7*uA),1.); }`;

const SOLID_VS = `attribute float aInk; varying float vI,vD; varying vec3 vN; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vD=length(m.xyz); vI=aInk; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*m; }`;
const SOLID_FS = `precision highp float; varying float vI,vD; varying vec3 vN; uniform float uOn; void main(){ float s=.7+.45*clamp(-dot(vN,normalize(vec3(-.6,.3,.6))),-.4,1.); float roof=step(.9,vI); gl_FragColor=vec4(vI*s*(1.-roof*uOn)*1.15,vD,roof*uOn*(.75+.4*s),1.); }`;

const GRAIN = (B) => `
precision highp float; varying vec2 vUv; uniform vec2 uCss; ${NOISE}
void main(){ vec2 px=vUv*uCss; float nl=fbm(px*.011), nm=vn(px*.055), nf=vn(px*.33);
  vec2 wob=(vec2(vn(px*.045),vn(px*.045+40.))-.5)*4.6+(vec2(nf,vn(px*.33+19.))-.5)*1.7;
  float grain=vn(px*.9)*.55+vn(px*.47+30.)*.45;
  float fib=vn(vec2(px.x*.02+px.y*.35,px.y*.02-px.x*.012))*.5+vn(vec2(px.x*.42,px.y*.025+px.x*.05))*.5;
  vec2 q=vUv-.5; float lum=(1.-.016*(fib-.5)*2.-.030*(grain-.5)*2.)*mix(.972,1.012,fbm(px*.004+3.))*(1.-.10*pow(length(q*vec2(1.,1.1))*1.32,4.));
  gl_FragColor=${B?'vec4(grain,vn(px*.018+7.),(lum-.8)*4.,vn(px*.6+nl*9.))':'vec4(wob/8.+.5,nl,nm)'}; }`;

const PAPER = `
precision highp float; varying vec2 vUv; uniform sampler2D tS,tA,tB; uniform vec2 uR; uniform float uS,uT,uReveal,uFlood; uniform vec2 uFC; uniform vec4 uV[8]; uniform float uVA[8]; uniform float uNavF; ${NOISE}
void main(){
  vec2 px=vUv*uR/uS, res=uR/uS; vec2 one=uS/uR;
  vec4 A=texture2D(tA,vUv),Bk=texture2D(tB,vUv); float nl=A.z,nm=A.w,grain=Bk.x;
  vec2 uv=vUv+(A.xy-.5)*8.*one;
  vec4 s=texture2D(tS,uv);
  // 渗化
  float wet=1.+2.2*smoothstep(.4,.75,nl);
  vec4 b=texture2D(tS,uv+vec2(1.,.6)*wet*one)+texture2D(tS,uv+vec2(-.6,1.)*wet*one)+texture2D(tS,uv+vec2(-1.,-.6)*wet*one)+texture2D(tS,uv+vec2(.6,-1.)*wet*one);
  float ink=mix(s.r,b.r*.25,.45), cin=mix(s.b,b.b*.25,.3), dep=s.g;
  // 勾：前山压后山处，一笔浓墨
  float rad=.9+3.2*smoothstep(.25,.8,Bk.y)*(.5+nm); float e=0.;
  for(int i=0;i<8;i++){ float a=float(i)*.7854; vec2 d=vec2(cos(a),sin(a)); float dn=texture2D(tS,uv+d*rad*one).g; e=max(e,smoothstep(.05,.22,(dn-dep)/dep)); }
  float line=e*s.a*smoothstep(.12,.5,s.a+.25)*(.55+.75*nm);
  ink=ink+line*1.05;
  // 纸
  vec3 paper=vec3(.950,.925,.874)*(Bk.z*.25+.8);
  // 留白：字到之处云开
  float veil=0., v0=0.;
  for(int i=0;i<8;i++){ vec4 v=uV[i]; vec2 d=abs(px-v.xy)-v.zw; float dd=length(max(d,0.))+min(max(d.x,d.y),0.); veil=max(veil,uVA[i]*smoothstep(95.,8.,dd+(nl-.5)*110.+(nm-.5)*26.)); if(i==0) v0=veil; }
  veil=clamp(veil,0.,1.); ink*=1.-veil; line*=1.-veil; cin*=1.-.95*veil;
  // 洇出
  float dist=length((px-uFC)/res.y);
  float rv=smoothstep(0.,.42,uReveal*2.4-dist-nl*.55-nm*.12); ink*=rv*(1.+.5*(1.-rv));
  // 枯笔：中等墨量在纸纹高处断开
  float far=smoothstep(16.,60.,dep); float dry=smoothstep(.0,.55,grain*1.15-(.28+ink*.75)); ink*=1.-.20*(1.-.75*far)*dry*smoothstep(.02,.2,ink);
  ink*=.86+.3*nm;
  vec3 ab=mix(vec3(3.3,3.32,3.38),vec3(3.5,2.65,2.35),smoothstep(24.,74.,dep));
  vec3 col=paper*exp(-ab*max(ink,0.));
  // 赭石淡染
  float och=smoothstep(.05,.3,ink)*smoothstep(.75,.25,ink)*(1.-far)*smoothstep(.45,.7,nl); col*=mix(vec3(1.),vec3(.97,.91,.80),och*.55);
  // 墨漫：越过阈值，画面翻成拓片
  if(uFlood>0.){
    float fd=dist*.78+(nl-.5)*.42+(nm-.5)*.07; fd=mix(fd,uNavF,smoothstep(.15,.85,v0)); float ff=uFlood*2.1-.18; float m=smoothstep(ff+.004,ff-.012,fd);
    float edge=smoothstep(.10,.0,abs(fd-ff+.03))*smoothstep(ff+.01,ff-.02,fd);
    float stone=.055+.05*smoothstep(.72,.95,Bk.w)*smoothstep(.4,.65,nl)+.028*nl;
    float w=clamp(line*1.35+smoothstep(.62,1.25,ink)*.72,0.,1.); w*=smoothstep(.16,.5,grain+.2)*mix(1.,.55,smoothstep(25.,70.,dep));
    vec3 neg=mix(vec3(stone,stone*.97,stone*.92),vec3(.93,.905,.85),w);
    neg*=1.-edge*.6; col=mix(col,neg,m);
    col*=1.-.55*smoothstep(ff+.09,ff,fd)*(1.-m)*step(.001,uFlood);
  }
  vec3 red=mix(vec3(.80,.205,.115),vec3(.66,.13,.075),smoothstep(.75,1.2,cin+grain*.25));
  col=mix(col,red,smoothstep(.18,.62,cin+(grain-.5)*.22)*rv);
  gl_FragColor=vec4(col,1.);
}`;
return { QUAD_VS, HEIGHT, NORMAL, STROKE, TERRAIN_VS, TERRAIN_FS, TREE_VS, TREE_FS, FAR_VS, FAR_FS, RIBBON_VS, RIBBON_FS, DOT_VS, DOT_FS, GRAIN, SOLID_VS, SOLID_FS, PAPER };
})();
