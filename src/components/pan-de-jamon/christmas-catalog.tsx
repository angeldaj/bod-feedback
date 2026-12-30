"use client";

import { useMemo, type MouseEvent, type ReactNode } from "react";
import type { Product } from "@/lib/pedidos-api";
import type { CartItem } from "@/components/pedidos/use-cart";
import { BreadCard } from "./bread-card";
import { ChristmasHero } from "./christmas-hero";
import { PanesTitle } from "./panes-title";

const STEPS = [
  { title: "Escoge el día", hint: "Te lo llevamos o pasas a retirarlo", image: "paso-dia.webp" },
  { title: "Elige tus panes", hint: "Toca un cajón o una tarjeta", image: "paso-elige.webp" },
  { title: "Paga con pago móvil", hint: "Y listo, a esperar", image: "paso-pago.webp" },
];

const PANES_SECTION_ID = "panes";

/** Baja suave hasta los panes (o de golpe si el sistema pide menos movimiento). */
function goToPanes(event: MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(PANES_SECTION_ID);
  if (!target) return;
  event.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  history.replaceState(null, "", `#${PANES_SECTION_ID}`);
}

/**
 * Cómo pedir: un letrero de tablas que cuelga de la repisa por dos cuerdas
 * curvas (parábolas) y se mece despacio. Adentro, tres medallones unidos por
 * una línea punteada.
 */
function OrderSteps() {
  return (
    <section aria-labelledby="navidad-pasos" className="navidad-steps-hang relative z-[1] mx-auto w-full max-w-[920px]">
      <div className="navidad-steps-swing">
        {/* Cuerdas: de la repisa a las argollas del letrero (7,8 % y 92,1 % del ancho). */}
        <span aria-hidden="true" className="navidad-steps__ropes">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M 2 0 Q 4 62 7.8 100" />
            <path d="M 98 0 Q 96 62 92.1 100" />
          </svg>
        </span>
        <div className="navidad-steps px-[7%] pb-[7%] pt-[8%] md:px-[9%] md:pb-[0.9%] md:pt-[7%]">
          <h2 id="navidad-pasos" className="navidad-steps__eyebrow m-0 text-center">
            Así de fácil
          </h2>
          <ol className="navidad-steps__list m-0 mt-1 grid list-none grid-cols-3 gap-2 p-0 md:mt-2 md:gap-6">
            {STEPS.map(({ title, hint, image }, i) => {
              const content = (
                <>
                  <span className="navidad-steps__medal relative inline-flex size-16 items-center justify-center rounded-full md:size-24">
                    {/* eslint-disable-next-line @next/next/no-img-element -- WebP local ya optimizado */}
                    <img src={`/pan-de-jamon/iconos/${image}`} alt="" width={256} height={256} className="size-[90%] object-contain" />
                    <span className="navidad-steps__num absolute -right-1 -top-1 inline-flex size-6 items-center justify-center rounded-full text-[12px] font-bold">
                      {i + 1}
                    </span>
                  </span>
                  <span className="navidad-steps__text flex flex-col items-center gap-2 md:gap-1">
                    <span className="navidad-steps__title text-[16px] leading-tight md:text-[23px]">{title}</span>
                    <span className="navidad-steps__hint hidden text-[15px] leading-snug sm:block md:text-[18px]">{hint}</span>
                  </span>
                </>
              );
              return (
                <li key={title} className="flex flex-col items-center text-center">
                  {i === 1 ? (
                    // El día ya se eligió: el paso que sigue lleva a los panes.
                    <a
                      href={`#${PANES_SECTION_ID}`}
                      onClick={goToPanes}
                      aria-label={`${title}: ir a los panes de jamón`}
                      className="navidad-steps__cell navidad-steps__link flex flex-col items-center gap-2 text-inherit no-underline"
                    >
                      {content}
                    </a>
                  ) : (
                    <div className="navidad-steps__cell flex flex-col items-center gap-2">{content}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/**
 * Catálogo del menú navideño: el letrero de la marca, la villa con los panes
 * en la repisa, cómo pedir en tres pasos y los productos.
 */
export function ChristmasCatalog({
  products,
  cart,
  cartCount,
  loading,
  asap,
  today,
  summary,
  onSelect,
  onOpenCart,
}: {
  products: Product[];
  cart: CartItem[];
  cartCount: number;
  loading: boolean;
  /** Se entrega «lo antes posible»: solo hay lo ya hecho. */
  asap: boolean;
  /** Hoy en Caracas, `AAAA-MM-DD`. */
  today: string;
  /** Para cuándo es el pedido, con el botón de cambiarlo. */
  summary: ReactNode;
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
      <header className="relative z-[2] flex items-center justify-center">
        {/* El letrero cuelga de dos cuerdas largas que salen del borde de la página:
            el giro tiene el pivote arriba, en el extremo de las cuerdas, y se mece como péndulo. */}
        <div className="navidad-sign w-[280px] md:w-[460px]">
          <span aria-hidden="true" className="navidad-sign__rope navidad-sign__rope--left" />
          <span aria-hidden="true" className="navidad-sign__rope navidad-sign__rope--right" />
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen fija ya optimizada (webp) */}
          <img
            src="/pan-de-jamon/villa/letrero-madera.webp"
            alt="La Bodega"
            width={960}
            height={499}
            className="relative block h-auto w-full"
          />
        </div>
        {cartCount > 0 && (
          <button
            type="button"
            onClick={onOpenCart}
            className="navidad-order-button navidad-pill navidad-pill--terra absolute right-0 top-[62%] hidden -translate-y-1/2 items-center gap-2 px-5 py-2.5 text-[15px] font-semibold md:inline-flex"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- WebP local ya optimizado */}
            <img src="/pan-de-jamon/iconos/bolsa-pedido.webp" alt="" width={24} height={24} className="size-6" />
            Tu pedido · {cartCount}
          </button>
        )}
      </header>

      <ChristmasHero products={loading ? null : products} onPick={onSelect} />

      <OrderSteps />

      <section
        id={PANES_SECTION_ID}
        aria-labelledby="navidad-panes"
        className="relative z-[1] flex scroll-mt-4 flex-col items-center gap-3 pt-10 md:pt-14"
      >
        <PanesTitle />
        <div className="mt-2 w-full max-w-[560px]">{summary}</div>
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
                asap={asap}
                today={today}
                onSelect={() => onSelect(product)}
              />
            ))
          )}
        </div>
      </section>

    </>
  );
}
