"""Vegetación del quincho. En la misma carpeta que taller.py, ejecutar python3 jardin.py"""
import taller as t
from math import sin, cos, pi, exp, hypot
from random import Random
rng=Random(84)
u=rng.uniform; pick=rng.choice
t.batches=[]
b=t.Batch('Jardín')
tau=2*pi
shadows=[]
leaf_colors=['5BA94B','6FBF68','A8CB59','349974','409C59','64AB45']
dark=['206E53','225D4E','39814F','2E795A','327C4C','276C50','347D60']
bright=['E9E791','F29256','FFE195','FFAE8B','F7DE9A','FA7666']
def radial(p,ang,r,y):
 x,h,z=p
 return x+cos(ang)*r,h+y,z+sin(ang)*r
def leaves(p,r,h,n,phase):
 # Hojas plegadas en el nervio central y sombreadas en la base
 for i in range(n):
  a=phase+i*2.39996;w=u(.14,.235)*r
  if i%3==0:L=r*u(.32,.57);H=h*u(.85,1)
  elif i%3==1:L=r*u(.73,.92);H=h*u(.61,.81)
  else:L=r*u(.87,1);H=h*u(.38,.56)
  color=pick(leaf_colors);off=len(b.v)
  for j,(f,g,v,shade) in enumerate([(0,0,0,.36),(.50,.58,-1,.75),(.50,.68,0,1.05),(.50,.58,1,.65),(.8,.87,-.74,.81),(.8,.95,0,1.10),(.8,.87,.74,.75),(1,1,0,1.)]):
   point=radial(radial(p,a,f*L,H*g),a+pi/2,w*v,0)
   normal=t.norm((-.55*cos(a)-.4*v*sin(a),.67,-.55*sin(a)+.4*v*cos(a)))
   b.vert(point,normal,color,shade)
  for ix in [(0,2,1),(0,3,2),(1,2,4),(4,2,5),(2,3,5),(5,3,6),(4,5,7),(5,6,7)]:
   b.t.append(tuple(off+k for k in ix))
def flower(x,y,z,r,c):
 # Margaritas y flores anaranjadas de cinco pétalos
 off=len(b.v);a=u(0,pi);b.vert((x,y+r*.36,z),(0,1,0),'FFAC33',1)
 for j in range(10):
  angle=a+tau*j/10;R=r*(1 if j%2 else .55)
  b.vert((x+R*cos(angle),y+(j%2)*.20*r,z+R*sin(angle)),(.24*cos(angle),.971,.24*sin(angle)),c,1.)
  b.t.append((off,off+1+(j+1)%10,off+1+j))
def cushion(x,z,r,h,base,c,tall=False):
 start=len(b.v);m=6 if tall else 4
 b.oval((x,base,z),(r,h,.94*r),c,10 if tall else 7,m,.88)
 for i in range(start,len(b.v)):
  a=(b.v[i][1]-base)/h;b.c[i]=t.scale(b.c[i],.78+.34*a)
 shadows.append((x,z,r*1.34))
def tree(x,z,h,r):
 b.cord([(x,-.55,z),(x+.04,h*.67,z-.08)],[.132,.095],'755340',7)
 cushion(x,z,r,.52*h,h*.48,pick(['478C58','38845D','327654','448A4B']),True)
 for i in range(3):
  a=tau*i/3+.55
  X,Z=x+cos(a)*r*.63,z+sin(a)*r*.63
  cushion(X,Z,r*.59,h*.30,h*u(.41,.60),pick(['5D9E53','368059','417C45','569F51']),True)
# Copas altas al fondo y en el lateral izquierdo
for args in [(-10.54,2.47,1.72,1.05),(-10.11,-1.04,2.27,1.08),(-10.02,-5.45,1.62,1),(-6.96,-6.92,2.33,1.1),(-2.48,-7.12,1.65,1.21),(2.42,-6.7,2.18,1.07),(6.62,-6.68,1.88,1.07)]:tree(*args)
# Macizos irregulares a ambos lados, con claros entre ellos
for side in range(4):
 horizontal=side<2;sign=1 if side%2==0 else -1
 for i in range(17 if horizontal else 10):
  if i%6==4:continue
  d=(i-(8 if horizontal else 4.5))*1.07+u(-.13,.13)
  r=u(.56,.89);pad=r+u(.09,.51)
  x,z=(d,sign*(4.92+pad)) if horizontal else (sign*(8.6+pad),d)
  for j in range(2):
   size=r*(1 if j==0 else u(.48,.76))
   X=x+(j*.59 if horizontal else u(-.05,.05))
   Z=z+(j*.54 if not horizontal else u(-.05,.05))
   top=.45 if Z+size>=4.95 else .62 if X+size>=8.56 else .99
   H=min(top,u(.24,.74))-(.14 if j else 0)
   cushion(X,Z,size,H+.34,-.34,pick(dark if not j else leaf_colors))
   if j and i%3==0:
    color=pick(bright)
    for k in range(3):
     a=tau*k/3+.4
     flower(X+.32*size*cos(a),H-.022,Z+.32*size*sin(a),u(.066,.113),color)
  if i%2==0:
   x,z=(d-.34,sign*5.432) if horizontal else (sign*9.113,d-.31)
   leaves((x,-.48,z),u(.31,.43),u(.56,.91),7,u(0,4))
# Pasto más bajo y ramilletes sueltos
for i in range(112):
 if i%2==0:x,z=u(-13,13),pick([-1,1])*u(6.66,10.22)
 else:x,z=pick([-1,1])*u(10.4,15.81),u(-7.1,7.1)
 r=u(.12,.31)
 if i%4==0:
  leaves((x,-.55,z),r,u(.17,.37),4,u(0,pi))
 else:
  for j in range(3):
   a=j*2.1+u(-.4,.4);p=radial((x,-.538,z),a,r*.7,.0)
   b.oval(p,(r*.6,.023,r*.3),pick(['40784C','427C59','306B49','538051']),5,2,1,(0,0,-a))
# Verificación conservadora por caja de cada triángulo
for f in b.t:
 a=[b.v[i] for i in f]
 xs,ys,zs=zip(*a)
 assert min(xs)>8.6 or max(xs)<-8.6 or min(zs)>4.92 or max(zs)<-4.92, a
 assert max(ys)<=.48 if max(zs)>4.98 else max(ys)<=.65 if max(xs)>8.6 else max(ys)<=2.4, a
print('Bordes verificados',len(b.t),'tris')
# Césped bajo la plataforma, con sombras suaves calculadas una sola vez
start=len(b.v)
X=[-27.5,-18,-15]+[j*.5 for j in range(-28,29)]+[15,18,27.5]
Z=[-25,-15,-11]+[j*.5 for j in range(-20,21)]+[11,15,25]
for j,z in enumerate(Z):
 for i,x in enumerate(X):
  d=hypot(max(0,abs(x)-8.6),max(0,abs(z)-4.92))
  ao=.74*exp(-(d/.61)**2)
  for sx,sz,r in shadows:
   if abs(x-sx)>r*1.9 or abs(z-sz)>r*1.9:continue
   ao=max(ao,.84*exp(-((x-sx-.12)**2+(z-sz-.08)**2)/(r*r*.74)))
  shade=.86+.11*sin(x*1.75+sin(z*2))+.069*cos(z*2-x*.85)+.07*sin(x*.47+z*.92)
  b.vert((x,-.55,z),(0,1,0),'366D4C',shade*(1-ao))
  if i*j:
   k=start+j*len(X)+i;row=len(X)
   if abs(x)<8 and abs(z)<4:continue
   b.t.extend(((k-row-1,k-1,k),(k-row-1,k,k-row)))
# Las únicas plantas dentro del quincho, cuatro macetas con borde esmaltado
for i,(x,z) in enumerate([(-7.83,3.95),(7.73,3.9),(-8,-3.94),(7.76,-4)]):
 off=len(b.v)
 b.cord([(x,.0,z),(x,.075,z),(x,.356,z),(x,.435,z)],[.193,.238,.302,.296],'D16643',12)
 b.ring((x,.384,z),.299,.299,.046,'F59C64',12)
 b.ring((x,.277,z),.285,.285,.015,'FFD397',12)
 b.oval((x,.437,z),(.272,.041,.272),'603B34',12,4)
 leaves((x,.435,z),.583,.944,17,i*2.18)
 radius=max(hypot(X-x,Z-z) for X,Y,Z in b.v[off:]);h=max(Y for X,Y,Z in b.v[off:])
 assert radius<=.61 and h<=1.4
 print('Maceta',i+1,round(radius,3),round(h,3))
t.writeglb('jardin')

