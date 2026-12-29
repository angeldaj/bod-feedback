import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

// Pedido de pan de jamón de punta a punta, en un teléfono (la-bodega-api spec
// 196). La API se simula aquí mismo: ninguna llamada sale a un servidor real.

const origin = process.env.MI_CLUB_TEST_ORIGIN ?? "http://127.0.0.1:3199";
const TODAY = "2026-12-16";
const PEAK = "2026-12-24";
const ACCOUNT = { bank: "Banesco", bankCode: "0134", phone: "04120000000", rif: "J000000000", holder: "Comercio de prueba" };
const STORES = [
  { id: "s1", name: "Bodega 1", address: "Av. Bolívar", whatsapp: "584120000000", deliveryEnabled: true, pickupEnabled: true },
  { id: "s2", name: "Bodega 2", address: "Calle Comercio", whatsapp: "584120000001", deliveryEnabled: false, pickupEnabled: true },
];
const BREADS = [
  { id: "p1", name: "Pan de Jamón Especial Grande", priceUsd: 20 },
  { id: "p2", name: "Pan de Jamón Tradicional A", priceUsd: 15.5 },
  { id: "p3", name: "Pan de Jamón Tradicional Pequeño", priceUsd: 9 },
];
const CART_KEY = "labodega-pan-de-jamon";
const PENDING_KEY = "labodega-pan-de-jamon-por-pagar";

const iso = (ms) => new Date(ms).toISOString();

/** Servidor simulado, con las reglas del contrato que la tienda necesita ver. */
function fakeApi(overrides = {}) {
  const api = {
    stock: { p1: 3, p2: 8, p3: 0 },
    /** Cupo que queda en cada hora; las demás, sin tope. */
    free: {},
    /** Horas de hoy que ya pasaron. */
    firstToday: 14,
    slotsAsked: [],
    /** Plazo en segundos; `null`: 15 min para hoy y 2 h para otro día. */
    ttl: null,
    home: {},
    /** Demora de los POST, para que un doble toque alcance a repetirse. */
    delay: 0,
    /** Respuesta de error para el próximo POST /orders. */
    rejectOrder: null,
    /** Registra el pago, pero la respuesta se pierde en el camino. */
    loseReportResponse: false,
    /** El local lleva a domicilio lo que ya está pagado (spec 209). */
    upgrades: false,
    /** `false`: su hora ya pasó. */
    keepsHour: true,
    /** Lo que el personal dejó puesto. */
    preset: {},
    confirmed: [],
    deliveryPayments: [],
    orders: new Map(),
    created: [],
    reported: [],
    discarded: [],
    unknown: [],
    ...overrides,
  };

  const view = (order) => {
    const expired = !order.paid && !order.discarded && Date.now() >= order.expiresAt;
    const payable = !order.paid && !order.discarded && !expired;
    const ready = order.paid && Date.now() >= order.verifiedAt;
    const upgrade = ready ? upgradeOf(order) : null;
    const moved = upgrade?.state === "verified";
    return {
      code: order.code,
      firstName: "Ana",
      mode: moved ? "delivery" : order.body.mode,
      storeName: STORES.find((store) => store.id === order.body.storeId).name,
      storeAddress: "",
      zoneName: moved ? "Centro" : null,
      scheduledDate: order.body.scheduledDate,
      scheduledHour: (moved && order.delivery.scheduledHour) || (order.body.scheduledHour ?? null),
      asap: order.body.asap ?? false,
      items: order.body.items.map((item) => ({ name: BREADS.find((bread) => bread.id === item.productId).name, quantity: item.quantity })),
      payment: order.paid ? (ready ? "verified" : "searching") : "unreported",
      status: order.discarded ? "cancelled" : expired ? "expired" : ready ? "ready" : "awaiting_payment",
      qr: ready && !moved && order.body.mode === "pickup" ? { url: `${origin}/pan-de-jamon/pedido/${order.token}`, code: "K7MP-4QXD" } : null,
      pickedUpAt: null,
      ownedByMember: false,
      paymentExpiresAt: payable ? iso(order.expiresAt) : null,
      serverTime: iso(Date.now()),
      checkout: payable ? { totalUsd: order.usd, totalBs: order.usd * 300, account: ACCOUNT } : null,
      deliveryUpgrade: upgrade,
    };
  };

  const upgradeOf = (order) => {
    if (!api.upgrades) return null;
    const { delivery } = order;
    const base = {
      zones: [{ id: "z1", name: "Centro", priceUsd: 2 }],
      hours: [17, 18].map((hour) => ({ hour, status: hour === 17 ? "full" : "open" })),
      keepsHour: api.keepsHour,
      zoneId: null,
      zoneName: null,
      address: null,
      scheduledHour: null,
      checkout: null,
      paymentExpiresAt: null,
      canCorrectPayment: false,
      ...api.preset,
    };
    if (delivery?.paid) {
      const verified = Date.now() >= delivery.verifiedAt;
      return { ...base, state: verified ? "verified" : "searching", zoneName: "Centro" };
    }
    if (!delivery || Date.now() >= delivery.expiresAt) return { ...base, state: "offer" };
    return {
      ...base,
      state: "awaiting_payment",
      zoneId: "z1",
      zoneName: "Centro",
      address: delivery.address,
      scheduledHour: delivery.scheduledHour ?? null,
      checkout: { totalUsd: 2, totalBs: 600, account: ACCOUNT },
      paymentExpiresAt: iso(delivery.expiresAt),
    };
  };

  const create = (body) => {
    api.created.push(body);
    if (api.rejectOrder) {
      const rejected = api.rejectOrder;
      api.rejectOrder = null;
      return [409, { statusCode: 409, ...rejected }];
    }
    const sameDay = body.scheduledDate === TODAY;
    const short = body.asap ? body.items.filter((item) => item.quantity > api.stock[item.productId]) : [];
    if (short.length > 0) {
      return [
        409,
        {
          statusCode: 409,
          code: "STOCK_INSUFFICIENT",
          message: "No alcanza el pan para tu pedido.",
          available: short.map((item) => ({ productId: item.productId, available: api.stock[item.productId] })),
        },
      ];
    }
    const number = api.orders.size + 1;
    const usd = body.items.reduce((sum, item) => sum + item.quantity * BREADS.find((bread) => bread.id === item.productId).priceUsd, 0);
    const seconds = api.ttl ?? (sameDay ? 15 * 60 : 2 * 60 * 60);
    const order = { token: `tok${number}`, code: `PJ-00000${number}`, body, usd, expiresAt: Date.now() + seconds * 1000 };
    api.orders.set(order.token, order);
    return [
      201,
      {
        id: order.token,
        code: order.code,
        token: order.token,
        orderUrl: `${origin}/pan-de-jamon/pedido/${order.token}`,
        subtotalUsd: usd,
        deliveryFeeUsd: 0,
        totalUsd: usd,
        totalBs: usd * 300,
        rate: 300,
        scheduledDate: body.scheduledDate,
        scheduledHour: body.scheduledHour ?? null,
        paymentVerified: false,
        ownedByMember: false,
        paymentExpiresAt: iso(order.expiresAt),
        serverTime: iso(Date.now()),
        payment: ACCOUNT,
      },
    ];
  };

  const answer = (method, path, body, query) => {
    if (path.endsWith("/storefront/ham-bread")) {
      return [
        200,
        {
          open: true,
          dates: [TODAY, "2026-12-17", "2026-12-18", PEAK],
          stores: STORES,
          today: TODAY,
          sameDayOpen: true,
          pickupHours: { first: 8, last: 19 },
          peakDates: [PEAK],
          peakPickupStoreId: "s2",
          ...api.home,
        },
      ];
    }
    if (path.endsWith("/catalog")) {
      return [
        200,
        {
          store: STORES[0],
          products: BREADS.map((bread) => ({
            ...bread,
            description: "Para la cena. 38 cm · 800 g",
            imageUrl: null,
            soldOut: false,
            availableToday: 0,
            availableForSlot: query.get("date") === TODAY && !query.get("hour") ? api.stock[bread.id] : null,
          })),
        },
      ];
    }
    if (path.endsWith("/slots")) {
      api.slotsAsked.push(body);
      const units = body.items.reduce((sum, item) => sum + item.quantity, 0);
      const today = body.date === TODAY;
      const { first, last } = { first: 8, last: 19 };
      const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i).map((hour) => ({
        hour,
        status: today && hour < api.firstToday ? "past" : Math.max(units, 1) > (api.free[hour] ?? Infinity) ? "full" : "open",
      }));
      const covered = body.items.every((item) => item.quantity <= api.stock[item.productId]);
      return [200, { asap: today && covered && Object.values(api.stock).some((left) => left > 0), hours }];
    }
    if (path.endsWith("/delivery-zones")) return [200, [{ id: "z1", name: "Centro", priceUsd: 2 }]];
    if (path.endsWith("/payment-info")) return [200, { account: ACCOUNT, rate: 300, whatsapp: "584120000000", rateDate: TODAY }];
    if (method === "POST" && path.endsWith("/storefront/ham-bread/orders")) return create(body);
    const [, token, action] = path.match(/\/storefront\/ham-bread\/orders\/([^/]+)(?:\/([\w/]+))?$/) ?? [];
    const order = token && api.orders.get(token);
    if (!order) {
      api.unknown.push(`${method} ${path}`);
      return [404, { message: "No existe." }];
    }
    if (action === "payment") {
      api.reported.push(body);
      if (view(order).status === "expired") return [409, { code: "PAYMENT_WINDOW_EXPIRED", message: "Se acabó el tiempo." }];
      Object.assign(order, { paid: true, verifiedAt: Date.now() + 1_000 });
    }
    if (action === "delivery") {
      api.confirmed.push(body);
      order.delivery = { ...body, expiresAt: Date.now() + (api.deliveryTtl ?? 15 * 60) * 1000 };
    }
    if (action === "delivery/payment") {
      api.deliveryPayments.push(body);
      Object.assign(order.delivery, { paid: true, verifiedAt: Date.now() + 1_000 });
    }
    if (action === "delivery/discard") order.delivery = undefined;
    if (action === "discard") {
      api.discarded.push(token);
      order.discarded = true;
      return [204, undefined];
    }
    return [200, view(order)];
  };

  api.handle = async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const [status, body] = answer(request.method(), url.pathname, request.postDataJSON(), url.searchParams);
    if (request.method() === "POST" && api.delay) await new Promise((resolve) => setTimeout(resolve, api.delay));
    if (api.loseReportResponse && request.url().endsWith("/payment")) return route.abort("connectionreset");
    await route
      .fulfill({ status, contentType: "application/json", body: body === undefined ? "" : JSON.stringify(body) })
      .catch(() => undefined); // La página pudo cerrarse mientras respondía.
  };
  return api;
}

let browser;
before(async () => {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
});
after(() => browser?.close());

/** Teléfono de 390 px. `clockSkewMs`: cuánto tiene corrido el reloj. */
async function phone(t, api, { clockSkewMs = 0 } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce", locale: "es-VE" });
  t.after(() => context.close());
  // Nada sale de esta máquina: la API se responde aquí y lo demás se corta.
  await context.route(
    (url) => url.origin !== origin,
    (route) => (new URL(route.request().url()).pathname.includes("/api/") ? api.handle(route) : route.abort()),
  );
  await context.route(`${origin}/api/**`, (route) => api.handle(route));
  if (clockSkewMs) {
    await context.addInitScript((skew) => {
      const now = Date.now.bind(Date);
      Date.now = () => now() + skew;
    }, clockSkewMs);
  }
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, [], "errores en la página"));
  return page;
}

const button = (page, name) => page.getByRole("button", { name });
const heading = (page, name) => page.getByRole("heading", { name, exact: true });
const paying = (page) => heading(page, "Paga para confirmarlo").waitFor();
const stored = (page, key) => page.evaluate((name) => localStorage.getItem(name), key);

async function fits(page, where) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `se desborda a 390 px: ${where}`);
}

async function choose(page, labelId, option) {
  await page.locator(`[aria-labelledby~="${labelId}"]`).first().click();
  await page.getByRole("option", { name: option }).click();
}

async function openShop(page) {
  await page.goto(`${origin}/pan-de-jamon`);
  await heading(page, "¿Para cuándo lo quieres?").waitFor();
}

const hourOption = (page, name) => page.getByRole("radiogroup", { name: "¿A qué hora?" }).getByRole("radio", { name });

async function chooseToday(page, hour = "Lo antes posible") {
  await page.getByRole("radio", { name: /^Hoy/ }).click();
  await page.getByRole("radio", { name: "Retiro en local" }).click();
  await hourOption(page, hour).click();
}

async function chooseLater(page, date, hour) {
  await page.getByRole("radio", { name: /^Otro día/ }).click();
  await choose(page, "fecha-entrega", date);
  await page.getByRole("radio", { name: "Retiro en local" }).click();
  await hourOption(page, hour).click();
}

const bread = (page, title) => page.locator("button.navidad-card", { hasText: title });

async function addBread(page, title, quantity = 1) {
  await bread(page, title).click();
  const dialog = page.getByRole("dialog");
  for (let i = 1; i < quantity; i++) await dialog.getByRole("button", { name: "Agregar uno" }).click();
  await dialog.getByRole("button", { name: /^Agregar ·/ }).click();
  await dialog.waitFor({ state: "hidden" });
}

async function openCart(page) {
  await button(page, /Ver pedido/).click();
  await heading(page, "Tu pedido").waitFor();
}

async function fillCustomer(page, idNumber = "12345678") {
  await heading(page, "Tus datos").waitFor();
  await page.getByLabel("Nombre", { exact: true }).fill("Ana Prueba");
  await page.getByLabel("Teléfono").first().fill("4241234567");
  await page.getByLabel("Número de cédula").fill(idNumber);
}

/** Del catálogo a «Paga para confirmarlo», con un Tradicional A. */
async function placeOrder(page) {
  await button(page, "Continuar").click();
  await addBread(page, "Tradicional A");
  await openCart(page);
  await button(page, "Continuar").click();
  await fillCustomer(page);
  await button(page, "Apartar y pagar").click();
  await paying(page);
}

async function pay(page, reference = "123456789") {
  await page.getByLabel("Referencia del pago").fill(reference);
  await choose(page, "banco-emisor", "Banesco");
  await button(page, /^Ya pagué/).click();
}

/** Segundos que marca la cuenta regresiva. */
async function secondsLeft(page) {
  await page.waitForFunction(() => /\d:\d\d$/.test(document.querySelector('[role="timer"]')?.textContent ?? ""));
  return (await page.getByRole("timer").innerText()).split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

async function assertAbout(page, expected) {
  const left = await secondsLeft(page);
  assert.ok(left <= expected && left > expected - 20, `quedan ${left} s y debían ser cerca de ${expected}`);
}

test("hoy, lo antes posible: se aparta sin referencia, tiene 15 minutos y al pagar se vacía el carrito", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await button(page, "Continuar").click();
  await page.getByText("Elige si lo quieres para hoy o para otro día.").waitFor();

  await chooseToday(page);
  // Lo que ya pasó no se muestra.
  assert.equal(await hourOption(page, "1 p. m.").count(), 0);
  assert.equal(await hourOption(page, "2 p. m.").count(), 1);
  await fits(page, "cuándo");
  await button(page, "Continuar").click();

  await page.getByText("Quedan 3 listos ahora").waitFor();
  assert.equal(await bread(page, "Tradicional Pequeño").isDisabled(), true, "lo agotado no se puede pedir para hoy");
  await fits(page, "panes");

  // La cantidad llega hasta lo que queda.
  await bread(page, "Especial grande").click();
  const more = page.getByRole("dialog").getByRole("button", { name: "Agregar uno" });
  await more.click();
  await more.click();
  assert.equal(await more.isDisabled(), true, "ofrece más panes de los que quedan");
  await page.getByRole("dialog").getByRole("button", { name: /^Agregar ·/ }).click();
  await openCart(page);
  await fits(page, "carrito");
  await button(page, "Continuar").click();

  await fillCustomer(page, "12345");
  await button(page, "Apartar y pagar").click();
  await page.getByText(/de 6 a 9 números/).waitFor();
  assert.equal(api.created.length, 0, "una cédula de 5 dígitos no aparta nada");

  await page.getByLabel("Número de cédula").fill("123456");
  await fits(page, "datos");
  await button(page, "Apartar y pagar").click();
  await paying(page);
  assert.equal(api.created.length, 1);
  const [body] = api.created;
  assert.equal(body.scheduledDate, TODAY);
  assert.equal("scheduledHour" in body, false);
  assert.equal(body.asap, true);
  assert.equal("paymentReference" in body, false, "se aparta antes de pagar");
  assert.deepEqual(body.items, [{ productId: "p1", quantity: 3 }]);
  await assertAbout(page, 15 * 60);
  assert.ok(JSON.parse(await stored(page, CART_KEY)).length > 0, "apartar no vacía el carrito");
  await page.getByText(/equivale a \$/).waitFor();
  await fits(page, "pagar");

  // De la referencia completa quedan los últimos 6 dígitos.
  await pay(page);
  await page.getByText(/fue validado/).waitFor();
  assert.deepEqual(api.reported, [{ paymentReference: "456789", payerBank: "Banesco" }]);
  assert.equal(await stored(page, CART_KEY), "[]");
  assert.equal(await stored(page, PENDING_KEY), null);
  await fits(page, "validado");
  assert.deepEqual(api.unknown, []);
});

test("otro día: pide fecha y hora en punto, sin tope de panes, y da 2 horas", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await page.getByRole("radio", { name: /^Otro día/ }).click();
  await button(page, "Continuar").click();
  await page.getByText("Elige la fecha.").waitFor();
  await choose(page, "fecha-entrega", /17 de diciembre/);
  await hourOption(page, "8 a. m.").waitFor();
  await button(page, "Continuar").click();
  await page.getByText("Elige la hora.").waitFor();
  assert.equal(await hourOption(page, "Lo antes posible").count(), 0);
  const hours = await page.getByRole("radiogroup", { name: "¿A qué hora?" }).getByRole("radio").allInnerTexts();
  assert.equal(hours.length, 12);
  assert.deepEqual([hours[0], hours[4], hours.at(-1)], ["8 a. m.", "12 p. m.", "7 p. m."]);

  await chooseLater(page, /17 de diciembre/, "5 p. m.");
  await page.getByRole("radio", { name: /Bodega 2/ }).click();
  await button(page, "Continuar").click();
  // Hoy está agotado, pero para otro día se puede pedir cualquier cantidad.
  assert.equal(await page.getByText(/^Quedan? /).count(), 0);
  await addBread(page, "Tradicional Pequeño", 5);
  await openCart(page);
  await button(page, "Continuar").click();
  await fillCustomer(page);
  await button(page, "Apartar y pagar").click();
  await paying(page);

  const [body] = api.created;
  assert.equal(body.scheduledDate, "2026-12-17");
  assert.equal(body.scheduledHour, 17);
  assert.equal(body.storeId, "s2");
  assert.equal(body.items[0].quantity, 5);
  await assertAbout(page, 2 * 60 * 60);
  await page.getByText(/Retiro en Bodega 2 · .*17 de diciembre a las 5 p\. m\./).waitFor();

  await pay(page);
  await page.getByText(/fue validado/).waitFor();
  const whatsapp = new URL(await page.getByRole("link", { name: /WhatsApp \(opcional\)/ }).getAttribute("href"));
  assert.match(whatsapp.searchParams.get("text"), /17 de diciembre a las 5 p\. m\./);
});

test("de «Otro día» a «Hoy»: si no hay pan listo para todo, se elige una hora y el carrito no cambia", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseLater(page, /17 de diciembre/, "5 p. m.");
  await button(page, "Continuar").click();
  await addBread(page, "Especial grande", 5);
  await openCart(page);
  await button(page, "Cambiar").click();
  await chooseToday(page, "4 p. m.");
  await page.getByText("Ahora mismo no hay pan listo para todo tu pedido: elige una hora.").waitFor();
  assert.equal(await hourOption(page, "Lo antes posible").count(), 0);
  await button(page, "Continuar").click();

  await heading(page, "Tu pedido").waitFor();
  await page.getByText("Para hoy a las 4 p. m.").waitFor();
  assert.equal(JSON.parse(await stored(page, CART_KEY))[0].quantity, 5);
  assert.equal(await button(page, "Continuar").isEnabled(), true);
});

test("día pico: el retiro es solo en Bodega 2 y el delivery sigue", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseLater(page, /24 de diciembre/, "9 a. m.");
  await page.getByText("Retiras en Bodega 2").waitFor();
  await page.getByText(/el retiro es solo en Bodega 2/).waitFor();
  assert.equal(await page.getByRole("radio", { name: /Bodega \d/ }).count(), 0, "no se puede elegir otro local");
  assert.equal(await page.getByRole("radio", { name: "Delivery" }).isEnabled(), true);
  await fits(page, "día pico");
  await placeOrder(page);
  assert.equal(api.created[0].storeId, "s2");
  assert.equal(api.created[0].mode, "pickup");
});

test("si hoy es día pico, el retiro de hoy también es solo en Bodega 2", async (t) => {
  const api = fakeApi({ home: { peakDates: [TODAY] } });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await page.getByText("Retiras en Bodega 2").waitFor();
  await placeOrder(page);
  assert.equal(api.created[0].storeId, "s2");
});

test("«Hoy» sale desactivado y dice por qué cuando pasó la hora límite", async (t) => {
  const page = await phone(t, fakeApi({ home: { sameDayOpen: false } }));
  await openShop(page);
  await page.getByText("Ya no recibimos pedidos para hoy.").waitFor();
  assert.equal(await page.getByRole("radio", { name: /^Hoy/ }).isDisabled(), true);
  assert.equal(await page.getByRole("radio", { name: /^Otro día/ }).isEnabled(), true);
});

test("sin pan hecho no sale «Lo antes posible», y se pide para más tarde sin tope de panes", async (t) => {
  const api = fakeApi({ stock: { p1: 0, p2: 0, p3: 0 } });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page, "4 p. m.");
  await page.getByText("Ahora mismo no hay pan listo: elige una hora.").waitFor();
  assert.equal(await hourOption(page, "Lo antes posible").count(), 0);
  await fits(page, "horas de hoy");
  await button(page, "Continuar").click();
  await page.getByText("Para hoy a las 4 p. m.").waitFor();
  await addBread(page, "Especial grande", 5);
  await openCart(page);
  await button(page, "Continuar").click();
  await fillCustomer(page);
  await button(page, "Apartar y pagar").click();
  await paying(page);
  const [body] = api.created;
  assert.deepEqual([body.scheduledDate, body.scheduledHour, "asap" in body], [TODAY, 16, false]);
  await page.getByText(/16 de diciembre a las 4 p\. m\./).waitFor();
});

test("una hora llena sale tachada; si el carrito crece y ya no cabe, se avisa y se elige otra", async (t) => {
  const api = fakeApi({ free: { 16: 0, 17: 2 } });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page, "5 p. m.");
  const full = hourOption(page, /^4 p\. m\./);
  assert.equal(await full.isDisabled(), true);
  assert.equal(await full.evaluate((node) => getComputedStyle(node).textDecorationLine), "line-through");
  await button(page, "Continuar").click();
  await addBread(page, "Especial grande", 3);
  await openCart(page);
  await page.getByText("Tu pedido ya no cabe a las 5 p. m. Elige otra hora.").waitFor();
  await fits(page, "carrito que no cabe");
  await button(page, "Continuar").click();
  await heading(page, "¿Para cuándo lo quieres?").waitFor();
  await hourOption(page, "6 p. m.").click();
  await button(page, "Continuar").click();
  await heading(page, "Tu pedido").waitFor();
  assert.equal(await page.getByText(/ya no cabe/).count(), 0);
  assert.equal(JSON.parse(await stored(page, CART_KEY))[0].quantity, 3);
  assert.deepEqual(api.slotsAsked.at(-1).items, [{ productId: "p1", quantity: 3 }]);
});

test("si no cabe en ninguna hora, ofrece otro día o WhatsApp", async (t) => {
  const none = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [8 + i, 0]));
  const page = await phone(t, fakeApi({ free: none, stock: { p1: 0, p2: 0, p3: 0 } }));
  await openShop(page);
  await page.getByRole("radio", { name: /^Hoy/ }).click();
  await page.getByText(/Ya no quedan horas para ese día\./).waitFor();
  const link = new URL(await page.getByRole("link", { name: "Escribir por WhatsApp" }).getAttribute("href"));
  assert.equal(link.hostname, "wa.me");
  await fits(page, "sin horas");
});

test("se acaba el pan al apartar: vuelve al carrito con lo que queda y se puede corregir", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await button(page, "Continuar").click();
  await addBread(page, "Especial grande", 3);
  await openCart(page);
  await button(page, "Continuar").click();
  await fillCustomer(page);
  api.stock.p1 = 1; // Otro cliente se llevó dos.
  await button(page, "Apartar y pagar").click();

  await heading(page, "Tu pedido").waitFor();
  await page.getByText("No alcanza el pan para tu pedido.").waitFor();
  await page.getByText("Queda 1 listo ahora.").waitFor();
  await fits(page, "sin existencias");
  await button(page, "Dejar 1").click();
  await button(page, "Continuar").click();
  await button(page, "Apartar y pagar").click();
  await paying(page);
  assert.equal(api.orders.size, 1);
  assert.equal(api.created.at(-1).items[0].quantity, 1);
});

for (const code of ["PEAK_DAY_STORE", "HOUR_UNAVAILABLE", "HOUR_FULL"]) {
  test(`si el servidor responde ${code}, vuelve a elegir cuándo y dice por qué`, async (t) => {
    const api = fakeApi({ rejectOrder: { code, message: "Elige otra opción para ese día." } });
    const page = await phone(t, api);
    await openShop(page);
    await chooseLater(page, /17 de diciembre/, "5 p. m.");
    await button(page, "Continuar").click();
    await addBread(page, "Tradicional A");
    await openCart(page);
    await button(page, "Continuar").click();
    await fillCustomer(page);
    await button(page, "Apartar y pagar").click();
    await heading(page, "¿Para cuándo lo quieres?").waitFor();
    await page.getByText("Elige otra opción para ese día.").waitFor();
    assert.equal(JSON.parse(await stored(page, CART_KEY)).length, 1);
  });
}

test("recargar mientras paga sigue con el mismo pedido y no crea otro", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await page.reload();
  await paying(page);
  await page.getByText(/Pedido PJ-000001/).waitFor();
  await assertAbout(page, 15 * 60);
  assert.equal(api.created.length, 1);
});

test("cambiar el pedido suelta lo apartado y conserva el carrito", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await button(page, "Cambiar mi pedido").click();
  await heading(page, "Tu pedido").waitFor();
  await button(page, /^Quitar Pan de Jamón Tradicional A/).waitFor();
  assert.deepEqual(api.discarded, ["tok1"]);
  assert.equal(await stored(page, PENDING_KEY), null);
});

test("cambiar el pedido después de recargar también conserva el carrito", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await page.reload();
  await paying(page);
  await button(page, "Cambiar mi pedido").click();
  await heading(page, "¿Para cuándo lo quieres?").waitFor();
  await chooseToday(page);
  await button(page, "Continuar").click();
  await heading(page, "Tu pedido").waitFor();
  assert.equal(await button(page, /^Quitar Pan/).count(), 1);
});

for (const [clock, clockSkewMs] of [
  ["3 horas adelantado", 3 * 3_600_000],
  ["3 horas atrasado", -3 * 3_600_000],
]) {
  test(`con el reloj del teléfono ${clock} el plazo es el del servidor`, async (t) => {
    const api = fakeApi();
    const page = await phone(t, api, { clockSkewMs });
    await openShop(page);
    await chooseToday(page);
    await placeOrder(page);
    await assertAbout(page, 15 * 60);
  });
}

test("al vencer dice «No transfieras» y deja pedir de nuevo con el carrito intacto", async (t) => {
  const api = fakeApi({ ttl: 4 });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await heading(page, "Se acabó el tiempo").waitFor();
  await page.getByText("No transfieras.").waitFor();
  const help = new URL(await page.getByRole("link", { name: /Si ya pagaste/ }).getAttribute("href"));
  assert.equal(help.hostname, "wa.me");
  assert.match(help.searchParams.get("text"), /PJ-000001/);
  assert.equal(await page.getByLabel("Referencia del pago").count(), 0);
  await fits(page, "vencido");

  await button(page, "Hacer otro pedido").click();
  await heading(page, "¿Para cuándo lo quieres?").waitFor();
  await button(page, "Continuar").click();
  await heading(page, "Tu pedido").waitFor();
  assert.equal(await button(page, /^Quitar Pan de Jamón Tradicional A/).count(), 1);
});

test("si vence con la página cerrada, al volver lo dice", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  api.orders.get("tok1").expiresAt = Date.now() - 1_000;
  await page.reload();
  await heading(page, "Se acabó el tiempo").waitFor();
  await page.getByText("No transfieras.").waitFor();
  assert.equal(JSON.parse(await stored(page, CART_KEY)).length, 1);
});

test("si el plazo vence justo al registrar el pago, no lo da por pagado", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  api.orders.get("tok1").expiresAt = Date.now() - 1_000;
  await pay(page);
  await heading(page, "Se acabó el tiempo").waitFor();
});

test("el último minuto se anuncia una sola vez, no cada segundo", async (t) => {
  const api = fakeApi({ ttl: 63 });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await page.evaluate(() => {
    const status = document.querySelector('[role="timer"]').parentElement.querySelector('[role="status"]');
    window.announcements = [];
    new MutationObserver(() => window.announcements.push(status.textContent)).observe(status, { childList: true, characterData: true, subtree: true });
  });
  await page.waitForFunction(() => window.announcements.length > 0);
  await page.waitForTimeout(3_500);
  assert.deepEqual(await page.evaluate(() => window.announcements), ["Queda menos de un minuto para registrar tu pago."]);
  assert.equal(await page.getByRole("timer").getAttribute("aria-live"), "off");
});

test("se paga desde el enlace del pedido, y ese teléfono queda sin carrito ni pedido pendiente", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await page.goto(`${origin}/pan-de-jamon/pedido/tok1`);
  await paying(page);
  await assertAbout(page, 15 * 60);
  await page.getByText("04120000000").waitFor();
  await fits(page, "enlace");
  await pay(page);
  await heading(page, "¡Listo para retirar, Ana!").waitFor();
  assert.equal(api.reported.length, 1);
  assert.equal(api.created.length, 1);
  assert.equal(JSON.parse((await stored(page, CART_KEY)) ?? "[]").length, 0);
  assert.equal(await stored(page, PENDING_KEY), null);
});

test("el enlace de un pedido vencido dice «No transfieras» y no muestra la cuenta", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  api.orders.get("tok1").expiresAt = Date.now() + 5_000;

  const other = await phone(t, api); // El mismo enlace en otro teléfono.
  await other.goto(`${origin}/pan-de-jamon/pedido/tok1`);
  await paying(other);
  await heading(other, "Se acabó el tiempo").waitFor();
  await other.getByText("No transfieras.").waitFor();
  assert.equal(await other.getByText("04120000000").count(), 0);
  await fits(other, "enlace vencido");
});

test("un doble toque en «Apartar y pagar» aparta un solo pedido", async (t) => {
  const api = fakeApi({ delay: 600 });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await button(page, "Continuar").click();
  await addBread(page, "Tradicional A");
  await openCart(page);
  await button(page, "Continuar").click();
  await fillCustomer(page);
  await button(page, "Apartar y pagar").dblclick();
  await paying(page);
  assert.equal(api.created.length, 1);
});

test("un doble toque en «Ya pagué» registra el pago una vez", async (t) => {
  const api = fakeApi({ delay: 600 });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await page.getByLabel("Referencia del pago").fill("123456");
  await choose(page, "banco-emisor", "Banesco");
  await button(page, /^Ya pagué/).dblclick();
  await page.getByText(/fue validado/).waitFor();
  assert.equal(api.reported.length, 1);
});

test("la referencia exige 6 números y el banco antes de registrar el pago", async (t) => {
  const api = fakeApi();
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  const submit = button(page, /^Ya pagué/);
  for (const reference of ["", "12345", "1234 5", "12345a"]) {
    await page.getByLabel("Referencia del pago").fill(reference);
    await submit.click();
    await page.getByText(/solo números, los últimos 6/).waitFor();
    assert.equal(await page.getByText(/Faltan dígitos/).count(), reference ? 1 : 0);
  }
  await page.getByLabel("Referencia del pago").fill("");
  await page.getByLabel("Referencia del pago").pressSequentially("123456789");
  assert.equal(await page.getByLabel("Referencia del pago").inputValue(), "123456", "el séptimo dígito no entra");
  await submit.click();
  await page.getByText("Elige el banco desde el que pagaste.").waitFor();
  assert.equal(api.reported.length, 0);
  await choose(page, "banco-emisor", "Banesco");
  await submit.click();
  await page.getByText(/fue validado/).waitFor();
  assert.equal(api.reported[0].paymentReference, "123456");
});

test("si el pago se registró pero se perdió la respuesta, al recargar no invita a pagar otra vez", async (t) => {
  const api = fakeApi({ loseReportResponse: true });
  const page = await phone(t, api);
  await openShop(page);
  await chooseToday(page);
  await placeOrder(page);
  await pay(page);
  await page.getByText(/no vuelvas a transferir/).waitFor();
  assert.equal(api.orders.get("tok1").paid, true);
  await page.reload();
  // El pago quedó registrado: el carrito se vacía al registrarlo, no al apartar.
  await page.waitForFunction((key) => localStorage.getItem(key) === null, PENDING_KEY);
  await page.waitForTimeout(1_000);
  assert.equal(JSON.parse((await stored(page, CART_KEY)) ?? "[]").length, 0, "el carrito sigue lleno con el pedido ya pagado");
});

// ---------------------------------------------------------------------------
// Retiro ya pagado que pasa a delivery (la-bodega-api spec 209).
// ---------------------------------------------------------------------------

const PAID = {
  token: "tok1",
  code: "PJ-000001",
  body: { mode: "pickup", storeId: "s1", scheduledDate: TODAY, scheduledHour: 16, items: [{ productId: "p1", quantity: 1 }] },
  usd: 20,
  paid: true,
  verifiedAt: 0,
  expiresAt: 0,
};
const paidApi = (overrides = {}) => fakeApi({ upgrades: true, orders: new Map([["tok1", { ...PAID }]]), ...overrides });
const ORDER_URL = `${origin}/pan-de-jamon/pedido/tok1`;
const payingDelivery = (page) => heading(page, "Paga tu delivery").waitFor();

test("«Quiero delivery»: elige zona y dirección, paga el envío y el pedido pasa a delivery", async (t) => {
  const api = paidApi();
  const page = await phone(t, api);
  await page.goto(ORDER_URL);
  await heading(page, "¡Listo para retirar, Ana!").waitFor();
  await button(page, "Quiero delivery").click();
  await button(page, "Continuar al pago").click();
  await page.getByText("Elige tu zona.").waitFor();
  assert.equal(api.confirmed.length, 0);
  await choose(page, "zona-delivery", /Centro/);
  await page.getByLabel("Dirección exacta").fill("Calle 5, casa 10, frente a la plaza");
  await page.getByText("Sale a las 4 p. m., como lo pediste.").waitFor();
  await page.getByText(/no se puede volver a retiro/).waitFor();
  await fits(page, "datos del delivery");
  await button(page, "Continuar al pago").click();
  await payingDelivery(page);
  assert.deepEqual(api.confirmed, [{ zoneId: "z1", address: "Calle 5, casa 10, frente a la plaza" }]);
  await assertAbout(page, 15 * 60);
  await fits(page, "pago del delivery");

  // Sin pagar, el QR de retiro sigue ahí.
  await button(page, "Ver mi QR de retiro").click();
  await page.getByText("K7MP-4QXD").waitFor();
  await button(page, "Continuar con el pago").click();
  await payingDelivery(page);

  await pay(page);
  await heading(page, "Tu pedido va por delivery").waitFor();
  assert.equal(await page.getByText("K7MP-4QXD").count(), 0);
  assert.equal(api.deliveryPayments.length, 1);
  assert.equal(api.reported.length, 0, "no es el pago del pan");
});

test("con ?delivery=1 abre directo, con lo que dejó el personal; si su hora pasó, elige otra", async (t) => {
  const api = paidApi({ keepsHour: false, preset: { zoneId: "z1", address: "Av. Bolívar, edificio Sol" } });
  const page = await phone(t, api);
  await page.goto(`${ORDER_URL}?delivery=1`);
  await heading(page, "Te lo llevamos").waitFor();
  assert.equal(await page.getByLabel("Dirección exacta").inputValue(), "Av. Bolívar, edificio Sol");
  await button(page, "Continuar al pago").click();
  await page.getByText("Elige a qué hora te lo llevamos.").waitFor();
  assert.equal(await hourOption(page, /5 p\. m\./).isDisabled(), true);
  await hourOption(page, "6 p. m.").click();
  await button(page, "Continuar al pago").click();
  await payingDelivery(page);
  assert.equal(api.confirmed[0].scheduledHour, 18);
  await button(page, "Cambiar los datos del envío").click();
  await heading(page, "Te lo llevamos").waitFor();
});

test("si vence el pago del delivery, lo dice y el pedido sigue siendo de retiro", async (t) => {
  const api = paidApi({ deliveryTtl: 2, preset: { zoneId: "z1", address: "Av. Bolívar, edificio Sol" } });
  const page = await phone(t, api);
  await page.goto(`${ORDER_URL}?delivery=1`);
  await button(page, "Continuar al pago").click();
  await payingDelivery(page);
  await page.getByText(/Se acabó el tiempo para pagar\. No transfieras/).waitFor();
  await button(page, "Volver").click();
  await page.getByText("K7MP-4QXD").waitFor();
});

test("si ya no se puede llevar, el enlace del delivery lo dice y muestra el QR", async (t) => {
  const page = await phone(t, paidApi({ upgrades: false }));
  await page.goto(`${ORDER_URL}?delivery=1`);
  await page.getByText(/Ya no podemos llevarte este pedido/).waitFor();
  await page.getByText("K7MP-4QXD").waitFor();
});
