"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandTextField } from "@/components/satisfaccion/brand-field";
import { PedidosApiError } from "@/lib/pedidos-api";
import { discardHamBreadOrder, fetchHamBreadOrder, reportHamBreadPayment, type PublicHamBreadOrder } from "@/lib/pan-de-jamon-api";
import { formatBs, formatUsd } from "@/components/pedidos/format";
import { PaymentAccountCard } from "@/components/pedidos/payment-view";
import { cls } from "@/components/pedidos/shared";
import { PayerFields } from "./ham-bread-fields";
import { payableFromPublic, rememberReference, type PayableOrder } from "./payable-order";
import { PaymentCountdown, useRemaining } from "./payment-countdown";

const MIN_REFERENCE_DIGITS = 6;
/** Con el tiempo en cero manda el servidor: se le pregunta hasta que responda. */
const EXPIRED_RETRY_MS = 5_000;

/**
 * Pagar un pedido ya apartado (la-bodega-api spec 196): la cuenta, el monto
 * exacto, el tiempo que queda y la referencia. Lo usan la tienda y el enlace
 * del pedido.
 */
export function HamBreadPayment({
  order: initial,
  onReported,
  onGone,
  onChangeOrder,
}: {
  order: PayableOrder;
  /** El pago quedó registrado (aquí o en otra pestaña). */
  onReported: (order: PublicHamBreadOrder, reference: string) => void;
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

  const handlers = useRef({ onReported, onGone });
  useEffect(() => {
    handlers.current = { onReported, onGone };
  }, [onReported, onGone]);

  /** Consulta el pedido y sigue según lo que diga el servidor. */
  const { token } = initial;
  const refresh = useCallback(async () => {
    const current = await fetchHamBreadOrder(token);
    const payable = payableFromPublic(token, current);
    if (payable) setOrder(payable);
    else if (current.status === "expired" || current.status === "cancelled") handlers.current.onGone(current.status);
    else handlers.current.onReported(current, "");
  }, [token]);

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
    const digits = reference.replace(/\s/g, "");
    if (!/^\d+$/.test(digits) || digits.length < MIN_REFERENCE_DIGITS) {
      setError(`Escribe la referencia del pago: solo números, al menos ${MIN_REFERENCE_DIGITS}.`);
      return;
    }
    if (!bank) {
      setError("Elige el banco desde el que pagaste.");
      return;
    }
    setBusy("reporting");
    setError(null);
    rememberReference(token, digits);
    try {
      onReported(await reportHamBreadPayment(token, { paymentReference: digits, payerBank: bank, payerPhone: phone.trim() || undefined }), digits);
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
      await discardHamBreadOrder(token);
      onChangeOrder?.();
    } catch (err) {
      setError(
        err instanceof PedidosApiError && err.status < 500 ? err.message : "No pudimos soltar tu pedido. Revisa tu conexión e intenta de nuevo.",
      );
      if (err instanceof PedidosApiError && err.status === 409) await refresh().catch(() => undefined);
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 pt-6 text-left">
      <header className="flex flex-col gap-1">
        <span className={cls.eyebrow}>Pedido {order.code} · apartado</span>
        <h1 className={cls.title}>Paga para confirmarlo</h1>
      </header>

      <PaymentCountdown remaining={remaining} />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-6">
          <PaymentAccountCard
            account={order.account}
            totalBs={order.totalBs}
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
              <span className={cls.label}>Total</span>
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
          <BrandTextField
            label="Referencia del pago"
            inputMode="numeric"
            value={reference}
            onChange={setReference}
            placeholder="Al menos los últimos 6 dígitos"
          />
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
                {busy === "discarding" ? "Soltando tu pedido…" : "Cambiar mi pedido"}
              </button>
              <span className="text-[14px] text-label">Si ya transferiste, no lo cambies: registra tu referencia.</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
