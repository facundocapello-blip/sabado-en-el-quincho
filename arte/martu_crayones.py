"""Arma los dibujos del cap. 7 a partir de los cuadros de Martu (quincho-arte/v2/cuadros).

Uso: python3 arte/martu_crayones.py CARPETA_DE_CUADROS
Salida en dist/saga:
  props/cap7/martu_salta.webp   tira de 8 cuadros, 263x416 cada uno
  props/cap7/martu_dibuja.webp  Martu con las manos al frente (el crayón va en el medio, lo pinta el juego)
  props/cap7/martu_mano.webp    solo la mano de adelante, para que el crayón quede agarrado
  personajes/martu/dibuja.webp  la misma pose ya con un crayón, para tarjetas
  fondos/cap7-atril.webp        el quincho de adentro, espejado y con luz de la tarde
"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

CUADROS = Path(sys.argv[1])
SAGA = Path(__file__).resolve().parent.parent / 'dist' / 'saga'
PROPS = SAGA / 'props' / 'cap7'
PROPS.mkdir(parents=True, exist_ok=True)

saltos = [Image.open(CUADROS / f'martu-salta-{i}.webp').convert('RGBA') for i in range(1, 9)]
w, h = saltos[0].size
tira = Image.new('RGBA', (w * 8, h))
for i, cuadro in enumerate(saltos):
    tira.paste(cuadro, (i * w, 0))
tira.save(PROPS / 'martu_salta.webp', quality=82, method=6)

quieta = saltos[7]
quieta.save(PROPS / 'martu_dibuja.webp', quality=88, method=6)

# La mano derecha de la imagen queda delante del crayón
MANO = [(171, 208), (168, 196), (172, 184), (184, 172), (196, 166), (208, 164), (208, 182), (198, 200), (200, 240), (176, 244)]
forma = Image.new('L', (w * 4, h * 4))
ImageDraw.Draw(forma).polygon([(x * 4, y * 4) for x, y in MANO], fill=255)
forma = forma.resize((w, h), Image.LANCZOS)
# Sin la remera: la piel es bastante más roja que azul
piel = Image.new('L', (w, h))
piel.putdata([255 if r - b > 38 else 0 for r, g, b, a in quieta.getdata()])
forma = ImageChops.multiply(forma, piel.filter(ImageFilter.MedianFilter(5)))
mano = Image.new('RGBA', (w, h))
mano.paste(quieta, (0, 0), forma)
mano.save(PROPS / 'martu_mano.webp', quality=88, method=6)

# Crayón de la tarjeta: mismas medidas y giro que en cap7-dibujo.mjs (.crayon-mano)
S = 4
crayon = Image.new('RGBA', (26 * S, 104 * S))
d = ImageDraw.Draw(crayon)
d.polygon([(13 * S, 0), (23 * S, 22 * S), (3 * S, 22 * S)], fill='#c8261f')
d.rounded_rectangle((0, 20 * S, 26 * S - 1, 104 * S - 1), 4 * S, fill='#e53935')
d.rectangle((0, 32 * S, 26 * S, 37 * S), fill='#7d1712')
d.rectangle((0, 90 * S, 26 * S, 95 * S), fill='#7d1712')
d.rectangle((4 * S, 20 * S, 8 * S, 103 * S), fill='#ff7a70')
crayon = crayon.rotate(-24, expand=True, resample=Image.BICUBIC)
crayon = crayon.resize((crayon.width // S, crayon.height // S), Image.LANCZOS)
tarjeta = quieta.copy()
tarjeta.alpha_composite(crayon, (172 - crayon.width // 2, 192 - crayon.height // 2))
tarjeta.alpha_composite(mano)
tarjeta.crop(tarjeta.getbbox()).save(SAGA / 'personajes' / 'martu' / 'dibuja.webp', quality=88, method=6)

fondo = ImageOps.mirror(Image.open(SAGA / 'fondos' / 'cap4-sillitas.webp').convert('RGB'))
r, g, b = fondo.split()
fondo = Image.merge('RGB', (r.point(lambda v: min(255, int(v * 1.07 + 5))), g, b.point(lambda v: int(v * .84))))
ImageEnhance.Color(fondo).enhance(1.06).save(SAGA / 'fondos' / 'cap7-atril.webp', quality=80, method=6)
