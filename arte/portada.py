"""Portada: la familia alrededor de la mesa, en la galería de Garincito.
Uso: python3 arte/portada.py RECORTES ESCENA [titulo]
RECORTES: figuras recortadas (PNG con transparencia) de las planchas de quincho-arte/v2, más lois.png (personajes/lois/asoma).
ESCENA: lo que deja arte/garincito/portada.py. Con «titulo» rehace también el cartel de lamparitas.
Necesita numpy, opencv, pillow, scikit-image y fonttools[woff]. Deja todo en dist/saga/portada/.
"""
import io, json, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

DIST = Path(__file__).resolve().parent.parent / 'dist'
OUT = DIST / 'saga' / 'portada'
W, H = 2340, 1458
U = 10.8                                                # píxeles por centésima del alto de la portada
# de atrás para adelante: dibujo en la portada <- lámina recortada
FIGURAS = {'kichi': 'kichi-1-4', 'facu': 'facu-festeja-5', 'cepi': 'cepi-1-2', 'lale': 'lale-1-4', 'mery': 'mery-1-4', 'luisa': 'luisa-1-4',
           'zelois': 'zelois-brinda-1', 'martu': 'martu-1-3', 'lois': 'lois', 'ema': 'ema-1-1', 'valen': 'valen-1-2'}
ORDEN = list(FIGURAS)


def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)


def save(im, f, q=88): Image.fromarray((im.clip(0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f, 'WEBP', quality=q, method=4)


def jpg(a, f, q=84): Image.fromarray((a.clip(0, 1) * 255 + .5).astype(np.uint8)).save(f, 'WEBP', quality=q, method=4)


def lilita():
    from fontTools.ttLib import TTFont
    b = io.BytesIO(); f = TTFont(DIST / 'vendor/lilita-one-latin-400-normal.woff2'); f.flavor = None; f.save(b)
    p = Path('/tmp/lilita.ttf'); p.write_bytes(b.getvalue()); return str(p)


def grade(im,mul,shade,rim,rimc,dir,feet=.35,sat=1.):
    """mul: tinte; shade: oscurecer hacia abajo; rim: contraluz desde dir (dx,dy)"""
    c,a=im[...,:3].copy(),im[...,3]; h,w=a.shape; k=h/600
    g=c.mean(2,keepdims=True); c=g+(c-g)*sat
    c=c*np.array(mul,np.float32)
    y=np.linspace(0,1,h,dtype=np.float32)[:,None,None]
    c*=1-shade*y**1.6; c*=1-feet*np.clip((y-.9)/.1,0,1)
    r=np.zeros_like(a)
    for d in dir:
        M=np.float32([[1,0,-d[0]*k],[0,1,-d[1]*k]]); s=cv2.warpAffine(a,M,(w,h)); r=np.maximum(r,np.clip(a-blur(s,2*k),0,1))
    r=np.clip(r*1.5,0,1)[...,None]*rim*(1-.75*y)
    c=1-(1-np.clip(c,0,1))*(1-r*np.array(rimc,np.float32))
    return np.dstack([c,a])


def abrir(f): return np.array(Image.open(f).convert('RGBA').resize((W, H), Image.LANCZOS)).astype(np.float32) / 255


def escenario(carpeta, comida):
    """La galería y la mesa, dibujadas por arte/garincito/portada.py. El techo se oscurece para que se lea el título."""
    c = abrir(carpeta / 'escena.png')[..., :3]
    m = abrir(carpeta / 'mesa.png')[..., 3]
    y = np.linspace(H / U, 0, H, dtype=np.float32)[:, None, None]
    x = np.linspace(-1, 1, W, dtype=np.float32)[None, :, None]
    c = c * (1 - .5 * np.clip((y - 62) / 34, 0, 1)) * (1 - .22 * np.abs(x) ** 3)
    jpg(c, OUT / 'fondo.webp', 86)
    for ruta, px, py, h in comida:                      # la comida del juego, con la luz de la escena
        im = Image.open(DIST / f'saga/props/{ruta}.webp').convert('RGBA')
        im.putalpha(im.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.8)))   # sin el borde claro
        alto = round(h * U)
        im = im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS)
        a = grade(np.array(im).astype(np.float32) / 255, (1., .96, .88), .12, .2, (1, .88, .6), [(6, -4)], .1)
        q, r = round(W / 2 + px * U - im.width / 2), round(H - (py - .5) * U - alto)
        t, k = a[..., 3:], np.s_[r:r + alto, q:q + im.width]
        c[k], m[k] = c[k] * (1 - t) + a[..., :3] * t, np.maximum(m[k], t[..., 0])
    ys, xs = np.where(m > .02)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    save(np.dstack([c, m])[y0:y1, x0:x1], OUT / 'mesa.webp', 88)
    print('mesa: x %.1f, y %.1f, alto %.1f' % (((x0 + x1) / 2 - W / 2) / U, (H - y1) / U, (y1 - y0) / U))


def titulo():
    from skimage.morphology import skeletonize
    F=lilita(); w,h=1500,430; S=2
    im=Image.new('L',(w*S,h*S)); d=ImageDraw.Draw(im); d.text((w*S/2,122*S),'Sábado',font=ImageFont.truetype(F,240*S),fill=255,anchor='mm'); d.text((w*S/2,322*S),'en Garincito',font=ImageFont.truetype(F,150*S),fill=255,anchor='mm')
    M=np.array(im); m=cv2.resize(M,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    el=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2)
    dt=cv2.distanceTransform((M>127).astype(np.uint8),cv2.DIST_L2,5); sk=skeletonize(M>127); ys,xs=np.where(sk&(dt>12))
    P=[]; pts=np.c_[xs,ys]/S; order=np.lexsort((pts[:,1],pts[:,0])); taken=np.zeros(len(pts),bool); pts=pts[order]
    dd=dt[ys,xs][order]
    for i in np.argsort(-dd): 
        if all((pts[i][0]-p[0])**2+(pts[i][1]-p[1])**2>(23 if pts[i][1]<228 else 18)**2 for p in P): P.append(pts[i])
    borde=cv2.dilate(m,el(9)); out=cv2.dilate(m,el(14)); ext=out.copy()
    for i in range(1,17): ext=np.maximum(ext,cv2.warpAffine(out,np.float32([[1,0,0],[0,1,i]]),(w,h)))
    yy=np.linspace(0,1,h)[:,None,None]; C_=np.zeros((h,w,3),np.float32)+np.array([.20,.045,.05])
    def on(C_,a,c): a=a[...,None]; return C_*(1-a)+np.array(c)*a
    C_=on(C_,blur(out,.7),[.98,.78,.42]); C_=on(C_,blur(cv2.dilate(m,el(8)),.7),[.28,.05,.06]); 
    red=np.array([.74,.10,.10])*(1.12-.35*yy); a=blur(m,.6)[...,None]; C_=C_*(1-a)+red*a
    inn=np.clip(blur(m,1)-blur(cv2.warpAffine(m,np.float32([[1,0,0],[0,1,5]]),(w,h)),2),0,1)*m; C_=C_*(1-inn[...,None]*.6)
    off=C_.copy(); bul=np.zeros((h,w),np.uint8)
    for x,y in P: cv2.circle(bul,(int(x*8),int(y*8)),int(6.2*8),255,-1,cv2.LINE_AA,3)
    b=bul.astype(np.float32)/255; off=on(off,b,[.62,.47,.33]); alpha=blur(ext,.6)
    X0=np.where(alpha.max(0)>.02)[0]; Y0=np.where(alpha.max(1)>.02)[0]; x0,x1,y0,y1=X0[0],X0[-1]+1,Y0[0],Y0[-1]+1;
    save(np.dstack([off,alpha])[y0:y1,x0:x1].astype(np.float32),OUT/'titulo-off.webp',90)
    pad=60; b=np.pad(b,pad); al=np.pad(alpha,pad); C2=np.pad(C_,((pad,pad),(pad,pad),(0,0)))
    g1,g2=blur(b,9)*1.5,blur(b,34)*1.5; L_=C2*1.05+g1[...,None]*np.array([.95,.50,.14])*.75; L_=L_*(1-b[...,None])+np.array([1,.95,.74])*b[...,None]
    A=np.clip(np.maximum(al,g2*.55+g1*.5*(1-al)),0,1); L_=np.where(al[...,None]>.02,L_*al[...,None]+(1-al[...,None])*np.array([1,.55,.18]),np.array([1,.55,.18]))
    save(np.dstack([L_,A])[y0:y1+120,x0:x1+120].astype(np.float32),OUT/'titulo-on.webp',90)


def figuras(recortes, lugares):
    """Cada figura con la luz de la tarde, que entra por el jardín, y la sombra que le hacen las de adelante."""
    lienzo = lambda: np.zeros((H, W), np.float32)
    piezas = []
    for nombre in ORDEN:
        x, y, h = lugares[nombre]
        im = Image.open(Path(recortes) / f'{FIGURAS[nombre]}.png').convert('RGBA')
        alto = round(h * U)
        im = im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS)
        if nombre in ('zelois', 'facu'):                # estas láminas son más chicas
            im = im.filter(ImageFilter.UnsharpMask(2.2, 90, 2))
        a = np.pad(np.array(im).astype(np.float32) / 255, ((8, 2), (12, 12), (0, 0)))
        a = grade(a, (1.0, .965, .90), .16, .26, (1, .88, .60), [(6, -4), (8, 0)], 0, .86 if nombre == 'facu' else 1.04)
        px, py = round(W / 2 + x * U - a.shape[1] / 2), round(H - y * U - a.shape[0] + 2)
        piezas.append((nombre, a, px, py))
    for i, (nombre, a, px, py) in enumerate(piezas):
        s = lienzo()
        for _, b, qx, qy in piezas[i + 1:]:
            x0, y0, x1, y1 = max(qx, 0), max(qy, 0), min(qx + b.shape[1], W), min(qy + b.shape[0], H)
            s[y0:y1, x0:x1] = np.maximum(s[y0:y1, x0:x1], b[y0 - qy:y1 - qy, x0 - qx:x1 - qx, 3])
        s = blur(np.roll(s, (int(.9 * U), int(-1.3 * U)), (0, 1)), 1.9 * U)
        x0, y0, x1, y1 = max(px, 0), max(py, 0), min(px + a.shape[1], W), min(py + a.shape[0], H)
        t = s[y0:y1, x0:x1, None] * .55
        a[y0 - py:y1 - py, x0 - px:x1 - px, :3] *= 1 - t * np.array([.75, .9, 1.])
        save(a, OUT / f'{nombre}.webp')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    escena = Path(sys.argv[2])
    lugares = json.loads((escena / 'lugares.json').read_text())
    escenario(escena, lugares['comida'])
    figuras(sys.argv[1], lugares)
    if 'titulo' in sys.argv:
        titulo()
