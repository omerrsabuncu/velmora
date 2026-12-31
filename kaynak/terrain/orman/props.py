import sys;sys.path.insert(0,'/home/claude/koru/orman')
from lib import *
rk=lambda:mat('kaya_k','1b1c1a','45463f','77736a',2.2,(1,1,1.4),.8,.09,.74,('172010','37481c','5f6d2c'))
bk=lambda:mat('kabuk_k','130e0a','38291e','665340',4.2,(3.2,3.2,.55),1,.09,.8,('172010','35461b','5c6a2a'))
dd=lambda:mat('olu_k','191512','473e37','83766a',4,(3,3,.6),.95,.07,.5,('1a2212','3b4a20','646c33'))
wd=lambda:mat('tahta_k','1a130e','46372a','78654f',3.2,(1,9,9),.7,.03,.55,('1a2212','3b4a20','646c33'))
fe=lambda:Leaves(leafm('egrelti',('142010','30481d','5f7631')))
gr=lambda:Leaves(leafm('ot',('18220f','3b4a1f','77803c')))
def ferns(r0,r1,n,L=.55):
    a=fe()
    for i in range(n):fern(h(u(0,T),u(r0,r1)),L*u(.6,1.15),a,9)
    a.done()
def tufts(r0,r1,n,L=.45):
    a=gr()
    for i in range(n):grass(h(u(0,T),u(r0,r1)),L*u(.6,1.2),a,22,.4)
    a.done()
def roots(p,R0,r,n,m,z=.5):
    a0=u(0,T)
    for i in range(n):
        a=a0+i*T/n+u(-.25,.25);b=a+u(-.5,.5);k=u(.75,1.2)
        tube([p+h(a,R0*.35)+Z*z,p+h(a,R0*.95)+Z*z*.42,p+h((a+b)/2,R0*1.7*k)+Z*.07,p+h(b,R0*2.7*k)-Z*.02,p+h(b+u(-.3,.3),R0*3.6*k)-Z*.14],[r*.75,r*.6,r*.38,r*.2,.02],m,14,.28,.12)
def limb(p,d,L,r,m,deep=3,wob=.24,up=.02,tips=None,n=6):
    q=walk(p,d,L,n,wob,up);tube(q,[r*(1-.82*i/n) for i in range(n+1)],m,max(6,int(9+r*22)),.2,.08,k=4 if deep>1 else 2)
    if tips is not None and deep<=1:tips+=q[2:]
    if deep>1:
        for i in range(2,n+1):
            for j in range(1 if i<n else 2):
                f=(q[i]-q[i-1]).normalized();limb(q[i],f+jit(.95),L*u(.38,.62),max(.012,r*(1-.8*i/n)*.72),m,deep-1,wob*1.15,up,tips,max(3,n-1))
    return q
CAM=v(0,-1,.646).normalized()
def facecam(vs,q):
    a,b,c=vs[q[0]],vs[q[1]],vs[q[2]];return q if (b-a).cross(c-a).dot(CAM)>0 else q[::-1]
def trunk(H,r,lean,m,n=8,flare=1.7,wob=.16,tap=.62):
    p=walk(-Z*.12,Z+lean,H,n,wob,.1);tube(p,[r*(flare if i==0 else 1.12 if i==1 else 1-tap*(i-1)/(n-1)) for i in range(n+1)],m,30,.24,.2,k=6);return p
def drape(tips,m,n,w=.012):
    ps=[]
    for i in range(n):
        a,b=R.choice(tips),R.choice(tips)
        if .4<(a-b).length<2.6:ps.append((a,b))
    strands(ps,m,w,.1)
S={}
def reg(ax=0):
    def f(g):S[g.__name__]=(g,ax);return g
    return f
@reg()
def agkapi():      # iki ölü ağaç arasında dev ağ
    m=dd();tp=[]
    for e in(-1,1):
        b=v(e*1.75,u(-.2,.2));p=[b-Z*.1,b+v(e*.1,0,.8),b+v(-e*.02,.05,1.8),b+v(-e*.35,0,2.8),b+v(-e*.95,.05,3.55),b+v(-e*1.55,0,3.95)]
        tube(p,[.4,.27,.22,.18,.12,.04],m,24,.25,.18,k=6);roots(b,.34,.24,6,m,.35)
        for i in(2,3,4):limb(p[i],v(e*u(.2,1),u(-.5,.5),u(.4,1)),u(.8,1.4),.08,m,2,tips=tp)
    web(v(0,0,1.75),X,Z,1.62,1.65,silk(),15,21,.03,.012);web(v(.9,.5,.8),X,Z,.8,.75,silk(),8,13,.2,.009)
    sheet(v(-1.6,-.05,.05),v(-1,-.4,.02),v(-.5,0,1),v(-1.6,0,1.3),silk(),12,.55)
    cocoon(v(.55,-.12,1.3),.16,.32,silk());cocoon(v(-.6,-.1,2.3),.12,.22,silk());litter(2,200);ferns(1.4,2.2,4,.45)
@reg(.25)
def kozaagaci():   # eğik ölü ağaçtan sarkan kozalar
    m=dd();tp=[];p=[v(-1.3,0,-.1),v(-1.25,0,.9),v(-1,0,1.9),v(-.35,0,2.8),v(.65,.05,3.2),v(1.7,0,3.05),v(2.3,.05,2.75)]
    tube(p,[.5,.33,.29,.24,.18,.11,.03],m,26,.28,.22,k=6);roots(v(-1.3,0),.42,.28,7,m,.45)
    for i in(2,3,4,5):limb(p[i],v(u(-.3,.7),u(-.8,.8),u(.4,1)),u(.9,1.7),.1,m,2,tips=tp)
    s=silk();ps=[]
    for x,z,r,H in[(-.1,1.55,.26,.55),(.62,1.75,.33,.7),(1.25,1.25,.2,.42),(1.85,1.75,.17,.36)]:
        top=v(x,0,z+H*.9);cocoon(v(x,0,z),r,H,s)
        for k in range(4):ps.append((top,v(x+u(-.12,.12),u(-.05,.05),3.05)))
    strands(ps,s,.014,.01);drape(tp,s,26);sheet(v(-.95,.1,2),v(-.3,0,2.7),v(.2,.1,2.3),v(-.8,0,1.2),s,12,.5)
    litter(1.9,200);tufts(.8,1.9,7,.4)
@reg(-.2)
def yumurta():     # yerdeki yumurta keseleri
    s=silk()
    for i in range(11):
        a=i*2.4;r=u(.2,.4);cocoon(h(a,.28*sqrt(i)*1.05)+Z*r*.75,r,r*u(.95,1.35),s)
    for i in range(7):
        a=i*.9;sheet(h(a,.55)+Z*.55,h(a+.5,.55)+Z*.5,h(a+.6,1.45)+Z*.02,h(a-.1,1.4)+Z*.02,s,10,.42,.05)
    for i in range(4):stone(h(u(0,T),1.35)+Z*.08,(.25,.2,.2),rk(),det=4)
    litter(1.8,160);tufts(1.1,1.7,6,.35)
@reg(.35)
def in_():         # örümcek ini: ağla çevrili oyuk
    k=rk()
    for i in range(11):
        a=pi*i/10;stone(v(cos(a)*1.15,.15+u(-.1,.2),sin(a)*1.05+.12),(u(.42,.65),u(.5,.85),u(.4,.62)),k,.3)
    for i in range(7):stone(v(u(-1.5,1.5),u(.7,1.5),u(.2,.9)),(u(.6,.9),u(.5,.9),u(.5,.8)),k)
    dk=mat('karanlik','010101','030303','060505',3,bump=0,edge=0);stone(v(0,.62,.5),(.95,.35,.95),dk,.05)
    s=silk();c=v(0,.12,.52)
    for i in range(9):
        a=pi*i/8-.05;b=pi*(i+.8)/8-.05
        if i in(3,4,5):continue
        sheet(c+v(cos(a)*.42,-.02,sin(a)*.42),c+v(cos(b)*.42,-.02,sin(b)*.42),v(cos(b)*1.35,-.65,sin(b)*1.2+.05),v(cos(a)*1.35,-.65,sin(a)*1.2+.05),s,10,.4,.02)
    strands([(c+h(0,0)+v(cos(a)*.6,0,sin(a)*.6),v(cos(a)*u(1.4,2),-u(.6,1.2),max(0,sin(a)*1.3))) for a in[u(0,pi) for _ in range(34)]],s,.011,.04)
    bn=bone();skull(v(.75,-1.05,0),.55,bn,.5);tube([v(-.7,-1.1,.05),v(-.25,-1.25,.05)],[.05,.04],bn,8);litter(1.9,160);ferns(1.5,2,5,.5)
@reg()
def devrik():      # devrilmiş dev gövde, kökleri havada
    m=bk();p=[v(-2.1,.2,.62),v(-1.2,.12,.58),v(-.2,0,.52),v(.8,-.05,.46),v(1.7,-.02,.4),v(2.3,.05,.36)]
    tube(p,[.62,.5,.46,.42,.36,.3],m,32,.2,.2,k=7)
    dk=mat('oyuk','050302','0b0705','140d08',4,bump=.5,edge=0);stone(v(2.36,.06,.36),(.12,.25,.25),dk,.05)
    for i in range(16):
        a=i*2.4;d=v(-u(.2,.6),cos(a),sin(a));q=v(-2.1,.2,.62)+v(0,cos(a),sin(a))*.35;tube([q,q+d*.55,q+d*u(.8,1.25)+jit(.25),q+d*u(1.2,1.7)+jit(.4)],[.2,.13,.07,.015],dd(),10,.3,.1)
    for i in(1,2,3):limb(p[i]+Z*.35,v(u(-.2,.6),u(-.2,.6),1),u(.7,1.3),.1,m,2)
    s=silk();sheet(v(-.6,-.3,.85),v(.7,-.35,.75),v(.8,-1.05,.02),v(-.8,-1.1,.02),s,14,.5,.04);web(v(1.35,-.55,.42),X,Z,.55,.42,s,8,13,.1,.009)
    cap=mat('mantarkahve','3a2110','75502b','b08a56',6,bump=.3)
    for i in range(9):stone(v(u(-1.4,1.6),-.42,u(.45,.75)),(.14,.13,.045),cap,.08,det=3)
    litter(2.1,200);ferns(.9,2.1,9,.5)
@reg(.3)
def iskelet():     # yosunlu dev iskelet
    b=mat('kemik_k','3d3424','857758','bdb08e',5,(1,1,1),.6,.03,.72,('1a2212','3b4a20','646c33'));bones(v(.2,0),1.45,b,.12);s=silk()
    strands([(v(u(-1.2,1.2),u(-.3,.3),u(.5,.95)),v(u(-1.6,1.6),u(-1,.6),.03)) for _ in range(26)],s,.01,.08);sheet(v(-.6,-.1,.95),v(.3,-.05,.95),v(.35,-.75,.05),v(-.7,-.75,.05),s,12,.55,.03)
    litter(2,170);tufts(.4,1.9,12,.45);ferns(1.1,1.9,4,.45)
@reg(.4)
def kervan():      # ağ sarılmış, çökmüş araba
    w=wd();i_=iron()
    for i in range(7):box(v(0,(i-3)*.2,.52+(i-3)*.07),(2.7+u(-.3,.1),.18,.07),w,u(-.02,.02),(.33,0),.03,.02)
    for e in(-1,1):
        for j in range(3 if e>0 else 2):box(v(u(-.1,.1),e*.72,.66+e*.24+j*.2),(2.6 if e>0 else u(1,1.8),.07,.18),w,0,(.2,u(-.04,.04)),.03,.02)
    def wheel(c,r,A,B):
        n=28;pts=[c+(A*cos(T*i/n)+B*sin(T*i/n))*r for i in range(n+1)];tube(pts,[.06]*(n+1),w,8,.1,k=2);tube([c+(p-c)*1.09 for p in pts],[.026]*(n+1),i_,6,.05,k=2)
        for i in range(8):d=A*cos(T*i/8)+B*sin(T*i/8);tube([c,c+d*r],[.045,.035],w,7,.1)
        D=A.cross(B);tube([c-D*.13,c+D*.15],[.14,.12],w,12,.05)
    wheel(v(-.8,.95,.62),.6,X,Z);wheel(v(.95,.93,.55),.58,X,(Z+Y*.2).normalized());wheel(v(-1.15,-1.25,.1),.58,X,(Y+Z*.12).normalized())
    for x in(-1.1,-.4,.35,1.05):
        n=9;tube([v(x,-.75*cos(pi*i/n)*-1,.75+sin(pi*i/n)*1.05+(.24 if i>4 else 0)) for i in range(n+1 if x<.5 else 6)],[.035]*(n+1 if x<.5 else 6),w,7,.15,k=3)
    cl=mat('bez','1f1b17','4d443a','7a6d5a',4,(1,1,1),.6,.03,.35)
    a=[v(x,.35,1.72) for x in(-1.15,.3)];sheet(a[0],a[1],v(.4,-.75,.95),v(-1.1,-.72,.8),cl,18,.22,-.12,.06);s=silk()
    sheet(v(-.9,-.3,1.7),v(.9,-.2,1.5),v(1.5,-1.3,.02),v(-.2,-1.45,.02),s,18,.62,.03)
    strands([(v(u(-1.2,1.1),u(-.4,.7),u(1.1,1.8)),v(u(-1.9,1.9),u(-1.6,-.6),.03)) for _ in range(30)],s,.011,.06);cocoon(v(.3,.05,.95),.24,.5,s)
    for i in range(7):box(h(u(-2.6,-.4),u(1.1,1.8))+Z*.05,(u(.3,.9),.12,.05),w,u(0,3),(0,0),.03,.02)
    box(v(1.75,-.55,.24),(.5,.45,.46),w,.4,(.05,.1),.02,.03);litter(2.1,190);tufts(1,2,8,.4)
@reg(.15)
def kutuk():       # dev kütük, soluk ışıyan mantarlar
    m=bk();tube([v(0,0,-.1),v(0,0,.35),v(.03,0,.8),v(.02,.02,1.12)],[1,.78,.7,.72],m,40,.22,.3,k=8);roots(O_,.75,.32,9,m,.42)
    ic=mat('ozodun','2b1c10','6b4d30','9d7a50',7,(1,1,1),.8,.05,.45);stone(v(.02,.02,1.08),(.62,.6,.12),ic,.35)
    for i in range(9):a=i*.7;box(v(cos(a)*.6,sin(a)*.6,1.15),(.12,.1,u(.2,.6)),m,a,(u(-.2,.2),u(-.2,.2)),.06,.03)
    mush(26,.72,1.5,.3);s=silk();sheet(v(-.6,-.35,1.1),v(.2,-.6,1.1),v(.3,-1.3,.02),v(-1.1,-1.1,.02),s,12,.55,.02);litter(1.9,170);ferns(1.1,1.8,6,.45)
O_=v(0,0,0)
def mush(n,r0,r1,S,c='4fd0b4',p=O_):
    g=glow('isik'+c,c,1.5);cp=mat('sapka','14211f','3a5550','8fae9f',9,bump=.8,edge=.1,transl=.35);st=mat('sap','5d6b62','9fb3a5','d5e2d6',8,bump=.2,edge=.1)
    for i in range(n):
        s=S*u(.35,1.1);b=p+h(u(0,T),u(r0,r1));t=b+Z*s+jit(s*.18);tube([b-Z*.05,b.lerp(t,.5)+jit(s*.06),t],[.085*s,.05*s,.04*s],st,8,.1)
        V_=[];F=[]; # çan şapka
        for j in range(6):
            q=j/5;rr=s*.42*sin(q*pi*.52);z=s*.3*cos(q*pi*.55)
            for l in range(12):a=T*l/12;V_.append(t+v(cos(a)*rr,sin(a)*rr,z))
        for j in range(5):
            for l in range(12):e=(l+1)%12;F.append((j*12+l,(j+1)*12+l,(j+1)*12+e,j*12+e))
        obj('sapka',V_,F,cp);stone(t+Z*s*.02,(.24*s,.24*s,.05*s),g,.02,det=2)
@reg()
def mantar():      # ışıyan mantar kümesi
    for i in range(5):stone(h(i*2.4,.75)+Z*.05,(u(.2,.4),u(.2,.35),u(.15,.3)),rk(),det=4)
    mush(15,.0,.7,.5);mush(34,.3,1.15,.24);litter(1.4,150);tufts(.5,1.3,6,.4);ferns(.9,1.3,3,.4)
@reg(-.3)
def dikilitas():   # yarı gömülü rün taşları
    k=rk();g=glow('run','57c9d8',1.1)
    for x,y,H,t in[(-.95,.1,1.9,-.12),(.15,.35,2.5,.07),(1.15,-.05,1.35,.22)]:
        o=stone(v(x,y,H*.42),(.36,.24,H*.62),k,.16);o.data.transform(Matrix.Translation(v(x,y))@Matrix.Rotation(t,4,'Y')@Matrix.Translation(-v(x,y)))
    s=silk();web(v(-.35,.05,1.15),X,Z,.62,.6,s,9,14,.12,.01);web(v(.72,.05,.75),X,Z,.42,.5,s,7,12,.15,.009)
    for i in range(6):stone(v(u(-1.6,1.6),u(-.9,.2),.08),(u(.15,.35),u(.15,.3),u(.12,.25)),k,det=4)
    litter(1.8,150);ferns(.7,1.7,5,.45);tufts(.6,1.7,7,.4)
@reg(.2)
def kamp():        # terk edilmiş kamp
    w=wd();cl=mat('cadir','1c1814','453b30','6f6353',3,(1,1,1),.6,.03,.42)
    tube([v(-1.35,.45,0),v(-1.05,.45,1.75)],[.05,.04],w,7,.2);tube([v(-.75,.45,0),v(-1.05,.45,1.75)],[.05,.04],w,7,.2);tube([v(1.1,.5,0),v(.9,.5,1.1)],[.05,.04],w,7,.2);tube([v(-1.1,.45,1.65),v(.95,.5,1.02)],[.045,.04],w,7,.2)
    sheet(v(-1.1,.45,1.66),v(.95,.5,1.02),v(1.35,-.6,.03),v(-1.45,-.65,.03),cl,22,.5,.05,.12);sheet(v(-1.1,.45,1.66),v(.95,.5,1.02),v(1.3,1.5,.03),v(-1.4,1.5,.03),cl,16,.1,.05,.08)
    for i in range(9):a=i*T/9;stone(v(1.45+cos(a)*.38,-1.05+sin(a)*.34,.08),(.13,.12,.12),rk(),det=4)
    for i in range(5):tube([v(1.45,-1.05,.05)+h(i*1.3,.3),v(1.45,-1.05,.16)+h(i*1.3+3,.2)],[.05,.04],mat('komur','060505','14110f','2b2623',5,bump=.8),7,.2)
    s=silk();sheet(v(-.6,.2,1.45),v(.7,.2,1.02),v(.9,-.85,.02),v(-.9,-.95,.02),s,14,.68,.02);box(v(-1.6,-1,.2),(.5,.4,.4),w,.3,(0,0),.02,.03);litter(2,170);tufts(1.3,2,7,.4)
@reg(-.25)
def kokkemer():    # toprak üstünde kemer yapan dev kökler
    m=bk()
    for k,(a,b,H,r) in enumerate([(-1.7,1.5,1.75,.2),(-1.2,2,1.25,.13),(-2,.6,1.2,.12),(-.6,1.4,2.15,.11),(-1.5,.9,.8,.09),(.1,2.1,.9,.1)]):
        y=u(-.35,.45);n=9;tube([v(a+(b-a)*i/n,y+.3*sin(i*.8+k),H*sin(pi*i/n)**.75-.08)+jit(.05) for i in range(n+1)],[r*(1.25-.55*abs(i/n-.5)*-1) *(.75+.5*abs(2*i/n-1)) for i in range(n+1)],m,22,.25,.18,k=6)
    s=silk();sheet(v(-.8,0,1.4),v(.6,0,1.55),v(.7,-.4,.25),v(-.7,-.4,.2),s,16,.55,.02);strands([(v(u(-1.2,1.2),u(-.2,.3),u(1,1.6)),v(u(-1.2,1.2),u(-.5,.2),u(.02,.6))) for _ in range(18)],s,.011,.05)
    for i in range(3):cocoon(v(-.5+i*.55,-.05,.95-i*.1),.13,.27,s)
    litter(2,180);ferns(1.2,2.2,7,.5);[stone(h(u(0,T),1.5)+Z*.08,(.28,.24,.2),rk(),det=4) for _ in range(4)]
@reg()
def kuyu():        # çökmüş kuyu, içi ağ dolu
    k=rk();w=wd()
    for j in range(4):
        for i in range(15):
            if j>1 and i in(9,10,11,12) or j>2 and i in(8,13):continue
            a=T*(i+.5*(j%2))/15;box(v(cos(a)*.85,sin(a)*.85,.14+j*.22),(.24,.34,.2),k,a,(u(-.05,.05),u(-.05,.05)),.05,.05)
    dk=mat('karanlik','010101','030303','060505',3,bump=0,edge=0);stone(v(0,0,.55),(.72,.72,.08),dk,.02,flat=0,det=4)
    tube([v(-.95,.15,.3),v(-.92,.15,1.3),v(-.85,.15,2.15)],[.09,.08,.07],w,9,.2);tube([v(.98,.15,.3),v(1.15,.15,1.4)],[.09,.06],w,9,.2);tube([v(-1.05,.15,2),v(.2,.15,1.95),v(1.25,.1,1.35)],[.08,.075,.06],w,9,.2)
    s=silk();sheet(v(-.8,.1,1.95),v(.6,.1,1.6),v(.75,-.3,.85),v(-.8,-.3,.95),s,14,.6,.02);web(v(0,0,.86),X,Y,.75,.7,s,9,15,.08,.01)
    for i in range(8):stone(h(u(-2.2,-.6),u(1.1,1.6))+Z*.08,(u(.14,.28),u(.12,.24),u(.12,.2)),k,det=4)
    litter(1.8,150);tufts(1,1.7,8,.4);ferns(1.1,1.6,4,.4)
@reg(.3)
def duvar():       # yıkık sınır duvarı
    k=rk();
    for j in range(6):
        for i in range(9):
            x=(i-4+.5*(j%2))*.44
            if j>5.2-abs(x+.5)*1.7-u(0,.9)+1.2:continue
            box(v(x,u(-.03,.03),.15+j*.27),(.42,.42,.255),k,u(-.05,.05),(u(-.03,.03),0),.018,.05)
    for i in range(10):stone(v(u(-1.9,2),u(-1,.7),.1),(u(.15,.32),u(.14,.26),u(.12,.24)),k,det=4)
    lv=Leaves(leafm('sarmasik',('152010','2f4a1e','587335')))
    for i in range(420):
        x=u(-1.6,.8);z=u(.1,1.5-abs(x+.5)*.75);lv.add(v(x,-.24,z)+jit(.05),v(u(-.1,.1),-.07,-u(.05,.14)),X,.06)
    lv.done();s=silk();web(v(.95,-.1,.72),(X+Y*.3).normalized(),Z,.65,.6,s,9,14,.12,.01);litter(2,160);ferns(.8,1.9,6,.5)
for i in range(4):
    def f(i=i):
        for j in range([4,6,3,7][i]):a=j*2.4+i;stone(h(a,.62*sqrt(j))+Z*.12,(u(.35,.85),u(.35,.7),u(.3,[.8,.6,1.2,.45][i])),rk())
        ferns(.9,1.5,[4,2,5,3][i],.5);tufts(.8,1.5,5,.35);litter(1.6,140)
    S['tas%d'%i]=(f,0)
def leafy(tp,n,cs,sz=.11,H=5,lo=.42):
    # Yaprak kümeleri: normaller kümenin dışına bakar, taç hacimli ve ışıklı görünür.
    from mathutils import kdtree
    pts=[q for q in tp if q.z>H*lo];R.shuffle(pts);c=[]
    for q in pts:
        if all((q-w).length>.42 for w in c):c.append(q)
    mid=sum(c,V((0,0,0)))/len(c);vs=[];fs=[];nn=[];ix=[]
    ms=[leafm('yap%d'%k,x,.35) for k,x in enumerate((cs,tuple(cs[1:])+(cs[2],),(cs[0],cs[0],cs[1])))]
    for q in c:
        rr=u(.42,.78);tone=R.choice((0,0,1,2))
        for _ in range(int(n*26*rr)):
            d=jit(1).normalized();d.z=d.z*.62+.12;p=q+d*rr*u(.55,1.08);t=(d+jit(.9)-Z*.45).normalized()*sz*u(.7,1.35);sd=t.cross(d+jit(.5)).normalized()*sz*.4;k=len(vs)
            vs+=[p,p+t*.45-sd,p+t,p+t*.45+sd];fs.append(facecam(vs,(k,k+1,k+2,k+3)));N_=(d*.75+(p-mid).normalized()*.6+jit(.22)).normalized();nn+=[N_]*4;ix.append(tone if R.random()<.75 else 1)
    o=obj('tac',vs,fs,ms[0]);me=o.data;me.materials.append(ms[1]);me.materials.append(ms[2]);me.polygons.foreach_set('material_index',ix);me.normals_split_custom_set_from_vertices(nn)
def beard(tp,n,L=.8):
    lv=Leaves(leafm('sakal',('272a19','4c5130','7c7f55'),.3))
    for i in range(n):
        q=R.choice(tp);l=L*u(.3,1);p=q.copy()
        for k in range(int(l*14)):lv.add(p,-Z*.12+jit(.035),h(u(0,T)),.016);p=p-Z*.07+jit(.012)
    lv.done()
G=[('1b2f17','406130','85a04c'),('233516','536c2c','a3ad4b'),('17302a','355c50','7a9f78'),('2a3416','69702c','b3a94c'),('1b301b','3d6039','7fa152')]
for i in range(9): # 5 yapraklı yaşlı, 4 çıplak ağlı
    def f(i=i):
        m=bk() if i<5 else dd();H=[4.6,5.4,4.2,5,5.8,4.4,5.2,3.8,4.9][i];r=[.52,.46,.6,.42,.5,.42,.36,.5,.4][i];tp=[]
        p=trunk(H,r,jit(.28),m,wob=.2 if i<5 else .26,tap=.66 if i<5 else .9);roots(O_,r*1.1,r*.62,8,m,r*.9)
        for k in range(2,9):
            for j in range(2 if k>3 else 1):
                a=k*2.4+j*2.6+i;q=p[k];limb(q,h(a)+Z*u(.05,.6),H*u(.32,.5)*(1.15-k*.06),r*(1-.09*k)*.5,m,3,.27,.03 if i<5 else -.01,tp)
        if i<5:leafy(tp,[13,11,14,10,12][i],G[i],.13,H,[.5,.55,.42,.5,.55][i]);beard(tp,[60,20,110,70,30][i])
        else:drape(tp,silk(),70,.012);beard(tp,40,.6)
        if i in(1,3,6,8):
            q=[t for t in tp if t.z>H*.5 and t.y<.3];s=silk()
            for k in range(2):c=R.choice(q);cocoon(c-Z*.75,.15,.33,s);strands([(c,c-Z*.45)],s,.014,0)
        litter(1.5,120);ferns(r*2,r*3.6,5,.5)
    S['kadim%d'%i]=(f,0)
for i in range(6): # yaşlı ladin: dipte kuru dallar, sarkık iğneli katlar
    def f(i=i):
        m=bk();H=[8.4,7.2,9.2,6.4,8,7.6][i];r=[.3,.27,.33,.25,.28,.3][i];p=trunk(H,r,jit(.2),m,12,1.6,.05,.96);roots(O_,r*1.1,r*.6,7,m,r)
        C=[('14261c','30503a','6a8a58'),('12241f','2b4a42','5c8070'),('1a2a17','3c5530','7e9150')][i%3];ms=[leafm('ig%d'%k,x,.25) for k,x in enumerate((C,(C[0],C[0],C[1])))]
        vs=[];fs=[];nn=[];ix=[];lo=[.24,.3,.2,.16,.34,.22][i];nb=int(H*15)
        for b in range(nb):
            t=lo+(1-lo)*(b/nb)**.92;q=t*12;k=min(11,int(q));o=p[k].lerp(p[k+1],q-k);a=b*2.4+u(-.3,.3);d=h(a);sd=h(a+pi/2);L=H*.27*(1-t)**.78*u(.62,1.12)+.14
            pt=lambda x:o+d*L*x+Z*L*(-.42*x+.3*x*x*(1 if i%2 else .7))+sd*L*.1*sin(x*3+b)
            if L>.5:tube([pt(0),pt(.35),pt(.7),pt(.98)],[.03*L,.022*L,.012*L,.004],m,5,.1,k=2)
            for j in range(int(26*L)+6):
                x=.12+.88*(j+u(0,1))/(26*L+6);c=pt(x);e=(1 if j%2 else -1);w=L*.36*(1-x*.72)*u(.6,1.15);tip=(d*.65+sd*e).normalized()*w-Z*w*u(.12,.5)
                for g in range(7):
                    f_=(g+.5)/7;c2=c+tip*f_;for_=tip.normalized();l=u(.09,.17)
                    for s_ in(-1,1):
                        dd_=(for_*.7+for_.cross(Z).normalized()*s_*.75+Z*u(-.35,.2)).normalized()*l;w_=dd_.cross(Z).normalized()*l*.16;kk=len(vs);vs+=[c2,c2+dd_*.5-w_,c2+dd_,c2+dd_*.5+w_];fs.append(facecam(vs,(kk,kk+1,kk+2,kk+3)));N_=(d*.62+Z*(.55-.5*(1-x))+sd*e*.3+jit(.18)).normalized();nn+=[N_]*4;ix.append(1 if x<.42 and R.random()<.7 else 0)
        o=obj('igne',vs,fs,ms[0]);o.data.materials.append(ms[1]);o.data.polygons.foreach_set('material_index',ix);o.data.normals_split_custom_set_from_vertices(nn)
        tp=[]
        for b in range(9):a=b*2.4;q=u(1.2,lo*12);k=int(q);limb(p[k],h(a)-Z*.15,H*.11,.035,dd(),2,.2,-.02,tp)
        if i in(1,4):drape(tp,silk(),22,.012)
        beard(tp,25,.6);litter(1.3,110);ferns(r*2.4,r*4,4,.5)
    S['ladin%d'%i]=(f,0)
if __name__=='__main__':
    import time
    for n in (sys.argv[1:] or list(S)):
        g,ax=S[n];start(sum(map(ord,n))*7);t=time.time();g();big=n.startswith('kadim');shot(n,640 if big else 512,ax,40 if big else 56);print(n,round(time.time()-t,1),flush=True)
