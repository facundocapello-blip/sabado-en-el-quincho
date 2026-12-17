"""Generador del rig cuadrúpedo de Lois con 22 huesos y 6 clips GLB (Blender 5.2 LTS).

Ejecutar con:
  blender --background --factory-startup --python arte/rig_lois.py

Produce:
  - arte/lois-rig.blend (fuente editable)
  - dist/modelos/lois-rig.glb (1 skin, 22 huesos, 6 clips a 30 fps)
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parent.parent
OUT_BLEND = ROOT / "arte" / "lois-rig.blend"
OUT_GLB = ROOT / "dist" / "modelos" / "lois-rig.glb"

FPS = 30


def to_bl(p):
    return Vector((float(p[0]), -float(p[2]), float(p[1])))


def hex_to_linear(h):
    def f(c):
        return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92

    return (
        f(int(h[0:2], 16) / 255.0),
        f(int(h[2:4], 16) / 255.0),
        f(int(h[4:6], 16) / 255.0),
    )


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def lerp(a, b, t):
    return a + (b - a) * t


def smooth(t):
    t = clamp(t)
    return t * t * (3.0 - 2.0 * t)


def ease_in_out(t):
    t = clamp(t)
    return 0.5 - 0.5 * math.cos(math.pi * t)


# ---------- Paleta de saga horneada de Lois (canela, pecho blanco, pañuelo rojo) ----------
PAL = {
    "cinnamon": "B96532",
    "saddle": "8C421C",
    "ear": "6B2F18",
    "earInner": "914326",
    "cream": "D89052",
    "white": "FFF6E2",
    "pawLine": "C4824E",
    "red": "EA362B",
    "ruby": "B51E2E",
    "medal": "FFE15E",
    "ink": "221720",
    "frost": "F2EDE2",
    "mouth": "5C2932",
    "tongue": "FF7082",
    "tongueMid": "C93652",
    "cheek": "F28A60",
}

# ---------- Esqueleto cuadrúpedo (22 huesos exactos, glTF: +X izq, +Y arriba, +Z frente) ----------
BONE_DEFS = [
    ("Root", None, (0.0, 0.00, 0.00), (0.0, 0.16, 0.00), False),
    ("Pelvis", "Root", (0.0, 0.42, -0.22), (0.0, 0.43, -0.06), True),
    ("Spine", "Pelvis", (0.0, 0.43, -0.06), (0.0, 0.46, 0.09), True),
    ("Chest", "Spine", (0.0, 0.46, 0.09), (0.0, 0.52, 0.21), True),
    ("Neck", "Chest", (0.0, 0.52, 0.21), (0.0, 0.62, 0.24), True),
    ("Head", "Neck", (0.0, 0.62, 0.24), (0.0, 0.88, 0.34), True),
    ("EarL", "Head", (0.23, 0.87, 0.22), (0.28, 0.64, 0.19), True),
    ("EarR", "Head", (-0.23, 0.87, 0.22), (-0.28, 0.64, 0.19), True),
    ("Tail1", "Pelvis", (0.0, 0.45, -0.37), (0.0, 0.60, -0.54), True),
    ("Tail2", "Tail1", (0.0, 0.60, -0.54), (0.0, 0.78, -0.50), True),
]

for side, tag in [(1.0, "L"), (-1.0, "R")]:
    # Patas delanteras (codo ligeramente atrás -Z)
    BONE_DEFS += [
        ("UpperF" + tag, "Chest", (side * 0.148, 0.370, 0.155), (side * 0.148, 0.210, 0.135), True),
        ("LowerF" + tag, "UpperF" + tag, (side * 0.148, 0.210, 0.135), (side * 0.148, 0.065, 0.165), True),
        ("PawF" + tag, "LowerF" + tag, (side * 0.148, 0.065, 0.165), (side * 0.148, 0.065, 0.275), True),
        # Patas traseras (rodilla ligeramente adelante +Z)
        ("UpperB" + tag, "Pelvis", (side * 0.148, 0.370, -0.285), (side * 0.148, 0.210, -0.255), True),
        ("LowerB" + tag, "UpperB" + tag, (side * 0.148, 0.210, -0.255), (side * 0.148, 0.065, -0.290), True),
        ("PawB" + tag, "LowerB" + tag, (side * 0.148, 0.065, -0.290), (side * 0.148, 0.065, -0.180), True),
    ]

BONE_INFO = {name: (parent, Vector(h), Vector(t), deform) for name, parent, h, t, deform in BONE_DEFS}


class SkinnedBuilder:
    def __init__(self):
        self.verts = []
        self.colors = []
        self.weights = []
        self.faces = []

    def add_vert(self, p_gltf, hex_col, wdict, ao=1.0):
        idx = len(self.verts)
        self.verts.append(to_bl(p_gltf))
        r, g, b = hex_to_linear(hex_col)
        self.colors.append((min(1.0, r * ao), min(1.0, g * ao), min(1.0, b * ao), 1.0))
        tot = sum(wdict.values())
        if tot > 1e-6:
            self.weights.append({k: v / tot for k, v in wdict.items() if v > 1e-5})
        else:
            self.weights.append({"Pelvis": 1.0})
        return idx

    def bridge(self, a, b, n):
        for j in range(n):
            k = (j + 1) % n
            self.faces.append((a + j, b + j, b + k, a + k))

    def _rot_gltf(self, p, ang):
        x, y, z = p
        rz, rx, ry = ang
        x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
        y, z = y * math.cos(rx) - z * math.sin(rx), y * math.sin(rx) + z * math.cos(rx)
        x, z = x * math.cos(ry) + z * math.sin(ry), z * math.cos(ry) - x * math.sin(ry)
        return (x, y, z)

    def _power(self, x, e):
        return math.copysign(abs(x) ** e, x) if abs(x) > 1e-8 else 0.0

    def oval(self, center, radii, col_key, w_fn, n=14, m=8, e=1.0, ang=(0.0, 0.0, 0.0)):
        hex_col = PAL.get(col_key, col_key)
        lo = len(self.verts)
        for i in range(m + 1):
            lat = (i / m - 0.5) * math.pi
            for j in (range(n) if 0 < i < m else [0]):
                lon = j / n * 2.0 * math.pi
                uv = (math.cos(lat) * math.cos(lon), math.sin(lat), math.cos(lat) * math.sin(lon))
                pt = tuple(self._power(u, e) * r for u, r in zip(uv, radii))
                no_raw = tuple(self._power(u, 2.0 - e) / max(1e-5, r) for u, r in zip(uv, radii))
                nl = math.sqrt(sum(c * c for c in no_raw)) or 1.0
                no = tuple(c / nl for c in no_raw)
                pt = self._rot_gltf(pt, ang)
                no = self._rot_gltf(no, ang)
                wp = (center[0] + pt[0], center[1] + pt[1], center[2] + pt[2])
                ao = 0.89 + 0.11 * no[1]
                w = w_fn(wp) if callable(w_fn) else w_fn
                self.add_vert(wp, hex_col, w, ao)
        for j in range(n):
            k = (j + 1) % n
            hi = lo + 1 + n * (m - 1)
            l = hi - n
            self.faces.append((lo, lo + 1 + j, lo + 1 + k))
            self.faces.append((l + j, hi, l + k))
        for i in range(m - 2):
            u = lo + 1 + i * n
            self.bridge(u, u + n, n)

    def cord(self, points, radius, col_key, w_fn, n=8, closed=False):
        hex_col = PAL.get(col_key, col_key)
        first = len(self.verts)
        L = len(points)
        u = None
        for i, p in enumerate(points):
            p_next = Vector(points[(i + 1) % L] if i < L - 1 or closed else p)
            p_prev = Vector(points[i - 1] if i > 0 or closed else p)
            v = (p_next - p_prev).normalized()
            if v.length < 1e-6:
                v = Vector((0, 1, 0))
            if u is None:
                ref = Vector((0, 0, 1)) if abs(v.z) < 0.92 else Vector((0, 1, 0))
                u = v.cross(ref).normalized()
            w_axis = u.cross(v).normalized()
            u = v.cross(w_axis).normalized()
            rad = radius[i] if isinstance(radius, (list, tuple)) else radius
            for j in range(n):
                a = j * 2.0 * math.pi / n
                b = u * math.cos(a) + w_axis * math.sin(a)
                wp = (p[0] + b.x * rad, p[1] + b.y * rad, p[2] + b.z * rad)
                ao = 0.89 + 0.11 * b.y
                w = w_fn(wp, i) if callable(w_fn) else w_fn
                self.add_vert(wp, hex_col, w, ao)
            if i:
                self.bridge(first + (i - 1) * n, first + i * n, n)
        if closed:
            self.bridge(first + (L - 1) * n, first, n)
        else:
            end = first + (L - 1) * n
            for i in range(1, n - 1):
                self.faces.append((first, first + i, first + i + 1))
                self.faces.append((end, end + i + 1, end + i))

    def ring(self, center, rx, rz, rad, col_key, w_fn, n=16):
        pts = [
            (center[0] + rx * math.cos(i / n * 2.0 * math.pi), center[1], center[2] + rz * math.sin(i / n * 2.0 * math.pi))
            for i in range(n)
        ]
        self.cord(pts, rad, col_key, lambda wp, _i: w_fn(wp) if callable(w_fn) else w_fn, 6, closed=True)

    def tube_z(self, rings_spec, n=16, cap_start=True, cap_end=True):
        """Tubo a lo largo del eje Z (lomo/cuerpo del perro) para flexión real de columna."""
        first = len(self.verts)
        for idx_r, spec in enumerate(rings_spec):
            c, rx, ry, col_top, col_bot, wdict = spec
            for j in range(n):
                a = j / n * 2.0 * math.pi
                ca, sa = math.cos(a), math.sin(a)
                wp = (c[0] + rx * ca, c[1] + ry * sa, c[2])
                col_key = col_top if sa >= -0.15 else col_bot
                ao = 0.88 + 0.12 * clamp((sa + 1.0) * 0.5)
                self.add_vert(wp, PAL.get(col_key, col_key), wdict, ao)
            if idx_r > 0:
                self.bridge(first + (idx_r - 1) * n, first + idx_r * n, n)
        if cap_start:
            c0, _, _, ct0, _, w0 = rings_spec[0]
            ci = self.add_vert((c0[0], c0[1], c0[2] - 0.03), PAL.get(ct0, ct0), w0, 0.88)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, first + j, first + k))
        if cap_end:
            c1, _, _, ct1, _, w1 = rings_spec[-1]
            last = first + (len(rings_spec) - 1) * n
            ci = self.add_vert((c1[0], c1[1], c1[2] + 0.03), PAL.get(ct1, ct1), w1, 0.96)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, last + k, last + j))

    def tube_y(self, rings_spec, n=12, cap_start=True, cap_end=True):
        """Tubo vertical a lo largo de las patas con anillos de articulación en codo/rodilla y tobillo."""
        first = len(self.verts)
        for idx_r, spec in enumerate(rings_spec):
            c, rx, rz, col_key, wdict = spec
            hex_col = PAL.get(col_key, col_key)
            for j in range(n):
                a = j / n * 2.0 * math.pi
                wp = (c[0] + rx * math.cos(a), c[1], c[2] + rz * math.sin(a))
                ao = 0.89 + 0.09 * clamp(c[1] / 0.5)
                self.add_vert(wp, hex_col, wdict, ao)
            if idx_r > 0:
                self.bridge(first + (idx_r - 1) * n, first + idx_r * n, n)
        if cap_start:
            c0, _, _, col0, w0 = rings_spec[0]
            ci = self.add_vert((c0[0], c0[1] - 0.01, c0[2]), PAL.get(col0, col0), w0, 0.85)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, first + k, first + j))
        if cap_end:
            c1, _, _, col1, w1 = rings_spec[-1]
            last = first + (len(rings_spec) - 1) * n
            ci = self.add_vert((c1[0], c1[1] + 0.01, c1[2]), PAL.get(col1, col1), w1, 0.95)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, last + j, last + k))


def body_weights(p):
    z = p[2]
    if z <= -0.14:
        return {"Pelvis": 1.0}
    if z < -0.02:
        t = smooth((z + 0.14) / 0.12)
        return {"Pelvis": 1.0 - t, "Spine": t}
    if z < 0.06:
        return {"Spine": 1.0}
    if z < 0.16:
        t = smooth((z - 0.06) / 0.10)
        return {"Spine": 1.0 - t, "Chest": t}
    return {"Chest": 1.0}


def build_lois_mesh():
    b = SkinnedBuilder()

    # ----- 1. Cuerpo continuo (cadera -> lomo -> pecho) con flexión real -----
    body_rings = [
        ((0.0, 0.415, -0.40), 0.135, 0.135, "saddle", "cinnamon", {"Pelvis": 1.0}),
        ((0.0, 0.425, -0.32), 0.215, 0.205, "saddle", "cinnamon", {"Pelvis": 1.0}),
        ((0.0, 0.430, -0.22), 0.238, 0.225, "saddle", "cinnamon", {"Pelvis": 0.95, "Spine": 0.05}),
        ((0.0, 0.425, -0.12), 0.232, 0.220, "cinnamon", "cinnamon", {"Pelvis": 0.65, "Spine": 0.35}),
        ((0.0, 0.420, -0.02), 0.225, 0.215, "cinnamon", "cinnamon", {"Pelvis": 0.20, "Spine": 0.80}),
        ((0.0, 0.435, 0.08), 0.230, 0.225, "cinnamon", "white", {"Spine": 0.40, "Chest": 0.60}),
        ((0.0, 0.455, 0.18), 0.225, 0.235, "cinnamon", "white", {"Chest": 1.0}),
        ((0.0, 0.470, 0.27), 0.170, 0.185, "white", "white", {"Chest": 1.0}),
    ]
    b.tube_z(body_rings, n=16, cap_start=True, cap_end=True)

    # Mancha canela oscura en el lomo + pecho blanco mullido
    b.oval((0.0, 0.525, -0.20), (0.195, 0.135, 0.195), "saddle", body_weights, 12, 7, 0.94)
    b.oval((0.0, 0.455, 0.195), (0.205, 0.230, 0.165), "white", {"Chest": 1.0}, 12, 7, 0.95)
    # Cuello suave
    b.oval((0.0, 0.565, 0.215), (0.145, 0.115, 0.135), "white", {"Chest": 0.45, "Neck": 0.55}, 10, 6, 0.9)

    # Pañuelo rojo de Lois con medallita dorada y moño lateral
    cw = {"Chest": 0.80, "Neck": 0.20}
    b.ring((0.0, 0.555, 0.175), 0.220, 0.198, 0.052, "red", cw, 16)
    b.ring((0.0, 0.515, 0.175), 0.214, 0.192, 0.028, "ruby", cw, 16)
    b.oval((0.0, 0.452, 0.340), (0.112, 0.115, 0.044), "red", {"Chest": 1.0}, 10, 6, 0.77, (0.75, 0.0, 0.0))
    b.oval((0.0, 0.480, 0.382), (0.040, 0.040, 0.014), "medal", {"Chest": 1.0}, 8, 6)
    b.oval((-0.222, 0.545, 0.072), (0.078, 0.068, 0.074), "ruby", cw, 10, 6)
    b.oval((-0.285, 0.515, -0.012), (0.052, 0.048, 0.112), "red", cw, 10, 7, 0.75, (0.0, -0.22, 0.59))
    b.oval((-0.250, 0.558, -0.015), (0.048, 0.040, 0.105), "red", cw, 10, 6, 0.68, (0.0, 0.37, 0.19))

    # ----- 2. Cola articulada en 2 segmentos (Tail1 -> Tail2) con punta blanca -----
    tail_pts = [
        (0.0, 0.448, -0.37),
        (0.0, 0.485, -0.49),
        (0.0, 0.555, -0.555),
        (0.0, 0.635, -0.570),
        (0.0, 0.710, -0.555),
        (0.0, 0.775, -0.520),
        (0.0, 0.818, -0.465),
    ]
    tail_r = [0.054, 0.068, 0.074, 0.072, 0.068, 0.052, 0.012]

    def tail_w(wp, idx):
        if idx <= 1:
            return {"Pelvis": 0.25, "Tail1": 0.75} if idx == 0 else {"Tail1": 1.0}
        if idx == 2:
            return {"Tail1": 0.75, "Tail2": 0.25}
        if idx == 3:
            return {"Tail1": 0.35, "Tail2": 0.65}
        return {"Tail2": 1.0}

    b.cord(tail_pts[:5], tail_r[:5], "cinnamon", tail_w, n=10)
    b.cord(tail_pts[3:], tail_r[3:], "white", lambda wp, i: tail_w(wp, i + 3), n=10)

    # ----- 3. Cabeza completa (100% Head) + Orejas colgantes articuladas (EarL / EarR) -----
    hw = {"Head": 1.0}
    b.oval((0.0, 0.775, 0.278), (0.298, 0.268, 0.270), "cinnamon", hw, 18, 10, 0.88)
    b.oval((-0.145, 0.820, 0.448), (0.125, 0.162, 0.076), "saddle", hw, 12, 8, 0.90, (0.36, -0.18, -0.57))
    # Mechón arriba de la cabeza
    b.oval((0.0, 0.960, 0.280), (0.058, 0.098, 0.082), "cinnamon", hw, 10, 6, 0.92, (-0.56, -0.22, 0.0))
    for i, tag in [(1.0, "L"), (-1.0, "R")]:
        # Orejas articuladas en EarL/EarR para rebotar al galopar y levantarse al acechar
        ew = {"Ear" + tag: 0.88, "Head": 0.12}
        b.oval((i * 0.244, 0.915, 0.228), (0.082, 0.078, 0.102), "earInner", {"Head": 0.55, "Ear" + tag: 0.45}, 10, 6)
        b.oval((i * 0.270, 0.785, 0.210), (0.092, 0.218, 0.136), "ear", ew, 12, 8, 0.85, (i * 0.21, -0.36, -0.02 * i))
        # Ojos, brillos, mejillas, cejas
        b.oval((i * 0.126, 0.812, 0.520), (0.048, 0.060, 0.028), "ink", hw, 12, 8, 1.0, (0.0, -0.11, i * 0.31))
        b.oval((i * 0.126 - 0.011, 0.832, 0.542), (0.014, 0.017, 0.009), "white", hw, 8, 6)
        b.oval((i * 0.176, 0.738, 0.494), (0.040, 0.023, 0.016), "cheek", hw, 8, 6, 1.0, (0.0, 0.0, i * 0.6))
        b.oval((i * 0.125, 0.904, 0.490), (0.042, 0.013, 0.016), "ear", hw, 10, 6, 0.81, (-i * 0.24, 0.0, i * 0.33))
        # Hocico blanco cachetudo
        b.oval((i * 0.056, 0.710, 0.548), (0.092, 0.082, 0.086), "white", hw, 14, 8, 0.94)
    # Boca, lengua y nariz
    b.oval((0.0, 0.638, 0.532), (0.098, 0.080, 0.062), "mouth", hw, 12, 8)
    b.oval((0.0, 0.614, 0.582), (0.056, 0.084, 0.032), "tongue", hw, 10, 8, 0.80, (0.0, -0.31, 0.0))
    b.cord([(0.0, 0.586, 0.624), (0.0, 0.626, 0.613)], 0.005, "tongueMid", lambda wp, _i: hw, 5)
    b.oval((0.0, 0.755, 0.624), (0.070, 0.052, 0.048), "ink", hw, 12, 8, 0.75)
    b.oval((-0.018, 0.774, 0.668), (0.020, 0.011, 0.006), "frost", hw, 8, 5)

    # ----- 4. Cuatro patas articuladas con rodilla/codo y patita blanca plana en y = 0.000 -----
    for side, tag in [(1.0, "L"), (-1.0, "R")]:
        for key, parent_b in [("F", "Chest"), ("B", "Pelvis")]:
            ub = "Upper" + key + tag
            lb = "Lower" + key + tag
            pb = "Paw" + key + tag
            p0 = BONE_INFO[ub][1]
            p1 = BONE_INFO[lb][1]
            p2 = BONE_INFO[pb][1]

            def leg_pt(u):
                return p0.lerp(p1, u) if u <= 1.0 else p1.lerp(p2, u - 1.0)

            leg_rings = [
                (leg_pt(0.00), 0.090, 0.094, "cinnamon", {parent_b: 0.35, ub: 0.65}),
                (leg_pt(0.32), 0.084, 0.088, "cinnamon", {ub: 1.0}),
                (leg_pt(0.74), 0.078, 0.082, "cinnamon", {ub: 0.78, lb: 0.22}),
                (leg_pt(1.00), 0.075, 0.079, "cinnamon", {ub: 0.50, lb: 0.50}),
                (leg_pt(1.26), 0.073, 0.077, "cinnamon", {ub: 0.22, lb: 0.78}),
                (leg_pt(1.62), 0.074, 0.078, "white", {lb: 1.0}),
                (leg_pt(1.94), 0.078, 0.084, "white", {lb: 0.35, pb: 0.65}),
            ]
            b.tube_y(leg_rings, n=12, cap_start=True, cap_end=True)

            # Patita blanca apoyada exacto en y = 0.000 (centro y=0.062, ry=0.062 -> toca 0.000!)
            px, pz = p2.x, p2.z + 0.025
            b.oval((px, 0.062, pz), (0.094, 0.062, 0.118), "white", {pb: 1.0}, 12, 8, 0.68)
            for dx in (-0.032, 0.032):
                b.oval((px + dx, 0.055, pz + 0.110), (0.009, 0.026, 0.009), "pawLine", {pb: 1.0}, 6, 4)

    return b


# ---------- Cinemática inversa 2 huesos + solver exacto en espacio glTF ----------
M_G2B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
M_B2G = M_G2B.transposed()


def rot_from_gltf_euler(rx_deg=0.0, ry_deg=0.0, rz_deg=0.0):
    return Euler((math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg)), "YXZ").to_matrix()


def frame_from_y_and_pole(y_dir, pole_hint):
    y = y_dir.normalized()
    z = pole_hint - y * pole_hint.dot(y)
    if z.length < 1e-5:
        alt = Vector((0, 0, 1)) if abs(y.z) < 0.9 else Vector((1, 0, 0))
        z = alt - y * alt.dot(y)
    z.normalize()
    x = y.cross(z).normalized()
    z = x.cross(y).normalized()
    return Matrix(((x.x, y.x, z.x), (x.y, y.y, z.y), (x.z, y.z, z.z)))


def solve_two_bone_ik(root_pos, target_pos, L1, L2, pole_dir):
    d_vec = target_pos - root_pos
    dist = d_vec.length
    max_d = (L1 + L2) * 0.999
    min_d = abs(L1 - L2) + 0.002
    if dist < 1e-6:
        d_dir = Vector((0, -1, 0))
        dist = min_d
    else:
        d_dir = d_vec / dist
        dist = clamp(dist, min_d, max_d)
    eff_target = root_pos + d_dir * dist
    cos_a = clamp((L1 * L1 + dist * dist - L2 * L2) / (2.0 * L1 * dist), -1.0, 1.0)
    sin_a = math.sqrt(max(0.0, 1.0 - cos_a * cos_a))
    p_perp = pole_dir - d_dir * pole_dir.dot(d_dir)
    if p_perp.length < 1e-5:
        p_perp = Vector((0, 0, -1)) - d_dir * (-d_dir.z)
    p_perp.normalize()
    mid_pos = root_pos + d_dir * (L1 * cos_a) + p_perp * (L1 * sin_a)
    return mid_pos, eff_target


class QuadrupedSolver:
    def __init__(self, arm_obj, rest_mats, rest_heads, rest_tails):
        self.arm_obj = arm_obj
        self.rest_R = {k: m.to_3x3() for k, m in rest_mats.items()}
        self.rest_local_R = {}
        self.rest_offset_b = {}
        self.rest_head_g = {}
        self.rest_tail_g = {}
        self.rest_len = {}
        for name, parent, h, t, _ in BONE_DEFS:
            hv, tv = Vector(h), Vector(t)
            self.rest_head_g[name] = hv
            self.rest_tail_g[name] = tv
            self.rest_len[name] = (tv - hv).length
            if parent:
                self.rest_local_R[name] = self.rest_R[parent].transposed() @ self.rest_R[name]
                self.rest_offset_b[name] = self.rest_R[parent].transposed() @ (rest_heads[name] - rest_heads[parent])
            else:
                self.rest_local_R[name] = self.rest_R[name].copy()
                self.rest_offset_b[name] = rest_heads[name].copy()

    def apply_pose_and_keyframe(self, frame, pose):
        bpy.context.scene.frame_set(frame)
        world_R_g = {"Root": Matrix.Identity(3)}
        world_pos_g = {"Root": Vector((0, 0, 0))}

        pelvis_off = Vector(pose.get("pelvis_offset", (0, 0, 0)))
        world_R_g["Pelvis"] = rot_from_gltf_euler(*pose.get("pelvis_rot", (0, 0, 0)))
        world_pos_g["Pelvis"] = self.rest_head_g["Pelvis"] + pelvis_off

        def chain(name, parent, local_rot_deg):
            R_loc = rot_from_gltf_euler(*local_rot_deg)
            world_R_g[name] = world_R_g[parent] @ R_loc
            off = self.rest_head_g[name] - self.rest_head_g[parent]
            world_pos_g[name] = world_pos_g[parent] + world_R_g[parent] @ off

        chain("Spine", "Pelvis", pose.get("spine_rot", (0, 0, 0)))
        chain("Chest", "Spine", pose.get("chest_rot", (0, 0, 0)))
        chain("Neck", "Chest", pose.get("neck_rot", (0, 0, 0)))
        chain("Head", "Neck", pose.get("head_rot", (0, 0, 0)))
        chain("EarL", "Head", pose.get("earL_rot", (0, 0, 0)))
        chain("EarR", "Head", pose.get("earR_rot", (0, 0, 0)))
        chain("Tail1", "Pelvis", pose.get("tail1_rot", (0, 0, 0)))
        chain("Tail2", "Tail1", pose.get("tail2_rot", (0, 0, 0)))

        # 4 patas con IK analítico exacto
        paws = pose.get("paws", {})
        for side, tag in [(1.0, "L"), (-1.0, "R")]:
            for key, parent_b, pole_vec in [
                ("F", "Chest", Vector((side * 0.08, -0.05, -1.0)).normalized()),
                ("B", "Pelvis", Vector((side * 0.08, -0.05, 1.0)).normalized()),
            ]:
                ub = "Upper" + key + tag
                lb = "Lower" + key + tag
                pb_n = "Paw" + key + tag
                hip_w = world_pos_g[parent_b] + world_R_g[parent_b] @ (self.rest_head_g[ub] - self.rest_head_g[parent_b])
                world_pos_g[ub] = hip_w
                default_t = self.rest_head_g[pb_n].copy()
                target, paw_pitch = paws.get(key + tag, (default_t, 0.0))
                L1, L2 = self.rest_len[ub], self.rest_len[lb]
                mid_pos, ankle_pos = solve_two_bone_ik(hip_w, Vector(target), L1, L2, pole_vec)
                world_pos_g[lb] = mid_pos
                world_pos_g[pb_n] = ankle_pos

                for bname, pa, pb_pos in [(ub, hip_w, mid_pos), (lb, mid_pos, ankle_pos)]:
                    rest_dir = (self.rest_tail_g[bname] - self.rest_head_g[bname]).normalized()
                    cur_dir = (pb_pos - pa).normalized()
                    F_rest = frame_from_y_and_pole(rest_dir, pole_vec)
                    F_cur = frame_from_y_and_pole(cur_dir, pole_vec)
                    world_R_g[bname] = F_cur @ F_rest.transposed()

                world_R_g[pb_n] = rot_from_gltf_euler(paw_pitch, 0.0, 0.0)

        R_bl = {n: M_G2B @ world_R_g[n] @ M_B2G @ self.rest_R[n] for n, _, _, _, _ in BONE_DEFS}
        pos_bl = {n: to_bl(world_pos_g[n]) for n, _, _, _, _ in BONE_DEFS}

        for name, parent, _, _, _ in BONE_DEFS:
            pb = self.arm_obj.pose.bones[name]
            if parent:
                R_local = R_bl[parent].transposed() @ R_bl[name]
                Q_pose = (self.rest_local_R[name].transposed() @ R_local).to_quaternion()
                if name == "Pelvis":
                    p_rel = R_bl[parent].transposed() @ (pos_bl[name] - pos_bl[parent])
                    pb.location = self.rest_local_R[name].transposed() @ (p_rel - self.rest_offset_b[name])
                    pb.keyframe_insert(data_path="location", frame=frame)
                else:
                    pb.location = Vector((0, 0, 0))
            else:
                Q_pose = (self.rest_local_R[name].transposed() @ R_bl[name]).to_quaternion()
                pb.location = Vector((0, 0, 0))
            Q_pose.normalize()
            pb.rotation_quaternion = Q_pose
            pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)


def create_scene_objects():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS

    arm_data = bpy.data.armatures.new("LoisArmature")
    arm_obj = bpy.data.objects.new("Lois", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    ebones = {}
    for name, parent, h, t, deform in BONE_DEFS:
        eb = arm_data.edit_bones.new(name)
        eb.head = to_bl(h)
        eb.tail = to_bl(t)
        eb.use_deform = deform
        eb.use_connect = False
        ebones[name] = eb
    for name, parent, _, _, _ in BONE_DEFS:
        if parent:
            ebones[name].parent = ebones[parent]

    rest_mats, rest_heads, rest_tails = {}, {}, {}
    for name, _, _, _, _ in BONE_DEFS:
        eb = ebones[name]
        rest_mats[name] = eb.matrix.copy()
        rest_heads[name] = eb.head.copy()
        rest_tails[name] = eb.tail.copy()

    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"

    builder = build_lois_mesh()
    mesh_data = bpy.data.meshes.new("LoisMesh")
    mesh_obj = bpy.data.objects.new("LoisMesh", mesh_data)
    bpy.context.scene.collection.objects.link(mesh_obj)

    bm = bmesh.new()
    bm_verts = [bm.verts.new(v) for v in builder.verts]
    bm.verts.ensure_lookup_table()
    for f in builder.faces:
        try:
            bm.faces.new([bm_verts[i] for i in f])
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh_data)
    bm.free()

    for poly in mesh_data.polygons:
        poly.use_smooth = True

    col_attr = mesh_data.color_attributes.new(name="Color", type="FLOAT_COLOR", domain="POINT")
    for i, c in enumerate(builder.colors):
        col_attr.data[i].color = c
    mesh_data.color_attributes.active_color_index = 0
    mesh_data.color_attributes.render_color_index = 0

    # Material PBR mate cálido (pelaje de fieltro estilizado)
    mat = bpy.data.materials.new(name="LoisMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.88
    nt.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
    mesh_data.materials.append(mat)

    for name, _, _, _, deform in BONE_DEFS:
        if deform:
            mesh_obj.vertex_groups.new(name=name)
    for vi, wdict in enumerate(builder.weights):
        items = sorted(wdict.items(), key=lambda kv: -kv[1])[:4]
        tot = sum(v for _, v in items) or 1.0
        for bn, w in items:
            vg = mesh_obj.vertex_groups.get(bn)
            if vg:
                vg.add([vi], w / tot, "REPLACE")

    mesh_obj.parent = arm_obj
    mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj

    print(f"Lois construida: {len(builder.verts)} vertices, {len(builder.faces)} caras, {len(BONE_DEFS)} huesos", flush=True)
    return arm_obj, mesh_obj, rest_mats, rest_heads, rest_tails


def quad_paw(phase, side, z0, stride=0.28, lift_h=0.095, stance_x=0.148):
    p = phase % 1.0
    y0 = 0.065
    if p < 0.5:
        u = p / 0.5
        z = z0 + lerp(stride * 0.5, -stride * 0.5, u)
        pitch = lerp(-14.0, 18.0, smooth(u)) if (u < 0.16 or u > 0.84) else 0.0
        y = y0 + (0.025 * smooth((u - 0.84) / 0.16) if u > 0.84 else 0.0)
        return (Vector((side * stance_x, y, z)), pitch)
    else:
        u = (p - 0.5) / 0.5
        z = z0 + lerp(-stride * 0.5, stride * 0.5, ease_in_out(u))
        arc = math.sin(u * math.pi) ** 0.85
        pitch = lerp(18.0, -14.0, smooth(u))
        toe = max(0.0, math.sin(math.radians(pitch)) * 0.09)
        return (Vector((side * stance_x, y0 + max(lift_h * arc, toe), z)), pitch)


def bake_action(solver, name, num_frames, pose_fn, loop=True):
    arm_obj = solver.arm_obj
    if arm_obj.animation_data is None:
        arm_obj.animation_data_create()
    action = bpy.data.actions.new(name=name)
    arm_obj.animation_data.action = action
    for f in range(num_frames + 1):
        u = (f % num_frames) / float(num_frames) if loop else f / float(num_frames)
        solver.apply_pose_and_keyframe(f, pose_fn(u))
    action.use_fake_user = True
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, 0, action)
    strip.name = name
    track.mute = True
    print(f"  Clip Lois '{name}': {num_frames} frames ({num_frames / FPS:.2f}s, loop={loop})", flush=True)


def build_all_animations(solver):
    # 1. IDLE (2.00s loop): respiración feliz, cola moviéndose con overlapping, ladeito de cabeza y orejas vivas
    def pose_idle(u):
        a = 2.0 * math.pi * u
        wag = math.sin(2.0 * a)
        wag2 = math.sin(2.0 * a - 0.65)
        br = math.sin(a)
        tilt = math.sin(a + 0.4)
        return {
            "pelvis_offset": (0.008 * wag, -0.008 + 0.006 * br, 0.0),
            "pelvis_rot": (0.0, 4.0 * wag, -2.0 * wag),
            "spine_rot": (-2.0 * br, -3.0 * wag, 0.0),
            "chest_rot": (2.5 * br, 0.0, 0.0),
            "neck_rot": (-4.0 + 3.0 * br, 6.0 * tilt, 0.0),
            "head_rot": (-5.0 + 3.0 * br, 10.0 * tilt, 8.0 * tilt),
            "earL_rot": (0.0, 0.0, 6.0 + 5.0 * br),
            "earR_rot": (0.0, 0.0, -6.0 - 5.0 * br),
            "tail1_rot": (-8.0, 28.0 * wag, 0.0),
            "tail2_rot": (-6.0, 34.0 * wag2, 0.0),
            "paws": {
                "FL": (Vector((0.148, 0.065, 0.165)), 0.0),
                "FR": (Vector((-0.148, 0.065, 0.165)), 0.0),
                "BL": (Vector((0.148, 0.065, -0.290)), 0.0),
                "BR": (Vector((-0.148, 0.065, -0.290)), 0.0),
            },
        }

    # 2. ACECHAR (0.80s loop): agachada de caza inconfundible! Pecho abajo, cola tensa vibrando, mirada fija en la tabla
    def pose_acechar(u):
        a = 2.0 * math.pi * u
        twitch = math.sin(3.0 * a)
        breath = math.sin(a)
        return {
            "pelvis_offset": (0.0, 0.002 + 0.010 * breath, -0.03),
            "pelvis_rot": (14.0, 0.0, 0.0),
            "spine_rot": (9.0, 0.0, 0.0),
            "chest_rot": (5.0 + 2.0 * breath, 0.0, 0.0),
            "neck_rot": (-20.0, 0.0, 0.0),
            "head_rot": (-13.0 + 2.0 * breath, 5.0 * math.sin(a), 0.0),
            "earL_rot": (-18.0, 0.0, 14.0 + 4.0 * twitch),
            "earR_rot": (-18.0, 0.0, -14.0 - 4.0 * twitch),
            "tail1_rot": (22.0, 24.0 * twitch, 0.0),
            "tail2_rot": (14.0, 30.0 * math.sin(3.0 * a - 0.5), 0.0),
            "paws": {
                "FL": (Vector((0.168, 0.065, 0.245)), 0.0),
                "FR": (Vector((-0.168, 0.065, 0.245)), 0.0),
                "BL": (Vector((0.155, 0.065, -0.320)), 0.0),
                "BR": (Vector((-0.155, 0.065, -0.320)), 0.0),
            },
        }

    # 3. TROTAR (0.50s loop): trote diagonal vivo (FL+BR vs FR+BL) con rebote suave y orejas flameando
    def pose_trotar(u):
        a = 2.0 * math.pi * u
        bob = -math.cos(2.0 * a) * 0.024 - 0.015
        wag = math.sin(a)
        return {
            "pelvis_offset": (math.sin(a) * 0.016, bob, 0.0),
            "pelvis_rot": (3.0 + 4.0 * math.cos(2 * a), math.cos(a) * 7.0, -math.sin(a) * 5.0),
            "spine_rot": (2.0, -math.cos(a) * 6.0, math.sin(a) * 4.0),
            "chest_rot": (2.0 - 3.0 * math.cos(2 * a), -math.cos(a) * 5.0, 0.0),
            "neck_rot": (-4.0, 0.0, 0.0),
            "head_rot": (-6.0 + 4.0 * math.cos(2 * a - 0.4), 0.0, -math.sin(a) * 4.0),
            "earL_rot": (8.0 + 12.0 * math.sin(2 * a - 0.5), 0.0, 14.0 + 10.0 * math.cos(2 * a)),
            "earR_rot": (8.0 + 12.0 * math.sin(2 * a - 0.5), 0.0, -14.0 - 10.0 * math.cos(2 * a)),
            "tail1_rot": (-10.0, 32.0 * wag, 0.0),
            "tail2_rot": (-8.0, 38.0 * math.sin(a - 0.6), 0.0),
            "paws": {
                "FL": quad_paw(u, 1.0, 0.165, stride=0.28, lift_h=0.095),
                "BR": quad_paw(u, -1.0, -0.290, stride=0.28, lift_h=0.095),
                "FR": quad_paw(u + 0.5, -1.0, 0.165, stride=0.28, lift_h=0.095),
                "BL": quad_paw(u + 0.5, 1.0, -0.290, stride=0.28, lift_h=0.095),
            },
        }

    # 4. GALOPAR (0.40s loop): galope real de 4 tiempos con arqueo de columna, fase aérea y orejas hacia atrás
    def pose_galopar(u):
        a = 2.0 * math.pi * u
        # u=0..0.5 estiramiento en vuelo; u=0.5..1.0 compresión/recolección
        air = max(0.0, math.sin(a))
        flex = -math.cos(a)  # +1 agrupada, -1 estirada
        return {
            "pelvis_offset": (0.0, -0.025 + 0.075 * air, 0.0),
            "pelvis_rot": (16.0 * flex + 6.0, 0.0, 0.0),
            "spine_rot": (14.0 * flex, 0.0, 0.0),
            "chest_rot": (-16.0 * flex + 4.0, 0.0, 0.0),
            "neck_rot": (-10.0 - 6.0 * flex, 0.0, 0.0),
            "head_rot": (-8.0 + 6.0 * math.sin(a - 0.5), 0.0, 0.0),
            "earL_rot": (24.0 + 14.0 * math.sin(a - 0.5), 0.0, 26.0 + 12.0 * air),
            "earR_rot": (24.0 + 14.0 * math.sin(a - 0.5), 0.0, -26.0 - 12.0 * air),
            "tail1_rot": (26.0 - 10.0 * flex, 18.0 * math.sin(2 * a), 0.0),
            "tail2_rot": (18.0, 24.0 * math.sin(2 * a - 0.5), 0.0),
            "paws": {
                "FL": quad_paw(u + 0.00, 1.0, 0.185, stride=0.36, lift_h=0.145),
                "FR": quad_paw(u + 0.12, -1.0, 0.185, stride=0.36, lift_h=0.145),
                "BL": quad_paw(u + 0.52, 1.0, -0.295, stride=0.36, lift_h=0.145),
                "BR": quad_paw(u + 0.64, -1.0, -0.295, stride=0.36, lift_h=0.145),
            },
        }

    # 5. SALTAR_COMER (0.90s loop): festejo glotón comiendo el asado caído, cabeza picoteando rápido y cola a mil
    def pose_saltar_comer(u):
        a = 2.0 * math.pi * u
        chomp = math.sin(3.0 * a)
        wag = math.sin(4.0 * a)
        return {
            "pelvis_offset": (0.014 * wag, -0.006 + 0.012 * abs(chomp), 0.0),
            "pelvis_rot": (8.0, 9.0 * wag, -4.0 * wag),
            "spine_rot": (8.0, -5.0 * wag, 0.0),
            "chest_rot": (9.0, 0.0, 0.0),
            "neck_rot": (9.0 + 9.0 * chomp, 0.0, 0.0),
            "head_rot": (12.0 + 12.0 * chomp, 9.0 * math.sin(2 * a), 0.0),
            "earL_rot": (-10.0 + 10.0 * chomp, 0.0, 18.0),
            "earR_rot": (-10.0 + 10.0 * chomp, 0.0, -18.0),
            "tail1_rot": (-14.0, 44.0 * wag, 0.0),
            "tail2_rot": (-10.0, 48.0 * math.sin(4.0 * a - 0.5), 0.0),
            "paws": {
                "FL": (Vector((0.165, 0.065, 0.215)), 0.0),
                "FR": (Vector((-0.165, 0.065, 0.215)), 0.0),
                "BL": (Vector((0.152, 0.065, -0.305)), 0.0),
                "BR": (Vector((-0.152, 0.065, -0.305)), 0.0),
            },
        }

    # 6. FESTEJO (0.80s loop): saltitos alegres levantando patitas delanteras, orejas arriba y cola feliz
    def pose_festejo(u):
        a = 2.0 * math.pi * u
        hop = max(0.0, math.sin(a))
        wag = math.sin(3.0 * a)
        return {
            "pelvis_offset": (0.0, -0.03 + 0.16 * hop, 0.0),
            "pelvis_rot": (-16.0 * hop, 6.0 * wag, 0.0),
            "spine_rot": (-8.0 * hop, 0.0, 0.0),
            "chest_rot": (-10.0 * hop, 0.0, 0.0),
            "neck_rot": (-10.0 * hop, 0.0, 0.0),
            "head_rot": (-12.0 - 8.0 * hop, 10.0 * math.sin(a), 6.0 * wag),
            "earL_rot": (-12.0 * hop, 0.0, 28.0 * hop + 8.0),
            "earR_rot": (-12.0 * hop, 0.0, -28.0 * hop - 8.0),
            "tail1_rot": (-22.0, 42.0 * wag, 0.0),
            "tail2_rot": (-14.0, 44.0 * math.sin(3.0 * a - 0.5), 0.0),
            "paws": {
                "FL": (Vector((0.160, 0.065 + 0.22 * hop, 0.195 + 0.05 * hop)), 24.0 * hop),
                "FR": (Vector((-0.160, 0.065 + 0.22 * hop, 0.195 + 0.05 * hop)), 24.0 * hop),
                "BL": (Vector((0.155, 0.065 + 0.11 * hop, -0.295)), 16.0 * hop),
                "BR": (Vector((-0.155, 0.065 + 0.11 * hop, -0.295)), 16.0 * hop),
            },
        }

    bake_action(solver, "idle", 60, pose_idle, loop=True)
    bake_action(solver, "acechar", 24, pose_acechar, loop=True)
    bake_action(solver, "trotar", 15, pose_trotar, loop=True)
    bake_action(solver, "galopar", 12, pose_galopar, loop=True)
    bake_action(solver, "saltar_comer", 27, pose_saltar_comer, loop=True)
    bake_action(solver, "festejo", 24, pose_festejo, loop=True)
    solver.arm_obj.animation_data.action = bpy.data.actions["idle"]


def main():
    arm_obj, mesh_obj, rest_mats, rest_heads, rest_tails = create_scene_objects()
    solver = QuadrupedSolver(arm_obj, rest_mats, rest_heads, rest_tails)
    build_all_animations(solver)

    OUT_BLEND.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
    print(f"Guardado .blend: {OUT_BLEND}", flush=True)

    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=str(OUT_GLB),
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_texcoords=False,
        export_normals=True,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_materials="EXPORT",
        export_skins=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_frame_step=1,
        export_force_sampling=True,
        export_anim_slide_to_zero=True,
        export_optimize_animation_size=True,
    )
    print(f"Exportado GLB: {OUT_GLB} ({OUT_GLB.stat().st_size / 1024.0:.1f} KB)", flush=True)


if __name__ == "__main__":
    main()
