import assert from "node:assert/strict";
import { test } from "node:test";
import { clockOffset, formatRemaining, remainingMs } from "../src/components/pan-de-jamon/countdown.ts";
import {
  formatDeliverySlot,
  formatHour,
  INITIAL_WHEN,
  laterDates,
  coversToday,
  maxForToday,
  pickupSoldOutToday,
  offeredHours,
  pickupStoresFor,
  slotOf,
  todayBlockedReason,
} from "../src/components/pan-de-jamon/when.ts";

// Reglas de la-bodega-api spec 196: plazo para pagar, horas, días pico y existencias.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const SERVER_NOW = Date.parse("2026-12-16T18:00:00.000Z");
const iso = (ms) => new Date(ms).toISOString();

for (const [clock, skew] of [
  ["en hora", 0],
  ["3 horas adelantado", 3 * HOUR],
  ["2 días atrasado", -48 * HOUR],
]) {
  test(`con el teléfono ${clock} quedan los 15 minutos del servidor`, () => {
    const phoneNow = SERVER_NOW + skew;
    const expiresAt = iso(SERVER_NOW + 15 * MINUTE);
    const offset = clockOffset(iso(SERVER_NOW), phoneNow);
    assert.equal(remainingMs(expiresAt, offset, phoneNow), 15 * MINUTE);
    assert.equal(remainingMs(expiresAt, offset, phoneNow + 14 * MINUTE), MINUTE);
    assert.equal(remainingMs(expiresAt, offset, phoneNow + 15 * MINUTE), 0);
  });
}

test("el tiempo nunca es negativo", () => {
  assert.equal(remainingMs(iso(SERVER_NOW), 0, SERVER_NOW + HOUR), 0);
});

test("el tiempo se lee en minutos, y en horas si pasa de una", () => {
  assert.equal(formatRemaining(0), "0:00");
  assert.equal(formatRemaining(9_000), "0:09");
  assert.equal(formatRemaining(14 * MINUTE + 5_000), "14:05");
  assert.equal(formatRemaining(HOUR), "1:00:00");
  assert.equal(formatRemaining(HOUR + 59 * MINUTE + 3_000), "1:59:03");
  assert.equal(formatRemaining(2 * HOUR), "2:00:00");
  // Solo dice 0:00 cuando de verdad se acabó.
  assert.equal(formatRemaining(1), "0:01");
  assert.equal(formatRemaining(HOUR - 1), "1:00:00");
});

test("se ofrecen las horas en punto del rango, ambas incluidas", () => {
  assert.deepEqual(offeredHours({ pickupHours: { first: 8, last: 19 } }), [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  assert.deepEqual(offeredHours({ pickupHours: { first: 9, last: 9 } }), [9]);
  assert.deepEqual(offeredHours({ pickupHours: { first: 19, last: 8 } }), []);
});

test("las horas se leen bien, también la 1 y las 12", () => {
  assert.equal(formatHour(0), "12 a. m.");
  assert.equal(formatHour(8), "8 a. m.");
  assert.equal(formatHour(12), "12 p. m.");
  assert.equal(formatHour(13), "1 p. m.");
  assert.equal(formatHour(19), "7 p. m.");
});

test("la fecha lleva su hora: «a la 1», «a las 12»; sin hora, solo la fecha", () => {
  assert.equal(formatDeliverySlot("2026-12-24", 17), "jueves, 24 de diciembre a las 5 p. m.");
  assert.equal(formatDeliverySlot("2026-12-24", 13), "jueves, 24 de diciembre a la 1 p. m.");
  assert.equal(formatDeliverySlot("2026-12-24", 12), "jueves, 24 de diciembre a las 12 p. m.");
  assert.equal(formatDeliverySlot("2026-12-24", 11), "jueves, 24 de diciembre a las 11 a. m.");
  assert.equal(formatDeliverySlot("2026-12-24", null), "jueves, 24 de diciembre");
});

test("para hoy no va hora; para otro día hacen falta la fecha y la hora", () => {
  const home = { today: "2026-12-16" };
  assert.equal(slotOf(INITIAL_WHEN, home), null);
  // Lo elegido antes para otro día no se cuela en un pedido para hoy.
  assert.deepEqual(slotOf({ kind: "today", date: "2026-12-24", hour: 17 }, home), { date: "2026-12-16", hour: null });
  assert.equal(slotOf({ kind: "later", date: "2026-12-24", hour: null }, home), null);
  assert.equal(slotOf({ kind: "later", date: "", hour: 17 }, home), null);
  assert.deepEqual(slotOf({ kind: "later", date: "2026-12-24", hour: 17 }, home), { date: "2026-12-24", hour: 17 });
});

test("«Otro día» no ofrece hoy", () => {
  assert.deepEqual(laterDates({ today: "2026-12-16", dates: ["2026-12-16", "2026-12-17"] }), ["2026-12-17"]);
  assert.deepEqual(laterDates({ today: "2026-12-16", dates: ["2026-12-16"] }), []);
});

const stores = [
  { id: "s1", name: "Bodega 1", pickupEnabled: true },
  { id: "s2", name: "Bodega 2", pickupEnabled: true },
  { id: "s3", name: "Solo delivery", pickupEnabled: false },
];
const season = { stores, peakDates: ["2026-12-23", "2026-12-24"], peakPickupStoreId: "s2" };
const ids = (result) => result.stores.map((store) => store.id);

test("en día pico se retira solo en el local de esos días", () => {
  const peak = pickupStoresFor(season, "2026-12-24");
  assert.equal(peak.peak, true);
  assert.deepEqual(ids(peak), ["s2"]);
});

test("los demás días se retira en cualquier local con retiro", () => {
  for (const date of ["2026-12-22", null]) {
    const normal = pickupStoresFor(season, date);
    assert.equal(normal.peak, false);
    assert.deepEqual(ids(normal), ["s1", "s2"]);
  }
});

test("sin local configurado el día pico no limita el retiro", () => {
  assert.deepEqual(ids(pickupStoresFor({ ...season, peakPickupStoreId: null }, "2026-12-24")), ["s1", "s2"]);
});

const bread = (availableToday, soldOut = false) => ({ availableToday, soldOut });

test("para hoy se pide hasta lo disponible; el agotado manual manda", () => {
  assert.equal(maxForToday(bread(40)), 40);
  assert.equal(maxForToday(bread(0)), 0);
  assert.equal(maxForToday(bread(-3)), 0);
  assert.equal(maxForToday(bread(undefined)), 0);
  assert.equal(maxForToday(bread(40, true)), 0);
});

test("«Hoy» dice por qué está cerrado", () => {
  assert.equal(todayBlockedReason({ sameDayOpen: false }, [bread(40)], "delivery"), "Ya no recibimos pedidos para hoy.");
  assert.equal(todayBlockedReason({ sameDayOpen: true }, [bread(0), bread(40, true)], "delivery"), "Por hoy se agotó el pan.");
  assert.equal(todayBlockedReason({ sameDayOpen: true }, [bread(0), bread(1)], "delivery"), null);
  // Mientras carga el catálogo no se dice que se agotó.
  assert.equal(todayBlockedReason({ sameDayOpen: true }, [], "delivery"), null);
});

test("con retiro, un local sin pan no cierra «Hoy»: puede haber en otro o por delivery", () => {
  assert.equal(todayBlockedReason({ sameDayOpen: true }, [bread(0)], "retiro"), null);
  assert.equal(todayBlockedReason({ sameDayOpen: false }, [bread(4)], "retiro"), "Ya no recibimos pedidos para hoy.");
  assert.equal(
    pickupSoldOutToday([bread(0), bread(4, true)], "Bodega 3", true),
    "En Bodega 3 se agotó el pan por hoy. Elige otro local, delivery u otro día.",
  );
  assert.equal(pickupSoldOutToday([bread(0)], "Bodega 3", false), "En Bodega 3 se agotó el pan por hoy. Elige otro local u otro día.");
  assert.equal(pickupSoldOutToday([bread(0), bread(1)], "Bodega 3", true), null);
  // Sin catálogo todavía no se sabe.
  assert.equal(pickupSoldOutToday([], "Bodega 3", true), null);
});

test("se ofrece delivery solo si alcanza todo el carrito, sumando las líneas repetidas", () => {
  const products = [{ id: "a", ...bread(3) }, { id: "b", ...bread(1) }];
  const line = (productId, quantity) => ({ productId, quantity });
  assert.equal(coversToday([line("a", 3), line("b", 1)], products), true);
  assert.equal(coversToday([line("a", 2), line("a", 2)], products), false);
  assert.equal(coversToday([line("z", 1)], products), false);
});
