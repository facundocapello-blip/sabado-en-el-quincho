"""cepi-1-2 sin el plato: para la portada, con Ema adelante. Uso: python3 cepi_sin_plato.py ENTRADA SALIDA"""
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
K = 4
im = Image.open(sys.argv[1]).convert('RGBA'); w, h = im.size
G = im.resize((w * K, h * K), Image.LANCZOS)
def masc(p, b=.5):
    m = Image.new('L', G.size); ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in p], fill=255)
    return np.array(m.filter(ImageFilter.GaussianBlur(b * K))).astype(np.float32) / 255
elipse = [(197 + 67.8 * np.cos(t), 155 + 67.2 * np.sin(t)) for t in np.linspace(0, 6.283, 90)] + []
plato = np.maximum(masc(elipse, .2), masc([(225, 98), (245, 98), (245, 125), (225, 125)], .2))
izq = masc([(120, 215), (127, 199), (131, 194), (143, 184.5), (150, 182.5), (160, 183), (166, 185.5), (167.3, 189), (165.5, 192), (172, 194.5), (174.5, 198), (173.5, 201.5), (166.5, 202.5),
            (168.5, 206), (168, 211), (168.5, 216), (166.5, 223), (163, 226), (150, 232)])
der = masc([(275, 150), (260, 152.5), (252, 154), (247.5, 157), (247.3, 161), (250.5, 163.2), (245, 166), (240, 171.5), (240, 175.5), (243, 177), (238.5, 180), (236.8, 183.5), (238.5, 186.5), (238, 190), (240, 193.5), (249, 193),
            (250.5, 197), (240, 207), (240, 225), (275, 225)])
A = np.array(G).astype(np.float32)
base = A.copy()
base[..., 3] *= 1 - plato
def poner(b, m, c):
    a = b[..., 3:] / 255; m = m[..., None]; o = m + a * (1 - m)
    b[..., :3] = (np.array(c) * m + b[..., :3] * a * (1 - m)) / np.maximum(o, 1e-4); b[..., 3:] = o * 255
yy, xx = np.mgrid[0:h * K, 0:w * K] / K
gris = np.array([186, 180, 174.]) * (1.02 - .0035 * (xx - 135) - .001 * (yy - 180))[..., None]
fondo = np.zeros_like(A)
poner(fondo, masc([(120, 172), (137, 176), (150, 181.5), (162, 191), (172, 203), (183, 218), (180, 224), (150, 235), (120, 230)]), gris)       # hombro
t = np.clip((xx - 214) / 34, 0, 1)[..., None]
poner(fondo, masc([(204, 236), (211, 221), (226, 203), (239, 191), (252, 193), (254, 199), (242, 212), (222, 236)]), np.array([164, 92, 62.]) * (1 - t) + np.array([186, 112, 80.]) * t)   # muñeca
# de atrás para adelante: hombro y muñeca, el dibujo sin plato, y las manos
def sobre(a, b):
    x, y = a[..., 3:] / 255, b[..., 3:] / 255; o = y + x * (1 - y)
    return np.dstack([(b[..., :3] * y + a[..., :3] * x * (1 - y)) / np.maximum(o, 1e-4), o * 255])
r = sobre(fondo, base)
for m in (izq, der):
    c = A.copy(); c[..., 3] *= m; r = sobre(r, c)
r[..., 3] *= 1 - masc([(196, 60), (290, 60), (290, 300), (160, 300), (163, 271), (168, 262), (196, 234)], .4)      # el otro brazo queda detrás de Ema: afuera, para que no asome la mano
Image.fromarray(r.clip(0, 255).astype(np.uint8)).resize((w * 2, h * 2), Image.LANCZOS).save(sys.argv[2])
