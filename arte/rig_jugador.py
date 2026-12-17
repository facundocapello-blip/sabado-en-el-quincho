"""Generador del actor articulado con esqueleto y 9 clips (Blender 5.2 LTS).

Ejecutar con:
  blender --background --factory-startup --python arte/rig_jugador.py

Produce:
  - arte/jugador-rig.blend (fuente editable)
  - dist/modelos/jugador-rig.glb (modelo con Armature + skin + 9 animaciones)
"""
import math
import os
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parent.parent
OUT_BLEND = ROOT / "arte" / "jugador-rig.blend"
OUT_GLB = ROOT / "dist" / "modelos" / "jugador-rig.glb"

FPS = 30

# ---------- Conversión glTF (+X izq, +Y arriba, +Z frente) <-> Blender (+X, -Y frente, +Z arriba) ----------
def to_bl(p):
    return Vector((float(p[0]), -float(p[2]), float(p[1])))


def from_bl(v):
    return Vector((v.x, v.z, -v.y))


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


def ease_out(t):
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_in_out(t):
    t = clamp(t)
    return 0.5 - 0.5 * math.cos(math.pi * t)


# ---------- Paleta del jugador (idéntica a arte/taller.py) ----------
PAL = {
    "skin": "E8A77E",
    "skinShadow": "D58C66",
    "cheek": "DF8465",
    "stubble": "C58B6D",
    "stubbleDark": "8A5D4B",
    "lip": "D9846B",
    "hair": "1D1B21",
    "hairSoft": "25232B",
    "whiteLock": "EEF1F4",
    "silverLock": "B9C0C9",
    "eye": "21171B",
    "ivory": "FFF6E4",
    "tee": "23262F",
    "teeDark": "171920",
    "teeStitch": "373B48",
    "pants": "1C1F27",
    "pantsCuff": "2B303C",
    "shoe": "242731",
}

# ---------- Definición del esqueleto en espacio glTF (metros, pies en y=0, frente +Z) ----------
# (nombre, padre, cabeza_gltf, cola_gltf, deform)
BONE_DEFS = [
    ("Root", None, (0.0, 0.00, 0.00), (0.0, 0.20, 0.00), False),
    ("Pelvis", "Root", (0.0, 0.43, 0.00), (0.0, 0.56, 0.00), True),
    ("Spine", "Pelvis", (0.0, 0.56, 0.00), (0.0, 0.72, 0.00), True),
    ("Chest", "Spine", (0.0, 0.72, 0.00), (0.0, 0.92, 0.00), True),
    ("Neck", "Chest", (0.0, 0.92, 0.00), (0.0, 0.99, 0.00), True),
    ("Head", "Neck", (0.0, 0.99, 0.00), (0.0, 1.56, 0.00), True),
    ("Grip", "Chest", (0.0, 0.88, 0.56), (0.0, 0.88, 0.74), False),
]

for side, tag in [(1.0, "L"), (-1.0, "R")]:
    BONE_DEFS += [
        ("Shoulder" + tag, "Chest", (side * 0.10, 0.86, 0.00), (side * 0.26, 0.86, 0.00), True),
        ("UpperArm" + tag, "Shoulder" + tag, (side * 0.26, 0.86, 0.00), (side * 0.30, 0.615, -0.015), True),
        ("Forearm" + tag, "UpperArm" + tag, (side * 0.30, 0.615, -0.015), (side * 0.32, 0.395, 0.015), True),
        ("Hand" + tag, "Forearm" + tag, (side * 0.32, 0.395, 0.015), (side * 0.32, 0.305, 0.035), True),
        ("Thigh" + tag, "Pelvis", (side * 0.138, 0.435, 0.00), (side * 0.138, 0.245, 0.015), True),
        ("Shin" + tag, "Thigh" + tag, (side * 0.138, 0.245, 0.015), (side * 0.138, 0.075, 0.00), True),
        ("Foot" + tag, "Shin" + tag, (side * 0.138, 0.075, 0.00), (side * 0.138, 0.075, 0.19), True),
    ]

BONE_INFO = {name: (parent, Vector(h), Vector(t), deform) for name, parent, h, t, deform in BONE_DEFS}


# ---------- Constructor de malla con colores por vértice y pesos exactos ----------
class SkinnedBuilder:
    def __init__(self):
        self.verts = []      # lista de Vector (Blender space)
        self.colors = []     # lista de (r, g, b, 1.0) lineal
        self.weights = []    # lista de dict {bone_name: weight}
        self.faces = []      # lista de tuplas de índices

    def add_vert(self, p_gltf, hex_col, wdict, ao=1.0):
        idx = len(self.verts)
        self.verts.append(to_bl(p_gltf))
        r, g, b = hex_to_linear(hex_col)
        self.colors.append((min(1.0, r * ao), min(1.0, g * ao), min(1.0, b * ao), 1.0))
        # Normalizar pesos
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
                ao = 0.905 + 0.095 * no[1]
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

    def cord(self, points, radius, col_key, w_fn, n=7, closed=False):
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
                ao = 0.90 + 0.10 * b.y
                w = w_fn(wp) if callable(w_fn) else w_fn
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

    def ring(self, center, rx, rz, rad, col_key, w_fn, n=18):
        pts = [
            (center[0] + rx * math.cos(i / n * 2.0 * math.pi), center[1], center[2] + rz * math.sin(i / n * 2.0 * math.pi))
            for i in range(n)
        ]
        self.cord(pts, rad, col_key, w_fn, 6, closed=True)

    def tube(self, rings_spec, n=16, cap_start=True, cap_end=True):
        """Crea un tubo continuo suave con anillos de articulación reales.
        Cada elemento de rings_spec: (center_gltf, rx, rz, col_key, wdict, extra_pitch_x)
        """
        first = len(self.verts)
        for idx_r, spec in enumerate(rings_spec):
            c, rx, rz, col_key, wdict = spec[:5]
            hex_col = PAL.get(col_key, col_key)
            for j in range(n):
                a = j / n * 2.0 * math.pi
                ca, sa = math.cos(a), math.sin(a)
                wp = (c[0] + rx * ca, c[1], c[2] + rz * sa)
                # Normal lateral suave + leve AO vertical
                ao = 0.91 + 0.07 * clamp((c[1] - 0.1) / 1.0)
                self.add_vert(wp, hex_col, wdict, ao)
            if idx_r > 0:
                self.bridge(first + (idx_r - 1) * n, first + idx_r * n, n)
        if cap_start:
            c0, _, _, col0, w0 = rings_spec[0][:5]
            ci = self.add_vert((c0[0], c0[1] - 0.01, c0[2]), PAL.get(col0, col0), w0, 0.85)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, first + k, first + j))
        if cap_end:
            c1, _, _, col1, w1 = rings_spec[-1][:5]
            last = first + (len(rings_spec) - 1) * n
            ci = self.add_vert((c1[0], c1[1] + 0.01, c1[2]), PAL.get(col1, col1), w1, 0.96)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, last + j, last + k))


def torso_weights(p):
    y = p[1]
    if y <= 0.48:
        return {"Pelvis": 1.0}
    if y < 0.60:
        t = smooth((y - 0.48) / 0.12)
        return {"Pelvis": 1.0 - t, "Spine": t}
    if y < 0.67:
        return {"Spine": 1.0}
    if y < 0.79:
        t = smooth((y - 0.67) / 0.12)
        return {"Spine": 1.0 - t, "Chest": t}
    if y < 0.92:
        return {"Chest": 1.0}
    t = smooth((y - 0.92) / 0.07)
    return {"Chest": 1.0 - t, "Neck": t}


def build_character_mesh():
    b = SkinnedBuilder()

    # ----- 1. Torso continuo (cadera → cintura → pecho → cuello) con anillos para flexión suave -----
    torso_rings = [
        ((0.0, 0.365, 0.00), 0.215, 0.165, "pants", {"Pelvis": 1.0}),
        ((0.0, 0.415, 0.00), 0.250, 0.195, "pants", {"Pelvis": 1.0}),
        ((0.0, 0.455, 0.00), 0.258, 0.200, "pants", {"Pelvis": 0.92, "Spine": 0.08}),
        ((0.0, 0.475, 0.00), 0.264, 0.206, "teeDark", {"Pelvis": 0.75, "Spine": 0.25}),
        ((0.0, 0.515, 0.00), 0.270, 0.212, "tee", {"Pelvis": 0.45, "Spine": 0.55}),
        ((0.0, 0.575, 0.00), 0.278, 0.218, "tee", {"Pelvis": 0.10, "Spine": 0.90}),
        ((0.0, 0.640, 0.00), 0.286, 0.222, "tee", {"Spine": 0.65, "Chest": 0.35}),
        ((0.0, 0.715, 0.00), 0.292, 0.222, "tee", {"Spine": 0.25, "Chest": 0.75}),
        ((0.0, 0.790, 0.00), 0.285, 0.215, "tee", {"Chest": 1.0}),
        ((0.0, 0.855, 0.00), 0.265, 0.198, "tee", {"Chest": 1.0}),
        ((0.0, 0.900, 0.00), 0.215, 0.172, "tee", {"Chest": 0.95, "Neck": 0.05}),
        ((0.0, 0.925, 0.00), 0.165, 0.150, "skin", {"Chest": 0.55, "Neck": 0.45}),
        ((0.0, 0.985, 0.00), 0.155, 0.145, "skin", {"Neck": 0.75, "Head": 0.25}),
    ]
    b.tube(torso_rings, n=22, cap_start=True, cap_end=True)
    # Ruedo de remera y cuello redondo con pespunte
    b.ring((0.0, 0.472, 0.0), 0.265, 0.207, 0.017, "teeDark", {"Pelvis": 0.75, "Spine": 0.25}, 20)
    b.ring((0.0, 0.914, 0.006), 0.205, 0.174, 0.025, "teeDark", {"Chest": 0.9, "Neck": 0.1}, 18)
    b.ring((0.0, 0.896, 0.008), 0.212, 0.180, 0.008, "teeStitch", {"Chest": 1.0}, 18)

    # ----- 2. Cabeza completa (100% peso en Head, mismos rasgos reconocibles que taller.py) -----
    hw = {"Head": 1.0}
    b.oval((0.0, 1.314, 0.008), (0.404, 0.340, 0.362), "skin", hw, 24, 14, 0.82)
    b.oval((0.0, 1.158, 0.034), (0.348, 0.136, 0.318), "stubble", hw, 20, 10, 0.84)
    b.oval((0.0, 1.116, 0.135), (0.215, 0.088, 0.215), "stubble", hw, 16, 8, 0.84)
    b.oval((0.0, 1.174, 0.349), (0.036, 0.016, 0.014), "stubbleDark", hw, 8, 5, 0.85)
    b.oval((0.0, 1.434, -0.068), (0.418, 0.296, 0.348), "hair", hw, 22, 12, 0.88)
    b.oval((0.0, 1.592, -0.015), (0.378, 0.154, 0.338), "hair", hw, 20, 10, 0.88)
    for i in (1.0, -1.0):
        b.oval((i * 0.398, 1.292, 0.004), (0.068, 0.092, 0.072), "skin", hw, 10, 8)
        b.oval((i * 0.421, 1.293, 0.056), (0.029, 0.044, 0.022), "skinShadow", hw, 8, 6)
        b.oval((i * 0.376, 1.388, 0.078), (0.044, 0.114, 0.072), "hair", hw, 10, 8, 0.76)
        b.oval((i * 0.158, 1.350, 0.356), (0.044, 0.052, 0.025), "eye", hw, 14, 8, 1.0, (0.0, 0.0, 0.22 * i))
        b.oval((i * 0.158 - 0.011, 1.368, 0.378), (0.012, 0.013, 0.007), "ivory", hw, 8, 6)
        b.oval((i * 0.238, 1.262, 0.308), (0.052, 0.024, 0.018), "cheek", hw, 10, 6, 1.0, (0.0, 0.0, 0.48 * i))
    # Cejas (izquierda con el corte diagonal característico)
    b.cord([(-0.102, 1.434, 0.344), (-0.164, 1.448, 0.332), (-0.226, 1.430, 0.308)], [0.015, 0.024, 0.015], "hair", hw, 8)
    b.cord([(0.102, 1.434, 0.344), (0.148, 1.447, 0.334), (0.178, 1.444, 0.324)], [0.015, 0.024, 0.021], "hair", hw, 8)
    b.cord([(0.208, 1.436, 0.314), (0.232, 1.425, 0.302)], [0.018, 0.013], "hair", hw, 7)
    # Nariz y sonrisa
    b.oval((0.0, 1.292, 0.378), (0.046, 0.032, 0.030), "skinShadow", hw, 12, 6)
    b.cord(
        [(-0.094, 1.232, 0.356), (-0.054, 1.210, 0.362), (0.0, 1.202, 0.365), (0.054, 1.210, 0.362), (0.094, 1.232, 0.356)],
        [0.009, 0.013, 0.014, 0.013, 0.009],
        "stubbleDark",
        hw,
        7,
    )
    b.oval((0.0, 1.192, 0.362), (0.044, 0.013, 0.011), "lip", hw, 10, 6)
    # Corona ondulada + nuca + mechón blanco (-X)
    for x, y, z, rx, ry, rz, col, ang in [
        (0.04, 1.622, 0.220, 0.122, 0.108, 0.116, "hair", (-0.20, 0.0, 0.0)),
        (0.175, 1.606, 0.196, 0.124, 0.106, 0.116, "hairSoft", (-0.15, 0.0, 0.16)),
        (0.286, 1.556, 0.132, 0.106, 0.108, 0.112, "hair", (0.20, 0.0, 0.28)),
        (0.336, 1.488, 0.055, 0.076, 0.106, 0.098, "hair", (0.28, 0.0, 0.20)),
        (0.115, 1.654, 0.045, 0.165, 0.102, 0.158, "hairSoft", (0.0, 0.0, 0.08)),
        (0.225, 1.604, -0.065, 0.142, 0.112, 0.145, "hair", (0.0, -0.14, 0.20)),
        (-0.02, 1.646, -0.120, 0.172, 0.108, 0.152, "hair", (0.0, -0.18, 0.0)),
        (0.150, 1.588, -0.195, 0.142, 0.118, 0.134, "hairSoft", (0.0, -0.24, 0.14)),
        (-0.205, 1.568, -0.185, 0.138, 0.118, 0.132, "hair", (0.0, -0.24, -0.16)),
        (-0.326, 1.502, 0.015, 0.082, 0.108, 0.105, "hair", (-0.26, 0.0, -0.20)),
    ]:
        b.oval((x, y, z), (rx, ry, rz), col, hw, 12, 8, 0.88, ang)
    b.oval((0.0, 1.486, -0.285), (0.315, 0.168, 0.125), "hair", hw, 16, 8, 0.85)
    for x, y, z, rx, ry, rz, col, ang in [
        (-0.245, 1.568, 0.215, 0.082, 0.072, 0.092, "whiteLock", (-0.38, -0.16, -0.22)),
        (-0.178, 1.652, 0.198, 0.096, 0.078, 0.118, "whiteLock", (-0.25, -0.12, -0.16)),
        (-0.152, 1.698, 0.085, 0.096, 0.072, 0.142, "whiteLock", (-0.08, -0.10, -0.12)),
        (-0.138, 1.692, -0.048, 0.082, 0.066, 0.122, "silverLock", (-0.04, -0.12, -0.08)),
        (-0.232, 1.632, 0.095, 0.074, 0.068, 0.115, "silverLock", (-0.20, -0.10, -0.22)),
    ]:
        b.oval((x, y, z), (rx, ry, rz), col, hw, 12, 8, 0.84, ang)
    b.cord([(-0.276, 1.536, 0.244), (-0.228, 1.616, 0.246), (-0.192, 1.692, 0.188), (-0.168, 1.740, 0.082), (-0.152, 1.736, -0.042), (-0.145, 1.702, -0.145)], [0.020, 0.030, 0.034, 0.032, 0.024, 0.014], "whiteLock", hw, 7)
    b.cord([(-0.188, 1.592, 0.272), (-0.146, 1.674, 0.232), (-0.122, 1.734, 0.134), (-0.112, 1.748, 0.018), (-0.116, 1.724, -0.095)], [0.018, 0.028, 0.032, 0.028, 0.016], "whiteLock", hw, 7)
    b.cord([(-0.296, 1.508, 0.182), (-0.254, 1.602, 0.176), (-0.222, 1.682, 0.094), (-0.202, 1.712, -0.018), (-0.192, 1.686, -0.115)], [0.015, 0.024, 0.026, 0.022, 0.012], "silverLock", hw, 6)

    # ----- 3. Brazos articulados continuos (Hombro → Codo → Muñeca → Mano) -----
    for side, tag in [(1.0, "L"), (-1.0, "R")]:
        sh = "Shoulder" + tag
        ua = "UpperArm" + tag
        fa = "Forearm" + tag
        ha = "Hand" + tag

        p_sh = BONE_INFO[ua][1]   # (s*0.26, 0.86, 0.00)
        p_el = BONE_INFO[fa][1]   # (s*0.30, 0.615, -0.015)
        p_wr = BONE_INFO[ha][1]   # (s*0.32, 0.395, 0.015)

        def arm_pt(u):
            # u in [0, 1] upper arm, [1, 2] forearm
            if u <= 1.0:
                return p_sh.lerp(p_el, u)
            return p_el.lerp(p_wr, u - 1.0)

        # Hombro redondeado integrado
        b.oval((side * 0.262, 0.845, -0.004), (0.105, 0.105, 0.108), "tee", {sh: 0.45, ua: 0.55}, 12, 8, 0.85)

        # Tubo continuo de manga + codo + antebrazo con anillos densos en codo y muñeca
        arm_rings = [
            (arm_pt(0.00), 0.100, 0.104, "tee", {sh: 0.45, ua: 0.55}),
            (arm_pt(0.22), 0.098, 0.102, "tee", {sh: 0.15, ua: 0.85}),
            (arm_pt(0.48), 0.094, 0.098, "tee", {ua: 1.0}),
            (arm_pt(0.68), 0.092, 0.096, "teeDark", {ua: 0.96, fa: 0.04}),  # ruedo manga corta
            (arm_pt(0.74), 0.076, 0.080, "skin", {ua: 0.90, fa: 0.10}),
            (arm_pt(0.88), 0.074, 0.078, "skin", {ua: 0.72, fa: 0.28}),
            (arm_pt(1.00), 0.074, 0.078, "skin", {ua: 0.50, fa: 0.50}),     # codo exacto
            (arm_pt(1.14), 0.072, 0.076, "skin", {ua: 0.24, fa: 0.76}),
            (arm_pt(1.36), 0.068, 0.072, "skin", {fa: 1.0}),
            (arm_pt(1.66), 0.062, 0.066, "skin", {fa: 1.0}),
            (arm_pt(1.86), 0.058, 0.062, "skin", {fa: 0.80, ha: 0.20}),
            (arm_pt(2.00), 0.056, 0.060, "skin", {fa: 0.35, ha: 0.65}),     # muñeca
        ]
        b.tube(arm_rings, n=14, cap_start=True, cap_end=True)

        # Reloj negro sutil en muñeca izquierda
        if side > 0:
            pw = arm_pt(1.76)
            b.ring((pw.x, pw.y, pw.z), 0.066, 0.070, 0.013, "teeDark", {fa: 1.0}, 14)
            b.oval((pw.x + 0.068, pw.y, pw.z + 0.008), (0.014, 0.020, 0.022), "teeStitch", {fa: 1.0}, 8, 6)

        # Mano redondeada con palma + bloque de dedos + pulgar (100% Hand)
        b.oval((p_wr.x, p_wr.y - 0.048, p_wr.z + 0.012), (0.064, 0.074, 0.072), "skin", {ha: 1.0}, 12, 8, 0.78)
        b.oval((p_wr.x - side * 0.044, p_wr.y - 0.036, p_wr.z + 0.048), (0.036, 0.044, 0.036), "skin", {ha: 1.0}, 10, 6, 0.85)

    # ----- 4. Piernas articuladas continuas (Cadera → Rodilla → Tobillo → Zapatilla plana en y=0) -----
    for side, tag in [(1.0, "L"), (-1.0, "R")]:
        th = "Thigh" + tag
        sh = "Shin" + tag
        ft = "Foot" + tag

        p_hip = BONE_INFO[th][1]   # (s*0.138, 0.435, 0.00)
        p_kn = BONE_INFO[sh][1]    # (s*0.138, 0.245, 0.015)
        p_an = BONE_INFO[ft][1]    # (s*0.138, 0.075, 0.00)

        def leg_pt(u):
            if u <= 1.0:
                return p_hip.lerp(p_kn, u)
            return p_kn.lerp(p_an, u - 1.0)

        leg_rings = [
            (leg_pt(0.00), 0.118, 0.128, "pants", {"Pelvis": 0.40, th: 0.60}),
            (leg_pt(0.25), 0.114, 0.124, "pants", {"Pelvis": 0.10, th: 0.90}),
            (leg_pt(0.58), 0.106, 0.116, "pants", {th: 1.0}),
            (leg_pt(0.84), 0.100, 0.110, "pants", {th: 0.75, sh: 0.25}),
            (leg_pt(1.00), 0.098, 0.108, "pants", {th: 0.50, sh: 0.50}),     # rodilla exacta
            (leg_pt(1.16), 0.096, 0.104, "pants", {th: 0.25, sh: 0.75}),
            (leg_pt(1.48), 0.094, 0.102, "pants", {sh: 1.0}),
            (leg_pt(1.74), 0.096, 0.104, "pantsCuff", {sh: 0.92, ft: 0.08}),  # botamanga
            (leg_pt(1.92), 0.084, 0.092, "shoe", {sh: 0.35, ft: 0.65}),       # tobillo
        ]
        b.tube(leg_rings, n=14, cap_start=True, cap_end=True)

        # Zapatilla oscura con suela blanca plana apoyando exacto en y = 0.000
        fx = p_an.x
        b.oval((fx, 0.092, 0.042), (0.112, 0.078, 0.168), "shoe", {ft: 1.0}, 14, 8, 0.70)
        # Suela blanca (centro y=0.028, radio_y=0.028 => toca y=0.000 exacto!)
        b.oval((fx, 0.028, 0.048), (0.118, 0.028, 0.176), "ivory", {ft: 1.0}, 14, 8, 0.48)
        # Cordones
        for j in range(2):
            b.oval((fx, 0.145 - 0.017 * j, 0.122 + 0.036 * j), (0.056, 0.011, 0.016), "ivory", {ft: 1.0}, 8, 6, 0.65)

    return b


# ---------- Creación del Armature y la Malla en Blender ----------
def create_scene_objects():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS

    # 1. Crear Armature
    arm_data = bpy.data.armatures.new("JugadorArmature")
    arm_obj = bpy.data.objects.new("Jugador", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    ebones = {}
    for name, parent, h_gltf, t_gltf, deform in BONE_DEFS:
        eb = arm_data.edit_bones.new(name)
        eb.head = to_bl(h_gltf)
        eb.tail = to_bl(t_gltf)
        eb.use_deform = deform
        # Roll consistente: eje Z local del hueso hacia adelante (-Y Blender) o arriba (+Z Blender)
        vec = (eb.tail - eb.head).normalized()
        if abs(vec.z) > 0.9:
            eb.align_roll(Vector((0.0, -1.0, 0.0)))
        else:
            eb.align_roll(Vector((0.0, 0.0, 1.0)))
        ebones[name] = eb

    for name, parent, _, _, _ in BONE_DEFS:
        if parent:
            ebones[name].parent = ebones[parent]
            # No usar use_connect para evitar restricciones rígidas en animación de Root/Pelvis/Grip
            ebones[name].use_connect = False

    # Guardar matrices rest en espacio Armature antes de salir de Edit Mode
    rest_mats = {}
    rest_heads = {}
    rest_tails = {}
    for name, eb in ebones.items():
        rest_mats[name] = eb.matrix.copy()
        rest_heads[name] = eb.head.copy()
        rest_tails[name] = eb.tail.copy()

    bpy.ops.object.mode_set(mode="OBJECT")

    # 2. Construir malla y vincular al Armature
    builder = build_character_mesh()
    mesh_data = bpy.data.meshes.new("JugadorMesh")
    mesh_data.from_pydata(builder.verts, [], builder.faces)
    mesh_data.update()

    # Suavizado por polígonos
    for poly in mesh_data.polygons:
        poly.use_smooth = True

    # Atributo de color por vértice (POINT / FLOAT_COLOR)
    col_attr = mesh_data.color_attributes.new(name="Col", type="FLOAT_COLOR", domain="POINT")
    for i, c in enumerate(builder.colors):
        col_attr.data[i].color = c
    mesh_data.color_attributes.active_color = col_attr
    mesh_data.color_attributes.render_color_index = 0

    # Material mate usando el atributo de color Col
    mat = bpy.data.materials.new("Fieltro")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    vcol_node = nt.nodes.new("ShaderNodeVertexColor")
    vcol_node.layer_name = "Col"
    nt.links.new(vcol_node.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.92
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.12
    mesh_data.materials.append(mat)

    mesh_obj = bpy.data.objects.new("JugadorMesh", mesh_data)
    bpy.context.scene.collection.objects.link(mesh_obj)
    mesh_obj.parent = arm_obj

    # Crear vertex groups y asignar pesos exactos
    vgroups = {}
    for name, _, _, _, deform in BONE_DEFS:
        if deform:
            vgroups[name] = mesh_obj.vertex_groups.new(name=name)
    for vi, wdict in enumerate(builder.weights):
        for bname, wval in wdict.items():
            if bname in vgroups:
                vgroups[bname].add([vi], wval, "REPLACE")

    # Modificador Armature
    mod = mesh_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    mod.use_vertex_groups = True

    # Configurar quaternion en todos los pose bones
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "QUATERNION"

    print(
        f"Malla construida: {len(mesh_data.vertices)} vertices, {len(mesh_data.polygons)} caras, {len(BONE_DEFS)} huesos",
        flush=True,
    )
    return arm_obj, mesh_obj, rest_mats, rest_heads, rest_tails


# ---------- Cinemática directa + IK analítico de 2 huesos en espacio glTF ----------
def rot_from_gltf_euler(rx_deg=0.0, ry_deg=0.0, rz_deg=0.0):
    """Devuelve matriz 3x3 en espacio glTF (pitch X, yaw Y, roll Z)."""
    rx, ry, rz = map(math.radians, (rx_deg, ry_deg, rz_deg))
    # Orden Y (yaw), X (pitch), Z (roll)
    return Euler((rx, ry, rz), "YXZ").to_matrix()


def frame_from_y_and_pole(y_dir, pole_hint):
    """Construye matriz 3x3 glTF cuya columna Y apunta a y_dir y Z al plano del pole_hint."""
    y = y_dir.normalized()
    # Proyectar pole_hint ortogonal a y
    z = pole_hint - y * pole_hint.dot(y)
    if z.length < 1e-6:
        alt = Vector((0, 0, 1)) if abs(y.z) < 0.9 else Vector((1, 0, 0))
        z = alt - y * alt.dot(y)
    z.normalize()
    x = y.cross(z).normalized()
    z = x.cross(y).normalized()
    return Matrix((x, y, z)).transposed()


def solve_two_bone_ik(p0, target, L1, L2, pole_dir):
    """IK analítico exacto en espacio glTF. Devuelve (p_joint, p_end_clamped)."""
    diff = target - p0
    d = diff.length
    min_d = abs(L1 - L2) + 0.008
    max_d = L1 + L2 - 0.004
    if d < 1e-6:
        dir_t = Vector((0, -1, 0))
        d = min_d
    else:
        dir_t = diff / d
    dc = clamp(d, min_d, max_d)
    p_end = p0 + dir_t * dc

    cos_a = clamp((L1 * L1 + dc * dc - L2 * L2) / (2.0 * L1 * dc), -1.0, 1.0)
    sin_a = math.sqrt(max(0.0, 1.0 - cos_a * cos_a))

    # Vector perpendicular hacia pole_dir
    perp = pole_dir - dir_t * pole_dir.dot(dir_t)
    if perp.length < 1e-6:
        perp = Vector((0, 0, 1)) - dir_t * dir_t.z
    perp.normalize()

    p_joint = p0 + dir_t * (L1 * cos_a) + perp * (L1 * sin_a)
    return p_joint, p_end


# Matriz de cambio de base glTF -> Blender (rotación +90° en X: (gx, gy, gz) -> (gx, -gz, gy))
M_G2B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
M_B2G = M_G2B.transposed()


class RigSolver:
    """Convierte poses declaradas en espacio glTF a keyframes exactos de Blender PoseBones."""

    def __init__(self, arm_obj, rest_mats, rest_heads, rest_tails):
        self.arm_obj = arm_obj
        self.rest_R = {k: m.to_3x3() for k, m in rest_mats.items()}
        self.rest_head_g = {k: from_bl(v) for k, v in rest_heads.items()}
        self.rest_tail_g = {k: from_bl(v) for k, v in rest_tails.items()}
        self.rest_len = {k: (self.rest_tail_g[k] - self.rest_head_g[k]).length for k in rest_heads}

        # Matriz rest local en espacio Blender (parent_rest_R^T @ bone_rest_R)
        self.rest_local_R = {}
        self.rest_offset_b = {}
        for name, parent, _, _, _ in BONE_DEFS:
            if parent:
                self.rest_local_R[name] = self.rest_R[parent].transposed() @ self.rest_R[name]
                self.rest_offset_b[name] = self.rest_R[parent].transposed() @ (rest_heads[name] - rest_heads[parent])
            else:
                self.rest_local_R[name] = self.rest_R[name].copy()
                self.rest_offset_b[name] = rest_heads[name].copy()

        # Rest direction en glTF para cada hueso (usada para alinear frames)
        self.rest_R_gltf = {k: M_B2G @ self.rest_R[k] for k in self.rest_R}

    def apply_pose_and_keyframe(self, frame, pose_dict):
        """pose_dict contiene:
        - pelvis_offset: Vector glTF (dx, dy, dz) desde rest
        - pelvis_rot, spine_rot, chest_rot, neck_rot, head_rot: tuplas (rx, ry, rz) grados glTF
        - grip_pos: Vector glTF (opcional; default relativo al pecho)
        - grip_rot: tupla (rx, ry, rz) grados glTF
        - feet: {'L': (ankle_pos_g, pitch_deg, yaw_deg), 'R': ...}
        - hands_ik: {'L': (wrist_pos_g, pole_g, hand_aim_g), 'R': ...}  (si está presente, usa IK de brazo)
        - arms_fk: {'L': (sh_rot, ua_rot, fa_rot, ha_rot), 'R': ...}   (si no hay hands_ik)
        """
        world_R_g = {}   # rotación global 3x3 en glTF de cada hueso (delta aplicado sobre rest)
        world_pos_g = {} # posición cabeza global en glTF de cada hueso

        # Root fijo en el piso
        world_R_g["Root"] = Matrix.Identity(3)
        world_pos_g["Root"] = Vector((0.0, 0.0, 0.0))

        # Cadena central: Pelvis -> Spine -> Chest -> Neck -> Head
        pel_off = Vector(pose_dict.get("pelvis_offset", (0.0, 0.0, 0.0)))
        world_pos_g["Pelvis"] = self.rest_head_g["Pelvis"] + pel_off
        world_R_g["Pelvis"] = rot_from_gltf_euler(*pose_dict.get("pelvis_rot", (0, 0, 0)))

        def chain_bone(name, parent, rot_deg):
            delta_loc = self.rest_head_g[name] - self.rest_head_g[parent]
            world_pos_g[name] = world_pos_g[parent] + world_R_g[parent] @ delta_loc
            world_R_g[name] = world_R_g[parent] @ rot_from_gltf_euler(*rot_deg)

        chain_bone("Spine", "Pelvis", pose_dict.get("spine_rot", (0, 0, 0)))
        chain_bone("Chest", "Spine", pose_dict.get("chest_rot", (0, 0, 0)))
        chain_bone("Neck", "Chest", pose_dict.get("neck_rot", (0, 0, 0)))
        chain_bone("Head", "Neck", pose_dict.get("head_rot", (0, 0, 0)))

        # Grip (socket real de la tabla)
        if "grip_pos" in pose_dict and pose_dict["grip_pos"] is not None:
            world_pos_g["Grip"] = Vector(pose_dict["grip_pos"])
            world_R_g["Grip"] = rot_from_gltf_euler(*pose_dict.get("grip_rot", (0, 0, 0)))
        else:
            chain_bone("Grip", "Chest", pose_dict.get("grip_rot", (0, 0, 0)))

        # Piernas con IK analítico de 2 huesos (Thigh + Shin + Foot)
        feet = pose_dict.get("feet", {})
        for side, tag in [(1.0, "L"), (-1.0, "R")]:
            th, sh, ft = "Thigh" + tag, "Shin" + tag, "Foot" + tag
            hip_pos = world_pos_g["Pelvis"] + world_R_g["Pelvis"] @ (self.rest_head_g[th] - self.rest_head_g["Pelvis"])
            world_pos_g[th] = hip_pos

            ankle_target, foot_pitch, foot_yaw = feet.get(tag, (self.rest_head_g[ft], 0.0, 0.0))
            ankle_target = Vector(ankle_target)
            pole = Vector((side * 0.08, 0.0, 1.0))  # rodillas siempre apuntan hacia adelante (+Z)
            L1 = self.rest_len[th]
            L2 = self.rest_len[sh]
            knee_pos, ankle_pos = solve_two_bone_ik(hip_pos, ankle_target, L1, L2, pole)
            world_pos_g[sh] = knee_pos
            world_pos_g[ft] = ankle_pos

            # Alinear orientación de Thigh y Shin desde su dirección rest hacia la dirección resuelta
            for bname, p_a, p_b in [(th, hip_pos, knee_pos), (sh, knee_pos, ankle_pos)]:
                rest_dir = (self.rest_tail_g[bname] - self.rest_head_g[bname]).normalized()
                cur_dir = (p_b - p_a).normalized()
                # Marco rest vs marco actual usando el mismo pole (+Z frente)
                F_rest = frame_from_y_and_pole(rest_dir, Vector((0, 0, 1)))
                F_cur = frame_from_y_and_pole(cur_dir, Vector((0, 0, 1)))
                world_R_g[bname] = F_cur @ F_rest.transposed()

            # Pie plano respecto al piso + pitch/yaw deseados
            world_R_g[ft] = rot_from_gltf_euler(foot_pitch, foot_yaw, 0.0)

        # Brazos (IK si lleva/agarra/apoya la tabla; FK si camina libre / festeja / tropieza)
        hands_ik = pose_dict.get("hands_ik")
        arms_fk = pose_dict.get("arms_fk", {})
        for side, tag in [(1.0, "L"), (-1.0, "R")]:
            sh_b, ua_b, fa_b, ha_b = "Shoulder" + tag, "UpperArm" + tag, "Forearm" + tag, "Hand" + tag
            sh_rot = pose_dict.get("shoulder_rot", {}).get(tag, (0, 0, 0))
            chain_bone(sh_b, "Chest", sh_rot)
            sh_end = world_pos_g[sh_b] + world_R_g[sh_b] @ (self.rest_head_g[ua_b] - self.rest_head_g[sh_b])
            world_pos_g[ua_b] = sh_end

            if hands_ik and tag in hands_ik:
                wrist_target, pole_dir, hand_rot_deg = hands_ik[tag]
                wrist_target = Vector(wrist_target)
                pole_dir = Vector(pole_dir)
                L1 = self.rest_len[ua_b]
                L2 = self.rest_len[fa_b]
                elbow_pos, wrist_pos = solve_two_bone_ik(sh_end, wrist_target, L1, L2, pole_dir)
                world_pos_g[fa_b] = elbow_pos
                world_pos_g[ha_b] = wrist_pos

                for bname, p_a, p_b in [(ua_b, sh_end, elbow_pos), (fa_b, elbow_pos, wrist_pos)]:
                    rest_dir = (self.rest_tail_g[bname] - self.rest_head_g[bname]).normalized()
                    cur_dir = (p_b - p_a).normalized()
                    F_rest = frame_from_y_and_pole(rest_dir, Vector((0, 0, 1)))
                    F_cur = frame_from_y_and_pole(cur_dir, pole_dir)
                    world_R_g[bname] = F_cur @ F_rest.transposed()

                # Mano mirando hacia el agarre de la tabla
                hand_dir = (Vector(hand_rot_deg) - wrist_pos).normalized() if isinstance(hand_rot_deg, Vector) else Vector((-side * 0.25, -0.05, 1.0)).normalized()
                rest_h_dir = (self.rest_tail_g[ha_b] - self.rest_head_g[ha_b]).normalized()
                F_hr = frame_from_y_and_pole(rest_h_dir, Vector((0, 0, 1)))
                F_hc = frame_from_y_and_pole(hand_dir, Vector((0, 1, 0)))
                world_R_g[ha_b] = F_hc @ F_hr.transposed()
            else:
                ua_r, fa_r, ha_r = arms_fk.get(tag, ((0, 0, 0), (0, 0, 0), (0, 0, 0)))
                chain_bone(ua_b, sh_b, ua_r)
                chain_bone(fa_b, ua_b, fa_r)
                chain_bone(ha_b, fa_b, ha_r)

        # ----- Escribir PoseBones exactos en Blender y registrar keyframes -----
        # Para cada hueso, su matriz global en Blender es:
        #   R_bl_bone = M_G2B @ world_R_g[name] @ M_B2G @ rest_R[name]
        R_bl = {}
        pos_bl = {}
        for name, parent, _, _, _ in BONE_DEFS:
            R_bl[name] = M_G2B @ world_R_g[name] @ M_B2G @ self.rest_R[name]
            pos_bl[name] = to_bl(world_pos_g[name])

        for name, parent, _, _, _ in BONE_DEFS:
            pb = self.arm_obj.pose.bones[name]
            if parent:
                R_local_desired = R_bl[parent].transposed() @ R_bl[name]
                Q_pose = (self.rest_local_R[name].transposed() @ R_local_desired).to_quaternion()
                # Ubicación local en espacio del hueso (para Pelvis y Grip que pueden desplazarse)
                if name in ("Pelvis", "Grip"):
                    p_rel_parent = R_bl[parent].transposed() @ (pos_bl[name] - pos_bl[parent])
                    delta_in_parent = p_rel_parent - self.rest_offset_b[name]
                    loc_bone = self.rest_local_R[name].transposed() @ delta_in_parent
                    pb.location = loc_bone
                    pb.keyframe_insert(data_path="location", frame=frame)
                else:
                    pb.location = Vector((0, 0, 0))
            else:
                Q_pose = (self.rest_local_R[name].transposed() @ R_bl[name]).to_quaternion()
                pb.location = Vector((0, 0, 0))

            Q_pose.normalize()
            pb.rotation_quaternion = Q_pose
            pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)


# ---------- Helper de agarre exacto de la tabla (dos manos pegadas a los bordes de madera) ----------
def grip_hands_for_board(grip_pos, grip_rot_deg=(0.0, 0.0, 0.0), open_spread=0.0):
    """Calcula posiciones exactas de muñecas y palmas abrazando los bordes laterales de tabla.glb.
    tabla.glb mide X=[-0.575..+0.575], Y=[-0.046..+0.046], Z=[-0.325..+0.325].
    """
    R = rot_from_gltf_euler(*grip_rot_deg)
    g = Vector(grip_pos)
    out = {}
    for side, tag in [(1.0, "L"), (-1.0, "R")]:
        # Muñeca justo por detrás-costado del borde de la madera; palma apoyada firme en x=±0.47
        wrist_local = Vector((side * (0.43 + open_spread), -0.04, -0.15 - open_spread * 0.6))
        palm_local = Vector((side * (0.47 + open_spread * 0.5), -0.02, -0.03))
        wrist_w = g + R @ wrist_local
        palm_w = g + R @ palm_local
        # Codo apunta hacia afuera y ligeramente hacia abajo-atrás (postura natural cargando peso)
        pole = Vector((side * 0.65, -0.55, -0.55)).normalized()
        out[tag] = (wrist_w, pole, palm_w)
    return out


# ---------- Helper de paso con pie plantado sin patinar ----------
def walk_foot(phase, side, stride=0.52, lift_h=0.105, stance_x=0.138):
    """phase in [0, 1):
    - [0.0, 0.5): STANCE — pie plantado en el piso y=0.075 (suela=0.000), desliza uniforme +stride/2 -> -stride/2
    - [0.5, 1.0): SWING  — despega talón, flexiona rodilla, pasa adelante y apoya talón
    """
    p = phase % 1.0
    ankle_y_ground = 0.075
    if p < 0.5:
        u = p / 0.5
        z = lerp(stride * 0.5, -stride * 0.5, u)
        # Talón aterriza en u=0..0.15, plano en u=0.15..0.82, despega talón en u=0.82..1.0
        if u < 0.14:
            pitch = lerp(-16.0, 0.0, smooth(u / 0.14))
            y = ankle_y_ground + 0.018 * (1.0 - smooth(u / 0.14))
        elif u > 0.84:
            t_off = smooth((u - 0.84) / 0.16)
            pitch = lerp(0.0, 22.0, t_off)
            y = ankle_y_ground + 0.065 * t_off
        else:
            pitch = 0.0
            y = ankle_y_ground
        return (Vector((side * stance_x, y, z)), pitch, 0.0)
    else:
        u = (p - 0.5) / 0.5
        z = lerp(-stride * 0.5, stride * 0.5, ease_in_out(u))
        # Arco asimétrico: sube rápido al principio para despejar el piso, baja controlado al talón
        arc = math.sin(u * math.pi) ** 0.85
        pitch = lerp(22.0, -16.0, smooth(u))
        toe_clear = max(0.0, math.sin(math.radians(pitch)) * 0.17)
        y = ankle_y_ground + max(lift_h * arc, toe_clear)
        return (Vector((side * stance_x, y, z)), pitch, 0.0)


# ---------- Definición de los 9 clips de animación ----------
def bake_action(solver, name, num_frames, pose_fn, loop=True):
    arm_obj = solver.arm_obj
    if arm_obj.animation_data is None:
        arm_obj.animation_data_create()
    action = bpy.data.actions.new(name=name)
    arm_obj.animation_data.action = action

    # En loops incluimos frame final igual a frame 0 para cierre perfecto
    for f in range(num_frames + 1):
        u = (f % num_frames) / float(num_frames) if loop else f / float(num_frames)
        pose = pose_fn(u)
        solver.apply_pose_and_keyframe(f, pose)

    # Limpieza de quaternion continuity y uso de Fake User para que el exportador glTF exporte TODAS las Actions
    action.use_fake_user = True
    # Empujar también a un NLA track silenciado por si se inspecciona en Blender
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, 0, action)
    strip.name = name
    track.mute = True
    print(f"  Clip '{name}': {num_frames} frames ({num_frames / FPS:.2f}s, loop={loop})", flush=True)
    return action


def build_all_animations(solver):
    # 1. IDLE (2.40s loop): respiración tranquila, leve cambio de peso, pies 100% plantados, mirada viva
    def pose_idle(u):
        a = 2.0 * math.pi * u
        breath = math.sin(a)
        shift = math.sin(a * 0.5)  # no, usar armónico entero para loop perfecto!
        shift = math.sin(a)
        look = math.sin(a + 0.6)
        arm_lag = math.sin(a - 0.5)
        return {
            "pelvis_offset": (0.014 * shift, -0.008 + 0.004 * math.cos(2 * a), 0.0),
            "pelvis_rot": (0.0, 2.5 * shift, -2.0 * shift),
            "spine_rot": (1.5 - 1.2 * breath, -1.5 * shift, 1.5 * shift),
            "chest_rot": (-2.0 * breath, -1.5 * shift, 0.8 * shift),
            "neck_rot": (1.5 * breath, 4.0 * look, 0.0),
            "head_rot": (-3.0 + 2.5 * math.sin(2 * a), 10.0 * look, 2.0 * shift),
            "feet": {
                "L": (Vector((0.145, 0.075, 0.015)), 0.0, 6.0),
                "R": (Vector((-0.145, 0.075, -0.015)), 0.0, -6.0),
            },
            "arms_fk": {
                "L": ((4.0 + 2.0 * arm_lag, 0.0, 6.0 + 1.5 * breath), (-18.0 - 3.0 * arm_lag, 0.0, 0.0), (0.0, 0.0, -5.0)),
                "R": ((4.0 - 2.0 * arm_lag, 0.0, -6.0 - 1.5 * breath), (-18.0 + 3.0 * arm_lag, 0.0, 0.0), (0.0, 0.0, 5.0)),
            },
        }

    # 2. CAMINAR (0.60s loop): paso firme con rodillas, cadera, contrarrotación de torso y brazos con codos doblados
    def pose_caminar(u):
        a = 2.0 * math.pi * u
        # Contacto en u=0 (izq) y u=0.5 (der) -> pelvis baja en 0 y 0.5, sube en passing 0.25 y 0.75
        bounce = -math.cos(2.0 * a) * 0.022 - 0.020
        sway = math.sin(a) * 0.022
        hip_yaw = math.cos(a) * 11.0
        hip_roll = -math.sin(a) * 4.5
        arm_sw = math.cos(a)
        arm_lag = math.cos(a - 0.45)
        return {
            "pelvis_offset": (sway, bounce, 0.0),
            "pelvis_rot": (4.0, hip_yaw, hip_roll),
            "spine_rot": (6.0, -hip_yaw * 0.6, -hip_roll * 0.5),
            "chest_rot": (4.0, -hip_yaw * 0.85, -hip_roll * 0.5),
            "neck_rot": (-4.0, hip_yaw * 0.3, 0.0),
            "head_rot": (-6.0 + 2.0 * math.cos(2 * a), hip_yaw * 0.2, 0.0),
            "feet": {
                "L": walk_foot(u, 1.0, stride=0.46, lift_h=0.105, stance_x=0.138),
                "R": walk_foot(u + 0.5, -1.0, stride=0.46, lift_h=0.105, stance_x=0.138),
            },
            "arms_fk": {
                # Brazo opuesto a la pierna: cuando L pisa adelante (u=0, cos=+1), ArmL va atrás (+X en glTF es hacia atrás? En rot X glTF: +X inclina hacia +Z? Verificado: Y apunta abajo (-Y), rot X positiva mueve -Y hacia +Z!)
                # Ojo signos: brazo cuelga hacia -Y. Rotar +X (mano derecha alrededor de +X): +Y->+Z, -Y->-Z (hacia ATRÁS!).
                # Rotar -X: -Y -> +Z (hacia ADELANTE!).
                "L": ((arm_sw * 34.0, 0.0, 7.0), (-26.0 - max(0.0, -arm_lag) * 32.0, 0.0, 0.0), (-6.0, 0.0, 0.0)),
                "R": ((-arm_sw * 34.0, 0.0, -7.0), (-26.0 - max(0.0, arm_lag) * 32.0, 0.0, 0.0), (-6.0, 0.0, 0.0)),
            },
        }

    # 3. LEVANTAR (0.50s one-shot): se agacha, estira brazos a los bordes de la tabla, carga el peso y se acomoda
    def pose_levantar(u):
        # 0..0.32 agacharse y alcanzar; 0.32..0.72 levantar con peso; 0.72..1.0 asentarse en postura llevar
        if u < 0.32:
            k = smooth(u / 0.32)
            squat = -0.075 * k
            bend = 24.0 * k
            grip_p = Vector((0.0, lerp(0.86, 0.78, k), lerp(0.56, 0.64, k)))
            grip_r = (lerp(4.0, 12.0, k), 0.0, 0.0)
            spread = lerp(0.08, 0.0, k)
        elif u < 0.72:
            k = smooth((u - 0.32) / 0.40)
            # Pequeño esfuerzo extra al recibir el peso
            heave = math.sin(k * math.pi)
            squat = lerp(-0.075, -0.025, k) - 0.018 * heave
            bend = lerp(24.0, -3.0, k)
            grip_p = Vector((0.0, lerp(0.78, 0.90, k), lerp(0.64, 0.55, k)))
            grip_r = (lerp(12.0, -4.0, k), 0.0, 0.0)
            spread = 0.0
        else:
            k = smooth((u - 0.72) / 0.28)
            squat = lerp(-0.025, -0.018, k)
            bend = lerp(-3.0, -2.0, k)
            grip_p = Vector((0.0, lerp(0.90, 0.87, k), lerp(0.55, 0.55, k)))
            grip_r = (lerp(-4.0, 0.0, k), 0.0, 0.0)
            spread = 0.0
        return {
            "pelvis_offset": (0.0, squat, -0.03 * max(0.0, bend / 24.0)),
            "pelvis_rot": (bend * 0.35, 0.0, 0.0),
            "spine_rot": (bend * 0.40, 0.0, 0.0),
            "chest_rot": (bend * 0.35, 0.0, 0.0),
            "neck_rot": (-bend * 0.3, 0.0, 0.0),
            "head_rot": (-bend * 0.4 + 10.0 * smooth(1.0 - u), 0.0, 0.0),
            "grip_pos": grip_p,
            "grip_rot": grip_r,
            "feet": {
                "L": (Vector((0.155, 0.075, 0.04)), 0.0, 8.0),
                "R": (Vector((-0.155, 0.075, -0.04)), 0.0, -8.0),
            },
            "hands_ik": grip_hands_for_board(grip_p, grip_r, open_spread=spread),
        }

    # 4. LLEVAR_IDLE (2.00s loop): parado firme sosteniendo la tabla caliente, mirando si viene Lois
    def pose_llevar_idle(u):
        a = 2.0 * math.pi * u
        br = math.sin(a)
        look = math.sin(a + 0.5)
        grip_p = Vector((0.008 * math.sin(a), 0.87 + 0.010 * br, 0.55))
        grip_r = (-1.5 * br, 0.0, 1.5 * math.sin(a))
        return {
            "pelvis_offset": (0.008 * math.sin(a), -0.018 + 0.004 * br, -0.01),
            "pelvis_rot": (-2.0, 0.0, -1.0 * math.sin(a)),
            "spine_rot": (-2.0, 0.0, 1.0 * math.sin(a)),
            "chest_rot": (-2.0 - 1.5 * br, 0.0, 0.0),
            "neck_rot": (2.0, 5.0 * look, 0.0),
            "head_rot": (2.0, 12.0 * look, 0.0),
            "grip_pos": grip_p,
            "grip_rot": grip_r,
            "feet": {
                "L": (Vector((0.152, 0.075, 0.02)), 0.0, 7.0),
                "R": (Vector((-0.152, 0.075, -0.02)), 0.0, -7.0),
            },
            "hands_ik": grip_hands_for_board(grip_p, grip_r),
        }

    # 5. LLEVAR (0.733s loop): caminata cargada con peso real, rodillas más flexionadas, ambas manos clavadas a la tabla
    def pose_llevar(u):
        a = 2.0 * math.pi * u
        bounce = -math.cos(2.0 * a) * 0.018 - 0.028
        sway = math.sin(a) * 0.026
        hip_yaw = math.cos(a) * 7.0
        # Tabla tiene un retardo mínimo en fase (-0.35 rad) => sensación real de peso
        board_bob = -math.cos(2.0 * a - 0.35) * 0.016
        board_roll = -math.sin(a - 0.3) * 3.8
        board_pitch = -2.0 + math.cos(2.0 * a - 0.35) * 2.2
        grip_p = Vector((sway * 0.75, 0.875 + board_bob, 0.55))
        grip_r = (board_pitch, 0.0, board_roll)
        return {
            "pelvis_offset": (sway, bounce, -0.015),
            "pelvis_rot": (-2.0, hip_yaw, -math.sin(a) * 4.0),
            "spine_rot": (-3.0, -hip_yaw * 0.55, math.sin(a) * 2.5),
            "chest_rot": (-3.0, -hip_yaw * 0.45, math.sin(a) * 1.5),
            "neck_rot": (4.0, 0.0, 0.0),
            "head_rot": (4.0 + 1.5 * math.cos(2 * a), 0.0, -math.sin(a) * 2.0),
            "grip_pos": grip_p,
            "grip_rot": grip_r,
            "feet": {
                "L": walk_foot(u, 1.0, stride=0.38, lift_h=0.085, stance_x=0.148),
                "R": walk_foot(u + 0.5, -1.0, stride=0.38, lift_h=0.085, stance_x=0.148),
            },
            "hands_ik": grip_hands_for_board(grip_p, grip_r),
        }

    # 6. PATEAR (0.467s one-shot): planta pie izquierdo firme, arma patada derecha (impacto en u=0.20 = 0.09s) y vuelve
    def pose_patear(u):
        # KICK_HIT = 0.09s / 0.467s ≈ 0.193
        if u < 0.19:
            k = smooth(u / 0.19)
            r_ankle = Vector((-0.145, lerp(0.075, 0.17, k), lerp(0.0, -0.22, k)))
            r_pitch = lerp(0.0, 32.0, k)
            lean = 8.0 * k
            hip_y = -0.025 - 0.015 * k
        elif u < 0.44:
            k = smooth((u - 0.19) / 0.25)
            r_ankle = Vector((-0.140, lerp(0.17, 0.23, math.sin(k * math.pi * 0.85)), lerp(-0.22, 0.28, k)))
            r_pitch = lerp(32.0, -28.0, k)
            lean = lerp(8.0, -14.0, k)
            hip_y = lerp(-0.04, -0.018, k)
        else:
            k = smooth((u - 0.44) / 0.56)
            r_ankle = Vector((-0.145, lerp(0.18, 0.075, k), lerp(0.28, 0.0, k)))
            r_pitch = lerp(-28.0, 0.0, k)
            lean = lerp(-14.0, -2.0, k)
            hip_y = lerp(-0.018, -0.02, k)

        grip_p = Vector((0.02, 0.89 + (0.02 if 0.19 <= u <= 0.44 else 0.0), 0.54))
        grip_r = (lean * 0.3, 0.0, -4.0 if u < 0.5 else 0.0)
        return {
            "pelvis_offset": (0.04, hip_y, -0.01),
            "pelvis_rot": (lean * 0.4, -10.0 * math.sin(min(1.0, u * 1.4) * math.pi), 5.0),
            "spine_rot": (lean * 0.35, 8.0 * math.sin(min(1.0, u * 1.4) * math.pi), -3.0),
            "chest_rot": (lean * 0.25, 0.0, -2.0),
            "neck_rot": (-lean * 0.3, 0.0, 0.0),
            "head_rot": (6.0, 0.0, 0.0),
            "grip_pos": grip_p,
            "grip_rot": grip_r,
            "feet": {
                "L": (Vector((0.155, 0.075, 0.02)), 0.0, 10.0),
                "R": (r_ankle, r_pitch, -6.0),
            },
            "hands_ik": grip_hands_for_board(grip_p, grip_r),
        }

    # 7. APOYAR (0.533s one-shot): se inclina hacia la mesa, baja la tabla suave sin saltos y suelta las manos
    def pose_apoyar(u):
        if u < 0.22:
            # Pequeña anticipación antes de apoyar
            k = smooth(u / 0.22)
            bend = -4.0 * k
            squat = -0.018 + 0.012 * k
            grip_p = Vector((0.0, lerp(0.87, 0.94, k), lerp(0.55, 0.54, k)))
            grip_r = (-5.0 * k, 0.0, 0.0)
            spread = 0.0
        elif u < 0.72:
            # Inclina torso y extiende brazos hacia la mesa depositando la tabla firme
            k = smooth((u - 0.22) / 0.50)
            bend = lerp(-4.0, 22.0, k)
            squat = lerp(-0.006, -0.055, k)
            grip_p = Vector((0.0, lerp(0.94, 0.80, k), lerp(0.54, 0.65, k)))
            grip_r = (lerp(-5.0, 6.0, k), 0.0, 0.0)
            spread = 0.0
        else:
            # Suelta y se endereza listo para festejar
            k = smooth((u - 0.72) / 0.28)
            bend = lerp(22.0, 0.0, k)
            squat = lerp(-0.055, -0.01, k)
            grip_p = Vector((0.0, 0.80, 0.65))
            grip_r = (0.0, 0.0, 0.0)
            spread = lerp(0.0, 0.14, k)
        return {
            "pelvis_offset": (0.0, squat, 0.02 * max(0.0, bend / 22.0)),
            "pelvis_rot": (bend * 0.35, 0.0, 0.0),
            "spine_rot": (bend * 0.35, 0.0, 0.0),
            "chest_rot": (bend * 0.30, 0.0, 0.0),
            "neck_rot": (-bend * 0.3, 0.0, 0.0),
            "head_rot": (8.0 * smooth(1.0 - u), 0.0, 0.0),
            "grip_pos": grip_p,
            "grip_rot": grip_r,
            "feet": {
                "L": (Vector((0.155, 0.075, 0.05)), 0.0, 6.0),
                "R": (Vector((-0.155, 0.075, -0.03)), 0.0, -6.0),
            },
            "hands_ik": grip_hands_for_board(grip_p, grip_r, open_spread=spread),
        }

    # 8. FESTEJO (1.20s loop): agachada de impulso -> salto alegre levantando brazos con codos doblados -> caída con rodillas -> vaivén feliz
    def pose_festejo(u):
        # 0..0.18 agachada; 0.18..0.58 aire; 0.58..0.76 caída con rodillas; 0.76..1.0 vaivén
        if u < 0.18:
            k = smooth(u / 0.18)
            y_off = -0.085 * k
            air = 0.0
            foot_y = 0.075
            foot_p = 0.0
            arm_up = lerp(-125.0, -95.0, k)
            arm_out = lerp(24.0, 34.0, k)
            elbow = lerp(-42.0, -68.0, k)
            lean = 10.0 * k
        elif u < 0.58:
            k = (u - 0.18) / 0.40
            air = math.sin(k * math.pi)
            y_off = lerp(-0.085, 0.0, smooth(min(1.0, k * 3.0))) + 0.24 * air
            foot_y = 0.075 + 0.22 * air
            foot_p = 24.0 * air
            arm_up = lerp(-135.0, -168.0, air)
            arm_out = 26.0 + 12.0 * air
            elbow = lerp(-48.0, -24.0, air)
            lean = -8.0 * air
        elif u < 0.76:
            k = (u - 0.58) / 0.18
            squish = math.sin(k * math.pi)
            y_off = -0.075 * squish
            air = 0.0
            foot_y = 0.075
            foot_p = 0.0
            arm_up = lerp(-135.0, -118.0, squish)
            arm_out = 28.0
            elbow = lerp(-40.0, -62.0, squish)
            lean = 8.0 * squish
        else:
            k = (u - 0.76) / 0.24
            sw = math.sin(k * math.pi)
            y_off = -0.015 * sw
            air = 0.0
            foot_y = 0.075
            foot_p = 0.0
            arm_up = -125.0 - 15.0 * sw
            arm_out = 24.0 + 8.0 * sw
            elbow = -42.0 - 14.0 * sw
            lean = 0.0

        sway = math.sin(2.0 * math.pi * u) * 7.0
        return {
            "pelvis_offset": (0.0, y_off, 0.0),
            "pelvis_rot": (lean * 0.4, sway, sway * 0.4),
            "spine_rot": (lean * 0.3, -sway * 0.3, -sway * 0.2),
            "chest_rot": (lean * 0.3, sway * 0.5, 0.0),
            "neck_rot": (-lean * 0.4, 0.0, 0.0),
            "head_rot": (-12.0 - 5.0 * air, math.sin(4.0 * math.pi * u) * 8.0, sway * 0.4),
            "feet": {
                "L": (Vector((0.16 + 0.03 * air, foot_y, 0.03 - 0.06 * air)), foot_p, 10.0),
                "R": (Vector((-0.16 - 0.03 * air, foot_y, -0.02 + 0.05 * air)), foot_p, -10.0),
            },
            "arms_fk": {
                # Con brazo arriba (>90° en -X), roll Z negativo abre hacia afuera (+X en L, -X en R) en una V alegre
                "L": ((arm_up, 0.0, -arm_out), (elbow, 0.0, 0.0), (0.0, 0.0, 8.0)),
                "R": ((arm_up, 0.0, arm_out), (elbow, 0.0, 0.0), (0.0, 0.0, -8.0)),
            },
        }

    # 9. TROPIEZO (0.90s one-shot): susto/retroceso alzando brazos al soltar la tabla -> paso atrás -> hombros caídos negando con cabeza
    def pose_tropiezo(u):
        if u < 0.28:
            k = smooth(u / 0.28)
            y_off = 0.04 * math.sin(k * math.pi)
            z_off = -0.10 * k
            lean = -22.0 * k
            arm_l = lerp(-70.0, -142.0, k)
            arm_r = lerp(-70.0, -128.0, k)
            arm_out = lerp(8.0, 34.0, k)
            elbow = lerp(-45.0, -22.0, k)
            head_x = -16.0 * k
            head_y = 0.0
            rf_z = lerp(0.0, -0.18, k)
            rf_y = 0.075 + 0.07 * math.sin(k * math.pi)
        elif u < 0.58:
            k = smooth((u - 0.28) / 0.30)
            y_off = -0.045 * math.sin(k * math.pi) - 0.02 * k
            z_off = lerp(-0.10, -0.14, k)
            lean = lerp(-22.0, 10.0, k)
            arm_l = lerp(-142.0, -12.0, k)
            arm_r = lerp(-128.0, -12.0, k)
            arm_out = lerp(34.0, 8.0, k)
            elbow = lerp(-22.0, -32.0, k)
            head_x = lerp(-16.0, 18.0, k)
            head_y = 0.0
            rf_z = -0.18
            rf_y = 0.075
        else:
            k = (u - 0.58) / 0.42
            y_off = -0.025
            z_off = -0.14
            lean = 10.0 + 3.0 * smooth(k)
            arm_l = -12.0
            arm_r = -12.0
            arm_out = 7.0
            elbow = -28.0
            head_x = 20.0
            head_y = math.sin(k * 2.0 * math.pi) * 16.0
            rf_z = -0.18
            rf_y = 0.075
        return {
            "pelvis_offset": (0.0, y_off, z_off),
            "pelvis_rot": (lean * 0.35, 0.0, 4.0 * max(0.0, 1.0 - u * 2.0)),
            "spine_rot": (lean * 0.35, 0.0, 0.0),
            "chest_rot": (lean * 0.35, 0.0, 0.0),
            "neck_rot": (head_x * 0.3, 0.0, 0.0),
            "head_rot": (head_x * 0.7, head_y, 0.0),
            "feet": {
                "L": (Vector((0.15, 0.075, 0.04)), 0.0, 8.0),
                "R": (Vector((-0.16, rf_y, rf_z)), 0.0, -12.0),
            },
            "arms_fk": {
                "L": ((arm_l, 0.0, -arm_out if arm_l < -85.0 else arm_out), (elbow, 0.0, 0.0), (0.0, 0.0, 0.0)),
                "R": ((arm_r, 0.0, arm_out if arm_r < -85.0 else -arm_out), (elbow, 0.0, 0.0), (0.0, 0.0, 0.0)),
            },
        }

    bake_action(solver, "idle", 72, pose_idle, loop=True)
    bake_action(solver, "caminar", 18, pose_caminar, loop=True)
    bake_action(solver, "levantar", 15, pose_levantar, loop=False)
    bake_action(solver, "llevar_idle", 60, pose_llevar_idle, loop=True)
    bake_action(solver, "llevar", 22, pose_llevar, loop=True)
    bake_action(solver, "patear", 14, pose_patear, loop=False)
    bake_action(solver, "apoyar", 16, pose_apoyar, loop=False)
    bake_action(solver, "festejo", 36, pose_festejo, loop=True)
    bake_action(solver, "tropiezo", 27, pose_tropiezo, loop=False)

    # Dejar idle como acción activa por defecto
    solver.arm_obj.animation_data.action = bpy.data.actions["idle"]


def main():
    bpy.context.scene.render.fps = FPS
    arm_obj, mesh_obj, rest_mats, rest_heads, rest_tails = create_scene_objects()
    solver = RigSolver(arm_obj, rest_mats, rest_heads, rest_tails)
    build_all_animations(solver)

    # Guardar .blend fuente
    OUT_BLEND.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT_BLEND))
    print(f"Guardado .blend: {OUT_BLEND}", flush=True)

    # Exportar GLB con skins, vertex colors y todas las Actions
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
    size_kb = OUT_GLB.stat().st_size / 1024.0
    print(f"Exportado GLB: {OUT_GLB} ({size_kb:.1f} KB)", flush=True)


if __name__ == "__main__":
    main()
