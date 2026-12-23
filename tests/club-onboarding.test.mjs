import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const port = 3197;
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

test("registro reducido valida contraseña y envía el código de referido automáticamente", async () => {
  const page = await browser.newPage();
  let registrationBody;
  await page.route(
    "https://app.bod-service.cloud/api/loyalty/register",
    async (route) => {
      registrationBody = route.request().postDataJSON();
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          accessToken: "access",
          refreshToken: "refresh",
          welcomeBonus: 50,
          member: {
            id: "member-1",
            nationality: "V",
            ci: 12345678,
            name: null,
            whatsapp: null,
            referralCode: "A1B2C3D4E5F6",
            profileCompletionPoints: 10,
            email: "ana@example.com",
            username: "ana.prueba",
            birthday: null,
            homeBranchId: null,
            preferences: [],
            acceptsMarketing: false,
            notifyWhatsapp: true,
            notifyEmail: false,
            notifyOffers: true,
            memberNo: "BC-001",
            createdAt: new Date().toISOString(),
            state: { balance: 50, lifetime: 50, tierName: null },
          },
        }),
      });
    },
  );

  await page.goto(`${origin}/bodega-club?ref=ABCDEF123456`);
  await page.getByRole("dialog").waitFor();
  assert.equal(
    await page.getByLabel("Nombre y apellido", { exact: true }).count(),
    1,
  );
  assert.equal(await page.getByLabel("Apellido", { exact: true }).count(), 0);
  assert.equal(await page.getByLabel("Teléfono", { exact: true }).count(), 1);
  assert.equal(await page.getByLabel("Cumpleaños, opcional").count(), 0);
  assert.equal(await page.getByLabel("Correo").count(), 0);
  assert.equal(await page.getByLabel("Usuario").count(), 1);
  assert.equal(await page.getByLabel("Confirmar contraseña").count(), 1);

  await page
    .getByLabel("Nombre y apellido", { exact: true })
    .fill("  Ana Pérez  ");
  await page.getByLabel("Cédula").fill("12345678");
  await page.getByLabel("Usuario").fill("ana.prueba");
  await page.getByLabel("Teléfono", { exact: true }).fill("+58 412 123 4567");
  assert.equal(await page.getByLabel("Teléfono", { exact: true }).inputValue(), "4121234567");
  await page.getByLabel("Contraseña", { exact: true }).fill("secreto123");
  await page.getByLabel("Confirmar contraseña").fill("otra-clave");
  await page.getByRole("button", { name: "Crear mi membresía" }).click();
  await page.getByText("Las contraseñas no coinciden.").waitFor();
  assert.equal(registrationBody, undefined);
  await page.getByLabel("Confirmar contraseña").fill("secreto123");
  await page.getByLabel("Teléfono", { exact: true }).fill("412123");
  await page.getByRole("button", { name: "Crear mi membresía" }).click();
  await page.getByText("Escribe los 10 dígitos de tu teléfono, sin el 0 inicial.").waitFor();
  assert.equal(registrationBody, undefined);
  await page.getByLabel("Teléfono", { exact: true }).fill("04121234567");
  await page.getByRole("button", { name: "Crear mi membresía" }).click();
  await page.getByText("Registro completado").waitFor();

  assert.deepEqual(registrationBody, {
    name: "Ana Pérez",
    nationality: "V",
    ci: 12345678,
    password: "secreto123",
    username: "ana.prueba",
    whatsapp: "+584121234567",
    referralCode: "ABCDEF123456",
  });
  await page.close();
});

test("el registro exige el nombre y teléfono sin pedir cumpleaños", async () => {
  const page = await browser.newPage();
  let requests = 0;
  await page.route("**/api/loyalty/register", (route) => {
    requests++;
    return route.abort();
  });
  await page.goto(`${origin}/bodega-club?ref=ABCDEF123456`);
  await page.getByRole("dialog").waitFor();
  await page.getByLabel("Nombre y apellido", { exact: true }).fill("   ");
  await page.getByRole("button", { name: "Crear mi membresía" }).click();
  await page
    .getByText("Escribe tu nombre y apellido.", { exact: true })
    .waitFor();
  assert.equal(
    await page
      .getByLabel("Nombre y apellido", { exact: true })
      .getAttribute("aria-invalid"),
    "true",
  );
  assert.equal(await page.getByLabel("Teléfono", { exact: true }).count(), 1);
  assert.equal(requests, 0);
  await page.close();
});

test("el perfil mantiene +58 fijo y guarda el móvil en formato internacional", async () => {
  const page = await browser.newPage({ viewport: { width: 375, height: 900 } });
  let savedProfile;
  const member = {
    id: "member-phone",
    nationality: "V",
    ci: 12345678,
    name: "Ana Pérez",
    whatsapp: "+584141234567",
    email: null,
    username: "ana.perez",
    birthday: null,
    homeBranchId: null,
    preferences: [],
    acceptsMarketing: false,
    memberNo: "BC-001",
    referralCode: "ABCDEF123456",
    profileCompletionPoints: 10,
    createdAt: "2026-01-01T00:00:00Z",
    state: { balance: 50, lifetime: 50, tierName: null },
  };
  await page.addInitScript(() =>
    localStorage.setItem("bodega-club-refresh-token", "test-refresh"),
  );
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body = [];
    if (path.endsWith("/loyalty/auth/refresh"))
      body = { accessToken: "access", refreshToken: "refresh" };
    if (path.endsWith("/loyalty/me")) {
      if (route.request().method() === "PATCH") {
        savedProfile = route.request().postDataJSON();
        Object.assign(member, savedProfile);
      }
      body = member;
    }
    if (path.endsWith("/loyalty/me/card"))
      body = {
        memberNo: "BC-001",
        holderName: member.name,
        qrValue: "test-qr",
        balance: 50,
        lifetime: 50,
        visits: 0,
        memberSince: member.createdAt,
        tier: { rank: 0, name: "Cobre", skin: "cobre", minLifetimePoints: 0, perk: null },
        nextTier: null,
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
    if (path.endsWith("/loyalty/me/launch-campaign"))
      body = { title: "Lanzamiento", entry: null, prizes: [], voucher: null, winningTemplateId: null };
    if (path.endsWith("/loyalty/me/spins"))
      body = { available: 0, wheel: null, history: [] };
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(body),
    });
  });
  await page.goto(`${origin}/mi-club/perfil`);
  const phone = page.getByLabel("WhatsApp", { exact: true });
  await phone.waitFor();
  assert.equal(await phone.inputValue(), "414 123 4567");
  assert.equal(await page.locator(".profile-phone-prefix").innerText(), "+58");
  await phone.fill("424");
  await page
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await page
    .getByText(
      "Escribe un número venezolano de 10 dígitos. Ejemplo: 424 123 4567.",
      { exact: true },
    )
    .waitFor();
  assert.equal(savedProfile, undefined);
  await phone.fill("+58 424 123 4567");
  assert.equal(await phone.inputValue(), "424 123 4567");
  await page
    .getByRole("button", { name: "Guardar cambios", exact: true })
    .click();
  await page.getByRole("button", { name: "Guardado", exact: true }).waitFor();
  assert.equal(savedProfile.whatsapp, "+584241234567");
  assert.equal(Object.hasOwn(savedProfile, "email"), false);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.close();
});


test("el QR de quejas permite volver al inicio y abrir el Club", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(`${origin}/feedback?tab=urgente`);
  await page.getByRole("link", { name: "Volver al inicio" }).click();
  await page.waitForURL(`${origin}/`);
  await page.getByRole("button", { name: "Abrir menú de navegación" }).click();
  await page.getByRole("button", { name: "Ir a Bodega Club", exact: true }).click();
  await page.waitForURL(`${origin}/bodega-club`);
  await page.getByRole("button", { name: "Únete al club", exact: true }).first().click();
  await page.getByRole("dialog").waitFor();
  assert.equal(await page.getByLabel("Correo", { exact: true }).count(), 0);
  await page.close();
});
