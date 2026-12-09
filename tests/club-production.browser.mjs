import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
const origin = process.env.MI_CLUB_TEST_ORIGIN ?? "http://localhost:4417";
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto(`${origin}/club-mock`);
  await page.locator(".quiet-bento").waitFor();
  await page.waitForTimeout(900);
  assert.equal(
    await page.locator('.club-backdrop[data-paused="false"]').count(),
    1,
  );
  const light = page.locator(".club-light").first();
  const before = await light.evaluate((el) => getComputedStyle(el).transform);
  await page.waitForTimeout(500);
  assert.notEqual(
    await light.evaluate((el) => getComputedStyle(el).transform),
    before,
  );
  assert.equal(
    await page
      .locator(".club-bento-photo")
      .evaluateAll(
        (images) =>
          images.filter((i) => i.complete && i.naturalWidth > 0).length,
      ),
    3,
  );
  await page.getByRole("button", { name: "Abrir preferencias" }).click();
  await page.getByLabel("Ambiente animado", { exact: false }).uncheck();
  assert.equal(
    await page.locator('.club-backdrop[data-paused="true"]').count(),
    1,
  );
  await page.getByRole("button", { name: "Cerrar preferencias" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of [
    "",
    "/minijuegos",
    "/canjear",
    "/wallet",
    "/raspadito",
  ]) {
    await page.goto(`${origin}/club-mock${route}`);
    await page.locator(".studio-dock").waitFor();
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${route}/${width}: no overflow`,
      );
    }
  }
  await page.goto(`${origin}/club-mock/minijuegos`);
  assert.equal(await page.locator(".quiet-game-art img").count(), 4);
  await page.goto(`${origin}/feedback/qr`);
  await page.getByRole("button", { name: "Imprimir flyer" }).waitFor();
  await page
    .locator(".lb-qr-poster")
    .screenshot({
      path:
        process.env.CLUB_QR_SCREENSHOT ?? join(tmpdir(), "club-quejas-qr.png"),
    });
  await page.emulateMedia({ media: "print" });
  assert.equal(
    await page.getByRole("button", { name: "Imprimir flyer" }).isVisible(),
    false,
  );
  assert.ok(await page.locator(".lb-qr-poster").isVisible());
  assert.deepEqual(errors, []);
  console.log(
    "PASS: visible animated backdrop, pause, reduced motion, real photos, responsive club routes, printable complaints QR",
  );
} finally {
  await browser.close();
}
