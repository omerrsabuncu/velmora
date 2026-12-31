import bpy,math
from mathutils import Vector,Quaternion,Matrix
X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1));S,C,PI=math.sin,math.cos,math.pi
CLIPS={'idle':10,'walk':40,'attack':17,'slam':13,'death':30}
def ez(t):t=max(0,min(1,t));return t*t*(3-2*t)
def key(t,*K):
    # yumuşak anahtar kareler: (zaman, değer)
    if t<=K[0][0]:return K[0][1]
    for (a,u),(b,v) in zip(K,K[1:]):
        if t<=b:return u+(v-u)*ez((t-a)/(b-a))
    return K[-1][1]
class Ayi:
    def __init__(s,arm):s.a=arm;s.b=arm.pose.bones
    def rot(s,n,*R):
        # dünya eksenlerinde derece: (eksen, açı)...
        q=Quaternion()
        for ax,d in R:q=Quaternion(ax,math.radians(d))@q
        r=s.b[n].bone.matrix_local.to_quaternion();s.b[n].rotation_quaternion=r.inverted()@q@r
    def loc(s,n,x=0,y=0,z=0):s.b[n].location=s.b[n].bone.matrix_local.to_quaternion().inverted()@Vector((x,y,z))
    def temiz(s):
        for b in s.b:b.location=(0,0,0);b.rotation_quaternion=(1,0,0,0)
    def ayak(s,n,x=0,y=0,z=0,p=0,extra=()):s.loc(n,x,y,z);s.rot(n,(X,p),*extra)
    def poz(s,clip,i):
        s.temiz();n=CLIPS[clip];getattr(s,clip)(i/n if clip in('idle','walk') else i/(n-1));bpy.context.view_layer.update()
    def idle(s,t):
        a=2*PI*t;br=S(a)
        s.loc('hips',0,0,-.012+.008*br);s.rot('spine',(X,-1.2*br));s.rot('chest',(X,-1.6*br));s.b['chest'].scale=(1+.012*br,1,1+.02*br)
        s.rot('neck',(X,4+2.2*S(a-.7)),(Z,5*S(a+.6)));s.rot('head',(X,3+2.5*S(a-1.2)),(Z,6*S(a+.2)),(Y,2*S(a)));s.rot('jaw',(X,5+4*max(0,S(a-.4))))
        s.rot('earL',(X,8*max(0,S(3*a))));s.rot('earR',(X,8*max(0,S(3*a+2))));s.rot('tail',(Y,8*S(2*a)))
    def walk(s,t):
        # Ayak yerdeyken sabit hızla geri gider, havada aynı hızla kalkıp aynı hızla iner: hiçbir yerde sıçramaz.
        L,D=.98,.64
        def step(ph,lift):
            u=(t+ph)%1
            if u<D:
                k=u/D;return (k-.5)*L*D,.012*S(PI*k),14*ez((k-.62)/.38)**1.5*1.6-6*(1-ez(k/.16))
            k=(u-D)/(1-D);a,b=.5*L*D,-.5*L*D;v=L*(1-D)
            y=a*(2*k**3-3*k**2+1)+v*(k**3-2*k**2+k)+b*(-2*k**3+3*k**2)+v*(k**3-k**2)
            return y,lift*(S(PI*k)**1.35)*(1.12-.24*k),22.4*(1-k)**1.2+20*S(PI*min(1,k/.6))*(k<.6)-6*ez(k)-8*S(PI*max(0,(k-.45)/.55))
        for ph,c,l in ((0,'cHL',.11),(.75,'cFL',.14),(.5,'cHR',.11),(.25,'cFR',.14)):
            y,z,p=step(ph,l);side=1 if c[-1]=='L' else -1;s.ayak(c,side*-.05,y+(.03 if c[1]=='F' else -.02),z,p)
        a=2*PI*t
        s.loc('hips',.020*S(a+.5),0,-.048+.011*C(2*a+.6));s.rot('hips',(Y,3.2*S(a+.4)),(Z,3.4*C(a+.4)),(X,1.0*S(2*a)))
        s.rot('spine',(Z,-2.6*C(a+.2)),(Y,-1.2*S(a)));s.rot('chest',(Y,-4.2*S(a-.5)),(Z,-3.4*C(a-.2)),(X,1.3*S(2*a+1)))
        for sd,ph in (('L',.75),('R',.25)):s.rot('scap'+sd,(X,8*C(2*PI*(t+ph)-.4)))
        s.rot('neck',(X,7+2.4*S(2*a+.3)),(Z,2.4*C(a)));s.rot('head',(X,2-2.4*S(2*a+.9)),(Y,2*S(a)));s.rot('jaw',(X,7+2.5*S(2*a)))
        s.rot('tail',(Y,12*S(a)));s.rot('earL',(X,4*S(2*a)));s.rot('earR',(X,4*S(2*a+.6)))
    def attack(s,t):
        up=key(t,(0,0),(.34,1),(.5,.62),(.66,.18),(1,0));k=key(t,(0,0),(.36,1),(.5,-1),(.68,-.55),(1,0));f=key(t,(0,0),(.3,-.05),(.5,.2),(1,0))
        s.loc('hips',.0,.05*up-f,-.06*up);s.rot('hips',(X,-17*up),(Z,-8*k));s.rot('spine',(X,-9*up),(Z,-9*k));s.rot('chest',(X,-7*up),(Z,-13*k),(Y,-9*k))
        s.rot('neck',(X,16*up+6*(k<0)*-k),(Z,8*k));s.rot('head',(X,8*up-9*max(0,-k)),(Z,7*k));s.rot('jaw',(X,key(t,(0,4),(.36,16),(.5,34),(.7,22),(1,4))))
        # sağ pençe: geri kalkar, öne çaprazdan iner
        s.rot('scapR',(X,-14*max(0,k)));s.ayak('cFR',key(t,(0,0),(.36,-.20),(.5,.24),(.68,.2),(1,0)),key(t,(0,0),(.36,.04),(.5,-.52),(.68,-.36),(1,0)),key(t,(0,0),(.36,.72),(.5,.36),(.68,.08),(.8,.0),(1,0)),key(t,(0,0),(.36,-70),(.5,8),(.7,18),(1,0)))
        s.ayak('cFL',0,key(t,(0,0),(.34,-.02),(.5,-.12),(.74,-.12),(1,0)),.13*S(PI*min(1,t/.5))*up,10*up);s.ayak('cHL',0,key(t,(0,0),(.42,0),(.56,-.08),(1,0)),0,0)
        s.rot('earL',(X,30*up));s.rot('earR',(X,30*up))
    def slam(s,t):
        up=key(t,(0,0),(.34,.66),(.41,.63),(.5,-.28),(.68,-.16),(1,0));r=key(t,(0,0),(.2,.7),(.38,1),(.5,.35),(.7,.5),(1,0))
        s.loc('hips',0,.16*max(0,up)-.05*max(0,-up),-.13*abs(up));s.rot('hips',(X,-34*up));s.rot('spine',(X,-13*up));s.rot('chest',(X,-11*up))
        s.rot('neck',(X,10*up-16*r));s.rot('head',(X,14*up-14*r));s.rot('jaw',(X,38*r))
        for c,x in (('cFL',1),('cFR',-1)):s.ayak(c,x*key(t,(0,0),(.36,.06),(.5,.02),(1,0)),key(t,(0,0),(.36,.0),(.5,-.10),(.75,-.1),(1,0)),key(t,(0,0),(.36,.86),(.42,.8),(.5,0),(1,0)),key(t,(0,0),(.36,-48),(.5,0),(1,0)))
        s.rot('earL',(X,34*r));s.rot('earR',(X,34*r))
    def death(s,t):
        # 1) sarsılıp başını kaldırır  2) ön bacakları çözülür, göğsü çöker  3) arkası da bırakır, yana devrilir  4) seker, başı düşer, son nefes
        hit=key(t,(0,0),(.10,1),(.24,.25),(.36,0));cok=key(t,(.10,0),(.40,1),(1,1));dr=key(t,(.30,0),(.62,1),(1,1))
        g=max(0,min(1,(t-.32)/.30));dev=g*g*(1.0) if t<.62 else 1+.075*S(PI*min(1,(t-.62)/.13))*(-1)+.03*S(PI*max(0,min(1,(t-.75)/.1)))*(-1)
        nef=S(PI*max(0,min(1,(t-.86)/.14)))
        k=dev;M=Matrix.Translation((-.40*ez(g),0,0))@Matrix.Translation((.30,.1,0))@Matrix.Rotation(math.radians(84*k),4,'Y')@Matrix.Translation((-.30,-.1,0))
        rb=s.b['root'];rb.matrix=M@rb.bone.matrix_local;bpy.context.view_layer.update()
        dik=1-ez(g)
        s.loc('hips',0,.05*hit,(-.20*cok-.04*hit)*dik);s.rot('hips',(X,(15*cok-7*hit)*dik),(Z,-5*hit+6*cok*dik));s.rot('spine',(X,-5*hit+7*cok));s.rot('chest',(X,-9*hit+6*cok+2*nef),(Z,5*hit));s.b['chest'].scale=(1+.03*nef,1,1+.03*nef)
        flop=0 if t<.62 else S(min(1,(t-.62)/.2)*PI/2)
        s.rot('neck',(X,-20*hit+15*cok*dik+4*dr),(Z,8*hit-7*cok*dik),(Y,-14*ez(g)*(1-flop)+18*flop));s.rot('head',(X,-15*hit+13*cok*dik+6*dr),(Y,-10*ez(g)*(1-flop)+17*flop))
        s.rot('jaw',(X,key(t,(0,4),(.10,32),(.34,12),(.62,20),(1,13))));s.rot('tail',(X,-18*dr));s.rot('earL',(X,26*hit+12*dr));s.rot('earR',(X,26*hit+12*dr))
        for c in ('cFL','cFR','cHL','cHR'):
            F=c[1]=='F';alt=c[-1]=='L';x=1 if alt else -1;geri=.9*S(PI*max(0,min(1,(t-.62)/.2)))*(1-0)
            if F:v=Vector((x*.05*cok*dik,-.10*cok*dik+.14*dr,.04*cok*dik+.17*dr-.03*geri*(not alt)));p=26*cok*dik+46*dr
            else:v=Vector((x*.03*cok*dik,-.13*dr,.13*dr+.03*geri*(not alt)));p=34*dr
            b=s.b[c];r=b.bone.matrix_local;b.matrix=M@Matrix.Translation(v)@r;bpy.context.view_layer.update()
            b.rotation_quaternion=b.rotation_quaternion@Quaternion(r.to_quaternion().inverted()@X,math.radians(p))
