# Velmora orman kütüphanesi: yosunlu, aşınmış, gerçekçi malzemeli parçalar (bpy, Cycles).
import bpy, bmesh, math, random, json, os, sys
from math import pi, sin, cos, sqrt
from mathutils import Vector as V, Matrix, noise
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'out')
T=2*pi; X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
R=random.Random(1)
u=lambda a,b:R.uniform(a,b)
def v(x,y,z=0):return V((x,y,z))
def h(a,r=1):return V((cos(a)*r,sin(a)*r,0))
def jit(s):return V((u(-s,s),u(-s,s),u(-s,s)))
M={}
def lin(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def start(seed):
    bpy.ops.wm.read_factory_settings(use_empty=True);M.clear();R.seed(seed)
def mat(name,dark,mid,light,scale=3,stretch=(1,1,1),bump=.5,dist=.05,moss=0,mossc=('1d2610','4a5a22','7d8436'),rough=.85,metal=0,edge=.35,transl=0,wet=0,snow=0):
    if name in M:return M[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links.new
    bs=N.get('Principled BSDF');out=N.get('Material Output')
    def n(k,**kw):
        a=N.new('ShaderNode'+k)
        for q,w in kw.items():setattr(a,q,w)
        return a
    co=n('TexCoord');mp=n('Mapping');mp.inputs['Scale'].default_value=stretch;L(co.outputs['Object'],mp.inputs[0])
    a=n('TexNoise');a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=9;a.inputs['Roughness'].default_value=.68;L(mp.outputs[0],a.inputs[0])
    b=n('TexNoise');b.inputs['Scale'].default_value=scale*.23;b.inputs['Detail'].default_value=3;L(co.outputs['Object'],b.inputs[0])
    r=n('ValToRGB');e=r.color_ramp.elements;e[0].position=.3;e[0].color=lin(dark);e[1].position=.7;e[1].color=lin(light);e.new(.5).color=lin(mid)
    ad=n('Math',operation='MULTIPLY_ADD');ad.inputs[1].default_value=.7;L(a.outputs[0],ad.inputs[0])
    ml=n('Math',operation='MULTIPLY');ml.inputs[1].default_value=.3;L(b.outputs[0],ml.inputs[0]);L(ml.outputs[0],ad.inputs[2]);L(ad.outputs[0],r.inputs[0])
    col=r.outputs[0]
    # oyuklar koyu, kenarlar açık
    g=n('NewGeometry');pr=n('ValToRGB');pe=pr.color_ramp.elements;pe[0].position=.42;pe[0].color=(.32,.32,.34,1);pe[1].position=.6;pe[1].color=(1+edge*2,1+edge*1.9,1+edge*1.7,1);pe.new(.5).color=(1,1,1,1)
    L(g.outputs['Pointiness'],pr.inputs[0]);mx=n('MixRGB',blend_type='MULTIPLY');mx.inputs[0].default_value=1;L(col,mx.inputs[1]);L(pr.outputs[0],mx.inputs[2]);col=mx.outputs[0]
    h_=a.outputs[0]
    # yere yakın çamur
    sp=n('SeparateXYZ');L(g.outputs['Position'],sp.inputs[0]);mr=n('MapRange');mr.inputs[1].default_value=0;mr.inputs[2].default_value=.55;mr.inputs[3].default_value=.75;mr.inputs[4].default_value=0;L(sp.outputs[2],mr.inputs[0])
    mu=n('Math',operation='MULTIPLY');L(mr.outputs[0],mu.inputs[0]);L(b.outputs[0],mu.inputs[1])
    dm=n('MixRGB');dm.inputs[2].default_value=lin('2a2117');L(mu.outputs[0],dm.inputs[0]);L(col,dm.inputs[1]);col=dm.outputs[0]
    if moss or snow:
        no=n('SeparateXYZ');L(g.outputs['Normal'],no.inputs[0])
        mn=n('TexNoise');mn.inputs['Scale'].default_value=2.1;mn.inputs['Detail'].default_value=7;mn.inputs['Roughness'].default_value=.72;L(co.outputs['Object'],mn.inputs[0])
        s=n('Math',operation='MULTIPLY_ADD');s.inputs[1].default_value=.55;L(no.outputs[2],s.inputs[0]);L(mn.outputs[0],s.inputs[2])
        th=1.28-(moss or snow)*.62;k=n('MapRange');k.inputs[1].default_value=th;k.inputs[2].default_value=th+.13;L(s.outputs[0],k.inputs[0])
        fn=n('TexNoise');fn.inputs['Scale'].default_value=26;fn.inputs['Detail'].default_value=4;L(co.outputs['Object'],fn.inputs[0])
        mc=n('ValToRGB');q=mc.color_ramp.elements;q[0].position=.3;q[0].color=lin(mossc[0]);q[1].position=.72;q[1].color=lin(mossc[2]);q.new(.5).color=lin(mossc[1]);L(fn.outputs[0],mc.inputs[0])
        mm=n('MixRGB');L(k.outputs[0],mm.inputs[0]);L(col,mm.inputs[1]);L(mc.outputs[0],mm.inputs[2]);col=mm.outputs[0]
        hh=n('MixRGB');L(k.outputs[0],hh.inputs[0]);L(a.outputs[0],hh.inputs[1]);ha=n('Math',operation='ADD');ha.inputs[1].default_value=.35;L(fn.outputs[0],ha.inputs[0]);L(ha.outputs[0],hh.inputs[2]);h_=hh.outputs[0]
    L(col,bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;bs.inputs['Specular IOR Level'].default_value=.3+wet
    if bump:
        bu=n('Bump');bu.inputs['Strength'].default_value=bump;bu.inputs['Distance'].default_value=dist;L(h_,bu.inputs['Height']);L(bu.outputs[0],bs.inputs['Normal'])
    if transl:
        tr=n('BsdfTranslucent');L(col,tr.inputs[0]);mi=n('MixShader');mi.inputs[0].default_value=transl;L(bs.outputs[0],mi.inputs[1]);L(tr.outputs[0],mi.inputs[2]);L(mi.outputs[0],out.inputs[0])
    M[name]=m;return m
def glow(name,c,s):
    if name in M:return M[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=lin(c);b.inputs['Emission Color'].default_value=lin(c);b.inputs['Emission Strength'].default_value=s;M[name]=m;return m
bark=lambda moss=.62:mat('kabuk%s'%moss,'17110c','43352a','7a6650',4.2,(3.2,3.2,.55),1,.09,moss)
dead=lambda moss=.3:mat('olu%s'%moss,'1f1a17','5b5048','a09383',4,(3,3,.6),.9,.07,moss)
rock=lambda moss=.62:mat('kaya%s'%moss,'23231f','5a5850','938d7e',2.6,(1,1,1.3),.75,.09,moss)
wood=lambda moss=.25:mat('tahta%s'%moss,'20160f','57422f','8d7356',3.2,(1,9,9),.6,.03,moss)
bone=lambda moss=.35:mat('kemik%s'%moss,'5c4e38','a8987a','d6cbb0',5,(1,1,1),.5,.03,moss)
iron=lambda:mat('demir','191412','45342a','7d4f33',6,(1,1,1),.6,.02,0,metal=.55,rough=.6)
silk=lambda:mat('ipek','6d7470','a3aaa3','cfd4cb',9,(1,1,1),.5,.02,0,rough=.55,edge=.1,transl=.35)
def gauze():      # yarı saydam, lifli ağ örtüsü
    if 'tul' in M:return M['tul']
    m=silk().copy();m.name='tul';t=m.node_tree;N=t.nodes;L=t.links.new;out=[n for n in N if n.type=='OUTPUT_MATERIAL'][0];src=out.inputs[0].links[0].from_socket
    co=N.new('ShaderNodeTexCoord');acc=None
    for sc,rot in(((26,2.2,3),(.2,.5,.3)),((3,24,2.5),(.6,.1,.9))):
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=sc;mp.inputs['Rotation'].default_value=rot;L(co.outputs['Object'],mp.inputs[0]);a=N.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=1.5;a.inputs['Detail'].default_value=3;L(mp.outputs[0],a.inputs[0])
        k=N.new('ShaderNodeMapRange');k.inputs[1].default_value=.5;k.inputs[2].default_value=.66;L(a.outputs[0],k.inputs[0])
        if acc:x=N.new('ShaderNodeMath');x.operation='MAXIMUM';L(acc,x.inputs[0]);L(k.outputs[0],x.inputs[1]);acc=x.outputs[0]
        else:acc=k.outputs[0]
    b=N.new('ShaderNodeTexNoise');b.inputs['Scale'].default_value=1.7;L(co.outputs['Object'],b.inputs[0]);k=N.new('ShaderNodeMapRange');k.inputs[1].default_value=.38;k.inputs[2].default_value=.6;L(b.outputs[0],k.inputs[0])
    x=N.new('ShaderNodeMath');x.operation='MULTIPLY';L(acc,x.inputs[0]);L(k.outputs[0],x.inputs[1]);y=N.new('ShaderNodeMath');y.operation='MULTIPLY';y.inputs[1].default_value=.8;L(x.outputs[0],y.inputs[0])
    tr=N.new('ShaderNodeBsdfTransparent');mi=N.new('ShaderNodeMixShader');L(y.outputs[0],mi.inputs[0]);L(tr.outputs[0],mi.inputs[1]);L(src,mi.inputs[2]);L(mi.outputs[0],out.inputs[0]);M['tul']=m;return m
dirt=lambda:mat('toprak','120d08','2d2217','4b3a27',5,(1,1,1),.9,.06,.35)
def obj(name,vs,fs,m,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.materials.append(m);me.update()
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def ruff(o,amp,sc,seed=0,octv=5,sub=0):
    if sub:
        b=bmesh.new();b.from_mesh(o.data);bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=sub,use_grid_fill=True,smooth=.6);b.to_mesh(o.data);b.free()
    o.data.update();s=V((seed*7.3,seed*3.1,seed*5.7))
    nn=[q.normal.copy() for q in o.data.vertices]
    for q,a in zip(o.data.vertices,nn):q.co+=a*amp*noise.fractal(q.co*sc+s,.9,2.1,octv)
    o.data.update();o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));return o
def stone(p,d,m=None,rough=.28,seed=None,flat=.18,det=5):
    seed=R.randint(0,9999) if seed is None else seed
    b=bmesh.new();bmesh.ops.create_icosphere(b,subdivisions=det,radius=1);me=bpy.data.meshes.new('tas');s=V((seed*1.7,seed*.9,seed*2.3))
    pl=[(jit(1).normalized(),u(.62,.95)) for _ in range(9)]
    for q in b.verts:
        c=q.co.copy()
        for n_,k in pl:                      # düz kırıklar
            e=c.dot(n_)-k
            if e>0:c-=n_*e*.92
        c*=1+rough*noise.fractal(c*1.4+s,.8,2,5)+rough*.25*noise.ridged_multi_fractal(c*3+s,.9,2,4,1,2)-rough*.25
        q.co=V((c.x*d[0],c.y*d[1],c.z*d[2]))
    A=Matrix.Rotation(u(0,T),3,'Z')
    for q in b.verts:q.co=A@q.co+p
    b.to_mesh(me);b.free();me.materials.append(m or rock());me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('tas',me);bpy.context.scene.collection.objects.link(o);return o
def tube(pts,rs,m,n=14,gnarl=.16,ridge=.0,seed=None,k=5):
    # Catmull-Rom ile yumuşatılmış, boyuna yarıklı dal
    seed=R.randint(0,999) if seed is None else seed
    P=[];Q=[]
    for i in range(len(pts)-1):
        a,b,c,d=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]
        for j in range(k):
            t=j/k;P.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3));Q.append(rs[i]+(rs[i+1]-rs[i])*t)
    P.append(pts[-1]);Q.append(rs[-1]);vs=[];fs=[];side=None
    for i,p in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized()
        if side is None:side=X if abs(d.x)<.8 else Y
        B=d.cross(side).normalized();side=B.cross(d).normalized()
        for l in range(n):
            a=T*l/n;q=side*cos(a)+B*sin(a)
            f=1+gnarl*noise.fractal(q*1.3+V((0,0,i*.16+seed)),.9,2,3)+ridge*abs(sin(a*2.5+i*.09+seed))
            vs.append(p+q*Q[i]*f)
        if i:
            for l in range(n):e=(l+1)%n;fs.append(((i-1)*n+l,(i-1)*n+e,i*n+e,i*n+l))
    fs.append(tuple(range(n-1,-1,-1)));fs.append(tuple(range(len(vs)-n,len(vs))))
    return obj('dal',vs,fs,m)
def walk(p,d,L,n,wob,up=0):
    o=[p.copy()];d=d.normalized()
    for i in range(n):d=(d+jit(wob)+Z*up).normalized();o.append(o[-1]+d*L/n)
    return o
def box(p,d,m,rot=0,tilt=(0,0),rough=.02,bev=.03):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1)
    for q in b.verts:q.co=V((q.co.x*d[0],q.co.y*d[1],q.co.z*d[2]))
    bmesh.ops.bevel(b,geom=b.edges[:],offset=min(bev,min(d)*.3),segments=2,affect='EDGES')
    bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.calc_length()>max(d)*.2],cuts=5,use_grid_fill=True)
    A=Matrix.Rotation(rot,3,'Z')@Matrix.Rotation(tilt[0],3,'X')@Matrix.Rotation(tilt[1],3,'Y');s=jit(50)
    for q in b.verts:q.co+=q.co.normalized()*rough*noise.fractal(q.co*4+s,.9,2,4)*2;q.co=A@q.co+p
    me=bpy.data.meshes.new('kutu');b.to_mesh(me);b.free();me.materials.append(m);o=bpy.data.objects.new('kutu',me);bpy.context.scene.collection.objects.link(o)
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));return o
class Leaves:
    def __init__(s,m):s.v=[];s.f=[];s.m=m
    def add(s,p,d,side,w,bend=.25):
        i=len(s.v);n=d.cross(side).normalized()*d.length*bend;a=p+d*.45+n
        s.v+=[p,a-side*w,p+d,a+side*w];s.f+=[(i,i+1,i+2),(i,i+2,i+3)]
    def done(s):
        if s.v:return obj('yaprak',s.v,s.f,s.m,False)
def leafm(name,cs,tr=.4):return mat(name,cs[0],cs[1],cs[2],1.3,(1,1,1),0,0,0,rough=.6,edge=0,transl=tr)
def fern(p,L,lv,n=11):
    a0=u(0,T)
    for i in range(n):
        a=a0+i*2.4;d=h(a);s=h(a+pi/2);l=L*u(.6,1.1)
        q=[p+l*(d*t+Z*(1.05*t-1.15*t*t)) for t in [j/12 for j in range(13)]]
        for k in range(1,12):
            w=l*.3*sin(pi*(k+1)/13)
            for e in(-1,1):lv.add(q[k],(s*e*w+d*w*.45-Z*w*.15),d,l*.035)
def grass(p,L,lv,n=30,spread=.5):
    for i in range(n):
        d=h(u(0,T));o=p+d*L*spread*sqrt(u(0,1));lv.add(o,Z*L*u(.45,1.1)+d*L*u(.05,.5),h(u(0,T)),L*.022,.12)
def web(c,A,B,w,H,m,rings=11,spokes=17,hole=.05,r=.011):
    r*=.72
    # yırtık, sarkan ağ
    ds=[];cu=bpy.data.curves.new('ag','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=1
    def ln(ps):
        s=cu.splines.new('POLY');s.points.add(len(ps)-1)
        for q,p in zip(s.points,ps):q.co=(*p,1)
    for i in range(spokes):
        a=T*i/spokes+u(-.08,.08);d=(A*cos(a)*w+B*sin(a)*H)*u(.86,1.12);ds.append(d);ln([c,c+d*.5-Z*.02,c+d])
    for j in range(1,rings+1):
        for i in range(spokes):
            if R.random()<hole+.015*j:continue
            f=(j/rings)**.85*.93;p,q=c+ds[i]*f,c+ds[(i+1)%spokes]*f;ln([p,(p+q)/2-Z*(p-q).length*u(.08,.2)+(c-(p+q)/2)*.05,q])
    o=bpy.data.objects.new('ag',cu);cu.materials.append(m);bpy.context.scene.collection.objects.link(o)
def strands(ps,m,r=.01,sag=.12):
    if m.name.startswith('ipek'):
        r*=.5;ps=[(a+jit(.06),b+jit(.09)) for a,b in ps for _ in range(2)];sag=max(sag,.05) if len(ps)>12 else sag
    cu=bpy.data.curves.new('tel','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=1
    for a,b in ps:
        s=cu.splines.new('POLY');s.points.add(6)
        for i in range(7):t=i/6;p=a.lerp(b,t)-Z*(a-b).length*sag*4*t*(1-t);s.points[i].co=(*p,1)
    o=bpy.data.objects.new('tel',cu);cu.materials.append(m);bpy.context.scene.collection.objects.link(o)
def sheet(a,b,c,d,m,n=14,tear=.3,sag=.15,amp=.05):
    # iki kenar arasında ağ örtüsü; delikli
    vs=[];fs=[];s=jit(40)
    for i in range(n+1):
        for j in range(n+1):
            p=a.lerp(b,i/n).lerp(d.lerp(c,i/n),j/n);p-=Z*sag*4*(j/n)*(1-j/n);vs.append(p+jit(amp*.3)+Z*amp*noise.noise(p*3+s))
    for i in range(n):
        for j in range(n):
            k=i*(n+1)+j
            if m.name.startswith('ipek'):pass
            elif noise.noise(vs[k]*2.6+s)>.62-tear*.6:continue
            fs.append((k,k+1,k+n+2,k+n+1))
    return obj('ortu',vs,fs,gauze() if m.name.startswith('ipek') else m)
def cocoon(p,r,H,m,seed=None):
    m=mat('koza','4a4d45','82877c','b6bab0',6,(1,1,3),.7,.03,0,rough=.6,edge=.2)
    o=stone(p,(r,r*.95,H),m,.1,seed,det=5)
    ps=[]
    for i in range(26):
        a=u(0,T);z=u(-.75,.75);k=sqrt(1-z*z)*1.03;b=a+u(.7,1.9);z2=max(-.85,min(.85,z+u(-.5,.5)));k2=sqrt(1-z2*z2)*1.03
        pts=[];
        for t in range(9):
            t/=8;aa=a+(b-a)*t;zz=z+(z2-z)*t;kk=sqrt(1-zz*zz)*1.04;pts.append(p+V((cos(aa)*r*kk,sin(aa)*r*.95*kk,zz*H)))
        ps.append(pts)
    cu=bpy.data.curves.new('sargi','CURVE');cu.dimensions='3D';cu.bevel_depth=r*.045;cu.bevel_resolution=1
    for pts in ps:
        s=cu.splines.new('POLY');s.points.add(8)
        for q,c in zip(s.points,pts):q.co=(*c,1)
    q=bpy.data.objects.new('sargi',cu);cu.materials.append(m);bpy.context.scene.collection.objects.link(q);return o
def skull(p,s,m,rot=0):
    A=Matrix.Rotation(rot,3,'Z')
    def q(x,y,z):return p+A@V((x,y,z))*s
    a=stone(q(0,0,.2),(.2*s,.26*s,.2*s),m,.08,det=4);tube([q(0,-.1,.14),q(0,-.32,.08),q(0,-.5,.05)],[.15*s,.1*s,.065*s],m,10,.08)
    dk=mat('goz','050403','0a0806','120e0a',3,bump=0)
    for e in(-1,1):stone(q(e*.1,-.2,.22),(.055*s,.05*s,.06*s),dk,.05,det=2)
def bones(p,s,m,rot=0):
    A=Matrix.Rotation(rot,3,'Z')
    def q(x,y,z):return p+A@V((x,y,z))*s
    sp=[q(t*2-1,.06*sin(t*5),.62-.35*(2*t-1)**2) for t in [i/8 for i in range(9)]];tube(sp,[.05*s]*9,m,8,.3)
    for i in range(1,8):
        for e in(-1,1):
            if R.random()<.12:continue
            c=sp[i];L=(.5-.05*abs(i-4))*s;d=A@V((0,e,0));e_=1 if R.random()>.2 else .55
            pts=[c+d*L*sin(k*.42)*1.1-Z*(1-cos(k*.42))*c.z*.62 for k in range(int(6*e_)+1)]
            tube(pts,[.034*s*(1-.09*k) for k in range(len(pts))],m,7,.15)
    skull(q(-1.35,-.05,.02),.9*s,m,rot-1.3)
    for i in range(6):
        a=p+h(u(0,T),u(.5,1.1)*s)+Z*.05;tube([a,a+h(u(0,T),u(.3,.5)*s)],[.035*s,.03*s],m,7,.2)
def litter(r,n,m=None):
    m=m or leafm('dokuntu',('2b1b0f','5e3d1e','94682f'),.15);lv=Leaves(m)
    for i in range(n):
        a=u(0,T);q=h(a,r*sqrt(u(0,1)))+Z*u(.01,.05);lv.add(q,h(u(0,T),u(.07,.14))+Z*u(-.01,.05),h(u(0,T)),u(.025,.045),.2)
    lv.done()
def shot(name,sz=448,ax=0,samples=56,tilt=.646,exp=.55,ground=True):
    sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.samples=samples;c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.max_bounces=4;c.diffuse_bounces=2;c.transparent_max_bounces=12;c.filter_width=1.1
    try:c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
    except Exception:c.use_denoising=False
    rd=sc.render;rd.film_transparent=True;rd.resolution_x=rd.resolution_y=sz;rd.image_settings.file_format='PNG';rd.image_settings.color_mode='RGBA'
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=exp
    w=bpy.data.worlds.new('gok');w.use_nodes=True;sc.world=w;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.52,.68,.86,1);bg.inputs[1].default_value=.75
    for pos,L,cc,a in [((-5,-2.8,7.4),5.6,(1,.86,.66),.07),((3.2,4.4,3.4),2.6,(.62,.8,1),.3)]:
        l=bpy.data.lights.new('g','SUN');l.energy=L;l.angle=a;l.color=cc;o=bpy.data.objects.new('g',l);sc.collection.objects.link(o);o.rotation_euler=(-V(pos)).to_track_quat('-Z','Y').to_euler()
    D=v(sin(ax),-cos(ax),tilt).normalized();rot=(-D).to_track_quat('-Z','Y');U=rot@X;B=rot@Y;xx=[];yy=[]
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
    for o in list(sc.objects):
        if o.type in('MESH','CURVE'):
            e=o.evaluated_get(dg);me=e.to_mesh()
            for q in me.vertices:c_=o.matrix_world@q.co;xx.append(c_.dot(U));yy.append(c_.dot(B))
            e.to_mesh_clear()
    if ground: # görünmez zemin: gölge değil, yalnız yerden seken ışık ve alt kesim
        g=obj('zemin',[v(-40,-40),v(40,-40),v(40,40),v(-40,40)],[(0,1,2,3)],mat('zem','20190f','2b2216','382c1c',2,bump=0));g.is_holdout=True
    x0,x1,y0,y1=min(xx),max(xx),min(yy),max(yy);s=max(x1-x0,y1-y0)*1.05;cx,cy=(x0+x1)/2,(y0+y1)/2
    cam=bpy.data.objects.new('k',bpy.data.cameras.new('k'));cam.data.type='ORTHO';cam.data.ortho_scale=s;cam.data.clip_end=200;cam.rotation_euler=rot.to_euler();cam.location=U*cx+B*cy+D*60;sc.collection.objects.link(cam);sc.camera=cam
    rd.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
    json.dump(dict(root=[.5-cx/s,.5+cy/s],w=(x1-x0)/s,h=(y1-y0)/s,scale=s),open(os.path.join(OUT,name+'.json'),'w'));print('TAMAM',name,flush=True)
