import bpy,sys,math;sys.path.insert(0,'.');from hareket import *
bpy.ops.wm.open_mainfile(filepath='ayi.blend');A=Ayi(bpy.data.objects['arm']);S_=bpy.context.scene
S_.render.engine='CYCLES';S_.cycles.samples=6;S_.cycles.use_denoising=False;S_.render.resolution_x=S_.render.resolution_y=230;S_.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');S_.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.3,.3,.34,1)
L=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));L.data.energy=3;L.rotation_euler=(.6,.4,.6);S_.collection.objects.link(L)
C_=bpy.data.objects.new('c',bpy.data.cameras.new('c'));C_.data.type='ORTHO';C_.data.ortho_scale=2.7;S_.collection.objects.link(C_);S_.camera=C_
import numpy as np
def yere(c):
    a=bpy.data.objects['arm'];a.location=(0,0,0);bpy.context.view_layer.update()
    if c!='death':return
    e=bpy.data.objects['ayi'].evaluated_get(bpy.context.evaluated_depsgraph_get()).data;v=np.empty(len(e.vertices)*3);e.vertices.foreach_get('co',v);a.location=(0,0,-np.percentile(v[2::3],.4)-.01);bpy.context.view_layer.update()
def cam(az,el):
    a,e=math.radians(az),math.radians(el);d=Vector((S(a)*C(e),-C(a)*C(e),S(e)));C_.location=Vector((0,0,.45))+d*8;C_.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=6)
for q in sys.argv[1:]:
    c,az,step=q.split(',')
    for k,i in enumerate(range(0,CLIPS[c],int(step))):A.poz(c,i);yere(c);cam(int(az),12 if int(az)==90 else 35);S_.render.filepath=f'/tmp/dn/{c}_{az}_{k:02d}.png';bpy.ops.render.render(write_still=True)
