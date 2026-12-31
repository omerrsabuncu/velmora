import bpy,math,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath='ham.fbx')
for o in bpy.data.objects:
    print(o.name,o.type,o.dimensions[:],o.rotation_euler[:],o.scale[:],[m.name for m in getattr(o.data,'materials',[]) or []])
    if o.type=='MESH':
        m=o.data;print('v',len(m.vertices),'f',len(m.polygons),'uv',[u.name for u in m.uv_layers],'groups',len(o.vertex_groups))
print('img',[(i.name,i.size[:]) for i in bpy.data.images],'arm',len(bpy.data.armatures),'act',len(bpy.data.actions))
ob=[o for o in bpy.data.objects if o.type=='MESH'][0]
bb=[ob.matrix_world@Vector(c) for c in ob.bound_box];lo=[min(v[i] for v in bb) for i in range(3)];hi=[max(v[i] for v in bb) for i in range(3)];print(lo,hi)
S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=16;S.cycles.device='CPU';S.render.resolution_x=S.render.resolution_y=520
S.world=bpy.data.worlds.new('w');S.world.use_nodes=True;S.world.node_tree.nodes['Background'].inputs[0].default_value=(.35,.35,.38,1)
L=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));L.data.energy=3;L.rotation_euler=(.7,.3,.6);S.collection.objects.link(L)
C=bpy.data.objects.new('c',bpy.data.cameras.new('c'));C.data.type='ORTHO';S.collection.objects.link(C);S.camera=C
mid=Vector([(a+b)/2 for a,b in zip(lo,hi)]);sz=max(b-a for a,b in zip(lo,hi));C.data.ortho_scale=sz*1.15
for k,(az,el) in enumerate([(0,10),(90,10),(180,10),(35,35),(215,35),(0,89)]):
    a,e=math.radians(az),math.radians(el);d=Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)));C.location=mid+d*sz*3;C.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();S.render.filepath=f'/tmp/ay{k}.png';bpy.ops.render.render(write_still=True)
