/* 活体金属：在片元着色器里对一个符号距离场做光线步进。
   一具“主体”（球 / 尖刺 / 环，可连续互变）与六个“子体”平滑融合。 */
window.LT_VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;

window.LT_FRAG = `#version 300 es
precision highp float;
precision highp int;
out vec4 o;
uniform vec2  uRes;        // 画布像素
uniform float uPx;         // 每 CSS 像素对应的画布像素
uniform float uT;
uniform vec4  uC;          // 主体 xyz + 半径
uniform float uBd;         // 主体包围球（相对半径）
uniform vec3  uW;          // 球 / 尖刺 / 环 的权重
uniform float uLive;       // 蠕动幅度
uniform float uRip;        // 声波纹幅度
uniform float uBurst;      // 放电尖刺
uniform vec3  uPd;         // 指针方向（单位向量）
uniform vec4  uMp;         // 指针处的液滴
uniform vec3  uStretch;    // 运动拉伸
uniform mat3  uRm;         // 环的姿态
uniform mat3  uRs;         // 尖刺场的姿态
uniform vec4  uNs[4];      // 四根长刺：方向 + 长度
uniform vec4  uRing;       // 波数, 波幅, 亮珠角度, 亮度
uniform vec4  uB[6];       // 子体 xyz + 半径
uniform vec4  uBr[6];      // 子体旋转 cos/sin ×2
uniform float uBe[6];      // 子体发光
uniform float uCh;         // 子体个性化程度
uniform float uStr;        // 子体间的丝
uniform float uSafe;
uniform float uHasB;
uniform vec4  uAcid;       // 酸绿区上/下边界（左右各一）CSS px，自顶向下
uniform sampler2D uEnv;
uniform sampler2D uTxt;
uniform vec4  uYear;       // 当前格, 下一格, 混合, 透明度
uniform vec2  uYs;         // 年份平面半宽, 纵向偏移
uniform vec3  uTag;        // 映在镜面里的字：格, 下一格, 强度
uniform float uTagMix;
uniform vec2  uYaw;
uniform float uV;          // 膜电位 0..1
uniform float uGlow;       // 表面脉络
uniform float uSil;        // 剪影
uniform vec4  uShock;      // 中心(css px) , 外半径, 内半径
uniform float uShockA;
uniform float uSeed;

const vec3 ACID = vec3(.468,1.,.027);   // 线性空间的 #B6FF2E
const vec3 ACIDs = vec3(.714,1.,.18);  // 同色，sRGB
const vec3 SILV = vec3(.80,.87,.83);
const float PI = 3.14159265;

float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float n=i.x+i.y*57.;
  return mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+57.),hash(n+58.),f.x),f.y); }

// 二十面体对称折叠：62 + 120 根刺，只算 4 次点积
const vec3 F_nc = vec3(-.5,-.809017,.309017);
const vec3 F_a = vec3(0.,0.,1.);
const vec3 F_b = vec3(.525731,0.,.850651);
const vec3 F_c = vec3(0.,.356822,.934172);
const vec3 F_g = vec3(.262,.171,.950);
float spikes(vec3 n){
  vec3 m=uRs*n, z=m;
  for(int i=0;i<4;i++){ z.xy=abs(z.xy); z-=2.*min(0.,dot(z,F_nc))*F_nc; }
  z.xy=abs(z.xy);
  vec4 a=sqrt(max(vec4(0.),2.-2.*vec4(dot(z,F_a),dot(z,F_b),dot(z,F_c),dot(z,F_g)))+.0011)-.033;
  vec4 h=exp(-a*vec4(9.5,7.5,8.5,11.))*vec4(.9,1.25,1.05,.72);
  float s=max(max(h.x,h.y),max(h.z,h.w));
  float md=.62+.38*sin(m.x*3.1+uT*.6)*sin(m.y*2.7-uT*.5+1.)+.34*dot(n,uPd);
  return s*max(md,.36);
}

float mainD(vec3 p){
  vec3 q=(p-uC.xyz)/uC.w;
  q-=uStretch*dot(q,uStretch);
  float l=max(length(q),1e-4), d=0.;
  vec3 n=q/l;
  float ws=uW.x+uW.y;
  if(ws>.002){
    vec3 w=q;
    if(uLive>.001){
      w+=uLive*.20*sin(w.yzx*2.3+uT*vec3(.71,.93,.62));
      w+=uLive*.085*sin(w.zxy*4.3-uT*vec3(1.1,.8,1.3));
    }
    float r=1.;
    if(uRip>.0005){
      float an=acos(clamp(dot(n,uPd),-1.,1.));
      r+=uRip*sin(an*21.-uT*7.)*exp(-an*1.25)*smoothstep(.0,.16,an+.05);
    }
    float sp=uW.y*.62/max(ws,.01)+uBurst;
    float sl=0., rm=1.+sp*1.32; bool far=sp>.004&&l>rm*1.12;
    if(sp>.004&&!far){ float s=sp*spikes(n); r+=s-sp*.12; sl=s*8.; }
    float ds=far?(l-rm)/min(1.,uSafe*1.6):(length(w)-r)/sqrt(1.+sl*sl/max(l*l,.8));
    if(uW.y>.02) for(int i=0;i<4;i++){
      float L=uNs[i].w*uW.y; if(L<.05||dot(n,uNs[i].xyz)<.35) continue;
      float h=clamp(dot(q,uNs[i].xyz)/L,0.,1.);
      ds=smin(ds,length(q-uNs[i].xyz*h*L)-mix(.36,.006,pow(h,.42)),.22);
    }
    d+=ds*ws;
  }
  if(uW.z>.002){
    vec3 r=uRm*q;
    float th=atan(r.z,r.x), rho=length(r.xz);
    vec2 c=vec2(rho-.93,r.y);
    float wv=sin(th*uRing.x-uT*2.2)*uRing.y;
    c.y+=wv*.55;
    float be=pow(.5+.5*cos(th*8.),5.)*uRing.w;
    float ab=.5+.5*cos(th-uRing.z);
    float act=pow(ab,46.)*uRing.w;
    float tw=th*1.5+uT*.35; float cs=cos(tw),sn=sin(tw);
    c=mat2(cs,-sn,sn,cs)*c;
    float tube=length(c*vec2(1.,mix(1.45,1.75,uRing.w)))-(.158+.05*(1.-uRing.w)+be*.028+act*.10+wv*.12+uBurst*.16*sin(th*24.+uT*20.));
    d+=tube*.72*uW.z;
  }
  return d*uC.w;
}

float bodyD(int i,vec3 q,float r){
  float s=length(q)-r;
  if(uCh<.01) return s;
  if(s>r*.42) return s-r*.16;
  vec4 k=uBr[i];
  q.xz=mat2(k.x,-k.y,k.y,k.x)*q.xz; q.yz=mat2(k.z,-k.w,k.w,k.z)*q.yz;
  q/=r; float d;
  if(i==0){                                   // 握手：两枚互扣的环
    vec3 a=q+vec3(.36,0.,0.), b=q-vec3(.36,0.,0.);
    float t1=length(vec2(length(a.xy)-.56,a.z))-.185;
    float t2=length(vec2(length(b.xz)-.56,b.y))-.185;
    d=smin(t1,t2,.05);
  }else if(i==1){                             // 小源：一层层叠起来的球
    float y=q.y*3.4, c=y-clamp(floor(y+.5),-3.,3.);
    float rr=sqrt(max(.02,1.-pow(floor(y+.5)/3.55,2.)));
    vec2 e=vec2(length(q.xz)-rr*.93+.10,abs(c)/3.4-.012);
    d=min(max(e.x,e.y),0.)+length(max(e,0.))-.092;
    d=smin(d,length(q.xz)-.2,.1); d=max(d,length(q)-1.08);
  }else if(i==2){                             // 透明脑：沟回
    vec3 g=q*5.2+vec3(0.,uT*.25,0.);
    float gy=dot(sin(g),cos(g.yzx));
    d=(length(q*vec3(1.08,1.12,.94))-.97+.13*smoothstep(.55,0.,abs(gy))+.05*smoothstep(.09,0.,abs(q.x)))*.62;
  }else if(i==3){                             // 排队侠：八颗珠子排成一圈
    float a=atan(q.y,q.x), st=PI/4.; a-=st*floor(a/st+.5);
    float l=length(q.xy); vec3 b=vec3(l*cos(a)-.76,l*sin(a),q.z);
    d=smin(length(b)-.245,length(vec2(l-.76,q.z))-.045,.09);
  }else if(i==4){                             // 课表炼金术：开了格的方块
    vec3 b=abs(q)-.56; d=length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.)-.12;
    vec3 g=abs(fract(q*2.05+.5)-.5)/2.05;
    float gr=min(max(g.x,g.y),min(max(g.y,g.z),max(g.x,g.z)));
    vec3 h=abs(q*1.02); float f=max(h.x,max(h.y,h.z));
    float ln=(f==h.x)?min(g.y,g.z):(f==h.y)?min(g.x,g.z):min(g.x,g.y);
    ln=(f==h.x)?min(abs(fract(q.y*2.2)-.5),abs(fract(q.z*2.2)-.5)):(f==h.y)?min(abs(fract(q.x*2.2)-.5),abs(fract(q.z*2.2)-.5)):min(abs(fract(q.x*2.2)-.5),abs(fract(q.y*2.2)-.5));
    d+=.07*smoothstep(.13,.0,ln); d*=.7;
  }else{                                      // 回声：同心声环
    float l=length(q.xy), z=q.z+.10*cos(l*3.)*sin(uT*1.6);
    float a=length(vec2(l-.88,z))-.085, b=length(vec2(l-.56,z-.16))-.095, c=length(vec3(q.xy,z-.30))-.27;
    d=min(a,min(b,c));
    d=smin(d,length(vec2(q.y,z-.05+l*-.18))-.03+max(0.,l-.88),.10);
  }
  return mix(s,d*r,uCh);
}

bool gM,gB; int gMask=0; float gF=0.;
float map(vec3 p){
  float d=1e3;
  if(gM){ d=mainD(p); if(uMp.w>.002) d=smin(d,length(p-uMp.xyz)-uMp.w,.20); }
  if(gB){
    for(int i=0;i<6;i++){ if((gMask>>i&1)==0) continue; float r=uB[i].w;
      d=smin(d,bodyD(i,p-uB[i].xyz,r),.07); }
  }
  return d;
}
vec3 nrm(vec3 p,float e){
  vec2 k=vec2(1.,-1.);
  return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));
}
vec2 sph(vec3 ro,vec3 rd,vec3 c,float r){
  vec3 oc=ro-c; float b=dot(oc,rd),q=dot(oc,oc)-r*r,h=b*b-q; if(h<0.) return vec2(1e4,-1.); h=sqrt(h); return vec2(-b-h,-b+h);
}
float edge(vec3 ro,vec3 rd,vec3 c,float r){ vec3 q=c-ro; return 1.-smoothstep(.72,1.,length(q-rd*dot(q,rd))/r); }
vec3 env(vec3 r,float lod){
  float cy=cos(uYaw.x),sy=sin(uYaw.x); r.xz=mat2(cy,-sy,sy,cy)*r.xz;
  float cp=cos(uYaw.y),sp=sin(uYaw.y); r.yz=mat2(cp,-sp,sp,cp)*r.yz;
  vec2 u=vec2(atan(r.x,r.z)/(2.*PI)+.5,acos(clamp(r.y,-1.,1.))/PI);
  vec3 c=textureLod(uEnv,u,lod).rgb;
  vec3 l=pow(c,vec3(2.2)); float m=max(c.r,max(c.g,c.b));
  return l*(1.+2.6*pow(m,14.));
}
float cell(vec2 uv,float i,float lod){       // uv: 0..1, 格子 4×3
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.;
  vec2 g=vec2(mod(i,4.),floor(i/4.+.001));
  return textureLod(uTxt,(g+uv)/vec2(4.,3.),lod).r;
}
float yearAt(vec2 w,float lod){               // w: 相对主体中心的世界坐标
  vec2 uv=vec2(w.x/uYs.x*.5+.5,.5-(w.y-uYs.y)/uYs.x);
  float m=uYear.z;
  float s=cell(vec2(uv.x,uv.y+m),uYear.x,lod);
  s=max(s,cell(vec2(uv.x,uv.y+m-1.),uYear.y,lod));
  return s*step(0.,uv.y)*step(uv.y,1.);
}

void main(){
  vec2 fc=gl_FragCoord.xy, w=(fc-.5*uRes)/(.5*uRes.y);
  vec2 css=vec2(fc.x,uRes.y-fc.y)/uPx;
  float nx=css.x/(uRes.x/uPx);
  float ay0=mix(uAcid.x,uAcid.y,nx), ay1=mix(uAcid.z,uAcid.w,nx);
  float inA=step(ay0,css.y)*step(css.y,ay1);
  const float D=4.2;
  vec3 ro=vec3(0.,0.,D), rd=normalize(vec3(w,-D));
  float pix=2./uRes.y/D;

  // 背景：冲击波
  vec3 col=vec3(0.); float al=0.;
  vec3 hot=mix(ACID,vec3(.0025),inA);
  if(uShockA>.001){
    vec2 dv=css-uShock.xy; float r=length(dv), a=atan(dv.y,dv.x);
    vec2 cd=dv/max(r,1.);
    float n1=vn(cd*9.+uSeed), n2=vn(cd*31.+uSeed*2.), n3=vn(cd*70.+uSeed*3.);
    float rag=pow(n1,3.)*1.0+pow(n2,4.)*.8+pow(n3,5.)*.5;
    float R1=uShock.z*(.62+rag), R0=uShock.w*(.70+.75*rag);
    float f=smoothstep(R1+1.5,R1-1.5,r)*smoothstep(R0-1.5,R0+1.5,r);
    // 尾随的声波细环
    float s=0.; for(int i=1;i<5;i++){ float rr=uShock.w*(1.-float(i)*.13)*.7; s=max(s,smoothstep(1.6,.6,abs(r-rr))*(1.-float(i)*.2)); }
    f=max(f,s*step(1.,uShock.w));
    f*=uShockA; col=mix(ACIDs,vec3(.03),inA)*f; al=f;
  }

  // 子体之间的轴突：细丝 + 沿丝奔跑的脉冲
  if(uStr>.02) for(int i=0;i<5;i++){
    vec2 a=uB[i].xy,b=uB[i+1].xy,ba=b-a,pa=w-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
    float L=length(ba); vec2 nn=vec2(-ba.y,ba.x)/L; float d=length(vec2(dot(pa,nn)+(ba.x>0.?-1.:1.)*.42*L*h*(1.-h)*.5,(dot(pa,ba)/L-h*L)))*uRes.y*.5/uPx;
    float x=(h-fract(uT*.16+float(i)*.37)*1.3+.15)*L, pl=exp(-x*x*260.);
    float ln=smoothstep(1.5+pl*3.,.5+pl*2.,d)*uStr;
    col=mix(col,mix(vec3(.42,.47,.45),ACIDs,pl),ln); al=max(al,ln);
  }

  // 年份平面（会被环真实地穿过）
  float ty=1e4, ym=0.;
  if(uYear.w>.003){
    ty=(uC.z-ro.z)/rd.z; vec2 h=ro.xy+rd.xy*ty-uC.xy;
    if(abs(h.x)<uYs.x&&abs(h.y-uYs.y)<uYs.x*.5) ym=yearAt(h,max(0.,log2(1024./(uYs.x*uRes.y))))*uYear.w;
  }

  // 步进范围
  vec2 bm=vec2(1e4,-1.);
  gM=false; gB=false;
  if(uC.w>.01){ vec2 s=sph(ro,rd,uC.xyz,uC.w*uBd+.03); if(s.y>0.){ gM=true; bm=s; gF=edge(ro,rd,uC.xyz,uC.w*uBd+.03); } 
    if(uMp.w>.002){ vec2 m=sph(ro,rd,uMp.xyz,uMp.w+.12); if(m.y>0.){ gM=true; bm=vec2(min(bm.x,m.x),max(bm.y,m.y)); } } }
  if(uHasB>.5) for(int i=0;i<6;i++){ if(uB[i].w<.004) continue;
    vec2 s=sph(ro,rd,uB[i].xyz,uB[i].w*1.18+.06); if(s.y>0.){ gB=true; gMask|=1<<i; gF=max(gF,edge(ro,rd,uB[i].xyz,uB[i].w*1.18+.06)); bm=vec2(min(bm.x,s.x),max(bm.y,s.y)); } }
  vec3 p=vec3(0.),n=vec3(0.,0.,1.),rf=vec3(0.,0.,1.); float cov=0.,t=bm.x,near=1e3,tn=t,glow=1e3;
  if(bm.y>0.){
    float d=0.; bool hit=false;
    for(int i=0;i<100;i++){
      d=map(ro+rd*t);
      float q=d/(t*pix); if(q<near){ near=q; tn=t; }
      if(d<t*pix*.45){ hit=true; break; }
      t+=d*uSafe; if(t>bm.y) break;
    }
    cov=hit?1.:clamp(1.-near*.62,0.,1.); if(!hit) t=tn; glow=max(near,0.)*pix*t;
    if(cov>0.){ p=ro+rd*t; n=nrm(p,max(t*pix*.9,.0016)); rf=reflect(rd,n); }
  }
  vec3 dx=dFdx(rf), dy=dFdy(rf);
  float lod=clamp(log2(max(length(dx),length(dy))*2048./(2.*PI)+1e-4)-.35,0.,6.);

  if(cov>0.){
    float nv=clamp(-dot(rd,n),0.,1.), fr=pow(1.-nv,5.);
    // 屏蔽与自反射
    float oc=1.;
    #ifdef HQ
    float h1=.07,h2=.24; if(!gM){ h1=.03; h2=.09; }
    float o1=clamp(map(p+rf*h1)/(h1*.9),0.,1.), o2=clamp(map(p+rf*h2)/(h2*.8),0.,1.);
    oc=mix(1.,o1,.55)*mix(1.,o2,.55); oc=max(oc,.10);
    #endif
    vec3 e=env(rf,lod);
    // 年份的倒影
    if(uYear.w>.003&&gM){
      float tt=(uC.z-p.z)/rf.z;
      if(tt>.01){ vec2 h=p.xy+rf.xy*tt-uC.xy; float y=yearAt(h,clamp(lod+1.,0.,5.)); e=mix(e,ACID*1.15,y*uYear.w); }
    }
    // 镜面里的大字
    if(uTag.z>.003&&rf.z>.05){
      vec2 h=rf.xy/rf.z; vec2 uv=vec2((h.x+.95)/2.5+.5,.5-(h.y-.12)/1.7);
      float tl=clamp(lod-.6,0.,6.);
      float y=max(cell(vec2(uv.x,uv.y+uTagMix),uTag.x,tl),cell(vec2(uv.x,uv.y+uTagMix-1.),uTag.y,tl))*step(0.,uv.y)*step(uv.y,1.);
      e=mix(e,ACID*1.2,y*uTag.z);
    }
    vec3 chrome=e*mix(SILV,vec3(1.),fr)*oc;
    // 磁流体：黑、镜面、边缘吃进酸绿
    float lum=dot(e,vec3(.3,.6,.1));
    float F=.045+.955*fr;
    vec3 ferro=ACID*(.10+.75*lum)*F*mix(.4,1.,oc)+vec3(.92,1.,.9)*(.05*lum+.55*smoothstep(.75,2.6,lum))*mix(.3,1.,oc);
    vec3 c=mix(chrome,ferro,inA);
    // 脉络：放电时从表面透出的光
    float em=uGlow;
    if(em>.004||uV>.35){
      vec3 q=(p-uC.xyz)*3.4/max(uC.w,.35);
      q+=.7*sin(q.yzx*1.9+uT*.8); q+=.35*sin(q.zxy*4.1-uT*1.7);
      float v=abs(sin(q.x+sin(q.y*1.3))*cos(q.z*1.2+q.y));
      float ln=.010/(v+.010), wide=.09/(v+.12);
      float pre=smoothstep(.45,1.,uV)*.55;
      c+=hot*(ln*(em*2.6+pre)+wide*em*.9);
      c+=hot*fr*(em*2.5+pre);
    }
    if(uW.z>.05&&gM){                          // 当前年份的亮珠
      vec3 r=uRm*((p-uC.xyz)/uC.w); float ab=.5+.5*cos(atan(r.z,r.x)-uRing.z);
      float g=smoothstep(.945,.953,ab+.006*sin(r.y*30.+uT*2.))*uRing.w*uW.z; c=mix(c,ACID*(.16+1.5*lum)+vec3(.8)*smoothstep(1.2,2.5,lum),clamp(g,0.,1.));
    }
    if(gB){ float e2=0.; for(int i=0;i<6;i++){ e2+=uBe[i]*smoothstep(uB[i].w*1.5,uB[i].w*.9,length(p-uB[i].xyz)); }
      c+=hot*e2*(.10+1.3*pow(1.-nv,2.5)); }
    c=mix(c,vec3(.0015)+vec3(1.)*pow(lum,3.)*.10,uSil);
    c=c*(1.+.12*c)/(1.+.30*c);
    c=pow(max(c,0.),vec3(1./2.2));
    if(ym>0.&&ty>=t){ col=mix(col,ACIDs,ym); al=max(al,ym); }
    col=mix(col,c,cov); al=al+(1.-al)*cov;
    if(ym>0.&&ty<t){ col=mix(col,ACIDs,ym); al=max(al,ym); }
  } else if(ym>0.){ col=mix(col,ACIDs,ym); al=max(al,ym); }

  // 贴着表面的辉光（代替 bloom）
  if(cov<1.&&glow<1.&&(uGlow>.004||uV>.4)){
    float g=(exp(-glow*16.)*.55+exp(-glow*5.)*.22)*(uGlow+.22*smoothstep(.45,1.,uV))*(1.-inA);
    col+=ACIDs*g*(1.-cov)*(1.-al)*gF;
  }
  col+=(hash(fc.x+fc.y*1.37+fract(uT)*91.)-.5)/255.*al;
  o=vec4(min(col,vec3(1.))*1.,clamp(al,0.,1.));
}`;
