"""Generador del rig humanoide de Kichi con 20 huesos y 5 clips GLB (Blender 5.2 LTS).

Ejecutar con:
  blender --background --factory-startup --python arte/rig_kichi.py

Produce:
  - arte/kichi-rig.blend (fuente editable)
  - dist/modelos/kichi-rig.glb (1 skin, 20 huesos, 5 clips a 30 fps)
"""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent
OUT_BLEND = ROOT / "arte" / "kichi-rig.blend"
OUT_GLB = ROOT / "dist" / "modelos" / "kichi-rig.glb"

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


# ---------- Paleta de saga horneada de Kichi (pelo oscuro + camiseta Argentina) ----------
PAL = {
    "skin": "FBB576",
    "skinShadow": "E59560",
    "pink": "F28862",
    "nose": "EE8B5A",
    "ink": "221721",
    "white": "FFF8E8",
    "sky": "3EC0F2",
    "blue": "224678",
    "blueLight": "3A6294",
    "gold": "FFE266",
    "hairDark": "251914",
    "hairMid": "3A2820",
    "hairHi": "4E382D",
    "shoe": "6D3A33",
    "sole": "E9BD7C",
}

# ---------- Esqueleto humanoide (20 huesos exactos, pies en y=0, frente +Z) ----------
BONE_DEFS = [
    ("Root", None, (0.0, 0.00, 0.00), (0.0, 0.20, 0.00), False),
    ("Pelvis", "Root", (0.0, 0.50, 0.00), (0.0, 0.65, 0.00), True),
    ("Spine", "Pelvis", (0.0, 0.65, 0.00), (0.0, 0.84, 0.00), True),
    ("Chest", "Spine", (0.0, 0.84, 0.00), (0.0, 1.08, 0.00), True),
    ("Neck", "Chest", (0.0, 1.08, 0.00), (0.0, 1.16, 0.00), True),
    ("Head", "Neck", (0.0, 1.16, 0.00), (0.0, 1.84, 0.00), True),
]

for side, tag in [(1.0, "L"), (-1.0, "R")]:
    BONE_DEFS += [
        ("Shoulder" + tag, "Chest", (side * 0.14, 1.02, 0.00), (side * 0.34, 1.02, 0.00), True),
        ("UpperArm" + tag, "Shoulder" + tag, (side * 0.34, 1.02, 0.00), (side * 0.42, 0.80, -0.015), True),
        ("Forearm" + tag, "UpperArm" + tag, (side * 0.42, 0.80, -0.015), (side * 0.46, 0.59, 0.03), True),
        ("Hand" + tag, "Forearm" + tag, (side * 0.46, 0.59, 0.03), (side * 0.46, 0.49, 0.06), True),
        ("Thigh" + tag, "Pelvis", (side * 0.165, 0.50, 0.00), (side * 0.165, 0.285, 0.018), True),
        ("Shin" + tag, "Thigh" + tag, (side * 0.165, 0.285, 0.018), (side * 0.165, 0.080, 0.00), True),
        ("Foot" + tag, "Shin" + tag, (side * 0.165, 0.080, 0.00), (side * 0.165, 0.080, 0.22), True),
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

    def oval(self, center, radii, col_key, w_fn, n=12, m=8, e=1.0, ang=(0.0, 0.0, 0.0)):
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
                ao = 0.89 + 0.11 * b.y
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

    def ring(self, center, rx, rz, rad, col_key, w_fn, n=16):
        pts = [
            (center[0] + rx * math.cos(i / n * 2.0 * math.pi), center[1], center[2] + rz * math.sin(i / n * 2.0 * math.pi))
            for i in range(n)
        ]
        self.cord(pts, rad, col_key, w_fn, 6, closed=True)

    def tube(self, rings_spec, n=14, cap_start=True, cap_end=True, striped=False):
        first = len(self.verts)
        for idx_r, spec in enumerate(rings_spec):
            c, rx, rz, col_key, wdict = spec
            for j in range(n):
                a = j / n * 2.0 * math.pi
                wp = (c[0] + rx * math.cos(a), c[1], c[2] + rz * math.sin(a))
                if striped and col_key == "jersey":
                    # 12 bastones verticales celeste y blanco bien nítidos (n=24 -> 2 cols por bastón)
                    stripe_idx = (j // max(1, n // 12)) % 2
                    ck = "sky" if stripe_idx == 0 else "white"
                else:
                    ck = col_key
                ao = 0.90 + 0.08 * clamp((c[1] - 0.1) / 1.1)
                self.add_vert(wp, PAL.get(ck, ck), wdict, ao)
            if idx_r > 0:
                self.bridge(first + (idx_r - 1) * n, first + idx_r * n, n)
        if cap_start:
            c0, _, _, col0, w0 = rings_spec[0]
            ck0 = "blue" if col0 == "jersey" else col0
            ci = self.add_vert((c0[0], c0[1] - 0.01, c0[2]), PAL.get(ck0, ck0), w0, 0.85)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, first + k, first + j))
        if cap_end:
            c1, _, _, col1, w1 = rings_spec[-1]
            ck1 = "skin" if col1 == "jersey" else col1
            last = first + (len(rings_spec) - 1) * n
            ci = self.add_vert((c1[0], c1[1] + 0.01, c1[2]), PAL.get(ck1, ck1), w1, 0.96)
            for j in range(n):
                k = (j + 1) % n
                self.faces.append((ci, last + j, last + k))


def build_kichi_mesh():
    b = SkinnedBuilder()

    # ----- 1. Torso continuo con camiseta Argentina a bastones verticales (n=24 -> 12 bastones exactos) -----
    torso_rings = [
        ((0.0, 0.42, 0.00), 0.255, 0.205, "blue", {"Pelvis": 1.0}),
        ((0.0, 0.49, 0.00), 0.310, 0.245, "blue", {"Pelvis": 1.0}),
        ((0.0, 0.56, 0.01), 0.320, 0.250, "blue", {"Pelvis": 0.85, "Spine": 0.15}),
        ((0.0, 0.59, 0.01), 0.335, 0.262, "jersey", {"Pelvis": 0.60, "Spine": 0.40}),
        ((0.0, 0.68, 0.015), 0.360, 0.282, "jersey", {"Pelvis": 0.15, "Spine": 0.85}),
        ((0.0, 0.78, 0.015), 0.372, 0.290, "jersey", {"Spine": 0.55, "Chest": 0.45}),
        ((0.0, 0.89, 0.015), 0.368, 0.286, "jersey", {"Spine": 0.15, "Chest": 0.85}),
        ((0.0, 1.00, 0.01), 0.335, 0.260, "jersey", {"Chest": 1.0}),
        ((0.0, 1.08, 0.00), 0.255, 0.212, "jersey", {"Chest": 0.92, "Neck": 0.08}),
        ((0.0, 1.12, 0.00), 0.185, 0.165, "skin", {"Chest": 0.45, "Neck": 0.55}),
        ((0.0, 1.17, 0.00), 0.170, 0.155, "skin", {"Neck": 0.70, "Head": 0.30}),
    ]
    b.tube(torso_rings, n=24, cap_start=True, cap_end=True, striped=True)
    b.ring((0.0, 0.575, 0.012), 0.318, 0.248, 0.024, "blue", {"Pelvis": 0.75, "Spine": 0.25}, 18)
    b.ring((0.0, 1.105, 0.004), 0.242, 0.200, 0.038, "blue", {"Chest": 0.90, "Neck": 0.10}, 18)
    b.ring((0.0, 1.076, 0.006), 0.248, 0.210, 0.013, "gold", {"Chest": 1.0}, 18)

    # ----- 2. Cabeza completa de Kichi (pelo oscuro de saga + bigote + sonrisa expresiva) -----
    hw = {"Head": 1.0}
    b.oval((0.0, 1.485, 0.018), (0.415, 0.362, 0.376), "skin", hw, 20, 12, 0.86)
    b.oval((0.0, 1.575, -0.085), (0.436, 0.342, 0.348), "hairDark", hw, 18, 10, 0.87)
    b.oval((0.0, 1.725, -0.008), (0.398, 0.198, 0.348), "hairDark", hw, 16, 8, 0.84)
    for i in (1.0, -1.0):
        b.oval((i * 0.406, 1.475, 0.00), (0.072, 0.094, 0.074), "skin", hw, 10, 6)
        b.oval((i * 0.428, 1.472, 0.055), (0.030, 0.045, 0.024), "pink", hw, 8, 5)
        b.oval((i * 0.388, 1.595, 0.090), (0.062, 0.145, 0.102), "hairMid", hw, 10, 6, 0.76)
        b.oval((i * 0.160, 1.515, 0.382), (0.042, 0.054, 0.028), "ink", hw, 12, 7, 1.0, (0.0, 0.0, 0.28 * i))
        b.oval((i * 0.160 - 0.009, 1.534, 0.406), (0.013, 0.014, 0.009), "white", hw, 8, 5)
        b.oval((i * 0.238, 1.425, 0.340), (0.054, 0.031, 0.022), "pink", hw, 8, 5, 1.0, (0.0, 0.0, 0.56 * i))
        b.cord([(i * 0.100, 1.618, 0.370), (i * 0.155, 1.640, 0.352), (i * 0.230, 1.618, 0.320)], [0.017, 0.030, 0.014], "hairDark", hw, 7)
        b.oval((i * 0.080, 1.378, 0.396), (0.104, 0.058, 0.066), "hairDark", hw, 12, 7, 0.90, (-0.28 * i, 0.0, 0.23 * i))
        b.oval((i * 0.078, 1.394, 0.414), (0.098, 0.052, 0.058), "hairMid", hw, 10, 6, 0.90, (-0.28 * i, 0.0, 0.23 * i))
    b.oval((0.0, 1.450, 0.422), (0.084, 0.065, 0.078), "nose", hw, 12, 7)
    b.cord([(-0.068, 1.310, 0.364), (-0.032, 1.292, 0.361), (0.0, 1.289, 0.356), (0.032, 1.292, 0.361), (0.068, 1.310, 0.364)], [0.008, 0.011, 0.012, 0.011, 0.008], "ink", hw, 6)
    for k, x in enumerate([-0.32, -0.215, -0.085, 0.045, 0.18, 0.30]):
        y = 1.800 - 1.18 * x * x
        b.oval((x, y, 0.232 - 0.60 * x * x), (0.116, 0.116, 0.118), "hairDark" if k % 3 else "hairMid", hw, 10, 7, 0.90, (-0.44, 0.0, 0.0))

    # ----- 3. Brazos articulados (mangas celestes con puño azul/blanco + antebrazo + mano) -----
    for side, tag in [(1.0, "L"), (-1.0, "R")]:
        sh, ua, fa, ha = "Shoulder" + tag, "UpperArm" + tag, "Forearm" + tag, "Hand" + tag
        p_sh, p_el, p_wr = BONE_INFO[ua][1], BONE_INFO[fa][1], BONE_INFO[ha][1]

        def arm_pt(u):
            return p_sh.lerp(p_el, u) if u <= 1.0 else p_el.lerp(p_wr, u - 1.0)

        b.oval((side * 0.345, 1.005, 0.0), (0.125, 0.125, 0.130), "sky", {sh: 0.45, ua: 0.55}, 12, 7, 0.84)
        arm_rings = [
            (arm_pt(0.00), 0.122, 0.128, "sky", {sh: 0.40, ua: 0.60}),
            (arm_pt(0.45), 0.116, 0.122, "sky", {ua: 1.0}),
            (arm_pt(0.68), 0.118, 0.124, "white", {ua: 0.95, fa: 0.05}),
            (arm_pt(0.76), 0.118, 0.124, "blue", {ua: 0.88, fa: 0.12}),
            (arm_pt(0.86), 0.095, 0.100, "skin", {ua: 0.72, fa: 0.28}),
            (arm_pt(1.00), 0.094, 0.098, "skin", {ua: 0.50, fa: 0.50}),
            (arm_pt(1.22), 0.090, 0.094, "skin", {ua: 0.20, fa: 0.80}),
            (arm_pt(1.65), 0.084, 0.088, "skin", {fa: 1.0}),
            (arm_pt(2.00), 0.078, 0.082, "skin", {fa: 0.35, ha: 0.65}),
        ]
        b.tube(arm_rings, n=12, cap_start=True, cap_end=True)
        b.oval((p_wr.x, p_wr.y - 0.045, p_wr.z + 0.02), (0.092, 0.096, 0.096), "skin", {ha: 1.0}, 10, 7, 0.80)
        b.oval((p_wr.x - side * 0.058, p_wr.y - 0.032, p_wr.z + 0.072), (0.048, 0.055, 0.052), "skin", {ha: 1.0}, 8, 6)

    # ----- 4. Piernas articuladas (short azul + media/borde + zapatilla plana en y = 0.000) -----
    for side, tag in [(1.0, "L"), (-1.0, "R")]:
        th, sh, ft = "Thigh" + tag, "Shin" + tag, "Foot" + tag
        p_hip, p_kn, p_an = BONE_INFO[th][1], BONE_INFO[sh][1], BONE_INFO[ft][1]

        def leg_pt(u):
            return p_hip.lerp(p_kn, u) if u <= 1.0 else p_kn.lerp(p_an, u - 1.0)

        leg_rings = [
            (leg_pt(0.00), 0.138, 0.150, "blue", {"Pelvis": 0.40, th: 0.60}),
            (leg_pt(0.45), 0.132, 0.144, "blue", {th: 1.0}),
            (leg_pt(0.85), 0.125, 0.136, "blue", {th: 0.75, sh: 0.25}),
            (leg_pt(1.00), 0.122, 0.132, "blueLight", {th: 0.50, sh: 0.50}),
            (leg_pt(1.25), 0.114, 0.124, "blueLight", {th: 0.20, sh: 0.80}),
            (leg_pt(1.62), 0.106, 0.114, "skin", {sh: 1.0}),
            (leg_pt(1.92), 0.100, 0.108, "shoe", {sh: 0.35, ft: 0.65}),
        ]
        b.tube(leg_rings, n=12, cap_start=True, cap_end=True)
        fx = p_an.x
        b.oval((fx, 0.110, 0.055), (0.135, 0.095, 0.190), "shoe", {ft: 1.0}, 12, 7, 0.69)
        # Suela apoyando exacto en y = 0.000 (centro 0.036, ry=0.036)
        b.oval((fx, 0.036, 0.062), (0.142, 0.036, 0.198), "sole", {ft: 1.0}, 12, 6, 0.52)
        for j in range(2):
            b.oval((fx, 0.185 - 0.017 * j, 0.145 + 0.035 * j), (0.070, 0.012, 0.015), "white", {ft: 1.0}, 8, 5, 0.68)

    return b


# ---------- Solver FK + 2-bone IK para piernas ----------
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
        p_perp = Vector((0, 0, 1)) - d_dir * d_dir.z
    p_perp.normalize()
    mid_pos = root_pos + d_dir * (L1 * cos_a) + p_perp * (L1 * sin_a)
    return mid_pos, eff_target


class HumanoidSolver:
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

        # Piernas (IK o FK explícito para sentado)
        legs_fk = pose.get("legs_fk")
        feet_ik = pose.get("feet", {})
        for side, tag in [(1.0, "L"), (-1.0, "R")]:
            th, sh, ft = "Thigh" + tag, "Shin" + tag, "Foot" + tag
            if legs_fk and tag in legs_fk:
                tr, sr, fr = legs_fk[tag]
                chain(th, "Pelvis", tr)
                chain(sh, th, sr)
                chain(ft, sh, fr)
            else:
                hip_w = world_pos_g["Pelvis"] + world_R_g["Pelvis"] @ (self.rest_head_g[th] - self.rest_head_g["Pelvis"])
                world_pos_g[th] = hip_w
                target, fpitch, fyaw = feet_ik.get(tag, (Vector((side * 0.165, 0.080, 0.0)), 0.0, 0.0))
                pole = Vector((side * 0.10, 0.0, 1.0)).normalized()
                kn_pos, an_pos = solve_two_bone_ik(hip_w, Vector(target), self.rest_len[th], self.rest_len[sh], pole)
                world_pos_g[sh] = kn_pos
                world_pos_g[ft] = an_pos
                for bname, pa, pb_pos in [(th, hip_w, kn_pos), (sh, kn_pos, an_pos)]:
                    rest_dir = (self.rest_tail_g[bname] - self.rest_head_g[bname]).normalized()
                    cur_dir = (pb_pos - pa).normalized()
                    F_rest = frame_from_y_and_pole(rest_dir, Vector((0, 0, 1)))
                    F_cur = frame_from_y_and_pole(cur_dir, pole)
                    world_R_g[bname] = F_cur @ F_rest.transposed()
                world_R_g[ft] = rot_from_gltf_euler(fpitch, fyaw, 0.0)

        arms_fk = pose.get("arms_fk", {})
        for side, tag in [(1.0, "L"), (-1.0, "R")]:
            sh_b, ua_b, fa_b, ha_b = "Shoulder" + tag, "UpperArm" + tag, "Forearm" + tag, "Hand" + tag
            chain(sh_b, "Chest", pose.get("shoulders", {}).get(tag, (0, 0, 0)))
            ua_r, fa_r, ha_r = arms_fk.get(tag, ((0, 0, 0), (0, 0, 0), (0, 0, 0)))
            chain(ua_b, sh_b, ua_r)
            chain(fa_b, ua_b, fa_r)
            chain(ha_b, fa_b, ha_r)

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

    arm_data = bpy.data.armatures.new("KichiArmature")
    arm_obj = bpy.data.objects.new("Kichi", arm_data)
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

    builder = build_kichi_mesh()
    mesh_data = bpy.data.meshes.new("KichiMesh")
    mesh_obj = bpy.data.objects.new("KichiMesh", mesh_data)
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

    mat = bpy.data.materials.new(name="KichiMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.86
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

    print(f"Kichi construido: {len(builder.verts)} vertices, {len(builder.faces)} caras, {len(BONE_DEFS)} huesos", flush=True)
    return arm_obj, mesh_obj, rest_mats, rest_heads, rest_tails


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
    print(f"  Clip Kichi '{name}': {num_frames} frames ({num_frames / FPS:.2f}s, loop={loop})", flush=True)


def build_all_animations(solver):
    # 1. SENTADO (2.00s loop): en el sillón viendo el partido, piernas flexionadas, brazos apoyados y cabeza siguiendo la pelota
    def pose_sentado(u):
        a = 2.0 * math.pi * u
        br = math.sin(a)
        follow = math.sin(a)
        return {
            "pelvis_offset": (0.0, 0.08, -0.02),
            "pelvis_rot": (-6.0, 0.0, 0.0),
            "spine_rot": (5.0 - 2.0 * br, 0.0, 0.0),
            "chest_rot": (4.0 - 2.0 * br, 3.0 * follow, 0.0),
            "neck_rot": (-4.0, 5.0 * follow, 0.0),
            "head_rot": (-5.0 + 2.0 * math.sin(2 * a), 12.0 * follow, 2.0 * follow),
            "legs_fk": {
                "L": ((-78.0, 6.0, 0.0), (74.0, 0.0, 0.0), (4.0, 0.0, 0.0)),
                "R": ((-78.0, -6.0, 0.0), (74.0, 0.0, 0.0), (4.0, 0.0, 0.0)),
            },
            "arms_fk": {
                "L": ((-32.0, 0.0, 14.0), (-58.0, 0.0, 0.0), (0.0, 0.0, 0.0)),
                "R": ((-32.0, 0.0, -14.0), (-58.0, 0.0, 0.0), (0.0, 0.0, 0.0)),
            },
        }

    # 2. TENSION (0.70s loop): al borde del sillón! Inclinado hacia la tele, manos en las rodillas, pie izquierdo zapateando
    def pose_tension(u):
        a = 2.0 * math.pi * u
        tap = max(0.0, math.sin(2.0 * a))
        jitter = math.sin(3.0 * a)
        return {
            "pelvis_offset": (0.0, 0.09 + 0.012 * abs(jitter), 0.08),
            "pelvis_rot": (12.0, 0.0, 0.0),
            "spine_rot": (12.0 + 3.0 * jitter, 0.0, 0.0),
            "chest_rot": (8.0, 0.0, 2.0 * jitter),
            "neck_rot": (-14.0, 0.0, 0.0),
            "head_rot": (-12.0 + 3.0 * jitter, 5.0 * math.sin(a), 0.0),
            "legs_fk": {
                "L": ((-74.0 - 10.0 * tap, 8.0, 0.0), (78.0 + 10.0 * tap, 0.0, 0.0), (-8.0 * tap, 0.0, 0.0)),
                "R": ((-74.0, -8.0, 0.0), (78.0, 0.0, 0.0), (0.0, 0.0, 0.0)),
            },
            "arms_fk": {
                "L": ((-58.0, -8.0, 16.0), (-42.0 - 6.0 * jitter, 0.0, 0.0), (0.0, 0.0, 0.0)),
                "R": ((-58.0, 8.0, -16.0), (-42.0 + 6.0 * jitter, 0.0, 0.0), (0.0, 0.0, 0.0)),
            },
        }

    # 3. PARARSE_GOL (1.10s loop): ¡GOOOOL! Salta de pie agitando los brazos bien arriba en V y saltando feliz
    def pose_pararse_gol(u):
        a = 2.0 * math.pi * u
        hop = max(0.0, math.sin(2.0 * a))
        pump = math.sin(2.0 * a)
        sway = math.sin(a) * 12.0
        return {
            "pelvis_offset": (0.0, -0.04 + 0.24 * hop, 0.0),
            "pelvis_rot": (-8.0 * hop, sway, sway * 0.4),
            "spine_rot": (-6.0 * hop, -sway * 0.3, 0.0),
            "chest_rot": (-8.0 * hop, sway * 0.5, 0.0),
            "neck_rot": (-8.0, 0.0, 0.0),
            "head_rot": (-16.0 - 6.0 * hop, 10.0 * math.sin(a), sway * 0.5),
            "feet": {
                "L": (Vector((0.18 + 0.03 * hop, 0.080 + 0.21 * hop, 0.04 - 0.06 * hop)), 22.0 * hop, 12.0),
                "R": (Vector((-0.18 - 0.03 * hop, 0.080 + 0.21 * hop, -0.04 + 0.06 * hop)), 22.0 * hop, -12.0),
            },
            "arms_fk": {
                # Brazos arriba en V abierta bombeando los puños al gritar el gol
                "L": ((-148.0 - 22.0 * pump, 0.0, -34.0 - 8.0 * hop), (-34.0 + 14.0 * pump, 0.0, 0.0), (0.0, 0.0, 8.0)),
                "R": ((-148.0 + 22.0 * pump, 0.0, 34.0 + 8.0 * hop), (-34.0 - 14.0 * pump, 0.0, 0.0), (0.0, 0.0, -8.0)),
            },
        }

    # 4. VOLVER_SILLON (0.70s one-shot): baja brazos y vuelve a sentarse satisfecho en el sillón
    def pose_volver_sillon(u):
        k = smooth(u)
        return {
            "pelvis_offset": (0.0, lerp(0.035, 0.08, k), lerp(0.03, -0.02, k)),
            "pelvis_rot": (lerp(4.0, -6.0, k), 0.0, 0.0),
            "spine_rot": (lerp(5.0, 5.0, k), 0.0, 0.0),
            "chest_rot": (lerp(4.0, 4.0, k), 0.0, 0.0),
            "neck_rot": (-4.0, 0.0, 0.0),
            "head_rot": (lerp(-10.0, -5.0, k), 0.0, 0.0),
            "legs_fk": {
                "L": ((lerp(-8.0, -78.0, k), 6.0, 0.0), (lerp(12.0, 74.0, k), 0.0, 0.0), (lerp(-4.0, 4.0, k), 0.0, 0.0)),
                "R": ((lerp(-8.0, -78.0, k), -6.0, 0.0), (lerp(12.0, 74.0, k), 0.0, 0.0), (lerp(-4.0, 4.0, k), 0.0, 0.0)),
            },
            "arms_fk": {
                "L": ((lerp(-125.0, -32.0, k), 0.0, lerp(-26.0, 14.0, k)), (lerp(-35.0, -58.0, k), 0.0, 0.0), (0.0, 0.0, 0.0)),
                "R": ((lerp(-125.0, -32.0, k), 0.0, lerp(26.0, -14.0, k)), (lerp(-35.0, -58.0, k), 0.0, 0.0), (0.0, 0.0, 0.0)),
            },
        }

    # 5. FESTEJO (1.00s loop): festejo final cuando llega la tabla a la mesa (brazos arriba festejando y saludando)
    def pose_festejo(u):
        a = 2.0 * math.pi * u
        wave = math.sin(2.0 * a)
        bounce = max(0.0, math.sin(a))
        return {
            "pelvis_offset": (0.0, 0.06 + 0.05 * bounce, 0.0),
            "pelvis_rot": (-4.0, 6.0 * math.sin(a), 0.0),
            "spine_rot": (3.0 - 4.0 * bounce, 0.0, 0.0),
            "chest_rot": (-4.0 * bounce, 6.0 * math.sin(a), 0.0),
            "neck_rot": (-5.0, 0.0, 0.0),
            "head_rot": (-12.0, 10.0 * math.sin(a), 5.0 * wave),
            "legs_fk": {
                "L": ((-72.0, 8.0, 0.0), (70.0, 0.0, 0.0), (4.0, 0.0, 0.0)),
                "R": ((-72.0, -8.0, 0.0), (70.0, 0.0, 0.0), (4.0, 0.0, 0.0)),
            },
            "arms_fk": {
                "L": ((-148.0 - 16.0 * wave, 0.0, -34.0), (-36.0 + 18.0 * wave, 0.0, 0.0), (0.0, 0.0, 10.0)),
                "R": ((-148.0 + 16.0 * wave, 0.0, 34.0), (-36.0 - 18.0 * wave, 0.0, 0.0), (0.0, 0.0, -10.0)),
            },
        }

    bake_action(solver, "sentado", 60, pose_sentado, loop=True)
    bake_action(solver, "tension", 21, pose_tension, loop=True)
    bake_action(solver, "pararse_gol", 33, pose_pararse_gol, loop=True)
    bake_action(solver, "volver_sillon", 21, pose_volver_sillon, loop=False)
    bake_action(solver, "festejo", 30, pose_festejo, loop=True)
    solver.arm_obj.animation_data.action = bpy.data.actions["sentado"]


def main():
    arm_obj, mesh_obj, rest_mats, rest_heads, rest_tails = create_scene_objects()
    solver = HumanoidSolver(arm_obj, rest_mats, rest_heads, rest_tails)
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
