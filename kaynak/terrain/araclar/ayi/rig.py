# Ham modeli ölçekler, iskeletini kurar, ayi.blend yazar.
import bpy,math,numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath='ham.fbx')
o=[v for v in bpy.data.objects if v.type=='MESH'][0];bpy.context.view_layer.objects.active=o;o.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
m=o.data;co=np.empty(len(m.vertices)*3);m.vertices.foreach_get('co',co);co=co.reshape(-1,3);co[:,2]+=.6554;m.vertices.foreach_set('co',co.ravel());m.update();o.name='ayi'
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0004);bpy.ops.object.mode_set(mode='OBJECT')
print('v',len(m.vertices))
Z=.6554
B={'root':((0,.35,.02),(0,.35,.3),None),'hips':((0,.74,.30+Z),(0,.42,.27+Z),'root'),'spine':((0,.42,.27+Z),(0,.10,.29+Z),'hips'),'chest':((0,.10,.29+Z),(0,-.24,.30+Z),'spine'),
'neck':((0,-.24,.30+Z),(0,-.54,.26+Z),'chest'),'head':((0,-.54,.26+Z),(0,-.94,.17+Z),'neck'),'jaw':((0,-.62,.13+Z),(0,-.87,.08+Z),'head'),'tail':((0,.80,.28+Z),(0,.92,.10+Z),'hips')}
for s,x in (('L',1),('R',-1)):
    B['scap'+s]=((x*.14,-.04,.44+Z),(x*.22,-.18,.12+Z),'chest');B['up'+s]=((x*.22,-.18,.12+Z),(x*.25,-.09,-.19+Z),'scap'+s);B['fore'+s]=((x*.25,-.09,-.19+Z),(x*.25,-.42,-.53+Z),'up'+s);B['paw'+s]=((x*.25,-.42,-.53+Z),(x*.25,-.62,-.63+Z),'fore'+s)
    B['thigh'+s]=((x*.21,.62,.16+Z),(x*.32,.50,-.23+Z),'hips');B['shin'+s]=((x*.32,.50,-.23+Z),(x*.36,.70,-.50+Z),'thigh'+s);B['foot'+s]=((x*.36,.70,-.50+Z),(x*.36,.48,-.63+Z),'shin'+s)
    B['ear'+s]=((x*.15,-.62,.36+Z),(x*.18,-.62,.45+Z),'head')
    B['cF'+s]=((x*.25,-.42,-.53+Z),(x*.25,-.62,-.63+Z),None);B['cH'+s]=((x*.36,.70,-.50+Z),(x*.36,.48,-.63+Z),None)
    B['pF'+s]=((x*.25,.5,-.15+Z),(x*.25,.6,-.15+Z),'chest');B['pH'+s]=((x*.45,-.4,-.15+Z),(x*.45,-.5,-.15+Z),'hips')
A=bpy.data.armatures.new('arm');a=bpy.data.objects.new('arm',A);bpy.context.collection.objects.link(a);bpy.context.view_layer.objects.active=a
bpy.ops.object.select_all(action='DESELECT');a.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for n,(h,t,p) in B.items():
    b=A.edit_bones.new(n);b.head=h;b.tail=t;b.use_deform=not(n[0]in'cp' and n[1]in'FH') and n not in('root',)
    if p:b.parent=A.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
o.select_set(True);bpy.context.view_layer.objects.active=a;print(bpy.ops.object.parent_set(type='ARMATURE_AUTO'))
g=o.vertex_groups;W=np.zeros((len(m.vertices),len(g)))
for v in m.vertices:
    for e in v.groups:W[v.index,e.group]=e.weight
print('ağırlıksız',(W.sum(1)<.01).sum(),{x.name:round(float(W[:,x.index].sum())) for x in g})
bpy.context.view_layer.objects.active=a;bpy.ops.object.mode_set(mode='POSE')
for s in 'LR':
    for lo,c,p,end in (('fore'+s,'cF'+s,'pF'+s,'paw'+s),('shin'+s,'cH'+s,'pH'+s,'foot'+s)):
        k=a.pose.bones[lo].constraints.new('IK');k.target=a;k.subtarget=c;k.chain_count=2
        k=a.pose.bones[end].constraints.new('COPY_ROTATION');k.target=a;k.subtarget=c
for b in a.pose.bones:b.rotation_mode='QUATERNION'
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/koru/ayi/ayi.blend')
