"""La familia que se asoma por la ventana de la cocina en el capítulo 6, sacada de sus propias planchas (fondo verde).
Uso: python3 arte/garincito/bacha_gente.py PLANCHAS_LALE PLANCHAS SALIDA

Cada personaje sale en una tira de cuadros iguales. El recorte de abajo queda siempre tapado por el marco de la ventana.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lale import sin_verde  # noqa: E402

ANCHO, ALTO, CABEZA, AIRE = 460, 400, 196, 60             # cuadro, alto de la cabeza con pelo y aire arriba para los saltos
# plancha, cuadros, alto de la cabeza y centro de la cabeza en el primer cuadro (en píxeles de la celda)
GENTE = {
    'lale': [('lalem-llama', (1,)), ('lalem-aplaude', (1, 2, 3, 4, 5, 6))],
    'facu': [('facu-festeja', (1, 2, 3, 4, 5, 6, 7, 8))],
    'zelois': [('zelois-habla', (1, 2, 3, 4, 5, 6, 7, 8))],
}


def celda(im, n):
    w, h = im.size
    i, j = (n - 1) % 4, (n - 1) // 4
    c = sin_verde(im.crop((round(i * w / 4), round(j * h / 2), round((i + 1) * w / 4), round((j + 1) * h / 2))))
    a = np.asarray(c).copy()                             # lo que asoma de la figura de al lado o de abajo, afuera
    filas = (a[..., 3] > 128).sum(1) > 6
    cortes = [k for k in range(int(len(filas) * .6), len(filas)) if not filas[k]]
    if cortes:
        a[cortes[0]:, :, 3] = 0
    return Image.fromarray(a, 'RGBA')


def cabeza(im):
    """Alto de la cabeza (del pelo al mentón, donde el cuello es más angosto), su tope y su centro."""
    a = np.asarray(im)[..., 3] > 128
    filas = np.flatnonzero(a.sum(1) > 6)
    tope = filas[0]
    fin = tope + int((filas[-1] - tope) * .5)
    anchos = a.sum(1)
    gordo = tope + int(np.argmax(anchos[tope:tope + int((filas[-1] - tope) * .3)]))
    cuello = gordo + int(np.argmin(anchos[gordo:gordo + int((gordo - tope) * 1.6)]))
    xs = np.flatnonzero(a[(tope + cuello) // 2])
    return cuello - tope, tope, int(xs.mean())


def cadera(im):
    """Centro del cuerpo a la altura de la cintura: lo que queda quieto entre cuadro y cuadro."""
    a = np.asarray(im)[..., 3] > 128
    filas = np.flatnonzero(a.sum(1) > 6)
    y0, y1 = (filas[0] + int((filas[-1] - filas[0]) * t) for t in ((.52, .62) if filas[-1] < im.height * .99 else (.9, .99)))
    return float(np.median(np.flatnonzero(a[y0:y1].any(0))))


if __name__ == '__main__':
    carpetas, salida = [Path(p) for p in sys.argv[1:3]], Path(sys.argv[3])
    salida.mkdir(parents=True, exist_ok=True)
    for quien, partes in GENTE.items():
        cuadros = []
        for plancha, ns in partes:
            ruta = next(c / f'{plancha}.png' for c in carpetas if (c / f'{plancha}.png').exists())
            im = Image.open(ruta).convert('RGB')
            alto, tope, cx = cabeza(celda(im, ns[0]))
            k = CABEZA / alto
            corrido = cx - cadera(celda(im, ns[0]))
            print(quien, plancha, 'cabeza', alto, 'escala', round(k, 2))
            for n in ns:
                c = celda(im, n)
                c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
                if k > 1.3:
                    c = c.filter(ImageFilter.UnsharpMask(2, 70, 2))
                q = Image.new('RGBA', (ANCHO, ALTO))
                q.paste(c, (round(ANCHO / 2 - (cadera(celda(im, n)) + corrido) * k), round(AIRE - tope * k)))
                rgb, a = q.convert('RGB'), q.getchannel('A')
                rgb = ImageEnhance.Brightness(ImageEnhance.Color(rgb).enhance(1.05)).enhance(1.06)
                q = Image.merge('RGBA', (*rgb.split(), a))
                cuadros.append(q)
        tira = Image.new('RGBA', (ANCHO * len(cuadros), ALTO))
        for i, q in enumerate(cuadros):
            tira.paste(q, (i * ANCHO, 0))
        tira.save(salida / f'gente_{quien}.webp', quality=84, method=6)
    for nombre, plancha, n in (('cepi_lava', 'cepi-lava', 3), ('cepi_festeja', 'cepi-festeja', 8)):
        c = celda(Image.open(next(c / f'{plancha}.png' for c in carpetas if (c / f'{plancha}.png').exists())).convert('RGB'), n)
        c.crop(c.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()).save(salida / f'{nombre}.webp', quality=88, method=6)
