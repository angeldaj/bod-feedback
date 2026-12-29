"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PedidosApiError } from "@/lib/pedidos-api";
import {
  discardHamBreadDelivery,
  discardHamBreadOrder,
  fetchHamBreadOrder,
  reportHamBreadPayment,
  type PaymentTarget,
  type PublicHamBreadOrder,
} from "@/lib/pan-de-jamon-api";
import { formatBs, formatUsd } from "@/components/pedidos/format";
import { PaymentAccountCard } from "@/components/pedidos/payment-view";
import { INCOMPLETE_REFERENCE, isCompleteReference, ReferenceField } from "@/components/pedidos/reference-field";
import { cls } from "@/components/pedidos/shared";
import { PayerFields } from "./ham-bread-fields";
import { payableDelivery, payableFromPublic, rememberPayment, type PayableOrder } from "./payable-order";
import { paymentOf, type ReportedPayment } from "./reported-payment";
import { PaymentCountdown, useRemaining } from "./payment-countdown";

/** Con el tiempo en cero manda el servidor: se le pregunta hasta que responda. */
const EXPIRED_RETRY_MS = 5_000;

/**
 * Pagar un pedido ya apartado (la-bodega-api spec 196): la cuenta, el monto
 * exacto, el tiempo que queda y la referencia. Lo usan la tienda y el enlace
 * del pedido. Con `target="delivery"` se paga el envío de un pedido que iba a
 * retirarse (spec 209).
 */
export function HamBreadPayment({
  order: initial,
  target = "order",
  onReported,
  onGone,
  onChangeOrder,
}: {
  order: PayableOrder;
  target?: PaymentTarget;
  /** El pago quedó registrado; `payment` es `null` si fue desde otra pestaña. */
  onReported: (order: PublicHamBreadOrder, payment: ReportedPayment | null) => void;
  /** Venció o lo cancelaron: ya no se puede pagar. */
  onGone: (reason: "expired" | "cancelled") => void;
  /** El cliente descartó el pedido para cambiarlo. */
  onChangeOrder?: () => void;
}) {
  const [order, setOrder] = useState(initial);
  const [reference, setReference] = useState("");
  const [bank, setBank] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState<"reporting" | "discarding" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const remaining = useRemaining(order.expiresAt, order.offsetMs);
  const expired = remaining === 0;
  const delivery = target === "delivery";

  const handlers = useRef({ onReported, onGone });
  useEffect(() => {
    handlers.current = { onReported, onGone };
  }, [onReported, onGone]);

  /** Consulta el pedido y sigue según lo que diga el servidor. */
  const { token } = initial;
  const refresh = useCallback(async () => {
    const current = await fetchHamBreadOrder(token);
    const payable = delivery ? payableDelivery(token, current) : payableFromPublic(token, current);
    if (payable) setOrder(payable);
    else if (delivery && paymentOf(current, target).state === "unreported") handlers.current.onGone("expired");
    else if (!delivery && (current.status === "expired" || current.status === "cancelled")) handlers.current.onGone(current.status);
    else handlers.current.onReported(current, null);
  }, [token, target, delivery]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  useEffect(() => {
    if (!expired) return;
    const ask = () => void refresh().catch(() => undefined);
    ask();
    const timer = window.setInterval(ask, EXPIRED_RETRY_MS);
    return () => window.clearInterval(timer);
  }, [expired, refresh]);

  const report = async () => {
    if (!isCompleteReference(reference)) {
      setError(INCOMPLETE_REFERENCE);
      return;
    }
    if (!bank) {
      setError("Elige el banco desde el que pagaste.");
      return;
    }
    setBusy("reporting");
    setError(null);
    const payment = { reference, bank, phone };
    if (!delivery) rememberPayment(token, payment);
    try {
      onReported(await reportHamBreadPayment(token, { paymentReference: reference, payerBank: bank, payerPhone: phone.trim() || undefined }, target), payment);
    } catch (err) {
      if (err instanceof PedidosApiError && err.code === "PAYMENT_WINDOW_EXPIRED") {
        onGone("expired");
        return;
      }
      setError(
        err instanceof PedidosApiError && err.status < 500
          ? err.message
          : "No pudimos registrar tu pago. Revisa tu conexión e intenta de nuevo; no vuelvas a transferir.",
      );
      // Pagado o cancelado desde otro lado: se sigue con lo que diga el servidor.
      if (err instanceof PedidosApiError && err.status === 409) await refresh().catch(() => undefined);
      setBusy(null);
    }
  };

  const changeOrder = async () => {
    setBusy("discarding");
    setError(null);
    try {
      await (delivery ? discardHamBreadDelivery(token) : discardHamBreadOrder(token));
      onChangeOrder?.();
    } catch (err) {
      setError(
        err instanceof PedidosApiError && err.status < 500 ? err.message : `No pudimos ${delivery ? "cambiar tu delivery" : "soltar tu pedido"}. Revisa tu conexión e intenta de nuevo.`,
      );
      if (err instanceof PedidosApiError && err.status === 409) await refresh().catch(() => undefined);
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 pt-6 text-left">
      <header className="flex flex-col gap-1">
        <span className={cls.eyebrow}>Pedido {order.code} · {delivery ? "delivery" : "apartado"}</span>
        <h1 className={cls.title}>{delivery ? "Paga tu delivery" : "Paga para confirmarlo"}</h1>
        {delivery && (
          <p className="m-0 mt-2 text-[16px] leading-relaxed text-body">
            El pan ya está pagado: esto es solo el envío. Una vez que lo pagues, no se puede volver a retiro.
          </p>
        )}
      </header>

      <PaymentCountdown remaining={remaining} />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-6">
          <PaymentAccountCard
            account={order.account}
            totalBs={order.totalBs}
            totalUsd={order.totalUsd}
            instruction="y registra aquí la referencia antes de que se acabe el tiempo."
            exactAmountNotice
            missingAccount="No encontramos los datos de Pago Móvil de este local. Escríbenos por WhatsApp."
          />
          <section className={`${cls.panel} flex flex-col gap-3 p-5`}>
            <span className={cls.label}>Tu pedido</span>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[16px] text-body">
              {order.items.map((item) => (
                <li key={item.name}>
                  <span className="text-cream">{item.quantity} ×</span> {item.name}
                </li>
              ))}
            </ul>
            <p className="m-0 text-[15px] leading-snug text-muted-ink">{order.delivery}</p>
            <div className="flex items-end justify-between border-t border-hair-div pt-3">
              <span className={cls.label}>{delivery ? "Envío" : "Total"}</span>
              <span className="flex flex-col items-end">
                <span className="font-serif text-[30px] font-semibold leading-none text-gold-accent">{formatUsd(order.totalUsd)}</span>
                <span className="mt-1 text-[18px] font-semibold text-cream">{formatBs(order.totalBs)}</span>
              </span>
            </div>
          </section>
        </div>

        <form
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            void report();
          }}
        >
          <ReferenceField value={reference} onChange={setReference} />
          <PayerFields bank={bank} onBank={setBank} phone={phone} onPhone={setPhone} />
          {error && (
            <p role="alert" className={cls.error}>
              {error}
            </p>
          )}
          <Button type="submit" variant="pop" size="popLg" className="w-full" disabled={busy !== null || expired || !order.account}>
            {busy === "reporting" && <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />}
            {busy === "reporting" ? "Registrando tu pago…" : "Ya pagué, registrar mi pago"}
          </Button>
          {onChangeOrder && (
            <div className="flex flex-col items-center gap-1 text-center">
              <button
                type="button"
                onClick={() => void changeOrder()}
                disabled={busy !== null || expired}
                className="min-h-11 text-[16px] font-semibold text-cream underline underline-offset-4 transition-colors hover:text-gold disabled:opacity-50"
              >
                {busy === "discarding" ? "Un momento…" : delivery ? "Cambiar los datos del envío" : "Cambiar mi pedido"}
              </button>
              <span className="text-[14px] text-label">Si ya transferiste, no lo cambies: registra tu referencia.</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
