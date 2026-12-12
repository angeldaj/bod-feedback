"""Bosque del fondo de la villa ya atenuado.

Hornea en la imagen lo que antes hacía el CSS en cada repintado sobre
`pinos-fondo.webp`: `saturate(0.8) brightness(0.8)`, `opacity: 0.55` y los
bordes desvanecidos (`mask-image` de transparente a opaco en el 12 % de cada
lado), para que las dos mitades del bosque se fundan sin costura. Las mismas
fórmulas que usa el navegador para los filtros CSS (en sRGB).

Uso:
  python scripts/generate-pinos-fondo-dim.py
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
VILLA = ROOT / "public/pan-de-jamon/villa"
SRC = VILLA / "pinos-fondo.webp"
OUT = VILLA / "pinos-fondo-dim.webp"

SATURATE = 0.8
BRIGHTNESS = 0.8
OPACITY = 0.55
FADE = 0.12  # ancho del desvanecido en cada borde, en fracción del ancho


def main() -> None:
    image = np.asarray(Image.open(SRC).convert("RGBA")).astype(np.float64) / 255
    rgb, alpha = image[..., :3], image[..., 3]

    s = SATURATE
    matrix = np.array(
        [
            [0.2126 + 0.7874 * s, 0.7152 - 0.7152 * s, 0.0722 - 0.0722 * s],
            [0.2126 - 0.2126 * s, 0.7152 + 0.2848 * s, 0.0722 - 0.0722 * s],
            [0.2126 - 0.2126 * s, 0.7152 - 0.7152 * s, 0.0722 + 0.9278 * s],
        ]
    )
    rgb = np.clip(rgb @ matrix.T, 0, 1) * BRIGHTNESS

    width = alpha.shape[1]
    t = (np.arange(width) + 0.5) / width
    mask = np.clip(np.minimum(t, 1 - t) / FADE, 0, 1)
    alpha = alpha * OPACITY * mask[np.newaxis, :]

    out = np.dstack([rgb, alpha])
    Image.fromarray(np.round(out * 255).astype(np.uint8), "RGBA").save(OUT, "WEBP", quality=85, method=6)
    print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
