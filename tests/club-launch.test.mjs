import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const port = 3198;
const origin = process.env.CLUB_TEST_ORIGIN ?? `http://127.0.0.1:${port}`;
let server;
let browser;

before(async () => {
  if (!process.env.CLUB_TEST_ORIGIN) {
    server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        stdio: "ignore",
      },
    );
    const deadline = Date.now() + 120_000;
    while (Date.now() < deadline) {
      try {
        const response = await fetch(origin);
        if (response.ok) break;
      } catch {}
      if (server.exitCode !== null)
        throw new Error(`Next dev server exited with ${server.exitCode}`);
      await delay(500);
    }
  }
  browser = await chromium.launch({
    headless: true,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
});

after(async () => {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await delay(500);
  }
});

test("el QR abre registro y el socio gira una sola vez su premio exclusivo", async () => {
  const qr = await browser.newPage();
  await qr.goto(`${origin}/bodega-club?registro=1`);
  await qr.getByRole("dialog").waitFor();
  await qr.close();
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let calls = 0;
  const spinKeys = [];
  let refreshes = 0;
  const member = {
    id: "launch-member",
    nationality: "V",
    ci: 12345678,
    name: "Ana Pérez",
    email: "ana@example.com",
    whatsapp: null,
    username: null,
    birthday: null,
    homeBranchId: null,
    preferences: [],
    acceptsMarketing: false,
    memberNo: "BC-001",
    referralCode: "ABCDEF123456",
    profileCompletionPoints: 10,
    createdAt: "2026-12-11T00:00:00Z",
    state: { balance: 0, lifetime: 0, tierName: null },
  };
  const voucher = {
    id: "launch-voucher",
    title: "Cachito del lanzamiento",
    kind: "product",
    origin: "grant",
    grantReason: "segment",
    valueLabel: "Gratis",
    category: null,
    code: "LN-QA",
    qrValue: "LBVCH:LN-QA",
    status: "active",
    expiresAt: "2027-01-01T00:00:00Z",
    usedAt: null,
    usedAtBranch: null,
    note: null,
  };
  let launch = {
    title: "Los 100 Primeros",
    winningTemplateId: null,
    entry: {
      position: 21,
      tier: "launch_wheel",
      spinStatus: "pending",
      prizeLabel: "Tirada exclusiva",
      spinPrizeLabel: null,
    },
    prizes: [1, 2, 3, 4, 5].map((i) => ({
      templateId: "p" + i,
      label: "Producto " + i,
    })),
    voucher: null,
  };
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("bodega-club-refresh-token", "test-refresh");
      sessionStorage.setItem("seeded", "1");
    }
  });
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = [];
    if (route.request().headers().authorization === 'Bearer access-1' && ['/card','/rewards','/timeline','/spins'].some(suffix => path.endsWith('/loyalty/me'+suffix))) return route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({message:'Token vencido'})});

    if (path.endsWith("/loyalty/auth/refresh"))
      { refreshes++; await delay(75); body = { accessToken: `access-${refreshes}`, refreshToken: `refresh-${refreshes}` }; }
    if (path.endsWith("/loyalty/auth/login"))
      body = { accessToken: "login-access", refreshToken: "login-refresh" };
    if (path.endsWith("/loyalty/me")) body = member;
    if (path.endsWith("/loyalty/me/card"))
      body = {
        memberNo: "BC-001",
        holderName: member.name,
        qrValue: "test-qr",
        balance: 0,
        lifetime: 0,
        visits: 0,
        memberSince: member.createdAt,
        tier: null,
        nextTier: null,
        designId: "clasica",
      };
    if (path.endsWith("/loyalty/me/rewards"))
      body = { available: 0, rewards: [] };
    if (path.endsWith("/loyalty/me/timeline"))
      body = {
        balance: 0,
        lifetime: 0,
        movements: [],
        purchases: [],
        events: [],
      };
    if (path.endsWith("/loyalty/me/spins"))
      body = { available: 0, wheel: null, history: [] };
    if (path.endsWith("/loyalty/me/launch-campaign")) body = launch;
    if (path.endsWith("/loyalty/me/launch-campaign/spin")) {
      calls++;
      spinKeys.push(route.request().headers()["idempotency-key"]);
      if (calls === 1) {
        return route.fulfill({ status: 503, json: { message: "Intenta otra vez." } });
      }
      launch = {
        ...launch,
        winningTemplateId: "p2",
        entry: {
          ...launch.entry,
          spinStatus: "spun",
          spinPrizeLabel: voucher.title,
        },
        voucher,
      };
      body = launch;
    }
    if (path.endsWith("/loyalty/me/vouchers"))
      body = launch.voucher ? [voucher] : [];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
  const dialog = page.getByRole("dialog", { name: launch.title });
  await page.goto(`${origin}/mi-club/wallet`);
  await dialog.getByRole("button", { name: "Más tarde" }).click();
  await page.getByRole("navigation", { name: "Secciones de Mi Club" }).getByRole("link", { name: "Minijuegos" }).click();
  await page.waitForURL("**/mi-club/minijuegos");
  assert.equal(await dialog.count(), 0);
  assert.equal(calls, 0);
  assert.equal(refreshes, 2, "startup refresh + one shared refresh for concurrent 401s");
  await page.reload();
  const spin = dialog.getByRole("button", { name: "Girar mi premio de lanzamiento" });
  await spin.click();
  await dialog.getByRole("alert").getByText("Intenta otra vez.").waitFor();
  await spin.click();
  await dialog.getByText("Tu premio: Cachito del lanzamiento", { exact: true }).waitFor();
  assert.ok(spinKeys[0]);
  assert.deepEqual(spinKeys, [spinKeys[0], spinKeys[0]]);
  await dialog.getByRole("link", { name: "Ver en mi Wallet" }).click();
  await page.waitForURL("**/mi-club/wallet");
  await page.goto(`${origin}/mi-club/ruleta`);
  await page.getByRole("region", { name: "Tu premio de lanzamiento" }).getByText("Tu premio: Cachito del lanzamiento").waitFor();
  assert.equal(await dialog.count(), 0);
  launch = { ...launch, entry: { ...launch.entry, position: 20, tier: "top_voucher", spinStatus: "not_applicable" } };
  await page.reload();
  await page.getByText("Puesto #20 de 100").waitFor();
  assert.equal(await dialog.count(), 0);
  await page.evaluate(() => localStorage.removeItem("bodega-club-refresh-token"));
  launch = { ...launch, voucher: null, winningTemplateId: null, entry: { ...launch.entry, position: 100, tier: "launch_wheel", spinStatus: "pending", spinPrizeLabel: null } };
  await page.goto(`${origin}/login`);
  await page.locator("#login-identifier").fill(member.email);
  await page.locator("#login-password").fill("club-test-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await dialog.getByText("Puesto #100 de 100").waitFor();
  assert.equal(calls, 2);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  assert.deepEqual(errors, []);
  await page.close();
});
