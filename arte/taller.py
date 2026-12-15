"""Miniaturas del quincho. Ejecutar con Blender --background --factory-startup --python taller.py
Los nudos, costuras y tonos se generan localmente. El modelo usa un material mate y COLOR_0.
Python estándar también permite regenerar los GLB si la máquina no tiene Blender.
"""
import sys, json, struct, os
from pathlib import Path
from math import pi, sin, cos, copysign, sqrt
from functools import lru_cache
ROOT = Path(__file__).absolute().parent
def add(p,q):return tuple(a+b for a,b in zip(p,q))
def sub(p,q):return tuple(a-b for a,b in zip(p,q))
def scale(p,s):return tuple(a*s for a in p)
def norm(v):return scale(v,1/max(1e-8,sqrt(sum(i*i for i in v))))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def power(x,e):return copysign(abs(x)**e,x) if abs(x)>1e-8 else 0.
def rot(p,a):
 x,y,z=p; rz,rx,ry=a
 x,y=x*cos(rz)-y*sin(rz),x*sin(rz)+y*cos(rz)
 y,z=y*cos(rx)-z*sin(rx),y*sin(rx)+z*cos(rx)
 x,z=x*cos(ry)+z*sin(ry),z*cos(ry)-x*sin(ry)
 return (x,y,z)
@lru_cache(None)
def lin(hex):
 def f(c):return ((c+0.055)/1.055)**2.4 if c>.04045 else c/12.92
 return tuple(f(int(hex[i:i+2],16)/255) for i in (0,2,4))
class Batch:
 def __init__(s,name,p=(0,0,0)):
  s.name=name;s.p=p;s.v=[];s.n=[];s.c=[];s.t=[];batches.append(s)
 def vert(s,p,n,c,ao):
  s.v.append(sub(p,s.p));s.n.append(n);s.c.append(tuple(min(1.,i*ao) for i in lin(c)))
 def bridge(s,a,b,N):
  for j in range(N):
   k=(j+1)%N
   s.t.extend(((a+j,b+j,a+k),(a+k,b+j,b+k)))
 def oval(s,p,r,c,n=12,m=8,e=1.,a=(0.,0.,0.)):
  # Y arriba, longitudes en X/Z. Las normales suavizan la lana.
  lo=len(s.v)
  for i in range(m+1):
   lat=(i/m-.5)*pi
   for j in (range(n) if 0<i<m else [0]):
    lon=j/n*2*pi
    uv=(cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon))
    pt=tuple(power(x,e)*y for x,y in zip(uv,r))
    no=norm(tuple(power(x,2-e)/y for x,y in zip(uv,r)))
    pt=rot(pt,a);no=rot(no,a)
    s.vert(add(p,pt),no,c,.905+.095*no[1])
  for j in range(n):
   k=(j+1)%n;hi=lo+1+n*(m-1);l=hi-n
   s.t.extend(((lo,lo+1+j,lo+1+k),(l+j,hi,l+k)))
  for i in range(m-2):
   u=lo+1+i*n;s.bridge(u,u+n,n)
 def cord(s,points,r,c,n=7,closed=False):
  first=len(s.v);L=len(points);u=None
  for i,p in enumerate(points):
   v=norm(sub(points[(i+1)%L] if i<L-1 or closed else p,points[i-1] if i>0 or closed else p))
   if u is None:u=norm(cross(v,(0,0,1) if abs(v[2])<.92 else (0,1,0)))
   w=norm(cross(u,v));u=norm(cross(v,w));radius=r[i] if isinstance(r,(list,tuple)) else r
   for j in range(n):
    a=j*2*pi/n;b=add(scale(u,cos(a)),scale(w,sin(a)))
    s.vert(add(p,scale(b,radius)),b,c,.9+.1*b[1])
   if i:s.bridge(first+(i-1)*n,first+i*n,n)
  if closed:s.bridge(first+(L-1)*n,first,n)
  else:
   end=first+(L-1)*n
   for i in range(1,n-1):s.t.extend(((first,first+i,first+i+1),(end,end+i+1,end+i)))
 def box(s,p,r,c,angle=0):
  for axis in range(3):
   x=(axis+1)%3;y=(axis+2)%3
   for sign in (1,-1):
    start=len(s.v);v=[0,0,0];v[axis]=sign;no=rot(v,(0,0,angle))
    for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]:
     q=[0,0,0];q[axis]=r[axis]*.5*sign;q[x]=a*r[x]*.5;q[y]=b*sign*r[y]*.5
     s.vert(add(p,rot(q,(0,0,angle))),no,c,.91+no[1]*.09)
    s.t.extend(((start,start+1,start+2),(start,start+2,start+3)))
 def ring(s,p,rx,rz,r,c,n=18):
  s.cord([add(p,(rx*cos(i/n*2*pi),0,rz*sin(i/n*2*pi))) for i in range(n)],r,c,6,True)
def writeglb(name):
 data=bytearray();views=[];access=[];nodes=[];meshes=[]
 def buf(a,t,fmt):
  while len(data)%4:data.append(0)
  start=len(data);D=len(a[0]);flat=[v for row in a for v in row]
  data.extend(struct.pack('<'+str(len(flat))+fmt,*flat))
  views.append(dict(buffer=0,byteOffset=start,byteLength=len(data)-start,target=34963 if fmt=='H' else 34962))
  o=dict(bufferView=len(views)-1,componentType=5123 if fmt=='H' else 5126,count=len(a)*D if fmt=='H' else len(a),type=t)
  if fmt!='H':o.update(min=list(map(min,zip(*a))),max=list(map(max,zip(*a))))
  access.append(o);return len(access)-1
 nodes.append(dict(name=name.capitalize(),children=list(range(1,len(batches)+1))))
 for b in batches:
  node=dict(name=b.name,translation=b.p);nodes.append(node)
  if not b.v:continue
  attributes=dict(POSITION=buf(b.v,'VEC3','f'),NORMAL=buf(b.n,'VEC3','f'),COLOR_0=buf(b.c,'VEC3','f'))
  node.update(mesh=len(meshes))
  meshes.append(dict(name=b.name,primitives=[dict(attributes=attributes,indices=buf(b.t,'SCALAR','H'),material=0)]))
 while len(data)%4:data.append(0)
 scene=dict(asset=dict(version='2.0',generator='Taller del quincho'),scene=0,scenes=[dict(nodes=[0])],nodes=nodes,
            meshes=meshes,materials=[dict(name='Fieltro' if name=='jugador' else 'Terracota',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.92))],
            accessors=access,bufferViews=views,buffers=[dict(byteLength=len(data))])
 js=json.dumps(scene,separators=(',',':')).encode('ascii');js+=b' '*((-len(js))%4)
 raw=struct.pack('<4s4I',b'glTF',2,28+len(js)+len(data),len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
 (ROOT/(name+'.glb')).write_bytes(raw)
 print(name,len(raw),'bytes',sum(len(b.t) for b in batches),'triangles',flush=True)
def doll():
 skin='E8A77E'; skinShadow='D58C66'; cheek='DF8465'; stubble='C58B6D'; stubbleDark='8A5D4B'
 hair='1D1B21'; hairSoft='25232B'; whiteLock='EEF1F4'; silverLock='B9C0C9'; eye='21171B'
 ivory='FFF6E4'; tee='23262F'; teeDark='171920'; teeStitch='373B48'; pants='1C1F27'; pantsCuff='2B303C'; shoe='242731'
 b=Batch('Body')
 # Remera negra de manga corta y pantalón negro con caída mate limpia
 b.oval((0,.655,0),(.292,.332,.222),tee,18,12,.74)
 b.oval((0,.44,0),(.258,.136,.200),pants,14,8,.73)
 b.ring((0,.468,0),.258,.200,.020,teeDark)
 # Cuello redondo limpio y piel del cuello
 b.oval((0,.952,0),(.178,.145,.166),skin,14,10)
 b.ring((0,.918,.006),.206,.176,.028,teeDark,18)
 b.ring((0,.900,.008),.211,.180,.009,teeStitch,18)
 # Cabeza con proporciones de miniatura y rasgos de Facu
 h=Batch('Head',(0,.984,0))
 h.oval((0,1.314,.008),(.404,.340,.362),skin,24,14,.82)
 # Sombra sutil de barba corta (barba de 2 días suave en mentón y mandíbula)
 h.oval((0,1.158,.034),(.348,.136,.318),stubble,20,10,.84)
 h.oval((0,1.116,.135),(.215,.088,.215),stubble,16,8,.84)
 h.oval((0,1.174,.349),(.036,.016,.014),stubbleDark,8,5,.85)
 # Base del pelo corto oscuro (costados rebajados y nuca prolija)
 h.oval((0,1.434,-.068),(.418,.296,.348),hair,22,12,.88)
 h.oval((0,1.592,-.015),(.378,.154,.338),hair,20,10,.88)
 for side in (1,-1):
  i=side
  # Orejas
  h.oval((i*.398,1.292,.004),(.068,.092,.072),skin,10,8)
  h.oval((i*.421,1.293,.056),(.029,.044,.022),skinShadow,8,6)
  # Patillas cortas rebajadas
  h.oval((i*.376,1.388,.078),(.044,.114,.072),hair,10,8,.76)
  # Ojos oscuros expresivos con brillo
  h.oval((i*.158,1.350,.356),(.044,.052,.025),eye,14,8,1,(0,0,.22*i))
  h.oval((i*.158-.011,1.368,.378),(.012,.013,.007),ivory,8,6)
  # Mejillas cálidas suaves
  h.oval((i*.238,1.262,.308),(.052,.024,.018),cheek,10,6,1,(0,0,.48*i))
 # Ceja derecha (-X) tupida entera
 h.cord([(-.102,1.434,.344),(-.164,1.448,.332),(-.226,1.430,.308)],[.015,.024,.015],hair,8)
 # Ceja izquierda (+X) tupida con el corte diagonal característico en el extremo
 h.cord([(.102,1.434,.344),(.148,1.447,.334),(.178,1.444,.324)],[.015,.024,.021],hair,8)
 h.cord([(.208,1.436,.314),(.232,1.425,.302)],[.018,.013],hair,7)
 # Nariz y sonrisa amplia
 h.oval((0,1.292,.378),(.046,.032,.030),skinShadow,12,6)
 h.cord([(-.094,1.232,.356),(-.054,1.210,.362),(0,1.202,.365),(.054,1.210,.362),(.094,1.232,.356)],[.009,.013,.014,.013,.009],stubbleDark,7)
 h.oval((0,1.192,.362),(.044,.013,.011),'D9846B',10,6)
 # Textura ondulada oscura en la corona y frente (cohesiva y pareja)
 for x,y,z,rx,ry,rz,col,ang in [
  (.04,1.622,.220,.122,.108,.116,hair,(-.20,0,0)),
  (.175,1.606,.196,.124,.106,.116,hairSoft,(-.15,0,.16)),
  (.286,1.556,.132,.106,.108,.112,hair,(.20,0,.28)),
  (.336,1.488,.055,.076,.106,.098,hair,(.28,0,.20)),
  (.115,1.654,.045,.165,.102,.158,hairSoft,(0,0,.08)),
  (.225,1.604,-.065,.142,.112,.145,hair,(0,-.14,.20)),
  (-.02,1.646,-.120,.172,.108,.152,hair,(0,-.18,0)),
  (.150,1.588,-.195,.142,.118,.134,hairSoft,(0,-.24,.14)),
  (-.205,1.568,-.185,.138,.118,.132,hair,(0,-.24,-.16)),
  (-.326,1.502,.015,.082,.108,.105,hair,(-.26,0,-.20)),
 ]:
  h.oval((x,y,z),(rx,ry,rz),col,12,8,.88,ang)
 # Nuca prolija rebajada (sin bloques sueltos)
 h.oval((0,1.486,-.285),(.315,.168,.125),hair,16,8,.85)
 # Mechón blanco natural (-X, derecha del personaje): continuo y peinado sobre la coronilla (visible de frente y a 47°)
 for x,y,z,rx,ry,rz,col,ang in [
  (-.245,1.568,.215,.082,.072,.092,whiteLock,(-.38,-.16,-.22)),
  (-.178,1.652,.198,.096,.078,.118,whiteLock,(-.25,-.12,-.16)),
  (-.152,1.698,.085,.096,.072,.142,whiteLock,(-.08,-.10,-.12)),
  (-.138,1.692,-.048,.082,.066,.122,silverLock,(-.04,-.12,-.08)),
  (-.232,1.632,.095,.074,.068,.115,silverLock,(-.20,-.10,-.22)),
 ]:
  h.oval((x,y,z),(rx,ry,rz),col,12,8,.84,ang)
 # Hebras continuas peinadas sobre la superficie de la corona (sin quedar tapadas)
 h.cord([(-.276,1.536,.244),(-.228,1.616,.246),(-.192,1.692,.188),(-.168,1.740,.082),(-.152,1.736,-.042),(-.145,1.702,-.145)],[.020,.030,.034,.032,.024,.014],whiteLock,7)
 h.cord([(-.188,1.592,.272),(-.146,1.674,.232),(-.122,1.734,.134),(-.112,1.748,.018),(-.116,1.724,-.095)],[.018,.028,.032,.028,.016],whiteLock,7)
 h.cord([(-.296,1.508,.182),(-.254,1.602,.176),(-.222,1.682,.094),(-.202,1.712,-.018),(-.192,1.686,-.115)],[.015,.024,.026,.022,.012],silverLock,6)
 h.cord([(-.106,1.646,.246),(-.082,1.718,.154),(-.075,1.742,.038),(-.082,1.716,-.075)],[.014,.022,.022,.012],silverLock,6)
 # Brazos: manga corta negra al ras + antebrazo descubierto + manos en el pivote exacto
 for sign,tag in [(1,'L'),(-1,'R')]:
  def x(n):return sign*n
  a=Batch('Arm'+tag,(x(.27),.878,0))
  # Manga corta negra (hombro hasta mitad del brazo) con ruedo pegado en el mismo ángulo
  a.oval((x(.296),.792,-.014),(.112,.145,.118),tee,12,9,.82,(x(.205),.18,0))
  a.oval((x(.316),.692,-.022),(.104,.034,.108),teeDark,12,6,.64,(x(.205),.18,0))
  # Antebrazo descubierto con solapamiento limpio dentro de la manga
  a.oval((x(.342),.602,-.020),(.082,.135,.088),skin,12,8,.84,(x(.12),.08,0))
  # Reloj negro sutil ajustado a la muñeca izquierda
  if sign==1:
   a.oval((x(.356),.542,-.008),(.087,.018,.092),teeDark,12,6,.64,(x(.10),.06,0))
   a.oval((x(.434),.542,-.002),(.016,.022,.024),teeStitch,8,6)
  # Mano y pulgar conservando el anclaje exacto de la tabla
  a.oval((x(.365),.472,.005),(.091,.123,.105),skin,12,8,.82)
  a.oval((x(.295),.482,.054),(.053,.065,.052),skin,10,6)
  # Piernas: pantalón negro + zapatillas oscuras con suela blanca
  l=Batch('Leg'+tag,(x(.136),.43,0))
  l.oval((x(.14),.314,0),(.118,.195,.131),pants,12,8,.79)
  l.oval((x(.14),.212,.005),(.120,.054,.132),pantsCuff,12,6,.54)
  l.oval((x(.14),.113,.04),(.127,.106,.18),shoe,14,8,.72)
  l.oval((x(.14),.043,.047),(.133,.043,.186),ivory,14,8,.54)
  for j in range(2):
   l.oval((x(.14),.192-.018*j,.126+.035*j),(.063,.012,.017),ivory,8,6,.66)
 Batch('Grip',(0,.925,.575))
def grill():
 g=Batch('Horno')
 lime='F9CEA4';stone='FFDEA6';wood='945333';oak='773B32';clay=['C65D3F','D7734C','E68B59','B45340','D96941']
 mortar='E5A875';iron='45383E';soot='372A32';hoop='76615A';flame='FFCC45';sun='FFE79B'
 def block(x,y,z,w,h,d,c):g.box((x,y,z),(w,h,d),c)
 # Fondo de la leñera y paños intercalados de ladrillo
 block(0,.42,-.555,2.48,.84,.17,oak)
 block(0,.061,0,2.49,.122,1.21,'B35C43')
 for j,(x,num) in enumerate([(-1.155,13),(-.063,13),(1.157,6)]):
  block(x,.14*num/2,-.035,.229,.14*num,1.08,mortar)
  for k in range(num):
   for l in range(3+(k%2)):
    z0=max(-.59,-.59+.37*l-.185*(k%2));z1=min(.52,-.59+.37*(l+1)-.185*(k%2))
    c=clay[(j+k*3+l*2)%5];block(x,k*.14+.07,(z0+z1)/2,.247,.128,z1-z0-.014,c)
 # Leña bajo la mesada
 for x in (-.61,.532):
  for j,(offset,y) in enumerate([(-.246,.248),(-.01,.235),(.235,.242),(-.118,.43),(.113,.431),(-.008,.593)]):
   r=.102+.007*(j%3);X=x+offset;Z=.365+.038*(j%3)
   g.cord([(X-.03,y,-.352),(X,y,Z)],r,[oak,'673731','834330'][j%3],8)
   g.cord([(X,y,Z),(X,y,Z+.017)],r*.83,['D39757','F1AE66'][j%2],8)
   g.cord([(X,y,Z+.019),(X,y,Z+.021)],r*.35,wood,7)
 # Canal y parrilla
 block(-.612,1.207,-.491,1.317,1.12,.208,'85483A')
 for j in range(6):
  for k in range(3):block(-.927+.317*k,.925+.14*j,-.383,.30,.123,.035,['9E4D36','AC5535','B45639'][(j+k)%3])
 block(-.612,.725,-.014,1.32,.119,1.23,'9C4333')
 block(-.612,.774,.02,.906,.072,.98,soot)
 block(-.612,.752,.589,1.31,.109,.085,'F29966')
 for j in range(4):
  for k in range(6):
   x=-.945+.134*k;z=-.245+.224*j
   g.oval((x,.836,z),(.081,.054,.13),['FF8627','EB4423','BE2C1D','FFA82A','E33A18'][(k*2+j)%5],7,4,.76,(.012,0,.27*k))
   if (k+j)%3!=0:g.oval((x,.877,z),(.058,.042,.079),['603336','351F27','77332D'][(j+2*k)%3],6,4,.69)
 for k in range(11):
  x=-1.012+k*.081
  block(x,.946,.045,.028,.038,.886,iron)
 for z in (-.325,.418):block(-.608,.933,z,.921,.044,.051,iron)
 for x in (-.93,-.29):
  block(x,.928,.51,.034,.041,.22,iron)
  g.cord([(x-.078,.946,.604),(x+.078,.946,.604)],.04,'9E4D32',9)
 for j,x in enumerate([-.967,-.702,-.548,-.366]):
  g.cord([(x,.836,-.1),(x-.02,.968,-.087),(x+.032,1.078+.076*(j%2),-.137)],[.072,.056,.002],'FF651B',8)
  g.cord([(x,.88,-.063),(x,.956,-.039),(x-.021,1.022+.052*(j%2),-.061)],[.041,.034,.002],flame,7)
 # Campana troncopiramidal de chapa con remaches
 block(-.627,1.784,-.07,1.34,.154,1.181,iron)
 block(-.627,1.741,.538,1.337,.038,.051,'EC9850')
 def layer(y,width,depth,z):return [(-.627+sx*width/2,y,z+sz*depth/2) for sx,sz in [(-1,-1),(-1,1),(1,1),(1,-1)]]
 near=layer(1.86,1.32,1.12,-.075);far=layer(2.284,.526,.48,-.316)
 for j in range(4):
  i=(j+1)%4;q=(near[j],near[i],far[i],far[j]);no=norm(cross(sub(q[1],q[0]),sub(q[2],q[0])));st=len(g.v)
  for p in q:g.vert(p,no,'5D5556',1)
  g.t.extend([(st,st+1,st+2),(st,st+2,st+3)])
  g.cord([near[j],far[j]],.018,iron,7)
 for j in range(7):
  g.oval((-1.201+j*.19,1.803,.529),(.021,.021,.012),lime,7,4)
 block(-.627,2.288,-.316,.59,.084,.546,iron)
 block(-.627,2.492,-.316,.502,.376,.457,mortar)
 for j in range(3):
  for k in range(2):block(-.752+.25*k,2.377+j*.111,-.314,.239,.10,.47,clay[(k+j*2)%5])
 block(-.627,2.687,-.316,.6,.087,.56,stone)
 block(-.627,2.752,-.316,.647,.068,.594,'B54B31')
 block(-.627,2.789,-.316,.47,.021,.425,soot)
 # Tapa de piedra y repasador a rayas
 block(.664,.81,-.006,1.264,.055,1.263,wood)
 block(.664,.882,-.006,1.27,.096,1.277,stone)
 block(.661,1.016,-.553,1.264,.174,.163,'E18B54')
 block(.997,.737,.638,.265,.346,.011,'FFF2CD')
 for x in (.895,.928,1.054,1.086):block(x,.73,.647,.016,.337,.006,'0D999D')
 for y in (.602,.63):block(.997,y,.649,.265,.012,.006,'0D999D')
 # Frascos de especias en el borde del fondo
 for i,x in enumerate([.247,.46,1.122]):
  y=1.021+.019*i;z=-.312
  g.oval((x,y,z),(.086,y-.911,.084),['C54832','F6E5BB','A1673A'][i],12,8,.54)
  g.cord([(x,2*y-.922,z),(x,2*y-.883,z)],.072,oak,12)
  g.ring((x,y,z),.087,.085,.012,['FFCF64','EE7F32','F7E8D9'][i],12)
 Batch('Apoyo',(.66,.975,.17))

if __name__=='__main__':
 batches=[];doll();writeglb("jugador")
 batches=[];grill();writeglb("parrilla")
