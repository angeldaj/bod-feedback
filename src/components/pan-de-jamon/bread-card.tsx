"use client";

import Image from "next/image";
import { CalendarPlus, Plus } from "lucide-react";
import type { Product } from "@/lib/pedidos-api";
import { formatUsd } from "@/components/pedidos/format";
import { breadImageUrl, breadTexture } from "./bread-images";
import { forDate } from "./when";
import { splitBreadName, splitPrice, splitSize } from "./bread-copy";

/**
 * Tarjeta de producto del menú navideño: fondo con textura, la foto del pan
 * saliéndose por arriba, el nombre en grande (sin el "Pan de jamón" que todos
 * comparten), el tamaño como etiqueta y el precio bien visible.
 */
export function BreadCard({
  product,
  inCart,
  asap,
  today,
  onSelect,
}: {
  product: Product;
  inCart: number;
  /** Se entrega «lo antes posible»: solo hay lo ya hecho. */
  asap: boolean;
  /** Hoy en Caracas, `AAAA-MM-DD`. */
  today: string;
  onSelect: () => void;
}) {
  // Sin tope no se dice cuántos quedan.
  // Hoy no hay, pero se puede encargar para otro día.
  const orderFor = product.orderFrom ? forDate(product.orderFrom, today) : null;
  const out = product.soldOut && !orderFor;
  const left = product.soldOut ? null : (product.available ?? null);
  const moment = asap ? (left === 1 ? "listo ahora" : "listos ahora") : "para hoy";
  const { kicker, title } = splitBreadName(product.name);
  const { text, size } = splitSize(product.description ?? "");
  const price = splitPrice(formatUsd(product.price));
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={out}
      aria-label={out ? `${product.name}, agotado` : undefined}
      data-textura={breadTexture(product.name)}
      className="navidad-card group relative mt-[120px] flex w-full flex-col rounded-[30px] px-6 pb-6 text-left disabled:cursor-not-allowed"
    >
      <span aria-hidden="true" className="navidad-card__glow" />
      {/* La foto sube por encima del borde de la tarjeta. */}
      <span className="relative mx-auto -mt-[108px] -mb-3 block aspect-square w-[84%]">
        <Image
          src={breadImageUrl(product.name)}
          alt=""
          fill
          sizes="(max-width: 640px) 80vw, 300px"
          className="navidad-card__bread pointer-events-none object-contain"
        />
      </span>
      {inCart > 0 && (
        <span className="absolute top-4 right-4 z-[1] rounded-full bg-gold px-3 py-1 text-[13px] font-bold text-ink">
          {inCart} en tu pedido
        </span>
      )}

      <span className="relative flex flex-col gap-1">
        {kicker && <span className="navidad-eyebrow">{kicker}</span>}
        <span className="navidad-title font-serif text-[32px] font-semibold leading-[1.02] sm:text-[34px]">{title}</span>
      </span>
      {size && (
        <span className="relative mt-3 inline-flex w-fit rounded-full border border-[rgba(242,199,161,0.28)] bg-[rgba(10,26,20,0.35)] px-3 py-1 text-[13px] font-semibold tracking-[0.06em] text-[var(--navidad-peach)]">
          {size}
        </span>
      )}
      {text && <span className="relative mt-3 line-clamp-2 text-[15px] leading-snug text-body">{text}</span>}

      {orderFor && (
        <span className="relative mt-3 text-[15px] font-semibold text-[var(--navidad-peach)]">Por encargo: pídelo {orderFor}</span>
      )}
      {left !== null && (
        <span className="relative mt-3 text-[15px] font-semibold text-[var(--navidad-peach)]">
          {left === 1 ? `Queda 1 ${moment}` : `Quedan ${left} ${moment}`}
        </span>
      )}

      <span className="relative mt-auto flex items-end justify-between gap-3 pt-5">
        <span className="font-serif font-semibold leading-none text-gold-accent">
          <span className="align-top text-[22px]">{price.symbol}</span>
          <span className="text-[50px] tracking-tight">{price.whole}</span>
          <span className="align-top text-[22px]">{price.cents}</span>
        </span>
        {orderFor ? (
          <span className="navidad-pill navidad-pill--ok inline-flex items-center gap-2 px-5 py-3 text-[16px] font-bold">
            <CalendarPlus size={18} strokeWidth={2.4} />
            Encargar
          </span>
        ) : out ? (
          <span className="navidad-pill navidad-pill--out inline-flex items-center px-5 py-3 text-[16px] font-bold">{product.available === 0 ? (asap ? "Agotado por ahora" : "Agotado por hoy") : "Agotado"}</span>
        ) : (
          <span className="navidad-pill navidad-pill--ok inline-flex items-center gap-2 px-5 py-3 text-[16px] font-bold">
            <Plus size={18} strokeWidth={2.8} />
            Agregar
          </span>
        )}
      </span>
    </button>
  );
}
