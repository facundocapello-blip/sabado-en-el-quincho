"""Escenografía modular del quincho. python3 arte/patio.py"""
import taller as t
from math import pi,sin,cos
import random
from pathlib import Path
random.seed(8)
t.ROOT=Path(__file__).resolve().parents[1]/'dist/modelos'
t.batches=[]
def layer(name,xyz=(0,0,0)):
 global b
 b=t.Batch(name,xyz)
def box(x,y,z,w,h,d,c,a=0): b.box((x,y,z),(w,h,d),c,a)
def puff(x,y,z,w,h,d,c,e=.7,a=0,n=12): b.oval((x,y,z),(w*.5,h*.5,d*.5),c,n,6,e,(0,0,a))
def line(x,y,z,X,Y,Z,r,c,n=8): b.cord([(x,y,z),(X,Y,Z)],r,c,n)
def disc(x,y,z,r,h,c,n=16): line(x,y-h/2,z,x,y+h/2,z,r,c,n)
def ring(x,y,z,r,w,c): b.ring((x,y,z),r,r,w,c,20)
wood='955139'; oak='BD683B'; cream='FFF0C4'; dark='4E322D'; yellow='FFBC37'; az='258F94'
layer('Baldosas')
box(0,-.32,0,17.45,.54,10.1,'874834')
box(0,-.084,0,17.33,.099,9.94,'A8674A')
for j in range(10):
 for i in range(18):
  x=(i-8.5)*.96;z=(j-4.5)*.988
  c=random.choice(['E1A66B','E1A16A','E6AC75','E8AA70','DB9D66','E5A96C'])
  box(x,-.023,z,.94,.046,.967,c)
  if j in (0,9) or i in (0,17):
   box(x,.002,z,.26,.004,.26,'C2814E',pi/4)
   box(x,.005,z,.17,.004,.17,'F1BF88',pi/4)
for i in range(18):
 box((i-8.5)*.96,-.105,4.97,.947,.2,.16,'C6774B')
# Fondo con ladrillo, maderas al aceite y paños de listones pintados.
layer('Quincho')
box(0,.47,-5.05,17.5,1,.24,'AD593C')
for j in range(4):
 for i in range(22):
  box((i-10.5)*.78+(j%2-.5)*.36,.12+j*.223,-4.92,.753,.202,.13,random.choice(['C86945','C56243','DB8254','C96C40']))
box(0,.944,-4.995,17.4,.136,.36,'F6B86E')
for i in range(36):
 box((i-17.5)*.48,1.64,-5.065,.45,1.32,.13,random.choice(['267D77','2C847D','307B71']))
for x in [-8.54,-3.85,.65,4.06,8.54]:
 box(x,1.22,-5,.265,2.44,.33,wood)
 box(x,2.43,-5,.37,.13,.44,oak)
 box(x,.12,-4.98,.37,.24,.4,dark)
box(0,2.327,-5.05,17.5,.17,.35,'A15832')
box(0,2.43,-5.05,17.45,.072,.38,'D88847')
for s in [-1,1]:
 for j in range(10):
  z=-4.42+.98*j
  h=(1.46 if s==-1 else 1.02) if j<4 else .38 if s==-1 else .18
  box(s*8.68,h*.5,z,.19,h,.973,wood)
  box(s*8.68,h+.035,z,.23,.08,.98,'D88847')
  for k in range(3):box(s*8.562,h*.5,z+(k-1)*.316,.05,h-.025,.294,'397F70')
# Guirnalda, cable oscuro y lámparas de fiesta
def garland(x):return 2.73-.56*abs(sin((x+8.54)*pi/8.54))
for i in range(32):
 x=-8.54+i*.53375;X=x+.53375
 line(x,garland(x),-4.75,X,garland(X),-4.75,.022,'4E3224',5)
 if i%2==1:
  y=garland(x)
  line(x,y,-4.75,x,y-.13,-4.75,.043,dark)
  puff(x,y-.19,-4.75,.18,.224,.18,'FFE688',1)
# Ventana circular, repisa y macetitas
for x in [-2.9,-2.28,-1.66]:
 disc(x,1.105,-4.8,.165,.266,'C45939');disc(x,1.22,-4.8,.19,.065,'F58E5B')
 for i in range(5):
  a=i*pi*.4
  puff(x+.145*cos(a),1.33+(i%2)*.095,-4.8+.12*sin(a),.17,.28,.33,random.choice(['7AC23C','4C9738','A7CB43']),1,-a)
box(-2.28,.967,-4.74,2.15,.13,.57,oak)
for x in [1.32,2,2.68]:
 line(x,1.96,-4.92,x,1.62,-4.92,.046,cream)
 puff(x,1.47,-4.892,.49,.49,.11,'302C30',.87)
 puff(x,1.47,-4.839,.393,.393,.03,'8B6150',.93)
# Sillón ancho con vivo, colocado frente a la tele
layer('Butaca')
x=-6.7;z=-1.38
for a in [-.46,.46]:
 for v in [-.37,.37]:disc(x+a,.115,z+v,.073,.23,wood)
puff(x,.32,z,1.43,.41,1.28,'B85926',.35)
puff(x,.54,z,1.27,.27,1.17,'F9B341',.36)
puff(x,.79,z+.48,1.47,1.26,.39,'D97425',.45)
puff(x,.862,z+.35,1.27,1.05,.36,'FCA52D',.45)
for a in [-.625,.625]:
 puff(x+a,.61,z,.28,.63,1.28,'E3832E',.44)
 puff(x+a,.9,z,.28,.12,1.17,'FFBE46',.45)
# TV en cómoda con patas y pantalla de fútbol
layer('Tele')
x=-6.35;z=-4.36
for a in [-1.07,1.07]:
 for v in [-.26,.26]:disc(x+a,.14,z+v,.071,.28,dark)
box(x,.43,z,2.72,.5,.86,wood)
box(x,.692,z,2.79,.095,.915,'D37C41')
for a in [-.66,.66]:
 box(x+a,.425,z+.434,1.26,.38,.045,oak)
 puff(x+a,.44,z+.47,.12,.115,.07,yellow)
 line(x+a,.736,z+.14,x+a,.94,z,.05,'303239')
puff(x,1.63,z,2.78,1.65,.24,'262132',.16,0,20)
box(x,1.63,z+.125,2.54,1.415,.05,'164944')
for j in range(8):box(x+(j-3.5)*.3,1.63,z+.16,.301,1.28,.02,['319650','47B75A'][j%2])
for j in [-1,1]:
 box(x+j*1.14,1.63,z+.181,.023,1.15,.017,cream)
 box(x,1.63+j*.565,z+.181,2.3,.024,.017,cream)
 box(x+j*.86,1.63,z+.181,.023,.615,.017,cream)
 for a in [-1,1]: box(x+j,1.63+a*.3,z+.181,.283,.023,.017,cream)
box(x,1.63,z+.181,.023,1.15,.017,cream)
b.cord([(x+.22*cos(i*pi/10),1.63+.22*sin(i*pi/10),z+.185) for i in range(20)],.014,cream,5,True)
for a,v in [(-.72,.32),(-.55,-.07),(-.1,-.32),(.49,-.25),(.7,.13),(.08,.26)]:
 puff(x+a,1.63+v,z+.228,.109,.2,.075,'F8F4DD' if a<0 else 'DC3028')
 puff(x+a,1.73+v,z+.228,.095,.095,.08,dark)
# Mesa larga y mantel de cuadros, flecos y ribete
layer('Mesa')
for x in [-3.76,3.76]:
 for z in [-.89,.89]:
  box(x,.432,z,.22,.86,.22,wood)
  box(x,.093,z,.27,.17,.27,dark)
box(0,.724,0,7.92,.21,2.22,wood)
box(0,.876,0,8.16,.16,2.44,'A05537')
box(0,.961,0,8.22,.035,2.49,'FFF1CA')
for i in range(32):
 x=(i-15.5)*.256
 for j in range(10):
  c=['FFF3D3','F59A7C','DC493D'][i%2+j%2]
  box(x,.98,(j-4.5)*.247,.256,.012,.247,c)
 for s in (-1,1):
  box(x,.79,s*1.235,.256,.38,.026,['E35241','F79B75'][i%2])
  box(x,.613,s*1.252,.256,.054,.018,'FFF3D7')
  box(x,.565,s*1.252,.207,.05,.018,'DA4C35')
for s in (-1,1):
 for j in range(10):box(s*4.106,.79,(j-4.5)*.247,.025,.38,.247,['E35241','F79B75'][j%2])
# Cubiertos esmaltados, vasos, servilletas y pan casero
layer('Vajilla')
for s in (-1,1):
 for x in (-3.23,-1.63,0,1.63,3.23):
  if s==1 and x==-1.63:continue
  z=s*.732
  disc(x,.997,z,.399,.018,'BF5A39')
  disc(x,1.017,z,.374,.04,'FFF8E7',24)
  ring(x,1.039,z,.302,.018,'246D7A')
  disc(x,1.048,z,.252,.017,'FAE3BA')
  box(x-.48,1.012,z,.115,.036,.53,az)
  for a in [-.48,.485]:
   line(x+a,1.046,z+s*.233,x+a,1.046,z-s*.173,.023,'E5E4D3',6)
   puff(x+a,1.042,z-s*.19,.085,.046,.175,'E5E4D3')
  disc(x+.51,1.133,.298*s,.106,.265,'E98526')
  disc(x+.51,1.263,.298*s,.108,.029,'FFE783')
  ring(x+.51,1.284,.298*s,.103,.012,cream)
for x in [-2.75,2.64]:
 puff(x,1.095,0,.805,.21,.477,'B67831',.55)
 for j in range(3):
  puff(x+(j-1)*.207,1.206,0,.217,.203,.43,'FFBB57',.73,.31)
  for k in [-1,1]:puff(x+(j-1)*.207+k*.016,1.302,k*.063,.116,.023,.042,'FFE393')
for x in (-1.05,1.03):
 disc(x,1.215,0,.144,.46,'1E7150')
 puff(x,1.436,0,.29,.208,.29,'217658')
 disc(x,1.595,0,.067,.24,'16594E')
 disc(x,1.717,0,.083,.057,'F1AB2C')
 disc(x,1.205,0,.15,.2,'FDE8AD')
puff(.02,1.155,0,.75,.29,.58,'3C8D88',.6)
for i in range(9):puff(.21*cos(i*2.4),1.302+(i%3)*.025,.149*sin(i*2.4),.17,.127,.17,['DC4530','A3C13D','68953D'][i%3])
t.writeglb('patio')
t.batches=[]
layer('Fuente')
puff(0,0,0,1.15,.092,.65,'CA762D',.245,0,16)
puff(0,.038,0,1.12,.03,.62,'E9983B',.245,0,16)
for x in (-.324,-.016,.291):
 puff(x,.104,0,.291,.128,.487,'823627',.69,-.16)
 puff(x,.125,0,.27,.115,.444,'BF5626',.65,-.16)
 for j in range(3):puff(x,.181,(j-1)*.104,.19,.014,.033,'642E23',.8,.32)
for j in range(3):puff(.446,.097,(j-1)*.149,.119,.13,.153,['689E30','F1B817','5F8D2C'][j])
t.writeglb('tabla')
t.batches=[]
layer('Pelota')
puff(0,0,0,.602,.602,.602,'ED3A31',1,0,16)
for h in (-.134,.134):ring(0,h,0,.258,.045,'FFF2CE')
puff(0,.285,0,.255,.051,.255,'F5BC2A')
puff(0,-.285,0,.255,.051,.255,'F5BC2A')
t.writeglb('pelota')
