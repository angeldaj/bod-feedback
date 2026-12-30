import assert from "node:assert/strict";
import { test } from "node:test";
import { clockOffset, formatRemaining, remainingMs } from "../src/components/pan-de-jamon/countdown.ts";
import {
  formatDeliverySlot,
  formatHour,
  INITIAL_WHEN,
  laterDates,
  availabilityKey,
  coversCart,
  forDate,
  maxFor,
  nothingOpen,
  orderFromDate,
  pickupStoresFor,
  slotIsOpen,
  slotOf,
  slotProblem,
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
  assert.equal(formatDeliverySlot("2026-12-24", 14, true), "jueves, 24 de diciembre, lo antes posible");
});

test("para hoy hace falta una hora o «lo antes posible»; para otro día, la fecha y la hora", () => {
  const home = { today: "2026-12-16" };
  const when = (over) => ({ ...INITIAL_WHEN, ...over });
  assert.equal(slotOf(INITIAL_WHEN, home), null);
  assert.equal(slotOf(when({ kind: "today" }), home), null);
  // La fecha elegida antes para otro día no se cuela en un pedido para hoy.
  assert.deepEqual(slotOf(when({ kind: "today", date: "2026-12-24", hour: 17 }), home), { date: "2026-12-16", hour: 17, asap: false });
  assert.deepEqual(slotOf(when({ kind: "today", asap: true }), home), { date: "2026-12-16", hour: null, asap: true });
  assert.equal(slotOf(when({ kind: "later", date: "2026-12-24", asap: true }), home), null);
  assert.equal(slotOf(when({ kind: "later", hour: 17 }), home), null);
  assert.deepEqual(slotOf(when({ kind: "later", date: "2026-12-24", hour: 17 }), home), { date: "2026-12-24", hour: 17, asap: false });
});

test("una hora llena o pasada no sirve, y dice por qué", () => {
  const slots = {
    asap: false,
    hours: [
      { hour: 15, status: "past" },
      { hour: 16, status: "full" },
      { hour: 17, status: "open" },
    ],
  };
  const at = (hour) => ({ date: "2026-12-16", hour, asap: false });
  assert.deepEqual([15, 16, 17, 18].map((hour) => slotIsOpen(slots, at(hour))), [false, false, true, false]);
  assert.equal(slotIsOpen(slots, { ...at(null), asap: true }), false);
  assert.equal(slotIsOpen({ ...slots, asap: true }, { ...at(null), asap: true }), true);
  assert.equal(nothingOpen(slots), false);
  assert.equal(nothingOpen({ asap: false, hours: slots.hours.slice(0, 2) }), true);
  assert.equal(nothingOpen({ asap: true, hours: [] }), false);
  assert.equal(slotProblem(at(16)), "Tu pedido ya no cabe a las 4 p. m. Elige otra hora.");
  assert.match(slotProblem({ ...at(null), asap: true }), /Elige una hora\./);
});

test("lo disponible se consulta aparte para ahora, más tarde hoy y otro día", () => {
  const today = "2026-12-16";
  assert.equal(availabilityKey({ date: today, hour: null, asap: true }, today), "ahora");
  assert.equal(availabilityKey({ date: today, hour: 17, asap: false }, today), "hoy");
  assert.equal(availabilityKey({ date: "2026-12-17", hour: 17, asap: false }, today), "otro");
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

const bread = (available, soldOut = false) => ({ available, soldOut });

test("se pide hasta lo disponible; sin tope no hay límite y el agotado manual manda", () => {
  assert.equal(maxFor(bread(40)), 40);
  assert.equal(maxFor(bread(0)), 0);
  assert.equal(maxFor(bread(-3)), 0);
  assert.equal(maxFor(bread(null)), Infinity);
  assert.equal(maxFor(bread(null, true)), 0);
});

test("«Hoy» dice por qué está cerrado", () => {
  assert.equal(todayBlockedReason({ sameDayOpen: false }), "Ya no recibimos pedidos para hoy.");
  assert.equal(todayBlockedReason({ sameDayOpen: true }), null);
});

test("el carrito alcanza solo si alcanza todo, sumando las líneas repetidas", () => {
  const products = [{ id: "a", ...bread(3) }, { id: "b", ...bread(null) }];
  const line = (productId, quantity) => ({ productId, quantity });
  assert.equal(coversCart([line("a", 3), line("b", 500)], products), true);
  assert.equal(coversCart([line("a", 2), line("a", 2)], products), false);
  assert.equal(coversCart([line("z", 1)], products), false);
});

test("un pan por encargo que hoy no hay se pide para la próxima fecha (la-bodega-api spec 212)", () => {
  const home = { today: "2026-12-23", dates: ["2026-12-23", "2026-12-24", "2026-12-26"] };
  const slot = { date: "2026-12-23", hour: 17, asap: false };
  const bread = { soldOut: false, available: 0, madeToOrder: true };
  assert.equal(orderFromDate(bread, slot, home), "2026-12-24");
  assert.equal(orderFromDate(bread, { ...slot, hour: null, asap: true }, home), "2026-12-24");
  // Sin fechas después de hoy no hay para cuándo.
  assert.equal(orderFromDate(bread, slot, { ...home, dates: [home.today] }), null);
  for (const other of [{ madeToOrder: false }, { soldOut: true }, { available: 2 }, { available: null }]) {
    assert.equal(orderFromDate({ ...bread, ...other }, slot, home), null);
  }
  assert.equal(orderFromDate(bread, { ...slot, date: "2026-12-24" }, home), null);

  assert.equal(forDate("2026-12-24", home.today), "para mañana");
  assert.equal(forDate("2027-01-01", "2026-12-31"), "para mañana");
  assert.equal(forDate("2026-12-26", home.today), "para el sábado, 26 de diciembre");
});
