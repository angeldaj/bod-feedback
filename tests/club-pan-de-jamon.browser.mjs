import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.MI_CLUB_TEST_ORIGIN ?? "http://127.0.0.1:3199";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
const contact = "584241112233";
const day = 86_400_000;

async function accountPage(scenario = "active") {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    localStorage.setItem("bodega-club-refresh-token", "test-session"),
  );
  let release;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  const member = {
    id: "launch-member",
    nationality: "V",
    ci: 12345678,
    name: "Ana Pérez",
    whatsapp: null,
    email: "ana@example.com",
    username: "ana.perez",
    birthday: null,
    homeBranchId: null,
    preferences: [],
    acceptsMarketing: false,
    memberNo: "BC-0777",
    referralCode: "ABCDEF123456",
    profileCompletionPoints: 10,
    createdAt: "2026-01-01T00:00:00Z",
    state: { balance: 50, lifetime: 50, tierName: null },
  };
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = [],
      status = 200;
    if (path.endsWith("/loyalty/auth/refresh"))
      body = { accessToken: "access", refreshToken: "refresh" };
    if (path.endsWith("/loyalty/me")) body = member;
    if (path.endsWith("/loyalty/me/card"))
      body = {
        memberNo: member.memberNo,
        holderName: member.name,
        qrValue: "test-card",
        balance: 50,
        lifetime: 50,
        visits: 2,
        memberSince: member.createdAt,
        tier: {
          rank: 0,
          name: "Cobre",
          skin: "cobre",
          minLifetimePoints: 0,
          perk: null,
        },
        nextTier: {
          rank: 1,
          name: "Plata",
          skin: "plata",
          minLifetimePoints: 400,
          perk: null,
          pointsToGo: 350,
          progressPct: 12.5,
          unlocksDesign: null,
        },
        designId: "clasica",
      };
    if (path.endsWith("/loyalty/me/rewards"))
      body = { available: 50, rewards: [] };
    if (path.endsWith("/loyalty/me/timeline"))
      body = {
        balance: 50,
        lifetime: 50,
        movements: [],
        purchases: [],
        events: [],
      };
    if (path.endsWith("/loyalty/me/spins"))
      body = { available: 0, wheel: null, history: [] };
    if (path.endsWith("/loyalty/me/launch-campaign"))
      body = { title: "Lanzamiento", entry: null, prizes: [], voucher: null, winningTemplateId: null };
    if (path.endsWith("/storefront/stores"))
      body = [
        {
          id: "store-1",
          name: "Sucursal de prueba",
          address: "Dirección de prueba",
          whatsapp: contact,
          deliveryEnabled: true,
          pickupEnabled: true,
        },
      ];
    if (path.endsWith("/loyalty/me/tickets/promo")) {
      if (scenario === "loading") await pending;
      if (scenario === "unavailable") {
        status = 503;
        body = { message: "No disponible" };
      } else
        body = {
          endsAt: new Date(
            Date.now() + (scenario === "ended" ? -day : 7 * day),
          ).toISOString(),
          drawAt: new Date(Date.now() + 6 * day).toISOString(),
          collection: { current: 3, required: 8 },
          drawEntries: 3,
          attemptsLeft: 5,
          lockedUntil: null,
          stock: [],
        };
    }
    await route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
  return { page, errors, release };
}

try {
  const { page, errors } = await accountPage();
  try {
    await page.goto(`${origin}/mi-club`, { waitUntil: "networkidle" });
    await page
      .getByRole("heading", {
        name: "Diciembre sabe a pan de jamón.",
        exact: true,
      })
      .waitFor();
    await page.waitForFunction(
      (phone) =>
        document
          .querySelector(".ham-action-buy")
          ?.getAttribute("href")
          ?.startsWith(`https://wa.me/${phone}?`),
      contact,
    );
    const purchase = page.getByRole("link", {
      name: "Pedir por WhatsApp",
      exact: true,
    });
    const purchaseUrl = new URL(await purchase.getAttribute("href"));
    assert(purchaseUrl.searchParams.get("text").includes("pan de jamón"));
    assert.equal(await purchase.getAttribute("target"), "_blank");
    assert.equal(
      await page.locator(".ham-collection progress").getAttribute("value"),
      "3",
    );
    assert.equal(
      await page.locator(".ham-collection progress").getAttribute("max"),
      "8",
    );
    await page
      .getByText("Con 8 tickets activados, participas en el sorteo final de 5 increíbles premios.", {
        exact: true,
      })
      .waitFor();

    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
      await page.evaluate(() => window.scrollTo(0, 0));
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        ),
        false,
        `overflow at ${width}`,
      );
      assert.equal(await purchase.isVisible(), true);
      assert(
        (await purchase.boundingBox()).y < (width < 768 ? 700 : 850),
        `purchase visible at ${width}`,
      );
      const photos = await page
        .locator(".ham-hero img,.ham-ticket img")
        .evaluateAll((images) =>
          images.every((image) => image.complete && image.naturalWidth > 0),
        );
      assert.equal(photos, true, `both supplied photos loaded at ${width}`);
    }

    await page
      .getByRole("button", { name: "Mostrar en caja", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Cerrar modo caja", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Ver reverso", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Ver frente", exact: true })
      .waitFor();
    await page
      .getByRole("link", { name: "Activar raspadito", exact: true })
      .first()
      .click();
    await page.waitForURL("**/mi-club/raspadito");
    await page
      .getByRole("heading", { name: "Raspadito de Navidad", exact: true })
      .waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }

  for (const scenario of ["loading", "unavailable", "ended"]) {
    const { page, errors, release } = await accountPage(scenario);
    try {
      await page.goto(`${origin}/mi-club`, { waitUntil: "domcontentloaded" });
      await page.locator(".ham-hero").waitFor();
      if (scenario === "loading") {
        await page
          .getByRole("status")
          .filter({ hasText: "Consultando tus activaciones" })
          .waitFor();
        release();
        await page.locator(".ham-collection progress").waitFor();
      } else if (scenario === "unavailable") {
        await page
          .getByText("La activación no está disponible por ahora.", {
            exact: false,
          })
          .waitFor();
        assert.equal(await page.locator(".ham-collection").count(), 0);
        assert.equal(
          await page
            .getByRole("link", { name: "Activar raspadito", exact: true })
            .count(),
          0,
        );
      } else {
        await page
          .getByRole("heading", {
            name: "La temporada de raspaditos terminó.",
            exact: true,
          })
          .waitFor();
        assert.equal(await page.locator(".ham-collection").count(), 0);
        assert.equal(
          await page
            .getByRole("link", { name: "Ver mis premios", exact: true })
            .first()
            .getAttribute("href"),
          "/mi-club/wallet",
        );
      }
      assert.deepEqual(errors, []);
    } finally {
      release();
      await page.close();
    }
  }
  console.log(
    "PASS: launch photography, configured WhatsApp, live collection, responsive actions, card access, scratch navigation and loading/unavailable/ended states",
  );
} finally {
  await browser.close();
}
