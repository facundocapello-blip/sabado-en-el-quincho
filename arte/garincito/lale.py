"""Lale de cuerpo entero para el capítulo 2, armado con sus propias planchas (fondo verde).
Uso: python3 arte/garincito/lale.py PLANCHAS SALIDA

PLANCHAS tiene lalem-*.png (medio cuerpo, ocho cuadros por acción) y lale-1.jpg (cuerpo entero).
Cada cuadro sale en el mismo lienzo, con el dobladillo de la remera siempre en el mismo punto: así las
piernas (un solo dibujo) quedan quietas en el piso y solo se mueve el torso. Las manos que la plancha
cortaba se completan con las de lale-1.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageFilter

LIENZO, CADERA = (600, 600), (270, 470)      # tamaño del cuadro y centro del dobladillo
ANCHO = 150                                  # ancho de la remera abajo, en el lienzo
CUADROS = {'mira': (1, 3, 4, 5, 6), 'apantalla': (1, 2, 3, 4, 6, 8), 'vuelta': (7, 4, 5, 6), 'prueba': (2, 3, 4, 6, 7),
           'panico': (1, 3, 5, 7), 'quemado': (3, 4, 5), 'llama': (4, 5, 6, 7), 'aplaude': (1, 2, 3, 5), 'echa': (3, 5, 6)}


ESCALA = {'quemado': .95}                    # planchas donde el torso está más ancho de lo normal


def sin_verde(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    tope = np.maximum(r, b)
    alfa = np.clip(1 - (g - tope - 14) / 70, 0, 1)
    a[..., 1] = np.minimum(g, tope * 1.02 + 1)
    alfa = np.asarray(Image.fromarray((alfa * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.6)))
    return Image.fromarray(np.dstack([a.clip(0, 255).astype(np.uint8), alfa]), 'RGBA')


def tramos(fila):
    """Tramos seguidos de una fila booleana, los de más de 8 píxeles."""
    x = np.flatnonzero(np.diff(np.r_[0, fila.astype(int), 0]))
    return [(a, b) for a, b in zip(x[::2], x[1::2]) if b - a > 8]


def piel_y_ropa(im, y):
    a = np.asarray(im)[y].astype(int)
    lleno = a[:, 3] > 200
    piel = lleno & (a[:, 0] > a[:, 2] + 45) & (a[:, 0] > 110)
    # el brazo se mide de borde a borde, no solo donde el color es piel seguro
    lleno_todo = tramos(a[:, 3] > 120)
    brazos = [next(((p, q) for p, q in lleno_todo if p <= s and e <= q and q - p < 1.7 * (e - s)), (s, e)) for s, e in tramos(piel)]
    return brazos, tramos(lleno & (a[:, :3].max(1) < 85))


def celda(plancha, n):
    w, h = plancha.size
    i, j = (n - 1) % 4, (n - 1) // 4
    im = sin_verde(plancha.crop((round(i * w / 4), round(j * h / 2), round((i + 1) * w / 4), round((j + 1) * h / 2))))
    # la figura de arriba termina antes del borde de la celda, y puede asomar el pelo de la de abajo
    filas = np.flatnonzero((np.asarray(im)[..., 3] > 200).sum(1) > 40)
    corte = np.flatnonzero(np.diff(filas) > 3)
    fin = filas[corte[-1]] if len(corte) and filas[corte[-1]] > im.height * .6 else filas[-1]
    ini = filas[0]
    return im.crop((0, 0, im.width, int(fin) - 1)), int(ini)


def cadera(im):
    """Centro y ancho de la remera en la última fila."""
    _, ropa = piel_y_ropa(im, im.height - 6)
    a, b = max(ropa, key=lambda t: t[1] - t[0])
    return (a + b) / 2, b - a


def brazo_mascara(im, brazos, cx):
    m = Image.new('L', im.size, 0)
    for a, b in brazos:
        if b - a >= 16 and abs((a + b) / 2 - cx) >= ANCHO * .42:
            m.paste(255, (int(a) - 4, im.height - 16, int(b) + 5, im.height))
    return m


def figura(plancha, n):
    w, h = plancha.size
    im = sin_verde(plancha.crop((round((n - 1) * w / 4), 0, round(n * w / 4), h)))
    return im.crop(im.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox())


def principal(planchas, salida):
    planchas, salida = Path(planchas), Path(salida)
    salida.mkdir(parents=True, exist_ok=True)
    entero = Image.open(planchas / 'lale-1.jpg')
    una, tabla = figura(entero, 1), figura(entero, 4)

    # --- mano que cuelga: la derecha de la figura 1, desde la muñeca
    mano = una.crop((int(una.width * .845), int(una.height * .535), una.width, int(una.height * .665)))
    (ma, mb), = piel_y_ropa(mano, 3)[0][-1:]

    # --- piernas: las de la figura 4, sin nada delante
    y = int(tabla.height * .60)
    piernas = tabla.crop((0, y, tabla.width, tabla.height))
    a = np.asarray(piernas)
    x0, x1 = tramos(a[30, :, 3] > 200)[0][0], tramos(a[30, :, 3] > 200)[-1][1]
    e = ANCHO * 1.0 / (x1 - x0)
    a = a.copy()
    sombra = 1 - .55 * np.clip(1 - np.arange(a.shape[0]) / 34, 0, 1)[:, None, None]   # la que hace la remera
    a[..., :3] = (a[..., :3] * sombra).astype(np.uint8)
    piernas = Image.fromarray(a, 'RGBA').resize((round(piernas.width * e), round(piernas.height * e)), Image.LANCZOS)
    lienzo = Image.new('RGBA', (LIENZO[0], CADERA[1] - 26 + piernas.height))
    pie = (round(CADERA[0] - (x0 + x1) / 2 * e), CADERA[1] - 26)
    lienzo.alpha_composite(piernas, pie)
    lienzo.crop((0, CADERA[1] - 26, *lienzo.size)).save(salida / 'piernas.webp', quality=86, method=6)

    for accion, cuadros in CUADROS.items():
        plancha = Image.open(planchas / f'lalem-{accion}.png')
        celdas = [celda(plancha, n) for n in range(1, 9)]
        k = ESCALA.get(accion, 1) * ANCHO / float(np.median([cadera(c)[1] for c, _ in celdas]))
        for i, n in enumerate(cuadros):
            im, _ = celdas[n - 1]
            cx, _ = cadera(im)
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            cx *= k
            brazos, _ = piel_y_ropa(im, im.height - 4)
            lienzo = Image.new('RGBA', LIENZO)
            ox, oy = round(CADERA[0] - cx), CADERA[1] - im.height
            for a, b in brazos:                      # completa la mano que la plancha cortó
                if b - a < 16 or abs((a + b) / 2 - cx) < ANCHO * .42:
                    continue
                e = (b - a) / (mb - ma)
                izq = (a + b) / 2 < cx
                m = mano.resize((round(mano.width * e), round(mano.height * e)), Image.LANCZOS)
                c = (ma + mb) / 2 * e
                if izq:
                    m, c = m.transpose(Image.FLIP_LEFT_RIGHT), m.width - c
                lienzo.alpha_composite(m, (max(0, round(ox + (a + b) / 2 - c)), oy + im.height - 14))
            esfuma = Image.fromarray((np.clip((im.height - 3 - np.arange(im.height)) / 10, 0, 1) * 255).astype(np.uint8)[:, None].repeat(im.width, 1))
            if lienzo.getbbox():                     # el brazo se funde con la mano agregada
                im.putalpha(ImageChops.multiply(im.getchannel('A'), Image.composite(esfuma, Image.new('L', im.size, 255), brazo_mascara(im, brazos, cx))))
            # dobladillo: curva suave en vez del corte recto de la plancha
            a = np.asarray(im).copy()
            yy, xx = np.mgrid[:im.height, :im.width]
            u = (xx - cx) / (ANCHO / 2)
            borde = im.height - (17 if accion in ('apantalla', 'vuelta', 'panico') else 9) - 7 * np.clip(u, -1.2, 1.2) ** 2
            ropa = np.abs(u) < 1.12
            oscuro = (a[..., :3].max(2) < 95)
            a[..., 3] = np.where(ropa & oscuro, a[..., 3] * np.clip(borde - yy + .5, 0, 1), a[..., 3]).astype(np.uint8)
            im = Image.fromarray(a, 'RGBA')
            caja = Image.new('RGBA', LIENZO)
            caja.paste(im, (ox, oy))
            lienzo.alpha_composite(caja)
            lienzo.save(salida / f'{accion}_{i}.webp', quality=86, method=6)
            if (accion, i) in (('llama', 2), ('quemado', 1)):    # de cuerpo entero, para la tarjeta final
                c = Image.new('RGBA', (LIENZO[0], CADERA[1] - 26 + piernas.height))
                c.alpha_composite(piernas, pie)
                c.alpha_composite(lienzo)
                c = c.crop(c.getbbox())
                c.resize((round(c.width * .7), round(c.height * .7)), Image.LANCZOS).save(salida / f"{'gana' if accion == 'llama' else 'pierde'}.webp", quality=84, method=6)


if __name__ == '__main__':
    principal(*sys.argv[1:3])
