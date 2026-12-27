"""Fondo del capítulo 2: la parrilla de Garincito de frente, como la ve el asador.
Uso: python3 arte/garincito/parrilla.py SALIDA.png [porcentaje] [muestras]

El encuadre respeta lo que cap2-asado.mjs apoya encima, en fracciones de pantalla: cortes sobre los hierros
(y .69 a .72), brasas (y .82 a .90), tabla (x .03 a .20, y .73 a .79) y el asador detrás de la mesada derecha (y .69).
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from taller import *  # noqa: E402,F403
from PIL import ImageFilter  # noqa: E402

OJO, FOCO, HORIZONTE = (0, -1.6, 1.925), 660, .259      # el borde de los hierros está en y = 0
PARED, PUNTA = .05, .97                                 # frente de la pared (y) y su media anchura (x)
BOCA, HOGAR, HIERROS, CAMPANA = .82, .76, .98, 1.67     # media boca, piso de ladrillos, altura de la parrilla y borde de la campana
MESADA = 1.178                                          # borde de atrás en y .69: ahí se corta el dibujo del asador
PARED_COLOR, MEZCLA = '#83402a', '#a27c5c'


def interior(hierro):
    """Boca con hollín, piso de ladrillo refractario de canto redondo y puertas bordó abajo."""
    hollin = '#4a3a30'
    pared((-BOCA - .05, .98, HOGAR), (1, 0, 0), 2 * BOCA + .1, 1.1, color=hollin, mezcla='#2a211c', pieza=(.3, .062, .15))
    for x in (-BOCA - .03, BOCA + .03):
        pared((x, PARED + .075, HOGAR), (0, 1, 0), .9, 1.1, color='#6b5040', mezcla='#3a2d25', pieza=(.3, .062, .15))
    caja((2 * BOCA, 1, .03), (0, .5, 1.9), material('tapa-humo', '#1c1714', .95), 0)
    refr = material('refractario', '#948a82', .95, variar=.13, ruido=.28, escala=5, relieve=.35)
    canto = material('canto', '#8c6555', .9, variar=.1, ruido=.25, escala=7, relieve=.3)
    w = .235
    for i in range(-5, 6):                               # canto redondo adelante y tres hileras trabadas atrás
        caja((w - .008, .2, .11), (i * w, -.05, HOGAR - .055), canto, .036)
        for k in range(4):
            caja((w - .007, .243, .06), ((i + (k % 2) / 2) * w, .175 + k * .25, HOGAR - .032), refr, .005)
    caja((2 * PUNTA, 1.1, .05), (0, .42, HOGAR - .1), material('junta-hogar', '#4b4039', .95), 0)
    caja((2 * PUNTA, .1, .7), (0, -.03, .27), madera('puerta', '#7a2f26', 2), .01)
    for s in (-1, 1):                                    # canto de la boca
        caja((.02, .13, CAMPANA - HOGAR), (s * (BOCA - .003), PARED + .067, (CAMPANA + HOGAR) / 2), material('canto-boca', '#5e4536', .9, ruido=.2), .003)
    # chapa negra de la campana
    caja((2 * BOCA + .1, .05, .27), (0, PARED - .045, CAMPANA + .132), hierro, .008)
    remache = material('remache', '#565f60', .4, metal=.6)
    for x in (-.82, -.28, .28, .82):
        torno([(0, .006), (.007, .004), (.009, 0)], remache, (x, PARED - .07, CAMPANA + .205), 12, (math.pi / 2, 0, 0))


def parrilla_de_hierros():
    """Emparrillado de varillas con marco grueso, colgado de cadenas."""
    varilla = material('varilla', '#3b3431', .42, metal=.6, ruido=.2, escala=14)
    marco = material('marco', '#4a3a32', .6, metal=.35, ruido=.35, escala=9, relieve=.3)
    ancho, fondo = 1.45, .74
    caja((ancho, .03, .06), (0, .015, HIERROS - .022), marco, .008)
    caja((ancho, .03, .045), (0, fondo, HIERROS - .02), marco, .006)
    for s in (-1, 1):
        caja((.028, fondo - .03, .04), (s * (ancho / 2 - .016), fondo / 2 + .008, HIERROS - .022), marco, .006)
    n = 31
    for i in range(n):
        x = -ancho / 2 + ancho * (i + 1) / (n + 1)
        tubo([(x, .02, HIERROS), (x, fondo, HIERROS)], .0085, varilla, suave=False)
    # poste y cadenas de los costados, como los que la suben y la bajan
    for s in (-1, 1):
        caja((.035, .035, 1.1), (s * .765, .8, HOGAR + .55), marco, .004)
        a, b = Vector((s * .69, fondo - .03, HIERROS + .01)), Vector((s * .735, .78, 1.8))
        k = int((b - a).length / .03)
        for i in range(k):
            p = a.lerp(b, i / k)
            bpy.ops.mesh.primitive_torus_add(major_radius=.013, minor_radius=.0036, major_segments=14, minor_segments=6, location=p,
                                             rotation=(math.pi / 2, 0, (i % 2) * math.pi / 2))
            o = bpy.context.object
            o.scale = (.8, 1.45, 1)
            o.data.shade_smooth()
            o.data.materials.append(material('cadena', '#6d625a', .45, metal=.5))


def fuego():
    """Cama de brasas repartida debajo de los hierros."""
    carbon = material('carbon', '#2a211e', .9, variar=.35, ruido=.3, escala=14, relieve=.6)
    ceniza = material('ceniza', '#6f645d', .95, variar=.15, ruido=.2, escala=20)
    brasa = material('brasa', '#231a18', .9, relieve=.5, escala=12)
    n, l = brasa.node_tree.nodes, brasa.node_tree.links           # carbón oscuro, encendido en las grietas
    c, r, q = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeValToRGB'), n.new('ShaderNodeTexCoord')
    c.inputs['Scale'].default_value, c.inputs['Detail'].default_value = 1.7, 3
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .47, .66
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (0, 0, 0, 1), rgb('#ff5a08')
    m = r.color_ramp.elements.new(.56)
    m.color = rgb('#d62a04')
    l.new(q.outputs['Object'], c.inputs['Vector'])
    l.new(c.outputs[0], r.inputs[0])
    l.new(r.outputs[0], n['Principled BSDF'].inputs['Emission Color'])
    n['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5
    caja((1.24, .56, .02), (0, .44, HOGAR + .004), material('resplandor', '#ff4306', .8, ruido=.7, escala=8, luz=1.1), .01)
    formas = []
    for k in range(6):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
        o = bpy.context.object
        for v in o.data.vertices:
            v.co *= random.uniform(.78, 1.12)
        o.data.materials.append(carbon)
        formas.append(o.data)
        bpy.data.objects.remove(o)
    for _ in range(560):
        x, y = random.uniform(-.7, .7), .1 + .64 * random.random()
        if abs(x) > .7 - .12 * random.random():
            continue
        t = random.uniform(.022, .042)
        o = objeto('brasa', random.choice(formas), random.choices((carbon, ceniza, brasa), (3, .15, 6))[0],
                   (x, y, HOGAR + .012 + t * .5 + random.uniform(0, .022)), [random.uniform(0, 3) for _ in range(3)],
                   (t * 1.25, t, t * .8))
    for x in (-.4, 0, .4):
        l = bpy.data.lights.new('brasas', 'AREA')
        l.energy, l.color, l.size = 4, (1, .42, .08), .5
        o = bpy.data.objects.new('brasas', l)
        o.location, o.rotation_euler = (x, .4, HOGAR + .09), (math.pi, 0, 0)
        o.visible_camera = False
        bpy.context.collection.objects.link(o)


def frente(hierro):
    """Pared de ladrillo con pocos carteles y el volante que sube la parrilla."""
    pared((-PUNTA, PARED + .03, 0), (1, 0, 0), 2 * PUNTA, 3, color=PARED_COLOR, mezcla=MEZCLA, huecos=[(PUNTA - BOCA, PUNTA + BOCA, 0, CAMPANA + .02)])
    for s in (-1, 1):
        pared((s * (PUNTA - .03), PARED + .06, 0), (0, 1, 0), 1, 3, color=PARED_COLOR, mezcla=MEZCLA)
    c = carteles()
    z = 2.11            # el centro queda libre: ahí va el título del nivel
    for nombre, x, e in (('asados', -.73, .8), ('ruta', .1, .82), ('brasas', .46, .8)):
        ruta, w, h = c[nombre]
        plancha(ruta, w * e, h * e, (x, PARED - .03, z))
    cx, cy, r = .78, PARED - .07, .125
    tubo([(cx + r * math.cos(t), cy, z + r * math.sin(t)) for t in (k * math.pi / 14 for k in range(28))], .0095, hierro, cerrado=True)
    for t in (.6, 2.7, 4.8):
        tubo([(cx + q * r * math.cos(t + g), cy + .004, z + q * r * math.sin(t + g)) for q, g in ((0, 0), (.33, .55), (.66, .5), (1, 0))], .008, hierro)
    tubo([(cx, PARED + .02, z), (cx, cy - .012, z)], .02, hierro)
    tubo([(cx + .03, cy, z - r + .004), (cx + .03, cy - .07, z - r + .004)], .016, hierro)


def mesadas():
    """A la derecha la mesada de granito; a la izquierda la de madera, con la tabla para servir."""
    granito = material('granito', '#8d9196', .35, capa=.35)
    n, l = granito.node_tree.nodes, granito.node_tree.links
    c, t, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexVoronoi'), n.new('ShaderNodeValToRGB')
    t.inputs['Scale'].default_value = 130
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = rgb('#5d6267'), rgb('#c3c4c2')
    l.new(c.outputs['Object'], t.inputs['Vector'])
    l.new(t.outputs['Color'], r.inputs[0])
    l.new(r.outputs[0], n['Principled BSDF'].inputs['Base Color'])
    y0, y1 = -.4, 0
    for s, dentro, mat in ((1, .8, granito), (-1, .7, madera('mesada', '#80502b', 0))):
        caja((1.8, y1 - y0, .05), (s * (dentro + .9), (y0 + y1) / 2, MESADA - .025), mat, .012)
        a = dentro + .02
        pared((a if s > 0 else -a - 1.8, y0 + .06, 0), (1, 0, 0), 1.8, 1.11, color=PARED_COLOR, mezcla=MEZCLA)
        pared((s * (a + .04), y0 + .1, 0), (0, 1, 0), .3, 1.11, color=PARED_COLOR, mezcla=MEZCLA)
    # tabla de servir con canaleta
    roble = madera('tabla', '#c98a4b', 0)
    x, y = -1.06, -.21
    caja((.46, .24, .028), (x, y, MESADA + .015), roble, .012)
    borde = [(x + sx * .2, y + sy * .09, MESADA + .0295) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    tubo(borde, .004, madera('canaleta', '#8d5526', 0), cerrado=True, suave=False)
    # asadera negra
    negro = material('asadera', '#202226', .35, metal=.3, capa=.3)
    caja((.4, .23, .03), (1.33, -.2, MESADA + .016), negro, .012)
    caja((.35, .18, .004), (1.33, -.2, MESADA + .032), material('asadera-fondo', '#15161a', .5), .001)


def costados():
    """A la izquierda el ventanal blanco de la casa; a la derecha el poste, el murete con macetas y el jardín."""
    y = .62
    im = Image.new('RGB', (480, 640), '#dfe3da')
    d = ImageDraw.Draw(im)
    for k in range(640):
        d.line((0, k, 480, k), (176 - k // 9, 196 - k // 9, 186 - k // 8))
    d.rectangle((60, 0, 150, 640), '#d9d8cc')
    d.rectangle((300, 60, 480, 420), '#64894c')
    d.polygon([(0, 420), (480, 150), (480, 230), (0, 520)], '#cfd8d2')
    im.filter(ImageFilter.GaussianBlur(26)).save(TMP / 'ventanal.png')
    plancha(TMP / 'ventanal.png', 1.8, 2.4, (-1.9, y + .06, 1.3), rug=.08, luz=.1)
    blanco = material('revoque', '#efe8d8', .85, ruido=.05, escala=12, relieve=.3)
    for x in (-1.04, -1.44, -2.5):
        caja((.075, .07, 2.6), (x, y, 1.3), blanco, .01)
    for z, h in ((1.02, .1), (2.02, .07), (2.5, .16)):
        caja((1.7, .08, h), (-1.85, y - .005, z), blanco, .01)
    # la fuente de madera con huecos, colgada como en casa
    fx, fz, y = -.985, 1.53, PARED + .035
    clara, hueco = madera('fuente', '#74451f', 2), material('hueco', '#3a2314', .75, ruido=.15)
    contorno = [(.108 * math.copysign(abs(math.cos(a)) ** .5, math.cos(a)), .225 * math.copysign(abs(math.sin(a)) ** .5, math.sin(a)))
                for a in (k * math.pi / 24 for k in range(48))]
    n = len(contorno)
    v = [(a, -.03, b) for a, b in contorno] + [(a, .03, b) for a, b in contorno]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    biselar(objeto('fuente', malla('fuente', v, f), clara, (fx, y - .08, fz)), .012, 3)
    for a in (-.047, .047):
        for b in (-.09, .09):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.04, location=(fx + a, y - .11, fz + b))
            o = bpy.context.object
            o.scale = (.95, .08, 1.75)
            o.data.shade_smooth()
            o.data.materials.append(hueco)
            tubo([(fx + a + .039 * math.cos(q), y - .113, fz + b + .071 * math.sin(q)) for q in (k * math.pi / 12 for k in range(24))],
                 .005, clara, cerrado=True)
    # jardín
    pasto(1., 9, .6, 9, 90)
    mata = arbusto(verdes())
    lejos = arbusto(verdes(('#6d9142', '#7fa34e', '#5d8138')), cantidad=9000, hoja=.036, centro='#446a2c')
    for px, py, s in ((1.7, 3.4, 1.2), (2.7, 3.2, 1.35), (3.8, 3.6, 1.5), (4.9, 3.8, 1.5)):
        copiar(mata, (px, py, .42 * s), random.uniform(0, 6), s)
    for i in range(9):
        for k in range(3):
            copiar(lejos, (1.0 + i * 1.05 + random.uniform(-.2, .2), 8 + random.uniform(-.3, .3), .7 + k * 1.05), random.uniform(0, 6), 1.8)
    mata.location = lejos.location = (0, 0, -60)
    poste = madera('poste', '#7c4a22', 2)
    caja((.13, .13, 2.6), (2.02, .95, 1.3), poste, .012)
    viga = madera('viga-oscura', '#5b371f', 1)
    caja((.14, 6, .22), (2.02, .5, 2.62), viga, .012)
    # techo de tablas que baja hacia el jardín
    tabla = madera('tablas', '#c67a38', 1)
    for i in range(12):
        caja((.11, 3, .025), (.95 + i * .115, 1.6, 2.98 - i * .02), tabla, .004, (0, .17, 0))


def escena():
    empezar(11)
    cam = camara(OJO, (0, 10, OJO[2]), FOCO)
    cam.data.shift_y = -(.5 - HORIZONTE) * 720 / 1280
    hierro = material('chapa', '#2d3335', .5, metal=.3, ruido=.12, escala=7)
    interior(hierro)
    parrilla_de_hierros()
    fuego()
    frente(hierro)
    mesadas()
    costados()
    luz(sol=(.75, -.55, .8), fuerza=4.4, color='#ffe2ae', cielo='#dfe8f0', ambiente=1.1)
    relleno = bpy.data.lights.new('relleno', 'AREA')
    relleno.energy, relleno.size, relleno.color = 60, 2.4, (1, .88, .7)
    r = bpy.data.objects.new('relleno', relleno)
    r.location, r.rotation_euler = (.4, -2.6, 2.7), (math.radians(62), 0, 0)
    bpy.context.collection.objects.link(r)


if __name__ == '__main__':
    escena()
    dibujar(sys.argv[1], int(sys.argv[3]) if len(sys.argv) > 3 else 160, int(sys.argv[2]) if len(sys.argv) > 2 else 150,
            'AgX - Medium High Contrast')
