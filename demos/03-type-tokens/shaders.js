/* 一套自写光照：主光 + 接触硬化软阴影(PCSS) + 解析 AO；字面用高度图做视差凹凸。 */
window.TTGL = {
vert: /* glsl */`
uniform vec3 uCam, uL;
varying vec3 vP, vN, vL, vV, vUp, vW, vHalf;
varying mat3 vR;
#ifdef SORT
  uniform vec3 uHalf;
  #ifdef USE_INSTANCING
    attribute vec4 aTile, aLook, aNb;
  #else
    uniform vec4 uTile, uLook;
  #endif
  varying vec4 vTile, vLook, vNb;
#endif
#ifdef METAL
  attribute vec4 aLook; varying vec4 vLook;
#endif
#ifdef PAPER
  uniform vec2 uSize; uniform vec4 uCurl; uniform float uTuck, uBase; varying vec2 vQ;
  float corner(vec2 q, vec2 c, float a){ float d=dot(abs(q-c),vec2(.75,.66)); float k=smoothstep(1.9,0.,d); return a*k*k; }
  float lift(vec2 q){
    vec2 h=uSize*.5; float y=uBase;
    y+=corner(q,vec2(-h.x,-h.y),uCurl.x)+corner(q,vec2(h.x,-h.y),uCurl.y)+corner(q,vec2(-h.x,h.y),uCurl.z)+corner(q,vec2(h.x,h.y),uCurl.w);
    float t=q.y+h.y; if(uTuck>.5){ y-=1.1*pow(1.-smoothstep(0.,.42,t),2.); y+=.16*exp(-pow((t-.9)*1.6,2.)); }
    return y;
  }
#endif
void main(){
  mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
    M=M*instanceMatrix;
  #endif
  #ifdef PAPER
    vec2 q=position.xz*uSize; float e=.04;
    vec3 p=vec3(q.x,lift(q),q.y);
    vec3 n=normalize(vec3(lift(q-vec2(e,0.))-lift(q+vec2(e,0.)),2.*e,lift(q-vec2(0.,e))-lift(q+vec2(0.,e))));
    vec4 w=M*vec4(p,1.); vQ=q; vP=p; vN=n; vR=mat3(1.); vHalf=vec3(uSize*.5,0.).xzy;
  #else
    vec3 s=vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz));
    vR=mat3(M[0].xyz/s.x,M[1].xyz/s.y,M[2].xyz/s.z);
    vec4 w=M*vec4(position,1.);
    vP=position*s; vN=normalize(normal/s);
    #ifdef SORT
      vHalf=uHalf*s;
    #else
      vHalf=.5*s;
    #endif
  #endif
  #ifdef SORT
    #ifdef USE_INSTANCING
      vTile=aTile; vLook=aLook; vNb=aNb;
    #else
      vTile=uTile; vLook=uLook; vNb=vec4(-9.);
    #endif
  #endif
  #ifdef METAL
    vLook=aLook;
  #endif
  mat3 T=transpose(vR);
  vL=T*uL; vV=T*(uCam-w.xyz); vUp=T*vec3(0.,1.,0.); vW=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`,
depthFrag: `void main(){ gl_FragColor=vec4(1.); }`,
frag: /* glsl */`
precision highp float;
uniform sampler2D uSD, uNoise, uLo, uHi;
uniform mat4 uSM; uniform mat3 uLR; uniform float uRange, uExt, uTop; uniform int uTaps, uPom, uSub; uniform vec3 uClay; uniform vec2 uRes;
varying vec3 vP, vN, vL, vV, vUp, vW, vHalf;
varying mat3 vR;
#ifdef SORT
  varying vec4 vTile, vLook, vNb;
#endif
#ifdef METAL
  varying vec4 vLook;
#endif
#ifdef PAPER
  varying vec2 vQ;
#endif
float sat(float x){ return clamp(x,0.,1.); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }

float shadow(vec3 w, vec3 n){
  vec3 nl=uLR*n; if(nl.z<.04) return 0.;
  vec3 s=(uSM*vec4(w+n*.02,1.)).xyz;
  if(s.x<.0||s.y<.0||s.x>1.||s.y>1.) return 1.;
  vec2 slope=clamp(nl.xy/nl.z,-3.,3.)/uRange;           // 接收面自身的深度斜率
  float a=ign(gl_FragCoord.xy)*6.2832+2.4, sum=0., cnt=0., bias=.022/uRange;
  float R=1.15;
  for(int i=0;i<7;i++){
    float r=sqrt((float(i)+.5)/7.)*R, th=float(i)*2.39996+a; vec2 o=vec2(cos(th),sin(th))*r;
    float d=texture2D(uSD,s.xy+o/uExt).r, ref=s.z+dot(slope,o);
    if(d<ref-bias-r*.012/uRange*4.){ sum+=ref-d; cnt+=1.; }
    if(i==3&&cnt<.5) return 1.;
  }
  if(cnt<.5) return 1.;
  float pen=clamp(sum/cnt*uRange*.2,.018,R*.6), lit=0.;
  for(int i=0;i<24;i++){
    if(i>=uTaps) break;
    float r=sqrt((float(i)+.5)/float(uTaps))*pen, th=float(i)*2.39996+a; vec2 o=vec2(cos(th),sin(th))*r;
    lit+=step(s.z+dot(slope,o)-bias-r*.03/uRange, texture2D(uSD,s.xy+o/uExt).r);
  }
  return lit/float(uTaps);
}

vec3 light(vec3 alb, vec3 n, vec3 nw, vec3 V, float sh, float ao, float rough, float spec){
  vec3 L=vL; float nl=max(dot(n,L),0.);
  float vig=1.13-.36*smoothstep(.15,1.15,length((gl_FragCoord.xy/uRes-vec2(.34,.62))*vec2(1.,.9)));
  vec3 key=vec3(1.,.925,.80)*2.95*vig, sky=vec3(.335,.36,.385)*mix(1.,vig,.6), gnd=vec3(.17,.145,.12);
  vec3 amb=mix(gnd,sky,nw.y*.5+.5)*ao;
  vec3 c=alb*(key*nl*sh+amb);
  vec3 H=normalize(L+V); float nh=max(dot(n,H),0.), a=rough*rough, dd=nh*nh*(a*a-1.)+1.;
  float D=a*a/(3.1416*dd*dd), F=.04+.96*pow(1.-max(dot(V,H),0.),5.);
  c+=key*nl*sh*min(D*F*.25,.6)*spec*.24;
  // 天窗：一块长条柔光箱，给墨面一道反光
  vec3 r=reflect(-V,n); vec3 rw=vR*r; float box=smoothstep(.62-.25*rough,.62+.25*rough+.05,dot(normalize(rw),normalize(vec3(-.25,.8,-.62))));
  c+=vec3(.9,.95,1.)*box*spec*ao*(.012+.5*pow(1.-max(dot(n,V),0.),4.))*(1.-rough);
  return c;
}
// 肩部压高光、趾部压暗部；任何非有限值都落回 0，不让 NaN 漏到画面
vec3 film(vec3 c){ c=vec3(c.r>0.?c.r:0.,c.g>0.?c.g:0.,c.b>0.?c.b:0.); c=min(c,8.); c=c*(c+.045)/(c+.075); c=1.05*c/(1.+.56*c); return pow(c,vec3(1./2.2)); }

#ifdef SORT
float lod, fs; vec2 gl;
vec2 toUV(vec2 q){ return vec2(.5-fs*q.x/(2.*vHalf.x), .5-fs*q.y/(2.*vHalf.z)); }
vec2 glyph(vec2 q){
  vec2 uv=vTile.xy+clamp(toUV(q),.004,.996)*vTile.z;
  return vTile.w>.5 ? textureLod(uHi,uv,lod).rg : textureLod(uLo,uv,lod).rg;
}
float dep(vec2 q, float D){
  vec2 e=vHalf.xz-abs(q); float m=min(e.x,e.y), dish=smoothstep(.028,.085,m/(2.*min(vHalf.x,vHalf.z)));
  return D*dish*(1.-smoothstep(.2,.7,(gl=glyph(q)).r));
}
void main(){
  vec3 n=normalize(vN), V=normalize(vV); vec3 P=vP;
  vec3 nz=texture2D(uNoise,P.xz*.23+vLook.z*7.).rgb, nf=texture2D(uNoise,P.xz*1.3+vLook.z*3.).rgb;
  float up=n.y; fs=up>0.?1.:-1.;
  vec2 buv=toUV(P.xz)*vTile.z, gdx=dFdx(buv), gdy=dFdy(buv);
  vec2 ts=vec2(vTile.w>.5?textureSize(uHi,0):textureSize(uLo,0));
  lod=max(0.,.5*log2(max(dot(gdx*ts,gdx*ts),dot(gdy*ts,gdy*ts)))-.45);
  vec2 jx=dFdx(P.xz), jy=dFdy(P.xz); float ink=0., selfSh=1., ao=1., rough=.86, red=0.;
  bool face=abs(up)>.72;
  float pick=smoothstep(.9,1.,vLook.y); vec3 clay=mix(uClay,vec3(.64,.622,.565),pick)*(1.+(vLook.z-.5)*.2); clay*=mix(vec3(1.03,1.,.93),vec3(.985,1.,1.01),fract(vLook.z*13.7));
  float lead=step(1.5,vLook.w); clay=mix(clay,vec3(.150,.157,.163)*(.85+.4*vLook.z),lead);   // 混在陶字里的铅字：冷、暗、有金属光
  if(face){
    float size=2.*min(vHalf.x,vHalf.z), D=(fs>0.?.05:.062)*size, e=(fs>0.?.016:.012)*size, w=clamp(.5*length(vec2(length(gdx),length(gdy)))/vTile.z*18.,.05,.4);
    vec2 lq=vL.xz/max(abs(vL.y),.25), dq=-V.xz/max(abs(V.y),.3);
    int N=fs>0.?1:uSub; vec3 an=vec3(0.); float aInk=0., aSh=0., aAo=0., aLow=0.; vec2 qs=P.xz;
    for(int k=0;k<4;k++){ if(k>=N) break;                 // 大字：每像素多取几点，笔画轮廓才不起锯齿
      vec2 o=N==1?vec2(0.):N==2?(k==0?vec2(.25,.25):vec2(-.25)):(k==0?vec2(.125,.375):k==1?vec2(-.375,.125):k==2?vec2(.375,-.125):vec2(-.125,-.375));
      vec2 q=P.xz+jx*o.x+jy*o.y; float c=dep(q,D), d=c; int ns=2; vec2 g=gl;
      if(fs<0.){ ns=4; d=0.; float st=D/float(uPom), pd=0., pc=c;
        for(int i=0;i<16;i++){ if(i>=uPom||d>=c) break; pd=d; pc=c; d+=st; q+=dq*st; c=dep(q,D); }
        if(d>0.){ float a=pc-pd, b=d-c, t=a/max(a+b,1e-4); q-=dq*st*(1.-t); d=mix(pd,d,t); g=glyph(q); } }
      float gx, gz;
      if(fs>0.){ gx=2.*(dep(q+vec2(e,0.),D)-d); gz=2.*(dep(q+vec2(0.,e),D)-d); }
      else { gx=dep(q+vec2(e,0.),D)-dep(q-vec2(e,0.),D); gz=dep(q+vec2(0.,e),D)-dep(q-vec2(0.,e),D); }
      vec3 ng=normalize(vec3(gx/(2.*e),fs,gz/(2.*e))); ng.xz+=(nf.xy-.5)*.10; an+=ng;
      float occ=0.; for(int i=1;i<=4;i++){ if(i>ns) break; float h=d*float(i)/float(ns+1); occ=max(occ,((d-h)-dep(q+lq*h,D))/D); }
      aSh+=1.-smoothstep(.02,.4,occ)*(fs>0.?.66:.92);
      float low=d/D; aLow+=low; aAo+=1.-.62*sat(g.g*1.35)*low;
      aInk+=smoothstep(.45-w,.45+w,g.r)*(1.-smoothstep(.25,.6,low)); qs=q;
    }
    float iN=1./float(N); n=normalize(mix(n,normalize(an),smoothstep(.72,.95,abs(up)))); selfSh=aSh*iN; ao*=aAo*iN; float low=aLow*iN;
    float amt=fs>0.?vLook.x:vLook.y;
    float worn=smoothstep(.16,.42,nf.x*.6+nz.y*.5+amt*.26);
    ink=aInk*iN*amt*mix(.72,1.,worn); red=step(.5,vLook.w)*step(vLook.w,1.5)*step(fs,0.);
    clay*=1.-.13*low*(fs>0.?1.:.4);
    P.xz=qs;
  } else {
    float yy=vHalf.y-abs(P.y);                          // 字身：两道刨沟
    float gr=smoothstep(.035,.0,abs(yy-.34))+smoothstep(.02,.0,abs(yy-.42));
    ao*=1.-.4*gr; clay*=.96+.09*texture2D(uNoise,vec2(P.x+P.z,P.y*.12)*1.7+vLook.z).r;
  }
  clay*=.86+.28*nz.x; clay*=1.-.32*smoothstep(.70,.82,nf.z);       // 陶土颗粒
  vec3 nw=vR*n;
  // 解析接触 AO：邻块高出多少、离边多近
  if(vNb.x>-5.){
    float own=vW.y;
    if(face){
      vec4 dh=clamp((vNb-own)*1.3,0.,1.); vec4 ed=vec4(vHalf.x-P.x,vHalf.x+P.x,vHalf.z-P.z,vHalf.z+P.z);
      vec4 o=dh*exp(-ed*3.4)*.62; ao*=(1.-o.x)*(1.-o.y)*(1.-o.z)*(1.-o.w);
    } else {
      float nb=abs(nw.x)>abs(nw.z)?(nw.x>0.?vNb.x:vNb.y):(nw.z>0.?vNb.z:vNb.w);
      float b=nb-own; ao*=b>0.?.5*exp(-b*4.5):1.-.5*exp(b*3.2);
    }
  } else ao*=mix(.35,1.,smoothstep(.2,1.5,vW.y));
  float sh=shadow(vW,normalize(vR*normalize(vN)))*selfSh;
  vec3 inkc=mix(vec3(.0045,.0042,.0045),vec3(.42,.032,.014),red);
  vec3 alb=mix(clay,inkc,ink); rough=mix(mix(.86,.40,lead),mix(.24,.36,nf.y),ink);
  gl_FragColor=vec4(film(light(alb,n,nw,V,sh,ao,rough,mix(mix(.35,4.,lead),.8,ink))),1.);
}
#endif

#ifdef PAPER
void main(){
  vec3 n=normalize(vN), V=normalize(vV);
  vec3 a=texture2D(uNoise,vQ*vec2(.21,.17)).rgb, b=texture2D(uNoise,vQ*vec2(.9,1.6)).rgb;
  vec3 alb=vec3(.825,.822,.765)*(.965+.05*a.x+.04*b.y); alb*=1.-.1*smoothstep(.74,.84,b.z);
  n=normalize(n+vec3(b.x-.5,0.,b.y-.5)*.05);
  vec2 e=vHalf.xz-abs(vQ); alb*=1.-.07*exp(-min(e.x,e.y)*14.);
  float sh=shadow(vW,normalize(vN)), ao=smoothstep(uTop-.75,uTop+.02,vW.y);
  vec3 c=film(light(alb,n,n,V,sh,ao,.95,.15));
  gl_FragColor=vec4(max(c,vec3(.60,.595,.575)),1.);       // 纸面最暗也保住正文对比度
}
#endif

#ifdef METAL
void main(){
  vec3 n=normalize(vN), V=normalize(vV), nw=vR*n;
  vec2 q=vHalf.x>vHalf.z?vW.zx:vW.xz;
  float br=texture2D(uNoise,vec2(q.x*2.6,q.y*.06)).r, bl=texture2D(uNoise,vW.xz*.19).g;
  vec3 alb=vLook.rgb*(.75+.35*br+.2*bl); float rough=mix(.42,.62,br);
  n=normalize(n+vec3((br-.5)*.12,0.,(br-.5)*.12)*vLook.w);
  float sh=shadow(vW,normalize(vR*normalize(vN))), ao=nw.y>.5?mix(.55,1.,smoothstep(.0,uTop,vW.y)):.55;
  vec3 c=light(alb,n,nw,V,sh,ao,rough,vLook.w);
  gl_FragColor=vec4(film(c),1.);
}
#endif`
};
