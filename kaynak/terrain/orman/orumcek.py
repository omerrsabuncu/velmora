# Örümcek modeli (kullanıcının GLB'si) → 8 yön × (yürüyüş 10, saldırı 5) kare. python3 orumcek.py model.glb
import sys;sys.path.insert(0,'/home/claude/koru/orman')
from lib import *
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=sys.argv[1]);test=len(sys.argv)>2
ob=[o for o in bpy.context.scene.objects if o.type=='MESH'][0];w=ob.matrix_world.copy();ob.data.transform(w);ob.parent=None;ob.matrix_world=Matrix();ob.rotation_mode='XYZ'
me=ob.data;n=len(me.vertices);P=np.empty(n*3);me.vertices.foreach_get('co',P);P=P.reshape(-1,3);lo,hi=P.min(0),P.max(0);P=(P-[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]])*2/(hi-lo).max()
m=me.materials[0];t=m.node_tree;b=[q for q in t.nodes if q.type=='BSDF_PRINCIPLED'][0]
for k,v_ in(('Metallic',0),('Roughness',.72)):
    for l in list(b.inputs[k].links):t.links.remove(l)
    b.inputs[k].default_value=v_
l=b.inputs['Base Color'].links[0];src=l.from_socket;g=t.nodes.new('ShaderNodeGamma');g.inputs[1].default_value=1.35;hs=t.nodes.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=1.25;hs.inputs['Value'].default_value=1.05;t.links.new(src,g.inputs[0]);t.links.new(g.outputs[0],hs.inputs['Color']);tn=t.nodes.new('ShaderNodeMixRGB');tn.blend_type='MULTIPLY';tn.inputs[0].default_value=1;tn.inputs[2].default_value=(1,.66,.52,1);t.links.new(hs.outputs[0],tn.inputs[1]);t.links.new(tn.outputs[0],b.inputs['Base Color'])
# bacaklar: kalça → uç (üstten), her iki yan
LG=[[(.2,-.14),(.42,-.55),(.38,-.98)],[(.17,-.05),(.45,-.2),(.66,-.36)],[(.17,.08),(.42,.16),(.66,.3)]]
legs=[];best=np.full(n,9.);own=np.full(n,-1)
for s in(-1,1):
    for k,L in enumerate(LG):
        q=np.array(L)*[s,1];d=np.full(n,9.)
        for a,c in zip(q[:-1],q[1:]):
            ab=c-a;u_=np.clip(((P[:,:2]-a)@ab)/(ab@ab),0,1);d=np.minimum(d,np.hypot(*(P[:,:2]-a-u_[:,None]*ab).T))
        i=len(legs);legs.append((s,k,q));u_=d<best;best[u_]=d[u_];own[u_]=i
own[(best>.15)|((P[:,1]>.2)&(np.abs(P[:,0])<.34))]=-1
W=np.zeros(n)
for i,(s,k,q) in enumerate(legs):
    a=own==i;W[a]=np.clip((np.hypot(P[a,0]-q[0,0],P[a,1]-q[0,1])-.01)/.13,0,1)
W=W*W*(3-2*W);print('bacak noktaları',[int((own==i).sum()) for i in range(6)])
def rot(p,piv,ax,ang):
    ax=np.array(ax,float)/np.linalg.norm(ax);q=p-piv;c,s=np.cos(ang)[:,None],np.sin(ang)[:,None];return piv+q*c+np.cross(ax,q)*s+ax*(q@ax)[:,None]*(1-c)
def pose(kind,f):
    p=P.copy();bz=0;pitch=0
    if kind=='y':bz=.018*sin(4*pi*f)
    else:pitch=[-.16,-.3,.16,.08,.0][f];bz=[.03,.09,-.03,-.02,0][f]
    for i,(s,k,q) in enumerate(legs):
        a=np.nonzero(own==i)[0];piv=np.array([q[0,0],q[0,1],.3]);out=q[-1]-q[0];out=out/np.hypot(*out)
        if kind=='y':
            ph=(f+(.5 if (k+(s>0))%2 else 0)+k*.04)%1
            if ph<.55:sw=1-2*ph/.55;up=0
            else:sw=-1+2*(ph-.55)/.45;up=sin(pi*(ph-.55)/.45)
            A_=.3*sw;U=.3*up
        else:
            A_=0;U=([.45,.85,-.12,-.05,0][f] if k==0 else [-.05,-.1,.03,0,0][f])
        z=np.full(len(a),A_)*W[a]*(-s);p[a]=rot(p[a],piv,(0,0,1),z)           # öne-arkaya
        p[a]=rot(p[a],piv,(out[1],-out[0],0),W[a]*U)                         # kaldırma
    if pitch:p=rot(p,np.array([0,.15,.2]),(1,0,0),np.full(n,pitch)*np.where(own>=0,np.where(np.isin(own,[0,3]),1,1-W),1))
    p[:,2]+=bz*np.where(own>=0,1-W,1);return p
sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.samples=20;c.use_denoising=True;c.max_bounces=3;sc.render.film_transparent=True;S=256;sc.render.resolution_x=sc.render.resolution_y=S;sc.render.image_settings.color_mode='RGBA';sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=.75;sc.render.use_persistent_data=True
wo=bpy.data.worlds.new('g');wo.use_nodes=True;sc.world=wo;bg=wo.node_tree.nodes['Background'];bg.inputs[0].default_value=(.52,.68,.86,1);bg.inputs[1].default_value=1.35
for pos,L,cc,a in [((-5,-2.8,7.4),5.6,(1,.86,.66),.07),((3.2,4.4,3.4),3.2,(.62,.8,1),.3)]:
    l=bpy.data.lights.new('g','SUN');l.energy=L;l.angle=a;l.color=cc;o=bpy.data.objects.new('g',l);sc.collection.objects.link(o);o.rotation_euler=(-V(pos)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.objects.new('k',bpy.data.cameras.new('k'));cam.data.type='ORTHO';cam.data.ortho_scale=2.3;sc.collection.objects.link(cam);sc.camera=cam
D=V((0,-1,.646)).normalized();r=(-D).to_track_quat('-Z','Y');cam.rotation_euler=r.to_euler();cam.location=D*20+(r@Y)*.28   # kök, karenin ortasının .28 altında
me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
fr=[('y',i/10) for i in range(10)]+[('s',i) for i in range(5)]
for j,(k,f) in enumerate(fr):
    if test and j not in(0,3,6,11,12):continue
    me.vertices.foreach_set('co',pose(k,f).ravel());me.update()
    for d in range(8):
        if test and d not in(0,1,5):continue
        ob.rotation_euler=(0,0,((2-d)%8)*pi/4);sc.render.filepath='/tmp/glb/o_%d_%02d.png'%(d,j);bpy.ops.render.render(write_still=True)
print('bitti')
