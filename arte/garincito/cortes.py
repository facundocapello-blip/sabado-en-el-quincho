"""Los cortes del capítulo 2, cocinándose: se modelan apoyados sobre los hierros de parrilla.py, con su misma cámara,
su misma luz y el resplandor de sus brasas. Así encajan en el fondo sin contornos ni sombras pegadas.
Uso: python3 arte/garincito/cortes.py CARPETA [muestras] [corte,corte]

De cada corte salen cuatro dibujos de la misma pieza (0 crudo, 1 dorándose, 2 a punto, 3 quemado): cap2-asado.mjs
los funde a medida que se cocina. El quinto, «tabla», es el corte a punto lejos de las brasas. Los lugares son los GRILL_SLOTS del capítulo.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from parrilla import *  # noqa: E402,F403
from mathutils import noise  # noqa: E402

ANCHO = .118 * 1280                                     # tamaño del corte en el juego, a 1280 de ancho
LUGARES = {'chorizo': (.352, .752), 'vacio': (.448, .678), 'tira': (.546, .752), 'provoleta': (.638, .678)}
SOBRE = HIERROS + .009


def apoyo(nombre):
    nx, ny = LUGARES[nombre]
    d = FOCO * (OJO[2] - SOBRE) / ((ny - HORIZONTE) * 720)
    return Vector(((nx - .5) * 1280 * d / FOCO, OJO[1] + d, SOBRE))


def rampa(m, entrada, puntos):
    r = m.node_tree.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = puntos[0][0], puntos[-1][0]
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = puntos[0][1], puntos[-1][1]
    for p, c in puntos[1:-1]:
        r.color_ramp.elements.new(p).color = c
    m.node_tree.links.new(entrada, r.inputs[0])
    return r.outputs[0]


B, N = (1, 1, 1, 1), (0, 0, 0, 1)


def mezclar(m, factor, a, b):
    x = m.node_tree.nodes.new('ShaderNodeMix')
    x.data_type = 'RGBA'
    for v, k in ((factor, 0), (a, 6), (b, 7)):
        if isinstance(v, (tuple, float)):
            x.inputs[k].default_value = v
        else:
            m.node_tree.links.new(v, x.inputs[k])
    return x.outputs[2]


def cuenta(m, op, a, b):
    x = m.node_tree.nodes.new('ShaderNodeMath')
    x.operation, x.use_clamp = op, True
    for v, k in ((a, 0), (b, 1)):
        if isinstance(v, float):
            x.inputs[k].default_value = v
        else:
            m.node_tree.links.new(v, x.inputs[k])
    return x.outputs[0]


def carne(nombre, punto, color, grasa=None, veta=0., marcas=(1, .55, 0), paso=.036, borde=None, pintas=0.):
    """Material que se cocina: color y grasa por punto, vetas, marcas de los hierros y partes quemadas."""
    m = bpy.data.materials.new(f'{nombre}{punto}')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n['Principled BSDF']
    co = n.new('ShaderNodeTexCoord').outputs['Object']

    def ruido(escala, detalle=4., dist=0., estira=None):
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value, t.inputs['Distortion'].default_value = escala, detalle, dist
        if estira:                                      # fibras de la carne
            q = n.new('ShaderNodeMapping')
            q.inputs['Scale'].default_value, q.inputs['Rotation'].default_value = estira, (0, 0, .35)
            l.new(co, q.inputs[0])
            l.new(q.outputs[0], t.inputs['Vector'])
        else:
            l.new(co, t.inputs['Vector'])
        return t.outputs[0]
    base = rgb(color[punto])
    oscuro = tuple(c * .62 for c in base[:3]) + (1,)
    c = mezclar(m, rampa(m, ruido(16, 4., .3, (.6, 2.2, 1)), [(.35, N), (.68, B)]), base, oscuro)
    if grasa:
        g = rgb(grasa[punto])
        if veta:
            v = rampa(m, ruido(11, 3., .5, (1, 2.4, 1)), [(.52, N), (.555, B), (.555 + .06 * veta, B), (.595 + .06 * veta, N)])
            c = mezclar(m, cuenta(m, 'MULTIPLY', v, (.62, .5, .38, .3)[punto]), c, g)
        if pintas:
            t = n.new('ShaderNodeTexVoronoi')
            t.inputs['Scale'].default_value = 55
            l.new(co, t.inputs['Vector'])
            c = mezclar(m, cuenta(m, 'MULTIPLY', rampa(m, t.outputs['Distance'], [(.2, B), (.34, N)]), pintas), c, g)
        if borde:                                       # la capa de grasa de un lado
            e = n.new('ShaderNodeSeparateXYZ')
            l.new(co, e.inputs[0])
            s = m.node_tree.nodes.new('ShaderNodeMath')
            s.operation = 'MULTIPLY_ADD'                # del lado de adelante, donde se ve
            l.new(ruido(12), s.inputs[0])
            s.inputs[1].default_value = -.05
            l.new(cuenta(m, 'SUBTRACT', 0., e.outputs['Y']), s.inputs[2])
            c = mezclar(m, rampa(m, s.outputs[0], [(borde, N), (borde + .01, B)]), c, g)
    tostado = (0, .35, .75, 1)[punto]
    if nombre == 'queso' and punto:                     # costrita dorada, a manchones
        f = rampa(m, ruido(21, 3., .4), [((0, .56, .47, .3)[punto], N), ((0, .74, .62, .5)[punto], B)])
        c = mezclar(m, cuenta(m, 'MULTIPLY', f, .9), c, rgb(('#000000', '#d98a2c', '#a4541a', '#1d110b')[punto]))
    elif tostado:
        c = mezclar(m, cuenta(m, 'MULTIPLY', rampa(m, ruido(9, 6.), [(.46, N), (.66, B)]), tostado * .75), c, rgb('#2a130a'))
        w = n.new('ShaderNodeTexWave')                  # marcas de los hierros, sólo donde toca
        mp = n.new('ShaderNodeMapping')
        mp.inputs['Rotation'].default_value = (0, 0, math.atan2(marcas[1], marcas[0]))
        l.new(co, mp.inputs[0])
        l.new(mp.outputs[0], w.inputs[0])
        w.inputs['Scale'].default_value = .314 / paso
        w.inputs['Distortion'].default_value = .25
        ge = n.new('ShaderNodeNewGeometry')
        e = n.new('ShaderNodeSeparateXYZ')
        l.new(ge.outputs['Normal'], e.inputs[0])
        arriba = rampa(m, e.outputs['Z'], [(.35, N), (.7, B)])
        f = cuenta(m, 'MULTIPLY', rampa(m, w.outputs['Fac'], [(.74, N), (.9, B)]), arriba)
        c = mezclar(m, cuenta(m, 'MULTIPLY', f, (0, .5, .9, .9)[punto]), c, rgb('#1c0d07'))
    l.new(c, p.inputs['Base Color'])
    b = n.new('ShaderNodeBump')
    b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = (.25, .4, .55, .9)[punto], .006
    l.new(ruido(38, 5.), b.inputs['Height'])
    l.new(b.outputs[0], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = (.36, .32, .3, .8)[punto]
    p.inputs['Coat Weight'].default_value, p.inputs['Coat Roughness'].default_value = (.35, .5, .6, .05)[punto], .18
    p.inputs['Subsurface Weight'].default_value, p.inputs['Subsurface Radius'].default_value = (.2, .1, .05, 0)[punto], (.02, .006, .004)
    return m


def bife(rx, ry, alto, mat, forma=2.6, onda=.05, semilla=0., donde=(0, 0, 0)):
    """Pieza de carne: contorno redondeado e irregular, panza al costado y lomo apenas abombado."""
    n, anillos = 72, [(.55, 0), (.9, 0), (1, .16), (1.035, .45), (1.0, .76), (.93, .93), (.8, 1), (.55, 1.05), (.28, 1.07), (.06, 1.08)]
    v = []
    for k, z in anillos:
        for i in range(n):
            a = 2 * math.pi * i / n
            c, s = math.cos(a), math.sin(a)
            r = k * (1 + onda * noise.noise(Vector((c * 1.3 + semilla, s * 1.3, 0))) * 3)
            x, y = r * rx * math.copysign(abs(c) ** (2 / forma), c), r * ry * math.copysign(abs(s) ** (2 / forma), s)
            h = z * alto + (.007 * noise.noise(Vector((x * 14 + semilla, y * 14, 2))) if z > .7 else 0)
            v.append((x, y, h))
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(anillos) - 1) for i in range(n)]
    f += [tuple(range(n - 1, -1, -1)), tuple(range((len(anillos) - 1) * n, len(anillos) * n))]
    o = objeto('bife', malla('bife', v, f, True), mat, donde)
    o.modifiers.new('fino', 'SUBSURF').render_levels = 2
    return o


ROJO = ('#bd3a40', '#94492a', '#6e3216', '#2b1a13')
GRASA = ('#f3d6c6', '#d39a5c', '#a5652c', '#3c2418')


def chorizo(punto):
    m = carne('chorizo', punto, ('#c9604f', '#b04c2c', '#8f3216', '#2a1611'), ('#eeb6a0', '#d98a55', '#c0662c', '#3a2218'), marcas=(1, .2, 0),
              pintas=.38, paso=.05)
    hilo = material('hilo-chorizo', '#d9c7a0', .9)
    salida = []
    for dy, dx, giro in ((-.045, .0, .1), (.062, .012, -.06)):          # van de a dos, como en la parrilla
        n, r0, largo = 40, .041, .27
        v = []
        for j in range(n + 1):
            t = j / n
            u = 2 * t - 1
            r = r0 * max(.16, (1 - abs(u) ** 5) ** .5) * (1 + .03 * math.sin(t * 11))
            x, y = u * largo / 2, .028 * (1 - u * u)
            for i in range(28):
                a = 2 * math.pi * i / 28
                v.append((x, y + r * math.cos(a), r0 + r * math.sin(a)))
        f = [(j * 28 + i, j * 28 + (i + 1) % 28, (j + 1) * 28 + (i + 1) % 28, (j + 1) * 28 + i) for j in range(n) for i in range(28)]
        f += [tuple(range(28)), tuple(range(n * 28 + 27, n * 28 - 1, -1))]
        salida.append(objeto('chorizo', malla('chorizo', v, f, True), m, (dx, dy, 0), (0, 0, giro)))
        for s in (-1, 1):
            e = Vector((dx, dy, 0)) + Matrix.Rotation(giro, 3, 'Z') @ Vector((s * largo / 2, 0, r0))
            salida.append(objeto('punta', bpy.data.meshes.new_from_object(torno([(.006, -.006), (.009, 0), (.006, .006)], hilo, (0, 0, -90), 14)),
                                 None, e, (0, math.pi / 2, giro)))
            salida.append(torno([(.005, 0), (.014, .016), (.012, .02), (0, .017)], m, e, 14, (0, s * math.pi / 2, giro)))
    return salida


def vacio(punto):
    m = carne('vacio', punto, ROJO, GRASA, veta=.05, borde=.094, marcas=(1, .45, 0), paso=.042)
    return [bife(.158, .125, .064, m, 2.7, .05, 3.)]


def tira(punto):
    m = carne('tira', punto, ROJO, GRASA, veta=.3, marcas=(1, .3, 0), paso=.046)
    hueso = material(f'hueso{punto}', ('#f1dfc6', '#e6c89a', '#cfa266', '#5d4533')[punto], .55, ruido=.12, escala=30)
    medula = material(f'medula{punto}', ('#d99a86', '#b9744c', '#8a4d28', '#2f1d15')[punto], .7, ruido=.3, escala=50)
    s = [bife(.155, .088, .066, m, 5., .02, 8.)]
    for x in (-.098, 0, .098):
        for r, mat, y in ((1, hueso, -.094), (.6, medula, -.0953)):
            s.append(torno([(0, .17), (.027 * r, .168), (.029 * r, .16), (.029 * r, .004), (.026 * r, 0), (0, 0)], mat, (x, y, .034), 24,
                           (-math.pi / 2, 0, 0), (1.12, .62, 1)))
    return s


def provoleta(punto):
    hierro = material('sarten', '#26282b', .42, metal=.5, ruido=.15, escala=20)
    s = [torno([(0, 0), (.112, 0), (.132, .042), (.139, .044), (.137, .049), (.126, .046), (.108, .01), (0, .01)], hierro, pasos=56)]
    s.append(tubo([(.12, -.02, .038), (.155, -.045, .047), (.185, -.07, .052)], .0125, hierro))
    queso = carne('queso', punto, ('#fbf0cd', '#fbe19a', '#f7cd6a', '#4a2e18'), None, marcas=(1, .4, 0), paso=9.)
    if punto == 0:
        o = bife(.09, .09, .04, queso, 2., .0, 1., (0, 0, .011))
    else:
        o = bife(.113, .113, .03 if punto == 1 else .026, queso, 2., .035, 5., (0, 0, .011))
    s.append(o)
    if punto:
        random.seed(4)
        oregano = material(f'oregano{punto}', ('', '#5f7a2c', '#4d6424', '#1c1a10')[punto], .8)
        aji = material(f'aji{punto}', ('', '#c4361c', '#ab2c14', '#23120d')[punto], .6)
        for k in range(46):
            a, r = random.uniform(0, 6.3), .1 * math.sqrt(random.random())
            q = random.uniform(.003, .0055)
            s.append(caja((q * 1.8, q, .0015), (r * math.cos(a), r * math.sin(a), .044 if punto == 2 else .048), oregano if k % 4 else aji, 0,
                          (random.uniform(-.3, .3), random.uniform(-.3, .3), random.uniform(0, 3))))
    return s


def pantalla():
    """La pantalla de palma para avivar el fuego, de frente. El mango queda abajo."""
    q = 32                                              # tejido: tiras que pasan por arriba y por abajo
    lomo = np.sin(np.linspace(0, math.pi, q)) ** .45
    im = np.zeros((q * 24, q * 24, 3))
    tonos = [np.array([int(h[k:k + 2], 16) for k in (1, 3, 5)]) for h in ('#b98d49', '#a97a38', '#c49a57')]
    for a in range(24):
        for b in range(24):
            acostada = (a + b) % 4 < 2                  # sarga: cada tira salta dos
            sombra = np.outer(lomo, .82 + .18 * lomo) if acostada else np.outer(.82 + .18 * lomo, lomo)
            tono = tonos[((a if acostada else b * 5 + 1) * 7) % 3]
            im[a * q:(a + 1) * q, b * q:(b + 1) * q] = tono * (.42 + .58 * sombra[..., None])
    Image.fromarray(im.astype(np.uint8)).save(TMP / 'palma.png')
    m = material('palma', '#ffffff', .75, imagen=TMP / 'palma.png')
    k = 64
    borde = []
    for i in range(k):
        a = 2 * math.pi * i / k
        borde.append((.155 * math.cos(a) * (1 + .1 * math.sin(a)), .15 * math.sin(a) + .19))
    v = [(x * q, -.012 * (1 - q * q), .19 + (z - .19) * q) for q in (1, .66, .33) for x, z in borde] + [(0, -.012, .19)]
    f = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(2) for i in range(k)]
    f += [(2 * k + i, 2 * k + (i + 1) % k, 3 * k) for i in range(k)]
    tejido = malla('palma', v, f, True)
    uv = tejido.uv_layers.new()
    for c in tejido.loops:
        x, _, z = v[c.vertex_index]
        uv.data[c.index].uv = ((x + z) * 2.1, (z - x) * 2.1)
    o = objeto('palma', tejido, m)
    o.modifiers.new('grosor', 'SOLIDIFY').thickness = .006
    tubo([(x, 0, z) for x, z in borde], .0075, material('ribete', '#7d5526', .7, ruido=.2, escala=60), cerrado=True)
    mango = madera('mango', '#6e3d1a', 2)
    torno([(0, -.12), (.013, -.118), (.0165, -.1), (.013, -.03), (.0125, .06), (.009, .17), (0, .175)], mango, (0, -.014, 0), 20)
    hilo = material('atadura', '#6e4a22', .8)
    for z in (.044, .052, .06):
        torno([(.0135, -.004), (.0165, 0), (.0135, .004)], hilo, (0, -.014, z), 20)


def pinza():
    """La pinza de acero de Lale: agarra abajo a la izquierda y el mango sale para su lado."""
    acero = material('acero', '#b9bcbd', .24, metal=.95)
    largo = .4
    for s in (-1, 1):
        v, f, n = [], [], 28
        for i in range(n + 1):
            q = i / n
            abre = s * (.011 + .036 * math.sin(math.pi * min(1, q * .7)) ** 1.2)
            ancho = .0095 + (.011 * max(0, (q - .74) / .26) ** .6 if q > .74 else 0)
            fin = 1 if q < .97 else .6
            for u in (-1, -.5, 0, .5, 1):
                v.append((abre + s * .005 * (1 - u * u), u * ancho * fin + (.0022 * math.sin(i * 3.1) if abs(u) == 1 and q > .8 else 0), -q * largo))
        f = [(i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j) for i in range(n) for j in range(4)]
        o = objeto('brazo', malla('brazo', v, f, True), acero)
        o.modifiers.new('grosor', 'SOLIDIFY').thickness = .0028
        o.modifiers.new('fino', 'SUBSURF').render_levels = 2
    torno([(0, -.012), (.013, -.012), (.013, .012), (0, .012)], acero, (0, 0, -.004), 24, (math.pi / 2, 0, 0))
    tubo([(-.011, 0, .004), (0, 0, .034), (.011, 0, .004)], .003, acero)


CORTES = {'chorizo': (chorizo, .1), 'vacio': (vacio, -.12), 'tira': (tira, .06), 'provoleta': (provoleta, 0.)}


def recorte(nx, ny, zoom, sube=.06):
    """La cámara dibuja sólo el cuadrito del corte, a zoom veces el tamaño que tiene a 1280."""
    e = bpy.context.scene
    w, h = ANCHO / 1280, ANCHO * .88 / 720
    e.render.use_border = e.render.use_crop_to_border = True
    e.render.border_min_x, e.render.border_max_x = nx - w / 2, nx + w / 2
    e.render.border_max_y = 1 - (ny - sube * h - h / 2)
    e.render.border_min_y = 1 - (ny - sube * h + h / 2)
    return int(zoom * 100)


if __name__ == '__main__':
    carpeta = Path(sys.argv[1])
    muestras = int(sys.argv[2]) if len(sys.argv) > 2 else 96
    pedidos = sys.argv[3].split(',') if len(sys.argv) > 3 else [*CORTES, 'abanico', 'pinzas', 'brasas']
    puntos = [int(c) for c in sys.argv[4]] if len(sys.argv) > 4 else range(5)
    escena()
    for o in bpy.context.scene.objects:                 # el fondo ilumina y se refleja, pero no sale en el dibujo
        o.visible_camera = False
    clave = bpy.data.lights.new('clave', 'AREA')        # el cielo que entra por adelante
    clave.energy, clave.size, clave.color = 14, .8, (1, .93, .82)
    k = bpy.data.objects.new('clave', clave)
    k.location = (.5, -.9, 2.1)
    k.rotation_euler = (Vector((0, .3, 1)) - k.location).to_track_quat('-Z', 'Y').to_euler()
    k.visible_camera = False
    bpy.context.collection.objects.link(k)
    bpy.context.scene.render.film_transparent = True
    bpy.context.scene.render.image_settings.color_mode = 'RGBA'
    bpy.context.scene.render.use_persistent_data = True
    if 'brasas' in pedidos:                             # el fuego solo, tapado por los hierros: el juego lo enciende encima del fondo
        for o in bpy.context.scene.objects:
            o.visible_camera = o.type in ('MESH', 'CURVE')
            o.is_holdout = not (o.name.startswith('brasa') or 'resplandor' in [s.material.name for s in o.material_slots if s.material])
        e = bpy.context.scene.render
        e.use_border = e.use_crop_to_border = True
        e.border_min_x, e.border_max_x, e.border_min_y, e.border_max_y = .26, .74, 1 - .92, 1 - .62
        dibujar(carpeta / 'brasas.png', muestras, 100)
        for o in bpy.context.scene.objects:
            o.visible_camera = o.is_holdout = False
    for nombre, hacer, giro, (nx, ny, w, h), al in (('abanico', pantalla, .42, (.6, .7, .2, .4), .1), ('pinzas', pinza, .75, (.6, .7, .24, .4), 0)):
        if nombre not in pedidos:
            continue
        antes = set(bpy.data.objects)
        hacer()
        g = agrupar([o for o in bpy.data.objects if o not in antes])
        d = 1.15
        centro = Vector(((nx - .5) * 1280 * d / FOCO, OJO[1] + d, OJO[2] - (ny - HORIZONTE) * 720 * d / FOCO))
        medio = {'abanico': .115, 'pinzas': -.185}[nombre]
        g.rotation_euler = (-.12, giro, 0)
        g.location = centro - g.rotation_euler.to_matrix() @ Vector((0, 0, medio))
        e = bpy.context.scene.render
        e.use_border = e.use_crop_to_border = True
        e.border_min_x, e.border_max_x, e.border_min_y, e.border_max_y = nx - w / 2, nx + w / 2, 1 - ny - h / 2, 1 - ny + h / 2
        dibujar(carpeta / f'{nombre}.png', muestras, 200)
        for o in [o for o in bpy.data.objects if o not in antes]:
            bpy.data.objects.remove(o)
    # sobre la carne el fuego llega bajito y rojo: si no, parece un borde pintado
    fuego_luz = [o for o in bpy.data.objects if o.type == 'LIGHT' and o.name.startswith('brasas')]
    for o in fuego_luz:
        o.data.energy, o.data.color = 1.1, (1, .2, .04)
    for n in ('brasa', 'resplandor'):
        bpy.data.materials[n].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .3
    caliente = fuego_luz + [o for o in bpy.data.objects if o.name.startswith('brasa') or 'resplandor' in [s.material.name for s in o.material_slots if s.material]]
    for nombre in [n for n in pedidos if n in CORTES]:
        hacer, giro = CORTES[nombre]
        for punto in puntos:
            antes = set(bpy.data.objects)
            for o in caliente:
                o.hide_render = punto == 4
            hacer(2 if punto == 4 else punto)
            g = agrupar([o for o in bpy.data.objects if o not in antes])
            g.location, g.rotation_euler, g.scale = apoyo(nombre), (0, 0, giro), (1.1,) * 3
            zoom = recorte(*LUGARES[nombre], 3)
            dibujar(carpeta / f'{nombre}_{"tabla" if punto == 4 else punto}.png', muestras, zoom)
            for o in [o for o in bpy.data.objects if o not in antes]:
                bpy.data.objects.remove(o)
