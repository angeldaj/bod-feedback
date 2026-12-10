// Qué pan 3D le toca a cada producto, según su nombre. Puro: lo usan la escena
// y las tarjetas, y se prueba sin three.js.

export type BreadVariant = "tradicional" | "pequeno" | "especial" | "panettone" | "combo";

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function breadVariant(name: string): BreadVariant {
  const n = normalize(name);
  const panettone = /panet+on/.test(n);
  if (panettone && n.includes("jamon")) return "combo";
  if (panettone) return "panettone";
  if (/peque|mini|personal/.test(n)) return "pequeno";
  if (/especial|gourmet|premium|relleno|deluxe/.test(n)) return "especial";
  return "tradicional";
}

/**
 * Panes que caen al pie del árbol: los del catálogo (el combo trae los dos) y,
 * si son pocos, se completan para que la base no quede vacía. Entre 3 y 5.
 */
export function heroBreads(names: string[]): Exclude<BreadVariant, "combo">[] {
  const out: Exclude<BreadVariant, "combo">[] = [];
  for (const name of names) {
    const v = breadVariant(name);
    const parts = v === "combo" ? (["tradicional", "panettone"] as const) : ([v] as const);
    for (const p of parts) if (!out.includes(p)) out.push(p);
  }
  for (const filler of ["tradicional", "pequeno", "panettone"] as const) {
    if (out.length < 3 && !out.includes(filler)) out.push(filler);
  }
  // Uno más del principal si caben: la base se ve más llena.
  if (out.length < 5) out.push(out[0]);
  return out.slice(0, 5);
}
