"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Landmark, Search, Smartphone } from "lucide-react";
import { fetchHamBreadOrder, type PaymentTarget, type PublicHamBreadOrder } from "@/lib/pan-de-jamon-api";
import { cls } from "@/components/pedidos/shared";
import { paymentOf } from "./reported-payment";

/** Cada cuánto se pregunta por el pedido. */
const POLL_MS = 3_000;
/** Espera máxima (decisión del usuario, spec 206): el correo del banco llega casi al instante. */
export const PAYMENT_SEARCH_MS = 30_000;
/**
 * `in_review` se confirma en dos consultas seguidas: entre que el aviso se
 * enlaza y el sistema lo verifica pasan milisegundos, y no queremos cortar la
 * espera en ese hueco.
 */
const REVIEW_CONFIRMATIONS = 2;

const MESSAGES = [
  "Buscando tu pago móvil en el sistema…",
  "Revisando los avisos del banco…",
  "Comparando la referencia y el monto…",
  "Esto suele tardar unos segundos…",
];

export type PaymentSearchResult =
  | { kind: "verified"; order: PublicHamBreadOrder }
  /** `order`: lo último que dijo el servidor; `null` si no respondió. */
  | { kind: "review" | "timeout"; order: PublicHamBreadOrder | null };

/**
 * Espera del pago (spec 193, RF-0a): consulta el pedido cada 3 s hasta 30 s
 * de tiempo visible. Con la pestaña oculta se detiene y el tiempo no corre.
 */
export function PaymentSearch({
  token,
  target = "order",
  onDone,
}: {
  token: string;
  target?: PaymentTarget;
  onDone: (result: PaymentSearchResult) => void;
}) {
  const reduce = useReducedMotion();
  const [elapsed, setElapsed] = useState(0);
  const [message, setMessage] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let finished = false;
    let visibleMs = 0;
    let lastTick = Date.now();
    let reviews = 0;
    let inFlight = false;
    let last: PublicHamBreadOrder | null = null;

    const finish = (result: PaymentSearchResult) => {
      if (finished) return;
      finished = true;
      doneRef.current(result);
    };

    const check = async () => {
      if (inFlight || finished) return;
      inFlight = true;
      try {
        const order = await fetchHamBreadOrder(token);
        last = order;
        const { state } = paymentOf(order, target);
        if (state === "verified") return finish({ kind: "verified", order });
        reviews = state === "in_review" ? reviews + 1 : 0;
        if (reviews >= REVIEW_CONFIRMATIONS) finish({ kind: "review", order });
      } catch {
        // Un fallo de red no corta la espera: se reintenta en la próxima vuelta.
      } finally {
        inFlight = false;
      }
    };

    const tick = () => {
      const now = Date.now();
      if (document.visibilityState === "visible") visibleMs += now - lastTick;
      lastTick = now;
      setElapsed(Math.min(visibleMs, PAYMENT_SEARCH_MS));
      if (visibleMs >= PAYMENT_SEARCH_MS) return finish({ kind: "timeout", order: last });
      if (document.visibilityState === "visible") void check();
    };

    void check();
    const timer = window.setInterval(tick, POLL_MS);
    const onVisible = () => {
      lastTick = Date.now();
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      finished = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [token, target]);

  useEffect(() => {
    const timer = window.setInterval(() => setMessage((m) => (m + 1) % MESSAGES.length), 4_000);
    return () => window.clearInterval(timer);
  }, []);

  const progress = elapsed / PAYMENT_SEARCH_MS;

  return (
    <div className="flex flex-col items-center gap-7 pt-20 text-center" role="status" aria-live="polite">
      <div className="relative flex size-40 items-center justify-center">
        {!reduce &&
          [0, 1, 2].map((ring) => (
            <motion.span
              key={ring}
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-gold/40"
              initial={{ scale: 0.55, opacity: 0.7 }}
              animate={{ scale: 1.25, opacity: 0 }}
              transition={{ duration: 2.4, repeat: Infinity, delay: ring * 0.8, ease: "easeOut" }}
            />
          ))}
        <span className="relative flex size-24 items-center justify-center rounded-full bg-[rgba(217,169,74,0.14)] text-gold">
          <Smartphone size={40} strokeWidth={1.5} aria-hidden="true" />
          <motion.span
            aria-hidden="true"
            className="absolute -right-2 -bottom-2 flex size-11 items-center justify-center rounded-full bg-[#16110c] text-gold shadow-[0_8px_20px_-8px_rgba(0,0,0,0.7)]"
            animate={reduce ? undefined : { x: [0, 6, -4, 0], y: [0, -5, 3, 0], rotate: [0, 8, -6, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <Search size={22} strokeWidth={2} />
          </motion.span>
          <Landmark size={18} aria-hidden="true" className="absolute -top-3 -left-3 text-label" />
        </span>
      </div>

      <div className="flex flex-col items-center gap-3">
        <span className={cls.eyebrow}>Un momento</span>
        <div className="h-[52px]">
          <AnimatePresence mode="wait">
            <motion.h1
              key={message}
              className="m-0 max-w-[24ch] text-[22px] font-semibold leading-snug text-cream"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              {MESSAGES[message]}
            </motion.h1>
          </AnimatePresence>
        </div>
        <p className="m-0 max-w-[34ch] text-[16px] leading-relaxed text-body">
          No cierres esta página. Apenas encontremos tu pago te lo confirmamos aquí.
        </p>
      </div>

      <div
        className="h-2 w-full max-w-[320px] overflow-hidden rounded-full bg-[rgba(247,242,231,0.08)]"
        role="progressbar"
        aria-label="Tiempo de búsqueda"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div className="h-full rounded-full bg-gold transition-[width] duration-[3000ms] ease-linear" style={{ width: `${Math.max(progress * 100, 3)}%` }} />
      </div>
    </div>
  );
}
