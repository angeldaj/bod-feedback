// Run against a built server: MI_CLUB_TEST_ORIGIN=http://127.0.0.1:4401 node tests/mi-club-essential.browser.mjs
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.MI_CLUB_TEST_ORIGIN ?? "http://127.0.0.1:4401";
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));

try {
  await page.goto(`${origin}/mi-club`);
  await page.waitForURL(/\/login/);
  await page.goto(`${origin}/club-mock`);
  await page.locator(".quiet-bento").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  assert.deepEqual(await page.locator(".dock-title").allTextContents(), [
    "Inicio",
    "Wallet",
    "Canjear",
    "Minijuegos",
    "Actividad",
    "Perfil",
  ]);
  assert.equal(await page.locator(".quiet-instagram .ig-card").count(), 6);
  assert.equal(await page.locator(".quiet-news[open]").count(), 0);
  const art = () =>
    page
      .locator(".bento-art-depth")
      .first()
      .evaluate(
        (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m42,
      );
  await page
    .locator(".quiet-bento")
    .evaluate((el) =>
      window.scrollTo({
        top: scrollY + el.getBoundingClientRect().top - 110,
        behavior: "instant",
      }),
    );
  await page.waitForTimeout(200);
  const before = await art();
  await page.evaluate(() => window.scrollBy({ top: 100, behavior: "instant" }));
  await page.waitForTimeout(200);
  assert.ok(
    Math.abs((await art()) - before) >= 10,
    "The mobile scroll parallax must be noticeably stronger than the artifact's original effect",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const theme of ["day", "night"]) {
    if (theme === "night") {
      await page.getByRole("button", { name: "Abrir preferencias" }).click();
      await page.getByLabel("Modo oscuro", { exact: false }).check();
      await page.getByRole("button", { name: "Cerrar preferencias" }).click();
    }
    for (const width of [320, 375, 390, 430, 768, 1440]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${theme}/${width} has no overflow`,
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".quiet-level-tile").click();
    await page.getByRole("dialog", { name: "Nivel Plata" }).waitFor();
    await page
      .getByRole("progressbar", { name: "Progreso hacia Oro" })
      .waitFor();
    await page.getByRole("button", { name: "Cerrar nivel" }).click();
  }
  assert.equal(
    await page
      .locator(".bento-art-depth")
      .first()
      .evaluate((el) => getComputedStyle(el).transform),
    "none",
  );
  await page.getByRole("button", { name: "Ver reverso", exact: true }).click();
  await page.getByRole("button", { name: "Ver frente", exact: true }).waitFor();
  await page
    .getByRole("button", { name: "Mostrar en caja", exact: true })
    .click();
  await page.getByRole("button", { name: "Cerrar modo caja" }).click();
  await page
    .getByRole("button", { name: "Cambiar diseño", exact: true })
    .click();
  await page.getByRole("button", { name: "Diseño siguiente" }).click();
  await page.getByRole("button", { name: "Cerrar galería" }).click();
  await page.locator(".quiet-news summary").click();
  await page.locator(".quiet-news .social-card").first().waitFor();
  await page.locator(".quiet-news summary").click();
  await page.locator(".quiet-wallet-link").click();
  await page.waitForURL(/\/club-mock\/wallet/);
  await page
    .locator(".vch")
    .first()
    .click({ position: { x: 70, y: 20 } });
  await page.locator(".ticket .qr svg").waitFor();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await page.locator('.studio-dock a[href="/club-mock/canjear"]').click();
  await page
    .getByRole("button", { name: "Canjear", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: /^Confirmar .* pts/ }).click();
  await page.waitForTimeout(1200);
  await page.locator('.studio-dock a[href="/club-mock/minijuegos"]').click();
  await page.getByRole("heading", { name: "La suerte se sienta a tu mesa." }).waitFor();
  await page.getByRole("link", { name: /Palabra del día Cinco letras/ }).click();
  await page.locator(".pw-kb").waitFor();
  for (const letter of "AREPA")
    await page
      .locator(".pw-kb")
      .getByRole("button", { name: letter, exact: true })
      .click();
  await page.getByRole("button", { name: "Enviar intento" }).click();
  await page.goto(`${origin}/club-mock/raspadito`);
  await page.locator("#rasp-code").fill("W9GSU");
  await page.getByRole("button", { name: "Activar", exact: true }).click();
  await page.getByRole("button", { name: "Descubrir todo" }).click();
  assert.deepEqual(errors, []);
  console.log(
    "Mi Club Esencial: auth boundary, strong mobile parallax, six widths, themes, disclosures, card, voucher, redemption and games passed.",
  );
} finally {
  await browser.close();
}
