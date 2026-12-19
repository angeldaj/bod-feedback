import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.MI_CLUB_TEST_ORIGIN ?? "http://localhost:3200";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 844 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${origin}/club-mock/raspadito`);
  await page.locator(".rasp-collection").waitFor();

  // Long prize names and stock counts must fit in every supported layout.
  for (const width of [320, 360, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => {
      const viewport = document.documentElement.clientWidth;
      return [...document.querySelectorAll(".view-rasp, .rasp-side, .rasp-side *")]
        .filter((element) => {
          if (element.closest(".rasp-stamp")) return false; // Decorative gleam is clipped by its face.
          const rect = element.getBoundingClientRect();
          return rect.left < -1 || rect.right > viewport + 1;
        })
        .map((element) => element.className);
    });
    assert.deepEqual(overflow, [], `Overflow at ${width}px`);
    assert.equal(await page.locator(".rasp-collection .rasp-stamp.on").count(), 3);
  }

  await page.setViewportSize({ width: 375, height: 844 });
  for (const [code, count] of [["K4WZT", 4], ["R3NVD", 5]]) {
    await page.locator("#rasp-code").fill(code);
    await page.getByRole("button", { name: "Activar", exact: true }).click();
    await page.getByRole("button", { name: "Descubrir todo", exact: true }).click();
    await page.locator(".rasp-result").waitFor();
    assert.equal(await page.locator(".rasp-collection .rasp-stamp.on").count(), count);
    assert.equal(await page.locator(".rasp-collection .rasp-stamp.is-new").count(), 1);
    if (count === 4) {
      assert.match(await page.locator(".rasp-collection-status").innerText(), /Un ticket más/);
      await page.locator(".rasp-collection").scrollIntoViewIfNeeded();
      await page.screenshot({ path: "artifacts/ticket-gold-mobile.png", fullPage: true });
      await page.getByRole("button", { name: "Otro ticket", exact: true }).click();
    }
  }
  await page.locator(".rasp-collection.is-complete").waitFor();
  assert.match(await page.locator(".rasp-collection-status").innerText(), /Colección completa/);
  assert.match(await page.locator(".rasp-draw").innerText(), /Tienes 1 participación/);
  await page.screenshot({ path: "artifacts/ticket-gold-complete.png", fullPage: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(await page.locator(".rasp-stamp-shine").first().evaluate((el) => getComputedStyle(el).animationName), "none");
  assert.equal(await page.locator(".rasp-stamp-spark").first().evaluate((el) => getComputedStyle(el).animationName), "none");
  await page.getByRole("button", { name: "Otro ticket", exact: true }).click();
  assert.equal(await page.locator(".rasp-collection .rasp-stamp.on").count(), 0);
  assert.equal(await page.locator(".rasp-collection.is-complete").count(), 0);
  assert.deepEqual(errors, []);
  console.log("PASS: responsive collection and prizes at 320–1440px; gold activation; fifth-ticket celebration; next collection; reduced motion.");
} finally {
  await browser.close();
}
