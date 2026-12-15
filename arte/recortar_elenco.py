#!/usr/bin/env python3
"""Recorta las planchas Pixar 3D (4 poses) a sprites .webp transparentes + retrato.

Uso:
  python arte/recortar_elenco.py --src-dir <carpeta_planchas> [--contact <ruta_png>]

Modela el fondo de estudio fila por fila (parabola horizontal por cada y usando
los margenes y los valles entre poses), capturando con precision la curva pared-piso
y separando remeras blancas calidas (Ze Lois, Cepi) del fondo gris frio mediante
distancia RGB + diferencia cromatica (B-R) relativa al fondo local.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_ROOT = REPO_ROOT / "dist" / "saga" / "personajes"

DEFAULT_PATTERNS = {
    "zelois": "pixar_zelois_poses.jpg",
    "facu": "pixar_facu_poses_1797362138895.jpg",
    "kichi": "pixar_kichi_poses_1797362522453.jpg",
    "cepi": "pixar_cepi_poses_1797362511833.jpg",
    "lale": "pixar_lale_poses_1797362512227.jpg",
    "ema": "pixar_ema_poses_1797362516520.jpg",
    "valen": "pixar_valen_poses_1797362517077.jpg",
    "lois": "pixar_lois_poses_1797362524466.jpg",
}

PORTRAIT_HEAD_RATIO = {
    "lois": 0.50,
    "ema": 0.49,
    "valen": 0.49,
}


def find_pose_splits(bgr: np.ndarray) -> tuple[list[tuple[int, int]], list[int]]:
    """Encuentra 4 intervalos horizontales (x0, x1) y las 3 columnas valle."""
    h, w = bgr.shape[:2]
    # Estimacion rapida por fila usando bordes izq/der de la plancha
    row_ref = 0.5 * (
        np.median(bgr[:, :14], axis=1, keepdims=True)
        + np.median(bgr[:, -14:], axis=1, keepdims=True)
    )
    diff = np.linalg.norm(bgr.astype(np.float32) - row_ref.astype(np.float32), axis=2)
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    grad = np.hypot(
        cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3),
        cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3),
    )

    y0, y1 = int(h * 0.08), int(h * 0.88)
    fg_score = (
        (diff[y0:y1] > 20).astype(np.float32) * 2.0
        + (hsv[y0:y1, :, 1] > 26).astype(np.float32) * 1.5
        + (grad[y0:y1] > 24).astype(np.float32) * 1.0
    )
    col_energy = fg_score.sum(axis=0)
    col_smooth = cv2.GaussianBlur(col_energy.reshape(1, -1), (1, 15), 0).ravel()

    valleys: list[int] = []
    prev = 0
    for k in (1, 2, 3):
        center = int(w * k / 4)
        lo = max(prev + w // 8, int(center - w * 0.09))
        hi = min(w - w // 8, int(center + w * 0.09))
        best = lo + int(np.argmin(col_smooth[lo:hi]))
        valleys.append(best)
        prev = best

    cuts = [0, *valleys, w]
    return [(cuts[i], cuts[i + 1]) for i in range(4)], valleys


def fit_sheet_row_bg(bgr: np.ndarray, valleys: list[int]) -> np.ndarray:
    """Ajusta una parabola horizontal suave por cada fila y usando margenes + valles."""
    h, w = bgr.shape[:2]
    # Columnas limpias de referencia: margen izq, 3 valles, margen der
    sample_cols: list[int] = []
    sample_cols.extend(range(0, min(14, w)))
    for vx in valleys:
        sample_cols.extend(range(max(0, vx - 3), min(w, vx + 4)))
    sample_cols.extend(range(max(0, w - 14), w))
    cols = np.array(sorted(set(sample_cols)), dtype=np.int32)

    xn_full = (np.arange(w, dtype=np.float32) / max(1, w - 1)) * 2.0 - 1.0
    xn = xn_full[cols]
    X_full = np.column_stack([np.ones(w, np.float32), xn_full, xn_full * xn_full])

    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    bgr_f = bgr.astype(np.float32)
    bg = np.empty((h, w, 3), dtype=np.float32)

    # Pesos: descartar en alguna fila especifica si un dedo o cola roza un valle
    for y in range(h):
        row_s = hsv[y, cols, 1]
        row_v = hsv[y, cols, 2]
        med_v = float(np.median(row_v))
        valid = (row_s < 26) & (np.abs(row_v.astype(np.float32) - med_v) < 28.0)
        if valid.sum() < 6:
            valid = np.ones(len(cols), dtype=bool)
        xv = xn[valid]
        A = np.column_stack([np.ones_like(xv), xv, xv * xv])
        AtA = A.T @ A + np.eye(3, dtype=np.float32) * 1e-3
        # Resolver los 3 canales en una sola llamada
        Y = bgr_f[y, cols[valid], :]  # (m, 3)
        coef = np.linalg.solve(AtA, A.T @ Y)  # (3, 3)
        bg[y] = X_full @ coef

    # Suavizado vertical leve (sigma=2) para eliminar micro-ruido JPEG entre filas
    bg = cv2.GaussianBlur(bg, (1, 5), 1.2)
    return np.clip(bg, 0, 255)


def extract_pose_rgba(bgr: np.ndarray, bg: np.ndarray) -> Image.Image:
    """Extrae un personaje usando el fondo exacto por fila + separacion cromatica."""
    h, w = bgr.shape[:2]
    bgr_f = bgr.astype(np.float32)
    diff = np.linalg.norm(bgr_f - bg, axis=2)

    # Luminancia y sesgo cromatico (B-R) relativos al fondo exacto de esa fila
    lum = 0.114 * bgr_f[..., 0] + 0.587 * bgr_f[..., 1] + 0.299 * bgr_f[..., 2]
    bg_lum = 0.114 * bg[..., 0] + 0.587 * bg[..., 1] + 0.299 * bg[..., 2]
    dlum = lum - bg_lum
    chroma_shift = np.abs((bgr_f[..., 0] - bgr_f[..., 2]) - (bg[..., 0] - bg[..., 2]))

    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    sat = hsv[..., 1]
    val = hsv[..., 2]
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    grad = np.hypot(
        cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3),
        cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3),
    )

    # 1) Fondo de pared/piso exacto: muy cerca del bg fila-a-fila Y mismo tinte neutro/frio
    bg_cand = (diff < 15.5) & (chroma_shift < 4.2) & (sat < 22) & (grad < 24)

    # 2) Sombras proyectadas sobre el piso (parte baja): estrictamente mas oscuras que el piso,
    #    sin saturacion ni bordes, con tinte igual al piso
    floor_y = int(h * 0.77)
    floor_shadow = np.zeros((h, w), dtype=bool)
    floor_shadow[floor_y:, :] = (
        (dlum[floor_y:, :] < 4.0)
        & (dlum[floor_y:, :] > -58.0)
        & (chroma_shift[floor_y:, :] < 4.5)
        & (sat[floor_y:, :] < 18)
        & (grad[floor_y:, :] < 22)
        & (val[floor_y:, :] > 142)
    )
    bg_cand |= floor_shadow

    # 3) Flood-fill desde los 4 bordes de la celda (O(N) via LUT)
    n_bg, bg_labels = cv2.connectedComponents(bg_cand.astype(np.uint8), connectivity=4)
    bg_lut = np.zeros(n_bg, dtype=bool)
    bg_lut[np.unique(bg_labels[0, :])] = True
    bg_lut[np.unique(bg_labels[-1, :])] = True
    bg_lut[np.unique(bg_labels[:, 0])] = True
    bg_lut[np.unique(bg_labels[:, -1])] = True
    bg_lut[0] = False
    is_bg = bg_lut[bg_labels]

    # 4) Huecos cerrados de fondo puro (entre brazo en la cintura y torso en pose2, o entre piernas/oreja-mano)
    pure_bg = (diff < 13.5) & (chroma_shift < 4.0) & (sat < 18) & (grad < 20) & (~is_bg)
    n_in, in_labels, in_stats, _ = cv2.connectedComponentsWithStats(pure_bg.astype(np.uint8), connectivity=4)
    in_lut = np.zeros(n_in, dtype=bool)
    for idx in range(1, n_in):
        if in_stats[idx, cv2.CC_STAT_AREA] >= 90:
            x0, y0 = in_stats[idx, cv2.CC_STAT_LEFT], in_stats[idx, cv2.CC_STAT_TOP]
            bw, bh = in_stats[idx, cv2.CC_STAT_WIDTH], in_stats[idx, cv2.CC_STAT_HEIGHT]
            sub = in_labels[y0 : y0 + bh, x0 : x0 + bw] == idx
            if (
                float(np.median(diff[y0 : y0 + bh, x0 : x0 + bw][sub])) < 11.0
                and float(np.median(chroma_shift[y0 : y0 + bh, x0 : x0 + bw][sub])) < 3.4
            ):
                in_lut[idx] = True
    if in_lut.any():
        is_bg |= in_lut[in_labels]

    fg_bin = (~is_bg).astype(np.uint8)

    # 5) Apertura morfologica minima para soltar pelitos de sombra
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    fg_clean = cv2.morphologyEx(fg_bin, cv2.MORPH_OPEN, k3, iterations=1)

    # 6) Componente principal centrada en la celda
    n_cc, cc_labels, stats, centroids = cv2.connectedComponentsWithStats(fg_clean, connectivity=8)
    if n_cc > 1:
        scores = []
        for idx in range(1, n_cc):
            area = stats[idx, cv2.CC_STAT_AREA]
            cx = centroids[idx][0]
            center_weight = 1.0 - 0.55 * abs(cx - w * 0.5) / max(1.0, w * 0.5)
            scores.append((area * center_weight, idx, area))
        scores.sort(reverse=True)
        main_idx = scores[0][1]
        main_area = scores[0][2]
        keep_lut = np.zeros(n_cc, dtype=np.uint8)
        keep_lut[main_idx] = 1
        for _, idx, area in scores[1:]:
            if area > main_area * 0.03:
                x0 = stats[idx, cv2.CC_STAT_LEFT]
                x1 = x0 + stats[idx, cv2.CC_STAT_WIDTH]
                if x0 > 4 and x1 < w - 4:
                    keep_lut[idx] = 1
        fg_bin = keep_lut[cc_labels]
    else:
        fg_bin = fg_clean

    # 7) Barrer sombras grises pegadas justo debajo de las suelas (ultimos 8% del cuerpo)
    ys_fg = np.where(fg_bin.any(axis=1))[0]
    if len(ys_fg):
        y_top, y_bot = int(ys_fg[0]), int(ys_fg[-1])
        char_h = max(1, y_bot - y_top)
        sole_band = max(0, y_bot - int(char_h * 0.08))
        shadow_strip = (
            (fg_bin[sole_band : y_bot + 1] == 1)
            & (dlum[sole_band : y_bot + 1] < 2.0)
            & (chroma_shift[sole_band : y_bot + 1] < 4.5)
            & (sat[sole_band : y_bot + 1] < 16)
            & (grad[sole_band : y_bot + 1] < 26)
            & (val[sole_band : y_bot + 1] > 140)
            & (diff[sole_band : y_bot + 1] < 50.0)
        )
        band_fg = fg_bin[sole_band : y_bot + 1].copy()
        band_fg[shadow_strip] = 0
        fg_bin[sole_band : y_bot + 1] = band_fg

        n_cc2, cc2, st2, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
        if n_cc2 > 1:
            main2 = 1 + int(np.argmax(st2[1:, cv2.CC_STAT_AREA]))
            a_main2 = st2[main2, cv2.CC_STAT_AREA]
            k2 = np.zeros(n_cc2, dtype=np.uint8)
            k2[main2] = 1
            for idx in range(1, n_cc2):
                if idx != main2 and st2[idx, cv2.CC_STAT_AREA] > a_main2 * 0.02:
                    k2[idx] = 1
            fg_bin = k2[cc2]

    # 8) Rellenar micro-agujeros internos (<= 0.8% del area)
    inv = (1 - fg_bin).astype(np.uint8)
    n_h, h_labels, h_stats, _ = cv2.connectedComponentsWithStats(inv, connectivity=4)
    fg_area = max(1, int(fg_bin.sum()))
    fill_lut = np.zeros(n_h, dtype=bool)
    for idx in range(1, n_h):
        x0 = h_stats[idx, cv2.CC_STAT_LEFT]
        y0 = h_stats[idx, cv2.CC_STAT_TOP]
        x1 = x0 + h_stats[idx, cv2.CC_STAT_WIDTH]
        y1 = y0 + h_stats[idx, cv2.CC_STAT_HEIGHT]
        if x0 > 0 and y0 > 0 and x1 < w and y1 < h and h_stats[idx, cv2.CC_STAT_AREA] < fg_area * 0.008:
            fill_lut[idx] = True
    if fill_lut.any():
        fg_bin[fill_lut[h_labels]] = 1

    # 9) Anti-aliasing suave (1 px) + descontaminacion de halo en el borde exterior
    eroded = cv2.erode(fg_bin, k3, iterations=1)
    rim = (fg_bin == 1) & (eroded == 0)
    weak_rim = rim & (diff < 18.0) & (chroma_shift < 5.0) & (sat < 22)
    fg_bin[weak_rim] = 0

    alpha = cv2.GaussianBlur(fg_bin.astype(np.float32), (3, 3), 0.7)
    alpha = np.clip((alpha - 0.16) / 0.72, 0.0, 1.0)
    alpha[alpha < 0.04] = 0.0

    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    bg_rgb = bg[..., ::-1]
    edge = (alpha > 0.04) & (alpha < 0.96)
    decon = rgb.copy()
    a_safe = np.maximum(alpha[edge, None], 0.32)
    decon[edge] = np.clip((rgb[edge] - (1.0 - alpha[edge, None]) * bg_rgb[edge]) / a_safe, 0, 255)
    decon[alpha <= 0.04] = 0

    rgba = np.dstack([decon.astype(np.uint8), np.round(alpha * 255).astype(np.uint8)])

    nz = np.where(rgba[..., 3] > 12)
    if len(nz[0]) == 0:
        return Image.fromarray(rgba, "RGBA")
    y0, y1 = max(0, int(nz[0].min()) - 6), min(h, int(nz[0].max()) + 7)
    x0, x1 = max(0, int(nz[1].min()) - 6), min(w, int(nz[1].max()) + 7)
    return Image.fromarray(rgba[y0:y1, x0:x1], "RGBA")


def resize_max_height(img: Image.Image, max_h: int = 420) -> Image.Image:
    if img.height <= max_h:
        return img
    scale = max_h / img.height
    return img.resize((max(1, round(img.width * scale)), max_h), Image.Resampling.LANCZOS)


def make_portrait(pose_img: Image.Image, char_id: str, size: int = 256) -> Image.Image:
    """Recorta cabeza/cuello centrado desde pose1 evitando manos laterales."""
    w, h = pose_img.size
    ratio = PORTRAIT_HEAD_RATIO.get(char_id, 0.45)
    crop_h = max(1, int(h * ratio))
    head_slice = pose_img.crop((0, 0, w, crop_h))

    arr = np.array(head_slice)
    mask = (arr[..., 3] > 20).astype(np.uint8)
    n_cc, cc, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if n_cc > 1:
        main = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        arr[cc != main, 3] = 0
        head_slice = Image.fromarray(arr, "RGBA")

    alpha = np.array(head_slice.getchannel("A"))
    nz = np.where(alpha > 20)
    if len(nz[0]):
        y0, y1 = max(0, int(nz[0].min()) - 6), min(crop_h, int(nz[0].max()) + 6)
        x0, x1 = max(0, int(nz[1].min()) - 6), min(w, int(nz[1].max()) + 6)
        head_slice = head_slice.crop((x0, y0, x1, y1))

    inner = size - 20
    scale = min(inner / max(1, head_slice.width), inner / max(1, head_slice.height))
    nw = max(1, round(head_slice.width * scale))
    nh = max(1, round(head_slice.height * scale))
    resized = head_slice.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
    return canvas


def process_character(char_id: str, src_path: Path, out_dir: Path) -> list[Image.Image]:
    bgr = cv2.imread(str(src_path))
    if bgr is None:
        raise FileNotFoundError(f"No se pudo leer {src_path}")
    h, w = bgr.shape[:2]
    splits, valleys = find_pose_splits(bgr)
    sheet_bg = fit_sheet_row_bg(bgr, valleys)
    out_dir.mkdir(parents=True, exist_ok=True)

    outputs: list[Image.Image] = []
    for i, (x0, x1) in enumerate(splits, start=1):
        pad = 10
        cx0 = max(0, x0 - pad)
        cx1 = min(w, x1 + pad)
        cell = bgr[:, cx0:cx1]
        cell_bg = sheet_bg[:, cx0:cx1]
        rgba = extract_pose_rgba(cell, cell_bg)
        rgba = resize_max_height(rgba, max_h=420)
        out_path = out_dir / f"pose{i}.webp"
        rgba.save(out_path, format="WEBP", quality=86, method=4)
        outputs.append(rgba)

    portrait = make_portrait(outputs[0], char_id, size=256)
    portrait.save(out_dir / "retrato.webp", format="WEBP", quality=88, method=4)
    outputs.append(portrait)
    return outputs


def build_contact_sheet(rows: list[tuple[str, list[Image.Image]]], out_path: Path) -> None:
    """Genera planilla visual sobre fondo verde quincho (#153d34) + crema (#fff4d2)."""
    cell_w, cell_h = 220, 240
    cols = 5
    sheet = Image.new("RGB", (cols * cell_w, len(rows) * cell_h), (21, 61, 52))
    for r_idx, (_, imgs) in enumerate(rows):
        for c_idx, img in enumerate(imgs):
            bg_col = (21, 61, 52) if (r_idx + c_idx) % 2 == 0 else (255, 244, 210)
            tile = Image.new("RGBA", (cell_w, cell_h), (*bg_col, 255))
            scale = min((cell_w - 20) / max(1, img.width), (cell_h - 20) / max(1, img.height))
            nw, nh = max(1, round(img.width * scale)), max(1, round(img.height * scale))
            rs = img.resize((nw, nh), Image.Resampling.LANCZOS)
            tile.alpha_composite(rs, ((cell_w - nw) // 2, (cell_h - nh) // 2))
            sheet.paste(tile.convert("RGB"), (c_idx * cell_w, r_idx * cell_h))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src-dir", type=Path, required=True, help="Carpeta con las planchas Pixar 3D")
    ap.add_argument("--contact", type=Path, default=None, help="Ruta opcional para planilla de auditoria PNG")
    ap.add_argument("--only", nargs="*", default=None, help="Procesar solo ciertos IDs")
    args = ap.parse_args()

    selected = args.only or list(DEFAULT_PATTERNS.keys())
    contact_rows: list[tuple[str, list[Image.Image]]] = []
    max_kb = 0.0
    total_files = 0

    for char_id in selected:
        fname = DEFAULT_PATTERNS.get(char_id, f"pixar_{char_id}_poses.jpg")
        src_path = args.src_dir / fname
        if not src_path.exists():
            matches = sorted(args.src_dir.glob(f"pixar_{char_id}_poses*.jpg"))
            if not matches:
                print(f"[SKIP] {char_id}: no se encontro plancha en {args.src_dir}")
                continue
            src_path = matches[-1]
        out_dir = OUT_ROOT / char_id
        imgs = process_character(char_id, src_path, out_dir)
        contact_rows.append((char_id, imgs))
        sizes = []
        for name in ("pose1.webp", "pose2.webp", "pose3.webp", "pose4.webp", "retrato.webp"):
            kb = (out_dir / name).stat().st_size / 1024.0
            max_kb = max(max_kb, kb)
            total_files += 1
            sizes.append(f"{name.split('.')[0]}={kb:.1f}KB")
        print(f"[OK] {char_id:7s} <- {src_path.name} | " + ", ".join(sizes))

    if args.contact and contact_rows:
        build_contact_sheet(contact_rows, args.contact)
        print(f"[CONTACT] {args.contact}")
    print(f"Total: {total_files} sprites .webp | Maximo: {max_kb:.1f} KB")


if __name__ == "__main__":
    main()
