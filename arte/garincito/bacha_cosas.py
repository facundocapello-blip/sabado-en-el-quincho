"""Lo que se mueve en el capítulo 6, dibujado dentro de la misma cocina: vajilla sucia, limpia y con espuma, manos y espuma.
Uso: python3 arte/garincito/bacha_cosas.py CARPETA [muestras] [nombres,separados,por,coma]

Cada pieza sale en tres lugares: de frente (la que se lava), en la pila de la mesada y en el escurridor. Al lado de los PNG
queda medidas.json: el recuadro de cada dibujo en fracciones de pantalla, para que el juego lo apoye en su lugar exacto.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from taller import *  # noqa: E402,F403
from mathutils import noise  # noqa: E402
from PIL import ImageFilter  # noqa: E402
import bacha  # noqa: E402
from bacha import FOCO, HORIZONTE, MESADA, OJO, escena  # noqa: E402

LAVAR, CERCA = (.38, .715), .75                          # centro de la pieza en pantalla y distancia al ojo
FRENTE = (math.radians(78), 0, 0)


def lugar(nx, ny, d=CERCA):
    return Vector(((nx - .5) * 1280 * d / FOCO, OJO[1] + d, OJO[2] - (ny - HORIZONTE) * 720 * d / FOCO))


# ---------- materiales

def manchado(nombre, base, tonos, tapa=.94, escala=14., rug=.25, semilla=0., radio=.09, brillo=.6, veta=None):
    """Material con restos de comida encima: tonos es [(color, cuánto cubre)]; adentro de radio hay más que en el borde."""
    m = material(nombre, base, rug, capa=brillo)
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n['Principled BSDF']
    co = n.new('ShaderNodeTexCoord')
    color = p.inputs['Base Color'].links[0].from_socket
    if veta:                                              # tabla de madera
        mp, w = n.new('ShaderNodeMapping'), n.new('ShaderNodeTexNoise')
        mp.inputs['Scale'].default_value = (3, 45, 45)
        l.new(co.outputs['Object'], mp.inputs[0])
        l.new(mp.outputs[0], w.inputs['Vector'])
        w.inputs['Detail'].default_value = 5
        r = n.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = rgb(veta), rgb(base)
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .32, .62
        l.new(w.outputs[0], r.inputs[0])
        color = r.outputs[0]
    lejos = n.new('ShaderNodeVectorMath')
    lejos.operation = 'LENGTH'
    l.new(co.outputs['Object'], lejos.inputs[0])
    borde = n.new('ShaderNodeMapRange')
    borde.inputs['From Min'].default_value, borde.inputs['From Max'].default_value = radio * .55, radio * 1.15
    borde.inputs['To Min'].default_value, borde.inputs['To Max'].default_value = .1, -.32
    l.new(lejos.outputs['Value'], borde.inputs[0])
    alto = None
    for i, (tono, cubre) in enumerate(tonos):
        t = n.new('ShaderNodeTexNoise')
        t.noise_dimensions = '4D'
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value, t.inputs['W'].default_value = escala * (1 + i * .5), 3, semilla + i * 7.3
        t.inputs['Distortion'].default_value = .6
        l.new(co.outputs['Object'], t.inputs['Vector'])
        s = n.new('ShaderNodeMath')
        l.new(t.outputs[0], s.inputs[0])
        l.new(borde.outputs[0], s.inputs[1])
        f = n.new('ShaderNodeMapRange')
        f.interpolation_type = 'SMOOTHSTEP'
        f.inputs['From Min'].default_value, f.inputs['From Max'].default_value = 1 - cubre, 1 - cubre + .1
        f.inputs['To Max'].default_value = tapa
        l.new(s.outputs[0], f.inputs[0])
        x = n.new('ShaderNodeMix')
        x.data_type = 'RGBA'
        l.new(f.outputs[0], x.inputs[0])
        l.new(color, x.inputs[6])
        x.inputs[7].default_value = rgb(tono)
        color, alto = x.outputs[2], f.outputs[0] if alto is None else alto
    l.new(color, p.inputs['Base Color'])
    if alto is not None:
        b = n.new('ShaderNodeBump')
        b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .5, .003
        l.new(alto, b.inputs['Height'])
        l.new(b.outputs[0], p.inputs['Normal'])
    return m


def restos(forma, cosas, semilla):
    """Pedacitos apoyados sobre la pieza: cosas es [(color, cantidad, tamaño)]; forma() da (x, y)."""
    random.seed(semilla)
    s = []
    for color, cuantos, tam in cosas:
        m = material('resto' + color, color, .5, variar=.15, capa=.4)
        for _ in range(cuantos):
            x, y = forma()
            q = tam * random.uniform(.6, 1.3)
            o = caja((q * 1.7, q, q * .45), (x, y, altura(x, y) + q * .15), m, q * .15, (random.gauss(0, .3), random.gauss(0, .3), random.uniform(0, 6)))
            s.append(o)
    return s


def altura(x, y):
    """Altura de la pieza en (x, y), con la pieza acostada en el origen."""
    ok, p, *_ = bpy.context.scene.ray_cast(bpy.context.view_layer.depsgraph, (x, y, .3), (0, 0, -1), distance=.5)
    return p.z if ok else 0


def disco(r, k=1.):
    def f():
        a, q = random.uniform(0, 6.3), r * math.sqrt(random.random())
        return q * math.cos(a) * k, q * math.sin(a)
    return f


# ---------- vajilla: acostada en el origen, con la cara hacia arriba

LOZA = [(0, .003), (.058, .003), (.066, .006), (.078, .0125), (.1, .0165), (.1055, .0172), (.1065, .0155), (.1, .0125), (.078, .008), (.066, 0), (0, 0)]


def plato(cual, sucio):
    if not sucio:
        m = material('loza-plato', '#f4f1ea', .16, capa=.8)
    elif cual == 'chimi':
        m = manchado('plato-chimi', '#f1ede2', [('#8b8a2e', .56), ('#5a6b1f', .47), ('#a3401f', .36)], escala=17, semilla=2, radio=.088)
    else:
        m = manchado('plato-graso', '#f1ede2', [('#c98a35', .6), ('#7a3d17', .47), ('#4a1f0f', .36)], escala=11, semilla=9, radio=.09)
    s = [torno(LOZA, m, pasos=72)]
    linea = material('filete', '#3f7f8c', .25, capa=.7)
    s.append(torno([(.0935, .0157), (.0945, .0163), (.0965, .0166), (.0975, .0168)], linea, pasos=72))
    if sucio:
        bpy.context.view_layer.update()
        s += restos(disco(.075), [('#4f7320', 46, .004), ('#b5301a', 16, .0035), ('#e8dfc0', 10, .003)] if cual == 'chimi'
                    else [('#6a3a1c', 9, .006), ('#d9a860', 12, .004)], 4)
    return s


def fuente(sucio):
    base = '#5f9ea0'
    m = manchado('fuente-sucia', '#eae6da', [('#a9b04a', .52), ('#c8552a', .38)], escala=13, semilla=5, radio=.11) if sucio \
        else material('fuente-limpia', '#f3efe5', .16, capa=.8)
    k = 1.38
    s = [torno([(0, .006), (.05, .006), (.075, .02), (.092, .048), (.0965, .056), (.1005, .058), (.1025, .055), (.099, .044), (.08, .012), (.052, 0), (0, 0)],
               m, pasos=80, escala=(k, 1, 1))]
    s.append(torno([(.0965, .0565), (.1005, .0588), (.1028, .0555)], material('filete-fuente', base, .22, capa=.8), pasos=80, escala=(k, 1, 1)))
    if sucio:
        bpy.context.view_layer.update()
        random.seed(12)
        hoja = [material('lechuga' + c, c, .4, variar=.1, transl=.25) for c in ('#8fbf45', '#6fa335')]
        for i in range(9):                                # hojitas de lechuga pegadas
            x, y = disco(.066, 1.3)()
            v, n = [], 14
            t = random.uniform(.013, .024)
            for a in range(n):
                q = 2 * math.pi * a / n
                rr = t * (1 + .22 * math.sin(q * 5 + i))
                v.append((rr * math.cos(q), rr * .7 * math.sin(q), .003 + .0045 * math.sin(q * 3 + i)))
            v.append((0, 0, .001))
            o = objeto('lechuga', malla('lechuga', v, [(a, (a + 1) % n, n) for a in range(n)], True), hoja[i % 2], (x, y, altura(x, y) + .001), (0, 0, random.uniform(0, 6)))
            s.append(o)
        s += restos(disco(.07, 1.3), [('#d8432a', 9, .008), ('#f3ead0', 12, .0035)], 6)
    return s


def vaso(sucio):
    """Vaso alto de trago: acostado, con la boca hacia +y."""
    vidrio = bpy.data.materials.get('vidrio') or bpy.data.materials.new('vidrio')
    if not vidrio.use_nodes or 'capa-vidrio' not in vidrio.node_tree.nodes:
        vidrio.use_nodes = True
        n, l = vidrio.node_tree.nodes, vidrio.node_tree.links
        p = n['Principled BSDF']
        p.inputs['Base Color'].default_value, p.inputs['Roughness'].default_value, p.inputs['Coat Weight'].default_value = rgb('#d3e6ea'), .06, 1
        w, r = n.new('ShaderNodeLayerWeight'), n.new('ShaderNodeMapRange')
        w.name = 'capa-vidrio'
        w.inputs[0].default_value = .35
        r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = .2, .95
        l.new(w.outputs['Facing'], r.inputs[0])
        l.new(r.outputs[0], p.inputs['Alpha'])
    g = (-math.pi / 2, 0, 0)
    d = (0, -.1, 0)
    s = [torno([(0, .0), (.036, .0), (.039, .004), (.05, .198), (.0495, .2), (.0475, .198), (.037, .014), (0, .012)], vidrio, d, 64, g)]
    if sucio:
        fer = manchado('fernet', '#2a120a', [('#5a2c16', .5)], escala=20, semilla=3, radio=.2, rug=.2)
        s.append(torno([(.0398, .012), (.0422, .054)], fer, d, 48, g))
        esp = material('espuma-fernet', '#b98a5c', .6, ruido=.25, escala=70, relieve=.4)
        s.append(torno([(.0423, .053), (.0431, .064), (.0425, .066)], esp, d, 48, g))
        random.seed(3)
        chorreado = material('chorreado', '#6b3a1d', .35, capa=.5)
        for i in range(44):                               # el rastro de espuma en las paredes
            a, z = random.uniform(math.pi * 1.02, math.pi * 1.98), random.uniform(.07, .185)
            q = random.uniform(.0015, .004)
            r = .0394 + (z - .004) / .194 * .011
            bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=14, ring_count=8, location=(r * math.cos(a), -.1 + z, -r * math.sin(a)))
            o = bpy.context.object
            o.scale, o.rotation_euler = (q, q * random.uniform(1, 3), .0009), (0, math.pi / 2 - (2 * math.pi - a), 0)
            o.data.shade_smooth()
            o.data.materials.append(chorreado if i % 3 else esp)
            s.append(o)
    return s


def tabla(sucio):
    largo, ancho = .27, .185
    m = manchado('tabla-sucia', '#b98650', [('#6b3517', .6), ('#4a1a0e', .5), ('#3a130a', .42)], tapa=.62, escala=16, semilla=4, radio=.15, rug=.36, brillo=.35, veta='#8a5a2d') if sucio \
        else manchado('tabla-limpia', '#dba768', [], rug=.42, brillo=.25, veta='#b57d43')
    s = [caja((largo, ancho, .02), (0, 0, .01), m, .009)]
    canal = material('canaleta-oscura', '#4a2414' if sucio else '#9a6636', .5, capa=.4 if sucio else .1)
    a, b, r = largo / 2 - .02, ancho / 2 - .02, .012
    pts = [(sx * (a - (r if t else 0)), sy * (b - (0 if t else r)), .0195) for sx, sy, t in
           ((1, -1, 1), (1, -1, 0), (1, 1, 0), (1, 1, 1), (-1, 1, 1), (-1, 1, 0), (-1, -1, 0), (-1, -1, 1))]
    s.append(tubo(pts, .0028, canal, cerrado=True))
    if sucio:
        bpy.context.view_layer.update()

        def rect():
            return random.uniform(-.1, .1), random.uniform(-.06, .06)
        s += restos(rect, [('#7a3518', 11, .008), ('#e6c795', 9, .004), ('#5f8428', 9, .003)], 8)
    return s


def espumar(forma, cuantas, semilla=1):
    """Espuma de lavar repartida sobre la cara de la pieza."""
    random.seed(semilla)
    m = bpy.data.materials.get('espuma')
    bpy.context.view_layer.update()
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=14, ring_count=9, location=(0, 0, -50))
    base = bpy.context.object
    base.data.shade_smooth()
    base.data.materials.append(m)
    puntos = []
    for _ in range(cuantas):
        x, y = forma()
        v = noise.noise(Vector((x * 26 + semilla, y * 26, 1)))
        if v < -.12 and random.random() < .85:
            continue
        ok, p, *_ = bpy.context.scene.ray_cast(bpy.context.view_layer.depsgraph, (x, y, .3), (0, 0, -1), distance=.5)
        if ok:
            puntos.append((x, y, p.z, random.choice((.0025, .0035, .0045, .006, .008)) * (1.15 + max(0, v))))
    s = [base]
    for x, y, z, t in puntos:
        o = base.copy()
        bpy.context.collection.objects.link(o)
        o.location, o.scale = (x, y, z + t * .35), (t, t, t * .85)
        s.append(o)
    bpy.data.objects.remove(s.pop(0))
    return bacha.cremar(s, m, .0019, .22)


def caja_forma(a, b):
    return lambda: (random.uniform(-a, a), random.uniform(-b, b))


PIEZAS = {
    'plato_chimi': (lambda s: plato('chimi', s), disco(.099)),
    'plato_graso': (lambda s: plato('graso', s), disco(.099)),
    'fuente': (fuente, disco(.092, 1.38)),
    'vaso': (vaso, caja_forma(.038, .094)),
    'tabla': (tabla, caja_forma(.128, .086)),
}
R = math.radians
PILA = {                                                  # donde esperan, apoyadas en la mesada
    'plato_chimi': ((-.6, -.45, MESADA + .018), (0, 0, .4)),
    'plato_graso': ((-.6, -.45, MESADA), (0, 0, 1.4)),
    'fuente': ((-.79, -.235, MESADA), (0, 0, .12)),
    'vaso': ((-.575, -.27, MESADA + .1), (R(90), 0, .2)),
    'tabla': ((-.93, -.052, MESADA + .093), (R(80), 0, 0)),
}
SECO = {                                                  # donde quedan en el escurridor
    'tabla': ((.755, -.105, MESADA + .185), (R(80), R(90), 0)),
    'plato_chimi': ((.625, -.16, MESADA + .152), (R(74), 0, R(16))),
    'plato_graso': ((.735, -.2, MESADA + .15), (R(72), 0, R(12))),
    'fuente': ((.835, -.27, MESADA + .135), (R(62), 0, R(-8))),
    'vaso': ((.61, -.315, MESADA + .15), (R(-84), 0, R(30))),
}


# ---------- las manos, con guantes de goma

def capsula(a, b, r0, r1, n=7):
    a, b = Vector(a), Vector(b)
    s = []
    for i in range(n):
        t = i / (n - 1)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r0 + (r1 - r0) * t, segments=16, ring_count=10, location=a.lerp(b, t))
        s.append(bpy.context.object)
    return s


def ovalo(donde, escala, giro=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=24, ring_count=16, location=donde)
    o = bpy.context.object
    o.scale, o.rotation_euler = escala, giro
    return o


def guante(partes, muneca, codo):
    goma = material('guante', '#2fa7a5', .34, capa=.45, relieve=.08, escala=20)
    p = goma.node_tree.nodes['Principled BSDF']
    p.inputs['Subsurface Weight'].default_value, p.inputs['Subsurface Radius'].default_value = .15, (.01, .02, .02)
    m, c = Vector(muneca), Vector(codo)
    d = (c - m).normalized()
    largo = .1
    partes += capsula(m, m + d * largo, .0265, .034, 12)
    s = [esculpir(partes, goma, .0026)]
    q = d.to_track_quat('Z', 'Y').to_euler()
    s.append(torno([(.031, 0), (.0375, .002), (.041, .02), (.0395, .024), (.036, .022), (.033, .01)], goma, m + d * (largo - .004), 40, q))
    piel = material('piel', '#d79a72', .5, ruido=.04, escala=8, capa=.1)
    pp = piel.node_tree.nodes['Principled BSDF']
    pp.inputs['Subsurface Weight'].default_value, pp.inputs['Subsurface Radius'].default_value = .25, (.02, .008, .004)
    s.append(torno([(0, 0), (.031, 0), (.0335, .12), (.041, .3), (.045, .55), (0, .55)], piel, m + d * largo, 40, q))
    return s


def mano_que_agarra():
    """La izquierda: agarra el borde izquierdo de la pieza (en x = 0) con el pulgar adelante y los dedos atrás."""
    p = [ovalo((-.016, .004, -.034), (.032, .02, .046), (0, .3, 0)), ovalo((.002, -.013, -.032), (.023, .017, .034), (0, .4, 0))]
    p += capsula((0, -.016, -.024), (.02, -.024, .002), .0165, .0145)
    p += capsula((.02, -.024, .002), (.037, -.018, .018), .0145, .0125)
    for z, l in ((.006, .046), (-.01, .05), (-.026, .046), (-.042, .04)):
        p += capsula((-.022, .006, z - .006), (-.012, .024, z), .0112, .0108)
        p += capsula((-.012, .024, z), (l - .01, .024, z + .002), .0108, .009)
    s = guante(p, (-.026, -.002, -.084), (-.1, -.06, -.5))
    t = caja((.3, .004, .5), (.135, .006, 0), None, 0)       # la pieza tapa los dedos que van por atrás
    t.is_holdout = True
    return [*s, t]


def mano_con_esponja():
    """La derecha, de dorso: aprieta la esponja contra la pieza."""
    am = material('esponja', '#f2c230', .9, ruido=.12, escala=60, relieve=1.)
    ve = material('fibra', '#3f8a3c', .95, ruido=.3, escala=160, relieve=1.)
    s = [caja((.128, .03, .086), (0, -.022, .02), am, .009), caja((.128, .01, .086), (0, -.004, .02), ve, .003)]
    p = [ovalo((.008, -.056, -.04), (.04, .018, .036)), ovalo((-.02, -.054, -.034), (.02, .016, .024), (0, -.5, 0))]
    for i, (x, alto) in enumerate(((-.024, .034), (-.002, .042), (.02, .038), (.041, .026))):
        x2 = x * 1.12
        p += capsula((x, -.058, -.018), (x2, -.057, alto - .018), .0104, .0102)
        p += capsula((x2, -.057, alto - .018), (x2, -.044, alto + .002), .0102, .009)
    p += capsula((-.026, -.056, -.04), (-.05, -.054, -.018), .0125, .0112)
    p += capsula((-.05, -.054, -.018), (-.06, -.044, .004), .0112, .0098)
    s += guante(p, (.014, -.056, -.082), (.1, -.12, -.5))
    bpy.context.view_layer.update()
    random.seed(5)
    blanca = bpy.data.materials['espuma']
    for _ in range(90):                                   # espuma que se escapa por los costados
        a = random.uniform(0, 6.3)
        x, z = .066 * max(-1, min(1, 1.35 * math.cos(a))), .02 + .045 * max(-1, min(1, 1.35 * math.sin(a)))
        t = random.uniform(.002, .0062)
        o = ovalo((x + random.gauss(0, .003), -.006 + random.gauss(0, .005), z + random.gauss(0, .003)), (t, t, t))
        o.data.shade_smooth()
        o.data.materials.append(blanca)
        s.append(o)
    return s


def borde_de_espuma():
    """La espuma que queda por delante de la pieza y la asienta en la bacha."""
    random.seed(17)
    m, s = bpy.data.materials['espuma'], []
    base = ovalo((0, 0, -9), (1, 1, 1))
    base.data.shade_smooth()
    base.data.materials.append(m)
    for _ in range(620):
        x = random.uniform(-1, 1)
        alto = (1 - x * x) ** .5 * (.62 + .38 * noise.noise(Vector((x * 5, 3, 1)))) + .1
        z = random.uniform(-.5, 1) * alto * .036
        t = random.choice((.004, .006, .008, .011)) * random.uniform(.8, 1.25) * (1 - .45 * abs(x))
        o = base.copy()
        bpy.context.collection.objects.link(o)
        o.location, o.scale = (x * .155, random.uniform(-.02, .02) - z * .3, z), (t,) * 3
        s.append(o)
    bpy.data.objects.remove(base)
    return bacha.cremar(s, m, .0022)


# ---------- dibujar

def recuadro(nx, ny, w, h):
    e = bpy.context.scene.render
    e.use_border = e.use_crop_to_border = True
    e.border_min_x, e.border_max_x = max(0, nx - w / 2), min(1, nx + w / 2)
    e.border_max_y, e.border_min_y = 1 - max(0, ny - h / 2), 1 - min(1, ny + h / 2)
    return e.border_min_x, 1 - e.border_max_y


def sacar(carpeta, nombre, hacer, donde, giro, cuadro, muestras, ancla=None, escala=200, vacia=None):
    antes = set(bpy.data.objects)
    hacer()
    nuevos = [o for o in bpy.data.objects if o not in antes]
    g = agrupar(nuevos)
    g.location, g.rotation_euler = donde, giro
    x0, y0 = recuadro(*cuadro)
    ruta = carpeta / f'{nombre}.png'
    dibujar(ruta, muestras, escala)
    im = Image.open(ruta)
    if vacia:
        base = np.asarray(Image.open(vacia).crop((round(x0 * 2560), round(y0 * 1440), round(x0 * 2560) + im.width, round(y0 * 1440) + im.height))).astype(np.float32)
        v = np.asarray(im).astype(np.float32)
        quieta = base[..., 3] / 255
        sola = np.where(quieta > .75, 0, np.clip((v[..., 3] / 255 - quieta) / np.maximum(1 - quieta, .05) - .04, 0, 1)) * 255
        sombra = v[..., :3].max(2) < 14
        # la sombra se limpia de rayitas sueltas; pegado a la pieza queda como salió
        solo = Image.fromarray(np.where(sombra, sola, 0).astype(np.uint8))
        limpia = np.asarray(solo.filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32)
        cuerpo = Image.fromarray((~sombra & (v[..., 3] > 6)).astype(np.uint8) * 255)
        cerca = np.asarray(cuerpo.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(17))) > 0
        pegada = np.asarray(solo.filter(ImageFilter.MedianFilter(5))).astype(np.float32)
        v[..., 3] = np.where(sombra, np.where(cerca, np.minimum(sola, pegada), limpia), v[..., 3])
        im = Image.fromarray(v.astype(np.uint8), 'RGBA')
    a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
    im.crop(a).save(ruta)
    W, H = 1280 * escala / 100, 720 * escala / 100
    x, y = x0 + a[0] / W, y0 + a[1] / H
    if ancla:
        x, y = x - ancla[0], y - ancla[1]
    for o in [o for o in bpy.data.objects if o not in antes]:
        bpy.data.objects.remove(o)
    return [round(v, 5) for v in (x, y, (a[2] - a[0]) / W, (a[3] - a[1]) / H)]


if __name__ == '__main__':
    carpeta = Path(sys.argv[1])
    carpeta.mkdir(parents=True, exist_ok=True)
    muestras = int(sys.argv[2]) if len(sys.argv) > 2 else 96
    pedidos = sys.argv[3].split(',') if len(sys.argv) > 3 else None
    quiero = lambda n: pedidos is None or any(n.startswith(p) for p in pedidos)
    escena(con_jardin=False)
    bpy.context.scene.camera.data.dof.use_dof = False
    e = bpy.context.scene.render
    e.film_transparent, e.use_persistent_data = True, True
    e.image_settings.color_mode = 'RGBA'
    fondo = [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE')]

    def modo(apoyado):
        """Apoyado: la cocina tapa lo que tenga adelante y la mesada recibe la sombra. Si no, sólo ilumina."""
        for o in fondo:
            mats = {m.name for m in o.data.materials if m}
            piso = apoyado and mats & {'granito', 'plastico-negro'}
            o.visible_camera = apoyado
            o.is_shadow_catcher, o.is_holdout = bool(piso), bool(apoyado and not piso)

    medidas = {}
    c = (*LAVAR, .3, .5)
    modo(False)
    for n, (hacer, forma) in PIEZAS.items():
        for cual, f in (('sucio', lambda: hacer(True)), ('limpio', lambda: hacer(False)), ('espuma', lambda: (hacer(False), espumar(forma, 900)))):
            if quiero(f'{n}_{cual}'):
                medidas[f'{n}_{cual}'] = sacar(carpeta, f'{n}_{cual}', f, lugar(*LAVAR), FRENTE, c, muestras, LAVAR)
    if quiero('mano_agarra'):
        medidas['mano_agarra'] = sacar(carpeta, 'mano_agarra', mano_que_agarra, lugar(.4, .3, .73), (0, 0, 0), (.36, .5, .4, 1), muestras, (.4, .3))
    if quiero('mano_esponja'):
        medidas['mano_esponja'] = sacar(carpeta, 'mano_esponja', mano_con_esponja, lugar(.45, .3, .72), (0, 0, 0), (.5, .5, .4, 1), muestras, (.45, .3))
    if quiero('espuma_borde'):
        medidas['espuma_borde'] = sacar(carpeta, 'espuma_borde', borde_de_espuma, lugar(.38, .85, .72), (0, 0, 0), (.38, .85, .4, .25), muestras, (.38, .85))
    modo(True)
    vacia = carpeta / 'mesada-vacia.png'
    if quiero('mesada') or not vacia.exists():
        e.use_border = False
        dibujar(vacia, muestras, 200)
    for sufijo, sitios, sucio in (('pila', PILA, True), ('seco', SECO, False)):
        for n, (donde, giro) in sitios.items():
            if quiero(f'{n}_{sufijo}'):
                q = bacha.en_pantalla(*donde)
                medidas[f'{n}_{sufijo}'] = sacar(carpeta, f'{n}_{sufijo}', lambda: PIEZAS[n][0](sucio), donde, giro, (*q, .34, .46), muestras, vacia=vacia)
    j = carpeta / 'medidas.json'
    todo = json.loads(j.read_text()) if j.exists() else {}
    j.write_text(json.dumps({**todo, **medidas}, indent=1, sort_keys=True))
