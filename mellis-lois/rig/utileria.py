"""Props livianos: cuchara vacía, bocado de carne y atlas en webp. Salida: ../src/webp/"""
import os
import numpy as np
import cv2
from PIL import Image

A = os.path.dirname(os.path.abspath(__file__))
S = os.path.join(A, '../src/')
O = S + 'webp/'
P = os.path.join(A, '../fuentes/')
os.makedirs(O, exist_ok=True)


def g(im, n, q=92):
    im.save(O + n + '.webp', quality=q, alpha_quality=100, method=6)


for n in ('lois', 'mellis'):
    g(Image.open(S + n + '-atlas.png'), n)
g(Image.open(P + 'fondos/cap4-sillitas.webp').convert('RGB'), 'fondo', 90)
for k, v in dict(cuchara='cap4/cuchara_pure', vaso='cap4/vaso_volando', tenedor='cap4/tenedor_carne', pure='minuto/pure_mancha').items():
    g(Image.open(P + 'props/' + v + '.webp').convert('RGBA'), k)
for i, v in enumerate(('calmo', 'fruncido', 'cabron')):
    im = Image.open(P + 'props/cap4/kichi_' + v + '.webp').convert('RGBA')
    g(im.crop((0, 0, im.width, im.width)).resize((120, 120), Image.LANCZOS), 'kichi%d' % i)

# Cuchara vacía: el puré se reemplaza por el hueco turquesa.
c = np.array(Image.open(P + 'props/cap4/cuchara_pure.webp').convert('RGBA'))
hsv = cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2HSV)
m = ((hsv[..., 0] > 8) & (hsv[..., 0] < 34) & (hsv[..., 1] > 60)).astype(np.uint8)
m[:100] = 0
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8))
m = cv2.dilate(m, np.ones((5, 5), np.uint8))
yy, xx = np.mgrid[:c.shape[0], :c.shape[1]]
t = np.clip(((xx - 46) * .5 + (yy - 146) * .8) / 45 * .5 + .5, 0, 1)[..., None]
hueco = np.array([62, 138, 138]) * (1 - t) + np.array([122, 205, 200]) * t
k = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)[..., None]
c[..., :3] = (c[..., :3] * (1 - k) + hueco * k).astype(np.uint8)
g(Image.fromarray(c), 'vacia')

# Bocado de carne: lo que no es metal en la punta del tenedor.
f = Image.open(P + 'props/cap4/tenedor_carne.webp').convert('RGBA')
a = np.array(f.crop((78, 0, 188, 112)))
h = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV)
a[h[..., 1] < 70, 3] = 0
n, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 40).astype(np.uint8), 8)
a[lab != 1 + st[1:, 4].argmax(), 3] = 0
q = Image.fromarray(a)
q = q.crop(q.getbbox())
print('carne', q.size)
g(q.resize((96, 76), Image.LANCZOS), 'carne')
