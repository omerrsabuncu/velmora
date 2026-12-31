import bpy,math
from mathutils import Vector,Quaternion,Matrix
X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1));S,C,PI=math.sin,math.cos,math.pi
CLIPS={'idle':10,'walk':16,'attack':17,'slam':13,'death':13}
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
        L,D=.98,.64
        def step(ph,lift):
            u=(t+ph)%1
            if u<D:
                k=u/D;return (k-.5)*L*D,0,key(k,(0,-6),(.18,0),(.7,0),(1,26))
            k=(u-D)/(1-D);return (.5-ez(k))*L*D,lift*S(PI*k)**.9,key(k,(0,26),(.45,38),(.85,-10),(1,-6))
        for ph,c,l,x in ((0,'cHL',.10,.0),(.75,'cFL',.13,0),(.5,'cHR',.10,0),(.25,'cFR',.13,0)):
            y,z,p=step(ph,l);side=1 if c[-1]=='L' else -1
            s.ayak(c,side*(-.05),y*(1 if c[1]=='F' else .94)+(0.03 if c[1]=='F' else -.02),z,p)
        a=2*PI*t
        s.loc('hips',.022*S(a+.5),0,-.045+.014*C(2*a+.6));s.rot('hips',(Y,3.4*S(a+.4)),(Z,3.6*C(a+.4)),(X,1.2*S(2*a)))
        s.rot('spine',(Z,-2.6*C(a+.2)));s.rot('chest',(Y,-4.6*S(a-.5)),(Z,-3.6*C(a-.2)),(X,1.6*S(2*a+1)))
        for sd,ph in (('L',.75),('R',.25)):s.rot('scap'+sd,(X,9*C(2*PI*(t+ph)-.4)))
        s.rot('neck',(X,7+3*S(2*a+.3)),(Z,2.4*C(a)));s.rot('head',(X,2-3*S(2*a+.9)),(Y,2*S(a)));s.rot('jaw',(X,7+3*S(2*a)))
        s.rot('tail',(Y,14*S(a)));s.rot('earL',(X,5*S(2*a)));s.rot('earR',(X,5*S(2*a+.6)))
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
        k=key(t,(0,0),(.16,.04),(.72,1.06),(.86,.98),(1,1));dr=key(t,(0,0),(.3,.55),(.7,1),(1,1))
        # gövde sol yanına devrilir; ayaklar gövdeyle birlikte döner ve büzülür
        ang=math.radians(82*k);piv=Vector((.30*dr,.2,0));M=Matrix.Translation(piv)@Matrix.Rotation(ang,4,'Y')@Matrix.Translation(-piv);M=Matrix.Translation((-.42*k,0,.13*k-.10*S(PI*min(1,t/.45))*(t<.45)))@M
        rb=s.b['root'];rb.matrix=M@rb.bone.matrix_local
        for c in ('cFL','cFR','cHL','cHR'):
            F=c[1]=='F';lo=c[-1]=='L';bend=Vector((0,.16*dr if F else -.12*dr,(.20 if F else .16)*dr+(0 if lo else .06*k)));b=s.b[c];b.matrix=M@Matrix.Translation(bend)@b.bone.matrix_local
            b.rotation_quaternion=b.rotation_quaternion@Quaternion(b.bone.matrix_local.to_quaternion().inverted()@X,math.radians(42*dr))
        s.rot('spine',(X,6*dr));s.rot('neck',(X,-16*S(PI*min(1,t/.6))+14*dr),(Y,14*k));s.rot('head',(X,10*dr),(Y,16*k));s.rot('jaw',(X,key(t,(0,4),(.25,30),(1,15))));s.rot('tail',(X,-20*k))
