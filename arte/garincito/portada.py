"""Escenario de la portada: la galería de Garincito, con la mesa del mantel a cuadritos cruzada adelante.
Uso: python3 arte/garincito/portada.py FIGURAS SALIDA [porcentaje] [muestras]
FIGURAS es la carpeta con las figuras recortadas. Las figuras no se dibujan acá: sólo dejan su sombra en la escena.
Escribe SALIDA/escena.png (todo), SALIDA/mesa.png (la mesa sola, con transparencia) y SALIDA/lugares.json.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mesa as g  # noqa: E402
from taller import *  # noqa: E402,F403
from taller import _mat  # noqa: E402

ANCHO_PX, ALTO_PX, FOCO, OJO, HORIZONTE = 2340, 1458, 1634, (.12, -4.2, 1.5), 626
U = 10.8                                                 # píxeles por centésima del alto de la portada
PROPS = RAIZ / 'dist/saga/props'
FIN_MESA, MESA_X, MESA_Y = 1.25, .12, -.56               # medio largo y centro de la mesa

# nombre: lámina, x, y (hacia el fondo), altura del piso, alto de una persona parada en la lámina (px), alto real (m)
FIGURAS = {
    'kichi': ('kichi-1-4', -.8, .5, .0, 560, 1.74),
    'facu': ('facu-festeja-5', 1.76, .3, .0, 425, 1.74),
    'cepi': ('cepi-1-2', -1.68, .2, .0, 650, 1.72),
    'lale': ('lale-1-4', -1.12, .12, .0, 660, 1.74),
    'zelois': ('zelois-brinda-1', -.4, .06, .0, 430, 1.70),
    'luisa': ('luisa-1-4', .56, .06, .0, 620, 1.64),
    'mery': ('mery-1-4', 1.15, .12, .0, 630, 1.66),
    'martu': ('martu-1-3', .14, -.06, .42, 575, 1.12),
    'lois': ('lois', .85, -.1, .56, 420, .5),
    'ema': ('ema-1-1', -1.5, -.6, .0, 460, 1.06),
    'valen': ('valen-1-2', 1.74, -.6, .0, 460, 1.06),
}
# lo que hay arriba de la mesa: dibujo, x, y, alto en metros. También se pega después: acá deja la sombra
COMIDA = (
    ('cap3/panera', -.78, -.44, .26), ('cap1/botella_fernet', .36, -.38, .33), ('cap1/frasco_chimichurri', -.2, -.44, .19),
    ('cap3/vaso_mesa', -.5, -.56, .18), ('cap3/vaso_mesa', 1.18, -.5, .18), ('cap2/provoleta_cooked', .06, -.62, .19),
    ('cap2/vacio_cooked', .8, -.64, .2), ('cap3/plato_cubiertos', -1.02, -.74, .12), ('cap3/plato_cubiertos', -.42, -.78, .12),
    ('cap3/plato_cubiertos', .42, -.78, .12),
)


def lugar(x, y, z):
    """Dónde cae un punto, en centésimas del alto desde el centro de abajo, y cuánto mide un metro ahí."""
    m = FOCO / (y - OJO[1]) / U
    return (x - OJO[0]) * m, HORIZONTE / U - (OJO[2] - z) * m, m


def parado(ruta, ancho, alto, donde, camara=True, rug=.7):
    """Dibujo recortado, parado de frente."""
    x = ancho / 2
    m = malla('parado', [(-x, 0, 0), (x, 0, 0), (x, 0, alto), (-x, 0, alto)], [(0, 1, 2, 3)])
    uv = m.uv_layers.new()
    for k, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[k].uv = c
    nombre = 'recorte-' + Path(ruta).stem
    nuevo = nombre not in _mat
    t = material(nombre, '#ffffff', rug, imagen=ruta)
    if nuevo:
        n, l = t.node_tree.nodes, t.node_tree.links
        img = next(k for k in n if k.type == 'TEX_IMAGE')
        l.new(img.outputs['Alpha'], n['Principled BSDF'].inputs['Alpha'])
        l.new(img.outputs['Color'], n['Principled BSDF'].inputs['Emission Color'])
        n['Principled BSDF'].inputs['Emission Strength'].default_value = .45
    o = objeto('parado', m, t, donde)
    o.visible_camera, o.visible_glossy = camara, False
    return o


def limpiar(ruta):
    """Come un pixel del borde, que en los recortes chicos quedó claro."""
    from PIL import ImageFilter
    im = Image.open(ruta).convert('RGBA')
    im.putalpha(im.getchannel('A').filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.7)))
    s = TMP / (Path(ruta).stem + '.png')
    im.save(s)
    return s, im.size


def armar(figuras, ver=False):
    empezar(5)
    c = camara(OJO, (OJO[0], 10, OJO[2]), FOCO, ANCHO_PX, ALTO_PX)
    c.data.shift_y = -(HORIZONTE - ALTO_PX / 2) / ANCHO_PX
    c.data.dof.use_dof, c.data.dof.focus_distance, c.data.dof.aperture_fstop = True, 4.0, 2.4
    antes = set(bpy.data.objects)
    g.mantel(.78, 2 * FIN_MESA)                          # se arma a lo largo y se cruza
    piezas = [o for o in bpy.data.objects if o not in antes]
    for o in piezas:
        if o.name.startswith('caja'):
            o.data.materials[0] = madera('mesada', '#3a2216', 2)
    bpy.context.view_layer.update()
    giro = Matrix.Translation((MESA_X, MESA_Y, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')
    for o in piezas:
        o.matrix_world = giro @ o.matrix_world
    comida = []
    for ruta, x, y, alto in COMIDA:
        s, (w, h) = limpiar(PROPS / f'{ruta}.webp')
        parado(s, alto * w / h, alto, (x, y, g.ALTO + .012), ver)
        a, b, u = lugar(x, y, g.ALTO + .012)
        comida.append([ruta, round(a, 1), round(b, 1), round(alto * u, 1)])
    g.casa()
    g.parrilla()
    g.galeria(-2.8)
    g.alrededor()
    caja((6, 8, .02), (.4, -1, 3.3), material('tapa-techo', '#7a4a26'), 0)   # que no entre luz entre las tablas
    lugares = {'comida': comida}
    for nombre, (lamina, x, y, z, px, metros) in FIGURAS.items():
        ruta = Path(figuras) / f'{lamina}.png'
        w, h = Image.open(ruta).size
        m = metros / px
        parado(ruta, w * m, h * m, (x, y, z), ver)
        a, b, u = lugar(x, y, z)
        lugares[nombre] = [round(a, 1), round(b, 1), round(h * m * u, 1)]
    luz(sol=(.95, -.45, .8), fuerza=9, color='#ffdca0', cielo='#e4e9ec', ambiente=2.)
    for nombre, donde, giro, fuerza, tam in (('relleno', (.2, -4.4, 2.6), 70, 260, 3.), ('adentro', (.2, .9, 2.3), 0, 45, 2.4)):
        l = bpy.data.lights.new(nombre, 'AREA')
        l.energy, l.size, l.color = fuerza, tam, (1, .85, .64)
        o = bpy.data.objects.new(nombre, l)
        o.location, o.rotation_euler = donde, (math.radians(giro), 0, 0)
        o.visible_camera = False
        bpy.context.collection.objects.link(o)
    return piezas, lugares


if __name__ == '__main__':
    salida = Path(sys.argv[2])
    escala, muestras = (int(sys.argv[k]) if len(sys.argv) > k else v for k, v in ((3, 100), (4, 160)))
    ver = 'ver' in sys.argv
    salida.mkdir(parents=True, exist_ok=True)
    piezas, lugares = armar(sys.argv[1], ver)
    (salida / 'lugares.json').write_text(json.dumps(lugares, indent=1))
    dibujar(salida / 'escena.png', muestras, escala)
    if not ver:
        e = bpy.context.scene
        e.render.film_transparent, e.render.image_settings.color_mode = True, 'RGBA'
        for o in bpy.data.objects:
            if o not in piezas and o.type in ('MESH', 'CURVE'):
                o.visible_camera = False
        dibujar(salida / 'mesa.png', 16, escala)              # sólo se usa la silueta
