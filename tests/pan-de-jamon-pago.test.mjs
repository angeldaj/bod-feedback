import assert from "node:assert/strict";
import { test } from "node:test";
import { paymentOf, samePayment, shouldAskCorrection } from "../src/components/pan-de-jamon/reported-payment.ts";

// Regla de la-bodega-api spec 206: el pago se corrige una sola vez.

const PAID = { reference: "056230", bank: "Mercantil", phone: "0414 123 4567" };

test("cambiar la referencia, el banco o el teléfono es corregir; escribir igual, no", () => {
  assert.equal(samePayment(PAID, { ...PAID, phone: "04141234567" }), true);
  for (const change of [{ reference: "056231" }, { bank: "Banesco" }, { phone: "" }]) {
    assert.equal(samePayment(PAID, { ...PAID, ...change }), false);
  }
});

test("se pregunta una vez, si el servidor lo permite y hay datos que mostrar", () => {
  const order = { canCorrectPayment: true };
  assert.equal(shouldAskCorrection(order, PAID, false), true);
  assert.equal(shouldAskCorrection(order, PAID, true), false);
  assert.equal(shouldAskCorrection(order, null, false), false);
  assert.equal(shouldAskCorrection({ canCorrectPayment: false }, PAID, false), false);
  // Servidor anterior o sin conexión: directo a revisión.
  assert.equal(shouldAskCorrection({}, PAID, false), false);
  assert.equal(shouldAskCorrection(null, PAID, false), false);
});

// la-bodega-api spec 209: un retiro ya pagado puede pagar aparte su delivery.
test("el pago del delivery se sigue aparte del pago del pedido", () => {
  const order = (deliveryUpgrade) => ({ payment: "verified", canCorrectPayment: false, deliveryUpgrade });
  const searching = order({ state: "searching", canCorrectPayment: true });
  assert.equal(paymentOf(searching, "order").state, "verified");
  assert.deepEqual(paymentOf(searching, "delivery"), { state: "searching", canCorrectPayment: true });
  for (const upgrade of [null, undefined, { state: "offer" }, { state: "awaiting_payment" }]) {
    assert.equal(paymentOf(order(upgrade), "delivery").state, "unreported");
  }
});
