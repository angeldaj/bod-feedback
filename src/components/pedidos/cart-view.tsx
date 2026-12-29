"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pencil, ShoppingBag, Trash2 } from "lucide-react";
import { Photo } from "@/components/landing/photo";
import { Button } from "@/components/ui/button";
import type { CartItem } from "./use-cart";
import { formatUsd } from "./format";
import { cls, QtyStepper, StepHeader, type Flow } from "./shared";
import { MAX_QTY } from "./use-cart";

export function CartView({
  items,
  subtotal,
  unavailable,
  onBack,
  onEdit,
  onQuantity,
  onRemove,
  onContinue,
  flow = "pedido",
  maxQty = MAX_QTY,
  limits,
  limitText = (left) => (left === 1 ? "Queda 1 para hoy." : `Quedan ${left} para hoy.`),
  notice,
  thumbnail,
}: {
  items: CartItem[];
  subtotal: number;
  /** productId de lo que se agotó o salió de la tienda desde que se agregó. */
  unavailable: ReadonlySet<string>;
  onBack: () => void;
  onEdit: (item: CartItem) => void;
  onQuantity: (item: CartItem, quantity: number) => void;
  onRemove: (item: CartItem) => void;
  onContinue: () => void;
  flow?: Flow;
  maxQty?: number;
  /** Cuántos quedan de cada producto (`productId`); lo que no esté usa `maxQty`. */
  limits?: ReadonlyMap<string, number>;
  /** Qué decir cuando la línea pide más de los que quedan. */
  limitText?: (left: number) => string;
  /** Aviso sobre la lista (por qué se volvió al carrito, para cuándo es). */
  notice?: ReactNode;
  /** Miniatura propia de cada línea; por defecto, la foto del producto. */
  thumbnail?: (item: CartItem) => ReactNode;
}) {
  const encargo = flow === "encargo";
  const limitOf = (item: CartItem) => limits?.get(item.productId) ?? maxQty;
  const exceeds = (item: CartItem) => !unavailable.has(item.productId) && item.quantity > limitOf(item);
  return (
    <div className="flex flex-col gap-6 pt-6">
      <StepHeader eyebrow={encargo ? "Paso 1 de 2" : "Paso 1 de 3"} title={encargo ? "Tu encargo" : "Tu pedido"} onBack={onBack} />
      {notice}

      {items.length === 0 ? (
        <div className={`${cls.panel} flex flex-col items-center gap-4 px-6 py-12 text-center`}>
          <ShoppingBag size={36} className="text-label" />
          <p className="text-[17px] text-body">
            {encargo
              ? "Todavía no agregas productos. Elige del catálogo o continúa y descríbenos lo que necesitas."
              : "Tu carrito está vacío. Agrega algo del catálogo."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="popGhost" size="popMd" onClick={onBack}>
              Ver catálogo
            </Button>
            {encargo && (
              <Button variant="pop" size="popMd" onClick={onContinue}>
                Describir mi encargo
              </Button>
            )}
          </div>
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.li
                  key={item.lineId}
                  layout
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className={`${cls.panel} flex gap-3 p-3`}
                >
                  <span className="relative size-[76px] shrink-0 overflow-hidden rounded-[14px]">
                    {thumbnail ? thumbnail(item) : <Photo id={item.image} alt={item.name} w={200} h={200} sizes="76px" />}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[17px] font-semibold uppercase leading-tight tracking-[0.02em] text-cream">
                        {item.name}
                      </span>
                      <span className="font-serif text-[19px] font-semibold text-gold-accent">
                        {formatUsd(item.price * item.quantity)}
                      </span>
                    </div>
                    {item.note && <p className="text-[14px] leading-snug text-muted-ink">“{item.note}”</p>}
                    {unavailable.has(item.productId) && (
                      <p role="alert" className={cls.error}>
                        Se agotó. Quítalo para continuar.
                      </p>
                    )}
                    {exceeds(item) && (
                      <p role="alert" className={cls.error}>
                        {limitText(limitOf(item))}{" "}
                        <button
                          type="button"
                          onClick={() => onQuantity(item, limitOf(item))}
                          className="min-h-11 font-semibold underline underline-offset-4"
                        >
                          Dejar {limitOf(item)}
                        </button>
                      </p>
                    )}
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <QtyStepper size="sm" value={item.quantity} max={limitOf(item)} onChange={(q) => onQuantity(item, q)} />
                      <div className="flex gap-1">
                        <button
                          type="button"
                          aria-label={`Editar ${item.name}`}
                          onClick={() => onEdit(item)}
                          className="inline-flex size-9 items-center justify-center rounded-full text-label transition-colors hover:text-cream"
                        >
                          <Pencil size={17} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Quitar ${item.name}`}
                          onClick={() => onRemove(item)}
                          className="inline-flex size-9 items-center justify-center rounded-full text-label transition-colors hover:text-coral"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          <div className="flex items-center justify-between border-t border-hair-div pt-4">
            <span className={cls.label}>{encargo ? "Subtotal referencial" : "Subtotal"}</span>
            <span className="font-serif text-[28px] font-semibold text-cream">{formatUsd(subtotal)}</span>
          </div>
          {encargo && (
            <p className="-mt-3 text-[14px] leading-snug text-muted-ink">
              Un asesor revisa tu encargo y te confirma el precio final por WhatsApp.
            </p>
          )}

          <Button
            variant="pop"
            size="popLg"
            className="w-full md:ml-auto md:w-[360px]"
            onClick={onContinue}
            disabled={items.some((item) => unavailable.has(item.productId) || exceeds(item))}
          >
            Continuar
          </Button>
        </>
      )}
    </div>
  );
}
