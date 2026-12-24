"""Portada «La mesa larga»: fondo de noche, mantel, título con lamparitas y figuras con luz cálida.
Uso: python3 arte/portada.py RECORTES
RECORTES es la carpeta con las figuras recortadas (PNG con transparencia) de las planchas de quincho-arte/v2.
Necesita numpy, opencv, pillow, scikit-image y fonttools[woff]. Deja todo en dist/saga/portada/.
"""
import io, sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

DIST = Path(__file__).resolve().parent.parent / 'dist'
OUT = DIST / 'saga' / 'portada'
W, H = 2340, 1080
U = H / 100
rng = np.random.default_rng(11)
# dibujo en la portada <- lámina recortada
FIGURAS = {'cepi': 'cepi-1-2', 'lale': 'lale-1-4', 'kichi': 'kichi-gol-3', 'zelois': 'zelois-brinda-1', 'luisa': 'luisa-1-3',
           'mery': 'mery-1-4', 'facu': 'facu-festeja-6', 'martu': 'martu-1-3', 'ema': 'ema-1-1', 'valen': 'valen-1-2'}


def blur(a, s): return cv2.GaussianBlur(a, (0, 0), s)


def save(im, f, q=88): Image.fromarray((im.clip(0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(f, 'WEBP', quality=q, method=4)


def jpg(a, f, q=84): Image.fromarray((a.clip(0, 1) * 255 + .5).astype(np.uint8)).save(f, 'WEBP', quality=q, method=4)


def bg(n): return cv2.resize(np.array(Image.open(DIST / f'saga/fondos/{n}.webp').convert('RGB')), (1920, 1080), interpolation=cv2.INTER_LANCZOS4).astype(np.float32) / 255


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


def mesa():
    b=bg('cap4-sillitas'); L=b.mean(2,keepdims=True)
    n=b*np.array([.34,.31,.46])*.95
    hot=np.clip((b.min(2)-.62)/.25,0,1); yy,xx=np.mgrid[0:1080,0:1920].astype(np.float32)
    lam=np.clip((b.min(2)-.55)/.3,0,1)*(yy<330)*(b[...,0]>.85)*(1-((xx>1040)&(yy>225)))*(1-((xx>1600)&(yy>215)))
    ventana=((xx>1040)&(yy>250)).astype(np.float32); ventana=blur(ventana,20)[...,None]
    out=np.clip((b[...,1]-b[...,0]*.80)*4,0,1)*(xx>1060)*(yy>270); 
    noche=np.minimum(b,.8)*np.array([.13,.29,.50]); n=n*(1-ventana*.75)+noche*ventana*.75
    n+=lam[...,None]*np.array([1,.74,.36])*.9
    n+=(blur(lam,3)*1.6)[...,None]*np.array([1,.8,.45])+(blur(lam,14)*3.4)[...,None]*np.array([1,.56,.2])+(blur(lam,75)*3.4)[...,None]*np.array([1,.5,.18])
    fire=np.exp(-(((xx-672)/85)**2+((yy-555)/60)**2))[...,None]; n=n+fire*np.array([1.1,.42,.08])+np.exp(-(((xx-672)/330)**2+((yy-600)/260)**2))[...,None]*np.array([.36,.13,.03])
    warm=np.exp(-(((xx-960)/900)**2+((yy-620)/420)**2))[...,None]; n=n+b*warm*np.array([.42,.24,.11])
    jpg(blur(n.astype(np.float32),2.4),OUT/'fondo.webp')
    # mesa: tapa en perspectiva y caida del mantel
    h=int(40*U); top=int(13*U); y,x=np.mgrid[0:h,0:W].astype(np.float32); cx=W/2
    t=np.clip(y/top,0,1); s=.80+.20*t; uu=(x-cx)/s; vv=-430*(1/(.35+.65*t)-1)*.62
    fold=np.sin(x/61+np.sin(x/213)*2.1)+.6*np.sin(x/33+1.7); d=np.clip((y-top)/(h-top),0,1)
    caida=y>top; uu=np.where(caida,x-cx+fold*11*d,uu); vv=np.where(caida,y-top+fold*5*d,vv)
    P=74; f=lambda q:blur(((np.floor(q/P*2)%2)==0).astype(np.float32),1.0)
    c=(f(uu)+f(vv))/2; w=np.array([1,.955,.88]); r=np.array([.74,.10,.10]); m=np.array([.89,.46,.42])
    col=np.where(c[...,None]<.5,w+(m-w)*(c[...,None]*2),m+(r-m)*(c[...,None]*2-1))
    tx=blur(rng.random((h,W)).astype(np.float32),.8); tx=(tx-tx.mean())/tx.std(); col=col*(1+tx[...,None]*.025)
    sh=np.where(caida,.70+.13*fold*np.clip(d*3,0,1)-.26*d,.70+.30*t); sh=np.where(np.abs(y-top)<5,1.05,sh)
    luz=np.exp(-((x-cx)/950)**2)*.38+.70; col=col*(sh*luz)[...,None]*np.array([1.06,.90,.72])
    a=np.clip((y-1)/2,0,1); save(np.dstack([col,a]).astype(np.float32),OUT/'mesa.webp',86)


def titulo():
    from skimage.morphology import skeletonize
    F=lilita(); w,h=1500,430; S=2
    im=Image.new('L',(w*S,h*S)); d=ImageDraw.Draw(im); d.text((w*S/2,122*S),'Sábado',font=ImageFont.truetype(F,240*S),fill=255,anchor='mm'); d.text((w*S/2,322*S),'en el quincho',font=ImageFont.truetype(F,150*S),fill=255,anchor='mm')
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


def figuras(recortes):
    fuentes = {k: Path(recortes) / f'{v}.png' for k, v in FIGURAS.items()}
    fuentes['lois'] = DIST / 'saga/personajes/lois/asoma.webp'
    for nombre, ruta in fuentes.items():
        im = np.pad(np.array(Image.open(ruta).convert('RGBA')).astype(np.float32) / 255, ((8, 2), (12, 12), (0, 0)))
        save(grade(im, (1.0, .87, .74), .30, .62, (1, .72, .34), [(0, 7), (4, 5), (-4, 5)], 0), OUT / f'{nombre}.webp')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    mesa(); titulo(); figuras(sys.argv[1])
