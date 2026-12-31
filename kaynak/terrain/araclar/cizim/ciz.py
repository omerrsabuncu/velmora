# Velmora yaratık çizimi. Baslat.bat çalıştırır; yarıda kalırsa kaldığı yerden sürer.
import warnings;warnings.filterwarnings('ignore')
import bpy,sys,math,os,time,zipfile,numpy as np
if bpy.app.version<(5,3,0):print('Blender surumun eski ('+bpy.app.version_string+'). En son surumu kur: https://www.blender.org/download');sys.exit()
YER=os.path.dirname(os.path.abspath(__file__));os.chdir(YER);sys.path.insert(0,YER);from hareket import *
ARG=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ([] if bpy.app.binary_path else sys.argv[1:])
from mathutils import noise as mn
from mathutils import kdtree
class Agac:
    def __init__(s,P):
        s.data=np.asarray(P);s.k=kdtree.KDTree(len(P))
        for i,p in enumerate(P):s.k.insert(p,i)
        s.k.balance()
    def query(s,Q):
        Q=np.asarray(Q)
        if Q.ndim==1:_,i,d=s.k.find(Q);return d,i
        i=np.array([s.k.find(q)[1] for q in Q]);return None,i
TILE,WORLD,EL=336,2.75,40;OUT='kare/'
print('Model aciliyor...',flush=True);bpy.ops.wm.open_mainfile(filepath=os.path.join(YER,'model.blend'));arm=bpy.data.objects['arm'];ob=bpy.data.objects['ayi'];A=Ayi(arm);sc=bpy.context.scene;me=ob.data
n=len(me.vertices);R=np.empty(n*3);me.vertices.foreach_get('co',R);R=R.reshape(-1,3);me.calc_loop_triangles();T=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('vertices',T);T=T.reshape(-1,3)
rng=np.random.default_rng(7)
def nz(P,s,o=0):return np.array([mn.noise((p[0]*s+o,p[1]*s,p[2]*s)) for p in P])
nx=np.abs(R[:,0]);y=R[:,1];z=R[:,2]
def mix(a,b,k):return a+(np.asarray(b)-a)*np.clip(k,0,1)[:,None]
def renk(P,uc):
    x,y,z=np.abs(P[:,0]),P[:,1],P[:,2];c=np.tile([.050,.027,.015],(len(P),1)).astype(float)
    a,b=nz(P,3.1),nz(P,9,5)
    c=mix(c,[.022,.012,.007],a*1.3+.1);c=mix(c,[.150,.088,.046],(z-.86)*1.5+b*.6)               # sırt ve hörgüç açık
    c=mix(c,[.115,.066,.036],np.clip((-.60-y)*4,0,1)*.7);c=mix(c,[.150,.090,.050],np.clip((-.78-y)*9,0,1)*.85) # yüz ve burun üstü
    c=mix(c,[.022,.013,.009],np.clip((.62-z)*2.4,0,1)*np.clip((z-.28)*6,0,1)*.7)                 # bacak üstü koyu
    c=mix(c,[.088,.060,.036],np.clip((.28+b*.18+a*.1-z)*6,0,1)*.8)                             # kuru çamur
    return c*(1+uc[:,None]*np.array([1.15,1.0,.85]))
# yara: sağ omuzda üç çizgi
def yara(P):
    k=np.zeros(len(P))
    for i in range(3):
        u=(P[:,1]+.16-.06*i)*.86+(P[:,2]-.92)*.5;v=-(P[:,1]+.16-.06*i)*.5+(P[:,2]-.92)*.86;w=np.abs(u+.02*np.sin(v*14));k=np.maximum(k,np.clip(1.6-w/.011,0,1)*(np.abs(v)<.13-.015*i))
    return k*(P[:,0]<-.12)
tirnak=((y<-.615)&(z<.135))|((y>.3)&(y<.485)&(z<.11)&(nx>.2));burun=(y<-.925)&(z>.78)
sk=renk(R,np.zeros(n))*.75;Y=yara(R);sk=mix(sk,[.20,.085,.06],Y);sk[tirnak]=[.23,.19,.13];sk[burun]=[.012,.010,.010]
from mathutils.bvhtree import BVHTree
bv=BVHTree.FromPolygons([tuple(v) for v in R],[tuple(q) for q in T]);NV=np.empty(n*3);me.vertex_normals.foreach_get('vector',NV);NV=NV.reshape(-1,3);agiz=np.zeros(n,bool)
for i in np.where((y<-.62)&(nx<.09)&(z>.66)&(z<.86))[0]:
    h=bv.ray_cast(Vector(R[i]+NV[i]*.002),Vector(NV[i]),.07);agiz[i]=h[0] is not None
sk[agiz]=mix(sk[agiz],[.10,.018,.014],np.ones(agiz.sum())*.9)
ca=me.color_attributes.new('renk','FLOAT_COLOR','POINT');ca.data.foreach_set('color',np.c_[sk,np.ones(n)].ravel())
def mat(name,attr,rough,spec=.3):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=rough;p.inputs['Specular IOR Level'].default_value=spec
    if attr:q=t.nodes.new('ShaderNodeAttribute');q.attribute_name=attr;t.links.new(q.outputs['Color'],p.inputs['Base Color'])
    return m,p
me.materials.clear();me.materials.append(mat('deri','renk',.6)[0])
for p in me.polygons:p.use_smooth=True
# gözler
tree=Agac(R);gm,gp=mat('goz',None,.12,.8);gp.inputs['Base Color'].default_value=(.42,.17,.02,1);gp.inputs['Emission Color'].default_value=(1,.42,.05,1);gp.inputs['Emission Strength'].default_value=.35
pm,pp=mat('bebek',None,.1,.8);pp.inputs['Base Color'].default_value=(.004,.004,.004,1);goz=[]
for s in(1,-1):
    d,i=tree.query([s*.105,-.775,.915]);v=R[i]
    for r,o,mt in((.0165,0,gm),(.0085,.011,pm)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=(v[0]-s*.004+s*o*.75,v[1]-.003-o*.72,v[2]));e=bpy.context.object;e.data.materials.append(mt);e.parent=arm;e.parent_type='BONE';e.parent_bone='head';e.matrix_parent_inverse=(arm.matrix_world@arm.data.bones['head'].matrix_local@Matrix.Translation((0,arm.data.bones['head'].length,0))).inverted()
# ---- kürk: köklerin üçgendeki yeri sabit, yönü üçgenle birlikte döner
def cerceve(V):
    a,b,c=V[T[:,0]],V[T[:,1]],V[T[:,2]];e=b-a;N=np.cross(e,c-a);ar=np.linalg.norm(N,axis=1);e/=np.linalg.norm(e,axis=1)[:,None]+1e-12;N/=ar[:,None]+1e-12;return np.stack([e,np.cross(N,e),N],2),ar
F0,ar=cerceve(R);TC=R[T].mean(1);ad=ar.copy()
ciplak=tirnak|burun|agiz|(Y>.45)|((np.hypot(nx-.105,(y+.775))<.03)&(np.abs(z-.915)<.028));ad[ciplak[T].any(1)]=0;ad*=np.where(TC[:,1]<-.6,1.7,1)
NS=int(os.environ.get('KIL','95000'));ti=rng.choice(len(T),NS,p=ad/ad.sum());u=rng.random((NS,2));f=u.sum(1)>1;u[f]=1-u[f];ba=np.c_[1-u.sum(1),u]
P=(R[T[ti]]*ba[:,:,None]).sum(1);N=F0[ti,:,2];px,py,pz=np.abs(P[:,0]),P[:,1],P[:,2]
leg=np.clip((.60-pz)*4,0,1)*np.clip((px-.08)*10,0,1);yon=np.zeros((NS,3));yon[:,1]=1-leg*.9;yon[:,2]=-.35-leg*1.1;yon[:,0]=np.sign(P[:,0])*.12;yon+=.35*np.c_[nz(P,5,1),nz(P,5,2),nz(P,5,3)]+rng.normal(0,.16,(NS,3))
yon-=N*(yon*N).sum(1)[:,None];yon/=np.linalg.norm(yon,axis=1)[:,None]
boy=.062+.030*np.clip((pz-.75)*2,0,1)*(py>-.45)+.022*np.clip((py-.45)*3,0,1)*(pz>.35)+.03*np.clip(1-np.hypot(py+.35,pz-.62)/.22,0,1)
boy*=np.where(py<-.6,np.clip(1+(py+.6)*2.6,.2,1),1);boy*=np.where(pz<.16,.42,1)*rng.uniform(.65,1.15,NS)
K=Agac(P[rng.choice(NS,5200,replace=False)]);dk,ik=K.query(P);cc=K.data[ik]
lift=rng.uniform(.18,.5,NS)[:,None];pts=[np.zeros((NS,3))]
for s in(.35,.7,1):
    q=yon*(boy*s)[:,None]+N*(boy*s)[:,None]*lift*(1-.45*s);q+=(cc-P)*(.62*s**1.4);q[:,2]-=.10*boy*s*s;pts.append(q)
L=[np.einsum('nji,nj->ni',F0[ti],q) for q in pts]
kc=renk(P,rng.uniform(-.28,.35,NS))*(1+.55*nz(cc,40,9))[:,None];uçac=rng.random(NS)<.12;kc[uçac]*=1.7
H=bpy.data.hair_curves.new('kurk');H.add_curves([4]*NS);ho=bpy.data.objects.new('kurk',H);sc.collection.objects.link(ho)
H.attributes.new('radius','FLOAT','POINT') if 'radius' not in H.attributes else 0
H.attributes['radius'].data.foreach_set('value',np.tile([.0026,.0024,.0017,.0005],NS));at=H.attributes.new('kil','FLOAT_COLOR','CURVE');at.data.foreach_set('color',np.c_[np.clip(kc,0,1),np.ones(NS)].ravel());H.materials.append(mat('kil','kil',.55,.35)[0])
# ---- sahne
sc.render.engine='CYCLES';sc.cycles.samples=int(os.environ.get('ORN','48'));sc.cycles.use_denoising=True;sc.cycles.max_bounces=3;sc.render.use_persistent_data=True;sc.cycles_curves.shape='RIBBONS'
kart='islemci (yavas)'
try:
    pr=bpy.context.preferences.addons['cycles'].preferences
    for tip in('OPTIX','CUDA','HIP','ONEAPI'):
        try:pr.compute_device_type=tip
        except TypeError:continue
        pr.get_devices();D=[d for d in pr.devices if d.type==tip]
        if D:
            for d in pr.devices:d.use=d.type==tip
            sc.cycles.device='GPU';kart=D[0].name+' ('+tip+')';break
except Exception as ex:print('Ekran karti ayarlanamadi:',ex)
print('Cizen:',kart,flush=True)
sc.render.film_transparent=True;sc.render.image_settings.file_format='WEBP';sc.render.image_settings.quality=95;sc.render.resolution_x=sc.render.resolution_y=TILE;sc.view_settings.view_transform='Standard';sc.render.image_settings.color_mode='RGBA'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.68,.80,1);w.node_tree.nodes['Background'].inputs[1].default_value=.62
piv=bpy.data.objects.new('piv',None);sc.collection.objects.link(piv)
def isik(e,rot,col):l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=e;l.data.angle=.12;l.data.color=col;l.rotation_euler=rot;l.parent=piv;sc.collection.objects.link(l)
isik(6.4,(math.radians(38),math.radians(-34),0),(1,.93,.80));isik(2.4,(math.radians(-62),math.radians(40),0),(.75,.85,1))
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cam.data.type='ORTHO';cam.data.ortho_scale=WORLD;cam.parent=piv;sc.collection.objects.link(cam);sc.camera=cam
e=math.radians(EL);d=Vector((0,-C(e),S(e)));cam.location=d*9;cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();cam.data.sensor_fit='HORIZONTAL'
os.makedirs(OUT,exist_ok=True)
def kare(clip,i,yonler):
    UST=64 if clip in('attack','slam','death') else 0;sc.render.resolution_y=TILE+UST;cam.data.shift_y=.26/WORLD+UST/2/TILE
    yonler=[k for k in yonler if not os.path.exists(f'{OUT}{clip}_{i:02d}_{k}'+'.webp')]
    if not yonler:return
    arm.location=(0,0,0);A.poz(clip,i);dg=bpy.context.evaluated_depsgraph_get();dg.update();ev=ob.evaluated_get(dg);ms=ev.to_mesh();v=np.empty(len(ms.vertices)*3,np.float32);ms.vertices.foreach_get('co',v);ev.to_mesh_clear();V=v.reshape(-1,3).astype(float);dz=0
    if clip=='death':dz=-np.percentile(V[:,2],.4)-.01
    arm.location=(0,0,dz);ho.location=(0,0,dz);bpy.context.view_layer.update()
    F1,_=cerceve(V);base=(V[T[ti]]*ba[:,:,None]).sum(1);Q=np.stack([base+np.einsum('nij,nj->ni',F1[ti],l) for l in L],1);H.position_data.foreach_set('vector',Q.astype(np.float32).ravel());H.update_tag();pass
    for k in yonler:
        piv.rotation_euler=(0,0,math.radians((k-2)*45));sc.render.filepath=os.path.abspath(f'{OUT}{clip}_{i:02d}_{k}'+'.webp');bpy.ops.render.render(write_still=True)
is_=[(c,i,list(range(8))+([k+f for f in(.5,.25,.75) for k in range(8)] if c in('idle','walk') else [])) for c in CLIPS for i in range(CLIPS[c])]
if ARG:is_=[(c,int(i),[float(k) if '.' in k else int(k)]) for c,i,k in (q.split(':') for q in ARG)]
top=sum(len(k) for _,_,k in is_);say=lambda:len([f for f in os.listdir(OUT) if f.endswith('.webp')]);b0=say();t0=time.time()
class Sus:
    # Blender'in uzun ciktisini gizler
    def __enter__(s):sys.stdout.flush();s.o=os.dup(1);s.n=os.open(os.devnull,os.O_WRONLY);os.dup2(s.n,1)
    def __exit__(s,*a):os.dup2(s.o,1);os.close(s.n);os.close(s.o)
print('Toplam',top,'resim. Basliyor...',flush=True)
for c,i,k in is_:
    with Sus():kare(c,i,k)
    n=say();h=(time.time()-t0)/max(1,n-b0);print(f'  {n} / {top}   kalan yaklasik {max(0,(top-n)*h/60):.0f} dk',flush=True)
if not ARG:
    with zipfile.ZipFile('Velmora_Kareler.zip','w',zipfile.ZIP_STORED) as zf:
        for f in sorted(os.listdir(OUT)):
            if f.endswith('.webp'):zf.write(OUT+f,f)
        zf.writestr('sure.txt',f'{kart} {time.time()-t0:.0f} sn, {top-b0} resim')
    print('\nBITTI! Velmora_Kareler.zip dosyasini Claude sohbetine at.',flush=True)
