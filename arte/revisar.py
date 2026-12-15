import bpy, sys, math
from mathutils import Vector
from pathlib import Path
D=Path(__file__).absolute().parent
def mat(name,hex):
 m=bpy.data.materials.new(name);m.diffuse_color=(*(float(i)**2.2 for i in hex),1);m.roughness=.86;return m
def box(p,r,m):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.dimensions=r;o.data.materials.append(m);return o
def aim(o,p):
 o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def stage(name):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.context.preferences.filepaths.save_version=0
 s=bpy.context.scene
 bpy.ops.import_scene.gltf(filepath=str(D/(name+'.glb')))
 root=bpy.data.objects[name.capitalize()]
 assert root is not None
 print([(o.name,len(o.data.polygons) if o.data else None) for o in root.children])
 bpy.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')),compress=True)
 scene= s
 scene.render.engine='CYCLES'
 scene.cycles.samples=16;scene.cycles.max_bounces=3;scene.cycles.use_denoising=False
 scene.render.resolution_percentage=100
 scene.world=bpy.data.worlds.new('Cielo')
 scene.world.use_nodes=True
 bg=scene.world.node_tree.nodes['Background'];bg.inputs['Color'].default_value=(.78,.83,1,1);bg.inputs['Strength'].default_value=.68
 scene.view_settings.view_transform='Standard'
 box((0,0,-.06),(200,200,.12),mat('Suelo',(.93,.83,.74)))
 bpy.ops.object.light_add(type='AREA',location=(-2,-3,5))
 key=bpy.context.object;key.data.energy=370;key.data.size=5;key.data.color=(1.,.9,.81);aim(key,(0,0,.75))
 bpy.ops.object.light_add(type='AREA',location=(1,3,4))
 key=bpy.context.object;key.data.energy=100;key.data.size=3;key.data.color=(1.,.74,.51);aim(key,(0,0,.75))
 bpy.ops.object.camera_add(location=(0,-5,5));cam=bpy.context.object;cam.data.type='ORTHO';s.camera=cam
 return root,s,cam
def dup(root):
 nroot=root.copy();bpy.context.collection.objects.link(nroot)
 for p in root.children:
  obj=p.copy();bpy.context.collection.objects.link(obj);obj.parent=nroot
 return nroot
def draw(s,cam,filename,width,height,ortho,elev,focal):
 cam.data.ortho_scale=ortho
 cam.location=(0,-8,focal+8*math.tan(math.radians(elev)));aim(cam,(0,0,focal))
 s.render.resolution_x=width;s.render.resolution_y=height
 s.render.filepath=str(D/(filename+'.png'))
 bpy.ops.render.render(write_still=True)
if 'jugador' in sys.argv:
 r,s,c=stage('jugador')
 colors=mat('Tabla provisoria',(.76,.39,.21))
 for i,(a,arms,legs) in enumerate([(-9,(0,0),(0,0)),(30,(-75,-75),(-16,16)),(137,(24,-24),(-24,24)),(-84,(-75,-75),(0,0))]):
  o=dup(r) if i<3 else r
  o.location[0]=(i-1.5)*1.58
  o.location.z=.039*math.sin(min(1,abs(legs[0])/27)*math.pi/2)
  o.rotation_mode='XYZ';o.rotation_euler.z=math.radians(a)
  bones={p.name.split('.')[0]:p for p in o.children}
  for k,theta in zip(['ArmL','ArmR','LegL','LegR'],arms+legs):
   bones[k].rotation_mode='XYZ';bones[k].rotation_euler.x=math.radians(theta)
  if arms[0]==-75:
   t=box((0,0,0),(1.15,.65,.09),colors);t.parent=bones['Grip']
 draw(s,c,'figuras',1240,440,6.32,17,.87)
 draw(s,c,'poses',1240,440,6.32,47,.84)
if 'parrilla' in sys.argv:
 r,s,c=stage('parrilla');r.rotation_mode='XYZ';r.rotation_euler.z=math.radians(-19)
 draw(s,c,'prueba-parrilla',720,650,4.17,37,1.36)

