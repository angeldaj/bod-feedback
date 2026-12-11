"use client";

import { useMemo } from "react";
import { ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/pedidos-api";
import type { CartItem } from "@/components/pedidos/use-cart";
import { BreadCard } from "./bread-card";
import { ChristmasHero } from "./christmas-hero";

const STEPS = ["Elige tus panes", "Escoge el día de entrega", "Paga con pago móvil"] as const;

/**
 * Catálogo del menú navideño: barra con la marca, la villa 3D con los panes
 * en la repisa, los productos como medallones y cómo funciona el pedido.
 */
export function ChristmasCatalog({
  products,
  cart,
  cartCount,
  loading,
  onSelect,
  onOpenCart,
}: {
  products: Product[];
  cart: CartItem[];
  cartCount: number;
  loading: boolean;
  onSelect: (product: Product) => void;
  onOpenCart: () => void;
}) {
  const qtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) map.set(item.productId, (map.get(item.productId) ?? 0) + item.quantity);
    return map;
  }, [cart]);

  return (
    <>
      <header className="relative z-[2] flex items-center justify-between gap-4 pt-5 md:pt-7">
        <div className="flex flex-col gap-1">
          <span className="font-serif text-[26px] font-semibold leading-none tracking-tight text-cream">La Bodega</span>
          <span className="pl-[0.1em] text-[10.5px] font-medium uppercase tracking-[0.28em] text-label">Menú navideño</span>
        </div>
        {cartCount > 0 && (
          <button
            type="button"
            onClick={onOpenCart}
            className="navidad-pill navidad-pill--terra inline-flex items-center gap-2 px-5 py-2.5 text-[15px] font-semibold"
          >
            <ShoppingBag size={17} strokeWidth={2.2} />
            Tu pedido · {cartCount}
          </button>
        )}
      </header>

      <ChristmasHero products={loading ? null : products} onPick={(product) => !product.soldOut && onSelect(product)} />

      <section aria-labelledby="navidad-panes" className="relative z-[1] flex flex-col items-center gap-3 pt-6 md:pt-10">
        <h2 id="navidad-panes" className="navidad-title m-0 font-serif text-[40px] font-semibold leading-none md:text-[54px]">
          Nuestros panes
        </h2>
        <span aria-hidden="true" className="navidad-divider" />
        <div className="mt-4 grid w-full grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
          {loading ? (
            Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="mt-24 h-[300px] animate-pulse rounded-[30px] bg-[rgba(246,238,221,0.06)] sm:mt-28" />
            ))
          ) : products.length === 0 ? (
            <p className="col-span-full py-10 text-center text-[17px] text-muted-ink">Todavía no hay panes en el menú. Vuelve pronto.</p>
          ) : (
            products.map((product) => (
              <BreadCard
                key={product.id}
                product={product}
                inCart={qtyByProduct.get(product.id) ?? 0}
                onSelect={() => onSelect(product)}
              />
            ))
          )}
        </div>
      </section>

      <section aria-label="Cómo pedir" className="relative z-[1] mt-14 border-t border-hair-div pt-8">
        <ol className="m-0 flex list-none flex-wrap justify-center gap-3 p-0">
          {STEPS.map((step, i) => (
            <li key={step} className="navidad-pill navidad-pill--cream inline-flex items-center gap-3 px-5 py-2.5 text-[15px] font-semibold">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-[var(--navidad-terra)] text-[13px] font-bold text-[#fbeee0]">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
