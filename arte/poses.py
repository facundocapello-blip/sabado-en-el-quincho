import bpy, math
from pathlib import Path
from mathutils import Vector, Euler
root=Path(__file__).absolute().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES'
S.cycles.samples=8
S.cycles.use_denoising=False
S.cycles.max_bounces=1
S.render.resolution_x=1400;S.render.resolution_y=850;S.render.resolution_percentage=100
S.view_settings.view_transform='Standard'
world=bpy.data.worlds.new('Dia')
S.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs['Color'].default_value=(.84,.82,.78,1)
world.node_tree.nodes['Background'].inputs[1].default_value=.84
def light(name,xyz,energy,size):
 d=bpy.data.lights.new(name,'AREA'); d.shape='DISK';d.size=size;d.energy=energy
 l=bpy.data.objects.new(name,d);S.collection.objects.link(l);l.location=xyz
 l.rotation_euler=Vector([-a for a in xyz]).to_track_quat('-Z','Y').to_euler()
light('Ventana',(-4,-6,8),510,5)
light('Borde',(2,4,5),250,4)
bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.007))
floor=bpy.context.object
m=bpy.data.materials.new('Suelo');m.diffuse_color=(.35,.22,.15,1);floor.data.materials.append(m)
for index,az in enumerate([0,34,-37,155]):
 for typ in ['kichi','lois']:
  before=set(bpy.data.objects)
  bpy.ops.import_scene.gltf(filepath=str(root/(typ+'.glb')))
  chars={o.name.split('.')[0]:o for o in (set(bpy.data.objects)-before)}
  for obj in chars.values():obj.rotation_mode='XYZ'
  top=chars[typ.capitalize()]
  top.location=((index-1.5)*1.83,.765 if typ=='kichi' else -1.14,0.)
  top.rotation_euler=(0,0,math.radians(az))
  for part,ob in chars.items():
   if part in ['Lois','Kichi']:continue
   if part=='Head':ob.rotation_euler=(0,0,math.radians([0,16,-15,0][index]))
   if part=='Tail':ob.rotation_euler=(0,0,math.radians([0,38,-36,16][index]))
   if part.startswith('Leg'):
    a=([0,-75,0,0] if typ=='kichi' else [0,21,-21,0])[index]
    if part in ['LegBL','LegFR']:a*=-1
    ob.rotation_euler=(math.radians(a),0,0)
   if part.startswith('Arm'):
    rad=math.radians(([0,-67,-142,-36])[index]);ang=math.radians([0,0,27,8][index])*(1 if part=='ArmL' else -1)
    ob.rotation_euler=(rad,ang,0)
bpy.ops.object.camera_add()
cam=bpy.context.object;S.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=7.5
for elevation in (46,18):
 a=math.radians(elevation)
 cam.location=(0,-12*math.cos(a),12*math.sin(a)+.73)
 cam.rotation_euler=(math.pi/2-a,0,0)
 S.render.filepath=str(root/('poses%02d.png'%elevation))
 bpy.ops.render.render(write_still=True)
