#!/usr/bin/env python3
"""Recorta planchas de props Pixar 3D (grilla cols x rows sobre fondo gris liso) a .webp transparentes.

Uso:
  python arte/recortar_props.py --src <imagen> --out-dir <carpeta> --cols 4 --rows 2 --names a b c d e f g h [--contact <png>]
"""

from __future__ import annotations

import argparse
from pathlib import Path
import cv2
import numpy as np
from PIL import Image


def extract_prop_rgba(
    bgr: np.ndarray,
    max_dim: int = 320,
    keep_metal: bool = False,
    keep_multi: bool = False,
) -> Image.Image:
    """Extrae un prop aislado sobre fondo gris uniforme preservando blancos/queso y removiendo sombra suave."""
    h, w = bgr.shape[:2]
    # Estimar fondo uniforme desde el borde de la celda (4 lados)
    border_px = np.concatenate(
        [
            bgr[:10, :].reshape(-1, 3),
            bgr[-10:, :].reshape(-1, 3),
            bgr[:, :10].reshape(-1, 3),
            bgr[:, -10:].reshape(-1, 3),
        ],
        axis=0,
    ).astype(np.float32)
    bg_col = np.median(border_px, axis=0)  # (3,)

    bgr_f = bgr.astype(np.float32)
    diff = np.linalg.norm(bgr_f - bg_col[None, None, :], axis=2)
    lum = 0.114 * bgr_f[..., 0] + 0.587 * bgr_f[..., 1] + 0.299 * bgr_f[..., 2]
    bg_lum = float(0.114 * bg_col[0] + 0.587 * bg_col[1] + 0.299 * bg_col[2])
    dlum = lum - bg_lum
    chroma_shift = np.abs((bgr_f[..., 0] - bgr_f[..., 2]) - (bg_col[0] - bg_col[2]))

    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    sat = hsv[..., 1]
    val = hsv[..., 2]
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    grad = np.hypot(
        cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3),
        cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3),
    )

    # Fondo liso + sombra gris fria (las sombras son gris neutro claro: sat baja, warmth<=3, val>135;
    # las carnes, queso, madera, mimbre y Lois son calidos/saturados, y la provoletera negra tiene val<110)
    warmth = bgr_f[..., 2] - bgr_f[..., 0]
    if keep_metal:
        shadow_cand = (dlum < 4.0) & (dlum > -95.0) & (warmth < 2.5) & (sat < 26) & (grad < 32) & (val > 132)
    else:
        shadow_cand = (
            ((dlum < 5.0) & (dlum > -105.0) & (warmth < 3.5) & (sat < 38) & (val > 135))
            | ((dlum < 0.0) & (dlum > -75.0) & (warmth < 11.0) & (sat < 42) & (grad < 28) & (val > 148))
        )
    bg_cand = (
        ((diff < 18.0) & (chroma_shift < 6.0) & (sat < 26) & (grad < 28))
        | shadow_cand
    )

    # Flood-fill desde los 4 bordes
    n_bg, bg_labels = cv2.connectedComponents(bg_cand.astype(np.uint8), connectivity=4)
    bg_lut = np.zeros(n_bg, dtype=bool)
    bg_lut[np.unique(bg_labels[0, :])] = True
    bg_lut[np.unique(bg_labels[-1, :])] = True
    bg_lut[np.unique(bg_labels[:, 0])] = True
    bg_lut[np.unique(bg_labels[:, -1])] = True
    bg_lut[0] = False
    is_bg = bg_lut[bg_labels]

    # Hueco cerrado real (ej. el ojo del mango de la provoletera)
    pure_bg = (diff < 14.0) & (chroma_shift < 4.0) & (sat < 16) & (grad < 20) & (~is_bg)
    n_in, in_labels, in_stats, _ = cv2.connectedComponentsWithStats(pure_bg.astype(np.uint8), connectivity=4)
    in_lut = np.zeros(n_in, dtype=bool)
    for idx in range(1, n_in):
        if in_stats[idx, cv2.CC_STAT_AREA] >= 35:
            x0, y0 = in_stats[idx, cv2.CC_STAT_LEFT], in_stats[idx, cv2.CC_STAT_TOP]
            bw, bh = in_stats[idx, cv2.CC_STAT_WIDTH], in_stats[idx, cv2.CC_STAT_HEIGHT]
            sub = in_labels[y0 : y0 + bh, x0 : x0 + bw] == idx
            if float(np.median(diff[y0 : y0 + bh, x0 : x0 + bw][sub])) < 10.0:
                in_lut[idx] = True
    if in_lut.any():
        is_bg |= in_lut[in_labels]

    fg_bin = (~is_bg).astype(np.uint8)
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    fg_bin = cv2.morphologyEx(fg_bin, cv2.MORPH_OPEN, k3, iterations=1)

    # Componente conectada principal (y gotitas/particulas cercanas si keep_multi)
    n_cc, cc_labels, stats, _ = cv2.connectedComponentsWithStats(fg_bin, connectivity=8)
    if n_cc > 1:
        main_idx = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        if keep_multi:
            keep = np.zeros(n_cc, dtype=bool)
            keep[main_idx] = True
            for i in range(1, n_cc):
                if stats[i, cv2.CC_STAT_AREA] >= 10:
                    keep[i] = True
            fg_bin = keep[cc_labels].astype(np.uint8)
        else:
            fg_bin = (cc_labels == main_idx).astype(np.uint8)

    # Limpiar halo fino de borde gris
    eroded = cv2.erode(fg_bin, k3, iterations=1)
    rim = (fg_bin == 1) & (eroded == 0)
    fg_bin[rim & (diff < 22.0) & (sat < 20)] = 0

    alpha = cv2.GaussianBlur(fg_bin.astype(np.float32), (3, 3), 0.7)
    alpha = np.clip((alpha - 0.16) / 0.72, 0.0, 1.0)
    alpha[alpha < 0.04] = 0.0

    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float32)
    bg_rgb = bg_col[::-1]
    edge = (alpha > 0.04) & (alpha < 0.96)
    decon = rgb.copy()
    a_safe = np.maximum(alpha[edge, None], 0.34)
    decon[edge] = np.clip((rgb[edge] - (1.0 - alpha[edge, None]) * bg_rgb[None, :]) / a_safe, 0, 255)
    decon[alpha <= 0.04] = 0

    rgba = np.dstack([decon.astype(np.uint8), np.round(alpha * 255).astype(np.uint8)])

    # Recorte ajustado con margen de 6 px
    nz = np.where(rgba[..., 3] > 12)
    if len(nz[0]):
        y0, y1 = max(0, int(nz[0].min()) - 6), min(h, int(nz[0].max()) + 7)
        x0, x1 = max(0, int(nz[1].min()) - 6), min(w, int(nz[1].max()) + 7)
        rgba = rgba[y0:y1, x0:x1]

    img = Image.fromarray(rgba, "RGBA")
    if max(img.width, img.height) > max_dim:
        scale = max_dim / max(img.width, img.height)
        img = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.Resampling.LANCZOS)
    return img


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", type=Path, required=True)
    ap.add_argument("--out-dir", type=Path, required=True)
    ap.add_argument("--cols", type=int, required=True)
    ap.add_argument("--rows", type=int, required=True)
    ap.add_argument("--names", nargs="+", required=True)
    ap.add_argument("--max-dim", type=int, default=320)
    ap.add_argument("--keep-metal", action="store_true", help="Proteger reflejos grises metalicos (ej. pinzas, tenedor)")
    ap.add_argument("--keep-multi", action="store_true", help="Conservar componentes secundarios cercanos (ej. gotitas)")
    ap.add_argument("--contact", type=Path, default=None)
    args = ap.parse_args()

    bgr = cv2.imread(str(args.src))
    if bgr is None:
        raise FileNotFoundError(args.src)
    h, w = bgr.shape[:2]
    cw = w / args.cols
    ch = h / args.rows
    args.out_dir.mkdir(parents=True, exist_ok=True)

    imgs: list[tuple[str, Image.Image]] = []
    idx = 0
    for r in range(args.rows):
        for c in range(args.cols):
            if idx >= len(args.names):
                break
            x0, x1 = int(round(c * cw)), int(round((c + 1) * cw))
            y0, y1 = int(round(r * ch)), int(round((r + 1) * ch))
            cell = bgr[y0:y1, x0:x1]
            name = args.names[idx]
            metal_hint = args.keep_metal or any(
                k in name for k in ("pinza", "tenedor", "cubierto", "vaso", "plato", "hielo", "esponja", "frasco", "botella")
            )
            multi_hint = args.keep_multi or any(k in name for k in ("vaso", "espuma", "hielo", "botella", "mojado"))
            im = extract_prop_rgba(cell, max_dim=args.max_dim, keep_metal=metal_hint, keep_multi=multi_hint)
            out_path = args.out_dir / f"{name}.webp"
            im.save(out_path, format="WEBP", quality=88, method=4)
            print(f"[OK] {name:18s} {im.size}  {out_path.stat().st_size/1024:.1f} KB")
            imgs.append((name, im))
            idx += 1

    if args.contact and imgs:
        tile_w, tile_h = 240, 220
        sheet = Image.new("RGB", (args.cols * tile_w, args.rows * tile_h), (34, 24, 20))
        for i, (_, im) in enumerate(imgs):
            r, c = divmod(i, args.cols)
            bg_col = (34, 24, 20) if (r + c) % 2 == 0 else (164, 108, 64)
            tile = Image.new("RGBA", (tile_w, tile_h), (*bg_col, 255))
            scale = min((tile_w - 24) / max(1, im.width), (tile_h - 24) / max(1, im.height))
            nw, nh = max(1, round(im.width * scale)), max(1, round(im.height * scale))
            rs = im.resize((nw, nh), Image.Resampling.LANCZOS)
            tile.alpha_composite(rs, ((tile_w - nw) // 2, (tile_h - nh) // 2))
            sheet.paste(tile.convert("RGB"), (c * tile_w, r * tile_h))
        args.contact.parent.mkdir(parents=True, exist_ok=True)
        sheet.save(args.contact)
        print(f"[CONTACT] {args.contact}")


if __name__ == "__main__":
    main()
