// Qué imagen (y qué descripción de respaldo) le toca a cada producto, según su nombre. Puro: lo usan la
// villa, las tarjetas y el diálogo, y se prueba sin navegador. Las imágenes
// viven en public/pan-de-jamon/panes (fondo transparente, misma "sesión de fotos").

export type BreadImage =
  | "tradicional-a"
  | "tradicional-b"
  | "tradicional-pequeno"
  | "especial-grande"
  | "especial-pequeno"
  | "extra-especial"
  | "hojaldre"
  | "croissant-tradicional"
  | "croissant-especial"
  | "pistacho"
  | "pavo"
  | "combo";

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function breadImage(name: string): BreadImage {
  const n = normalize(name);
  const small = /peque|mini|personal/.test(n);
  if (/panet+on/.test(n)) return "combo";
  if (n.includes("hojaldre")) return "hojaldre";
  // Antes que "especial": hay un croissant especial y un extra especial.
  if (n.includes("croissant")) return n.includes("especial") ? "croissant-especial" : "croissant-tradicional";
  if (n.includes("pistacho")) return "pistacho";
  if (/\bpavo\b/.test(n)) return "pavo";
  if (/extra\s+especial/.test(n)) return "extra-especial";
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
  "extra-especial": "terciopelo",
  hojaldre: "madera",
  "croissant-tradicional": "madera",
  "croissant-especial": "madera",
  pistacho: "kraft",
  pavo: "lino",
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

/**
 * Descripción de los panes que todavía no la tienen en el panel. Sin medidas ni
 * peso: eso se carga en el panel, y lo que diga el panel siempre manda.
 */
const FALLBACK_DESCRIPTIONS: Partial<Record<BreadImage, string>> = {
  "croissant-tradicional":
    "El relleno de siempre en masa de croissant. Capas finas, doradas y mantequillosas que crujen por fuera y quedan tiernas por dentro, con el dulce y salado que sabe a diciembre.",
  "croissant-especial":
    "Nuestro especial envuelto en masa de croissant. Capas ligeras y mantequillosas con un relleno más cremoso y el toque crujiente de las almendras tostadas: para quienes quieren algo distinto en la mesa.",
  pistacho:
    "El clásico navideño con un giro gourmet. El pistacho suma su sabor tostado y delicado al dulce y salado del pan de jamón: una combinación diferente, para sorprender en la cena o regalar.",
  "extra-especial":
    "El más consentido de la casa. Nuestro pan de jamón especial llevado al máximo, pensado para las grandes ocasiones: el que se pone en el centro de la mesa y todos recuerdan.",
  pavo:
    "La tradición de diciembre, ahora con jamón de pavo. Un sabor más suave y ligero, enrollado en masa tierna y dorada, para disfrutar la Navidad rebanada a rebanada.",
};

/** La descripción del panel; si está vacía, la de respaldo de ese pan. */
export function breadDescription(name: string, description: string | null | undefined): string {
  return description?.trim() ? description : (FALLBACK_DESCRIPTIONS[breadImage(name)] ?? "");
}
