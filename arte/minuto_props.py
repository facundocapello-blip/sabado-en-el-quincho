#!/usr/bin/env python3
"""Arte derivado del modo corto: sale de los dibujos que ya están en dist/saga, sin generar nada nuevo.

  valen_senala_ema / valen_yo  Valen en la sillita con el brazo de su pose de pie
  pure_mancha                  el puré de la cuchara, suelto
  lois_panza0..3               Lois sentado, con la panza cada vez más llena

Uso: python arte/minuto_props.py [--lamina salida.png]
"""
from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SAGA = Path(__file__).resolve().parent.parent / "dist" / "saga"
OUT = SAGA / "props" / "minuto"


def abrir(ruta: str) -> Image.Image:
    return Image.open(SAGA / f"{ruta}.webp").convert("RGBA")


def poligono(size, puntos, suave=0.8) -> Image.Image:
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon(puntos, fill=255)
    return m.filter(ImageFilter.GaussianBlur(suave))


def con_alfa(img: Image.Image, mascara: Image.Image) -> Image.Image:
    a = np.asarray(img.getchannel("A"), np.float32) * np.asarray(mascara, np.float32) / 255
    out = img.copy()
    out.putalpha(Image.fromarray(a.astype(np.uint8)))
    return out


def valen(grados: float, codo=(86, 139), escala=0.66) -> Image.Image:
    base = abrir("props/cap4/valen_idle")
    tam = base.size
    # 1. Sacar el antebrazo apoyado: atrás queda la bandeja limpia del cuadro «hungry».
    antebrazo = poligono(tam, [(70, 133), (77, 133), (89, 141), (90, 157), (78, 166), (42, 166), (42, 150)], 0.5)
    limpio = con_alfa(base, Image.eval(antebrazo, lambda v: 255 - v))
    hungry = Image.new("RGBA", tam)
    hungry.paste(abrir("props/cap4/valen_hungry"), (0, 0))
    bandeja = con_alfa(hungry, poligono(tam, [(38, 150.5), (80, 150.5), (80, 144), (94, 144), (94, 170), (38, 170)], 0.4))
    # 2. Brazo que señala, de la pose de pie, espejado hacia el lado de Ema.
    pie = abrir("personajes/valen/pose2")
    brazo = con_alfa(pie, poligono(pie.size, [(157, 140), (172, 180), (236, 118), (236, 52), (204, 52), (178, 116)], 0.5))
    eje = (166, 160)
    lado = 640
    lienzo = Image.new("RGBA", (lado, lado))
    lienzo.paste(brazo, (lado // 2 - eje[0], lado // 2 - eje[1]))
    lienzo = lienzo.transpose(Image.FLIP_LEFT_RIGHT).rotate(grados, Image.BICUBIC)
    n = round(lado * escala)
    lienzo = lienzo.resize((n, n), Image.LANCZOS)
    capa = Image.new("RGBA", tam)
    capa.paste(lienzo, (codo[0] - n // 2, codo[1] - n // 2))
    # 3. Bandeja, brazo y encima el cuerpo: la manga tapa la unión.
    out = Image.new("RGBA", tam)
    for c in (bandeja, capa, limpio):
        out.alpha_composite(c)
    return out


def pure() -> Image.Image:
    img = abrir("props/cap4/cuchara_pure")
    rgb = np.asarray(img)
    hsv = cv2.cvtColor(rgb[..., :3], cv2.COLOR_RGB2HSV)
    m = ((hsv[..., 0] > 13) & (hsv[..., 0] < 34) & (hsv[..., 1] > 70) & (rgb[..., 3] > 200)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    _, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    k = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    masc = Image.fromarray(((lab == k) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.9))
    out = con_alfa(img, masc)
    return out.crop(out.getbbox())


def lois(k: float) -> Image.Image:
    src = np.asarray(abrir("personajes/lois/pose1")).copy()
    # Limpieza del recorte original: sombra gris del piso, borde claro y restos sueltos.
    hsv = cv2.cvtColor(src[..., :3], cv2.COLOR_RGB2HSV)
    sombra = (hsv[..., 1] < 34) & (hsv[..., 2] > 120)
    sombra[:338] = False
    src[..., 3][sombra] = 0
    firme = cv2.morphologyEx((src[..., 3] > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    _, lab, stats, _ = cv2.connectedComponentsWithStats(firme)
    firme = (lab == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    firme = cv2.erode(firme, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    src[..., 3] = cv2.GaussianBlur(firme * 255, (0, 0), 0.8)
    h, w = src.shape[:2]
    W, H = 440, h
    lienzo = np.zeros((H, W, 4), np.float32)
    x0 = (W - w) // 2
    lienzo[:, x0:x0 + w] = src
    lienzo[..., :3] *= lienzo[..., 3:] / 255
    cx, cy, alto = x0 + 137.0, 292.0, 88.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Perfil de barril bajo: el collar, los hombros y las patas quedan en su lugar.
    v = np.abs((yy - cy) / np.where(yy < cy, alto * 1.12, alto))
    peso = np.clip(1 - v ** 2.2, 0, 1) ** 1.25
    fx = 1 + k * peso
    dx = (xx - cx) / fx
    cae = k * 20 * np.exp(-(((yy - cy - 12) / 40) ** 2)) * np.exp(-((dx / 60) ** 2))
    out = cv2.remap(lienzo, (cx + dx).astype(np.float32), (yy - cae).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT)
    # Volumen: luz arriba al centro y sombra hacia los bordes de la panza.
    r2 = (dx / 78) ** 2 + ((yy - cy + 22) / 80) ** 2
    luz = 1 + min(1.0, k) * peso * (0.16 * np.exp(-r2 * 2.2) - 0.2 * np.clip(r2 - 0.45, 0, 1))
    out[..., :3] *= luz[..., None]
    out = np.clip(out, 0, 255)
    a = out[..., 3:]
    out[..., :3] = np.where(a > 0, np.minimum(255, out[..., :3] * 255 / np.maximum(a, 1)), 0)
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--lamina")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    piezas = {"valen_senala_ema": valen(46), "valen_yo": valen(-8), "pure_mancha": pure()}
    for i, k in enumerate((0, 0.28, 0.6, 1.0)):
        piezas[f"lois_panza{i}"] = lois(k)
    for nombre, img in piezas.items():
        img.save(OUT / f"{nombre}.webp", quality=90, method=6)
    if args.lamina:
        hoja = Image.new("RGBA", (1500, 900), "#6d4a36")
        x = 0
        for n in ("valen_senala_ema", "valen_yo"):
            g = piezas[n].crop((0, 0, 232, 220)).resize((464, 440), Image.LANCZOS)
            hoja.alpha_composite(g, (x, 0)); x += 480
        hoja.alpha_composite(piezas["pure_mancha"].resize([v * 4 for v in piezas["pure_mancha"].size]), (x, 40))
        for i in range(4):
            hoja.alpha_composite(piezas[f"lois_panza{i}"].crop((30, 0, 410, 420)), (i * 372, 460))
        hoja.convert("RGB").save(args.lamina)


if __name__ == "__main__":
    main()
