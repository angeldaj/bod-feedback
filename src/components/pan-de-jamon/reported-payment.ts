/** Datos con los que el cliente registró su pago móvil (la-bodega-api spec 206). */
export type ReportedPayment = { reference: string; bank: string; phone: string };

const digits = (value: string) => value.replace(/\D/g, "");

/** Si no cambió nada no se busca otra vez: lo revisa una persona. */
export function samePayment(a: ReportedPayment, b: ReportedPayment): boolean {
  return a.reference === b.reference && a.bank === b.bank && digits(a.phone) === digits(b.phone);
}

/** Se pregunta una sola vez, y solo si el servidor todavía acepta la corrección. */
export function shouldAskCorrection(
  order: { canCorrectPayment?: boolean } | null,
  payment: ReportedPayment | null,
  alreadyAsked: boolean,
): boolean {
  return !alreadyAsked && payment !== null && order?.canCorrectPayment === true;
}
