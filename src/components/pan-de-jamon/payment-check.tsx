"use client";

import { useState } from "react";
import type { PaymentTarget } from "@/lib/pan-de-jamon-api";
import { PaymentCorrection } from "./payment-correction";
import { PaymentSearch, type PaymentSearchResult } from "./payment-search";
import { paymentOf, shouldAskCorrection, type ReportedPayment } from "./reported-payment";

/**
 * Después de registrar el pago (la-bodega-api spec 206): se busca 30 segundos; si
 * no aparece, el cliente revisa sus datos; si los corrige, se busca otra vez.
 */
export function PaymentCheck({
  token,
  target = "order",
  payment: initial,
  onDone,
}: {
  token: string;
  target?: PaymentTarget;
  /** `null` si se registró en otro dispositivo: no hay datos que mostrarle. */
  payment: ReportedPayment | null;
  onDone: (result: PaymentSearchResult, payment: ReportedPayment | null) => void;
}) {
  const [payment, setPayment] = useState(initial);
  const [stage, setStage] = useState<"first" | "correcting" | "second">("first");

  if (stage === "correcting" && payment) {
    return (
      <PaymentCorrection
        token={token}
        target={target}
        payment={payment}
        onVerified={(order) => onDone({ kind: "verified", order }, payment)}
        onCorrected={(corrected) => {
          setPayment(corrected);
          setStage("second");
        }}
        onConfirmed={() => onDone({ kind: "timeout", order: null }, payment)}
      />
    );
  }
  return (
    <PaymentSearch
      key={stage}
      token={token}
      target={target}
      onDone={(result) => {
        if (result.kind !== "verified" && shouldAskCorrection(result.order && paymentOf(result.order, target), payment, stage === "second")) setStage("correcting");
        else onDone(result, payment);
      }}
    />
  );
}
