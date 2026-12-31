# Tekrarı kıran ek parçalar: kayalar (buz, köz, genel) ve mezarlık/harabe eşyaları.
import sys;sys.path.insert(0,'/home/claude/koru/orman')
from props import *
S2={}
def add(ax=0):
    def f(g):S2[g.__name__]=(g,ax);return g
    return f
ms=lambda mo=.45:mat('mezar%s'%mo,'2a2b2a','62645f','9a9b90',3,(1,1,1.2),.7,.05,mo,('1b2516','3d4c24','677038'))
snow=('8fa3b4','cfdbe4','f4f8fb')
def rocks(m,n,seed,H=1,spread=.62,extra=None):
    for j in range(n):a=j*2.4+seed;stone(h(a,spread*sqrt(j))+Z*.12*H,(u(.35,.85),u(.35,.7),u(.35,.95)*H),m)
    if extra:extra()
for i in range(5):
    def f(i=i):
        m=mat('buzkaya','2f3b47','66788a','a9bac7',2.4,(1,1,1.4),.8,.09,.95,snow,rough=.6);rocks(m,[5,3,7,4,6][i],i*1.7,[1,1.9,.6,1.4,.9][i],[.62,.45,.75,.6,.8][i])
        ic=mat('buz','3e6f8c','8fc3da','e2f6ff',2,(1,1,1),.4,.04,0,rough=.18,edge=.5,wet=.4,transl=.25)
        for k in range([0,5,2,7,3][i]):
            a=u(0,T);p=h(a,u(.5,1.1));t=p+Z*u(.5,1.5)+h(a,u(0,.45));tube([p-Z*.1,p.lerp(t,.6),t],[.17,.13,.01],ic,6,.06,k=1)
        for k in range(6):stone(h(u(0,T),u(.9,1.5))+Z*.03,(u(.12,.26),u(.1,.22),u(.06,.14)),m,det=3)
    S2['buz%d'%i]=(f,0)
    def f(i=i):
        m=mat('kozkaya','0e0c0c','2c2624','5a4a42',2.6,(1,1,1.5),.95,.1,0);rocks(m,[4,6,3,7,5][i],i*1.3,[1.3,.7,1.9,.9,1.1][i],[.55,.8,.42,.75,.6][i])
        g=glow('kor','ff4a08',1.1)
        for k in range(0):
            a=u(-2.8,-.3);r=u(.35,1.25);p=h(a,r)+Z*u(.0,.1);tube(walk(p,h(u(0,T))+Z*.12,u(.3,.7),5,.5),[.02,.035,.03,.035,.025,.008],g,5,.3,k=2)
        for k in range(9):stone(h(u(0,T),u(.9,1.6))+Z*.03,(u(.1,.28),u(.1,.22),u(.07,.18)),m,det=3)
    S2['koz%d'%i]=(f,0)
for i in range(4,7):
    def f(i=i):
        k=rk();rocks(k,[5,2,6][i-4],i,[.7,1.7,.9][i-4],[.8,.5,.55][i-4]);ferns(.8,1.5,3,.5);tufts(.7,1.6,8,.4)
    S2['tas%d'%i]=(f,0)
def slab(p,d,rot=0,tilt=(0,0),m=None):return box(p,d,m or ms(),rot,tilt,.018,.045)
def head(p,w_,H,rot=0,lean=0,kind=0):
    m=ms();slab(p+Z*H*.42,(w_,.17,H*.9),rot,(lean,u(-.06,.06)),m)
    A=Matrix.Rotation(rot,3,'Z')@Matrix.Rotation(lean,3,'X')
    if kind==0:
        q=p+A@v(0,0,H*.84);n=16;c=[q+A@v(cos(pi*k/n)*w_*.5,0,sin(pi*k/n)*w_*.42) for k in range(n+1)];vs=[a+A@v(0,e*.085,0) for e in(-1,1) for a in c];k=n+1
        obj('bas',vs,[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(j,j+k,j+k+1,j+1) for j in range(n)],m,False)
    elif kind==1:slab(p+A@v(0,0,H*1.05),(w_*.32,.15,H*.6),rot,(lean,0),m);slab(p+A@v(0,0,H*1.1),(w_*1.02,.15,w_*.28),rot,(lean,0),m)
def base(r=1.6,n=130):litter(r,n);tufts(.4,r,12,.36)
@add(.35)
def mezarlar():   # yamuk üç mezar taşı
    head(v(-.85,.1),.62,.95,.1,.12,0);head(v(.15,.35),.55,1.25,-.15,-.1,1);head(v(1,-.1),.66,.75,.25,.22,0)
    for x,y in((-.85,-.75),(.95,-.95)):stone(v(x,y,.03),(.42,.75,.13),dirt(),.12)
    base()
@add(.45)
def acikmezar():  # açılmış mezar, kırık tabut
    dk=mat('cukur','020202','060504','0c0906',3,bump=0,edge=0);d=dirt();stone(v(0,-.1,.02),(.62,1.15,.05),dk,.03,det=4)
    for i in range(16):a=i*T/16;stone(v(cos(a)*.95,-.1+sin(a)*1.4,.08),(u(.2,.42),u(.2,.4),u(.12,.3)),d,.3,det=4)
    w=wd();slab(v(1.25,-.3,.28),(.75,1.7,.09),.35,(0,.5),w);slab(v(.05,-.35,.1),(.7,1.4,.08),.1,(.1,.15),w);head(v(0,1.45),.8,1.15,.05,-.14,0)
    skull(v(-.95,-1.35,.02),.8,bone(),.8);base(1.9)
@add(.4)
def lahit():      # yosunlu lahit, kapağı kaymış
    m=ms(.55);slab(v(0,0,.12),(1.5,2.5,.24),0,(0,0),m);slab(v(0,0,.5),(1.15,2.15,.62),0,(0,0),m);slab(v(.24,-.12,.9),(1.32,2.3,.2),.16,(0,.09),m)
    tube([v(.24,.75,1.03),v(.24,-.75,1.0)],[.08,.05],m,8,.1);tube([v(-.1,.4,1.03),v(.58,.42,1.0)],[.06,.06],m,8,.1)
    for i in range(4):e=(-1,1)[i%2];slab(v(e*.62,(-1,1)[i//2]*1.12,.5),(.2,.2,.8),0,(0,0),m)
    for i in range(6):stone(h(u(0,T),1.6)+Z*.04,(.18,.15,.1),m,det=3)
    base(2)
@add(.3)
def turbe():      # küçük taş türbe
    m=ms(.5);dk=mat('karanlik','010101','030303','060505',3,bump=0,edge=0)
    slab(v(0,0,.1),(2.7,2.3,.2),0,(0,0),m);slab(v(0,.1,.28),(2.4,2,.18),0,(0,0),m)
    for j in range(5):
        for i in range(5):
            x=(i-2+.25*(j%2))*.44
            if abs(x)<.42 and j<4:continue
            slab(v(x,-.72,.5+j*.29),(.42,.26,.27),0,(0,0),m)
        for e in(-1,1):
            for i in range(4):slab(v(e*.98,-.4+i*.42,.5+j*.29),(.26,.4,.27),0,(0,0),m)
    stone(v(0,-.55,.85),(.42,.12,.75),dk,.02,det=3);slab(v(0,-.8,1.62),(1.25,.3,.24),0,(0,0),m)
    for e in(-1,1):tube([v(e*.62,-.92,.35),v(e*.62,-.92,1.55)],[.13,.11],m,14,.03);slab(v(e*.62,-.92,1.62),(.36,.36,.14),0,(0,0),m)
    for e in(-1,1):box(v(e*.62,.1,2.12),(1.5,2.2,.14),m,0,(0,e*.52),.02,.03)
    obj('alinlik',[v(-1.1,-.86,1.72),v(1.1,-.86,1.72),v(0,-.86,2.36),v(-1.1,-.7,1.72),v(1.1,-.7,1.72),v(0,-.7,2.36)],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],m,False)
    slab(v(0,-.88,2.6),(.12,.1,.5),0,(0,0),m);slab(v(0,-.88,2.66),(.36,.1,.11),0,(0,0),m);base(2.1,170);ferns(1.5,2.1,5,.45)
@add(.2)
def sutunlar():   # kırık sütunlar, devrik olanıyla
    m=ms(.5)
    for x,y,H in((-1.1,.35,2.5),(.1,.7,1.15),(1.25,.3,1.75)):
        slab(v(x,y,.13),(.8,.8,.26),0,(0,0),m);tube([v(x,y,.2+H*k/6) for k in range(7)],[.31-.008*k for k in range(7)],m,20,.03,.07);
        if H>2:slab(v(x,y,H+.28),(.78,.78,.2),.1,(0,.03),m)
        else:stone(v(x,y,H+.18),(.28,.28,.12),m,.12,det=4)
    tube([v(-.7,-.75,.28),v(.2,-.85,.28),v(1.1,-.98,.28)],[.3,.29,.28],m,20,.03,.07);stone(v(1.6,-.9,.18),(.32,.28,.22),m,.12);base(2.1,150);ferns(.8,2,5,.45)
@add(.25)
def dikili():     # dikilitaş, soluk rünlü
    m=ms(.35);g=glow('run2','4fbfa6',.9);slab(v(0,0,.15),(1.5,1.5,.3),0,(0,0),m);slab(v(0,0,.42),(1.1,1.1,.28),0,(0,0),m)
    b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=4,radius1=.52,radius2=.33,depth=2.7);bmesh.ops.bevel(b,geom=b.edges[:],offset=.04,segments=2,affect='EDGES');me=bpy.data.meshes.new('o');A=Matrix.Rotation(pi/4,3,'Z')
    for q in b.verts:q.co=A@q.co+v(0,0,1.9)
    b.to_mesh(me);me.materials.append(m);bpy.context.scene.collection.objects.link(bpy.data.objects.new('o',me));tube([v(0,0,3.2),v(0,0,3.68)],[.33,.01],m,4,0,k=1)
    for j,k in enumerate((2.75,2.35,1.95,1.55)):
        y=-.255-.062*(3.25-k)*1.0;tube([v(-.09,y,k),v(.1,y,k+.14)],[.02,.02],g,5,.1,k=1);tube([v(.1 if j%2 else -.09,y,k-.05),v(.0,y,k+.1)],[.018,.018],g,5,.1,k=1)
    for i in range(5):stone(h(i*1.3,1.2)+Z*.04,(.2,.17,.13),m,det=3)
    base(1.7)
@add(.3)
def kemikyigin(): # kemik yığını
    b=mat('kemik_m','3d3424','877a5b','c4b792',5,(1,1,1),.6,.03,.45,('1b2516','3d4c24','677038'))
    for i in range(46):
        r=u(0,1.05);a=u(0,T);z=max(.04,.52*(1-r)*u(.4,1.1));p=h(a,r)+Z*z;tube([p,p+(h(u(0,T))+Z*u(-.25,.3))*u(.3,.6)],[u(.035,.06),u(.03,.05)],b,7,.25,k=2)
    for i in range(9):r=u(.1,.95);skull(h(i*2.4,r)+Z*max(.02,.55*(1-r)),u(.62,.85),b,u(-1,1))
    for i in range(5):tube([h(i*.6,.5)+Z*.2,h(i*.6,.85)+Z*.62,h(i*.6,.7)+Z*.95],[.05,.045,.02],b,7,.15)
    base(1.6)
@add(.3)
def parmaklik():  # paslı mezar parmaklığı, kapısı açık
    i_=iron();m=ms(.45)
    for x in(-1.7,-.55,.55,1.7):
        slab(v(x,0,.12),(.42,.42,.24),0,(0,0),m);slab(v(x,0,.75),(.3,.3,1.1),0,(0,u(-.04,.04)),m);slab(v(x,0,1.36),(.42,.42,.13),0,(0,0),m);stone(v(x,0,1.52),(.15,.15,.16),m,.05,det=3)
    def bars(a,b,n):
        for k in(.32,1.02):tube([a+Z*k,b+Z*k],[.025,.025],i_,6,.05,k=1)
        for j in range(n):p=a.lerp(b,(j+.5)/n);H=1.3+u(-.05,.08);tube([p+Z*.08,p+Z*H],[.02,.02],i_,6,.05,k=1);tube([p+Z*H,p+Z*(H+.17)],[.045,.004],i_,6,.05,k=1)
    bars(v(-1.5,0),v(-.75,0),6);bars(v(.75,0),v(1.5,0),6);bars(v(-.42,0),v(-.75,-.75),5);bars(v(.42,0),v(.62,-.85),5);base(1.9);ferns(1.2,1.9,3,.4)
@add(-.2)
def fenerli():    # kuru ağaca asılı solgun fenerler
    m=dd();tp=[];p=[v(-.6,0,-.1),v(-.55,0,.8),v(-.35,.05,1.7),v(.1,0,2.5),v(.8,0,2.95),v(1.5,0,2.9)];tube(p,[.4,.27,.23,.17,.11,.03],m,24,.28,.22,k=6);roots(v(-.6,0),.36,.24,7,m,.4)
    for i in(2,3,4):limb(p[i],v(u(-1,.6),u(-.6,.6),u(.4,1)),u(.9,1.5),.09,m,3,tips=tp)
    g=glow('fener','6fd8a8',1.6);i_=iron()
    for x,z,t in((.75,1.75,2.9),(1.25,2.1,2.85),(-.75,1.55,2.1)):
        c=v(x,-.05,z);strands([(v(x,0,t),c+Z*.22)],i_,.014,0);stone(c,(.1,.1,.14),g,.03,det=3)
        for k in range(6):a=k*T/6;tube([c+h(a,.13)-Z*.17,c+h(a,.13)+Z*.17],[.014,.014],i_,5,0,k=1)
        for e in(-.18,.18):tube([c+Z*e,c+Z*e*1.25],[.16,.1],i_,8,0,k=1)
    base(1.7);beard(tp,18,.5)
@add(.3)
def yikikkule():  # yıkık yuvarlak duvar parçası
    m=ms(.6)
    for j in range(8):
        for i in range(17):
            a=T*(i+.5*(j%2))/17;t=1.2+1.7*max(0,sin(a+.35))**1.4+.35*sin(a*3)
            if j*.27>t:continue
            slab(v(cos(a)*1.2,.25+sin(a)*1.05,.15+j*.27),(.32,.44,.255),a,(u(-.03,.03),0),m)
    for i in range(14):stone(v(u(-1.8,1.8),u(-1.4,-.5),.08),(u(.15,.32),u(.14,.28),u(.12,.25)),m,det=4)
    base(2.1);ferns(1.2,2.1,7,.5)
if __name__=='__main__':
    import time
    for n in (sys.argv[1:] or list(S2)):
        g,ax=S2[n];start(sum(map(ord,n))*11);t=time.time();g();shot(n,512,ax,56);print(n,round(time.time()-t,1),flush=True)
