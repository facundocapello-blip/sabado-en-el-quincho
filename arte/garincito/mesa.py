"""Fondo del capítulo 3: la mesa larga de la galería de Garincito, con el encuadre de la foto del lugar.
Uso: python3 arte/garincito/mesa.py SALIDA.png [porcentaje] [muestras]

Se mira desde la punta de la mesa hacia la parrilla: ventana y tele a la izquierda, jardín a la derecha.
Al terminar escribe dónde caen los lugares de la mesa, que son los de cap3-reglas.mjs.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from taller import *  # noqa: E402,F403
from taller import _hojas  # noqa: E402
from PIL import ImageFilter  # noqa: E402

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


def arrugar(m):
    """Pliegues largos y suaves, como un mantel recién puesto."""
    n, l = m.node_tree.nodes, m.node_tree.links
    c, mapa, t = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise')
    mapa.inputs['Scale'].default_value, mapa.inputs['Rotation'].default_value = (2.6, 1.0, 1), (0, 0, .45)
    t.inputs['Scale'].default_value, t.inputs['Detail'].default_value, t.inputs['Distortion'].default_value = 1.7, 1.5, .8
    a, b = n.new('ShaderNodeMath'), n.new('ShaderNodeMath')
    a.operation, b.operation, b.inputs[1].default_value = 'SUBTRACT', 'ABSOLUTE', 0
    a.inputs[1].default_value = .5
    p = n.new('ShaderNodeMapRange')
    p.interpolation_type = 'SMOOTHSTEP'
    p.inputs['From Max'].default_value = .24
    r = n.new('ShaderNodeBump')
    r.inputs['Strength'].default_value, r.inputs['Distance'].default_value = .55, .03
    l.new(c.outputs['Object'], mapa.inputs[0])
    l.new(mapa.outputs[0], t.inputs['Vector'])
    l.new(t.outputs[0], a.inputs[0])
    l.new(a.outputs[0], b.inputs[0])
    l.new(b.outputs[0], p.inputs[0])
    l.new(p.outputs[0], r.inputs['Height'])
    l.new(r.outputs[0], n['Principled BSDF'].inputs['Normal'])


def mantel(ANCHO=ANCHO, LARGO=LARGO):
    """Tela de verdad: cae sobre la tabla y hace sus propios pliegues."""
    W, H = 1200, 1200
    im = np.full((H, W, 3), (206, 204, 198), np.float32)      # cuadrito fino azul, como el de la casa
    franja = (np.arange(W) % 100) < 50
    azul = np.array((44, 62, 104), np.float32)
    for eje in (0, 1):
        m = franja[None, :, None] if eje else franja[:, None, None]
        im = np.where(m, im * .45 + azul * .55, im)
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
        x += .007 * math.sin(y * 5 + 1) + .004 * math.sin(y * 13 + x * 6)      # la trama ondula con las arrugas
        y += .008 * math.sin(x * 7 + y * 2)
        uv.data[c.index].uv = (x / .36, y / .36)
    tela = objeto('mantel', m, material('mantel', '#ffffff', .85, imagen=TMP / 'mantel.png'))
    arrugar(tela.data.materials[0])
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
    for w in quieta.vertices:                              # el borde no queda derechito
        if abs(w.co.x) > ANCHO / 2 - .06:
            w.co.x += math.copysign(.011 * (1 + math.sin(w.co.y * 9 + w.co.x)) * (1 + .5 * math.sin(w.co.y * 21)), w.co.x)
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
    im = Image.new('RGB', (950, 595), '#2c302e')                      # adentro: penumbra, lámpara de papel y un mueble
    d = ImageDraw.Draw(im)
    for k in range(595):
        d.line((0, k, 950, k), (44 + k // 28, 50 + k // 32, 50 + k // 45))
    d.rectangle((560, 330, 950, 595), '#3f3329')
    d.ellipse((225, 355, 375, 505), '#544f43')
    for k in range(8):
        d.arc((225, 363 + k * 15, 375, 387 + k * 15), 10, 170, '#474338', 3)
    im.filter(ImageFilter.GaussianBlur(3)).save(TMP / 'adentro.png')
    plancha(TMP / 'adentro.png', y1 - y0, z1 - z0, (CASA - .07, ym, zm), (0, 0, math.pi / 2), .12, .004, .12)
    tela = material('cortina', '#d9cfb8', .9)
    for y, c in (((y0 + ym) / 2, '#766d5e'), ((y1 + ym) / 2, '#8d8371')):      # cortinas de enrollar
        caja((.012, (y1 - y0) / 2, .22), (CASA - .055, y, z1 - .11), material('rollo' + c, c, .9, ruido=.05, escala=30), .003)
        torno([(.012, 0), (.012, (y1 - y0) / 2)], material('rollo' + c, c), (CASA - .05, y - (y1 - y0) / 4, z1 - .22), 10, (-math.pi / 2, 0, 0))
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
    yeso = material('yeso', '#bdb193', .85, ruido=.22, escala=9, relieve=.35)
    b = [esfera((0, 0, .15), .07, yeso, (.72, 1, 1.25)), esfera((0, 0, .215), .062, yeso, (.7, 1.25, .62)),
         esfera((.004, 0, .262), .026, yeso, (1, 1, 1.2)), esfera((.01, 0, .325), .047, yeso, (.95, .9, 1.18)),
         esfera((-.004, 0, .345), .047, yeso, (1, .98, .95)), esfera((-.004, 0, .392), .021, yeso, (1, 1, 1.25)),
         esfera((.054, 0, .318), .009, yeso, (1, .8, 1.5)), esfera((.03, 0, .045), .1, yeso, (.6, 1.1, .4)),
         esfera((.07, 0, .222), .017, yeso, (.7, .8, 2.3))]
    for s in (-1, 1):
        b.append(esfera((-.002, s * .078, .222), .031, yeso))
        b.append(esfera((0, s * .046, .31), .012, yeso, (.7, .5, 1.9)))
        b.append(tubo([(0, s * .072, .235), (.0, s * .112, .165), (.03, s * .1, .13), (.07, s * .012, .2)], .023, yeso))
        b.append(tubo([(-.02, s * .06, .05), (.03, s * .17, .045), (.09, s * .12, .035), (.1, -s * .05, .035)], .031, yeso))
    for k in range(60):                                   # rulos del pelo
        a, q = k * 2.4, 1 - k / 60 * 1.05
        t = math.sqrt(max(0, 1 - q * q))
        if t * math.cos(a) < .62 or q > .55:
            b.append(esfera((-.004 + .047 * t * math.cos(a), .046 * t * math.sin(a), .347 + .045 * q), .0075, yeso, pasos=1))
    g = esculpir(b, yeso, .0035)
    rasgo = material('rasgo', '#6b5f48', .9)
    cara = [tubo([(x, s * .03, z), (x + .007, s * .019, z - .0045), (x + .008, s * .009, z)], .0019, rasgo)
            for s in (-1, 1) for x, z in ((.044, .331),)]
    cara.append(tubo([(.0475, -.013, .299), (.052, 0, .2965), (.0475, .013, .299)], .002, rasgo))
    for o in cara:
        o.parent = g
        o.matrix_parent_inverse = Matrix.Translation(-g.location)
    caja((.17, .3, .03), (CASA + .125, -.22, r + .012), yeso, .006, (0, 0, -.12))
    r_buda = r + .024
    g.location = Vector((CASA + .13, -.22, r_buda)) + Matrix.Rotation(-.75, 3, 'Z') @ (g.location * .8)
    g.rotation_euler, g.scale = (0, 0, -.75), (.8,) * 3
    # flores secas y frasquitos
    flor = [material('flor' + c, c, .7, transl=.3) for c in ('#b98aa8', '#dcbccb', '#8f6f86', '#efe6ea')]
    torno([(0, 0), (.09, 0), (.13, .05), (.12, .05), (0, .03)], material('bol', '#4a4f58', .5), (CASA + .11, .34, r))
    def ramo():
        d = Vector((random.gauss(0, 1) * .8, random.gauss(0, 1), abs(random.gauss(0, 1)) + .15)).normalized()
        return Vector((d.x * .09, d.y * .13, d.z * .1)) * random.uniform(.75, 1), d
    for f in flor:
        objeto('ramo', _hojas(260, ramo, .034, .012), f, (CASA + .12, .34, r + .05))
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
    f = Vector((CASA + .2, 1.5, 1.98))
    vidrio = material('farol', '#ffdf9a', .3, luz=1.3)
    torno([(.034, .03), (.062, .17)], vidrio, f, 6)
    torno([(0, 0), (.02, .005), (.038, .03), (.034, .034)], negro, f, 6)
    torno([(.066, .168), (.08, .172), (.05, .215), (.016, .235), (.012, .26), (0, .265)], negro, f, 6)
    for k in range(6):
        a = k * math.pi / 3
        c, d = math.cos(a), math.sin(a)
        tubo([tuple(f + Vector((.036 * c, .036 * d, .03))), tuple(f + Vector((.066 * c, .066 * d, .172)))], .005, negro, suave=False)
    tubo([(CASA, f.y, 2.0), (CASA + .05, f.y, 2.3), (f.x - .03, f.y, 2.36), (f.x, f.y, 2.24)], .012, negro)
    torno([(.045, 0), (.045, .015), (0, .02)], negro, (CASA, f.y, 2.02), 16, (0, math.pi / 2, 0))


def parrilla():
    """Pared del fondo: puerta de vidrio, parrilla con campana negra, brasas, puertas bordó y los carteles."""
    a, b = -.72, 1.2                                   # boca de la parrilla
    x0 = -.98
    pared((x0, FONDO + .05, 0), (1, 0, 0), 2.55, 3., [(a - x0, b - x0, 0, 1.4)])
    # paño de vidrio a la izquierda, con la luz de afuera
    im = Image.new('RGB', (256, 640), '#c9d3cf')              # del otro lado: pared blanca, columna de ladrillo y verde
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 256, 150), '#d9ddd4')
    d.rectangle((52, 90, 112, 640), '#efece0')
    d.rectangle((132, 110, 158, 640), '#b9704f')
    d.rectangle((158, 110, 256, 640), '#4c5b40')
    d.rectangle((0, 560, 256, 640), '#a59d88')
    d.polygon([(0, 330), (256, 130), (256, 190), (0, 400)], '#cfd6d2')
    im.filter(ImageFilter.GaussianBlur(9)).save(TMP / 'atras.png')
    plancha(TMP / 'atras.png', 1., 2.9, (-1.46, FONDO + .1, 1.45), rug=.05, luz=.2)
    for z, h in ((2.72, .1), (2.8, .06)):                      # cornisa blanca de arriba
        caja((1., .16, h), (-1.46, FONDO - .01, z), material('revoque', '#efe8d8'), .015)
    hueso = material('marco-hueso', '#cfc3a6', .7, ruido=.08)
    for z in (.42, 2.1, 2.2, 2.62):
        caja((.96, .08, .07), (-1.46, FONDO + .03, z), hueso, .01)
    caja((.96, .06, .42), (-1.46, FONDO + .04, .2), hueso, .01)
    for x in (-1.9, -1.44, -1.02):
        caja((.05, .07, 2.7), (x, FONDO + .02, 1.35), hueso, .008)
    hierro = material('hierro', '#2b3032', .5, metal=.3, ruido=.1, escala=9)
    caja((b - a + .16, .1, .24), ((a + b) / 2, FONDO - .04, 1.36), hierro, .008)
    hollin = '#2f2621'
    pared((a - .06, FONDO + .75, .7), (1, 0, 0), b - a + .12, .8, color=hollin, mezcla='#1f1a17')
    for x in (a - .05, b + .05):
        pared((x, FONDO + .06, .7), (0, 1, 0), .68, .8, color=hollin, mezcla='#1f1a17')
    refractario = material('refractario', '#77594b', .95, variar=.25, ruido=.55, escala=7, relieve=.5)
    n = 14
    for i in range(n):
        w = (b - a) / n
        caja((w - .008, .82, .07), (a + w * (i + .5), FONDO + .32, .78), refractario, .012)
    caja((b - a, .8, .03), ((a + b) / 2, FONDO + .34, .725), hierro, 0)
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
    lenia = madera('lenia', '#5b4636', 0)
    for k, (x, y) in enumerate(((.3, .2), (.42, .34), (.26, .42))):     # leña que espera, a la izquierda
        torno([(0, 0), (.032, 0), (.03, .42), (0, .42)], lenia, (a + x - .12, FONDO + y, .85 + .03 * (k == 1)), 9, (0, math.pi / 2, .2 * k))
    carbon = material('carbon', '#241d1b', .9, variar=.4, ruido=.3, relieve=.6)
    ceniza = material('ceniza', '#8d8078', .95, variar=.2, ruido=.2)
    brasa = material('brasa', '#ff4400', .8, variar=.45, ruido=.7, escala=30, luz=1.3)
    caja((.86, .6, .02), (a + 1.44, FONDO + .28, .822), material('resplandor', '#ff2a00', .8, ruido=.9, escala=9, luz=.7), 0)
    for _ in range(420):
        t = random.uniform(.018, .04)
        caja((t, t * 1.3, t * .8), (a + random.uniform(.96, 1.88), FONDO + random.uniform(-.03, .56), .84 + random.uniform(0, .035)),
             random.choice((carbon, carbon, carbon, ceniza, ceniza, brasa)), .006, [random.uniform(0, 3) for _ in range(3)])
    l = bpy.data.lights.new('brasas', 'AREA')
    l.energy, l.color, l.size = 6, (1, .36, .1), .8
    o = bpy.data.objects.new('brasas', l)
    o.location, o.rotation_euler = (a + 1.35, FONDO + .25, .9), (math.pi, 0, 0)
    bpy.context.collection.objects.link(o)
    # carteles, volante, tabla de madera y llamador de caños
    c = carteles()
    for nombre, x, z in (('asados', -.66, 2.17), ('oro', -.42, 1.86), ('ruta', .2, 2.2), ('aguila', .06, 1.77),
                         ('brasas', .6, 2.13), ('pan', .47, 1.71), ('malvinas', .98, 2.03), ('fuego', .99, 2.31)):
        ruta, w, h = c[nombre]
        plancha(ruta, w, h, (x, FONDO - .012, z))
    cx, cz = .84, 1.7
    aro = [(cx + .15 * math.cos(t), FONDO - .07, cz + .15 * math.sin(t)) for t in (k * math.pi / 14 for k in range(28))]
    tubo(aro, .008, hierro, cerrado=True)
    for t in (.6, 2.7, 4.8):                              # rayos curvos y manija abajo
        tubo([(cx + q * math.cos(t + g), FONDO - .065, cz + q * math.sin(t + g)) for q, g in ((0, 0), (.05, .55), (.1, .5), (.15, 0))],
             .007, hierro)
    tubo([(cx, FONDO + .02, cz), (cx, FONDO - .08, cz)], .019, hierro)
    tubo([(cx + .03, FONDO - .06, cz - .147), (cx + .03, FONDO - .13, cz - .147)], .016, hierro)
    cano = material('cano-plata', '#c9ccca', .3, metal=.8)
    for k, h in enumerate((.42, .5, .36)):
        torno([(.016, 0), (.016, h)], cano, (1.24 + k * .05, FONDO - .08, 2.3 - h), 12)
    # fuente de madera con huecos
    oscuro = madera('fuente', '#4a2d1b', 2)
    caja((.24, .045, .5), (-.86, FONDO - .035, 1.47), oscuro, .1)
    hueco = material('hueco', '#24150d', .7)
    for x in (-.055, .055):
        for z in (-.11, .11):
            esfera((-.86 + x, FONDO - .058, 1.47 + z), .05, hueco, (.92, .1, 1.7))
    # murete con macetas
    claro = '#c48a5e'
    pared((1.3, 1.75, 0), (1, 0, 0), .8, .98, color=claro)
    pared((1.35, 1.8, 0), (0, 1, 0), .85, .98, color=claro)
    pared((2.05, 1.8, 0), (0, 1, 0), .85, .98, color=claro)
    caja((.84, .98, .05), (1.68, 2.18, .935), madera('tapa', '#6b4327', 0), .01)
    maceta((1.46, 1.84, .96), .75, '#6f4d96')
    maceta((1.72, 1.86, .96), .95)
    maceta((1.98, 1.9, .96), .8, '#4e8a58')
    maceta((1.62, 2.3, .96), 1.1)


def galeria(y0=-1.6):
    """Cielo raso de tablas, vigas, ventilador, bandera, toldo enrollado y postes."""
    y1 = FONDO + .2
    x1 = BORDE + .45
    giro = math.atan(.155)
    tabla = madera('tablas', '#c67a38', 1)
    w = .115
    for i in range(int((x1 - CASA) / w) + 1):
        x = CASA + w * (i + .5)
        caja((w - .006, y1 - y0, .025), (x, (y0 + y1) / 2, techo(x) + .02), tabla, .004, (0, giro, 0))
    viga = madera('viga', '#bb6f32', 0)
    largo = (x1 - CASA) / math.cos(giro)
    for k in range(int((FONDO - .1 - y0) / .6)):
        y = FONDO - .1 - k * .6
        xm = (CASA + x1) / 2
        caja((largo, .075, .15), (xm, y, techo(xm) - .07), viga, .01, (0, giro, 0))
    oscura = madera('viga-oscura', '#4b2c18', 1)
    caja((.13, FONDO + 4.5, .22), (BORDE, (FONDO - 4.4) / 2, 2.2), oscura, .012)
    caja((.05, FONDO + 4.5, .3), (BORDE + .02, (FONDO - 4.4) / 2, 2.38), oscura, 0)
    lona = material('lona', '#a8a184', .9, ruido=.1, escala=6)
    n = 40                                                 # toldo enrollado, con la panza que hace entre ataduras
    torno([(.075 + .014 * abs(math.sin(k / n * math.pi * 5)) + .003 * math.sin(k * 2.3), (FONDO + 2.2) * k / n) for k in range(n + 1)], lona,
          (BORDE + .08, -2.2, 2.03), 20, (-math.pi / 2, 0, 0))
    caja((.012, FONDO + 2.2, .16), (BORDE + .13, (FONDO - 2.2) / 2, 1.92), lona, .004, (0, .12, 0))
    v = madera('poste', '#7c4a22', 2)
    for y in (FONDO - .08,):
        caja((.12, .12, 2.2), (BORDE, y, 1.1), v, .012)
    # viga que cruza adelante de la parrilla, con la bandera
    cruce = madera('cruce', '#c47434', 0)
    caja((BORDE - CASA, .09, .13), ((BORDE + CASA) / 2, 1.95, 2.42), cruce, .01)
    for x in (CASA + .05, BORDE - .09):
        caja((.05, .1, .14), (x, 1.948, 2.42), material('hierro', '#2b3032'), .004)
    bandera((-.13, 1.89, 2.5), 0, .28, .5)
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
        colgante((BORDE - .02, y, z), .8, .45 if y > 1 else .3)
        for a in range(3):
            t = a * 2.1
            tubo([(BORDE - .02 + .1 * math.cos(t), y + .1 * math.sin(t), z + .16), (BORDE - .02, y, 2.12)], .003,
                 material('hilo', '#b8764e', .8), suave=False)


def alrededor():
    laja(CASA, BORDE + .1, -2.6, FONDO + .1)
    caja((.12, 8, .07), (BORDE + .16, .6, -.01), material('cordon', '#c9c2b0', .9, ruido=.12, relieve=.5), .015)
    pasto(BORDE + .2, 9, -.8, 7.5, 120)
    mata = arbusto(verdes())
    lejos = arbusto(verdes(('#5d8138', '#6d9142', '#4d7230')), cantidad=9000, hoja=.034, centro='#38582a')
    lejos.location = (0, 0, -60)
    for x, y, s in ((2.95, 3.1, 1.1), (3.7, 2.7, 1.15), (4.6, 2.9, 1.3), (3.2, 4.2, 1.4), (5.6, 3.3, 1.4), (4.4, 4.4, 1.6)):
        copiar(mata, (x, y, .36 * s), random.uniform(0, 6), s)
    mata.location = (6.9, 3.9, .6)
    # el cerco alto del fondo
    for x in range(12):
        for z in range(4):
            copiar(lejos, (2.2 + x * 1.0 + random.uniform(-.2, .2), 7.6 + random.uniform(-.4, .4), .6 + z * 1.15), random.uniform(0, 6), 1.9)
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
    m = madera('mesada', '#301c12', 0)
    caja((2.5, .62, .05), (.02, -LARGO / 2 - .335, ALTO), m, .008)


if __name__ == '__main__':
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
    relleno.energy, relleno.size, relleno.color = 210, 2.6, (1, .87, .68)
    r = bpy.data.objects.new('relleno', relleno)
    r.location, r.rotation_euler = (.3, -2.9, 2.5), (math.radians(68), 0, 0)
    bpy.context.collection.objects.link(r)
    for x, y in ((-.47, .8), (-.47, -.25), (-.47, -.95), (.47, .8), (.47, -.25), (.47, -.95), (0, -.25), (0, -.95)):
        print('lugar %.3f %.3f' % en_pantalla(x, y, ALTO))
    dibujar(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 160, int(sys.argv[2]) if len(sys.argv) > 2 else 150,
            'AgX - Medium High Contrast')
