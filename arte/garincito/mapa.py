"""El mapa: Garincito como una maqueta de juguete, lisa y entera, sobre fondo transparente.
Uso: python3 arte/garincito/mapa.py SALIDA.png [porcentaje] [muestras]

Mismas medidas que mesa.py: la mesa larga está en (0, 0), la parrilla en y = 2,6, la casa en x < -1,95 y el
jardín en x > 2,1. Sin el techo de la galería, para que se vea adentro. Es a propósito más simple que mesa.py:
materiales lisos, piezas grandes y pocas cosas. Al empezar escribe dónde queda cada nivel, en porcentaje
(son los NODOS de dist/saga/descubrir.mjs).
"""
import sys
from pathlib import Path

from PIL import ImageChops, ImageEnhance

sys.path.insert(0, str(Path(__file__).resolve().parent))
import taller  # noqa: E402

_detallado, _ladrillos = taller.material, taller.pared


def _liso(nombre, color, rug=.6, metal=0., variar=0., ruido=0., escala=8., relieve=0., **k):
    """El mismo material sin manchas ni relieve."""
    return _detallado(nombre, color, max(rug, .55) if not metal else rug, metal, variar * .22, 0., escala, 0., **k)


def _pared(*a, color='#d6886a', mezcla='#e8b091', **k):
    """Ladrillos grandes, casi del color de la junta."""
    if color != '#d6886a':
        return _ladrillos(*a, color=color, mezcla=mezcla, **k)
    k['pieza'] = (.46, .07, .19)
    return _ladrillos(*a, color=color, mezcla=mezcla, **k)


taller.material, taller.pared = _liso, _pared
from taller import *  # noqa: E402,F403
import mesa  # noqa: E402
from mesa import esfera, CASA, FONDO, BORDE  # noqa: E402

PUNTA = -6.4                       # donde termina la galería del lado de la calle (y)
LOTE = (-5.9, 7.4, -8.75, 4.4)      # x desde, x hasta, y desde, y hasta
ELEVACION, GIRO, DISTANCIA, ANCHO_VISTO = 42, 45, 40, 28.5
CENTRO = (-1.65, -5.05, .75)   # corrido, para dejar libre la izquierda: ahí va el nombre del nivel
LUGARES = {'cap1': (-1.9, -8.2, 0), 'cap2': (1.45, 1.75, 0), 'cap3': (0, .1, .8), 'cap4': (.1, -4.3, .8), 'cap5': (4.0, -3.2, 0),
           'cap6': (-3.6, -5.6, 0), 'cap7': (4.7, -6.5, .5)}


def revoque():
    return material('revoque', '#efe8d8', .85)


def placa(contornos, grosor, mat, donde=(0, 0, 0), giro=(0, 0, 0), bisel=.02):
    """Plancha recortada: el primer contorno (x, y) es el borde y los demás son agujeros."""
    c = bpy.data.curves.new('placa', 'CURVE')
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = '2D', 'BOTH', grosor / 2 - bisel, bisel, 2
    for puntos in contornos:
        t = c.splines.new('POLY')
        t.points.add(len(puntos) - 1)
        for q, (x, y) in zip(t.points, puntos):
            q.co = (x, y, 0, 1)
        t.use_cyclic_u = True
    return objeto('placa', c, mat, donde, giro)


def redondo(x, y, r, desde=0., hasta=2 * math.pi, pasos=20):
    return [(x + r * math.cos(desde + (hasta - desde) * k / pasos), y + r * math.sin(desde + (hasta - desde) * k / pasos))
            for k in range(pasos + (hasta - desde < 6.2))]


def tejado(origen, ancho, largo, pendiente, giro=0.):
    """Faldón de tejas coloniales: baja hacia +x local; origen es la esquina de arriba."""
    e = bpy.data.objects.new('tejado', None)
    bpy.context.collection.objects.link(e)
    mat = material('teja', '#b0523e', .8, variar=.25)
    paso_y, paso_x, r = .3, .46, .155
    v, f, n = [], [], 7
    for j, x in enumerate((0, .54)):
        for k in range(n):
            a = math.pi * k / (n - 1)
            q = r * (1 - .12 * j)
            v.append((x, q * math.cos(a), q * math.sin(a) * .8 + (.02 if j else .0)))
    f = [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)]
    m = malla('teja', v, f, True)
    base = caja((largo, ancho, .05), (largo / 2, ancho / 2, -.03), material('bajo-teja', '#9a4533', .9), 0)
    base.parent = e
    for i in range(int(largo / paso_x)):
        for k in range(int(ancho / paso_y)):
            o = objeto('teja', m, None if m.materials else mat, (i * paso_x + .02, (k + .5) * paso_y, .0 + random.uniform(0, .008)),
                       (0, 0, random.uniform(-.03, .03)))
            o.parent = e
            if not o.modifiers:
                g = o.modifiers.new('grosor', 'SOLIDIFY')
                g.thickness = .015
    e.location, e.rotation_euler = origen, (0, pendiente, giro)
    return e


def ventana(centro, ancho, alto, mira='x'):
    """Ventana de aluminio con marco blanco ancho, como las de la casa."""
    piezas = []
    b, alu = revoque(), material('aluminio', '#e8e6df', .4, metal=.1)
    vidrio = material('vidrio-casa', '#53707a', .12, metal=.35)
    piezas.append(caja((ancho + .3, .12, alto + .3), (0, 0, 0), b, .02))
    piezas.append(caja((ancho, .05, alto), (0, -.05, 0), vidrio, 0))
    for x in (-ancho / 2 + .03, 0, ancho / 2 - .03):
        piezas.append(caja((.05, .05, alto), (x, -.07, 0), alu, .005))
    for z in (-alto / 2 + .03, alto / 2 - .03):
        piezas.append(caja((ancho, .05, .05), (0, -.071, z), alu, .005))
    g = agrupar(piezas)
    g.location, g.rotation_euler = centro, (0, 0, math.pi / 2 if mira == 'x' else 0)
    return g


def casa():
    """Planta baja de ladrillo con ventanales, piso de arriba amarillo con techo a dos aguas y chimenea."""
    y0, y1 = -4.55, FONDO + .75
    pared((CASA - .05, PUNTA + 1.85, 0), (0, 1, 0), y1 - PUNTA - 1.85, 2.45,
          [(.7, 2.5, 0, 2.05), (3.7, 5.5, .8, 2.05)])
    k = PUNTA + 1.85
    blanco = revoque()
    ventana((CASA, k + 1.6, 1.02), 1.7, 1.95)
    ventana((CASA, k + 4.6, 1.42), 1.7, 1.2)
    caja((.07, y1 - k, .3), (CASA + .02, (y1 + k) / 2, .15), material('zocalo', '#a85a48', .6, ruido=.1), .012)
    caja((.26, FONDO - k, .2), (CASA, (FONDO + k) / 2, 2.5), blanco, .025)
    # volumen de atrás y piso de arriba
    ocre = material('ocre', '#f3cf8a', .9, ruido=.06, escala=3)
    prof = 3.3
    caja((prof, y1 - y0, 2.5), (CASA - .13 - prof / 2, (y0 + y1) / 2, 1.25), material('ladrillo-liso', '#d6886a', .9, ruido=.1), 0)
    x1 = CASA - .55                                         # el piso de arriba queda un poco retirado
    caja((prof - .4, y1 - y0, 1.75), (x1 - (prof - .4) / 2, (y0 + y1) / 2, 3.35), ocre, .02)
    caja((prof - .3, y1 - y0 + .1, .12), (x1 - (prof - .4) / 2, (y0 + y1) / 2, 2.6), blanco, .02)
    ventana((x1 + .02, -2.9, 3.35), 1.35, .85)
    # frente con dos aguas, como el de la foto
    f0, f1, cumbre = -.9, 1.5, 1.25
    caja((.7, f1 - f0, 1.75), (x1 + .1, (f0 + f1) / 2, 3.35), ocre, .02)
    v = [(0, f0, 0), (0, f1, 0), (0, (f0 + f1) / 2, cumbre), (-2.2, f0, 0), (-2.2, f1, 0), (-2.2, (f0 + f1) / 2, cumbre)]
    objeto('hastial', malla('hastial', v, [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1)]), ocre, (x1 + .45, 0, 4.2))
    caja((.1, 1.5, 1.1), (x1 + .46, .3, 3.45), blanco, .02)
    for y in (-.06, .66):
        ventana((x1 + .5, y, 3.45), .42, .78)
    pared((.1, FONDO + .06, 2.9), (1, 0, 0), .7, 1.1)          # chimenea de la parrilla
    pared((.75, FONDO + .06, 2.9), (0, 1, 0), .6, 1.1)
    pared((.1, FONDO + .06, 2.9), (0, 1, 0), .6, 1.1)
    caja((.86, .76, .12), (.45, FONDO + .36, 4.05), material('hormigon', '#b9b2a4', .9, ruido=.1), .02)
    alero = madera('alero', '#a5683f', 1)
    m = (f1 - f0) / 2
    inc = math.atan2(cumbre, m)
    for s in (-1, 1):
        t = tejado((x1 + .72, (f0 + f1) / 2, 4.2 + cumbre + .08), 2.6, math.hypot(cumbre, m) + .3, inc, s * math.pi / 2)
        t.location.x = x1 + .75 if s > 0 else x1 + .75 - 2.6
        c = Vector((x1 + .74 + s * .004, (f0 + f1) / 2 + s * m * .56, 4.2 + cumbre * .44 + .03))
        caja((.09, math.hypot(cumbre, m) + .46, .17), c, alero, .01, (-s * inc, 0, 0))
    medio, alto = x1 - (prof - .4) / 2, 4.22 + math.tan(.42) * (prof - .4) / 2
    for s in (0, 1):                                        # las dos aguas largas, con sus frentes triangulares
        t = tejado((medio, y1 + .1 if s else y0 - .15, alto + .06), y1 - y0 + .25, (prof - .4) / 2 / math.cos(.42) + .25, .42, math.pi * s)
        t.name = 'agua%d' % s
    q = (prof - .4) / 2
    v = [(a, b, c) for b in (y0, y1) for a, c in ((medio - q, 4.2), (medio + q, 4.2), (medio, alto - .02))]
    objeto('frentes', malla('frentes', v, [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)]), ocre)
    for s in (-1, 1):
        caja((q / math.cos(.42) + .42, .09, .16), (medio + s * q * .55, y0 - .17 + s * .004, alto - q * .55 * math.tan(.42)), madera('alero', '#a5683f', 1), .01, (0, s * .42, 0))
    ventana((x1 + .02, 2.55, 3.35), .8, .75)
    # chimenea de la punta
    pared((x1 - .7, y0 - .1, 2.4), (1, 0, 0), .55, 3.1)
    pared((x1 - .2, y0 - .1, 2.4), (0, 1, 0), .5, 3.1)
    caja((.7, .7, .12), (x1 - .43, y0 + .15, 5.52), material('hormigon', '#b9b2a4', .9, ruido=.1), .02)


def galeria():
    """Piso de laja de piedras grandes y el borde del techo de tejas contra la casa."""
    laja(CASA, BORDE + .1, PUNTA, FONDO + .1, .95, ('#a3b3bd', '#aebcc5', '#9dadb8'))
    cordon = material('cordon', '#e9e1cf', .9)
    caja((.16, FONDO - PUNTA + .1, .12), (BORDE + .16, (FONDO + PUNTA) / 2, 0), cordon, .03)
    caja((BORDE - CASA + .3, .16, .12), ((BORDE + CASA) / 2 + .1, PUNTA - .04, -.006), cordon, .03)
    tejado((CASA - .02, PUNTA + 1.6, 2.98), FONDO - .1 - PUNTA - 1.6, .95, .3)


def mesa_verde():
    """La mesa larga con el mantel gris y las seis sillas verdes."""
    a, l = 1.35, 2.7
    tela = material('mantel-liso', '#e4e8ee', .9)
    caja((a, l, .07), (0, 0, .77), tela, .03)
    for s in (-1, 1):
        caja((.03, l, .26), (s * a / 2, 0, .66), tela, .012)
        caja((a, .03, .26), (0, s * l / 2, .66), tela, .012)
    raya = material('raya-mantel', '#a9b9cf', .9)
    for k in range(5):
        caja((.05, l + .035, .004), (-.52 + k * .26, 0, .806), raya, 0)
    pata = madera('pata', '#8a5a34', 2)
    for x in (-.55, .55):
        for y in (-1.2, 1.2):
            caja((.1, .1, .74), (x, y, .37), pata, .015)
    silla = silla_verde()
    silla.location = (0, 0, -50)
    for y in (-.85, 0, .85):
        copiar(silla, (-a / 2 - .4, y, 0), 0, 1.15)
        copiar(silla, (a / 2 + .4, y, 0), math.pi, 1.15)


def sillita_alta(donde, giro):
    """Sillita de comer de madera, con bandeja."""
    m, b = madera('sillita', '#c08a4e', 2), material('bandeja', '#f4efe2', .4)
    p = []
    for x in (-.17, .17):
        for y in (-.17, .17):
            p.append(tubo([(x * 1.35, y * 1.35, 0), (x * .9, y * .9, .62)], .02, m, suave=False))
    p += [caja((.36, .36, .04), (0, 0, .62), m, .012), caja((.04, .36, .42), (-.17, 0, .84), m, .015),
          caja((.24, .46, .03), (.2, 0, .82), b, .03), caja((.36, .03, .1), (0, .18, .74), m, .01), caja((.36, .03, .1), (0, -.18, .74), m, .01)]
    g = agrupar(p)
    g.location, g.rotation_euler, g.scale = donde, (0, 0, giro), (1.1,) * 3


def silla_roja():
    m, a = material('plastico-rojo', '#d8543a', .45), material('aluminio', '#e8e6df')
    curva = [(.24, .43), (.0, .42), (-.17, .43), (-.23, .5), (-.27, .7), (-.31, .92)]
    v = [(x, -.21 + .42 * j / 6, z + .015 * math.cos((j / 6 - .5) * 3)) for x, z in curva for j in range(7)]
    f = [(i * 7 + j, i * 7 + j + 1, i * 7 + j + 8, i * 7 + j + 7) for i in range(5) for j in range(6)]
    o = objeto('asiento', malla('asiento', v, f, True), m)
    s = o.modifiers.new('grosor', 'SOLIDIFY')
    s.thickness = .02
    o.modifiers.new('suave', 'SUBSURF').render_levels = 1
    p = [o] + [tubo([(x * 1.25, y * 1.1, 0), (x, y, .42)], .014, a, suave=False) for x in (-.18, .2) for y in (-.18, .18)]
    return agrupar(p)


def mesa_blanca():
    """La mesa blanca de la punta con la tela verde, las sillas rojas y las dos sillitas de las mellis."""
    x, y = .1, -4.35
    b = material('mesa-blanca', '#ece6d6', .6, ruido=.08, escala=5)
    caja((1.15, 2.1, .09), (x, y, .75), b, .02)
    for dy in (-.72, .72):
        caja((.55, .18, .7), (x, y + dy, .35), b, .02)
    tela = material('tela-oliva', '#9fae55', .9, ruido=.08, escala=14, relieve=.3)
    caja((1.22, 1.15, .015), (x, y - .5, .803), tela, .006)
    for s in (-1, 1):
        caja((.012, 1.15, .22), (x + s * .61, y - .5, .7), tela, .004)
    caja((1.22, .012, .22), (x, y - 1.075, .7), tela, .004)
    r = silla_roja()
    r.location = (0, 0, -50)
    copiar(r, (x + .95, y - .45, 0), math.pi + .1, 1.1)
    copiar(r, (x + .95, y + .5, 0), math.pi - .15, 1.1)
    copiar(r, (x + .05, y - 1.5, 0), math.pi / 2 + .1, 1.1)
    sillita_alta((x - .95, y - .5, 0), .05)
    sillita_alta((x - .95, y + .45, 0), -.05)
    for dx, dy, c in ((-.3, -.5, '#f2b51d'), (-.3, .45, '#e98bb0')):
        torno([(0, 0), (.06, 0), (.095, .06), (.085, .06), (.05, .015), (0, .015)], material('bol' + c, c, .35), (x + dx, y + dy, .81))


def cocina():
    """La cocina, sin techo: bacha de acero bajo la ventana, granito, muebles de madera y platos por lavar."""
    x0, x1, y0, y1 = -5.4, CASA - .05, PUNTA + .1, PUNTA + 1.85
    caja((x1 - x0 + .1, y1 - y0, .08), ((x0 + x1) / 2, (y0 + y1) / 2, 0), material('piso-cocina', '#efe4cf', .7), .02)
    blanco = material('pared-cocina', '#eeeae0', .8, ruido=.03)
    caja((x1 - x0, .14, 2.3), ((x0 + x1) / 2, y1 + .04, 1.15), blanco, .015)
    caja((.14, y1 - y0 + .1, .55), (x0 - .06, (y0 + y1) / 2, .275), blanco, .015)
    ventana(((x0 + x1) / 2, y1 - .05, 1.62), 1.25, .75, 'y')
    m, g = madera('mueble', '#b9793c', 2), material('puerta-gris', '#8d949c', .5)
    ancho = x1 - x0 - .2
    caja((ancho, .56, .78), ((x0 + x1) / 2, y1 - .32, .42), m, .01)
    for k in range(5):
        c = x0 + .1 + ancho * (k + .5) / 5
        caja((ancho / 5 - .14, .02, .52), (c, y1 - .61, .42), g, .006)
        caja((.02, .03, .2), (c + ancho / 10 - .1, y1 - .63, .5), material('aluminio', '#e8e6df'), .004)
    caja((ancho + .04, .64, .06), ((x0 + x1) / 2, y1 - .33, .84), material('granito', '#8d8a88', .4), .012)
    c = (x0 + x1) / 2
    acero = material('acero', '#c3c8ca', .25, metal=.8)
    caja((.86, .46, .02), (c, y1 - .34, .878), acero, .01)
    caja((.5, .36, .02), (c - .12, y1 - .34, .884), material('fondo-bacha', '#6d767a', .3, metal=.6), .01)
    esp = material('espuma', '#ffffff', .2, capa=.6)
    for _ in range(14):
        esfera((c - .12 + random.uniform(-.2, .2), y1 - .34 + random.uniform(-.13, .13), .895), random.uniform(.05, .075), esp, pasos=2)
    tubo([(c + .02, y1 - .12, .88), (c + .02, y1 - .12, 1.22), (c, y1 - .2, 1.32), (c - .02, y1 - .32, 1.28), (c - .02, y1 - .34, 1.16)], .018, acero)
    loza = material('loza', '#f6f3ea', .25, capa=.5)
    for k in range(6):                                   # pila de platos y escurridor
        torno([(0, 0), (.09, 0), (.16, .02), (.09, .014), (0, .014)], loza, (c - .85, y1 - .34, .875 + k * .022))
        torno([(0, 0), (.09, 0), (.15, .02), (.09, .014), (0, .014)], loza, (c + .7 + k * .08, y1 - .34, 1.02), giro=(0, math.pi / 2 - .15, 0))
    caja((.62, .34, .03), (c + .9, y1 - .34, .89), acero, .01)


def calle():
    """La entrada: el auto y las bolsas de carbón."""
    caja((4.6, 2.2, .06), (-3.35, -8.0, 0), material('grava', '#e6dcc6', .95), .02)
    # auto
    cx, cy = -3.9, -8.0
    pint, vid, goma = material('auto', '#c9ced2', .25, metal=.35, capa=.8), material('vidrio-auto', '#2c3b43', .08, metal=.4), material('goma', '#222222', .8)
    c = [caja((1.35, 3.1, .5), (0, 0, .55), pint, .14), caja((1.22, 2.1, .52), (0, .45, 1.0), vid, .13), caja((1.16, 1.95, .1), (0, .5, 1.27), pint, .05),
         *[caja((1.235, .1, .5), (0, y, 1.0), pint, .03) for y in (.1, .75, 1.42)],
         caja((1.37, .12, .16), (0, -1.55, .42), material('hierro', '#2b3032'), .04)]
    for x in (-.45, .45):
        c.append(caja((.28, .04, .13), (x, -1.545, .66), material('faro', '#fff6da', .2, luz=.4), .03))
    for x in (-.64, .64):
        for y in (-.98, .98):
            c.append(torno([(0, -.1), (.2, -.1), (.29, -.08), (.29, .08), (.2, .1), (0, .1)], goma, (x, y, .3), giro=(0, math.pi / 2, 0)))
            c.append(torno([(0, -.115), (.15, -.115), (.16, -.1), (.16, .1), (.15, .115), (0, .115)], material('aluminio', '#e8e6df'), (x, y, .3), 20, (0, math.pi / 2, 0)))
    g = agrupar(c)
    g.location, g.rotation_euler = (cx, cy, .02), (0, 0, math.pi / 2)
    # las compras
    papel = material('bolsa', '#c08c55', .85, variar=.1, ruido=.12, escala=6, relieve=.6)
    im = Image.new('RGB', (300, 380), '#c08c55')
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((25, 60, 275, 330), 20, fill='#2b211b')
    d.text((150, 130), 'CARBÓN', '#f7f0d8', fuente(50), 'mm')
    d.polygon([(150, 170), (200, 250), (180, 305), (120, 305), (100, 250)], '#f0641e')
    d.polygon([(150, 225), (172, 270), (160, 303), (140, 303), (128, 270)], '#ffd04a')
    im.save(TMP / 'carbon.png')
    for x, y, z, a in ((-1.75, -7.5, .02, .45), (-1.3, -7.85, .02, .7)):
        caja((.5, .3, .72), (x, y, z + .38), papel, .07, (0, 0, a))
        q = Matrix.Rotation(a, 3, 'Z') @ Vector((0, -.158, 0))
        plancha(TMP / 'carbon.png', .4, .5, (x + q.x, y + q.y, z + .38), (0, 0, a), .8, .004)


def pileta():
    """La pileta con su vereda, el tobogán, una reposera y la mesita donde dibuja Martu."""
    x0, x1, y0, y1 = 4.3, 6.9, -.6, 3.8
    losa = material('losa', '#f1e6cd', .9)

    def recuadro(d, rr=.7):
        return (redondo(x1 - rr + d, y1 - rr + d, rr, 0, math.pi / 2, 8) + redondo(x0 + rr - d, y1 - rr + d, rr, math.pi / 2, math.pi, 8)
                + redondo(x0 + rr - d, y0 + rr - d, rr, math.pi, 1.5 * math.pi, 8) + redondo(x1 - rr + d, y0 + rr - d, rr, 1.5 * math.pi, 2 * math.pi, 8))
    placa([redondo(6.7, 3.6, .5, 0, math.pi / 2, 6) + redondo(3.3, 3.6, .5, math.pi / 2, math.pi, 6)
           + redondo(3.3, -.9, .5, math.pi, 1.5 * math.pi, 6) + redondo(6.7, -.9, .5, 1.5 * math.pi, 2 * math.pi, 6), recuadro(-.02)], .1, losa, (0, 0, 0))
    placa([recuadro(.12), recuadro(-.1)], .1, material('borde', '#fbf3e0', .8), (0, 0, .05), bisel=.03)
    placa([recuadro(0)], .02, material('agua', '#5fd6de', .12, capa=1.), (0, 0, -.02), bisel=0)
    # tobogán
    am, ve, ro = material('amarillo', '#f4b800', .5), material('verde', '#54b948', .4), material('rojo', '#e2492f', .4)
    X, Y = 3.95, .3
    lado = [(-.42, 0), (.1, 0), (.12, .3), (.2, .62), (.3, .86)] + redondo(.13, 1.02, .19, -.3, 2.6, 10) + [(-.2, .8), (-.34, .4)]
    for y in (-.27, .27):
        placa([lado], .1, am, (X - .4, Y + y, 0), (math.pi / 2, 0, 0), .025)
    for k in range(3):
        caja((.18, .48, .07), (X - .72 + k * .1, Y, .2 + k * .28), am, .02)
    v, f = [], []
    guia = [(X - .25, .86), (X, .78), (X + .3, .55), (X + .6, .33), (X + .85, .22), (X + 1.1, .2)]
    for x, z in guia:
        v += [(x, Y - .24, z + .13), (x, Y - .2, z), (x, Y + .2, z), (x, Y + .24, z + .13)]
    for i in range(len(guia) - 1):
        f += [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for j in range(3)]
    for a, b, mat in ((0, 9, ve), (9, 15, ro)):
        o = objeto('tobogan', malla('tobogan', v, f[a:b], True), mat)
        g = o.modifiers.new('grosor', 'SOLIDIFY')
        g.thickness = .03
        o.modifiers.new('suave', 'SUBSURF').render_levels = 2
    # reposera
    bl, cano = material('lona-blanca', '#ffffff', .8), material('aluminio', '#e8e6df')
    p = [caja((.95, .6, .06), (.15, 0, .32), bl, .02), caja((.62, .6, .06), (-.5, 0, .52), bl, .02, (0, .75, 0))]
    p += [tubo([(dx, dy, 0), (dx, dy, .32)], .025, cano, suave=False) for dx in (-.2, .55) for dy in (-.25, .25)]
    g = agrupar(p)
    g.location = (3.55, 2.2, .05)
    # la mesita de Martu
    mx, my = LUGARES['cap7'][:2]
    p = material('plastico-blanco', '#ffffff', .4)
    caja((1.25, .95, .07), (mx, my, .5), p, .03)
    for dx in (-.48, .48):
        for dy in (-.34, .34):
            caja((.09, .09, .5), (mx + dx, my + dy, .25), p, .02)
    dib = Image.new('RGB', (400, 300), '#fff3c9')
    d = ImageDraw.Draw(dib)
    d.polygon([(90, 150), (200, 70), (310, 150)], '#d8543a')
    d.rectangle((115, 150, 285, 245), '#f3c451')
    d.rectangle((180, 185, 220, 245), '#7a4a26')
    d.line((20, 250, 380, 250), '#5aa83c', 12)
    d.ellipse((320, 20, 375, 75), '#f7b21a')
    dib.save(TMP / 'dibujo.png')
    plancha(TMP / 'dibujo.png', .74, .56, (mx - .1, my, .54), (-math.pi / 2, 0, .7), .9, .003)
    for k, c in enumerate(('#e2492f', '#3f7fd0', '#54b948')):
        torno([(0, 0), (.035, 0), (.035, .17), (.01, .22), (0, .22)], material('crayon' + c, c, .6), (mx + .42, my - .22 + k * .16, .575),
              12, (math.pi / 2, 0, .5 + k * .5))


def arbol(donde, s=1., mats=('#86c25f', '#97cf6c')):
    """Copa de bolas lisas, como de juguete."""
    x, y = donde
    torno([(.16, 0), (.12, .3), (.1, 1.3)], madera('tronco', '#9a7250', 2), (x, y, 0), 16, escala=(s,) * 3)
    for k, (dx, dy, dz, q) in enumerate(((0, 0, 1.75, .72), (.42, -.2, 1.5, .5), (-.4, .15, 1.45, .52), (.05, .42, 1.5, .5))):
        esfera((x + dx * s, y + dy * s, dz * s), q * s, material('copa%d' % (k % 2) + mats[k % 2], mats[k % 2], .9), pasos=4)


def mata(donde, s=1.):
    x, y = donde
    for k, (dx, dy, q) in enumerate(((0, 0, .42), (.38, .1, .32), (-.34, .08, .34))):
        esfera((x + dx * s, y + dy * s, q * s * .75), q * s, material('mata%d' % (k % 2), ('#7cba58', '#8bc866')[k % 2], .9), pasos=4)


def jardin():
    """El lote: una plancha de pasto con las puntas redondeadas, pocos árboles, el perro y la pelota."""
    x0, x1, y0, y1 = LOTE
    rr = .9

    def lote(d):
        return (redondo(x1 - rr, y1 - rr, rr + d, 0, math.pi / 2, 10) + redondo(x0 + rr, y1 - rr, rr + d, math.pi / 2, math.pi, 10)
                + redondo(x0 + rr, y0 + rr, rr + d, math.pi, 1.5 * math.pi, 10) + redondo(x1 - rr, y0 + rr, rr + d, 1.5 * math.pi, 2 * math.pi, 10))
    placa([lote(0)], .22, material('pasto-liso', '#a9d774', .95), (0, 0, -.135), bisel=.06)
    placa([lote(-.04)], .5, material('tierra-lisa', '#dcb58a', .95), (0, 0, -.45), bisel=.08)
    losa = material('losa', '#f1e6cd')
    for i in range(3):
        caja((.95, .7, .07), (BORDE + .95 + i * 1.1, -1.5, 0), losa, .05)
    # pelota
    blanco, negro = material('pelota', '#f6f4ee', .5), material('negro', '#1c1c1e', .5)
    P = Vector((4.9, -4.0, .36))
    esfera(P, .33, blanco)
    fi = (1 + 5 ** .5) / 2
    for a in (-1, 1):
        for b in (-1, 1):
            for v in ((0, a, b * fi), (a, b * fi, 0), (b * fi, 0, a)):
                n = Vector(v).normalized()
                o = torno([(0, .006), (.105, 0), (.105, -.01)], negro, P + n * .327, 5)
                o.rotation_euler = n.to_track_quat('Z', 'Y').to_euler()
    # el perro
    pelo = material('pelo', '#a5673a', .9, ruido=.12, escala=12, relieve=.4)
    p = [esfera((0, 0, .36), .16, pelo, (1.75, .85, .95)), esfera((.32, 0, .5), .1, pelo, (1, .8, 1.5)), esfera((.42, 0, .64), .115, pelo, (1.1, .95, .95)),
         esfera((.54, 0, .6), .065, pelo, (1.3, .9, .8)), tubo([(-.26, 0, .42), (-.4, 0, .55), (-.42, .02, .72)], .026, pelo)]
    for x in (-.2, .2):
        for y in (-.08, .08):
            p.append(tubo([(x, y, .32), (x + .02, y, .02)], .04, pelo, suave=False))
    for s in (-1, 1):
        p.append(esfera((.38, s * .1, .68), .05, pelo, (.8, .4, 1.4)))
    e = esculpir(p, pelo, .012)
    ojos = [esfera((.52, s * .055, .67), .014, negro) for s in (-1, 1)] + [esfera((.62, 0, .62), .022, negro)]
    g = agrupar([e, *ojos])
    g.location, g.rotation_euler, g.scale = (3.3, -2.3, .02), (0, 0, -.35), (1.45,) * 3
    for donde, s in (((2.6, 3.4), 1.0), ((1.9, -7.9), 1.0)):
        arbol(donde, s)
    for donde, s in (((2.7, 2.3), 1.), ((6.6, -2.6), 1.05), ((-5.3, -6.75), .8), ((6.7, -6.4), .9)):
        mata(donde, s)
    # la palmera de la pileta
    px, py = 6.95, 3.95
    torno([(.24, 0), (.16, .3), (.13, 2.5), (.17, 2.7)], madera('tronco', '#9a7250', 2), (px, py, 0), 16)
    hoja = material('palma', '#6fae55', .8, variar=.3)
    for k in range(11):
        a, l, v = k * 2 * math.pi / 11, 1.55, []
        for i in range(9):
            t = i / 8
            x, z, w = l * t, 2.7 + .75 * math.sin(t * 2.4) - .95 * t * t, .3 * math.sin(math.pi * (.12 + .88 * t)) + .02
            for lado in (-1, 0, 1):
                v.append((px + x * math.cos(a) - lado * w * math.sin(a), py + x * math.sin(a) + lado * w * math.cos(a), z - abs(lado) * .1))
        f = [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(8) for j in range(2)]
        o = objeto('palma', malla('palma', v, f, True), hoja)
        o.modifiers.new('grosor', 'SOLIDIFY').thickness = .04
    # sombra suave en el piso, para apoyar la maqueta sobre cualquier fondo
    o = caja((90, 90, .02), (0, 0, -.72), material('piso', '#ffffff', 1.), 0)
    o.is_shadow_catcher = True


def preparar_camara():
    e, a = math.radians(ELEVACION), math.radians(GIRO)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    f = 1280 * DISTANCIA / ANCHO_VISTO
    c = camara(Vector(CENTRO) + d * DISTANCIA, CENTRO, f)
    bpy.context.view_layer.update()
    for k, donde in LUGARES.items():
        p = c.matrix_world.inverted() @ Vector(donde)
        print('%s %.1f %.1f' % (k, 50 + 100 * f * p.x / -p.z / 1280, 50 - 100 * f * p.y / -p.z / 720))


if __name__ == '__main__':
    empezar(11)
    preparar_camara()
    casa()
    galeria()
    mesa.parrilla()
    for o in bpy.data.objects:                              # el paño de al lado, un vidrio liso como los otros
        if o.name.startswith('plancha') and abs(o.location.x + 1.46) < .001:
            o.material_slots[0].material = material('vidrio-casa', '#53707a', .12, metal=.35)
    for o in bpy.data.objects:                              # de lejos, los carteles se confunden con el ladrillo
        if o.name.startswith('plancha') and abs(o.location.y - FONDO + .012) < .001:
            o.location.y -= .035
    mesa_verde()
    mesa_blanca()
    cocina()
    calle()
    pileta()
    jardin()
    luz(sol=(.75, -.45, 1.15), fuerza=3.3, color='#fff0d6', cielo='#e6eef6', ambiente=1.15, blandura=.25)
    bpy.context.scene.render.film_transparent = True
    bpy.context.scene.render.image_settings.color_mode = 'RGBA'
    dibujar(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 64, int(sys.argv[2]) if len(sys.argv) > 2 else 150,
            'AgX - Medium High Contrast', .75)
    # el resto de sombra casi invisible se borra, para que el borde no se note sobre la página
    im = Image.open(sys.argv[1]).convert('RGBA')
    im.putalpha(im.getchannel('A').point(lambda v: max(0, round((v - 10) * 255 / 245))))
    # la sombra sobre la página, apenas
    r_, g_, b_, alfa = im.split()
    claro = ImageChops.lighter(ImageChops.lighter(r_, g_), b_)
    alfa = Image.composite(alfa.point(lambda v: v if v >= 250 else round(v * .4)), alfa, claro.point(lambda v: 255 if v < 30 else 0))
    im = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(1.42)).enhance(1.06)   # colores más alegres
    im.putalpha(alfa)
    im.save(sys.argv[1])
