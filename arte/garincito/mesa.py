"""Fondo del capítulo 3: la mesa larga de la galería de Garincito, con el encuadre de la foto del lugar.
Uso: python3 arte/garincito/mesa.py SALIDA.png [porcentaje] [muestras]

Se mira desde la punta de la mesa hacia la parrilla: ventana y tele a la izquierda, jardín a la derecha.
Al terminar escribe dónde caen los lugares de la mesa, que son los de cap3-reglas.mjs.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from taller import *  # noqa: E402,F403

OJO, FOCO, HORIZONTE = (0, -2.48, 1.56), 660, .24
ANCHO, LARGO, ALTO = 1.5, 2.6, .76           # mantel
CASA, FONDO, BORDE = -1.95, 2.6, 2.1          # pared de la casa (x), pared de la parrilla (y), fin del piso (x)

empezar()
cam = camara(OJO, (0, 10, OJO[2]), FOCO)
cam.data.shift_y = -(.5 - HORIZONTE) * 720 / 1280


def en_pantalla(x, y, z):
    d = y - OJO[1]
    return .5 + FOCO * (x - OJO[0]) / d / 1280, HORIZONTE + FOCO * (OJO[2] - z) / d / 720


def techo(x):
    """Altura del cielo raso: baja desde la casa hacia el jardín."""
    return 2.98 - (x - CASA) * .155


def mantel():
    """Tela de verdad: cae sobre la tabla y hace sus propios pliegues."""
    W, H = 1200, 1200
    im = np.full((H, W, 3), (244, 243, 238), np.float32)      # cuadrito fino azul, como el de la casa
    franja = (np.arange(W) % 100) < 50
    azul = np.array((62, 88, 132), np.float32)
    for eje in (0, 1):
        m = franja[None, :, None] if eje else franja[:, None, None]
        im = np.where(m, im * .42 + azul * .58, im)
    Image.fromarray(im.astype(np.uint8)).save(TMP / 'mantel.png')
    caida, n = .24, 46
    a, b = ANCHO + 2 * caida, LARGO + 2 * caida
    nx, ny = n, int(n * b / a)
    v = [((i / nx - .5) * a, (j / ny - .5) * b, ALTO + .012) for j in range(ny + 1) for i in range(nx + 1)]
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i)
         for j in range(ny) for i in range(nx)]
    m = malla('mantel', v, f, True)
    uv = m.uv_layers.new()
    for c in m.loops:
        x, y, _ = v[c.vertex_index]
        uv.data[c.index].uv = (x / .46, y / .46)
    tela = objeto('mantel', m, material('mantel', '#ffffff', .85, imagen=TMP / 'mantel.png'))
    tabla = caja((ANCHO - .015, LARGO - .015, .05), (0, 0, ALTO - .03), madera(eje=1), .012)
    choque = tabla.modifiers.new('choque', 'COLLISION')
    tabla.collision.thickness_outer = .006
    tabla.collision.cloth_friction = 25
    t = tela.modifiers.new('tela', 'CLOTH')
    t.settings.quality, t.settings.mass = 8, .35
    t.settings.tension_stiffness = t.settings.compression_stiffness = 25
    t.settings.bending_stiffness = .6
    t.collision_settings.distance_min = .006
    e = bpy.context.scene
    t.point_cache.frame_end = 45
    for k in range(1, 46):
        e.frame_set(k)
    quieta = bpy.data.meshes.new_from_object(tela.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    tela.modifiers.clear()
    tela.data = quieta
    tabla.modifiers.remove(choque)
    tela.modifiers.new('fino', 'SUBSURF').render_levels = 2
    g = tela.modifiers.new('grosor', 'SOLIDIFY')
    g.thickness = .004
    for x in (-1, 1):
        for y in (-1, 1):
            caja((.07, .07, ALTO - .06), (x * (ANCHO / 2 - .09), y * (LARGO / 2 - .12), (ALTO - .06) / 2), madera(eje=2))


def esfera(donde, radio, mat, escala=(1, 1, 1), pasos=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=pasos, radius=radio, location=donde)
    o = bpy.context.object
    o.scale = escala
    o.data.shade_smooth()
    o.data.materials.append(mat)
    return o


def casa():
    """Pared izquierda: ladrillo, cornisa, ventana de marco blanco con repisa, tele y farol."""
    y0, y1, z0, z1 = -.75, 1.15, .86, 2.05
    pared((CASA - .05, -2.6, 0), (0, 1, 0), FONDO + 2.7, 2.46, [(2.6 + y0 - .16, 2.6 + y1 + .16, z0 - .16, z1 + .16)])
    blanco = material('revoque', '#efe8d8', .85, ruido=.05, escala=12, relieve=.35)
    x, ym, zm = CASA + .02, (y0 + y1) / 2, (z0 + z1) / 2
    for z in (z0 - .09, z1 + .09):
        caja((.2, y1 - y0 + .36, .18), (x, ym, z), blanco, .012)
    for y in (y0 - .09, y1 + .09):
        caja((.2, .18, z1 - z0), (x, y, zm), blanco, .012)
    caja((.16, FONDO + 2.7, .2), (CASA + .02, (FONDO - 2.6) / 2, 2.5), blanco, .02)
    caja((.09, FONDO + 2.7, .07), (CASA + .06, (FONDO - 2.6) / 2, 2.63), blanco, .015)
    caja((.1, FONDO + 2.7, .5), (CASA - .06, (FONDO - 2.6) / 2, 2.8), material('ocre', '#dcab4e', .9, ruido=.06), 0)
    alu = material('aluminio', '#e8e6df', .4, metal=.1)
    caja((.01, y1 - y0, z1 - z0), (CASA - .07, ym, zm), material('vidrio', '#46565a', .25, metal=.1), 0)
    tela = material('cortina', '#d9cfb8', .9)
    caja((.012, y1 - y0, .3), (CASA - .055, ym, z1 - .15), tela, .003)
    for k in range(7):
        torno([(.03, 0), (.036, .4), (.03, .8)], tela, (CASA - .06, y1 - .06 - k * .05, z0 + .1), 10)
    for y in (y0 + .025, ym - .03, ym + .04, y1 - .025):
        caja((.05, .05, z1 - z0), (CASA - .03, y, zm), alu, .005)
    for z in (z0 + .025, z1 - .025):
        caja((.05, y1 - y0, .05), (CASA - .026, ym, z), alu, .005)
    caja((.3, y1 - y0 + .04, .04), (CASA + .07, ym, z0 + .005), madera('repisa', '#5d3420', 1), .008)
    bordo = material('zocalo', '#6e2c25', .6, ruido=.1)
    caja((.07, FONDO + 2.7, .3), (CASA + .02, (FONDO - 2.6) / 2, .15), bordo, .012)
    caja((.1, FONDO + 2.7, .05), (CASA + .02, (FONDO - 2.6) / 2, .32), bordo, .012)
    r = z0 + .025
    # el Buda blanco
    yeso = material('yeso', '#e9e2cf', .8, ruido=.08, escala=20, relieve=.2)
    b = [esfera((.02, 0, .045), .1, yeso, (.75, 1.3, .42)), esfera((.0, 0, .16), .075, yeso, (.8, 1, 1.35)),
         esfera((.012, 0, .305), .058, yeso, (.95, .88, 1.12)), esfera((-.004, 0, .335), .054, yeso), esfera((0, 0, .388), .02, yeso, (1, 1, 1.3)),
         esfera((.075, 0, .19), .022, yeso, (.7, .8, 1.7))]
    for s in (-1, 1):
        b.append(tubo([(0, s * .07, .23), (.03, s * .095, .15), (.075, s * .015, .18)], .019, yeso))
        b.append(tubo([(0, s * .12, .04), (.09, s * .13, .045), (.1, -s * .03, .035)], .028, yeso))
    g = agrupar(b)
    g.location, g.rotation_euler, g.scale = (CASA + .11, -.28, r), (0, 0, -.5), (.8,) * 3
    # flores secas y frasquitos
    flor = [material('flor' + c, c, .7, transl=.3) for c in ('#b98aa8', '#dcbccb', '#8f6f86', '#efe6ea')]
    torno([(0, 0), (.09, 0), (.13, .05), (.12, .05), (0, .03)], material('bol', '#4a4f58', .5), (CASA + .11, .34, r))
    for _ in range(90):
        a, q = random.uniform(0, 6.3), random.uniform(0, .14)
        esfera((CASA + .11 + q * math.cos(a) * .7, .34 + q * math.sin(a), r + .15 - q * .55), random.uniform(.012, .026),
               random.choice(flor), pasos=1)
    vidrio = material('frasco', '#8a7a4a', .15, capa=.6)
    for y in (.08, .16, .6, .68):
        torno([(0, 0), (.028, 0), (.03, .05), (.02, .065), (.022, .085), (0, .085)], vidrio, (CASA + .13, y, r), 16)
    # tele con la cancha y farol
    ruta = TMP / 'tele.png'
    im = Image.new('RGB', (640, 360), '#3f9a3a')
    d = ImageDraw.Draw(im)
    for k in range(0, 8, 2):
        d.rectangle((k * 80, 0, k * 80 + 79, 360), '#4bab44')
    d.rectangle((30, 40, 610, 330), outline='#f4f7ee', width=6)
    d.line((320, 40, 320, 330), '#f4f7ee', 6)
    d.ellipse((260, 125, 380, 245), outline='#f4f7ee', width=6)
    d.rectangle((0, 0, 640, 26), '#1d2f55')
    im.save(ruta)
    negro = material('negro', '#17181a', .35)
    caja((.62, .035, .37), (CASA + .4, 1.92, 1.72), negro, .01, (0, 0, .42))
    plancha(ruta, .58, .33, (CASA + .409, 1.9, 1.72), (0, 0, .42), .3, .002, .55)
    tubo([(CASA, 2.12, 1.72), (CASA + .2, 2.06, 1.72), (CASA + .38, 1.95, 1.72)], .02, negro, suave=False)
    f = (CASA + .16, 1.62, 2.12)
    torno([(0, 0), (.03, .01), (.062, .16), (.075, .17), (.03, .24), (.008, .27), (0, .28)], negro, f, 6)
    torno([(.027, .02), (.055, .15)], material('farol', '#ffe2a0', .4, luz=1.6), tuple(np.add(f, (0, 0, .004))), 6, escala=(1.06, 1.06, .98))
    tubo([(CASA, f[1], 2.2), (CASA + .06, f[1], 2.46), (f[0], f[1], 2.4)], .012, negro)


def parrilla():
    """Pared del fondo: puerta de vidrio, parrilla con campana negra, brasas, puertas bordó y los carteles."""
    a, b = -.72, 1.2                                   # boca de la parrilla
    x0 = -.98
    pared((x0, FONDO + .05, 0), (1, 0, 0), 2.55, 3., [(a - x0, b - x0, 0, 1.4)])
    # paño de vidrio a la izquierda, con la luz de afuera
    luzafuera = material('patio-atras', '#cfd6c4', .5, luz=.35, ruido=.12, escala=2)
    caja((1., .02, 2.9), (-1.46, FONDO + .1, 1.45), luzafuera, 0)
    hueso = material('marco-hueso', '#cfc3a6', .7, ruido=.08)
    for z in (.42, 2.1, 2.2, 2.62):
        caja((.96, .08, .07), (-1.46, FONDO + .03, z), hueso, .01)
    caja((.96, .06, .42), (-1.46, FONDO + .04, .2), hueso, .01)
    for x in (-1.9, -1.44, -1.02):
        caja((.05, .07, 2.7), (x, FONDO + .02, 1.35), hueso, .008)
    hierro = material('hierro', '#2b3032', .5, metal=.3, ruido=.1, escala=9)
    caja((b - a + .16, .1, .24), ((a + b) / 2, FONDO - .04, 1.36), hierro, .008)
    hollin = '#594840'
    pared((a - .06, FONDO + .75, .7), (1, 0, 0), b - a + .12, .8, color=hollin)
    for x in (a - .05, b + .05):
        pared((x, FONDO + .06, .7), (0, 1, 0), .68, .8, color=hollin)
    refractario = material('refractario', '#a3705a', .9, variar=.2, ruido=.2, escala=8, relieve=.5)
    n = 14
    for i in range(n):
        w = (b - a) / n
        caja((w - .008, .82, .07), (a + w * (i + .5), FONDO + .32, .78), refractario, .012)
    puerta = madera('puerta', '#7a3a2a', 2)
    liston = madera('liston', '#8c4632', 2)
    caja((b - a, .06, .74), ((a + b) / 2, FONDO + .03, .37), puerta, .004)
    for i in range(4):
        w = (b - a) / 4
        c = a + w * (i + .5)
        for k in range(4):
            caja((w / 4 - .012, .02, .6), (c + (k - 1.5) * (w - .04) / 4, FONDO - .008, .38), puerta, .005)
        for s in (-1, 1):
            caja((.045, .02, .66), (c + s * (w / 2 - .03), FONDO - .025, .38), liston, .005)
        for z in (.08, .68):
            caja((w - .04, .02, .05), (c, FONDO - .026, z), liston, .005)
        caja((.04, .018, .66), (c, FONDO - .026, .38), liston, .004, (0, (-1) ** i * .55, 0))
    # estante, parrilla de hierros y brasas del lado derecho
    caja((1., .5, .02), (a + .5, FONDO + .45, 1.14), hierro, .003)
    for i in range(20):
        caja((.014, .6, .014), (a + 1.02 + i * .045, FONDO + .33, 1.0), hierro, .003)
    for y in (.05, .62):
        caja((.92, .025, .03), (a + 1.45, FONDO + y, .99), hierro, .004)
    carbon = material('carbon', '#2b2422', .9, variar=.3, ruido=.3, relieve=.6)
    brasa = material('brasa', '#ff4a0c', .8, variar=.5, ruido=.6, escala=20, luz=3.2)
    for _ in range(190):
        s = random.uniform(.025, .055)
        caja((s, s * 1.2, s * .8), (a + random.uniform(.85, 1.85), FONDO + random.uniform(.0, .55), .835 + random.uniform(0, .04)),
             random.choice((carbon, brasa, brasa)), .008, [random.uniform(0, 3) for _ in range(3)])
    l = bpy.data.lights.new('brasas', 'AREA')
    l.energy, l.color, l.size = 9, (1, .36, .1), .8
    o = bpy.data.objects.new('brasas', l)
    o.location, o.rotation_euler = (a + 1.35, FONDO + .25, .9), (math.pi, 0, 0)
    bpy.context.collection.objects.link(o)
    # carteles, volante, tabla de madera y llamador de caños
    c = carteles()
    for nombre, x, z in (('asados', -.62, 2.17), ('oro', -.42, 1.86), ('ruta', .06, 2.2), ('sol', .02, 1.76), ('amigos', -.62, 2.42),
                         ('brasas', .46, 2.12), ('pan', .42, 1.7), ('oro', .4, 2.42)):
        ruta, w, h = c[nombre]
        if (nombre, x) != ('oro', .4):
            plancha(ruta, w, h, (x, FONDO - .012, z))
    cx, cz = .84, 1.72
    aro = [(cx + .15 * math.cos(t), FONDO - .07, cz + .15 * math.sin(t)) for t in (k * math.pi / 14 for k in range(28))]
    tubo(aro, .012, hierro, cerrado=True)
    for t in (1.57, 3.67, 5.76):
        tubo([(cx, FONDO - .05, cz), (cx + .15 * math.cos(t), FONDO - .07, cz + .15 * math.sin(t))], .01, hierro)
    tubo([(cx, FONDO + .02, cz), (cx, FONDO - .08, cz)], .024, hierro)
    cano = material('cano-plata', '#c9ccca', .3, metal=.8)
    for k, h in enumerate((.42, .5, .36)):
        torno([(.016, 0), (.016, h)], cano, (1.03 + k * .06, FONDO - .08, 2.36 - h), 12)
    caja((.2, .04, .46), (-.86, FONDO - .03, 1.5), madera('tabla', '#7d4d2a', 2), .06)
    # murete con macetas
    pared((1.3, 1.75, 0), (1, 0, 0), .8, .98)
    pared((1.35, 1.75, 0), (0, 1, 0), .9, .98)
    pared((2.07, 1.75, 0), (0, 1, 0), .9, .98)
    caja((.86, .98, .05), (1.7, 2.18, 1.01), madera('tapa', '#6b4327', 0), .01)
    maceta((1.46, 1.84, 1.035), .75, '#6f4d96')
    maceta((1.72, 1.86, 1.035), .95)
    maceta((1.98, 1.9, 1.035), .8, '#4e8a58')
    maceta((1.62, 2.3, 1.035), 1.1)


def galeria():
    """Cielo raso de tablas, vigas, ventilador, bandera, toldo enrollado y postes."""
    y0, y1 = -1.6, FONDO + .2
    x1 = BORDE + .45
    giro = math.atan(.155)
    tabla = madera('tablas', '#c67a38', 1)
    w = .115
    for i in range(int((x1 - CASA) / w) + 1):
        x = CASA + w * (i + .5)
        caja((w - .006, y1 - y0, .025), (x, (y0 + y1) / 2, techo(x) + .02), tabla, .004, (0, giro, 0))
    viga = madera('viga', '#bb6f32', 0)
    largo = (x1 - CASA) / math.cos(giro)
    for k in range(7):
        y = -1.1 + k * .6
        xm = (CASA + x1) / 2
        caja((largo, .075, .15), (xm, y, techo(xm) - .07), viga, .01, (0, giro, 0))
    oscura = madera('viga-oscura', '#4b2c18', 1)
    caja((.13, 9, .22), (BORDE, 0, 2.2), oscura, .012)
    lona = material('lona', '#a8a184', .9, ruido=.1, escala=6)
    torno([(.055, 0), (.06, 4.4)], lona, (BORDE + .07, -2.2, 2.05), 16, (-math.pi / 2, 0, 0))
    v = madera('poste', '#7c4a22', 2)
    for y in (1.75, 4.6):
        caja((.12, .12, 2.2), (BORDE, y, 1.1), v, .012)
    # viga que cruza adelante de la parrilla, con la bandera
    cruce = madera('cruce', '#c47434', 0)
    caja((BORDE - CASA, .09, .13), ((BORDE + CASA) / 2, 1.95, 2.42), cruce, .01)
    for x in (CASA + .05, BORDE - .09):
        caja((.05, .1, .14), (x, 1.948, 2.42), material('hierro', '#2b3032'), .004)
    bandera((-.22, 1.89, 2.5), 0, .3, .5)
    # ventilador
    m = material('bronce', '#5a564b', .4, metal=.5)
    c = (.45, 1.1, 2.18)
    torno([(.012, .1), (.012, .5)], m, c, 12)
    torno([(0, -.03), (.06, -.03), (.1, 0), (.11, .05), (.08, .09), (.03, .11), (0, .12)], m, c)
    pala = madera('pala', '#40342a', 0)
    for k in range(4):
        t = .35 + k * math.pi / 2
        caja((.42, .12, .012), (c[0] + .36 * math.cos(t), c[1] + .36 * math.sin(t), c[2] + .05), pala, .005, (.16, 0, t))
    foco = material('foco', '#fff0cc', .3, luz=3.)
    for s in (-1, 1):
        torno([(.02, 0), (.034, -.07)], m, (c[0] + s * .06, c[1] - .02, c[2] - .02), 14)
        esfera((c[0] + s * .06, c[1] - .02, c[2] - .09), .027, foco)
    # macetas colgadas del borde
    for y, z in ((1.35, 1.72), (.55, 1.78)):
        maceta((BORDE - .02, y, z), .8)
        for a in range(3):
            t = a * 2.1
            tubo([(BORDE - .02 + .1 * math.cos(t), y + .1 * math.sin(t), z + .16), (BORDE - .02, y, 2.12)], .003,
                 material('hilo', '#b8764e', .8), suave=False)


def alrededor():
    laja(CASA, BORDE + .1, -2.6, FONDO + .1)
    caja((.12, 8, .07), (BORDE + .16, .6, -.01), material('cordon', '#c9c2b0', .9, ruido=.12, relieve=.5), .015)
    pasto(BORDE + .2, 9, -.8, 7.5, 120)
    mata = arbusto(verdes(), cantidad=5200, hoja=.06)
    for x, y, s in ((2.95, 3.1, 1.1), (3.7, 2.7, 1.15), (4.6, 2.9, 1.3), (3.2, 4.2, 1.4), (5.6, 3.3, 1.4), (4.4, 4.4, 1.6)):
        copiar(mata, (x, y, .36 * s), random.uniform(0, 6), s)
    mata.location = (6.9, 3.9, .6)
    # el cerco alto del fondo
    for x in range(12):
        for z in range(4):
            copiar(mata, (2.2 + x * 1.0 + random.uniform(-.2, .2), 7.6 + random.uniform(-.4, .4), .6 + z * 1.15), random.uniform(0, 6), 1.9)
    tronco = madera('tronco', '#8b6c50', 2)
    for x, y in ((4.3, 5.3), (6.6, 6.0)):
        torno([(.1, 0), (.08, 3.6)], tronco, (x, y, 0), 14)
    piedra = material('piedra', '#b3ada0', .85, variar=.2, ruido=.15, relieve=.5)
    for i in range(16):
        esfera((2.75 + i * .24, 2.05 + .16 * math.sin(i * .6), .02), .12, piedra, (random.uniform(.8, 1.3), random.uniform(.8, 1.2), .7))
    # veredita de cemento que va a la pileta
    losa = material('losa', '#d9cdb0', .9, variar=.06, ruido=.12, escala=30, relieve=.4)
    for i in range(4):
        caja((.62, .42, .05), (3.0 + i * .7, .95, -.0), losa, .012)


def mesa_de_adelante():
    """La mesa de madera de la punta, desde donde se mira."""
    m = madera('mesada', '#8a5230', 0)
    for i in range(4):
        caja((2.5, .148, .05), (.02, -LARGO / 2 - .1 - .15 * i, ALTO + .0), m, .006)


mantel()
casa()
parrilla()
galeria()
alrededor()
mesa_de_adelante()
silla = silla_verde()
silla.location = (0, 0, -50)
for y in (-.7, .12, .92):
    copiar(silla, (-ANCHO / 2 - .32, y, 0), random.uniform(-.1, .1), 1.05)
    if y > 0:                                   # adelante a la derecha se para Ze Lois
        copiar(silla, (ANCHO / 2 + .34, y, 0), math.pi + random.uniform(-.1, .1), 1.05)
luz(sol=(.95, -.2, .72), fuerza=11, color='#ffe0a8', cielo='#e4e9ec', ambiente=2.1)
relleno = bpy.data.lights.new('relleno', 'AREA')
relleno.energy, relleno.size, relleno.color = 150, 2.6, (1, .88, .7)
r = bpy.data.objects.new('relleno', relleno)
r.location, r.rotation_euler = (.3, -2.9, 2.5), (math.radians(68), 0, 0)
bpy.context.collection.objects.link(r)
for x, y in ((-.47, .8), (-.47, -.25), (-.47, -.95), (.47, .8), (.47, -.25), (.47, -.95), (0, -.25), (0, -.95)):
    print('lugar %.3f %.3f' % en_pantalla(x, y, ALTO))
dibujar(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 160, int(sys.argv[2]) if len(sys.argv) > 2 else 150,
        'AgX - Medium High Contrast')
