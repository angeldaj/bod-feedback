// Qué imagen de pan le toca a cada producto, según su nombre. Puro: lo usan la
// villa, las tarjetas y el diálogo, y se prueba sin navegador. Las imágenes
// viven en public/pan-de-jamon/panes (fondo transparente, misma "sesión de fotos").

export type BreadImage =
  | "tradicional-a"
  | "tradicional-b"
  | "tradicional-pequeno"
  | "especial-grande"
  | "especial-pequeno"
  | "hojaldre"
  | "combo";

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function breadImage(name: string): BreadImage {
  const n = normalize(name);
  const small = /peque|mini|personal/.test(n);
  if (/panet+on/.test(n)) return "combo";
  if (n.includes("hojaldre")) return "hojaldre";
  if (/especial|gourmet|premium|deluxe/.test(n)) return small ? "especial-pequeno" : "especial-grande";
  if (small) return "tradicional-pequeno";
  if (/\bb\b/.test(n)) return "tradicional-b";
  return "tradicional-a";
}

const BREAD_TEXTURES = {
  "tradicional-a": "mantel",
  "tradicional-b": "mantel",
  "tradicional-pequeno": "lino",
  "especial-grande": "terciopelo",
  "especial-pequeno": "terciopelo",
  hojaldre: "madera",
  combo: "kraft",
} as const satisfies Record<BreadImage, string>;

export function breadTexture(name: string) {
  return BREAD_TEXTURES[breadImage(name)];
}

/** Ruta pública de la imagen del pan de un producto. */
export function breadImageUrl(name: string): string {
  return `/pan-de-jamon/panes/${breadImage(name)}.webp`;
}

/** El mismo pan visto de frente, acostado: es el que se exhibe en el mostrador de la villa. */
export function breadFrontUrl(name: string): string {
  return `/pan-de-jamon/panes/frente/${breadImage(name)}.webp`;
}

/** Qué tan largo se ve el pan en el mostrador frente a uno grande (1). */
export function breadLength(name: string): number {
  return breadImage(name).endsWith("pequeno") ? 0.76 : 1;
}
