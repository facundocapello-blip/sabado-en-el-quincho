"""El mapa: Garincito visto desde arriba, como una maqueta, según las fotos del lugar.
Uso: python3 arte/garincito/mapa.py SALIDA.png [porcentaje] [muestras]

Mismas medidas que mesa.py: la mesa larga está en (0, 0), la parrilla en y = 2,6, la casa en x < -1,95 y el
jardín en x > 2,1. El techo de la galería está cortado para que se vea adentro. Al empezar escribe dónde
queda cada capítulo, en porcentaje: sirve para ubicar los nodos del camino y las ZONAS de descubrir.mjs.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from taller import *  # noqa: E402,F403
import mesa  # noqa: E402
from mesa import esfera, CASA, FONDO, BORDE  # noqa: E402

PUNTA = -6.4                       # donde termina la galería del lado de la calle (y)
ELEVACION, GIRO, DISTANCIA, ANCHO_VISTO = 46, 45, 34, 21.4
CENTRO = (-.62, -.4, .3)
MESITA = (-2.65, -9.7)                                 # la mesita de los dibujos de Martu, en el pasto
# por dónde pasa cada nivel: nodos del camino de dist/saga/camino.mjs
LUGARES = {'cap1': (-7.35, -5.0, 0), 'cap2': (1.6, 2.1, 0), 'cap3': (.45, -1.6, 0), 'cap4': (.2, -6.0, 0), 'cap5': (4.6, -2.0, 0),
           'cap6': (-3.4, -6.3, 0), 'cap7': (-2.5, -8.4, 0)}


def revoque():
    return material('revoque', '#efe8d8', .85, ruido=.05, escala=12, relieve=.35)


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
    mat = material('teja', '#a14c35', .8, variar=.32, ruido=.2, escala=9, relieve=.4)
    paso_y, paso_x, r = .2, .3, .105
    v, f, n = [], [], 7
    for j, x in enumerate((0, .36)):
        for k in range(n):
            a = math.pi * k / (n - 1)
            q = r * (1 - .12 * j)
            v.append((x, q * math.cos(a), q * math.sin(a) * .8 + (.02 if j else .0)))
    f = [(k, k + 1, n + k + 1, n + k) for k in range(n - 1)]
    m = malla('teja', v, f, True)
    base = caja((largo, ancho, .05), (largo / 2, ancho / 2, -.03), material('bajo-teja', '#8f4632', .9), 0)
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
    caja((.3, 1.9, .05), (CASA + .14, k + 4.6, .78), madera('repisa', '#5d3420', 1), .01)
    maceta((CASA + .15, k + 4.1, .8), .8)
    maceta((CASA + .15, k + 5.1, .8), .7, '#e6dcc6')
    caja((.07, y1 - k, .3), (CASA + .02, (y1 + k) / 2, .15), material('zocalo', '#6e2c25', .6, ruido=.1), .012)
    caja((.26, FONDO - k, .2), (CASA, (FONDO + k) / 2, 2.5), blanco, .025)
    # volumen de atrás y piso de arriba
    ocre = material('ocre', '#dba95c', .9, ruido=.06, escala=3)
    prof = 3.3
    caja((prof, y1 - y0, 2.5), (CASA - .13 - prof / 2, (y0 + y1) / 2, 1.25), material('ladrillo-liso', '#a85f42', .9, ruido=.1), 0)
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
    alero = madera('alero', '#6b3a20', 1)
    m = (f1 - f0) / 2
    inc = math.atan2(cumbre, m)
    for s in (-1, 1):
        t = tejado((x1 + .72, (f0 + f1) / 2, 4.2 + cumbre + .08), 2.6, math.hypot(cumbre, m) + .3, inc, s * math.pi / 2)
        t.location.x = x1 + .75 if s > 0 else x1 + .75 - 2.6
        c = Vector((x1 + .74, (f0 + f1) / 2 + s * m * .56, 4.2 + cumbre * .44 + .03))
        caja((.09, math.hypot(cumbre, m) + .46, .17), c, alero, .01, (-s * inc, 0, 0))
    medio, alto = x1 - (prof - .4) / 2, 4.22 + math.tan(.42) * (prof - .4) / 2
    for s in (0, 1):                                        # las dos aguas largas, con sus frentes triangulares
        t = tejado((medio, y1 + .1 if s else y0 - .15, alto + .06), y1 - y0 + .25, (prof - .4) / 2 / math.cos(.42) + .25, .42, math.pi * s)
        t.name = 'agua%d' % s
    q = (prof - .4) / 2
    v = [(a, b, c) for b in (y0, y1) for a, c in ((medio - q, 4.2), (medio + q, 4.2), (medio, alto - .02))]
    objeto('frentes', malla('frentes', v, [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)]), ocre)
    for s in (-1, 1):
        caja((q / math.cos(.42) + .42, .09, .16), (medio + s * q * .55, y0 - .17, alto - q * .55 * math.tan(.42)), madera('alero', '#6b3a20', 1), .01, (0, s * .42, 0))
    ventana((x1 + .02, 2.55, 3.35), .8, .75)
    # chimenea de la punta
    pared((x1 - .7, y0 - .1, 2.4), (1, 0, 0), .55, 3.1)
    pared((x1 - .2, y0 - .1, 2.4), (0, 1, 0), .5, 3.1)
    caja((.7, .7, .12), (x1 - .43, y0 + .15, 5.52), material('hormigon', '#b9b2a4', .9, ruido=.1), .02)


def galeria():
    """Piso de laja, postes (la viga y el techo se sacan, como en una maqueta) y el borde del techo de tejas contra la casa."""
    laja(CASA, BORDE + .1, PUNTA, FONDO + .1, .42)
    caja((.14, FONDO - PUNTA, .09), (BORDE + .16, (FONDO + PUNTA) / 2, -.0), material('cordon', '#c9c2b0', .9, ruido=.12), .02)
    caja((BORDE - CASA + .3, .14, .09), ((BORDE + CASA) / 2 + .1, PUNTA - .04, .0), material('cordon', '#c9c2b0'), .02)
    v = madera('poste', '#5f3a1f', 2)
    for y in (PUNTA + .15, -1.95, FONDO - .1):
        caja((.15, .15, 2.3), (BORDE, y, 1.15), v, .015)
    tejado((CASA - .02, PUNTA + 1.6, 2.98), FONDO - .1 - PUNTA - 1.6, .95, .3)


def mesa_verde():
    mesa.mantel()
    silla = silla_verde()
    silla.location = (0, 0, -50)
    for y in (-.8, 0, .8):
        copiar(silla, (-mesa.ANCHO / 2 - .34, y, 0), random.uniform(-.1, .1), 1.05)
        copiar(silla, (mesa.ANCHO / 2 + .34, y, 0), math.pi + random.uniform(-.1, .1), 1.05)
    loza = material('loza', '#f6f3ea', .25, capa=.5)
    vaso = [material('vaso' + c, c, .35) for c in ('#f2b51d', '#d8283e', '#3aa84a')]
    for y in (-.85, 0, .85):
        for x in (-.48, .48):
            torno([(0, 0), (.09, 0), (.15, .022), (.145, .028), (.09, .01), (0, .01)], loza, (x, y, .785))
            torno([(0, 0), (.035, 0), (.045, .11), (.04, .11), (.032, .01), (0, .01)], random.choice(vaso), (x * .62, y + .2, .785), 16)
    madera_ = madera('ensaladera', '#a9713d', 0)
    torno([(0, 0), (.1, 0), (.19, .11), (.18, .115), (.1, .03), (0, .03)], madera_, (0, .1, .785))
    hoja = _hojas_ensalada((0, .1, .87))
    return hoja


def _hojas_ensalada(donde):
    x, y, z = donde
    verde, rojo = material('lechuga', '#7fc043', .4, transl=.2), material('tomate', '#d8351f', .3)
    for _ in range(26):
        a, q = random.uniform(0, 6.3), random.uniform(0, .13)
        esfera((x + q * math.cos(a), y + q * math.sin(a), z + random.uniform(0, .04)), .04, verde if random.random() < .7 else rojo,
               (1, 1, .5), 1)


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
    for dx, dy, c in ((-.3, -.5, '#f2b51d'), (-.3, .45, '#e98bb0'), (.2, .1, '#4fb3d9')):
        torno([(0, 0), (.06, 0), (.095, .06), (.085, .06), (.05, .015), (0, .015)], material('bol' + c, c, .35), (x + dx, y + dy, .81))


def cocina():
    """La cocina, sin techo: bacha de acero bajo la ventana, granito, muebles de madera y platos por lavar."""
    x0, x1, y0, y1 = -5.4, CASA - .05, PUNTA + .1, PUNTA + 1.85
    piso = material('piso-cocina', '#cdbfa8', .5, variar=.06, ruido=.05)
    for i in range(9):
        for j in range(5):
            caja((.37, .37, .05), (x0 + .2 + i * .385, y0 + .2 + j * .385, 0), piso, .008)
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
    caja((ancho + .04, .64, .06), ((x0 + x1) / 2, y1 - .33, .84), material('granito', '#7f7c7a', .25, ruido=.5, escala=34), .012)
    c = (x0 + x1) / 2
    acero = material('acero', '#c3c8ca', .25, metal=.8)
    caja((.86, .46, .02), (c, y1 - .34, .878), acero, .01)
    caja((.5, .36, .02), (c - .12, y1 - .34, .884), material('fondo-bacha', '#6d767a', .3, metal=.6), .01)
    esp = material('espuma', '#ffffff', .2, capa=.6)
    for _ in range(40):
        esfera((c - .12 + random.uniform(-.2, .2), y1 - .34 + random.uniform(-.13, .13), .895), random.uniform(.02, .045), esp, pasos=2)
    tubo([(c + .02, y1 - .12, .88), (c + .02, y1 - .12, 1.22), (c, y1 - .2, 1.32), (c - .02, y1 - .32, 1.28), (c - .02, y1 - .34, 1.16)], .018, acero)
    loza = material('loza', '#f6f3ea', .25, capa=.5)
    for k in range(6):                                   # pila de platos y escurridor
        torno([(0, 0), (.09, 0), (.16, .02), (.09, .014), (0, .014)], loza, (c - .85, y1 - .34, .875 + k * .022))
        torno([(0, 0), (.09, 0), (.15, .02), (.09, .014), (0, .014)], loza, (c + .7 + k * .08, y1 - .34, 1.02), giro=(0, math.pi / 2 - .15, 0))
    caja((.62, .34, .03), (c + .9, y1 - .34, .89), acero, .01)
    for s in (-1, 1):                                    # estantes de las puntas
        for z in (1.45, 1.8):
            caja((.55, .26, .035), (c + s * (ancho / 2 - .3), y1 - .16, z), m, .008)
            for k in range(3):
                col = random.choice(('#4fb3d9', '#f4efe2', '#d8543a'))
                torno([(0, 0), (.04, 0), (.05, .11), (0, .11)], material('taza' + col, col, .4), (c + s * (ancho / 2 - .46 + k * .15), y1 - .16, z + .02), 14)


def calle():
    """La salida: portón, auto, y lo que Cepi trajo: carbón, hielo y pan."""
    grava = material('grava', '#cfc4ae', .95, ruido=.18, escala=26, relieve=.8)
    caja((4.6, 6.4, .04), (-7.8, -4.4, -.0), grava, .01)
    # auto
    cx, cy = -8.6, -4.6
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
    g.location, g.rotation_euler = (cx, cy, 0), (0, 0, .12)
    # portón de caño abierto
    v = madera('poste', '#5f3a1f', 2)
    caja((.16, .16, 1.3), (-7.0, -7.7, .65), v, .02)
    caja((.16, .16, 1.3), (-9.4, -7.7, .65), v, .02)
    n = material('cano', '#23211f')
    for z in (.25, .6, .95):
        tubo([(-7.05, -7.75, z), (-6.0, -8.5, z)], .02, n, suave=False)
    for k in range(6):
        tubo([(-7.05 + .21 * k, -7.75 - .15 * k, .2), (-7.05 + .21 * k, -7.75 - .15 * k, 1.0)], .012, n, suave=False)
    # las compras
    papel = material('bolsa', '#c08c55', .85, variar=.1, ruido=.12, escala=6, relieve=.6)
    im = Image.new('RGB', (300, 380), '#c08c55')
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((25, 60, 275, 330), 20, fill='#2b211b')
    d.text((150, 130), 'CARBÓN', '#f7f0d8', fuente(50), 'mm')
    d.polygon([(150, 170), (200, 250), (180, 305), (120, 305), (100, 250)], '#f0641e')
    d.polygon([(150, 225), (172, 270), (160, 303), (140, 303), (128, 270)], '#ffd04a')
    im.save(TMP / 'carbon.png')
    for x, y, z, a in ((-7.25, -4.80, 0, .5), (-7.30, -4.10, 0, .9), (-6.90, -4.40, 0, .7), (-7.15, -4.45, .74, .75)):
        caja((.5, .3, .72), (x, y, z + .38), papel, .07, (0, 0, a))
        q = Matrix.Rotation(a, 3, 'Z') @ Vector((0, -.158, 0))
        plancha(TMP / 'carbon.png', .4, .5, (x + q.x, y + q.y, z + .38), (0, 0, a), .8, .004)
    caja((.62, .42, .34), (-6.35, -4.75, .2), material('heladera', '#d8543a', .4), .05, (0, 0, .6))
    caja((.65, .45, .1), (-6.35, -4.75, .42), material('tapa-blanca', '#f4f1e8', .4), .03, (0, 0, .6))
    canasto = madera('canasto', '#a9713d', 0)
    caja((.55, .4, .3), (-6.35, -5.5, .17), canasto, .03, (0, 0, .5))
    pan = material('pan', '#d9994a', .7, variar=.1, ruido=.15)
    for k in range(5):
        torno([(0, 0), (.045, .04), (.055, .3), (.04, .56), (0, .6)], pan, (-6.5 + k * .085, -5.58 + k * .045, .2), 12, (random.uniform(-.25, .25), .2, 0))


def pileta():
    """Pileta, solárium, tobogán amarillo y verde, reposeras y la mesita donde Martu dibuja."""
    x0, y0, y1 = 5.75, .2, 9.
    losa = material('losa', '#dccfae', .9, variar=.08, ruido=.14, escala=24, relieve=.4)
    caja((2.8, y1 - y0 + 1.6, .05), (4.42, (y0 + y1) / 2 - .75, -.012), material('junta', '#c4b48f', .95, ruido=.1), 0)
    caja((6, 1.35, .05), (8.7, y0 - .78, -.013), material('junta', '#c4b48f'), 0)
    for i in range(5):
        for j in range(16):
            y = y0 - 1.12 + j * .62
            if i * .62 + 3.35 < x0 - .2 or y < y0 - .3:
                caja((.6, .6, .06), (3.35 + i * .62, y, .0), losa, .012)
    for i in range(8):
        for j in range(2):
            caja((.6, .6, .06), (6.45 + i * .62, y0 - 1.12 + j * .62, 0), losa, .012)
    borde = material('borde', '#e8d9b0', .8, ruido=.08)
    rr = 1.3
    def orilla(d):                                          # contorno de la pileta, corrido d hacia adentro
        return [(x0 + 7, y0 + d), (x0 + 7, y1), (x0 + d, y1)] + redondo(x0 + rr, y0 + rr, rr - d, math.pi, 1.5 * math.pi, 12)
    caja((1.7, 1.6, .05), (6.4, y0 + .5, -.045), losa, 0)
    placa([orilla(-.18), orilla(.18)], .16, borde, (0, 0, .06), bisel=.03)
    agua = material('agua', '#25b5ad', .06, ruido=.08, escala=2.5, capa=1., relieve=0)
    n, l = agua.node_tree.nodes, agua.node_tree.links
    if 'olas' not in n:
        t = n.new('ShaderNodeTexNoise')
        t.name = 'olas'
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value, t.inputs['Distortion'].default_value = 3.2, 2, 1.2
        b = n.new('ShaderNodeBump')
        b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .5, .06
        c = n.new('ShaderNodeTexCoord')
        l.new(c.outputs['Object'], t.inputs['Vector'])
        luces = n.new('ShaderNodeTexVoronoi')                # la red de luz que hace el sol en el agua
        luces.feature = 'DISTANCE_TO_EDGE'
        luces.inputs['Scale'].default_value = 1.9
        rampa = n.new('ShaderNodeValToRGB')
        rampa.color_ramp.elements[0].color, rampa.color_ramp.elements[1].color = rgb('#35a59d'), rgb('#0f7f80')
        rampa.color_ramp.elements[1].position = .06
        suma = n.new('ShaderNodeVectorMath')
        suma.operation = 'MULTIPLY_ADD'
        suma.inputs[1].default_value = (.45, .45, .45)
        l.new(t.outputs[1], suma.inputs[0])
        l.new(c.outputs['Object'], suma.inputs[2])
        l.new(suma.outputs[0], luces.inputs['Vector'])
        l.new(luces.outputs[0], rampa.inputs[0])
        l.new(rampa.outputs[0], n['Principled BSDF'].inputs['Base Color'])
        l.new(t.outputs[0], b.inputs['Height'])
        l.new(b.outputs[0], n['Principled BSDF'].inputs['Normal'])
    placa([orilla(.1)], .04, agua, (0, 0, -.03), bisel=0)
    # tobogán
    am, ve, ro = material('amarillo', '#f0b000', .5), material('verde', '#54b948', .4), material('rojo', '#e2492f', .4)
    X, Y = 5.3, .75
    lado = [(-.42, 0), (.1, 0), (.12, .3), (.2, .62), (.3, .86)] + redondo(.13, 1.02, .19, -.3, 2.6, 10) + [(-.2, .8), (-.34, .4)]
    agujeros = [redondo(-.13, .2, .1)[::-1], redondo(-.08, .48, .1)[::-1], redondo(.02, .76, .1)[::-1], redondo(.13, 1.02, .08)[::-1]]
    for y in (-.27, .27):
        placa([lado, *agujeros], .09, am, (X - .4, Y + y, 0), (math.pi / 2, 0, 0), .025)
    for k in range(4):
        caja((.16, .48, .06), (X - .72 + k * .085, Y, .16 + k * .22), am, .02)
    v, f = [], []
    guia = [(X - .25, .86), (X, .78), (X + .3, .55), (X + .6, .33), (X + .85, .22), (X + 1.1, .2)]
    for x, z in guia:
        v += [(x, Y - .24, z + .13), (x, Y - .2, z), (x, Y + .2, z), (x, Y + .24, z + .13)]
    for i in range(len(guia) - 1):
        f += [(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j + 4) for j in range(3)]
    for a, b, mat in ((0, 9, ve), (9, 15, ro)):
        o = objeto('tobogan', malla('tobogan', v, f[a:b], True), mat)
        s = o.modifiers.new('grosor', 'SOLIDIFY')
        s.thickness = .03
        o.modifiers.new('suave', 'SUBSURF').render_levels = 2
    # reposeras
    bl, cano = material('lona-blanca', '#f1ede2', .8), material('aluminio', '#e8e6df')
    for x, y, a in ((3.75, 4.3, -.2), (3.85, 5.3, .05)):
        p = [caja((.95, .55, .04), (.15, 0, .32), bl, .015), caja((.62, .55, .04), (-.52, 0, .52), bl, .015, (0, .75, 0))]
        p += [tubo([(dx, dy, 0), (dx, dy, .32)], .016, cano, suave=False) for dx in (-.2, .55) for dy in (-.25, .25)]
        g = agrupar(p)
        g.location, g.rotation_euler = (x, y, .03), (0, 0, a)
    # la mesita de Martu, con hojas y crayones
    mx, my = MESITA
    p = material('plastico-blanco', '#f7f5ee', .4)
    caja((1.05, .8, .05), (mx, my, .5), p, .025)
    for dx in (-.42, .42):
        for dy in (-.3, .3):
            caja((.07, .07, .5), (mx + dx, my + dy, .25), p, .015)
    dib = Image.new('RGB', (400, 300), '#fffdf4')
    d = ImageDraw.Draw(dib)
    d.polygon([(90, 150), (200, 70), (310, 150)], '#d8543a')
    d.rectangle((115, 150, 285, 245), '#f3c451')
    d.rectangle((180, 185, 220, 245), '#7a4a26')
    d.line((20, 250, 380, 250), '#5aa83c', 12)
    d.ellipse((320, 20, 375, 75), '#f7b21a')
    for k, c in enumerate(('#3f7fd0', '#e0457b', '#5aa83c')):
        d.ellipse((30 + k * 26, 180, 48 + k * 26, 198), c)
        d.line((39 + k * 26, 198, 39 + k * 26, 235), c, 6)
    dib.save(TMP / 'dibujo.png')
    plancha(TMP / 'dibujo.png', .62, .46, (mx - .05, my, .53), (-math.pi / 2, 0, .7), .9, .003)
    for k, c in enumerate(('#e2492f', '#f3bd1c', '#3f7fd0', '#54b948', '#e0457b', '#8b5cc4')):
        torno([(0, 0), (.022, 0), (.022, .13), (.008, .16), (0, .16)], material('crayon' + c, c, .6), (mx + .3 + .06 * math.cos(k), my - .28 + k * .09, .55),
              10, (math.pi / 2, 0, k * .8))


def jardin():
    """Césped, veredita de losas, ducha, pelota, cerco, árboles, palmera y el perro."""
    def libre(x, y):
        return abs(x + y + 1.1) < 16 and abs(y - x) < 11 and not (CASA - 3.6 < x < BORDE + .3 and PUNTA - .1 < y < FONDO + .9) and not (3.0 < x < 6 and -1.4 < y < 8.9) \
            and not (x > 5.6 and y > -1.4) and not (-10.2 < x < -5.4 and -7.7 < y < -1.1)
    losa = material('losa', '#dccfae')
    for i in range(3):
        caja((.62, 1.05, .06), (BORDE + .62, -3.6 + i * 1.2, .0), losa, .015)
    for i in range(4):
        caja((.8, .6, .06), (3.65 + i * .95, -2.6 + i * .04, .012), losa, .015, (0, 0, .08 * (i % 2)))
    # ducha
    cano = material('cano-ducha', '#8d9499', .35, metal=.6)
    caja((.2, .2, .5), (3.25, -1.75, .25), material('hormigon', '#b9b2a4'), .02)
    tubo([(3.25, -1.75, .4), (3.25, -1.75, 2.1), (3.35, -1.78, 2.25), (3.5, -1.8, 2.2), (3.52, -1.8, 2.08)], .024, cano)
    torno([(.02, .06), (.085, 0), (0, 0)], cano, (3.52, -1.8, 2.02), 16)
    # pelota
    blanco, negro = material('pelota', '#f6f4ee', .5), material('negro', '#1c1c1e', .5)
    P = Vector((6.2, -1.1, .3))
    esfera(P, .27, blanco)
    fi = (1 + 5 ** .5) / 2
    for a in (-1, 1):
        for b in (-1, 1):
            for v in ((0, a, b * fi), (a, b * fi, 0), (b * fi, 0, a)):
                n = Vector(v).normalized()
                o = torno([(0, .006), (.085, 0), (.085, -.01)], negro, P + n * .267, 5)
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
    g.location, g.rotation_euler, g.scale = (3.75, -3.35, 0), (0, 0, .5), (1.35,) * 3
    # verde alrededor
    mata = arbusto(verdes())
    lejos = arbusto(verdes(('#5d8138', '#6d9142', '#4d7230')), cantidad=9000, hoja=.036, centro='#38582a')
    mata.location = lejos.location = (0, 0, -60)
    for x, y, s in ((2.75, 3.1, 1.15), (2.3, 4.3, 1.3), (1.9, 4.6, 1.4), (.6, 4.3, 1.3), (-.6, 4.2, 1.2), (3.0, 6.9, 1.5), (1.6, 6.2, 1.7),
                    (-4.9, -7.9, 1.0), (-3.6, -8.1, 1.15), (6.9, -4.6, 1.2), (8.0, -3.7, 1.4), (7.4, -6.0, 1.5), (5.8, -6.6, 1.3),
                    (3.6, -8.0, 1.3), (2.2, -9.0, 1.4)):
        copiar(mata, (x, y, .34 * s), random.uniform(0, 6), s)
    for k in range(9):                                       # cerco alto del fondo y del costado
        for z in range(2):
            copiar(lejos, (-10.9 + random.uniform(-.2, .2), -9.0 + k * 1.15, .6 + z * 1.0), random.uniform(0, 6), 1.8)
    for k in range(11):                                      # y el cerco del otro lado del patio
        for z in range(2):
            copiar(lejos, (-7.2 + k * 1.05, 8.6 + k * .62 + random.uniform(-.2, .2), .6 + z * 1.0), random.uniform(0, 6), 1.9)
    tronco = madera('tronco', '#8b6c50', 2)
    for x, y, h, s in ((-7.6, -9.6, 1.7, 2.4), (-4.6, -10.2, 1.5, 2.2), (4.9, -9.2, 1.4, 2.2), (8.8, -7.6, 1.6, 2.4), (-8.6, .6, 2., 2.6),
                       (-.6, 8.4, 2., 2.4)):
        torno([(.2, 0), (.13, .3), (.1, h + .6)], tronco, (x, y, 0), 14)
        for a in range(4):
            t = a * 1.6 + x
            copiar(mata, (x + .38 * s * .5 * math.cos(t), y + .38 * s * .5 * math.sin(t), h + .5 + .3 * (a % 2)), t, s * .72)
        copiar(mata, (x, y, h + 1.15), 0, s * .78)
    # flores al pie
    flor = [material('flor' + c, c, .6, transl=.2) for c in ('#e98bb0', '#f7d04a', '#f4efe8', '#9d7fd0')]
    for cx, cy in ((-1.0, -9.2), (2.9, 1.9), (6.6, -3.6), (3.0, -6.6), (-5.7, -7.6)):
        for _ in range(16):
            esfera((cx + random.gauss(0, .3), cy + random.gauss(0, .25), random.uniform(.1, .22)), random.uniform(.03, .05), random.choice(flor), (1, 1, .6), 1)
    # palmera junto a la pileta
    px, py = 3.0, 8.6
    torno([(.34, 0), (.25, .4), (.22, 2.4), (.3, 2.75)], tronco, (px, py, 0), 16)
    fronda = material('palma', '#456f36', .5, variar=.2, transl=.25)
    seca = material('palma-seca', '#9a7446', .9, variar=.2)
    for k in range(40):
        a, l, vieja = k * 2.4, random.uniform(1.5, 2.2), k >= 30
        if vieja:
            l = random.uniform(.7, 1.)
        v, f = [], []
        for i in range(24):
            t = i / 23
            c = Vector((l * t * math.cos(a), l * t * math.sin(a), 2.7 + (-1.5 * t if vieja else .8 * math.sin(t * 2.6) - 1.1 * t * t + (k % 3) * .16)))
            s = Vector((-math.sin(a), math.cos(a), -.55))
            for lado in (-1, 1):
                b = len(v)
                w = (.3 if vieja else .5) * math.sin(math.pi * min(1, t + .12)) + .03
                s2 = Vector((-math.sin(a) * lado, math.cos(a) * lado, -.55)) * w + Vector((math.cos(a), math.sin(a), 0)) * .12
                v += [c, c + Vector((math.cos(a), math.sin(a), 0)) * .075, c + s2]
                f.append((b, b + 1, b + 2))
        objeto('palma', malla('palma', v, f), seca if vieja else fronda, (px, py, 0))
    pasto(-20, 18, -18, 20, 34, libre, .085)               # al final: son miles de matas


def preparar_camara():
    e, a = math.radians(ELEVACION), math.radians(GIRO)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    c = camara(Vector(CENTRO) + d * DISTANCIA, CENTRO, 1280 * DISTANCIA / ANCHO_VISTO)
    bpy.context.view_layer.update()
    for k, (x, y, z) in LUGARES.items():
        p = c.matrix_world.inverted() @ Vector((x, y, z))
        f = 1280 * DISTANCIA / ANCHO_VISTO
        print('%s %.1f %.1f' % (k, 50 + 100 * f * p.x / -p.z / 1280, 50 - 100 * f * p.y / -p.z / 720))


if __name__ == '__main__':
    empezar(11)
    preparar_camara()
    casa()
    galeria()
    mesa.parrilla()
    for o in bpy.data.objects:                              # de lejos, los carteles se confunden con el ladrillo
        if o.name.startswith('plancha') and abs(o.location.y - FONDO + .012) < .001:
            o.location.y -= .035
    mesa_verde()
    mesa_blanca()
    cocina()
    calle()
    pileta()
    jardin()
    luz(sol=(.55, -.75, 1.0), fuerza=5.2, color='#ffe6bd', cielo='#cfe0f0', ambiente=.95)
    dibujar(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 64, int(sys.argv[2]) if len(sys.argv) > 2 else 150,
            'AgX - Medium High Contrast', .25)
