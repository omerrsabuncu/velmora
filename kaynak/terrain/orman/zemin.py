# Örümcek Korusu zemini: yükseklik haritasından ışıklandırılmış orman toprağı, bozuk taş yol, yaprak, su birikintisi, dere.
import numpy as np, cv2, json, subprocess, sys, os
rng=np.random.default_rng(7);K='/home/claude/koru/Velmora/';F=.55   # doku pikseli / dünya birimi
SS=1.5;S=F*SS                                                         # iki kat çözünürlükte boya, sonra küçült
X0,X1,Y0,Y1=2100,8000,0,4100
w,h=int((X1-X0)*S),int((Y1-Y0)*S)
geo=json.load(open('/tmp/koru3/geo.json'))
def up(a,ip=cv2.INTER_CUBIC):return cv2.resize(a,(w,h),interpolation=ip)
def nz(cell,oc=4,seed=0,ro=.5):
    if cell>90 and oc<=4: # geniş gürültü: çeyrek boyda üret
        pass
    r=np.random.default_rng(seed);o=np.zeros((h,w),np.float32);a=1;t=0
    for i in range(oc):
        c=cell*S/2**i
        if c<1.5:break
        g=r.random((int(h/c)+3,int(w/c)+3),dtype=np.float32);W=int(g.shape[1]*c);H=int(g.shape[0]*c)
        b=cv2.resize(g,(W,H),interpolation=cv2.INTER_CUBIC)[:h,:w];o+=a*b;t+=a;a*=ro
    return (o/t).astype(np.float32)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mask=lambda k:up(np.array(geo[k],np.float32).reshape(geo['h'],geo['w']),cv2.INTER_LINEAR)
road=mask('road');zone=mask('zone');bankd=mask('bank');br=mask('bridge')   # yol: kenara uzaklık(+iç), bölge ağırlığı, kıyıya uzaklık
hexc=lambda c:np.array([int(c[i:i+2],16) for i in(4,2,0)],np.float32)/255  # BGR
def ramp(t,cs):
    if t.shape[0]>300:
        o=np.empty(t.shape+(3,),np.float32)
        for y in range(0,t.shape[0],256):o[y:y+256]=ramp(t[y:y+256],cs)
        return o
    t=np.clip(t,0,1)*(len(cs)-1);i=np.minimum(t.astype(np.int32),len(cs)-2);f=(t-i)[...,None];C=np.stack([hexc(c) for c in cs]);return (C[i]*(1-f)+C[i+1]*f).astype(np.float32)
big,med,sml,fine=nz(620,3,1),nz(170,4,2),nz(42,4,3),nz(9,3,4,.7)
H=.55*med*30+sml*11+fine*4.5
col=ramp(np.clip((med*.45+sml*.4+fine*.35-.33)*2.1,0,1),['17130d','2a2117','3c3021','4f4230'])
# yosun ve çürük yaprak bölgeleri, geniş lekeler
moss=sm(.5,.62,big*.45+med*.4+sml*.25-.02+fine*.03);mt=nz(5,2,9,.8)
col=col*(1-moss[...,None]*.86)+ramp(mt*.75+sml*.3,['141d0e','253417','3a4a20','56632e'])*moss[...,None]*.86;H+=moss*(5+mt*7)
damp=sm(.55,.68,nz(410,3,11)*.6+nz(120,3,12)*.4)*(1-moss*.5);col*=(1-.38*damp)[...,None]
# yol: rasgele kırık taşlar (Voronoi), kenarda seyrelir
edge=road+20+(nz(60,3,21)-.5)*58+(sml-.5)*24;core=sm(-14,16,edge)
def vor(cell,seed):
    gx,gy=int(w/(cell*S))+3,int(h/(cell*.8*S))+3;r=np.random.default_rng(seed)
    px=(np.arange(gx)[None]+r.uniform(-.36,.36,(gy,gx))+.5*(np.arange(gy)%2)[:,None]-.5)*cell*S;py=(np.arange(gy)[:,None]+r.uniform(-.34,.34,(gy,gx))-.5)*cell*.8*S
    yy=np.arange(h,dtype=np.float32)[:,None];xx=np.arange(w,dtype=np.float32)[None];cj=(yy/(cell*.8*S)+.5).astype(np.int32);d1=np.full((h,w),1e9,np.float32);d2=d1.copy();ident=np.zeros((h,w),np.int32)
    for a in(-1,0,1):
        for b in(-1,0,1,2):
            j=np.clip(cj+a,0,gy-1);i=np.clip((xx/(cell*S)).astype(np.int32)+b,0,gx-1)
            d=np.hypot(xx-px[j,i].astype(np.float32),(yy-py[j,i].astype(np.float32))*1.18);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));ident=np.where(m,j*gx+i,ident);d1=np.where(m,d,d1)
    return (d2-d1)/S,ident,r.random(gx*gy).astype(np.float32),r.random(gx*gy).astype(np.float32),px,py,gx
gap,idn,ra,rb,px,py,gx=vor(47,31)
gap+=(sml-.5)*9+(fine-.5)*7
ci=np.clip((py.ravel()).astype(int),0,h-1),np.clip((px.ravel()).astype(int),0,w-1)
keep=(edge[ci]+(ra-.5)*46>0)&(rb>.07+.3*(nz(260,2,33)[ci]>.6));kp=keep[idn]
st=sm(2.2,7.5,gap)*kp;sh=sm(1.5,13,gap)
stc=ramp(ra[idn]*.55+sml*.35+fine*.35-.1,['2f2d28','4b473e','625c4f','7c7564']);stc*=(1+.16*(rb[idn]-.5))[...,None]*np.array([1.02,1,.98],np.float32)
stm=sm(.56,.7,nz(70,4,35)*.6+fine*.35+mt*.1);stc=stc*(1-.62*stm[...,None])+ramp(mt,['1c2611','36451d','55632b'])*.62*stm[...,None]
mud=core*(1-moss*.25);col=col*(1-.75*mud[...,None])+ramp(sml*.6+fine*.5,['1b150e','33281b','4b3c29'])*.75*mud[...,None]
H=H*(1-core*.4)-core*7;tiltx=(ra[idn]-.5);H=H+st*(9+sh*7+ra[idn]*7);col=col*(1-st[...,None])+stc*st[...,None]
crk=sm(.018,.0,np.abs(nz(64,4,41)-.5))*st*(rb[idn]>.62);H-=crk*7;col*=(1-.5*crk)[...,None]
# tekerlek izleri
rut=(np.exp(-((road-46)/9)**2))*core*(.4+.8*nz(300,2,43));H-=rut*6;col*=(1-.2*rut)[...,None]
# su birikintileri
pn=nz(190,3,51)*.75+nz(60,2,52)*.25;pud=sm(.63,.69,pn)*(1-st*.75)*sm(-150,-60,road)*(bankd>40);wetr=sm(.57,.65,pn)*sm(-220,-90,road);col*=(1-.32*wetr)[...,None]
# dallar, yapraklar, çakıl: tek tek damgalanır
hc=H.astype(np.float32);img=np.ascontiguousarray(col.astype(np.float32));sd=np.zeros((h,w),np.float32)
def stamp(poly,c,hh,shade=.55):
    x,y,W,Hh=cv2.boundingRect(poly);pad=6;x0,y0,x1,y1=max(0,x-pad),max(0,y-pad),min(w,x+W+pad),min(h,y+Hh+pad)
    if x1<=x0 or y1<=y0:return
    o=poly-np.array([x0,y0]);m=np.zeros((y1-y0,x1-x0),np.uint8);s=m.copy();cv2.fillPoly(s,[o+np.array([2,2])],255);cv2.fillPoly(m,[o],255,cv2.LINE_AA)
    a=img[y0:y1,x0:x1];a*=1-(s.astype(np.float32)/255*shade*.6)[...,None];k=(m.astype(np.float32)/255)[...,None];a*=1-k;a+=k*c;b=hc[y0:y1,x0:x1];b+=k[...,0]*hh
LC=[hexc(c) for c in('352416','493020','5b4228','6d5430','453a22','2a1d13','4d2f1f','5a5030')]
lm=sm(.42,.68,nz(150,3,61));N=105000;xs=rng.integers(0,w,N);ys=rng.integers(0,h,N);ok=(zone[ys,xs]>.12)&(bankd[ys,xs]>6)&(br[ys,xs]<.5)&(rng.random(N)<(.1+.9*lm[ys,xs])*np.where(st[ys,xs]>.5,.35,1)*np.where(core[ys,xs]>.5,.55,1))
A=rng.uniform(0,6.283,N);Lf=rng.uniform(4,8.5,N)*SS*.62;R1=rng.random(N)
for i in np.nonzero(ok)[0]:
    c,s=np.cos(A[i]),np.sin(A[i]);l=Lf[i];q=np.array([(-1,0),(-.35,-.42),(.3,-.34),(1,0),(.3,.36),(-.35,.4)],np.float32)*l;P=np.stack([q[:,0]*c-q[:,1]*s+xs[i],(q[:,0]*s+q[:,1]*c)*.86+ys[i]],1).astype(np.int32)
    stamp(P,LC[int(R1[i]*7.99)]*rng.uniform(.7,1.2),2.5)
N=2600;xs=rng.integers(0,w,N);ys=rng.integers(0,h,N)
for i in range(N): # dal
    if zone[ys[i],xs[i]]<.12 or bankd[ys[i],xs[i]]<8 or br[ys[i],xs[i]]>.5:continue
    if core[ys[i],xs[i]]>.5 and rng.random()<.7:continue
    a=rng.uniform(0,6.28);L=rng.uniform(16,58)*S;n=6;p=np.array([xs[i],ys[i]],float);pts=[p.copy()]
    for _ in range(n):a+=rng.uniform(-.3,.3);p=p+np.array([np.cos(a),np.sin(a)*.86])*L/n;pts.append(p.copy())
    pts=np.array(pts);r=rng.uniform(1.3,3.2)*SS*.6;d=np.gradient(pts,axis=0);nn=np.stack([-d[:,1],d[:,0]],1);nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-6;t=np.linspace(1,.3,n+1)[:,None]*r
    stamp(np.vstack([pts+nn*t,(pts-nn*t)[::-1]]).astype(np.int32),hexc(['3b2f24','51443a','2c2219'][rng.integers(3)])*rng.uniform(.8,1.2),6,.8)
N=9000;xs=rng.integers(0,w,N);ys=rng.integers(0,h,N);pb=sm(.5,.7,nz(130,3,71))
for i in range(N): # çakıl
    near=bankd[ys[i],xs[i]]
    if zone[ys[i],xs[i]]<.12 or near<3 or br[ys[i],xs[i]]>.5 or rng.random()>(.9 if near<60 else .15+.6*pb[ys[i],xs[i]]):continue
    r=rng.uniform(1.6,7.5 if near<60 else 5)*S;a=np.linspace(0,6.283,9)[:-1];k=rng.uniform(.75,1.1,8);P=np.stack([np.cos(a)*r*k+xs[i],np.sin(a)*r*k*.75+ys[i]],1).astype(np.int32);stamp(P,hexc(['56524a','6d675c','47453f'][rng.integers(3)])*rng.uniform(.75,1.15),r*.55,.9)
# ışık: güneş sol üstten
hb=cv2.GaussianBlur(hc,(0,0),.9);gx_=cv2.Sobel(hb,cv2.CV_32F,1,0,ksize=3)/8;gy_=cv2.Sobel(hb,cv2.CV_32F,0,1,ksize=3)/8
nl=(gx_*.62+gy_*.5+1.05)/np.sqrt(gx_**2+gy_**2+1)/1.05
ao=np.clip((hc-cv2.GaussianBlur(hc,(0,0),9*SS*.6))*.026,-.45,.22)
lit=np.clip(.36+.66*np.clip(nl,0,2.1),.15,1.75)*(1+ao);img*=lit[...,None]
img*=np.array([1.04,1.0,.97],np.float32)*1.3;lum=img.mean(2,keepdims=True);img[:]=lum+(img-lum)*.86
sky=ramp(nz(120,2,81),['26302f','3c4a49','5f706c']);rip=.92+.16*nz(26,2,82);img=img*(1-.74*pud[...,None])+sky*rip[...,None]*.74*pud[...,None]
rim=np.clip(sm(.645,.66,pn)-sm(.66,.68,pn),0,1)*(1-st)*(bankd>40)*sm(-150,-60,road);img*=(1-.25*rim)[...,None]
# geniş açık/koyu lekeler: dal aralığından düşen ışık
glowm=sm(.52,.74,nz(480,3,91)*.7+nz(150,3,92)*.3);img*=(.86+.42*glowm)[...,None];img*=np.stack([1-.07*glowm,1+0*glowm,1+.06*glowm],2)
out=cv2.resize(img,None,fx=1/SS,fy=1/SS,interpolation=cv2.INTER_AREA);H1,W1=out.shape[:2];sz=lambda a:cv2.resize(a,(W1,H1),interpolation=cv2.INTER_AREA)
# eski zemin: dere ve köprü kalır, dere derinleşir
from PIL import Image
v=[np.asarray(Image.open(K+'art/valley%d.webp'%i).convert('RGB'))[...,::-1].astype(np.float32)/255 for i in(0,1)];old=np.concatenate(v,1);ox,oy=int(X0*F),int(Y0*F);o=old[oy:oy+H1,ox:ox+W1].copy()
B=sz(bankd);Zm=sz(zone);Br=sm(.35,.75,cv2.GaussianBlur(sz(br),(0,0),2.2))
cols=o.copy();dep=sm(-8,-95,B);g=o.mean(2,keepdims=True);water=(o*.45+g*.55)*np.array([.86,.95,.8],np.float32)
bedp=ramp(sz(fine)*.7+sz(sml)*.4,['141a13','2b3223','4a4b36']);water=bedp*(1-(.45+.5*dep)[...,None])+water*np.array([.72,.8,.66],np.float32)*(.45+.5*dep)[...,None];water*=(1.05-.32*dep)[...,None]
fo=np.exp(-((B+5+(sz(sml)-.5)*14)/2.6)**2)*(sz(nz(33,2,95))>.44);water=water+fo[...,None]*.22
inw=sm(4,-6,B)*(1-Br);res=out*(1-inw[...,None])+water*inw[...,None]
wetb=np.exp(-(np.clip(B,0,None)/26)**2)*(1-inw);res*=(1-.33*wetb)[...,None]
o=o*(1-Br[...,None])+o*np.array([.9,.86,.78],np.float32)*Br[...,None];k=sm(.12,.62,Zm+(sz(med)-.5)*.5)*(1-Br);res=o*(1-k[...,None])+res*k[...,None]
old[oy:oy+H1,ox:ox+W1]=res;old=np.clip(old,0,1)
# hafif keskinlik
bl=cv2.GaussianBlur(old,(0,0),1);old=np.clip(old+(old-bl)*.35,0,1)
for i in(0,1):
    a=(old[:,i*2200:(i+1)*2200,::-1]*255).astype(np.uint8);Image.fromarray(a).save(K+'art/koru_zemin%d.webp'%i,quality=84,method=5)
cv2.imwrite('/tmp/koru3/zemin.jpg',(old*255)[0:2300,1100:4400],[1,88]);print('tamam',os.path.getsize(K+'art/koru_zemin1.webp')//1024)
