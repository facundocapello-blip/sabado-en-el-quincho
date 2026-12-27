"""Fondo del capítulo 6: la bacha de la cocina de Garincito, como la ve el que lava.
Uso: python3 arte/garincito/bacha.py SALIDA.png [porcentaje] [muestras]

El encuadre respeta lo que cap6-platos.mjs apoya encima, en fracciones de pantalla: la espuma donde se frota (.38, .715),
el canasto donde se enjuaga (.62, .715) con el pico justo encima, la pila sucia a la izquierda y el escurridor a la derecha.
Por la hoja abierta de la ventana (x .25 a .49) se asoma la familia desde el jardín.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from taller import *  # noqa: E402,F403
from mathutils import noise  # noqa: E402

OJO, FOCO, HORIZONTE = (0, -1.3, 1.358), 741, .257      # la pared está en y = 0 y la mesada llega hasta y = -.6
MESADA, FRENTE = .9, -.6
VENTANA = (-.64, .64, 1.05, 1.6)                        # x0, x1, alféizar y dintel
BACHA = (-.45, .45, -.5, -.115)                         # boca de la bacha
PICO = (.2, -.27, 1.17)


def en_pantalla(x, y, z):
    k = FOCO / (y - OJO[1])
    return .5 + k * x / 1280, HORIZONTE + k * (OJO[2] - z) / 720


def granito():
    m = material('granito', '#8d9196', .28, capa=.5)
    n, l = m.node_tree.nodes, m.node_tree.links
    if 'grano' in n:
        return m
    c, t, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexVoronoi'), n.new('ShaderNodeValToRGB')
    t.name = 'grano'
    t.inputs['Scale'].default_value = 175
    for e, col in zip(r.color_ramp.elements, ('#2f3133', '#c9c5bf')):
        e.color = rgb(col)
    e = r.color_ramp.elements.new(.45)
    e.color = rgb('#918e8a')
    l.new(c.outputs['Object'], t.inputs['Vector'])
    l.new(t.outputs['Color'], r.inputs[0])
    l.new(r.outputs[0], n['Principled BSDF'].inputs['Base Color'])
    return m


def anillos(capas, mat, puntas=10):
    """Superficie de rectángulos redondeados apilados: (medio ancho, medio fondo, radio, z), alrededor del centro."""
    v = []
    for a, b, r, z in capas:
        for sx, sy, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            for k in range(puntas + 1):
                q = (a0 + k / puntas) * math.pi / 2
                v.append((sx * (a - r) + r * math.cos(q), sy * (b - r) + r * math.sin(q), z))
    n = 4 * (puntas + 1)
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(capas) - 1) for i in range(n)]
    f.append(tuple((len(capas) - 1) * n + i for i in range(n)))
    m = malla('anillos', v, f, True)
    m.materials.append(mat)
    return m


def acero():
    return material('acero-bacha', '#8f9294', .34, metal=.95, ruido=.06, escala=4, relieve=.05, estirar=(1, 30, 30))


def bacha():
    x0, x1, y0, y1 = BACHA
    a, b, c = (x1 - x0) / 2, (y1 - y0) / 2, ((x0 + x1) / 2, (y0 + y1) / 2, MESADA)
    m = anillos([(a + .034, b + .03, .05, .0), (a + .034, b + .03, .05, .006), (a + .028, b + .024, .048, .008), (a + .008, b + .006, .05, .007),
                 (a, b, .055, .002), (a - .006, b - .006, .055, -.02), (a - .012, b - .012, .055, -.15), (a - .03, b - .03, .05, -.17)], acero())
    objeto('bacha', m, None, c)
    torno([(0, .001), (.03, .001), (.038, .004), (.04, .001)], acero(), (-.02, -.3, MESADA - .169), 32)
    # canasto de alambre donde se enjuaga
    alambre = material('alambre', '#c4c8ca', .25, metal=.95)
    cx, cy, ax, ay, z = .222, -.31, .19, .15, MESADA - .045
    aro = [(cx + sx * (ax - (.04 if t else 0)), cy + sy * (ay - (0 if t else .04)), z) for sx, sy, t in
           ((1, -1, 1), (1, -1, 0), (1, 1, 0), (1, 1, 1), (-1, 1, 1), (-1, 1, 0), (-1, -1, 0), (-1, -1, 1))]
    tubo(aro, .0045, alambre, cerrado=True)
    for i in range(10):
        x = cx - ax * .88 + i * ax * 1.76 / 9
        tubo([(x, cy - ay + .004, z), (x, cy - ay + .02, z - .07), (x, cy + ay - .02, z - .07), (x, cy + ay - .004, z)], .0024, alambre)
    for y in (-.09, 0, .09):
        tubo([(cx - ax + .004, cy + y, z), (cx - ax + .02, cy + y, z - .073), (cx + ax - .02, cy + y, z - .073), (cx + ax - .004, cy + y, z)], .003, alambre)


def canilla():
    m = material('canilla', '#a9a8a4', .26, metal=.95)
    x, y, z = .065, -.058, MESADA
    torno([(0, .012), (.03, .012), (.033, .006), (.033, 0)], m, (x, y, z), 32)
    torno([(.021, 0), (.021, .085), (.016, .092), (0, .092)], m, (x, y, z), 32)
    px, py, pz = PICO
    dx, dy = px - x, py - y
    arco = [(x, y, z + .08), (x, y, z + .3)]
    for k in range(1, 12):
        q = math.pi * k / 12
        u = (1 - math.cos(q)) / 2
        arco.append((x + dx * u, y + dy * u, z + .3 + .115 * math.sin(q)))
    arco += [(px, py, z + .33), (px, py, pz + .06)]
    tubo(arco, .0125, m)
    torno([(.0125, .08), (.0165, .07), (.0185, .012), (.0175, 0), (.013, .002), (0, .004)], m, (px, py, pz), 28)
    torno([(.0145, .078), (.0165, .073), (.0145, .068)], material('junta', '#5a5d5f', .5), (px, py, pz), 28)
    tubo([(x + .018, y, z + .055), (x + .05, y - .004, z + .06)], .0085, m, suave=False)
    tubo([(x + .05, y - .004, z + .06), (x + .062, y - .006, z + .115)], .005, m, suave=False)


def cremar(bolas, mat, fino, sueltas=.3):
    """Funde las bolitas en una crema y deja algunas chicas sueltas encima: así es espuma y no telgopor."""
    chicas = []
    for o in bolas:
        if random.random() < sueltas:
            c = o.copy()
            bpy.context.collection.objects.link(c)
            c.location = Vector(o.location) + Vector([random.gauss(0, .5) * o.scale.x for _ in range(3)])
            c.scale = o.scale * random.uniform(.3, .6)
            chicas.append(c)
    for o in bolas:
        o.data = o.data.copy()
    return [esculpir(bolas, mat, fino), *chicas]


def espuma(cx, cy, ax, ay, z, cuantas=900, semilla=3):
    """Montaña de espuma: pompas chicas muy juntas, fundidas en crema."""
    random.seed(semilla)
    blanca = material('espuma', '#f4f9fc', .35, variar=.02, capa=.4)
    p = blanca.node_tree.nodes['Principled BSDF']
    p.inputs['Subsurface Weight'].default_value, p.inputs['Subsurface Radius'].default_value = .5, (.02, .025, .03)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=16, ring_count=10, location=(0, 0, -50))
    base = bpy.context.object
    base.data.shade_smooth()
    base.data.materials.append(blanca)
    # el agua jabonosa de abajo
    objeto('agua', anillos([(ax * .97, ay * .97, ay * .96, 0), (.01, .01, .009, .001)], material('agua-jabon', '#9fb6be', .1, ruido=.08, escala=20, capa=.6)), None, (cx, cy, z - .012))
    bolas = []
    for _ in range(cuantas):
        q, r = random.uniform(0, 6.3), random.random() ** .55
        x, y = r * math.cos(q) * ax, r * math.sin(q) * ay
        loma = .5 + .5 * noise.noise(Vector((x * 9 + semilla, y * 9, 0))) + .35 * noise.noise(Vector((x * 22, y * 22, 5)))
        h = max(0, loma) * .05 * (1 - r ** 4)
        t = random.choice((.006, .008, .01, .013, .017)) * random.uniform(.8, 1.2)
        o = base.copy()
        bpy.context.collection.objects.link(o)
        o.location, o.scale = (cx + x, cy + y, z + h - t * .4), (t, t, t * .92)
        bolas.append(o)
    cremar(bolas, blanca, .0034)


def ventana():
    """Corrediza de aluminio: la hoja izquierda abierta, la derecha con la mitad de abajo esmerilada."""
    x0, x1, z0, z1 = VENTANA
    al = material('aluminio', '#d9dcdc', .4, metal=.25, capa=.2)
    m = .045
    for z, h in ((z0, .035), (z1, .05)):
        caja((x1 - x0 + .1, .1, h), (0, .0, z), al, .006)
    for x in (x0 - .02, x1 + .02):
        caja((.055, .094, z1 - z0 + .03), (x, 0, (z0 + z1) / 2), al, .006)
    for a, b, y in ((x0 + .0, .012, .05), (-.028, x1, .022)):         # hojas
        for x in (a + m / 2, b - m / 2):
            caja((m, .022, z1 - z0 - .05), (x, y, (z0 + z1) / 2), al, .004)
        for z in (z0 + .035, z1 - .04):
            caja((b - a, .026, .036), ((a + b) / 2, y, z), al, .004)
    caja((.014, .02, .075), (-.006, .004, 1.32), material('traba', '#8d9293', .4, metal=.5), .004)
    esm = material('esmerilado', '#eef2ee', .5, transl=.55)
    caja((x1 + .028 - 2 * m, .004, .215), ((x1 - .028) / 2, .022, z0 + .16), esm, 0)
    caja((x1 - x0 + .16, .13, .022), (0, -.035, z0 - .026), material('alfeizar', '#eceae4', .4, capa=.3), .006)


def pared_blanca():
    x0, x1, z0, z1 = VENTANA
    b = material('pared-cocina', '#e9e6df', .8, ruido=.03, escala=6, relieve=.12)
    caja((2.02, .12, 1.4), (x0 - 1.03, .06, 1.4), b, 0)
    caja((2.02, .12, 1.4), (x1 + 1.03, .06, 1.4), b, 0)
    caja((x1 - x0 + .1, .118, .6), (0, .06, z0 - .32), b, 0)
    caja((x1 - x0 + .1, .118, .6), (0, .06, z1 + .32), b, 0)
    az = material('azulejo', '#efede7', .22, variar=.025, capa=.5)
    for i in range(-9, 10):                             # hilera de azulejos sobre el zócalo de granito
        for z in (.99 + .0,):
            caja((.147, .012, .1), (i * .15, -.004, z), az, .004)
    caja((3.2, .02, .045), (0, -.01, MESADA + .022), granito(), .004)


def mesada():
    x0, x1, y0, y1 = BACHA
    g = granito()
    h = .042
    for a, b, c, d in ((-1.6, x0 - .012, FRENTE, 0), (x1 + .012, 1.6, FRENTE, 0), (x0 - .013, x1 + .013, FRENTE, y0 - .012), (x0 - .013, x1 + .013, y1 + .012, 0)):
        caja((b - a, d - c, h), ((a + b) / 2, (c + d) / 2, MESADA - h / 2), g, 0)
    tubo([(-1.6, FRENTE, MESADA - h / 2), (1.6, FRENTE, MESADA - h / 2)], h / 2, g, suave=False)
    m = madera('mueble', '#c98a45', 0)
    caja((3.2, .03, .3), (0, FRENTE + .05, MESADA - h - .16), m, .004)


def estantes():
    """Esquineros de madera clara con vasos y tazas, a los dos lados de la ventana."""
    m = madera('estante', '#cf944f', 0)
    celeste = material('vaso-celeste', '#7cc4d4', .3, capa=.5)
    blanco = material('loza', '#f3f0e8', .25, capa=.6)
    colores = [material('taza' + c, c, .3, capa=.6) for c in ('#c9452f', '#e2a72e', '#2f7f83', '#4d6fa8')]

    def vaso(x, y, z, r, h, mat):
        torno([(0, 0), (r * .8, 0), (r, h), (r * .9, h), (r * .72, .008), (0, .008)], mat, (x, y, z), 28)

    def taza(x, y, z, mat, r=.034, h=.075, s=1):
        torno([(0, 0), (r * .85, 0), (r, .008), (r, h), (r * .9, h), (r * .88, .012), (0, .012)], mat, (x, y, z), 28)
        tubo([(x + s * r * .9, y, z + h * .8), (x + s * r * 1.75, y, z + h * .72), (x + s * r * 1.75, y, z + h * .3), (x + s * r * .9, y, z + h * .22)], .0055, mat)

    for s in (-1, 1):
        for z in (1.2, 1.4, 1.62):
            caja((.36, .2, .02), (s * 1.0, -.1, z), m, .006)
        caja((.02, .2, .46), (s * .83, -.1, 1.41), m, .006) if False else None
        caja((.36, .012, .46), (s * 1.0, -.006, 1.41), m, .003)
    for x, z in ((-.9, 1.41), (-1.0, 1.41)):
        vaso(x, -.11, z, .036, .1, celeste)
    for i, x in enumerate((-.89, -.985, -1.08)):
        taza(x, -.12, 1.21, blanco if i % 2 else colores[2], s=-1)
    for i, x in enumerate((.885, .975, 1.065)):
        taza(x, -.12, 1.41, colores[i], s=1)
    for i in range(5):                                  # platos apilados
        torno([(0, 0), (.05, 0), (.082, .012), (.084, .015), (.05, .005), (0, .005)], blanco, (.965, -.11, 1.21 + i * .008), 40)
    vaso(1.08, -.1, 1.21, .034, .09, celeste)


def cosas():
    """Lo que hay en la mesada: el termo con el mate, el detergente, el escurridor y el trapo."""
    verde = material('termo', '#2f5a4a', .4, metal=.2, capa=.4)
    negro = material('plastico-negro', '#24272a', .5)
    inox = material('acero-termo', '#b9bdbf', .25, metal=.9)
    x, y = -.69, -.085
    torno([(0, 0), (.044, 0), (.046, .006), (.046, .19), (.04, .21), (.03, .222), (.03, .228)], verde, (x, y, MESADA), 40)
    torno([(.031, .222), (.033, .228), (.033, .272), (.028, .28), (0, .28)], inox, (x, y, MESADA), 40)
    tubo([(x + .044, y, MESADA + .17), (x + .08, y - .01, MESADA + .165), (x + .08, y - .01, MESADA + .06), (x + .044, y, MESADA + .055)], .007, negro)
    mate = material('mate', '#6b3f22', .45, ruido=.2, escala=30, capa=.3)
    torno([(0, 0), (.022, 0), (.036, .02), (.039, .042), (.031, .068), (.028, .07), (.026, .066), (0, .06)], mate, (x + .125, y - .03, MESADA), 36)
    torno([(.029, .064), (.0325, .066), (.0315, .078), (.028, .078)], inox, (x + .125, y - .03, MESADA), 36)
    torno([(0, .068), (.027, .066)], material('yerba', '#7b8a3a', .95, ruido=.4, escala=300), (x + .125, y - .03, MESADA), 36)
    tubo([(x + .125, y - .03, MESADA + .06), (x + .158, y - .035, MESADA + .125)], .0035, inox, suave=False)
    # detergente
    det = material('detergente', '#e2622a', .12, capa=.8)
    p = det.node_tree.nodes['Principled BSDF']
    p.inputs['Transmission Weight'].default_value = .35
    dx, dy = .4, -.06
    objeto('botella', anillos([(.02, .012, .01, 0), (.029, .018, .015, .006), (.029, .018, .015, .075), (.024, .015, .0149, .095), (.011, .011, .0109, .112), (.011, .011, .0109, .125)], det), None, (dx, dy, MESADA))
    torno([(.0125, .118), (.0125, .135), (.006, .139), (.0055, .152), (0, .152)], blanco_tapa(), (dx, dy, MESADA), 24)
    # escurridor
    ex, ey, ax, ay = .74, -.24, .2, .155
    caja((ax * 2 + .05, ay * 2 + .04, .016), (ex, ey, MESADA + .008), negro, .007)
    alambre = material('alambre', '#c4c8ca', .25, metal=.95)
    for z, k in ((.045, .97), (.12, 1.03)):
        e = [(ex + sx * (ax * k - (.03 if t else 0)), ey + sy * (ay * k - (0 if t else .03)), MESADA + z) for sx, sy, t in
             ((1, -1, 1), (1, -1, 0), (1, 1, 0), (1, 1, 1), (-1, 1, 1), (-1, 1, 0), (-1, -1, 0), (-1, -1, 1))]
        tubo(e, .0042, alambre, cerrado=True)
    for i in range(13):
        px = ex - ax * .93 + i * ax * 1.86 / 12
        for s in (-1, 1):
            tubo([(px, ey + s * ay * 1.03, MESADA + .12), (px, ey + s * ay * .97, MESADA + .045)], .0022, alambre, suave=False)
        tubo([(px, ey - ay * .97, MESADA + .045), (px, ey + ay * .97, MESADA + .045)], .0022, alambre, suave=False)
    # la asadera negra redonda, apoyada contra la pared como en casa
    torno([(0, 0), (.13, 0), (.15, .008), (.158, .022), (.153, .022), (.145, .012), (.128, .006), (0, .006)],
          material('asadera-negra', '#1d1f21', .38, metal=.4, capa=.3), (.84, -.05, MESADA + .165), 64, (math.radians(82), 0, 0))
    # el trapo amarillo
    random.seed(8)
    n, v = 40, []
    for j in range(n):
        for i in range(n):
            a, b = i / (n - 1) - .5, j / (n - 1) - .5
            z = .004 + .02 * max(0, noise.noise(Vector((a * 6, b * 5, 3))) + .25) + .006 * math.sin(a * 22 + b * 6)
            v.append((a * .19 + .015 * math.sin(b * 7), b * .1 + .012 * math.sin(a * 8), max(.002, z)))
    f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(n - 1) for i in range(n - 1)]
    t = objeto('trapo', malla('trapo', v, f, True), material('trapo', '#d8cf3f', .9, relieve=.5, escala=60), (.62, -.5, MESADA), (0, 0, -.2))
    t.modifiers.new('grosor', 'SOLIDIFY').thickness = .004


def blanco_tapa():
    return material('tapa', '#f1efe9', .4)


def jardin():
    """Lo que se ve por la ventana: árboles, pasto y el cantero con la enredadera colorada."""
    pasto(-4, 4, 1.2, 7, 60)
    mata = arbusto(verdes(('#86b244', '#a9cb5c', '#6a9c38')), cantidad=9000)
    lejos = arbusto(verdes(('#7ba548', '#94b95a', '#648f3e')), cantidad=7000, hoja=.045, centro='#4f7a30')
    for i in range(8):
        copiar(mata, (-3.2 + i * .95 + random.uniform(-.2, .2), 5.6 + random.uniform(-.3, .3), .35), random.uniform(0, 6), random.uniform(1, 1.3))
    for i in range(9):
        for k in range(2):
            copiar(lejos, (-4.4 + i * 1.1 + random.uniform(-.3, .3), 7.4 + random.uniform(-.4, .4), .8 + k * .95), random.uniform(0, 6), 1.9)
    mata.location = lejos.location = (0, 0, -60)
    tronco = madera('tronco', '#6b4a30', 2)
    for x, y, r in ((-1.35, 4.6, .09), (1.7, 5.2, .11)):
        tubo([(x, y, -.1), (x + .05, y, 1.2), (x - .03, y, 2.6)], r, tronco)
    # cantero y enredadera, detrás del vidrio esmerilado
    caja((.56, .16, .13), (.34, .2, VENTANA[2] + .02), material('cantero', '#c9bfa8', .7), .015)
    random.seed(21)
    hojas = []
    tallo = material('tallo', '#7a4b3a', .7)
    for i in range(13):
        x = random.uniform(.1, .58)
        alto, corre = random.uniform(.2, .44), random.uniform(-.13, .1)
        pts = [(x + corre * t * t + .015 * math.sin(t * 9 + i), .2 - .03 * t, VENTANA[2] + .08 + alto * math.sin(t * 1.7)) for t in (k / 8 for k in range(9))]
        tubo(pts, .0028, tallo)
        for q in pts[2:]:
            for _ in range(3):
                hojas.append((Vector(q) + Vector([random.gauss(0, .013) for _ in range(3)]), Vector((random.uniform(-1, 1), -.5, random.uniform(-.8, .4)))))
    it = iter(hojas)
    v = objeto('enredadera', _hojas_de(it, len(hojas)), material('hoja-roja', '#a3263c', .4, variar=.1, ruido=.2, transl=.3))
    return v


def _hojas_de(it, n):
    import taller
    return taller._hojas(n, lambda: next(it), .036, .013)


def escena(con_espuma=True, con_jardin=True):
    empezar(5)
    cam = camara(OJO, (0, 10, OJO[2]), FOCO)
    cam.data.shift_y = -(.5 - HORIZONTE) * 720 / 1280
    cam.data.dof.use_dof, cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = True, 1.02, 2.8
    pared_blanca()
    ventana()
    mesada()
    bacha()
    canilla()
    if con_espuma:
        espuma(-.215, -.32, .205, .172, MESADA - .045, 1700)
    estantes()
    cosas()
    adentro = set(bpy.data.objects)
    if con_jardin:
        jardin()
    luz(sol=(-.55, .8, .95), fuerza=4.2, color='#ffe6b8', cielo='#d6e6f4', ambiente=1.0)
    # otro sol sólo para el jardín: que se vea de día y no a contraluz
    afuera = bpy.data.collections.new('afuera')
    for o in set(bpy.data.objects) - adentro:
        if o.type != 'LIGHT':
            afuera.objects.link(o)
    s = bpy.data.lights.new('sol-jardin', 'SUN')
    s.energy, s.angle, s.color = 7, .05, rgb('#ffe9b0')[:3]
    o = bpy.data.objects.new('sol-jardin', s)
    o.rotation_euler = Vector((-.6, -.5, .8)).to_track_quat('Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    o.light_linking.receiver_collection = o.light_linking.blocker_collection = afuera
    for nombre, donde, giro, w, tam, col in (('techo', (0, -.9, 2.5), (0, 0, 0), 26, 1.8, (1, .93, .82)),
                                             ('atras', (.9, -2.2, 2.1), (math.radians(58), 0, math.radians(20)), 22, 1.5, (1, .9, .76))):
        a = bpy.data.lights.new(nombre, 'AREA')
        a.energy, a.size, a.color = w, tam, col
        o = bpy.data.objects.new(nombre, a)
        o.location, o.rotation_euler = donde, giro
        bpy.context.collection.objects.link(o)


if __name__ == '__main__':
    escena()
    for n, p in (('pico', PICO), ('frotar', (-.215, -.31, MESADA)), ('enjuagar', (.222, -.31, MESADA)), ('escurridor', (.765, -.24, MESADA + .05)),
                 ('hoja abierta', (VENTANA[0] + .05, .05, VENTANA[2] + .05)), ('hasta', (-.03, .05, VENTANA[3] - .05))):
        print(n, [round(k, 3) for k in en_pantalla(*p)])
    dibujar(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 160, int(sys.argv[2]) if len(sys.argv) > 2 else 150)
