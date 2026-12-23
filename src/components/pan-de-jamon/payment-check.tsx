"use client";

import { useState } from "react";
import { PaymentCorrection } from "./payment-correction";
import { PaymentSearch, type PaymentSearchResult } from "./payment-search";
import { shouldAskCorrection, type ReportedPayment } from "./reported-payment";

/**
 * Después de registrar el pago (la-bodega-api spec 206): se busca 30 segundos; si
 * no aparece, el cliente revisa sus datos; si los corrige, se busca otra vez.
 */
export function PaymentCheck({
  token,
  payment: initial,
  onDone,
}: {
  token: string;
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
      onDone={(result) => {
        if (result.kind !== "verified" && shouldAskCorrection(result.order, payment, stage === "second")) setStage("correcting");
        else onDone(result, payment);
      }}
    />
  );
}
