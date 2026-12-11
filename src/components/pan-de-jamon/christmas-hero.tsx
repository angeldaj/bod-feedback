"use client";

import type { Product } from "@/lib/pedidos-api";
import { ChristmasVillage } from "./villa/christmas-village";

/**
 * Encabezado del menú navideño: el título en el cielo y, debajo, la villa
 * por capas sobre su repisa. Los panes de los cajones son los productos.
 */
export function ChristmasHero({ products, onPick }: { products: Product[] | null; onPick: (product: Product) => void }) {
  return (
    <section aria-label="Menú navideño" className="navidad-hero relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip pb-10">
      <div className="relative z-[7] mx-auto flex max-w-[620px] flex-col items-center gap-3 px-6 pt-4 text-center md:pt-8">
        <span className="navidad-eyebrow">Menú navideño</span>
        <h1 className="navidad-title m-0 font-serif text-[48px] font-semibold leading-[0.95] md:text-[68px]">Pan de jamón</h1>
        <span aria-hidden="true" className="navidad-divider" />
        <p className="m-0 max-w-[40ch] text-[16px] leading-snug text-body md:text-[17px]">
          Horneado en casa para tu mesa de diciembre. Elige tu pan y el día de entrega.
        </p>
      </div>
      <ChristmasVillage products={products} onPick={onPick} />
    </section>
  );
}
