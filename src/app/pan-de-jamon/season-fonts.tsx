import { Chewy, Lora, Playfair_Display } from "next/font/google";
import localFont from "next/font/local";

// Tipografía de la temporada, solo en las páginas de pan de jamón: títulos
// clásicos de alto contraste (Playfair) y texto con serifa suave (Lora), como
// la referencia.
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
const lora = Lora({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });
// El letrero de «Así de fácil»: rótulo grueso y juguetón (Chewy) y texto
// redondo (Baloo 2), en blanco pintado sobre la madera.
const chewy = Chewy({ subsets: ["latin"], weight: "400", display: "swap" });
// Baloo 2 va autoalojada: con next/font/google el build de Turbopack en el VPS
// falla («next/font/google queries have exactly one entry»); probablemente porque Google
// sirve el mismo archivo variable para los dos pesos.
const baloo = localFont({
  src: "./fonts/baloo-2-latin.woff2",
  weight: "400 800",
  display: "swap",
});

/** En <html> para que también la tomen los diálogos, que viven fuera de la página. */
export function SeasonFonts() {
  return (
    <style>{`html:has(.pan-navidad){--font-serif:${playfair.style.fontFamily},Georgia,serif;--font-sans:${lora.style.fontFamily},Georgia,serif;--font-rotulo:${chewy.style.fontFamily},cursive;--font-rotulo-texto:${baloo.style.fontFamily},sans-serif;}`}</style>
  );
}
