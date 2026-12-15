"""Miniaturas del quincho. Ejecutar con Blender --background --factory-startup --python elenco.py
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
 scene=dict(asset=dict(version='2.0',generator='Taller del quincho, elenco'),scene=0,scenes=[dict(nodes=[0])],nodes=nodes,
            meshes=meshes,materials=[dict(name='Fieltro' if name in ('lois','kichi') else 'Terracota',pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.92))],
            accessors=access,bufferViews=views,buffers=[dict(byteLength=len(data))])
 js=json.dumps(scene,separators=(',',':')).encode('ascii');js+=b' '*((-len(js))%4)
 raw=struct.pack('<4s4I',b'glTF',2,28+len(js)+len(data),len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
 (ROOT/(name+'.glb')).write_bytes(raw)
 print(name,len(raw),'bytes',sum(len(b.t) for b in batches),'triangles',flush=True)
# Geometría con articulaciones rígidas en el mismo sistema que el protagonista.
ink='251B29'; white='FFF7DA'; cream='FFDC97'; fur='BB633A'; honey='E79249'
red='FA463B'; ruby='C6293C'; lemon='FFE36A'; sky='40BFF1'; blue='254776'
skin='FBB576'; pink='F68861'; hair='8990A2'; grey='C0C8D1'; frost='EBE6D9'
def tilt(b,center,angle):
 for i,v in enumerate(b.v):
  b.v[i]=sub(add(rot(sub(add(v,b.p),center),(0,angle,0)),center),b.p)
  b.n[i]=rot(b.n[i],(0,angle,0))
def dog():
 b=Batch('Body')
 b.oval((0,.407,-.076),(.235,.236,.393),cream,18,10,.88)
 b.oval((0,.502,-.229),(.202,.149,.208),honey,14,8,.94)
 b.oval((0,.452,.163),(.214,.243,.187),white,14,8,.95)
 b.ring((0,.551,.153),.225,.203,.055,red,16)
 b.ring((0,.511,.153),.218,.195,.029,ruby,16)
 b.oval((0,.45,.318),(.109,.114,.042),red,10,6,.77,(.75,0,0))
 b.oval((0,.476,.362),(.037,.037,.012),lemon,8,6)
 # Moño y dos puntas del pañuelo, visibles incluso desde la espalda
 b.oval((-.222,.542,.052),(.079,.069,.075),ruby,10,6)
 b.oval((-.288,.513,-.033),(.053,.048,.114),red,10,7,.75,(0,-.22,.59))
 b.oval((-.253,.557,-.036),(.05,.04,.107),red,10,6,.68,(0,.37,.19))
 for j in range(5):
  z=-.383+j*.066
  b.oval((0,.653-3.1*(z+.229)**2,z),(.008,.01,.02),white,6,4,.87,(0,6.4*(z+.229),0))
 t=Batch('Tail',(0,.448,-.396))
 t.cord([(0,.445,-.38),(0,.48,-.511),(0,.54,-.578),(0,.623,-.597),(0,.694,-.587)],[.054,.066,.072,.071,.064],honey,10)
 t.cord([(0,.684,-.587),(0,.733,-.573),(0,.775,-.547),(0,.81,-.49)],[.067,.067,.048,.007],white,10)
 for i,tag in [(1,'L'),(-1,'R')]:
  for z,key in [(.157,'F'),(-.299,'B')]:
   x=i*.148
   l=Batch('Leg'+key+tag,(x,.356,z))
   l.oval((x,.239,z),(.09,.174,.094),cream,10,8,.83)
   l.oval((x,.089,z+.024),(.099,.089,.122),white,12,8,.78)
   for dx in [-.032,.032]:l.oval((x+dx,.078,z+.14),(.009,.028,.008),'D89760',6,4)
 h=Batch('Head',(0,.555,.184))
 h.oval((0,.767,.275),(.301,.27,.272),cream,20,12,.88)
 h.oval((-.148,.813,.447),(.127,.165,.077),honey,14,10,.9,(.36,-.18,-.57))
 for i in [-1,1]:
  h.oval((i*.268,.783,.209),(.092,.216,.136),fur,14,9,.85,(i*.21,-.36,-.02*i))
  h.oval((i*.244,.914,.227),(.084,.08,.104),'9D4A35',10,6)
  h.oval((i*.127,.806,.52),(.047,.06,.027),ink,12,8,1,(0,-.11,i*.31))
  h.oval((i*.127-.011,.826,.542),(.013,.016,.008),white,8,6)
  h.oval((i*.178,.73,.494),(.04,.022,.016),'FF976D',8,6,1,(0,0,i*.6))
  h.oval((i*.125,.898,.49),(.041,.012,.015),fur,10,6,.81,(-i*.24,0,i*.33))
 h.oval((0,.63,.531),(.099,.08,.062),'64303A',12,8)
 h.oval((0,.606,.582),(.055,.083,.032),'FF7583',10,8,.8,(0,-.31,0))
 h.cord([(0,.579,.624),(0,.619,.613)],.005,'C93754',5)
 for i in [-1,1]:h.oval((i*.056,.703,.548),(.091,.082,.085),white,14,8,.94)
 h.oval((0,.748,.623),(.069,.05,.048),ink,12,8,.75)
 h.oval((-.018,.766,.667),(.019,.01,.005),frost,8,5)
 h.oval((0,.951,.278),(.056,.101,.082),cream,10,6,.92,(-.56,-.22,0))
 tilt(h,(0,.767,.275),-.25)
def shirt(b):
 # Rayas tejidas longitudinales. Cada franja comparte normales con las contiguas.
 p=(0,.836,.016);radius=(.375,.38,.294);e=.78;m=12
 for j in range(12):
  base=len(b.v);c=sky if j%2==0 else white
  for k in range(m+1):
   lat=(k/m-.5)*pi
   for t in range(4):
    a=(j+t/3-.5)*pi/6
    d=(cos(lat)*sin(a),sin(lat),cos(lat)*cos(a))
    co=tuple(power(x,e)*r for x,r in zip(d,radius))
    no=norm(tuple(power(x,2-e)/r for x,r in zip(d,radius)))
    b.vert(add(p,co),no,c,.908+.092*no[1])
   if k:
    for a in range(base+(k-1)*4,base+(k-1)*4+3):
     if k!=1:b.t.append((a,a+1,a+4))
     if k!=m:b.t.append((a+4,a+1,a+5))
def fan():
 b=Batch('Body')
 b.oval((0,.537,0),(.319,.174,.255),blue,16,8,.75)
 shirt(b)
 b.ring((0,.575,.016),.314,.244,.026,blue)
 b.ring((0,1.135,0),.247,.204,.044,blue)
 b.ring((0,1.102,0),.252,.215,.014,lemon)
 for i,tag in [(1,'L'),(-1,'R')]:
  a=Batch('Arm'+tag,(i*.345,1.021,0))
  a.oval((i*.39,.933,0),(.127,.203,.149),sky,14,9,.78,(i*.289,0,0))
  a.oval((i*.448,.718,.016),(.101,.178,.11),skin,12,8,.83,(i*.135,-.14,0))
  a.oval((i*.424,.824,.003),(.134,.051,.145),blue,12,6,.68,(i*.24,0,0))
  a.oval((i*.421,.849,.003),(.135,.023,.146),white,12,6,.68,(i*.24,0,0))
  a.oval((i*.461,.583,.051),(.107,.114,.114),skin,12,8,.8)
  a.oval((i*.39,.607,.127),(.055,.063,.06),skin,10,6)
  for j in range(3):
   a.oval((i*(.474+.016*j),1.068-j*.047,0),(.013,.019,.016),white,6,4)
  l=Batch('Leg'+tag,(i*.165,.508,0))
  x=i*.165
  l.oval((x,.358,.002),(.14,.234,.16),blue,12,8,.78)
  l.oval((x,.244,.008),(.141,.056,.161),'3A6192',12,6,.58)
  l.oval((x,.13,.06),(.144,.12,.205),'703A34',14,8,.69)
  l.oval((x,.05,.067),(.15,.05,.212),'E9BD7C',14,8,.53)
  for j in range(2):l.oval((x,.224-.017*j,.154+.035*j),(.078,.013,.015),white,8,6,.68)
 h=Batch('Head',(0,1.157,0))
 h.oval((0,1.493,.018),(.423,.369,.382),skin,24,14,.86)
 h.oval((0,1.582,-.087),(.445,.347,.355),grey,22,12,.87)
 h.oval((0,1.733,-.008),(.406,.202,.356),grey,18,10,.84)
 for i in [-1,1]:
  h.oval((i*.412,1.482,0),(.074,.096,.076),skin,10,8)
  h.oval((i*.434,1.479,.056),(.031,.047,.025),pink,8,6)
  h.oval((i*.394,1.604,.091),(.063,.149,.106),hair,12,8,.76)
  h.oval((i*.163,1.524,.389),(.042,.055,.028),ink,14,8,1,(0,0,.28*i))
  h.oval((i*.163-.009,1.543,.414),(.013,.014,.009),white,8,6)
  h.oval((i*.243,1.432,.346),(.056,.032,.022),pink,10,6,1,(0,0,.56*i))
  h.cord([(i*.102,1.627,.377),(i*.157,1.649,.359),(i*.234,1.626,.327)],[.017,.031,.014],grey,8)
  h.oval((i*.083,1.384,.404),(.107,.06,.068),hair,14,8,.9,(-.28*i,0,.23*i))
  h.oval((i*.08,1.4,.422),(.101,.054,.061),grey,14,8,.9,(-.28*i,0,.23*i))
  h.oval((i*.05,1.408,.48),(.023,.006,.006),frost,6,4,.87,(-.4*i,0,0))
 h.oval((0,1.458,.43),(.087,.067,.081),'F28B5A',14,8)
 h.cord([(-.069,1.316,.37),(-.032,1.298,.367),(0,1.295,.362),(.032,1.298,.367),(.069,1.316,.37)],[.008,.011,.012,.011,.008],ink,6)
 for k,x in enumerate([-.33,-.225,-.09,.047,.184,.304]):
  y=1.813-1.19*x*x
  h.oval((x,y,.238-.62*x*x),(.119,.12,.123),grey if k%3 else 'D9DBDB',12,8,.9,(-.44,0,0))
 for k in range(5):
  x=-.22+k*.093
  h.oval((x,1.928-.72*x*x,.247-.69*x*x),(.033,.009,.009),frost,8,4,.72,(-1.15*x,0,0))
 tilt(h,(0,1.493,.018),-.157)
for name,maker in [('lois',dog),('kichi',fan)]:
 batches=[];maker();writeglb(name)
 for axis in range(3):
  q=[v[axis]+b.p[axis] for b in batches for v in b.v]
  print('xyz'[axis],round(min(q),4),round(max(q),4))
