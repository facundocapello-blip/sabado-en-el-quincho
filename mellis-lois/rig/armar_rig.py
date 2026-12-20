"""Arma mallas con pesos (skinning 2D) sobre poses pintadas.

Uso: python armar_rig.py  -> escribe ../src/{lois,mellis}-{rig.json,atlas.png} y ./debug-*.jpg
Todo local. No sube nada a ningún servicio.
"""
import json, math, os, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
SAGA_FEEL = os.path.normpath(os.path.join(AQUI, '../fuentes'))
SRC = os.path.normpath(os.path.join(AQUI, '../src'))

# Huesos: nombre -> (padre, pivote, punta, sigma_px)
def lois(p):
    return SAGA_FEEL + '/lois/' + p + '.webp'

E = dict  # opciones: pen = desventaja en px, x = segmentos fuente extra
POSES = {
 'sentada': dict(cara=dict(ojos=[[123,62],[196,62]],nariz=[161,92],boca=[161,128],r=62), img=lois('pose1'), suelo=(160, 408), limpiar_sombra=True, huesos={
   'root': (None, (160, 330), (160, 300)),
   'spine': ('root', (160, 330), (160, 205), E(x=[((110, 240), (210, 240)), ((105, 300), (215, 300))])),
   'neck': ('spine', (160, 205), (160, 150), E(x=[((110, 175), (210, 175))])),
   'head': ('neck', (160, 150), (160, 72), E(x=[((110, 88), (210, 88)), ((122, 45), (198, 45)), ((130, 125), (190, 125))])),
   'earL': ('head', (90, 40), (62, 46), E(pen=14)),
   'earR': ('head', (226, 36), (255, 46), E(pen=14)),
   'tail0': ('root', (96, 366), (55, 358), E(pen=6)),
   'tail1': ('tail0', (55, 358), (12, 336)),
   'fl0': ('spine', (118, 292), (118, 340), E(pen=6)),
   'fl1': ('fl0', (118, 340), (112, 400)),
   'fr0': ('spine', (205, 292), (205, 340), E(pen=6)),
   'fr1': ('fr0', (205, 340), (210, 400)),
   'bl0': ('root', (85, 335), (66, 386), E(pen=6)),
   'br0': ('root', (230, 335), (236, 386), E(pen=6)),
 }),
 'agachada': dict(cara=dict(ojos=[[216,179],[294,175]],nariz=[276,209],boca=[268,262],r=62), basura=[(188,352,330,388),(246,360,308,390,.5)], img=lois('pose2'), suelo=(200, 408), limpiar_sombra=True, huesos={
   'root': (None, (80, 172), (110, 190)),
   'spine': ('root', (80, 172), (200, 262), E(x=[((60, 200), (180, 300)), ((110, 170), (200, 220))])),
   'neck': ('spine', (200, 262), (232, 228), E(x=[((180, 262), (260, 300))])),
   'head': ('neck', (232, 228), (272, 182), E(x=[((210, 180), (310, 180)), ((222, 240), (300, 258)), ((190, 150), (280, 140))])),
   'earL': ('head', (176, 140), (132, 152), E(pen=14)),
   'earR': ('head', (296, 118), (336, 150), E(pen=14)),
   'tail0': ('root', (85, 112), (70, 62), E(pen=8)),
   'tail1': ('tail0', (70, 62), (90, 16)),
   'bl0': ('root', (55, 240), (40, 290), E(pen=8)),
   'bl1': ('bl0', (40, 290), (30, 345)),
   'fl0': ('spine', (175, 340), (200, 370), E(pen=8)),
   'fl1': ('fl0', (200, 370), (226, 398)),
   'fr0': ('spine', (296, 335), (325, 356), E(pen=8)),
   'fr1': ('fr0', (325, 356), (356, 380)),
 }),
 'trote': dict(cara=dict(ojos=[[40,79],[111,83]],nariz=[57,113],boca=[66,160],r=60), basura=[(150,305,196,368),(40,356,150,372)], img=lois('pose3'), suelo=(140, 404), limpiar_sombra=True, huesos={
   'root': (None, (240, 232), (262, 242)),
   'spine': ('root', (240, 232), (132, 258), E(x=[((110, 240), (220, 230)), ((110, 290), (210, 285))])),
   'neck': ('spine', (132, 258), (140, 186), E(x=[((90, 200), (160, 215))])),
   'head': ('neck', (140, 186), (70, 110), E(x=[((40, 80), (130, 80)), ((30, 125), (120, 150)), ((60, 42), (130, 42))])),
   'earL': ('head', (32, 36), (15, 20), E(pen=14)),
   'earR': ('head', (160, 38), (200, 30), E(pen=14)),
   'tail0': ('root', (250, 176), (275, 130), E(pen=8)),
   'tail1': ('tail0', (275, 130), (285, 90)),
   'fl0': ('spine', (70, 295), (42, 330), E(pen=8)),
   'fl1': ('fl0', (42, 330), (35, 370)),
   'fr0': ('spine', (130, 310), (116, 350), E(pen=8)),
   'fr1': ('fr0', (116, 350), (102, 395)),
   'bl0': ('root', (205, 310), (186, 340), E(pen=8)),
   'bl1': ('bl0', (186, 340), (180, 370)),
   'br0': ('root', (265, 285), (290, 320), E(pen=8)),
   'br1': ('br0', (290, 320), (290, 350)),
 }),
 'salto': dict(cara=dict(ojos=[[54,57],[114,67]],nariz=[64,79],boca=[62,122],r=56), basura=[(120,360,190,384)], img=lois('pose4'), suelo=(130, 400), limpiar_sombra=True, huesos={
   'root': (None, (170, 300), (170, 280)),
   'spine': ('root', (170, 300), (120, 240), E(x=[((60, 230), (170, 250)), ((100, 290), (200, 290))])),
   'neck': ('spine', (120, 240), (110, 182), E(x=[((50, 170), (140, 180))])),
   'head': ('neck', (110, 182), (76, 76), E(x=[((40, 95), (150, 95)), ((40, 130), (140, 125)), ((60, 45), (130, 45))])),
   'earL': ('head', (40, 30), (15, 25), E(pen=14)),
   'earR': ('head', (156, 45), (195, 55), E(pen=14)),
   'tail0': ('root', (205, 235), (225, 190), E(pen=10)),
   'tail1': ('tail0', (225, 190), (230, 155)),
   'fl0': ('spine', (45, 285), (30, 310), E(pen=8)),
   'fl1': ('fl0', (30, 310), (30, 340)),
   'fr0': ('spine', (105, 315), (90, 340), E(pen=8)),
   'fr1': ('fr0', (90, 340), (90, 360)),
   'bl0': ('root', (130, 325), (120, 370), E(pen=8)),
   'bl1': ('bl0', (120, 370), (115, 395)),
   'br0': ('root', (190, 320), (200, 360), E(pen=8)),
   'br1': ('br0', (200, 360), (215, 400)),
 }),
}

PASO = 5          # lado de celda de la malla (px)
SIGMA = 7.0       # ancho de mezcla entre huesos (px)


def borde_limpio(im):
    """Contorno sin halo: recorta 1 px, suaviza y copia el color de adentro hacia el borde."""
    a = im[..., 3].astype(np.float32)
    a = cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)), (0, 0), .8)
    dentro = cv2.erode((im[..., 3] > 235).astype(np.uint8), np.ones((5, 5), np.uint8))
    _, lab = cv2.distanceTransformWithLabels(1 - dentro, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(dentro)
    lut = np.zeros(lab.max() + 1, np.int64)
    lut[lab[dentro > 0]] = np.arange(len(ys))
    k = lut[lab]
    rgb = im[..., :3].copy()
    fuera = dentro == 0
    cerca = rgb[ys[k], xs[k]]
    # Solo se reemplaza lo que es más claro que el interior (halo); el resto se respeta.
    halo = fuera & ((rgb.astype(int).min(-1) > cerca.astype(int).min(-1) + 14) | (im[..., 3] < 200))
    rgb[halo] = cerca[halo]
    return np.dstack([rgb, a.clip(0, 255).astype(np.uint8)])


def cargar(path, limpiar_sombra, basura=()):
    im = np.array(Image.open(path).convert('RGBA')).astype(np.float32)
    rgb, a = im[..., :3], im[..., 3]
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)
    h = a.shape[0]
    if limpiar_sombra:
        # Sombra gris horneada abajo: poco saturada, media luminosidad.
        yy = np.arange(h)[:, None] * np.ones_like(a)
        sombra = (yy > h * .72) & (sat < .10) & (mx > 120) & (mx < 236)
        a[sombra] = 0
    for x0, y0, x1, y1, *tope in basura:  # restos de sombra entre las patas
        z = np.zeros_like(a, bool); z[y0:y1, x0:x1] = True
        a[z & (sat < (tope[0] if tope else .13))] = 0
    # Halo claro en el borde: se desatura y aclara contra el fondo gris claro.
    borde = cv2.erode((a > 20).astype(np.uint8), np.ones((5, 5), np.uint8)) == 0
    halo = borde & (a > 0) & (sat < .16) & (mn > 165)
    a[halo] *= .15
    # Restos sueltos: solo el componente grande (más colas/orejas pegadas).
    m = (a > 30).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    if n > 2:
        keep = np.zeros(n, bool)
        big = st[1:, cv2.CC_STAT_AREA].max()
        keep[1:] = st[1:, cv2.CC_STAT_AREA] > big * .02
        a[~keep[lab] & (lab > 0)] = 0
        a[(lab == 0) & (a > 0) & (a < 60)] = 0
    im[..., 3] = a
    return borde_limpio(im.clip(0, 255).astype(np.uint8))


def geodesica(mask, fuentes):
    """Distancia dentro de la máscara desde los píxeles fuente (relajación 8-vecinos)."""
    INF = 1e9
    d = np.full(mask.shape, INF, np.float32)
    d[fuentes] = 0
    bloqueo = ~mask
    vec = [(-1, 0, 1), (1, 0, 1), (0, -1, 1), (0, 1, 1),
           (-1, -1, 1.414), (-1, 1, 1.414), (1, -1, 1.414), (1, 1, 1.414)]
    for _ in range(2000):
        prev = d.copy()
        for dy, dx, c in vec:
            sh = np.full_like(d, INF)
            ys = slice(max(dy, 0), d.shape[0] + min(dy, 0))
            yd = slice(max(-dy, 0), d.shape[0] + min(-dy, 0))
            xs = slice(max(dx, 0), d.shape[1] + min(dx, 0))
            xd = slice(max(-dx, 0), d.shape[1] + min(-dx, 0))
            sh[yd, xd] = d[ys, xs] + c
            np.minimum(d, sh, out=d)
        d[bloqueo] = INF
        if np.array_equal(prev, d):
            break
    return d


def armar_pose(nombre, cfg, PASO=PASO):
    im = cfg['im'] if 'im' in cfg else cargar(cfg['img'], cfg['limpiar_sombra'], cfg.get('basura', ()))
    H, W = im.shape[:2]
    alpha = im[..., 3]
    mask_full = alpha > 24
    # Pesos a media resolución, con la máscara un poco dilatada para que el
    # borde semitransparente quede adentro.
    R = 2
    mask = cv2.resize(cv2.dilate(mask_full.astype(np.uint8), np.ones((5, 5), np.uint8)), (W // R, H // R), interpolation=cv2.INTER_NEAREST) > 0
    huesos = cfg['huesos']
    nombres = list(huesos)
    dist = []
    for n in nombres:
        _, p, q, *op = huesos[n]
        op = op[0] if op else {}
        f = np.zeros(mask.shape, bool)
        for (sp, sq) in [(p, q)] + op.get('x', []):
          for t in np.linspace(0, 1, 80):
            x = (sp[0] + (sq[0] - sp[0]) * t) / R
            y = (sp[1] + (sq[1] - sp[1]) * t) / R
            xi, yi = int(round(x)), int(round(y))
            if 0 <= yi < f.shape[0] and 0 <= xi < f.shape[1]:
                f[yi, xi] = True
        f &= mask
        if not f.any():  # hueso fuera de la máscara: usar el píxel más cercano
            ys, xs = np.nonzero(mask)
            px, py = (p[0] + q[0]) / 2 / R, (p[1] + q[1]) / 2 / R
            k = np.argmin((xs - px) ** 2 + (ys - py) ** 2)
            f[ys[k], xs[k]] = True
        dist.append(geodesica(mask, f) * R + op.get('pen', 0))
    dist = np.stack(dist)  # B,h,w
    # Para vértices fuera de la máscara: copiar el píxel de máscara más cercano.
    _, lab = cv2.distanceTransformWithLabels((~mask).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(~((~mask).astype(bool)))
    # label de cada pixel cero (máscara) -> coordenada
    zero_lab = lab[mask]
    lut = np.zeros(lab.max() + 1, np.int64)
    lut[zero_lab] = np.arange(len(zero_lab))
    mys, mxs = np.nonzero(mask)

    def pesos_en(x, y):
        xi = min(max(int(x / R), 0), mask.shape[1] - 1)
        yi = min(max(int(y / R), 0), mask.shape[0] - 1)
        k = lut[lab[yi, xi]]
        yy, xx = mys[k], mxs[k]
        d = dist[:, yy, xx]
        dmin = d.min()
        w = np.exp(-(d - dmin) / SIGMA)
        w[d > 1e8] = 0
        idx = np.argsort(-w)[:4]
        ww = w[idx]
        if 'mezcla' in cfg:
            ww = cfg['mezcla'](x, y, idx, ww / ww.sum())
        ww = ww / ww.sum()
        return idx.tolist(), ww.tolist()

    # Malla de grilla: se conservan las celdas con contenido.
    x0, y0, x1, y1 = Image.fromarray(alpha).point(lambda v: 255 if v > 8 else 0).getbbox()
    x0, y0 = max(0, x0 - PASO), max(0, y0 - PASO)
    nx = (x1 - x0) // PASO + 2
    ny = (y1 - y0) // PASO + 2
    vid = {}
    verts, bi, bw, idx = [], [], [], []
    cont = alpha > 8

    def v(i, j):
        if (i, j) not in vid:
            x, y = min(x0 + i * PASO, W), min(y0 + j * PASO, H)
            vid[(i, j)] = len(verts)
            verts.append((x, y))
            a, b = pesos_en(x, y)
            bi.append(a); bw.append(b)
        return vid[(i, j)]

    for j in range(ny - 1):
        for i in range(nx - 1):
            cx0, cy0 = x0 + i * PASO, y0 + j * PASO
            cel = cont[cy0:min(cy0 + PASO, H), cx0:min(cx0 + PASO, W)]
            if cel.size == 0 or not cel.any():
                continue
            a, b, c, d = v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)
            idx += [a, b, c, a, c, d]
    # Ordenar huesos por jerarquía (padre antes que hijo)
    out_huesos = []
    for n in nombres:
        pad, p, q, *_ = huesos[n]
        out_huesos.append(dict(n=n, padre=nombres.index(pad) if pad else -1, p=list(p), q=list(q)))
    return im, dict(w=W, h=H, suelo=list(cfg['suelo']), huesos=out_huesos, cara=cfg['cara'],
                    v=[c for xy in verts for c in xy],
                    bi=[c for q in bi for c in (q + [0] * 4)[:4]],
                    bw=[round(c, 4) for q in bw for c in (q + [0] * 4)[:4]],
                    i=idx), dist


COLORES = [(230, 25, 75), (60, 180, 75), (255, 225, 25), (0, 130, 200), (245, 130, 48), (145, 30, 180), (70, 240, 240),
           (240, 50, 230), (210, 245, 60), (250, 190, 212), (0, 128, 128), (220, 190, 255), (170, 110, 40), (255, 250, 200),
           (128, 0, 0), (170, 255, 195), (128, 128, 0)]


def debug(nombre, im, rig):
    W, H = rig['w'], rig['h']
    S = 2
    base = Image.new('RGBA', (W, H), (40, 50, 60, 255))
    base.alpha_composite(Image.fromarray(im))
    base = base.resize((W * S, H * S))
    col = Image.new('RGBA', base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(col)
    v = rig['v']
    for k in range(0, len(rig['i']), 3):
        tri = rig['i'][k:k + 3]
        pts = [(v[t * 2] * S, v[t * 2 + 1] * S) for t in tri]
        dom = rig['bi'][tri[0] * 4]
        c = COLORES[dom % len(COLORES)]
        d.polygon(pts, fill=c + (70,), outline=c + (120,))
    for b in rig['huesos']:
        d.line([(b['p'][0] * S, b['p'][1] * S), (b['q'][0] * S, b['q'][1] * S)], fill=(255, 255, 255, 255), width=3)
        d.ellipse([b['p'][0] * S - 4, b['p'][1] * S - 4, b['p'][0] * S + 4, b['p'][1] * S + 4], fill=(255, 0, 0, 255))
        d.text((b['p'][0] * S + 5, b['p'][1] * S - 12), b['n'], fill=(255, 255, 255, 255))
    out = Image.alpha_composite(base, col)
    out.convert('RGB').save(os.path.join(AQUI, 'debug-' + nombre + '.jpg'), quality=85)



def alisar_borde(im):
    """El color copiado al contorno queda dentado: se promedia con sus vecinos opacos, solo en el borde."""
    a = (im[..., 3] > 60).astype(np.float32)
    borde = cv2.erode(a, np.ones((3, 3), np.uint8)) < 1
    peso = cv2.GaussianBlur(a, (0, 0), 1.1)
    prom = cv2.GaussianBlur(im[..., :3].astype(np.float32) * a[..., None], (0, 0), 1.1) / np.maximum(peso, .05)[..., None]
    im = im.copy()
    im[borde & (peso > .05), :3] = prom[borde & (peso > .05)].clip(0, 255)
    return im


def alisar_silla(im, desde):
    """Las patas de la silla tienen el contorno dentado: se alisa de la bandeja para abajo."""
    im = im.copy()
    a = cv2.GaussianBlur(im[..., 3].astype(np.float32) / 255, (0, 0), 1.9)
    im[desde:, :, 3] = (((a - .32) / .36).clip(0, 1) * 255).astype(np.uint8)[desde:]
    return im


def pie_valen(im, molde):
    """El apoyapiés de Valen quedó gris junto al zapato izquierdo: se le devuelve el color de la madera."""
    r = cv2.matchTemplate(im[..., :3], molde[235:290, 30:100, :3], cv2.TM_SQDIFF)
    _, _, (mx, my), _ = cv2.minMaxLoc(r)
    dx, dy = mx - 30, my - 235
    im = im.copy()
    rgb = im[..., :3].astype(np.float32)
    sat = (rgb.max(-1) - rgb.min(-1)) / np.maximum(rgb.max(-1), 1)
    lum = rgb.mean(-1)
    zona = np.zeros(im.shape[:2], np.uint8)
    # Desde la suela hacia abajo, hasta el canto de madera y el otro zapato.
    pol = np.array([[20, 243], [34, 250], [46, 258], [62, 263], [66, 256], [88, 256], [86, 265], [62, 270], [44, 268], [20, 260]]) + [dx, dy]
    cv2.fillPoly(zona, [pol.astype(np.int32)], 1)
    f = cv2.GaussianBlur((zona * (sat < .3)).astype(np.float32), (0, 0), .7)[..., None]
    madera = np.array([205, 148, 96], np.float32) * (lum / 168).clip(.45, 1.15)[..., None]
    rgb = rgb * (1 - f) + madera * f
    # Pedacito de fondo blanco entre la pierna y la silla.
    z = np.zeros(im.shape[:2], bool); z[227 + dy:245 + dy, 98 + dx:109 + dx] = True
    rgb[z & (lum > 105) & (sat < .4)] = (92, 56, 34)
    im[..., :3] = rgb.clip(0, 255).astype(np.uint8)
    return im


def mellis():
    """Las dos mellis: silla y bandeja fijas al root; torso y cabeza se mueven."""
    import base64, io
    d = json.load(open(os.path.join(AQUI, '../fuentes/sillas.json')))
    out = {}
    abrir = lambda k: np.array(Image.open(io.BytesIO(base64.b64decode(d[k].split(',')[1]))).convert('RGBA'))
    molde = borde_limpio(abrir(next(k for k in d if 'valen_idle' in k)))
    for k in sorted(d):
        quien, gesto = os.path.basename(k)[:-5].split('_', 1)
        im = borde_limpio(abrir(k))
        if quien == 'valen': im = pie_valen(im, molde)
        im = alisar_borde(im)
        H, W = im.shape[:2]
        im = alisar_silla(im, H - 353 + 205)
        dy = H - 353  # todas apoyan abajo
        m = (lambda x: x) if quien == 'ema' else (lambda x: 232 - x)
        P = lambda x, y: (m(x), y + dy)
        bandeja = 158 + dy
        def mezcla(x, y, idx, ww, b=bandeja):
            f = min(max((b + 6 - y) / 16, 0), 1); f = f * f * (3 - 2 * f)
            r = ww * f
            for n, i in enumerate(idx):
                if i == 0: r[n] += 1 - f; break
            else:
                r[-1] += 1 - f; idx[-1] = 0
            return r
        cara = dict(ojos=[], nariz=list(P(120, 82)), boca=list(P(120, 98)), r=46)
        if gesto == 'kiss': cara['nariz'] = list(P(130, 60)); cara['boca'] = list(P(132, 66))
        out[quien + '_' + gesto] = dict(im=im, cara=cara, suelo=(W // 2, H - 6), mezcla=mezcla, huesos={
            'root': (None, P(120, 200), P(120, 170), E(x=[(P(30, 172), P(225, 172)), (P(34, 108), P(40, 160)), (P(56, 104), P(58, 146)), (P(45, 102), P(70, 92))])),
            'torso': ('root', P(112, 160), P(112, 122), E(x=[(P(82, 132), P(140, 128)), (P(80, 150), P(142, 150))])),
            'head': ('torso', P(112, 112), P(112, 40), E(x=[(P(74, 60), P(150, 60)), (P(90, 98), P(138, 100)), (P(72, 84), P(152, 84)), (P(88, 24), P(138, 24)), (P(65, 70), P(70, 94))])),
        })
    return out


def empacar(poses, salida, ancho, alto, paso, fila):
    rigs, atlas = {}, Image.new('RGBA', (ancho, alto), (0, 0, 0, 0))
    x = y = 4
    altofila = 0
    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(6) as ex:
        res = list(ex.map(lambda kv: (kv[0],) + armar_pose(kv[0], kv[1], paso)[:2], poses.items()))
    for n, (nombre, im, rig) in enumerate(res):
        if fila and n and n % fila == 0:
            x, y, altofila = 4, y + altofila + 8, 0
        atlas.paste(Image.fromarray(im), (x, y))
        rig['ax'], rig['ay'] = x, y
        x += rig['w'] + 8
        altofila = max(altofila, rig['h'])
        assert x <= ancho and y + rig['h'] <= alto
        rigs[nombre] = rig
        if not fila or 'idle' in nombre or 'happy' in nombre: debug(nombre, im, rig)
        print(nombre, len(rig['v']) // 2, 'vertices')
    atlas.save(os.path.join(SRC, salida + '-atlas.png'))
    with open(os.path.join(SRC, salida + '-rig.json'), 'w') as f:
        json.dump(dict(atlas=[ancho, alto], poses=rigs), f, separators=(',', ':'))


if __name__ == '__main__':
    empacar(POSES, 'lois', 2048, 512, 5, 0)
    empacar(mellis(), 'mellis', 2048, 1024, 8, 8)
