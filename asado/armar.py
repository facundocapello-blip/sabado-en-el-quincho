"""Arma publicar/index.html en un solo archivo.  python asado/armar.py"""
from pathlib import Path
import base64, io, json
from PIL import Image

d = Path(__file__).resolve().parent
u = lambda b, m: f'data:{m};base64,' + base64.b64encode(b).decode()

def sprite(f):
    im = Image.open(f); im.thumbnail((420, 520)); b = io.BytesIO(); im.save(b, 'WEBP', quality=88)
    return u(b.getvalue(), 'image/webp')

cortes = {k: [u((d / f'arte/cortes/{k}-{e}.png').read_bytes(), 'image/png') for e in ('raw', 'cooked')] for k in ('vacio', 'asado', 'chori', 'morci', 'provo')}
pers = {}
for q, idle in (('ale', 'idle'), ('facu', 'maestra'), ('lois', 'maestra')):
    pers[q + '/idle'] = sprite(d / f'arte/personajes/{q}/{idle}.webp')
    for f in sorted((d / 'arte/personajes' / q).glob('*_a.webp')):
        n = f.stem[:-2].split('-', 1)[1].replace('llamando-a-la-mesa', 'llamando')
        pers[f'{q}/{n}'] = sprite(f)
fuente = (d.parent / 'dist/vendor/lilita-one-latin-400-normal.woff2').read_bytes()
s = (d / 'src/juego.src.html').read_text(encoding='utf8')
for k, v in (('@fuente', u(fuente, 'font/woff2')), ('@reglas', (d / 'src/reglas.js').read_text(encoding='utf8')), ('@cortes', json.dumps(cortes)), ('@personajes', json.dumps(pers))):
    s = s.replace(k, v)
(d / 'publicar').mkdir(exist_ok=True)
(d / 'publicar/index.html').write_text(s, encoding='utf8', newline='\n')
print('publicar/index.html', round(len(s) / 1024), 'KB')
