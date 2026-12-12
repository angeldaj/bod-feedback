"use client";

import type { Product } from "@/lib/pedidos-api";
import { ChristmasVillage } from "./villa/christmas-village";

/**
 * Encabezado del menú navideño: la villa por capas sobre su repisa (el
 * título queda solo para lectores de pantalla). Los panes del mostrador son los productos.
 */
export function ChristmasHero({ products, onPick }: { products: Product[] | null; onPick: (product: Product) => void }) {
  return (
    <section aria-label="Menú navideño" className="navidad-hero relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip pb-10">
      {/* El título se lee solo con lector de pantalla: la página abre con el
          letrero de La Bodega y la villa. */}
      <h1 className="sr-only">Pan de jamón</h1>
      <ChristmasVillage products={products} onPick={onPick} />
    </section>
  );
}
