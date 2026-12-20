"""Monta comparar-antes-despues.mp4: arriba antes, abajo después; primero normal, después lento.

Uso: python montar.py carpeta_de_grabaciones
Cada cuadro se muestra en la hora en que Edge lo entregó: no se inventan ni interpolan cuadros.
"""
import json
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFont

V = os.path.abspath(sys.argv[1])
AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, '..', 'comparar-antes-despues.mp4')
W, H = 1266, 584


def leer(n):
    d = json.load(open(os.path.join(V, n, 'tiempos.json')))
    return d['tiempos'], {m['que'] + str(i): m['t'] for i, m in enumerate(d['marcas'])}, d['marcas']


def marca(n, que):
    return next(m['t'] for m in leer(n)[2] if m['que'] == que)


def lista(n, desde, dura):
    """Lista para el lector concat de ffmpeg, con la duración real de cada cuadro."""
    t = leer(n)[0]
    fin = desde + dura
    ini = max([i for i, x in enumerate(t) if x <= desde] or [0])
    ruta = os.path.join(V, n + '.txt')
    with open(ruta, 'w') as f:
        f.write('ffconcat version 1.0\n')
        for i in range(ini, len(t)):
            if t[i] >= fin:
                break
            a = max(t[i], desde)
            b = min(t[i + 1] if i + 1 < len(t) else fin, fin)
            if b > a:
                f.write("file '%s/%05d.jpg'\nduration %.6f\n" % (n, i, b - a))
                ult = i
        f.write("file '%s/%05d.jpg'\n" % (n, ult))
    return ruta


def rotulo(nombre, texto, color):
    f = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 24)
    w = int(f.getlength(texto)) + 32
    im = Image.new('RGBA', (w, 44), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, w - 1, 43), 12, fill=color)
    d.text((16, 5), texto, font=f, fill='white')
    p = os.path.join(V, nombre + '.png')
    im.save(p)
    return p


def tramo(modo, dura, t_antes, t_despues, nota):
    la, ld = lista('antes-' + modo, t_antes, dura), lista('despues-' + modo, t_despues, dura)
    ra = rotulo('r1' + modo, 'ANTES · ' + nota, (120, 40, 30, 235))
    rd = rotulo('r2' + modo, 'DESPUÉS · ' + nota, (30, 110, 60, 235))
    out = os.path.join(V, modo + '.mp4')
    caja = 'scale=%d:%d:flags=lanczos,setsar=1,fps=60' % (W, H)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-safe', '0', '-f', 'concat', '-i', la, '-safe', '0', '-f', 'concat', '-i', ld, '-i', ra, '-i', rd,
                    '-filter_complex', '[0]%s[a];[1]%s[b];[a][2]overlay=12:%d[a1];[b][3]overlay=12:%d[b1];[a1][b1]vstack,format=yuv420p[o]' % (caja, caja, H - 56, H - 56),
                    '-map', '[o]', '-t', str(dura), '-r', '60', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', out], check=True)
    return out


if __name__ == '__main__':
    partes = [
        tramo('normal', 15.5, marca('antes-normal', 'inicio') + .1, marca('despues-normal', 'inicio') + .1, 'velocidad normal'),
        tramo('lento', 22, marca('antes-lento', 'fin') - .4, marca('despues-lento', 'falla') - .4, 'cámara lenta 0,25× · Lois roba la comida'),
    ]
    txt = os.path.join(V, 'partes.txt')
    with open(txt, 'w') as f:
        for p in partes:
            f.write("file '%s'\n" % p.replace('\\', '/'))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', txt, '-c', 'copy', '-movflags', '+faststart', SALIDA], check=True)
    print(os.path.normpath(SALIDA), os.path.getsize(SALIDA) // 1024, 'KB')
