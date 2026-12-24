/* 着色器：普朗克发光、比尔–朗伯釉层、开片、窗光 */
window.GLSL = (function () {
  // 三个代表波长上的普朗克比值；色度取真值，亮度开 0.33 次方（相当于眼睛与相机的曝光适应）
  const BB = `
vec3 blackbody(float c){
  float k=max(c,0.)+273.; vec3 l=vec3(610.,550.,465.);
  vec3 e=exp(-14388000./l*(1./k-1./1553.))*vec3(1.,.32,.034);
  float r=max(e.r,1e-30);
  vec3 q=e/r*pow(r,.33)*7.6*smoothstep(380.,560.,c);
  q.b+=q.g*q.g*.10;return q; // 胶片层间串色：过曝时偏向奶白而非柠檬黄
}
vec3 toS(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;
  const NOISE = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 gh(vec2 p,float per){p=mod(p,per)+per*1.7;float a=h1(p)*6.2832;return vec2(cos(a),sin(a));}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  float a=dot(gh(i,per),f),b=dot(gh(i+vec2(1,0),per),f-vec2(1,0)),c=dot(gh(i+vec2(0,1),per),f-vec2(0,1)),d=dot(gh(i+vec2(1,1),per),f-vec2(1,1));
  return clamp(.5+.85*mix(mix(a,b,u.x),mix(c,d,u.x),u.y),0.,1.);}
float fbm(vec2 uv,float per,int oct){float a=.5,s=0.,n=0.;for(int i=0;i<8;i++){if(i>=oct)break;s+=a*vn(uv*per,per);n+=a;a*=.5;per*=2.;}return s/n;}
`;
  const FS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

  const bakeNoise = `precision highp float;varying vec2 vUv;${NOISE}
float H2(vec2 u){return fbm(u,5.,4);}
void main(){float e=1./512.;float h=H2(vUv),x=H2(vUv+vec2(e,0)),y=H2(vUv+vec2(0,e));
 vec2 g=vec2(h-x,h-y)*22.;float sp=fbm(vUv+.37,64.,3);
 gl_FragColor=vec4(g*.5+.5,smoothstep(.2,.8,h),sp);}`;

  const bakeBrick = `precision highp float;varying vec2 vUv;${NOISE}
vec3 brick(vec2 u){ // h, id, mortar
  vec2 g=u*vec2(4.,12.);float row=floor(g.y);g.x+=mod(row,2.)*.5;
  vec2 id=vec2(mod(floor(g.x),4.),row);vec2 f=fract(g)-.5;
  float r=h1(id*7.3+3.1);
  vec2 d=vec2(.5-abs(f.x)-.012,(.5-abs(f.y))*.333-.014);
  float w=(fbm(u,24.,3)-.5)*.022;
  float m=smoothstep(0.,.03,min(d.x,d.y)+w);
  float h=m*(.55+.25*r)+fbm(u,16.,5)*.28*m+fbm(u+.3,40.,3)*.12;
  return vec3(h,r,m);}
void main(){float e=1./1024.;vec3 b=brick(vUv);float x=brick(vUv+vec2(e,0)).x,y=brick(vUv+vec2(0,e)).x;
 vec2 g=vec2(b.x-x,b.x-y)*9.;gl_FragColor=vec4(g*.5+.5,b.y*.65+.35*fbm(vUv,8.,4),b.z);}`;

  const maskBlur = `precision highp float;varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float rad;
void main(){float s=0.,q=0.,n=0.;for(int j=-4;j<=4;j++)for(int i=-4;i<=4;i++){vec2 o=vec2(i,j)/4.;float w=exp(-dot(o,o)*1.8);vec4 c=texture2D(t,vUv+o*rad*px);s+=c.r*w;q+=c.g*w;n+=w;}
 gl_FragColor=vec4(s/n,texture2D(t,vUv).r,q/n,1.);}`;
  const maskNor = `precision highp float;varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float amp;
void main(){vec4 c=texture2D(t,vUv);float x=texture2D(t,vUv+vec2(px.x,0)).r-texture2D(t,vUv-vec2(px.x,0)).r,y=texture2D(t,vUv+vec2(0,px.y)).r-texture2D(t,vUv-vec2(0,px.y)).r;
 gl_FragColor=vec4(vec2(x,y)*amp*.5+.5,mix(c.r,c.g,.55),c.b);}`;

  const blur = `precision highp float;varying vec2 vUv;uniform sampler2D t;uniform vec2 d;
void main(){vec4 c=texture2D(t,vUv)*.196;
 c+=(texture2D(t,vUv+d*1.41)+texture2D(t,vUv-d*1.41))*.297*.9;c+=(texture2D(t,vUv+d*3.29)+texture2D(t,vUv-d*3.29))*.0945*1.05;c+=(texture2D(t,vUv+d*5.18)+texture2D(t,vUv-d*5.18))*.0352;
 gl_FragColor=c;}`;

  const pieceV = `
attribute vec2 aC;attribute float aG;
uniform float uWob,uTime,uSeed;
varying vec3 vW,vN,vTx,vBx;varying vec3 vLN,vL;varying vec2 vC;varying float vG;
void main(){
  vec3 p=position;
  if(uWob>0.){float h=p.y*.012;p.x+=sin(h+uTime*2.3+uSeed*9.)*h*7.*uWob;p.z+=cos(h*1.3+uTime*1.9+uSeed*5.)*h*6.*uWob;p.xz*=1.+.05*uWob*sin(h*2.4-uTime*3.);}
  vC=aC;vG=aG;vLN=normal;vL=position;
  mat3 m=mat3(modelMatrix);vN=normalize(m*normal);vTx=normalize(m[0]);vBx=normalize(m[1]);
  vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
}`;
  const pieceF = `precision highp float;${BB}
uniform sampler2D tMask,tCrk,tNoi,tWide;
uniform vec4 uReg;uniform vec3 uBody,uAbs,uStreak,uClay;uniform vec2 uHalf,uHome,uPtr,uRes,uOff;
uniform float uMott,uSpeck,uStreakA,uT,uSeed,uCrk,uCrkA,uTh,uFlat,uMaskOn,uGlow,uLight,uTrans,uFlash,uHover;
varying vec3 vW,vN,vTx,vBx;varying vec3 vLN,vL;varying vec2 vC;varying float vG;
float win(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return smoothstep(s,-s,d.x)*smoothstep(s,-s,d.y);}
void main(){
  float flat1=uFlat;
  float front=mix(1.,smoothstep(.55,.95,vLN.z),flat1);
  vec4 n=texture2D(tNoi,vC/460.+uOff.yx);
  vec4 m=vec4(.5,.5,0.,0.);
  if(uMaskOn>.5){vec2 q=vec2((vC.x+uHome.x-uReg.x)/uReg.z,1.-(uHome.y-vC.y-uReg.y)/uReg.w);m=texture2D(tMask,q);m=mix(vec4(.5,.5,0.,0.),m,front);}
  float carve=smoothstep(.22,.72,m.b);
  // 边缘先凉，刻槽像小空腔，最后才暗
  vec2 ed=uHalf-abs(vC);float edge=flat1*(1.-smoothstep(0.,30.,min(ed.x,ed.y)));
  float big=step(150.,uHalf.x)*flat1;
  float T=uT-edge*(70.+uT*.15)-(1.-front)*flat1*90.+(n.b-.5)*mix(230.,120.,big)+carve*120.;
  if(flat1<.5){T-=60.*(1.-vG);}
  vec3 em=blackbody(T);
  em*=mix(1.,.55+.45*max(vN.z,0.),.7);
  if(uGlow>.5){gl_FragColor=vec4(1.-exp(-em*.55),1.);return;}
  if(uT>930.){float sh=.75+.25*dot(normalize(vN),vec3(-.4,.6,.69));gl_FragColor=vec4(toS(1.-exp(-em*sh-uFlash*vec3(1.6,.55,.12))),1.);return;}

  // 开片：先长纹，后细纹；沿裂纹生长
  vec4 c=texture2D(tCrk,(vC+uOff*620.)/1280.+.5);
  float op=smoothstep(c.b,c.b+.1,uCrk*1.12)*front;
  float quiet=1.-m.a*.82;
  float iron=min(c.r*1.35,1.)*op*uCrkA,gold=c.g*op*uCrkA;

  // 釉层厚度 → 吸收
  float glz=mix(smoothstep(0.02,.1,vG),smoothstep(-19.,-15.,vL.z+n.a*3.),flat1);
  float th=uTh*mix(vG,mix(.28,1.,smoothstep(.72,1.,vLN.z))*(1.-edge*.12),flat1);
  th*=.82+.4*n.b;
  float slope=length(m.rg-.5)*2.;
  th+=carve*3.7+slope*.35;
  vec3 alb=uBody*exp(-uAbs*th);
  if(uStreakA>0.){
    float hi=smoothstep(1.24,.88,vG); // 0 近足，1 近口
    float st=texture2D(tNoi,vec2(vC.x/30.,vC.y/620.)+uOff).b*.55+texture2D(tNoi,vec2(vC.x/9.,vC.y/260.)+uOff.yx).b*.45;
    float k1=smoothstep(mix(.80,.36,hi),mix(1.05,.78,hi),st+(n.b-.5)*uMott);
    alb=mix(alb,uStreak,uStreakA*k1);
    alb=mix(alb,uStreak*1.15,uStreakA*.8*smoothstep(.5,.16,vG));}
  if(uSpeck>0.){float q1=texture2D(tNoi,vC/70.+uOff).a;alb=mix(alb,uStreak,uSpeck*smoothstep(.56,.70,q1));alb*=1.-.3*smoothstep(.45,.3,q1);}
  alb*=1.+(n.a-.5)*.10;
  alb=mix(alb,alb*vec3(.20,.125,.075),clamp(iron*.92,0.,1.)*quiet);
  alb=mix(alb,alb*vec3(.72,.50,.27),clamp(gold*.85,0.,1.)*quiet);
  alb=mix(uClay,alb,glz);
  // 紫口：釉在棱上流薄，透出含铁的胎
  float lip=flat1*smoothstep(.97,.62,vLN.z)*(.55+.6*n.b);alb=mix(alb,vec3(.23,.125,.08),clamp(lip,0.,.86));

  vec3 N=normalize(vN);
  if(flat1>.5){N=normalize(N+(vTx*((n.r-.5)*.055-(m.r-.5)*.95)+vBx*((n.g-.5)*.055-(m.g-.5)*.95))*front);}
  else{vec3 t1=normalize(cross(vec3(0.,1.,0.),N)+vec3(1e-4,0.,0.)),t2=cross(N,t1);N=normalize(N+t1*(n.r-.5)*.09+t2*(n.g-.5)*.09);}
  vec3 V=normalize(cameraPosition-vW);float nv=max(dot(N,V),0.);
  vec3 L=normalize(vec3(-.55+uPtr.x*.7,.62+uPtr.y*.5,.8));
  float df=max((dot(N,L)+.3)/1.3,0.);
  vec2 suv=gl_FragCoord.xy/uRes;vec3 gi=texture2D(tWide,suv).rgb;
  vec3 lit=alb*(vec3(.24,.22,.20)+df*vec3(.98,.95,.88))*uLight;
  lit+=alb*gi*mix(1.4,.35,smoothstep(400.,900.,uT));
  lit*=mix(1.,.04,smoothstep(380.,640.,uT));
  // 透光（影青薄胎）
  lit+=uTrans*uLight*vec3(.30,.40,.37)*(.35+.65*n.b)*(1.-pow(1.-nv,1.5));

  // 窗光：一扇带窗棂的窗，和右侧一道长反光
  float rough=mix(.03,.42,smoothstep(120.,520.,uT));
  vec3 R=reflect(-V,N);vec2 p=R.xy/max(R.z,.12);float fw=step(-.05,R.z);
  float k=mix(.40,1.,flat1);p*=k;
  vec2 wc=mix(vec2(-.34,.36),vec2(-.33,.27),flat1)+uPtr*vec2(.42,.30);
  float s=rough*.6+.018;
  float w=win(p,wc,vec2(.13,.17),s);
  float mu=(1.-smoothstep(.012,.0,abs(p.x-wc.x)-s*.15)*.75)*(1.-smoothstep(.012,.0,abs(p.y-wc.y-.03)-s*.15)*.75);
  float sp=w*mix(mu,1.,smoothstep(.05,.2,rough))*11.*fw;
  sp+=win(p,vec2(.62,.05),vec2(.035,.5),s*1.4)*4.*fw;
  sp+=smoothstep(.2,1.,R.y)*.55;
  float F=.042+.7*pow(1.-nv,5.);
  vec3 spc=vec3(1.,.975,.93)*sp*F*glz*uLight*(1.-m.a*.55)*(1.-iron*.6*quiet);
  spc+=gi*F*5.*glz;
  lit+=spc*mix(1.,.55,big)*mix(1.,.3,smoothstep(380.,640.,uT));
  lit+=uHover*vec3(.9,.34,.1)*.25*(.3+pow(1.-nv,2.));
  vec3 col=1.-(1.-clamp(lit,0.,1.))*exp(-em-uFlash*vec3(1.6,.55,.12));
  gl_FragColor=vec4(toS(col),1.);
}`;

  const wallV = `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;gl_Position.z=gl_Position.w*.99999;}`;
  const wallF = `precision highp float;${BB}
uniform sampler2D tBrick,tNoi,tWide,tSmall;uniform vec2 uRes,uPtr;uniform float uLight,uT,uSc;varying vec3 vW;
void main(){
  vec2 s=gl_FragCoord.xy/uRes;vec4 b=texture2D(tBrick,vW.xy/uSc);vec4 n=texture2D(tNoi,vW.xy/1700.+.3);
  vec3 N=normalize(vec3((b.rg-.5)*2.4+vec2((s.x-.5)*-1.1,0.),1.));
  vec3 L=normalize(vec3(-.6+uPtr.x*.6,.75+uPtr.y*.4,.55));float d=max(dot(N,L),0.);
  vec3 a=mix(vec3(.018,.012,.009),mix(vec3(.040,.021,.013),vec3(.092,.050,.030),b.b),b.a);
  a=mix(a,a*vec3(.45,.5,.5),smoothstep(.45,.85,n.b)); // 烟熏
  float vg=1.-dot((s-.5)*vec2(1.25,.8),(s-.5)*vec2(1.25,.8))*1.9;vg=clamp(vg,.12,1.);
  vec4 g=texture2D(tWide,s);
  float sh=max(texture2D(tSmall,s+vec2(-10.,16.)/uRes).a*.85,texture2D(tWide,s+vec2(-14.,34.)/uRes).a*.75);
  vec3 c=a*(.16+.62*d)*uLight*vg*(1.-.85*sh);
  c+=a*g.rgb*(.9+3.6*g.rgb*g.rgb)*(.4+.9*b.a)*(.35+.65*d);
  if(uT>420.){vec3 e=blackbody(uT*.475+(n.b-.5)*120.+b.b*70.-(1.-b.a)*60.);c+=e*.6*vg;}
  // 熔灰釉的零星反光
  float gl1=smoothstep(.62,.9,n.b)*pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),18.);c+=gl1*.03*uLight*vg*b.a;
  gl_FragColor=vec4(toS(1.-exp(-c)),1.);}`;

  const shelfF = `precision highp float;${BB}
uniform sampler2D tNoi,tWide;uniform vec2 uRes;uniform float uLight,uT;uniform vec4 uSpot[6];varying vec3 vW;varying vec3 vN2;varying vec3 vP;
void main(){vec4 n=texture2D(tNoi,vP.xz/300.+vP.y*.01),n2=texture2D(tNoi,vP.xz/90.);
 vec3 a=mix(vec3(.17,.12,.082),vec3(.23,.17,.12),n.b)*(.8+.4*n2.a);
 a*=1.-.3*smoothstep(.5,1.,n2.b);
 float top=step(.5,vN2.y);float sh=1.;vec3 gl=vec3(0.);
 for(int i=0;i<6;i++){vec4 q=uSpot[i];if(q.z<1.)continue;vec2 d=(vP.xz-q.xy-vec2(q.z*.30,-q.z*.05)*top)/vec2(q.z*1.25,q.z*1.0);float r=length(d);
   if(top>.5)sh*=1.-.86*(1.-smoothstep(.45,1.25,r));
   gl+=blackbody(q.w)*exp(-r*r*.9)*.55;}
 vec2 s=gl_FragCoord.xy/uRes;
 vec3 c=a*(top>.5?.62:.30)*uLight*sh+a*gl+a*texture2D(tWide,s).rgb*2.+blackbody(uT*.75+n.b*60.)*.4;
 gl_FragColor=vec4(toS(1.-exp(-c)),1.);}`;
  const shelfV = `varying vec3 vW,vN2,vP;void main(){vP=position;vN2=normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

  const goldV = `attribute vec2 aS;varying vec2 vS;varying vec3 vW;void main(){vS=aS;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
  const goldF = `precision highp float;${BB}
uniform sampler2D tNoi;uniform float uP,uLight;uniform vec2 uPtr;varying vec2 vS;varying vec3 vW;
void main(){if(vS.x>uP)discard;vec4 n=texture2D(tNoi,vW.xy/210.);
 float v=vS.y+(n.r-.5)*.3;if(abs(vS.y)>.86+.3*(n.b-.5))discard;
 vec3 N=normalize(vec3(v*.85+(n.r-.5)*.5,(n.g-.5)*.55,.8));vec3 V=normalize(cameraPosition-vW);vec3 R=reflect(-V,N);
 vec2 c=vec2(-.45,.45)+uPtr*.5;float s=exp(-dot(R.xy-c,R.xy-c)*5.)*2.1+exp(-pow(R.x-.6,2.)*14.)*.8+.22+.25*max(R.y,0.);
 vec3 col=vec3(.95,.62,.20)*s*uLight;float tip=smoothstep(.10,0.,uP-vS.x)*step(uP,1.05);col+=blackbody(980.)*tip*.8;
 gl_FragColor=vec4(toS(1.-exp(-col*1.25)),1.);}`;

  const ironF = `precision highp float;${BB}
uniform sampler2D tWide;uniform vec2 uRes,uPtr;uniform float uLight,uT;varying vec3 vN2,vW;varying vec3 vP;
void main(){vec3 N=normalize(vN2),L=normalize(vec3(-.5+uPtr.x*.6,.7,.6));float d=max(dot(N,L),0.);
 vec3 c=vec3(.075,.062,.055)*(.2+d)*uLight+pow(max(dot(reflect(-L,N),vec3(0,0,1)),0.),12.)*.10*uLight;
 c+=texture2D(tWide,gl_FragCoord.xy/uRes).rgb*.22*(.4+max(-N.y,0.))+blackbody(uT*.72)*.4;gl_FragColor=vec4(toS(1.-exp(-c)),1.);}`;

  const bloomF = `precision highp float;varying vec2 vUv;uniform sampler2D tSmall,tWide;${BB}
void main(){vec3 c=texture2D(tSmall,vUv).rgb*.22+texture2D(tWide,vUv).rgb*.42;c=c*c*1.0+c*.05;gl_FragColor=vec4(sqrt(1.-exp(-c)),1.);}`;
  return { FS, bakeNoise, bakeBrick, maskBlur, maskNor, blur, pieceV, pieceF, wallV, wallF, shelfV, shelfF, goldV, goldF, ironF, bloomF };
})();
