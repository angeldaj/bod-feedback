import type { Metadata } from "next";
import { Lora, Playfair_Display } from "next/font/google";
import { PanDeJamonExperience } from "@/components/pan-de-jamon/pan-de-jamon-experience";

// Tipografía de la temporada, solo en esta página: títulos clásicos de alto
// contraste (Playfair) y texto con serifa suave (Lora), como la referencia.
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });
const lora = Lora({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: "Pide tu pan de jamón",
  description:
    "Pan de jamón de La Bodega: elige el día, delivery o retiro en local, y paga con pago móvil.",
};

export default function PanDeJamonPage() {
  return (
    <>
      {/* En <html> para que también la tomen los diálogos, que viven fuera de la página. */}
      <style>{`html:has(.pan-navidad){--font-serif:${playfair.style.fontFamily},Georgia,serif;--font-sans:${lora.style.fontFamily},Georgia,serif;}`}</style>
      <PanDeJamonExperience />
    </>
  );
}
