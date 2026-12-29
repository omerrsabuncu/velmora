// Bölgesel av malzemeleri ve Çırak Scepter simgeleri. Hepsi formülle modellenir, ışın yürütmeyle çizilir.
// Kullanım: BROWSER_PATH=… NODE_PATH=… node terrain/matter.cjs   → art/matter.webp (4×3, 256 px)
const {chromium}=require('playwright'),fs=require('fs')
const frag=`#version 300 es
precision highp float;out vec4 O;uniform int id;uniform vec2 off;
#define R(a) mat2(cos(a),-sin(a),sin(a),cos(a))
float h1(float n){return fract(sin(n)*43758.5453);}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+1.7;a*=.5;}return s;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cone(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return (length(q-d*t)-mix(r,s,t))*.8;}
float ell(vec3 p,vec3 r){float k=length(p/r),l=length(p/(r*r));return k*(k-1.)/l;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float tor(vec3 p,float a,float b){return length(vec2(length(p.xz)-a,p.y))-b;}
float gem(vec3 p,float w,float up,float dn){ // altıgen kristal
 float a=atan(p.z,p.x),s=1.0472;a=mod(a+s*.5,s)-s*.5;float r=length(p.xz)*cos(a);
 return max(max(r-w,(r+(p.y-up)*.52)*.88-.0),-(p.y+dn))*.8;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float shieldD(vec2 p){p.x=abs(p.x);float d=max(p.x-.62,p.y-.72);float c=length(p-vec2(-.42,.18))-1.06;return max(d,p.y<.18?c:d);}
vec2 map(vec3 p){vec2 d=vec2(9.,0.);
 if(id==0){ // Nehir İncisi: açık istiridye içinde inci
  vec3 q=p-vec3(0,-.34,0);float a=atan(q.x,q.z+.62),rib=.022*cos(a*19.);
  float lo=ell(q,vec3(.98,.36,.8));lo=max(lo,q.y-.04);lo=max(lo,-ell(q-vec3(0,.12,0),vec3(.86,.33,.68)));
  d=vec2((lo+rib)*.7,1.);
  vec3 u=p-vec3(0,-.3,-.52);u.yz*=R(-1.12);u-=vec3(0,0,.72);float b=atan(u.x,u.z+.62);
  float hi=ell(u,vec3(.98,.34,.8));hi=max(hi,-u.y-.02);hi=max(hi,-ell(u+vec3(0,.1,0),vec3(.88,.32,.7)));
  d=U(d,vec2((hi+.022*cos(b*19.))*.7,1.));d=U(d,vec2(length(p-vec3(0,-.1,.12))-.36,2.));}
 if(id==1){ // Altın Başak: bağlı üç başak
  for(int k=0;k<3;k++){vec3 q=p;float f=float(k)-1.;q.xy*=R(f*.36-.25);q.x-=f*.1;q.y-=f*f*-.12;
   q.x+=.12*q.y*q.y*(f+.4);d=U(d,vec2(cap(q,vec3(0,-1.15,f*.06),vec3(0,.9,f*.06),.03),3.));
   float y=q.y-.02;float n=clamp(floor(y/.155+.5),0.,6.);
   for(int s=0;s<4;s++){vec3 g=q-vec3(0,n*.155+.04,f*.06);g.xz*=R(float(s)*1.5708+.5);g.x-=.13;g.xy*=R(-.52);
    d=U(d,vec2(ell(g,vec3(.082,.17,.08))*.7,4.));
    d=U(d,vec2(cap(g,vec3(0,.12,0),vec3(.03,.46,0),.007),3.));}
   d=U(d,vec2(ell(q-vec3(0,1.13,f*.06),vec3(.07,.16,.07))*.7,4.));}
  vec3 t=p-vec3(-.13,-.56,0);t.xy*=R(-.25);d=U(d,vec2(tor(t,.2,.06)*.8,5.));d=U(d,vec2(tor(t-vec3(0,.09,0),.19,.05)*.8,5.));}
 if(id==2){ // Ay İpeği: gümüş makarada ışıldayan ipek
  vec3 q=p;q.xy*=R(.5);q.yz*=R(.35);float r=length(q.xz),w=.02*sin(q.y*62.+atan(q.z,q.x)*3.);
  d=vec2(max(r-.55-.1*cos(q.y*2.6)-w,abs(q.y)-.55)*.7,6.);
  float e=max(r-.76,abs(abs(q.y)-.64)-.055)-.03;d=U(d,vec2(e*.8,7.));
  d=U(d,vec2(tor(vec3(q.x,abs(q.y)-.72,q.z),.62,.045),7.));d=U(d,vec2(max(r-.2,abs(q.y)-.86)-.03,7.));
  vec3 s=q-vec3(.6,-.2,.2);float x=s.y+.35;s.x-=.18*sin(x*3.4);s.z-=.1*cos(x*4.);d=U(d,vec2(max(length(s.xz)-.035,abs(s.y+.55)-.62)*.6,6.));}
 if(id==3){ // Kül Postu: rulo kürk ve kayış
  vec3 q=p;q.xy*=R(-.42);q.xz*=R(.5);float a=atan(q.z,q.y),r=length(q.yz);
  float fur=.085*fbm(vec3(q.x*5.,a*9.,r*4.))+.035*vn(vec3(q.x*9.,a*52.,r*9.));
  float sp=.05*sin(a+r*24.)*smoothstep(.75,.95,abs(q.x));
  d=vec2((max(r-.56,abs(q.x)-.95)-.07-fur+sp)*.55,8.);
  vec3 f=q-vec3(.1,-.5,.42);f.yz*=R(-.5);d=U(d,vec2((box(f,vec3(.82,.07,.42),.05)-fur)*.5,8.));
  float b=max(abs(r-.7),abs(abs(q.x)-.42)-.075)-.02;d=U(d,vec2(b*.7,9.));
  vec3 k=vec3(abs(q.x)-.42,q.y-.32,q.z-.68);d=U(d,vec2(max(box(k,vec3(.13,.13,.05),.03),-box(k,vec3(.07,.07,.2),.01)),10.));}
 if(id==4){ // Ham Kehribar
  vec3 q=p;q.xy*=R(.3);float s=ell(q,vec3(.72,.92,.6));
  for(int k=0;k<9;k++){float f=float(k);vec3 n=normalize(vec3(h1(f+.3)-.5,h1(f+7.1)-.5,h1(f+3.7)-.35));s=max(s,dot(q,n)-.52-.16*h1(f*5.));}
  d=vec2((s-.035*fbm(q*4.))*.7,11.);vec3 g=q-vec3(.42,-.66,.3);float s2=ell(g,vec3(.34,.3,.3));
  for(int k=0;k<6;k++){float f=float(k)+20.;vec3 n=normalize(vec3(h1(f)-.5,h1(f+7.)-.5,h1(f+3.)-.5));s2=max(s2,dot(g,n)-.24);}
  d=U(d,vec2((s2-.03*fbm(q*5.))*.7,11.));}
 if(id==5){ // Sis Nilüferi
  vec3 q=p-vec3(0,-.34,0);
  for(int L=0;L<3;L++){float f=float(L),n=f<.5?9.:f<1.5?8.:6.;float s=6.28318/n,a=atan(q.z,q.x)+f*.4;float m=mod(a+s*.5,s)-s*.5;float r=length(q.xz);
   vec3 g=vec3(r*cos(m),q.y,r*sin(m));float tilt=.22+f*.4;g.xy*=R(-tilt);g.x-=.6-f*.1;g.y-=.34*g.x*g.x-.02;
   float w=.25*sqrt(max(0.,1.-pow(abs(g.x)/.56,2.2)));float e=max(abs(g.z)-w,abs(g.x)-.56);
   d=U(d,vec2(max(e,abs(g.y-.7*g.z*g.z)-.018)*.5,12.));}
  d=U(d,vec2(ell(q-vec3(0,.16,0),vec3(.17,.15,.17)),13.));
  vec3 l=q-vec3(0,-.16,0);float rr=length(l.xz),la=atan(l.z,l.x);float pad=max(rr-1.08-.03*sin(la*9.),abs(l.y-.05*sin(la*4.)*rr)-.02);pad=max(pad,-(1.-smoothstep(.12,.2,abs(la-1.1)))*.2+.0);
  d=U(d,vec2(pad*.5,14.));}
 if(id==6){ // Kırık Arma: çatlamış demir kalkan
  vec3 q=p;q.xy*=R(.16);float cr=.1*sin(q.y*9.)+.07*sin(q.y*23.+1.)-.16*q.y+.05;
  float side=q.x<cr?-1.:1.;vec3 g=q;g.x-=side*.07;g.y+=side*.05;g.xy*=R(side*.07);
  float z=.2*(g.x*g.x)+.08*g.y*g.y;float s=shieldD(g.xy);float bite=length(g.xy-vec2(.66,-.36))-.26-.05*sin(atan(g.y+.36,g.x-.66)*7.);
  float cut=max(max(s,-bite),-(abs(q.x-cr)-.0));cut=max(cut,side<0.?q.x-cr+.02:-(q.x-cr)+.02);
  d=vec2(max(cut,abs(g.z+z)-.06)*.6-.01,15.);
  float rim=max(max(abs(s+.07)-.06,-bite),side<0.?q.x-cr+.03:-(q.x-cr)+.03);d=U(d,vec2(max(rim,abs(g.z+z-.04)-.09)*.6-.012,16.));
  vec2 e=vec2(abs(g.x),g.y-.1);float em=min(max(abs(e.y-.1+e.x*.85)-.085,e.x-.4),max(abs(e.y+.17+e.x*.85)-.07,e.x-.3));em=max(em,side<0.?q.x-cr+.03:-(q.x-cr)+.03);
  d=U(d,vec2(max(em,abs(g.z+z-.07)-.06)*.6-.01,16.));}
 if(id==7){ // Kırağı Kristali
  d=vec2((ell(p-vec3(0,-.8,0),vec3(.62,.22,.45))-.06*fbm(p*6.))*.7,17.);
  for(int k=0;k<7;k++){float f=float(k);vec3 q=p-vec3((h1(f*3.1)-.5)*.5,-.85,(h1(f*1.7)-.5)*.35);float a=k==0?.06:(f-3.5)*.27;q.xy*=R(a);q.yz*=R((h1(f*9.)-.5)*.5);q.xz*=R(f);
   float H=k==0?1.72:.62+.75*h1(f*4.7);d=U(d,vec2(gem(q,k==0?.21:.1+.07*h1(f*2.),H,.1),18.));}}
 if(id==8){ // Lav Camı: içinden kor geçen siyah cam
  vec3 q=p;q.xy*=R(-.38);q.xz*=R(.5);float s=ell(q,vec3(.62,1.12,.42));
  for(int k=0;k<13;k++){float f=float(k)+4.;vec3 n=normalize(vec3(h1(f)-.5,(h1(f+7.)-.5)*.6,h1(f+3.)-.5));s=max(s,dot(q,n)-.27-.17*h1(f*5.));}
  s=max(s,-(length(q-vec3(.72,.1,.35))-.4));d=vec2((s-.012*fbm(q*9.))*.7,19.);}
 if(id==9){ // Kızıl Sancak Parçası: kırık gönderde yırtık bez
  vec3 q=p;q.xy*=R(.12);float w=.09*sin(q.x*5.+q.y*2.)+.05*sin(q.x*11.-q.y*3.);
  float lo=-.62+.22*sin(q.x*7.+1.)+.13*sin(q.x*19.)+.3*q.x;float rt=.62+.07*sin(q.y*13.)+.05*sin(q.y*29.);
  float e=max(max(q.y-.62,lo-q.y),max(-.7-q.x,q.x-rt));float hole=length(q.xy-vec2(.36,-.16))-.09-.03*sin(atan(q.y+.16,q.x-.36)*5.);e=max(e,-hole);
  d=vec2(max(e,abs(q.z-w)-.018)*.45,20.);
  d=U(d,vec2(cap(q,vec3(-1.02,.7,.0),vec3(.92,.7,0.),.058+.008*sin(q.x*30.))*.8,21.));d=U(d,vec2(ell(q-vec3(-1.1,.7,0),vec3(.17,.1,.1)),22.));
  for(int k=0;k<4;k++)d=U(d,vec2(tor((q-vec3(-.55+float(k)*.36,.68,0)).yxz,.085,.025),22.));}
 if(id==10){ // Çırak Scepter: tunç başlı kısa asa
  vec3 q=p;q.xy*=R(.72);float r=length(q.xz);
  d=vec2(cap(q,vec3(0,-1.35,0),vec3(0,.55,0),.062)*.9,9.);
  float tw=max(abs(r-.075)-.02-.01*sin(q.y*60.+atan(q.z,q.x)*2.),abs(q.y+.72)-.3);d=U(d,vec2(tw*.7,5.));
  d=U(d,vec2(tor(q-vec3(0,-.38,0),.075,.035),22.));d=U(d,vec2(tor(q-vec3(0,-1.05,0),.075,.035),22.));
  d=U(d,vec2(ell(q-vec3(0,-1.38,0),vec3(.1,.14,.1)),22.));d=U(d,vec2(cone(q,vec3(0,.42,0),vec3(0,.68,0),.08,.17),22.));d=U(d,vec2(tor(q-vec3(0,.68,0),.16,.035),22.));
  float a=atan(q.z,q.x);float s=1.5708;float m=mod(a+s*.5,s)-s*.5;vec3 g=vec3(r*cos(m),q.y-.98,r*sin(m));
  float arc=abs(length(g.xy-vec2(.02,0))-.29)-.045;d=U(d,vec2(max(arc,abs(g.z)-.035)*.8-.01,22.));
  d=U(d,vec2(length(q-vec3(0,.97,0))-.185,23.));d=U(d,vec2(cone(q,vec3(0,1.24,0),vec3(0,1.5,0),.07,.008),22.));}
 return d;}
vec3 nor(vec3 p){vec2 e=vec2(.0016,0);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<6;i++){float h=.05*float(i);s+=(h-map(p+n*h).x)*w;w*=.72;}return clamp(1.-1.9*s,.12,1.);}
float sha(vec3 p,vec3 l){float r=1.,t=.04;for(int i=0;i<34;i++){float h=map(p+l*t).x;r=min(r,9.*h/t);t+=clamp(h,.02,.12);if(r<.02||t>2.4)break;}return clamp(r,.12,1.);}
void main(){vec2 uv=(gl_FragCoord.xy+off-256.)/256.;float el=id==0?.5:id==5?.72:id==7?.22:id==3?.2:.06;vec3 ctr=id==0?vec3(0,-.12,0):id==1?vec3(-.1,.2,0):id==5?vec3(0,.02,0):id==7?vec3(0,.0,0):id==9?vec3(0,.05,0):id==10?vec3(-.02,.03,0):vec3(0);float zo=id==3?1.42:id==8?1.05:id==4?1.12:id==6?1.02:id==1?1.42:id==10?1.3:1.25;
 vec3 W=vec3(0,-sin(el),-cos(el)),V=vec3(0,cos(el),-sin(el));vec3 ro=ctr-W*4.4,rd=normalize(W*4.4+vec3(uv.x*zo,0,0)+V*uv.y*zo);
 float t=2.4;vec2 m=vec2(1.);float near=9.;for(int i=0;i<190;i++){m=map(ro+rd*t);near=min(near,m.x);if(m.x<.0012||t>7.)break;t+=m.x*.75;}
 if(t>7.||m.x>.02){float g=0.;vec3 c=vec3(0);if(id==2)c=vec3(.5,.6,.95);if(id==7)c=vec3(.2,.5,.8);if(id==8)c=vec3(.9,.25,.05);if(id==5)c=vec3(.3,.55,.6);
  O=vec4(c*.22*exp(-near*9.),1.);return;}
 vec3 p=ro+rd*t,n=nor(p),v=-rd;int k=int(m.y+.5);float f1=fbm(p*7.),f2=fbm(p*23.);
 vec3 a=vec3(.4);float ro_=.5,met=0.,em=0.;vec3 ec=vec3(0),sss=vec3(0);float bump=.12;
 if(k==1){a=mix(vec3(.42,.37,.31),vec3(.2,.2,.22),f1);if(dot(n,v)>0.&&abs(p.z)<2.){}ro_=.35;sss=.1*vec3(.6,.5,.55);bump=.2;}
 if(k==2){float q=dot(n,v);a=mix(vec3(.8,.76,.72),vec3(.82,.68,.76),pow(1.-q,2.));a=mix(a,vec3(.62,.8,.82),.35*sin(n.y*5.+n.x*3.)*.5+.17);ro_=.12;sss=vec3(.18,.15,.16);bump=0.;}
 if(k==3){a=vec3(.62,.44,.16);ro_=.6;}if(k==4){a=mix(vec3(.86,.55,.14),vec3(.6,.32,.07),f2);ro_=.38;sss=vec3(.18,.09,.01);}
 if(k==5){a=vec3(.33,.2,.1)*(.7+.6*f2);ro_=.7;bump=.4;}
 if(k==6){a=mix(vec3(.38,.43,.62),vec3(.6,.64,.8),f1);ro_=.2;sss=vec3(.1,.13,.24);bump=.05;}
 if(k==7){a=vec3(.62,.64,.68)*(.65+.5*f1);ro_=.25;met=1.;bump=.25;}
 if(k==8){a=mix(vec3(.1,.095,.09),vec3(.42,.4,.38),smoothstep(.3,.75,f1));a=mix(a,vec3(.5,.24,.12),.35*smoothstep(.62,.8,fbm(p*3.+4.)));ro_=.85;bump=.7;}
 if(k==9){a=vec3(.26,.14,.075)*(.6+.8*f1);ro_=.5;bump=.35;}
 if(k==10||k==22){a=vec3(.7,.44,.19)*(.55+.65*f1);ro_=.28;met=1.;bump=.3;}
 if(k==11){float th=clamp(1.-dot(n,v),0.,1.);float dp=fbm(p*2.2+2.);a=mix(vec3(.5,.19,.02),vec3(.16,.035,.004),smoothstep(.35,.7,dp));ro_=.1;sss=vec3(.8,.3,.02)*(.12+.6*th*th)*(.4+f1)+vec3(.9,.45,.06)*.35*smoothstep(.52,.7,dp);bump=.16;}
 if(k==12){float d0=length(p.xz);a=mix(vec3(.86,.93,.95),vec3(.42,.6,.72),smoothstep(.15,.95,d0)*.7+.3*f1);ro_=.45;sss=vec3(.1,.17,.2);bump=.08;}
 if(k==13){a=vec3(.9,.7,.25);ro_=.5;sss=vec3(.3,.2,.02);bump=.6;}if(k==14){a=mix(vec3(.1,.2,.14),vec3(.2,.32,.2),f1);ro_=.35;}
 if(k==15){a=mix(vec3(.2,.19,.19),vec3(.3,.14,.08),smoothstep(.5,.72,f1));ro_=.42;met=.75;bump=.5;}
 if(k==16){a=mix(vec3(.6,.5,.34),vec3(.24,.16,.1),smoothstep(.45,.75,f1));ro_=.3;met=1.;bump=.35;}
 if(k==17){a=vec3(.72,.82,.88);ro_=.6;bump=.5;}
 if(k==18){float th=pow(1.-max(dot(n,v),0.),1.4);float iv=abs(fbm(p*5.)-.5);a=mix(vec3(.07,.22,.4),vec3(.6,.85,1.),th);ro_=.05;sss=vec3(.05,.2,.36)*(.3+.9*fbm(p*4.))+.3*smoothstep(.06,.0,iv)*vec3(.5,.8,1.)+.12*smoothstep(-.2,.8,p.y)*vec3(.6,.9,1.);bump=.08;}
 if(k==19){a=vec3(.035,.032,.036);ro_=.07;float ve=abs(fbm(p*2.6+3.)-.5);em=smoothstep(.045,.0,ve)*1.5+.22*smoothstep(.13,.0,ve);ec=mix(vec3(1.,.2,.03),vec3(1.,.72,.25),smoothstep(.03,.0,ve));bump=.05;}
 if(k==20){vec3 q=p;q.xy*=R(.12);a=vec3(.46,.035,.03)*(.55+.8*f1);vec2 e=q.xy-vec2(-.1,.06);float ex=abs(e.x);float pk=.02+.2*abs(cos(ex*13.))*step(ex,.27);float s=max(max(e.y-pk,-.2-e.y),ex-.27);s=max(s,-(max(abs(e.y+.12)-.018,ex-.22)));
  float edge=abs(q.y-.5)-.03;if(min(s,edge)<0.){a=vec3(.72,.48,.17)*(.6+.6*f2);met=.5;}ro_=.65;bump=.35;}
 if(k==21){a=vec3(.24,.15,.09)*(.6+.8*f1);ro_=.6;bump=.5;}
 if(k==23){a=mix(vec3(.12,.36,.4),vec3(.3,.62,.6),f1);ro_=.1;sss=vec3(.03,.14,.15);bump=.04;}
 vec2 e=vec2(.01,0);float q0=fbm(p*17.);n=normalize(n-bump*vec3(fbm((p+e.xyy)*17.)-q0,fbm((p+e.yxy)*17.)-q0,fbm((p+e.yyx)*17.)-q0)*5.);
 vec3 L=normalize(vec3(-.55,.85,.75)),F=normalize(vec3(.9,.1,.35));float A=ao(p,n),S=sha(p+n*.01,L);
 float nl=max(dot(n,L),0.),g=mix(160.,6.,sqrt(ro_));vec3 H=normalize(L+v),H2=normalize(F+v);float fr=pow(1.-max(dot(n,v),0.),4.);
 vec3 spc=mix(vec3(.06+.5*(1.-ro_)*.3),a*1.5,met);
 vec3 c=a*(1.-.55*met)*(nl*S*vec3(1.75,1.55,1.3)+max(dot(n,F),0.)*vec3(.22,.27,.42)+A*vec3(.13,.13,.16)*(1.+n.y));
 c+=spc*(pow(max(dot(n,H),0.),g)*S*(1.5+3.*(1.-ro_))*vec3(1.,.93,.82)+pow(max(dot(n,H2),0.),g*.6)*vec3(.35,.45,.7)*.8+fr*vec3(.5,.55,.68)*(.4+.6*(1.-ro_)));
 if(met>.3){vec3 r=reflect(rd,n);float env=smoothstep(-.3,.9,r.y)*(.55+.45*sin(r.x*4.+r.z*3.));c+=a*env*.75*met;}
 c+=sss*(.55+.6*A);c*=mix(.35,1.,A);c+=em*ec;
 c*=.8;c=c*(2.1*c+.05)/(c*(2.0*c+.62)+.17);c=pow(clamp(c,0.,1.),vec3(1./1.12));c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.88);c*=1.-.28*dot(uv,uv)*step(uv.y,0.);O=vec4(c,1.);}`
;(async()=>{const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await b.newPage();p.on('console',m=>console.log(m.text()))
const only=process.argv[2]?.split(',').map(Number)
const url=await p.evaluate(async([src,only])=>{
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('webgl2',{preserveDrawingBuffer:true});if(!g)throw Error('webgl2 yok')
 const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o}
 const pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));g.attachShader(pr,sh(g.FRAGMENT_SHADER,src));g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));g.useProgram(pr);g.viewport(0,0,512,512)
 const o=document.createElement('canvas');o.width=1024;o.height=768;const x=o.getContext('2d');x.fillStyle='#050404';x.fillRect(0,0,1024,768);x.imageSmoothingQuality='high'
 for(let k=0;k<11;k++){if(only&&!only.includes(k))continue
  g.uniform1i(g.getUniformLocation(pr,'id'),k)
  for(let s=0;s<2;s++){g.uniform2f(g.getUniformLocation(pr,'off'),s*.5,s*.5);g.drawArrays(g.TRIANGLES,0,3);g.finish()
   x.globalAlpha=1/(s+1);x.drawImage(c,k%4*256,(k>>2)*256,256,256);await new Promise(r=>setTimeout(r,5))}}
 return o.toDataURL('image/webp',.93)},[frag,only])
fs.writeFileSync('art/matter.webp',Buffer.from(url.split(',')[1],'base64'));await b.close()})()
