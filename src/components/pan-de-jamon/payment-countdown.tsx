"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { formatRemaining, remainingMs } from "./countdown";

const LAST_MINUTE_MS = 60_000;

/** Tiempo que queda, segundo a segundo. Con 0 ya no se puede pagar. */
export function useRemaining(expiresAt: string, offsetMs: number): number | null {
  // `null` hasta montar: la hora no se puede leer mientras se dibuja.
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setRemaining(remainingMs(expiresAt, offsetMs, Date.now()));
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 1_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [expiresAt, offsetMs]);
  return remaining;
}

/** Plazo para pagar, siempre a la vista. Al último minuto cambia de color y se anuncia una sola vez. */
export function PaymentCountdown({ remaining }: { remaining: number | null }) {
  const urgent = remaining !== null && remaining <= LAST_MINUTE_MS;
  return (
    <div
      className={`sticky top-3 z-[2] flex items-center justify-between gap-4 rounded-[18px] border px-5 py-3 shadow-[0_14px_30px_-18px_rgba(0,0,0,0.8)] transition-colors ${
        urgent ? "border-coral bg-[#2a120b]" : "border-gold bg-[#1b1509]"
      }`}
    >
      <span className="flex items-center gap-2 text-[16px] leading-tight text-cream">
        <Timer size={20} className={`shrink-0 ${urgent ? "text-coral" : "text-gold"}`} aria-hidden="true" />
        {remaining === 0 ? "Se acabó el tiempo" : "Tiempo para pagar y registrar tu pago"}
      </span>
      <span role="timer" aria-live="off" className={`shrink-0 text-[30px] font-semibold leading-none tabular-nums ${urgent ? "text-coral" : "text-gold-accent"}`}>
        {remaining === null ? "–:––" : formatRemaining(remaining)}
      </span>
      <span className="sr-only" role="status">
        {urgent && remaining > 0 ? "Queda menos de un minuto para registrar tu pago." : ""}
      </span>
    </div>
  );
}
