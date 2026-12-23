import assert from "node:assert/strict";
import { test } from "node:test";
import { samePayment, shouldAskCorrection } from "../src/components/pan-de-jamon/reported-payment.ts";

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
