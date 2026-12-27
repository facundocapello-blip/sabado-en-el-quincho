"""Piezas para dibujar los fondos de Garincito en 3D con Blender (pip install bpy).

Los fondos se modelan mirando fotos del lugar, que no están en el repositorio. Todo sale de geometría y
texturas propias: ladrillo por ladrillo, laja, sillas verdes, carteles inventados, plantas y pasto.
"""
import math
import random
import tempfile
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parents[2]
TMP = Path(tempfile.mkdtemp(prefix='garincito-'))
_mat = {}


def empezar(semilla=7):
    random.seed(semilla)
    np.random.seed(semilla)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _mat.clear()


def rgb(h):
    """'#rrggbb' a color lineal."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], 1)


# ---------- materiales

def material(nombre, color, rug=.6, metal=0., variar=0., ruido=0., escala=8., relieve=0., luz=0., imagen=None,
             transl=0., estirar=(1, 1, 1), capa=0.):
    """variar: cambio de tono por objeto; ruido: manchas; relieve: textura al tacto; luz: emisión."""
    if nombre in _mat:
        return _mat[nombre]
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n['Principled BSDF']
    p.inputs['Roughness'].default_value = rug
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = capa
    if imagen:
        t = n.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(str(imagen))
        salida = t.outputs['Color']
    else:
        c = n.new('ShaderNodeRGB')
        c.outputs[0].default_value = rgb(color)
        salida = c.outputs[0]
    coord = n.new('ShaderNodeTexCoord')
    mapa = n.new('ShaderNodeMapping')
    mapa.inputs['Scale'].default_value = estirar
    l.new(coord.outputs['Object'], mapa.inputs[0])
    az = n.new('ShaderNodeObjectInfo')
    if variar or ruido:
        hsv = n.new('ShaderNodeHueSaturation')
        l.new(salida, hsv.inputs['Color'])
        suma = n.new('ShaderNodeMath')
        suma.operation = 'ADD'
        a = n.new('ShaderNodeMapRange')
        a.inputs['To Min'].default_value, a.inputs['To Max'].default_value = 1 - variar, 1 + variar
        l.new(az.outputs['Random'], a.inputs[0])
        t = n.new('ShaderNodeTexNoise')
        t.noise_dimensions = '4D'
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = escala, 6
        l.new(mapa.outputs[0], t.inputs['Vector'])
        w = n.new('ShaderNodeMath')
        w.operation = 'MULTIPLY'
        w.inputs[1].default_value = 40
        l.new(az.outputs['Random'], w.inputs[0])
        l.new(w.outputs[0], t.inputs['W'])
        b = n.new('ShaderNodeMapRange')
        b.inputs['From Min'].default_value, b.inputs['From Max'].default_value = .3, .7
        b.inputs['To Min'].default_value, b.inputs['To Max'].default_value = -ruido, ruido
        l.new(t.outputs[0], b.inputs[0])
        l.new(a.outputs[0], suma.inputs[0])
        l.new(b.outputs[0], suma.inputs[1])
        l.new(suma.outputs[0], hsv.inputs['Value'])
        salida = hsv.outputs[0]
    l.new(salida, p.inputs['Base Color'])
    if relieve:
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = escala * 3, 8
        l.new(mapa.outputs[0], t.inputs['Vector'])
        b = n.new('ShaderNodeBump')
        b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = relieve, .01
        l.new(t.outputs[0], b.inputs['Height'])
        l.new(b.outputs[0], p.inputs['Normal'])
    if luz:
        l.new(salida, p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value = luz
    if transl:
        tr = n.new('ShaderNodeBsdfTranslucent')
        mz = n.new('ShaderNodeMixShader')
        mz.inputs[0].default_value = transl
        l.new(salida, tr.inputs[0])
        l.new(p.outputs[0], mz.inputs[1])
        l.new(tr.outputs[0], mz.inputs[2])
        l.new(mz.outputs[0], n['Material Output'].inputs[0])
    _mat[nombre] = m
    return m


def madera(nombre='madera', color='#8a5426', eje=0):
    e = [14, 14, 14]
    e[eje] = 1
    return material(f'{nombre}{eje}', color, .5, variar=.14, ruido=.34, escala=2.2, relieve=.35, estirar=e, capa=.15)


# ---------- piezas

def objeto(nombre, malla, mat=None, donde=(0, 0, 0), giro=(0, 0, 0), escala=(1, 1, 1)):
    o = bpy.data.objects.new(nombre, malla)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = donde, giro, escala
    if mat:
        if not malla.materials:
            malla.materials.append(mat)
        else:
            o.material_slots[0].link = 'OBJECT'
            o.material_slots[0].material = mat
    return o


def malla(nombre, vertices, caras, suave=False):
    m = bpy.data.meshes.new(nombre)
    m.from_pydata([tuple(v) for v in vertices], [], [tuple(c) for c in caras])
    m.update()
    if suave:
        m.shade_smooth()
    return m


def biselar(o, ancho, pasos=2):
    b = o.modifiers.new('bisel', 'BEVEL')
    b.width, b.segments, b.limit_method, b.angle_limit = ancho, pasos, 'ANGLE', .6
    o.data.shade_smooth()
    o.modifiers.new('normales', 'WEIGHTED_NORMAL')
    return o


def caja(tam, donde, mat, bisel=.008, giro=(0, 0, 0)):
    x, y, z = (t / 2 for t in tam)
    v = [(a * x, b * y, c * z) for c in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = objeto('caja', malla('caja', v, f), mat, donde, giro)
    return biselar(o, bisel) if bisel else o


def torno(perfil, mat, donde=(0, 0, 0), pasos=32, giro=(0, 0, 0), escala=(1, 1, 1)):
    """Pieza torneada; perfil es una lista de (radio, altura)."""
    v = [(r * math.cos(a), r * math.sin(a), z) for r, z in perfil
         for a in (2 * math.pi * i / pasos for i in range(pasos))]
    f = [(k * pasos + i, k * pasos + (i + 1) % pasos, (k + 1) * pasos + (i + 1) % pasos, (k + 1) * pasos + i)
         for k in range(len(perfil) - 1) for i in range(pasos)]
    m = malla('torno', v, f, True)
    m.set_sharp_from_angle(angle=.7)
    return objeto('torno', m, mat, donde, giro, escala)


def tubo(puntos, radio, mat, cerrado=False, suave=True):
    c = bpy.data.curves.new('tubo', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', radio, 3, True
    s = c.splines.new('NURBS' if suave else 'POLY')
    s.points.add(len(puntos) - 1)
    for p, q in zip(s.points, puntos):
        p.co = (*q, 1)
    s.use_cyclic_u = cerrado
    if suave:
        s.use_endpoint_u, s.order_u, s.resolution_u = True, 3, 8
    o = bpy.data.objects.new('tubo', c)
    bpy.context.collection.objects.link(o)
    c.materials.append(mat)
    return o


def agrupar(objetos):
    """Une piezas en un vacío para poder moverlas o copiarlas juntas."""
    e = bpy.data.objects.new('grupo', None)
    bpy.context.collection.objects.link(e)
    for o in objetos:
        if o.parent is None:
            o.parent = e
    return e


def copiar(grupo, donde, giro=0., escala=1.):
    e = bpy.data.objects.new('copia', None)
    bpy.context.collection.objects.link(e)
    for o in grupo.children:
        c = o.copy()
        bpy.context.collection.objects.link(c)
        c.parent = e
    e.location, e.rotation_euler, e.scale = donde, (0, 0, giro), (escala,) * 3
    return e


# ---------- paredes y pisos

LADRILLO = '#ab6243'


def pared(origen, direccion, largo, alto, huecos=(), color=LADRILLO, mezcla='#b98f6c', z0=0., pieza=(.235, .062, .1)):
    """Pared de ladrillos sueltos. huecos: (desde, hasta, z desde, z hasta) en metros sobre la pared."""
    o, d = Vector(origen), Vector(direccion).normalized()
    ang = math.atan2(d.y, d.x)
    mat = material('ladrillo' + color, color, .85, variar=.3, ruido=.28, escala=9, relieve=.9)
    junta = material('junta' + mezcla, mezcla, .95, ruido=.15, escala=20, relieve=.8)
    L, H, E = pieza
    g = .014
    mallas = []
    for k in range(4):
        b = caja((L, E, H), (0, 0, 0), mat, .009)
        for v in b.data.vertices:
            v.co += Vector([random.uniform(-.0035, .0035) for _ in range(3)])
        mallas.append(b)

    def libre(a, b, z, h):
        return not any(a < q[1] - .01 and b > q[0] + .01 and z < q[3] - .01 and z + h > q[2] + .01 for q in huecos)

    filas = int(alto / (H + g))
    for i in range(filas):
        z = i * (H + g)
        x = -(L + g) / 2 if i % 2 else 0
        while x < largo:
            a, b = max(0, x), min(largo, x + L)
            for q in huecos:                       # el ladrillo se corta contra el borde del hueco
                if z < q[3] - .01 and z + H > q[2] + .01:
                    if a < q[0] < b:
                        b = q[0]
                    elif a < q[1] < b:
                        a = q[1]
            if b - a > .03 and libre(a, b, z, H):
                c = random.choice(mallas).copy()
                bpy.context.collection.objects.link(c)
                c.location = o + d * ((a + b) / 2) + Vector((0, 0, z0 + z + H / 2))
                c.rotation_euler = (0, 0, ang)
                c.scale = ((b - a) / L, 1 + random.uniform(-.05, .05), 1)
            x += L + g
    for b in mallas:
        bpy.data.objects.remove(b)
    # la mezcla, por paños alrededor de los huecos
    xs = sorted({0, largo, *[v for q in huecos for v in q[:2]]})
    zs = sorted({0, filas * (H + g), *[v for q in huecos for v in q[2:]]})
    for a, b in zip(xs, xs[1:]):
        for s, t in zip(zs, zs[1:]):
            if libre(a, b, s, t - s):
                caja((b - a, E - .016, t - s), o + d * ((a + b) / 2) + Vector((0, 0, z0 + (s + t) / 2)), junta, 0,
                     (0, 0, ang))


def _recortar(pol, a, b, c):
    """Parte del polígono donde a*x + b*y <= c."""
    r = []
    for p, q in zip(pol, pol[1:] + pol[:1]):
        fp, fq = a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c
        if fp <= 0:
            r.append(p)
        if fp * fq < 0:
            t = fp / (fp - fq)
            r.append((p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])))
    return r


def laja(x0, x1, y0, y1, paso=.34, colores=('#55656f', '#647681', '#4c5a66', '#6f7c80', '#5a6f78')):
    """Piso de piedra laja: placas irregulares con junta clara."""
    caja((x1 - x0, y1 - y0, .04), ((x0 + x1) / 2, (y0 + y1) / 2, -.028),
         material('junta-laja', '#a9a392', .95, ruido=.12, escala=14, relieve=.6), 0)
    pts = []
    for i in range(int((x1 - x0) / paso) + 3):
        for j in range(int((y1 - y0) / paso) + 3):
            pts.append((x0 + (i - 1 + (j % 2) / 2 + random.uniform(-.5, .5)) * paso,
                        y0 + (j - 1 + random.uniform(-.5, .5)) * paso))
    mats = [material('laja' + c, c, .55, variar=.16, ruido=.22, escala=3.5, relieve=.5) for c in colores]
    for p in pts:
        pol = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        for q in pts:
            a, b = q[0] - p[0], q[1] - p[1]
            d = math.hypot(a, b)
            if 0 < d < paso * 3.2 and pol:
                pol = _recortar(pol, a / d, b / d, (a * (p[0] + q[0]) + b * (p[1] + q[1])) / 2 / d - .011)
        if len(pol) < 3:
            continue
        n = len(pol)
        cx, cy = sum(v[0] for v in pol) / n, sum(v[1] for v in pol) / n
        z = random.uniform(0, .005)
        v = [(x - cx, y - cy, -.03) for x, y in pol] + [(x - cx, y - cy, z) for x, y in pol]
        f = [tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        biselar(objeto('laja', malla('laja', v, f), random.choice(mats), (cx, cy, 0)), .007)


# ---------- verde

def _hojas(cantidad, forma, largo, ancho):
    """Una sola malla con muchas hojas dobladas; forma() da (posición, hacia dónde mira)."""
    v, f = [], []
    for _ in range(cantidad):
        p, d = forma()
        d = (d + Vector([random.gauss(0, .45) for _ in range(3)])).normalized()
        s = d.cross(Vector([random.gauss(0, 1) for _ in range(3)])).normalized()
        u = d.cross(s)
        k = random.uniform(.7, 1.25)
        i = len(v)
        v += [p, p + d * largo * .5 * k + s * ancho * k + u * ancho * .4, p + d * largo * k,
              p + d * largo * .5 * k - s * ancho * k + u * ancho * .4, p + d * largo * .5 * k]
        f += [(i, i + 1, i + 4), (i + 1, i + 2, i + 4), (i + 2, i + 3, i + 4), (i + 3, i, i + 4)]
    return malla('hojas', v, f, True)


def arbusto(mats, radio=.5, cantidad=14000, hoja=.038, centro='#3d6a22'):
    """Mata redonda, para copiar. Devuelve el grupo en el origen."""
    def forma():
        d = Vector([random.gauss(0, 1) for _ in range(3)]).normalized()
        r = radio * (1 + .13 * math.sin(d.x * 7 + d.z * 5) + .1 * math.sin(d.y * 9))
        return d * r * random.uniform(.82, 1), d
    partes = [objeto('mata', _hojas(cantidad // len(mats), forma, hoja, hoja * .3), m) for m in mats]
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=radio * .7)
    n = bpy.context.object
    n.data.materials.append(material('centro' + centro, centro, .9))
    return agrupar([*partes, n])


def verdes(colores=('#7aa83a', '#a3c955', '#5c942f')):
    return [material('hoja' + c, c, .45, variar=.12, transl=.3) for c in colores]


def helecho(donde, escala=1., hojas=26, mat=None):
    """Planta de hojas arqueadas."""
    mat = mat or material('helecho', '#5a9a35', .45, variar=.15, transl=.3)
    v, f = [], []
    for i in range(hojas):
        a = i * 2.4 + random.uniform(-.2, .2)
        l, alto = random.uniform(.2, .34), random.uniform(.12, .32)
        d, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        b = len(v)
        for k in range(8):
            t = k / 7
            c = d * l * t + Vector((0, 0, alto * math.sin(t * 2.3)))
            w = .034 * math.sin(math.pi * min(1, t * .9 + .1)) ** .7
            v += [c + s * w, c - Vector((0, 0, .008)), c - s * w]
            if k:
                j = b + k * 3
                f += [(j - 3, j - 2, j + 1, j), (j - 2, j - 1, j + 2, j + 1)]
    return objeto('helecho', malla('helecho', v, f, True), mat, donde, escala=(escala,) * 3)


def maceta(donde, escala=1., color='#b5623a', planta=True):
    m = material('maceta' + color, color, .75, variar=.12, ruido=.15, escala=12, relieve=.3)
    x, y, z = donde
    torno([(0, 0), (.085, 0), (.12, .17), (.138, .17), (.138, .21), (.118, .21), (.112, .18), (0, .18)], m, donde,
          escala=(escala,) * 3)
    if planta:
        helecho((x, y, z + .17 * escala), escala)


def pasto(x0, x1, y0, y1, densidad=130, libre=lambda x, y: True, alto=.075):
    """Césped: matas de hojas sobre un plano verde."""
    suelo = material('tierra-verde', '#4c7d22', .95, ruido=.2, escala=5)
    caja((x1 - x0, y1 - y0, .04), ((x0 + x1) / 2, (y0 + y1) / 2, -.05), suelo, 0)
    mat = material('pasto', '#7cb136', .6, variar=.22, transl=.35)
    matas = []
    for _ in range(5):
        v, f = [], []
        for _ in range(60):
            x, y, a = random.uniform(-.09, .09), random.uniform(-.09, .09), random.uniform(0, 6.3)
            h, w = alto * random.uniform(.6, 1.2), .0045
            c, s = math.cos(a), math.sin(a)
            q = random.uniform(.2, .6) * h
            i = len(v)
            v += [(x - s * w, y + c * w, 0), (x + s * w, y - c * w, 0),
                  (x + c * q * .3 + s * w, y + s * q * .3 - c * w, h * .6),
                  (x + c * q * .3 - s * w, y + s * q * .3 + c * w, h * .6), (x + c * q, y + s * q, h)]
            f += [(i, i + 1, i + 2, i + 3), (i + 3, i + 2, i + 4)]
        matas.append(malla('mata-pasto', v, f))
    for _ in range(int((x1 - x0) * (y1 - y0) * densidad)):
        x, y = random.uniform(x0, x1), random.uniform(y0, y1)
        if libre(x, y):
            objeto('pasto', random.choice(matas), None if matas[0].materials else mat, (x, y, -.035),
                   (0, 0, random.uniform(0, 6.3)))
    for m in matas:
        if not m.materials:
            m.materials.append(mat)


# ---------- cosas de Garincito

def trama(nombre, color):
    """Red plástica de las sillas: trama fina, apenas translúcida."""
    m = material(nombre, color, .55, variar=.08, transl=.22)
    n, l = m.node_tree.nodes, m.node_tree.links
    c = n.new('ShaderNodeTexCoord')
    suma = n.new('ShaderNodeMath')
    for k, eje in enumerate(('Y', 'Z')):
        o = n.new('ShaderNodeTexWave')
        o.bands_direction = eje
        o.inputs['Scale'].default_value = 45
        l.new(c.outputs['Object'], o.inputs['Vector'])
        l.new(o.outputs['Fac'], suma.inputs[k])
    b = n.new('ShaderNodeBump')
    b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .35, .003
    l.new(suma.outputs[0], b.inputs['Height'])
    l.new(b.outputs[0], n['Principled BSDF'].inputs['Normal'])
    return m


def esculpir(objetos, mat, detalle=.006):
    """Funde varias formas en una sola, como modelada en yeso."""
    bpy.ops.object.select_all(action='DESELECT')
    for o in objetos:
        o.select_set(True)
        if o.type == 'CURVE':
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.convert(target='MESH')
    bpy.context.view_layer.objects.active = objetos[0]
    bpy.ops.object.join()
    o = bpy.context.object
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    m = o.modifiers.new('fundir', 'REMESH')
    m.mode, m.voxel_size, m.use_smooth_shade = 'VOXEL', detalle, True
    t = o.modifiers.new('alisar', 'SMOOTH')
    t.factor, t.iterations = .5, 5
    o.data.materials.clear()
    o.data.materials.append(mat)
    return o


def colgante(donde, escala=1., largo=.4, guias=16):
    """Potus: maceta de barro con guías de hojas que caen."""
    x, y, z = donde
    maceta(donde, escala, planta=False)
    hojas = []
    for _ in range(guias):
        a, l = random.uniform(0, 6.3), random.uniform(.35, 1) * largo
        for k in range(int(l / .028)):
            t = k * .028
            q = (.05 + min(t, .1)) * escala
            hojas.append((Vector((q * math.cos(a) + random.gauss(0, .01), q * math.sin(a) + random.gauss(0, .01),
                                  (.24 + .07 * math.sin(min(t * 16, 3.1))) * escala - max(0, t - .1))),
                          Vector((math.cos(a), math.sin(a), -.35))))
    it = iter(hojas)
    objeto('potus', _hojas(len(hojas), lambda: next(it), .075 * escala, .027 * escala),
           material('potus', '#8cc152', .35, variar=.1, transl=.35), donde)


def silla_verde():
    """Silla de caño negro y tela verde. Mira hacia +x; devuelve el grupo para copiar."""
    cano = material('cano', '#23211f', .35, metal=.5)
    tela = trama('tela-verde', '#238d8c')
    perfil = [(.25, .40), (.23, .425), (.0, .405), (-.17, .40), (-.225, .44), (-.29, .70), (-.36, .98)]
    A = .245
    partes = []
    for s in (-A, A):
        partes.append(tubo([(x, s, z) for x, z in perfil], .013, cano))
        partes.append(tubo([(.27, s * 1.1, 0), (.23, s * 1.1, .33), (.215, s * 1.12, .62), (.12, s * 1.13, .655),
                            (-.26, s * 1.06, .64)], .013, cano))
        partes.append(tubo([(-.33, s * 1.08, 0), (-.2, s * 1.05, .4)], .013, cano))
        partes.append(tubo([(.23, s * 1.1, .39), (.2, s, .405)], .01, cano))
    partes.append(tubo([(-.36, -A, .98), (-.36, A, .98)], .013, cano))
    partes.append(tubo([(.25, -A, .4), (.25, A, .4)], .012, cano))
    # la tela sigue el mismo perfil, un poco hundida en el medio
    curva, n = [], 40
    pts = [Vector((x, 0, z)) for x, z in perfil]
    for i in range(n + 1):
        t = i / n * (len(pts) - 1)
        k = min(int(t), len(pts) - 2)
        a, b, c, d = pts[max(k - 1, 0)], pts[k], pts[k + 1], pts[min(k + 2, len(pts) - 1)]
        u = t - k
        curva.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    v = [(p.x, -A + 2 * A * j / 8, p.z + .008 - .014 * math.sin(math.pi * j / 8)) for p in curva for j in range(9)]
    f = [(i * 9 + j, i * 9 + j + 1, i * 9 + j + 10, i * 9 + j + 9) for i in range(n) for j in range(8)]
    t = objeto('tela', malla('tela', v, f, True), tela)
    s = t.modifiers.new('grosor', 'SOLIDIFY')
    s.thickness = .008
    return agrupar([*partes, t])


def fuente(px, archivo='dejavu/DejaVuSerif-Bold.ttf'):
    return ImageFont.truetype('/usr/share/fonts/truetype/' + archivo, px)


def cartel(nombre, ancho, alto, fondo, borde, renglones, dibujo=None):
    """Chapa de pared. renglones: (texto, alto relativo, y relativa, color)."""
    W, H = 640, int(640 * alto / ancho)
    im = Image.new('RGB', (W, H), fondo)
    d = ImageDraw.Draw(im)
    e = max(8, W // 40)
    d.rounded_rectangle((e, e, W - e, H - e), e * 2, outline=borde, width=e // 2)
    if dibujo:
        dibujo(d, W, H)
    for texto, h, y, color in renglones:
        px = int(H * h)
        f = fuente(px)
        while d.textlength(texto, f) > W * .84:
            px -= 2
            f = fuente(px)
        d.text((W / 2, H * y), texto, color, f, 'mm')
    ruta = TMP / f'{nombre}.png'
    im.save(ruta)
    return ruta


def plancha(ruta, ancho, alto, donde, giro=(0, 0, 0), rug=.45, grosor=.008, luz=0.):
    """Imagen plana parada, mirando hacia -y antes de girar."""
    x, z = ancho / 2, alto / 2
    m = malla('plancha', [(-x, 0, -z), (x, 0, -z), (x, 0, z), (-x, 0, z)], [(0, 1, 2, 3)])
    uv = m.uv_layers.new()
    for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[k].uv = c
    o = objeto('plancha', m, material('img-' + Path(ruta).stem, '#ffffff', rug, imagen=ruta, luz=luz), donde, giro)
    s = o.modifiers.new('grosor', 'SOLIDIFY')
    s.thickness, s.offset = grosor, -1
    return o


def carteles():
    """Los carteles de la pared, en versión propia y sin marcas."""
    def filete(d, W, H):
        for sx in (0, 1):
            for k in range(3):
                x, r = W * (.15 + .02 * k), H * (.17 - .045 * k)
                x = W - x if sx else x
                d.arc((x - r, H / 2 - r, x + r, H / 2 + r), 90 if not sx else 270, 270 if not sx else 90, '#e9a72c', 9)
        for k in range(5):
            x = W * (.38 + .06 * k)
            d.ellipse((x - 14, H * .83 - 14, x + 14, H * .83 + 14), '#f4f0e0' if k % 2 else '#7fb6e8')
            d.ellipse((x - 5, H * .83 - 5, x + 5, H * .83 + 5), '#e9a72c')

    def ruta(d, W, H):
        d.polygon([(W * a, H * b) for a, b in ((.2, .3), (.34, .25), (.5, .3), (.66, .25), (.8, .3), (.86, .55), (.72, .8),
                                             (.5, .9), (.28, .8), (.14, .55))], '#f7f5ea')

    def aguila(d, W, H):
        ala = ((0, .3), (.07, .2), (.17, .13), (.3, .1), (.4, .13), (.33, .17), (.38, .2), (.3, .22), (.33, .26), (.25, .27), (.27, .31),
               (.18, .32), (.1, .4), (.05, .46), (0, .47))
        for lado in (-1, 1):
            d.polygon([(W * (.5 + lado * a), H * b) for a, b in ala], '#4a3a1c')
        d.polygon([(W * (.5 + a), H * b) for a, b in ((-.05, .44), (.05, .44), (.09, .55), (0, .52), (-.09, .55))], '#4a3a1c')
        d.ellipse((W * .46, H * .17, W * .54, H * .28), '#4a3a1c')
        d.polygon([(W * .53, H * .2), (W * .59, H * .235), (W * .53, H * .25)], '#4a3a1c')

    def medallon(d, W, H):
        d.ellipse((W * .1, H * .1, W * .9, H * .78), '#2f6b34')
        d.ellipse((W * .15, H * .145, W * .85, H * .735), outline='#e7d331', width=8)

    def guarda(d, W, H):
        d.ellipse((W * .12, H * .27, W * .88, H * .73), '#e2a92c')

    def islas(d, W, H):
        oeste = ((-60.6, 51.35), (-60.2, 51.42), (-59.9, 51.28), (-59.45, 51.4), (-59.7, 51.6), (-59.9, 51.75), (-60.2, 52), (-60.4, 51.98),
                 (-60.6, 52.2), (-61, 52.05), (-60.7, 51.9), (-60.95, 51.8), (-60.5, 51.65))
        este = ((-59.2, 51.4), (-58.8, 51.45), (-58.3, 51.33), (-57.8, 51.55), (-57.75, 51.7), (-58.3, 51.85), (-58.9, 51.88),
                (-58.7, 52.1), (-59.1, 52.35), (-59.3, 52.2), (-59.6, 52.3), (-59.4, 52), (-59.15, 51.85), (-59.3, 51.65), (-59, 51.6))
        for isla in (oeste, este):
            d.polygon([(W * (.5 + (x + 59.4) * .24), H * (.4 + (y - 51.82) * .6)) for x, y in isla], '#5b9bd0')

    return {
        'asados': (cartel('asados', .5, .3, '#20306e', '#e9a72c', [('La vida es una sucesión de', .115, .25, '#f7f0d8'),
                                                                   ('ASADOS', .235, .52, '#f2b632')], filete), .5, .3),
        'ruta': (cartel('ruta', .36, .4, '#1f4a37', '#f7f5ea', [('GARINCITO', .13, .14, '#f7f5ea'), ('RUTA', .12, .42, '#1c1c1c'),
                                                                ('66', .3, .63, '#1c1c1c')], ruta), .36, .4),
        'aguila': (cartel('aguila', .32, .42, '#ecd22f', '#6d4a12', [('SÁBADO', .13, .68, '#4a3a1c'), ('en Garincito', .085, .82, '#4a3a1c')],
                          aguila), .32, .42),
        'brasas': (cartel('brasas', .34, .42, '#e7d331', '#2e6a35', [('Buenas', .115, .37, '#f3e25a'), ('Brasas', .115, .5, '#f3e25a'),
                                                                    ('siempre', .1, .87, '#2e6a35')], medallon), .34, .42),
        'fuego': (cartel('fuego', .2, .26, '#6d3a1c', '#e2a92c', [('PRENDÉ', .12, .16, '#f0c84a'), ('EL', .14, .43, '#6d3a1c'),
                                                                 ('FUEGO', .1, .57, '#6d3a1c'), ('TEMPRANO', .1, .85, '#f0c84a')], guarda), .2, .26),
        'oro': (cartel('oro', .48, .16, '#efe6c4', '#8a7a3a', [('El primer choripán', .3, .34, '#4a4326'),
                                                               ('es del asador', .3, .68, '#4a4326')]), .48, .16),
        'malvinas': (cartel('malvinas', .36, .24, '#efeee2', '#a9805a', [('ISLAS MALVINAS', .13, .82, '#3f6f9c')], islas), .36, .24),
        'pan': (cartel('pan', .3, .2, '#f3d63a', '#5b3a12', [('HAY PAN', .32, .34, '#5b3a12'), ('casero', .3, .68, '#b0431f')]), .3, .2),
    }


def bandera(donde, giro=0., ancho=.5, alto=.8):
    """Bandera argentina colgada de una viga, con las franjas paradas."""
    im = Image.new('RGB', (600, 960), '#7fb8e2')
    d = ImageDraw.Draw(im)
    d.rectangle((200, 0, 400, 960), '#f6f4ec')
    for k in range(32):
        a = k * math.pi / 16
        d.line((300, 480, 300 + 78 * math.cos(a), 480 + 78 * math.sin(a)), '#e0a126', 7)
    d.ellipse((258, 438, 342, 522), '#eeb63a')
    im.save(TMP / 'bandera.png')
    v, f, n = [], [], 24
    for j in range(n + 1):
        for i in range(n + 1):
            x, z = i / n, j / n
            v.append(((x - .5) * ancho, .025 * math.sin(x * 11 + z * 2) * z, -z * alto))
            if i < n and j < n:
                k = j * (n + 1) + i
                f.append((k, k + 1, k + n + 2, k + n + 1))
    m = malla('bandera', v, f, True)
    uv = m.uv_layers.new()
    for c in m.loops:
        x, _, z = v[c.vertex_index]
        uv.data[c.index].uv = (x / ancho + .5, 1 + z / alto)
    return objeto('bandera', m, material('bandera', '#ffffff', .8, imagen=TMP / 'bandera.png', transl=.35), donde, (0, 0, giro))


def guirnalda(puntos, caida=.07, bombitas=4, radio=.022):
    """Lamparitas entre los puntos dados; siempre hay una en cada punto."""
    cable = material('cable', '#1d1712', .7)
    foco = material('foco', '#ffd98a', .3, luz=5.)
    pts, luces = [], []
    for a, b in zip(puntos, puntos[1:]):
        a, b = Vector(a), Vector(b)
        for i in range(bombitas * 4):
            t = i / (bombitas * 4)
            p = a.lerp(b, t) - Vector((0, 0, caida * 4 * t * (1 - t)))
            pts.append(p)
            if i % 4 == 0:
                luces.append(p)
    pts.append(Vector(puntos[-1]))
    luces.append(Vector(puntos[-1]))
    tubo([tuple(p + Vector((0, 0, .05))) for p in pts], .004, cable, suave=False)
    for p in luces:
        torno([(.0, .05), (.011, .05), (.011, .02)], cable, p, 10)
        torno([(.009, .022), (radio * .8, .008), (radio, -.012), (radio * .7, -.032), (0, -.04)], foco, p, 16)


# ---------- cámara, luz y salida

def camara(ojo, mira, foco_px, ancho=1280, alto=720):
    c = bpy.data.cameras.new('camara')
    o = bpy.data.objects.new('camara', c)
    bpy.context.collection.objects.link(o)
    o.location = ojo
    o.rotation_euler = (Vector(mira) - Vector(ojo)).to_track_quat('-Z', 'Y').to_euler()
    c.sensor_width, c.lens = 36, 36 * foco_px / ancho
    e = bpy.context.scene
    e.camera = o
    e.render.resolution_x, e.render.resolution_y = ancho, alto
    return o


def luz(sol=(.6, -.5, .8), fuerza=4.2, color='#ffe2b0', cielo='#bcd6f2', ambiente=.75, blandura=.03):
    s = bpy.data.lights.new('sol', 'SUN')
    s.energy, s.angle, s.color = fuerza, blandura, rgb(color)[:3]
    o = bpy.data.objects.new('sol', s)
    o.rotation_euler = Vector(sol).to_track_quat('Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    w = bpy.data.worlds.new('cielo')
    w.use_nodes = True
    f = w.node_tree.nodes['Background']
    f.inputs[0].default_value, f.inputs[1].default_value = rgb(cielo), ambiente
    bpy.context.scene.world = w


def dibujar(salida, muestras=160, escala=100, aspecto='AgX - Medium High Contrast', exposicion=0.):
    e = bpy.context.scene
    e.render.engine = 'CYCLES'
    c = e.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = 'CPU', muestras, True, .02
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.caustics_reflective, c.caustics_refractive = 6, 3, False, False
    e.render.resolution_percentage = escala
    e.view_settings.view_transform, e.view_settings.look, e.view_settings.exposure = 'AgX', aspecto, exposicion
    e.render.image_settings.file_format = 'PNG'
    e.render.filepath = str(Path(salida).resolve())
    bpy.ops.render.render(write_still=True)
