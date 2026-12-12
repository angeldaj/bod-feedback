"""Nieve acumulada para la villa del pan de jamón.

Para cada casa y cada árbol calcula, a partir del contorno de su imagen, dónde
se apoyaría la nieve (los bordes que miran hacia arriba: techos, letreros,
ramas) y pinta ahí una capa de fieltro con la textura `nieve-relleno.webp`.
Saca tres capas por pieza, de fina a gruesa, para que la nieve se vaya
juntando en pantalla. Cada capa es más alta que la imagen original (la nieve
sobresale por arriba): se ancla abajo y al mismo ancho.

Los pinos y las tejas se tapan unos a otros (cada piso cubre la parte de
arriba del de abajo), así que el contorno casi no tiene bordes hacia arriba.
Para ellos se busca además la línea de sombra bajo cada piso o fila de tejas
y se apoya ahí una franja de nieve con bultos y chorreones.

Los árboles no sirven por contorno (cada piso de ramas tapa al de abajo):
para ellos se le pide a Codex una copia de la imagen con nieve en las ramas,
sobre fondo verde #00FF00, y de ahí se extrae solo la nieve.

Uso:
  python scripts/generate-villa-snow.py                  # casas
  python scripts/generate-villa-snow.py --arboles <dir>  # árboles: <dir>/<nombre>-snow.png
"""

import sys

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.signal import find_peaks

ROOT = Path(__file__).resolve().parent.parent
VILLA = ROOT / "public/pan-de-jamon/villa"
OUT = VILLA / "nieve"
FILL = ROOT / "public/pan-de-jamon/texturas/nieve-relleno.webp"

# Pieza y cuánta nieve aguanta (1 = normal).
PIECES = {
    "casa-cabana": 1.0,
    "casa-kiosko": 1.0,
    "panaderia": 1.0,
    "pino-1": 1.0,
    "pino-2": 1.0,
    "pino-3": 1.0,
    "pino-4": 1.0,
    "pino-5": 1.0,
}

# Pinos: se detecta cada piso por las muescas del contorno.
TIERED = {"pino-1", "pino-2", "pino-3", "pino-4", "pino-5"}

# Kiosko (coordenadas de la imagen original, 640x811): el caballete bajo el
# letrero y la unión entre las dos filas de tejas.
KIOSK_RIDGE = (62, 578, 175)  # x0, x1, y desde donde se busca el caballete
KIOSK_ROWS = [(30, 610, 262, 56)]  # x0, x1, y aproximada, alto de la fila

STAGES = (0.45, 0.75, 1.0)
# Alto que la imagen gana arriba, en % del ancho: la nieve más gruesa cabe ahí.
PAD = 0.04


def shift(mask: np.ndarray, dy: int) -> np.ndarray:
    """Corre la máscara dy filas hacia abajo (dy negativo: hacia arriba)."""
    out = np.zeros_like(mask)
    if dy > 0:
        out[dy:] = mask[:-dy]
    elif dy < 0:
        out[:dy] = mask[-dy:]
    else:
        out[:] = mask
    return out


def lumpy_noise(width: int, height: int, scale: float, seed: int) -> np.ndarray:
    """Ruido suave en [0, 1] para que el borde de la nieve tenga bultos."""
    rng = np.random.default_rng(seed)
    small = rng.random((max(2, int(height / scale)) + 2, max(2, int(width / scale)) + 2))
    big = ndimage.zoom(small, (height / small.shape[0] + 0.01, width / small.shape[1] + 0.01), order=3)
    big = big[:height, :width]
    return (big - big.min()) / (np.ptp(big) or 1)


def tile(texture: Image.Image, width: int, height: int, size: int) -> np.ndarray:
    tex = texture.convert("RGB").resize((size, size), Image.LANCZOS)
    canvas = Image.new("RGB", (width, height))
    for y in range(0, height, size):
        for x in range(0, width, size):
            canvas.paste(tex, (x, y))
    return np.asarray(canvas, dtype=np.float32) / 255


def snow_layer(alpha: np.ndarray, unit: float, amount: float, seed: int) -> np.ndarray:
    """Máscara (0–1) de la nieve sobre los bordes que miran hacia arriba."""
    solid = alpha > 0.5
    # Se rellenan los dientes de las tejas para que la nieve corra seguida.
    radius = max(2, round(unit * 1.1))
    disc = np.hypot(*np.mgrid[-radius : radius + 1, -radius : radius + 1]) <= radius
    smooth = ndimage.binary_closing(solid, structure=disc) | solid
    # Borde superior: sólido con aire justo encima.
    top = smooth & ~shift(smooth, 1)
    # Solo bordes que miran hacia arriba (hasta ~65° de pendiente): las
    # paredes no juntan nieve.
    field = ndimage.gaussian_filter(smooth.astype(np.float32), unit * 0.8)
    gy = ndimage.sobel(field, axis=0)
    gx = ndimage.sobel(field, axis=1)
    top &= gy > 0.42 * np.hypot(gx, gy)
    top |= shift(top, 1) & smooth
    # Fuera los bordes cortos (salientes de pared, esquinas): grumos sueltos.
    labels, count = ndimage.label(top, structure=np.ones((3, 3)))
    if count:
        sizes = ndimage.sum(top, labels, range(1, count + 1))
        top &= np.isin(labels, np.flatnonzero(sizes >= unit * 5) + 1)

    depth_in = max(2, round(unit * 2.6 * amount))
    rise = max(2, round(unit * 2.6 * amount))
    noise = lumpy_noise(alpha.shape[1], alpha.shape[0], unit * 3.2, seed)

    # Distancia real al borde: en las pendientes el grosor sigue el techo
    # en vez de bajar en escalones.
    reach = ndimage.distance_transform_edt(~top)
    snow = smooth & (reach <= depth_in)
    # Arriba crece con bultos: el ruido decide cuánto sube en cada punto.
    # Solo aire con techo debajo: nada de nieve colgando bajo un alero.
    floor = np.zeros_like(solid)
    for d in range(1, rise + 1):
        floor |= shift(top, -d)
    above = ~smooth & floor & (reach <= rise)
    snow |= above & (reach <= rise * (0.45 + 0.75 * noise))

    soft = ndimage.gaussian_filter(snow.astype(np.float32), unit * 0.45)
    mask = np.clip((soft - 0.42) * 6, 0, 1)
    # Sin manchitas sueltas: fuera las islas diminutas.
    labels, count = ndimage.label(mask > 0.5)
    if count:
        sizes = ndimage.sum(mask > 0.5, labels, range(1, count + 1))
        small = np.isin(labels, np.flatnonzero(sizes < (unit * 1.6) ** 2) + 1)
        mask[small] = 0
    return ndimage.gaussian_filter(mask, 0.7)


def noise_1d(width: int, scale: float, seed: int) -> np.ndarray:
    """Ruido suave en [0, 1] a lo ancho."""
    rng = np.random.default_rng(seed)
    small = rng.random(max(2, int(width / scale)) + 3)
    big = ndimage.zoom(small, width / small.size + 0.01, order=3)[:width]
    return (big - big.min()) / (np.ptp(big) or 1)


def shadow_curve(lum: np.ndarray, solid: np.ndarray, x0: int, x1: int, y0: float, y1: float, size: float) -> np.ndarray:
    """Fila más oscura bajo cada columna: la sombra que deja el piso de arriba."""
    ys = []
    for x in range(x0, x1):
        mid = y0 + (y1 - y0) * (x - x0) / max(1, x1 - x0)
        lo, hi = int(mid - 0.1 * size), int(mid + 0.4 * size)
        column = lum[lo:hi, x].copy()
        column[~solid[lo:hi, x]] = 1e9
        ys.append(lo + int(np.argmin(column)))
    curve = ndimage.median_filter(np.array(ys, dtype=np.float32), size=max(3, (x1 - x0) // 12))
    # Sin picos: nada se aleja mucho de la línea entre las dos muescas.
    line = np.linspace(y0, y1, x1 - x0)
    return np.clip(curve, line - 0.12 * size, line + 0.3 * size)


def full_width(curve: np.ndarray, x0: int, width: int) -> np.ndarray:
    """Extiende la curva a todo el ancho repitiendo los extremos."""
    out = np.empty(width, dtype=np.float32)
    out[:x0] = curve[0]
    out[x0 : x0 + curve.size] = curve
    out[x0 + curve.size :] = curve[-1]
    return out


def band(solid: np.ndarray, curve: np.ndarray, below: float, above: float, unit: float, seed: int,
         columns: np.ndarray | None = None) -> np.ndarray:
    """Franja de nieve apoyada en `curve`: baja `below` con bultos y chorreones
    y sube `above` por encima; sobresale un poco del contorno."""
    height, width = solid.shape
    lumps = noise_1d(width, unit * 4, seed)
    drips = np.clip((noise_1d(width, unit * 2.2, seed + 7) - 0.62) / 0.38, 0, 1)
    depth = below * (0.6 + 0.7 * lumps) + below * 0.7 * drips
    rise = above * (0.55 + 0.9 * noise_1d(width, unit * 3, seed + 3))
    y = np.arange(height, dtype=np.float32)[:, None]
    strip = (y >= curve - rise) & (y <= curve + depth)
    if columns is not None:
        strip &= columns[None, :]
    near = ndimage.distance_transform_edt(~solid) <= unit * 1.1
    return (strip & solid) | (strip & near & (y <= curve + depth * 0.5))


def soften(snow: np.ndarray, unit: float) -> np.ndarray:
    soft = ndimage.gaussian_filter(snow.astype(np.float32), unit * 0.45)
    mask = np.clip((soft - 0.42) * 6, 0, 1)
    return ndimage.gaussian_filter(mask, 0.7)


def tier_snow(rgba: np.ndarray, pad: int, unit: float, amount: float, seed: int) -> np.ndarray:
    """Nieve sobre cada piso de un pino y en la punta."""
    height, width = rgba.shape[:2]
    solid = np.zeros((height + pad, width), dtype=bool)
    solid[pad:] = rgba[..., 3] > 128
    lum = np.zeros((height + pad, width), dtype=np.float32)
    lum[pad:] = rgba[..., :3].astype(np.float32) @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    lum = ndimage.gaussian_filter(lum, (1.5, width * 0.012))

    rows = solid.any(axis=1)
    left = np.where(rows, solid.argmax(axis=1), width / 2).astype(np.float32)
    right = np.where(rows, width - solid[:, ::-1].argmax(axis=1), width / 2).astype(np.float32)
    notches_l, _ = find_peaks(left, prominence=width * 0.03, distance=height * 0.06)
    notches_r, _ = find_peaks(-right, prominence=width * 0.03, distance=height * 0.06)

    # Solo el follaje junta nieve: el tronco (marrón) queda limpio.
    rgb = np.zeros((height + pad, width, 3), dtype=np.float32)
    rgb[pad:] = rgba[..., :3]
    foliage = solid & (rgb[..., 1] >= rgb[..., 0] * 0.95)
    trunk = solid & ~foliage

    snow = np.zeros_like(solid)
    top = int(rows.argmax())
    previous = top
    for i, yl in enumerate(notches_l):
        yr = notches_r[np.argmin(abs(notches_r - yl))]
        if abs(int(yr) - int(yl)) > height * 0.05:
            continue
        size = (yl - previous) if previous != top else (yl - top) * 0.75
        x0, x1 = int(left[yl]), int(right[yr])
        curve = full_width(shadow_curve(lum, solid, x0, x1, yl, yr, size), x0, width)
        snow |= band(foliage, curve, size * 0.3 * amount, unit * 1.3 * amount, unit, seed + i * 11)
        previous = yl

    # La punta: un capuchón que baja con bultos.
    first = notches_l[0] if len(notches_l) else top + height // 5
    cap = np.full(width, float(top), dtype=np.float32)
    snow |= band(foliage, cap, (first - top) * 0.3 * amount, unit * 0.8 * amount, unit, seed + 99)
    return soften(snow & ~trunk, unit)


def kiosk_snow(rgba: np.ndarray, pad: int, unit: float, amount: float, seed: int) -> np.ndarray:
    """Nieve sobre el caballete del kiosko y entre las filas de tejas."""
    height, width = rgba.shape[:2]
    solid = np.zeros((height + pad, width), dtype=bool)
    solid[pad:] = rgba[..., 3] > 128
    lum = np.zeros((height + pad, width), dtype=np.float32)
    lum[pad:] = rgba[..., :3].astype(np.float32) @ np.array([0.3, 0.59, 0.11], dtype=np.float32)
    lum = ndimage.gaussian_filter(lum, (1.5, width * 0.012))
    snow = np.zeros_like(solid)

    # Caballete: primer sólido después del hueco bajo el letrero (los postes no tienen hueco).
    x0, x1, y_start = KIOSK_RIDGE
    curve = np.zeros(width, dtype=np.float32)
    columns = np.zeros(width, dtype=bool)
    for x in range(x0, x1):
        column = solid[pad + y_start : pad + y_start + 90, x]
        gap = np.flatnonzero(~column)
        if gap.size == 0:
            continue
        after = np.flatnonzero(column[gap[0] :])
        if after.size:
            curve[x] = pad + y_start + gap[0] + after[0]
            columns[x] = True
    curve = ndimage.median_filter(curve, size=9)
    snow |= band(solid, curve, unit * 3.2 * amount, unit * 1.6 * amount, unit, seed, columns)

    for i, (x0, x1, y, size) in enumerate(KIOSK_ROWS):
        row = shadow_curve(lum, solid, x0, x1, pad + y, pad + y, size)
        columns = np.zeros(width, dtype=bool)
        columns[x0:x1] = True
        snow |= band(solid, full_width(row, x0, width), size * 0.32 * amount, unit * 1.0 * amount, unit,
                     seed + 5 + i, columns)
    return soften(snow, unit)


def render(name: str, amount: float, fill: Image.Image, seed: int) -> None:
    source = Image.open(VILLA / f"{name}.webp").convert("RGBA")
    width, height = source.size
    pad = round(width * PAD)
    alpha = np.zeros((height + pad, width), dtype=np.float32)
    alpha[pad:] = np.asarray(source.getchannel("A"), dtype=np.float32) / 255
    unit = width / 100
    texture = tile(fill, width, height + pad, max(64, round(unit * 26)))
    rgba = np.asarray(source)

    for index, stage in enumerate(STAGES, start=1):
        mask = snow_layer(alpha, unit, amount * stage, seed)
        if name in TIERED:
            mask = np.maximum(mask, tier_snow(rgba, pad, unit, amount * stage, seed))
        elif name == "casa-kiosko":
            mask = np.maximum(mask, kiosk_snow(rgba, pad, unit, amount * stage, seed))
        # Luz desde arriba: la cara de arriba más clara, la de abajo un poco gris.
        lit = ndimage.gaussian_filter(mask, unit * 0.8)
        light = np.clip(shift(lit, round(unit * 0.7)) - lit, -1, 1)
        shade = np.clip(1.0 + light[..., None] * np.array([0.32, 0.3, 0.24]), 0.82, 1.06)
        snow_rgb = np.clip(texture * 0.5 + 0.5, 0, 1) * np.array([1.0, 0.99, 0.97]) * shade
        # Sombra tibia bajo la nieve, sobre la pieza: le da volumen.
        under = np.clip(shift(ndimage.gaussian_filter(mask, unit * 0.5), round(unit * 0.6)) - mask, 0, 1)
        under *= alpha * 0.3
        out_alpha = np.clip(mask + under * (1 - mask), 0, 1)
        weight = (mask / np.maximum(out_alpha, 1e-4))[..., None]
        rgb = np.clip(snow_rgb * weight + np.array([0.22, 0.14, 0.1]) * (1 - weight), 0, 1)
        image = np.dstack([rgb, out_alpha])
        Image.fromarray((image * 255).astype(np.uint8), "RGBA").save(
            OUT / f"{name}-{index}.webp", quality=82, method=6
        )
    print(f"{name}: {width}x{height + pad}")


TREES = ("arbol", "pino-1", "pino-2", "pino-3", "pino-4", "pino-5")


def extract_tree(name: str, edited_path: Path) -> None:
    """Saca la nieve de la copia nevada que hizo Codex y arma las tres etapas."""
    source = Image.open(VILLA / f"{name}.webp").convert("RGBA")
    width, height = source.size
    edited = np.asarray(Image.open(edited_path).convert("RGB").resize(source.size, Image.LANCZOS), dtype=np.float32) / 255
    alpha = np.asarray(source.getchannel("A"), dtype=np.float32) / 255
    unit = width / 100

    bright = edited.mean(axis=2)
    chroma = edited.max(axis=2) - edited.min(axis=2)
    # Nieve: clara y sin color, sobre el árbol (un poco más allá del borde).
    near = ndimage.binary_dilation(alpha > 0.5, iterations=max(2, round(unit * 1.5)))
    snow = (bright > 0.6) & (chroma < 0.18) & near
    snow = ndimage.binary_opening(snow, iterations=1)
    labels, count = ndimage.label(snow)
    if count:
        sizes = ndimage.sum(snow, labels, range(1, count + 1))
        snow &= np.isin(labels, np.flatnonzero(sizes >= (unit * 1.2) ** 2) + 1)

    pad = round(width * PAD)
    for index, erode in enumerate((2.2, 1.1, 0.0), start=1):
        stage = snow
        if erode:
            stage = ndimage.binary_erosion(snow, iterations=max(1, round(unit * erode)))
            stage = ndimage.binary_dilation(stage, iterations=max(1, round(unit * erode * 0.5))) & snow
        mask = ndimage.gaussian_filter(stage.astype(np.float32), 0.8)
        rgb = np.clip(edited * np.array([1.0, 0.99, 0.975]) + 0.02, 0, 1)
        image = np.zeros((height + pad, width, 4), dtype=np.float32)
        image[pad:, :, :3] = rgb
        image[pad:, :, 3] = mask
        Image.fromarray((image * 255).astype(np.uint8), "RGBA").save(
            OUT / f"{name}-{index}.webp", quality=82, method=6
        )
    print(f"{name}: {width}x{height + pad}")


def main() -> None:
    OUT.mkdir(exist_ok=True)
    if len(sys.argv) == 3 and sys.argv[1] == "--arboles":
        edits = Path(sys.argv[2])
        for name in TREES:
            extract_tree(name, edits / f"{name}-snow.png")
        return
    fill = Image.open(FILL)
    for seed, (name, amount) in enumerate(PIECES.items()):
        render(name, amount, fill, seed)


if __name__ == "__main__":
    main()
