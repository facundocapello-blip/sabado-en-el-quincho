"""Comprobación de tamaño, orientación, contacto y posición de los anclajes."""
import taller as t
from math import radians
def extents(batches):
 pts=[t.add(v,b.p) for b in batches for v in b.v]
 lo=tuple(min(a) for a in zip(*pts));hi=tuple(max(a) for a in zip(*pts))
 print('Límites',lo,hi)
 assert abs(lo[1])<.001
 for b in batches:
  fails=0;deg=0
  for i,j,k in b.t:
   n=t.cross(t.sub(b.v[j],b.v[i]),t.sub(b.v[k],b.v[i]))
   m=t.add(b.n[i],t.add(b.n[j],b.n[k]))
   d=sum(x*y for x,y in zip(n,m))
   if d<-1e-9:fails+=1
   if sum(x*x for x in n)<1e-20:deg+=1
  print(b.name,len(b.t),'normales invertidas',fails,'caras degeneradas',deg)
  assert fails==0 and deg==0
def at(b,angle):
 return [t.add(b.p,t.rot(v,(0,radians(angle),0))) for v in b.v]
t.batches=[];t.doll();extents(t.batches)
d={o.name:o for o in t.batches}
for side in 'LR':
 arm=d['Arm'+side]
 pts=[y for x,y,z in at(arm,-75) if z>=.25 and abs(x)>.27]
 print('Mano',side,'extremo superior',max(pts),'cara inferior de tabla',d['Grip'].p[1]-.045)
 assert 0<max(pts)-(d['Grip'].p[1]-.045)<.015
for angle in range(0,31,5):
 floor=min(y for name,theta in [('LegL',angle),('LegR',-angle)] for x,y,z in at(d[name],theta))
 print('Piso',angle,round(floor,5))
t.batches=[];t.grill();extents(t.batches)

