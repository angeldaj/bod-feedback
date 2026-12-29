"use client";

import { Zap } from "lucide-react";
import { cls } from "@/components/pedidos/shared";
import { whatsappUrl } from "@/components/pedidos/format";
import type { HamBreadSlots } from "@/lib/pan-de-jamon-api";
import { formatHour, nothingOpen, type When } from "./when";

/** «Lo antes posible» o una hora en punto; las llenas salen tachadas (la-bodega-api spec 209). */
export function HourChoice({
  when,
  onWhen,
  slots,
  failed,
  onRetry,
  hasCart,
  whatsapp,
  error,
}: {
  when: When;
  onWhen: (when: When) => void;
  /** `null` mientras se consultan. */
  slots: HamBreadSlots | null;
  failed: boolean;
  onRetry: () => void;
  hasCart: boolean;
  whatsapp: string;
  error: string | null;
}) {
  const today = when.kind === "today";
  const hours = slots?.hours.filter(({ status }) => status !== "past") ?? [];
  return (
    <div className="flex flex-col gap-3">
      <span id="hora-entrega" className={cls.label}>
        ¿A qué hora?
      </span>
      {failed ? (
        <p role="alert" className="m-0 text-[16px] leading-snug text-cream">
          No pudimos consultar las horas.{" "}
          <button type="button" onClick={onRetry} className="min-h-11 font-semibold text-gold underline underline-offset-4">
            Intentar de nuevo
          </button>
        </p>
      ) : !slots ? (
        <div role="status" aria-label="Consultando las horas" className="h-28 animate-pulse rounded-[18px] bg-[rgba(247,242,231,0.05)]" />
      ) : nothingOpen(slots) ? (
        <div role="alert" className="rounded-[16px] border border-coral px-4 py-3 text-[16px] leading-snug text-cream">
          {hasCart ? "Tu pedido ya no cabe en ninguna hora de ese día." : "Ya no quedan horas para ese día."} Elige otro día o escríbenos.
          {whatsapp && (
            <a
              href={whatsappUrl(whatsapp, "Hola, quiero pan de jamón y no encuentro hora en la tienda.")}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 flex min-h-11 items-center font-semibold text-[#5fd08f] underline underline-offset-4"
            >
              Escribir por WhatsApp
            </a>
          )}
        </div>
      ) : (
        <div role="radiogroup" aria-labelledby="hora-entrega" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {today && slots.asap && (
            <HourOption selected={when.asap} onSelect={() => onWhen({ ...when, asap: true, hour: null })} wide>
              <Zap size={18} aria-hidden="true" className="text-gold" />
              Lo antes posible
            </HourOption>
          )}
          {hours.map(({ hour, status }) => (
            <HourOption
              key={hour}
              selected={!when.asap && when.hour === hour}
              full={status === "full"}
              onSelect={() => onWhen({ ...when, asap: false, hour })}
            >
              {formatHour(hour)}
            </HourOption>
          ))}
        </div>
      )}
      {today && slots && !slots.asap && !nothingOpen(slots) && (
        <p className="m-0 text-[15px] leading-snug text-body">
          {hasCart ? "Ahora mismo no hay pan listo para todo tu pedido" : "Ahora mismo no hay pan listo"}: elige una hora.
        </p>
      )}
      {error && (
        <p role="alert" className={cls.error}>
          {error}
        </p>
      )}
    </div>
  );
}

function HourOption({
  selected,
  full = false,
  wide = false,
  onSelect,
  children,
}: {
  selected: boolean;
  full?: boolean;
  wide?: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected && !full}
      disabled={full}
      onClick={onSelect}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-[14px] border px-2 text-[16px] font-semibold transition-colors disabled:cursor-not-allowed ${
        wide ? "col-span-full" : ""
      } ${
        full
          ? "border-hair-div text-muted-ink line-through"
          : selected
            ? "border-gold bg-[rgba(217,169,74,0.12)] text-cream"
            : "border-hair-div text-cream hover:border-hair-chip"
      }`}
    >
      {children}
      {full && <span className="sr-only">, llena</span>}
    </button>
  );
}
