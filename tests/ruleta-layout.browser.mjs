// MI_CLUB_TEST_ORIGIN=http://localhost:3000 PLAYWRIGHT_CHANNEL=msedge node tests/ruleta-layout.browser.mjs
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.MI_CLUB_TEST_ORIGIN ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const errors = [];

async function assertVisibleGame(page, action) {
  await page.evaluate(() => window.scrollTo(0, 0));
  const geometry = await page.evaluate((selector) => {
    const box = (s) => {
      const { top, bottom, width } = document.querySelector(s).getBoundingClientRect();
      return { top, bottom, width };
    };
    return {
      info: box(".ruleta-earn"),
      wheel: box(".wheel"),
      action: box(selector),
      dock: box(".studio-dock"),
      overflow: document.documentElement.scrollWidth > innerWidth,
      scroll: scrollY,
    };
  }, action);
  assert.equal(geometry.scroll, 0);
  assert.equal(geometry.overflow, false);
  assert.ok(geometry.info.top >= 0, "Purchase progress stays on screen");
  assert.ok(geometry.wheel.top >= geometry.info.bottom, "Wheel follows the summary");
  assert.ok(geometry.wheel.bottom <= geometry.dock.top, "Dock does not cover the wheel");
  assert.ok(geometry.action.bottom <= geometry.dock.top, "Primary action stays above the dock");
}

try {
  for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 844], [430, 932]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${origin}/club-mock/ruleta`);
    await page.locator(".spin-btn").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await assertVisibleGame(page, ".spin-btn");

    // Consuming both demo spins, then revisiting, reproduces the idle state in the report.
    for (let i = 0; i < 2; i++) {
      await page.locator(".spin-btn").click();
      await page.locator(".prize h2").waitFor();
      await page.locator('.spin-btn[data-busy="true"]').waitFor({ state: "detached" });
    }
    await page.locator('.studio-dock a[href="/club-mock/minijuegos"]').click();
    await page.locator('a[href="/club-mock/ruleta"]').first().click();
    await page.locator(".spin-empty").waitFor();
    await assertVisibleGame(page, ".spin-empty");

    await page.locator(".ruleta-buy-btn").click();
    await page.getByRole("button", { name: "Cancelar", exact: true }).click();
    await assertVisibleGame(page, ".spin-empty");
    await page.locator(".ruleta-buy-btn").click();
    await page.getByRole("button", { name: /Confirmar compra/ }).click();
    await page.getByRole("status").filter({ hasText: "Tirada comprada" }).waitFor();
    await page.locator(".spin-btn").waitFor();
    assert.equal(await page.locator(".spin-count").textContent(), "1");
    await page.close();
    console.log(`Ruleta: ${width} × ${height} passed (available, empty, purchase).`);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
