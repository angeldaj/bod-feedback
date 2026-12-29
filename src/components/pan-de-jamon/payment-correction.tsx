"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PedidosApiError } from "@/lib/pedidos-api";
import { correctHamBreadPayment, fetchHamBreadOrder, type PaymentTarget, type PublicHamBreadOrder } from "@/lib/pan-de-jamon-api";
import { INCOMPLETE_REFERENCE, isCompleteReference, ReferenceField } from "@/components/pedidos/reference-field";
import { cls } from "@/components/pedidos/shared";
import { PayerFields } from "./ham-bread-fields";
import { paymentOf, samePayment, type ReportedPayment } from "./reported-payment";

const POLL_MS = 3_000;

/**
 * El pago no apareció: el cliente confirma sus datos o los corrige, una sola
 * vez (la-bodega-api spec 206). Mientras tanto se sigue consultando el pedido.
 */
export function PaymentCorrection({
  token,
  target = "order",
  payment,
  onVerified,
  onCorrected,
  onConfirmed,
}: {
  token: string;
  target?: PaymentTarget;
  payment: ReportedPayment;
  /** Llegó mientras revisaba, o al corregirlo. */
  onVerified: (order: PublicHamBreadOrder) => void;
  /** Quedó corregido: toca buscar otra vez. */
  onCorrected: (payment: ReportedPayment) => void;
  /** Los datos estaban bien, o ya no se pueden corregir: lo revisa una persona. */
  onConfirmed: () => void;
}) {
  const [draft, setDraft] = useState(payment);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = !samePayment(draft, payment);
  const verified = useRef(onVerified);
  useEffect(() => {
    verified.current = onVerified;
  }, [onVerified]);

  useEffect(() => {
    let alive = true;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      fetchHamBreadOrder(token)
        .then((order) => {
          if (alive && paymentOf(order, target).state === "verified") verified.current(order);
        })
        .catch(() => undefined); // Se reintenta en la próxima vuelta.
    }, POLL_MS);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [token, target]);

  const submit = async () => {
    if (!changed) {
      onConfirmed();
      return;
    }
    if (!isCompleteReference(draft.reference)) {
      setError(INCOMPLETE_REFERENCE);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const order = await correctHamBreadPayment(token, {
        paymentReference: draft.reference,
        payerBank: draft.bank,
        payerPhone: draft.phone.trim() || undefined,
      }, target);
      if (paymentOf(order, target).state === "verified") onVerified(order);
      else onCorrected(draft);
    } catch (err) {
      if (err instanceof PedidosApiError && err.code === "PAYMENT_NOT_CORRECTABLE") {
        const order = await fetchHamBreadOrder(token).catch(() => null);
        if (order && paymentOf(order, target).state === "verified") onVerified(order);
        else onConfirmed();
        return;
      }
      setError(
        err instanceof PedidosApiError && err.status < 500
          ? err.message
          : "No pudimos guardar los cambios. Revisa tu conexión e intenta de nuevo; no vuelvas a transferir.",
      );
      setBusy(false);
    }
  };

  return (
    <form
      className="flex flex-col gap-6 pt-10 text-left"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void submit();
      }}
    >
      <header className="flex flex-col gap-2">
        <span className={cls.eyebrow}>Todavía no encontramos tu pago</span>
        <h1 className={cls.title}>¿Tus datos son correctos?</h1>
        <p className="m-0 text-[16px] leading-relaxed text-body">
          Compáralos con el comprobante de tu banco. Si algo no coincide, corrígelo y lo buscamos otra vez. No tienes que volver a transferir.
        </p>
      </header>
      <ReferenceField value={draft.reference} onChange={(reference) => setDraft((current) => ({ ...current, reference }))} />
      <PayerFields
        bank={draft.bank}
        onBank={(bank) => setDraft((current) => ({ ...current, bank }))}
        phone={draft.phone}
        onPhone={(phone) => setDraft((current) => ({ ...current, phone }))}
      />
      {error && (
        <p role="alert" className={cls.error}>
          {error}
        </p>
      )}
      <Button type="submit" variant="pop" size="popLg" className="w-full" disabled={busy}>
        {busy && <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />}
        {busy ? "Guardando…" : changed ? "Corregir y buscar de nuevo" : "Sí, son correctos"}
      </Button>
    </form>
  );
}
