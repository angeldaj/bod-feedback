"""Genera public/pan-de-jamon/villa/letrerito-verde.webp a partir de
letrerito.webp: la madera pasa a verde pino y el filo y los clavitos a dorado, como los
letreros de los locales de la villa. El acebo se conserva.

Uso: python scripts/generate-letrerito-verde.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/pan-de-jamon/villa/letrerito.webp"
OUT = ROOT / "public/pan-de-jamon/villa/letrerito-verde.webp"

RIM = 21  # grosor del filo, en px desde el borde de la plaquita
NAILS = [(31, 88), (450, 88)]  # centros de los clavitos
NAIL_R = 10


def gradient_map(lum, stops):
    """Pinta la luminancia (0–1) con una rampa de colores."""
    xs = np.array([s[0] for s in stops])
    out = np.zeros(lum.shape + (3,))
    for c in range(3):
        out[..., c] = np.interp(lum, xs, [s[1][c] for s in stops])
    return out


GREEN = [(0.0, (6, 22, 15)), (0.35, (14, 44, 32)), (0.6, (24, 68, 50)), (0.85, (40, 96, 72)), (1.0, (70, 130, 100))]
GOLD = [(0.0, (60, 34, 6)), (0.3, (128, 84, 22)), (0.55, (196, 146, 60)), (0.8, (236, 196, 112)), (1.0, (255, 240, 190))]


def main():
    im = np.array(Image.open(SRC).convert("RGBA")).astype(float)
    rgb, alpha = im[..., :3], im[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255

    h, w = alpha.shape
    yy, xx = np.mgrid[0:h, 0:w]

    # Acebo: hojas verdes y bayas rojas, solo en la esquina de arriba a la izquierda.
    corner = (xx < 115) & (yy < 80)
    holly = corner & ((g > r * 0.9) | ((r > 120) & (g < r * 0.38) & (b < r * 0.38)))
    wood = (r > 140) & (g > r * 0.42) & (g < r * 0.85) & (b < g)
    # Se rellenan los huecos (brillos de las bayas) y se agrega un borde fino
    # sin tragarse la madera de al lado.
    holly = ndimage.binary_fill_holes(ndimage.binary_closing(holly, iterations=2))
    holly |= ndimage.binary_dilation(holly, iterations=1) & corner & ~wood

    nails = np.zeros_like(holly)
    for cx, cy in NAILS:
        nails |= (xx - cx) ** 2 + (yy - cy) ** 2 <= NAIL_R**2

    solid = alpha > 128
    dist = ndimage.distance_transform_edt(solid)
    rim = dist < RIM

    # La madera es clara; se estira el contraste para que la veta se note en verde.
    l = np.clip((lum - 0.25) / 0.7, 0, 1)
    green = gradient_map(l, GREEN)
    gold = gradient_map(np.clip((lum - 0.15) / 0.8, 0, 1), GOLD)

    # Mezcla suave entre filo e interior.
    t = np.clip((dist - (RIM - 2)) / 3, 0, 1)[..., None]
    painted = gold * (1 - t) + green * t
    painted = np.where(nails[..., None], gold, painted)

    keep = holly[..., None]
    out_rgb = np.where(keep, rgb, painted)
    out = np.dstack([out_rgb, alpha]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out, "RGBA").save(OUT, "WEBP", quality=90, method=6)
    print(f"Listo: {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
