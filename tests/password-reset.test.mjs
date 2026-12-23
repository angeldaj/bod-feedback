import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const port = 3196;
const origin = process.env.CLUB_TEST_ORIGIN ?? `http://127.0.0.1:${port}`;
const authApi = "https://app.bod-service.cloud/api/loyalty/auth";
const api = `${authApi}/password-reset`;
let server;
let browser;

before(async () => {
  if (!process.env.CLUB_TEST_ORIGIN) {
    server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", String(port)], { stdio: "ignore" });
    const deadline = Date.now() + 120_000;
    let ready = false;
    while (Date.now() < deadline) {
      try { if ((await fetch(`${origin}/login`)).ok) { ready = true; break; } } catch {}
      if (server.exitCode !== null) throw new Error(`Next exited with ${server.exitCode}`);
      await delay(500);
    }
    assert.ok(ready, "Next server did not become ready");
  }
  browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
});
after(async () => {
  await browser?.close();
  if (server && server.exitCode === null) server.kill("SIGTERM");
});

async function openPage(t, path) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  t.after(() => page.close());
  // Nunca se envían solicitudes reales de recuperación durante las pruebas.
  await page.route("**/api/loyalty/**", route => route.abort());
  await page.goto(`${origin}${path}`);
  return page;
}

async function fillPasswords(page, password = "nueva-clave-123", confirmation = password) {
  await page.getByLabel("Nueva contraseña", { exact: true }).fill(password);
  await page.getByLabel("Confirmar contraseña", { exact: true }).fill(confirmation);
}

test("recuperación simple valida datos y cambia contraseña con los últimos 4 dígitos de la cédula", async t => {
  const page = await openPage(t, "/login");
  const bodies = [];
  await page.route(`${api}/simple`, async route => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({ status: 204 });
  });
  await page.getByRole("button", { name: "¿La olvidaste?" }).click();
  await page.getByRole("button", { name: "Cambiar contraseña", exact: true }).click();
  await page.getByText("Escribe tu usuario, correo o teléfono.", { exact: true }).waitFor();
  assert.equal(bodies.length, 0);
  await page.getByLabel("Usuario, correo o teléfono").fill("ana.prueba");
  await page.getByLabel("Últimos 4 dígitos de tu cédula").fill("2551");
  await page.getByLabel("Nueva contraseña", { exact: true }).fill("nueva6");
  await page.getByLabel("Confirmar contraseña", { exact: true }).fill("nueva6");
  await page.getByRole("button", { name: "Cambiar contraseña", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "Tu contraseña se actualizó" }).waitFor();
  assert.deepEqual(bodies, [{ identifier: "ana.prueba", cedulaLast4: "2551", password: "nueva6" }]);
});

test("enlace incompleto permite ir a recuperación simple", async t => {
  const page = await openPage(t, "/reset-password");
  await page.getByRole("alert").filter({ hasText: "incompleto" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Guardar nueva contraseña" }).count(), 0);
  await page.getByRole("link", { name: "Solicitar otro enlace" }).click();
  await page.getByLabel("Últimos 4 dígitos de tu cédula").waitFor();
});

test("confirmación valida claves y envía token y contraseña una sola vez", async t => {
  const page = await openPage(t, "/reset-password?token=token-de-prueba");
  const bodies = [];
  await page.route(`${api}/confirm`, async route => {
    bodies.push(route.request().postDataJSON());
    await delay(150);
    await route.fulfill({ status: 204 });
  });
  await fillPasswords(page, "corta");
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByText("Usa entre 6 y 72 caracteres.", { exact: true }).waitFor();
  await fillPasswords(page, "nueva-clave-123", "otra-clave");
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByText("Las contraseñas no coinciden.", { exact: true }).waitFor();
  assert.equal(bodies.length, 0);
  await fillPasswords(page);
  await page.getByRole("button", { name: "Mostrar contraseña", exact: true }).click();
  assert.equal(await page.getByLabel("Nueva contraseña", { exact: true }).getAttribute("type"), "text");
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("status").filter({ hasText: "Tu contraseña se actualizó" }).waitFor();
  assert.deepEqual(bodies, [{ token: "token-de-prueba", password: "nueva-clave-123" }]);
  assert.equal(new URL(page.url()).search, "");
  await page.getByRole("link", { name: "Iniciar sesión", exact: true }).click();
  await page.getByLabel("Cédula, correo o usuario", { exact: true }).waitFor();
});

test("token vencido muestra recuperación y no permite reenviar la clave", async t => {
  const page = await openPage(t, "/reset-password?token=vencido");
  await page.route(`${api}/confirm`, route => route.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ message: "El enlace de recuperación no es válido o expiró." }) }));
  await fillPasswords(page);
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("alert").filter({ hasText: "expiró" }).waitFor();
  await page.getByRole("link", { name: "Solicitar otro enlace" }).click();
  await page.getByLabel("Últimos 4 dígitos de tu cédula").waitFor();
});

test("fallos temporales permiten reintentar sin perder la contraseña", async t => {
  const page = await openPage(t, "/reset-password?token=reintento");
  let calls = 0;
  await page.route(`${api}/confirm`, route => {
    calls++;
    return calls === 1 ? route.abort() : route.fulfill({ status: 204 });
  });
  await fillPasswords(page);
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("alert").filter({ hasText: "Revisa tu conexión" }).waitFor();
  assert.equal(await page.getByLabel("Nueva contraseña", { exact: true }).inputValue(), "nueva-clave-123");
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("status").filter({ hasText: "Tu contraseña se actualizó" }).waitFor();
  assert.equal(calls, 2);
});

test("cambio obligatorio tras 403 PASSWORD_CHANGE_REQUIRED valida, guarda y vuelve al login", async t => {
  const page = await openPage(t, "/login");
  const changeBodies = [];
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
  await page.route(`${authApi}/login`, route =>
    route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ code: "PASSWORD_CHANGE_REQUIRED", changeToken: "change-token-123", expiresAt }),
    }),
  );
  await page.route(`${authApi}/password-change`, async route => {
    changeBodies.push(route.request().postDataJSON());
    await route.fulfill({ status: 204 });
  });

  await page.getByLabel("Cédula, correo o usuario", { exact: true }).fill("ana@example.com");
  await page.getByLabel("Contraseña", { exact: true }).fill("clave-temporal");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("heading", { name: "Cambia tu contraseña." }).waitFor();

  await fillPasswords(page, "corta");
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("alert").filter({ hasText: "al menos 6 caracteres" }).waitFor();

  await fillPasswords(page, "nueva-clave-123", "otra-clave");
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("alert").filter({ hasText: "no coinciden" }).waitFor();
  assert.equal(changeBodies.length, 0);

  await fillPasswords(page);
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("status").filter({ hasText: "Tu contraseña se actualizó" }).waitFor();
  assert.deepEqual(changeBodies, [{ changeToken: "change-token-123", password: "nueva-clave-123" }]);
  assert.equal(await page.locator(".club-submit-error, .club-field-error").count(), 0);
});

test("cambio obligatorio expirado bloquea el envío y permite volver al login", async t => {
  const page = await openPage(t, "/login");
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
  await page.route(`${authApi}/login`, route =>
    route.fulfill({
      status: 403,
      contentType: "application/json",
      body: JSON.stringify({ code: "PASSWORD_CHANGE_REQUIRED", changeToken: "change-expirado", expiresAt }),
    }),
  );
  await page.route(`${authApi}/password-change`, route =>
    route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ message: "El acceso de recuperación venció." }),
    }),
  );

  await page.getByLabel("Cédula, correo o usuario", { exact: true }).fill("ana@example.com");
  await page.getByLabel("Contraseña", { exact: true }).fill("clave-temporal");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("heading", { name: "Cambia tu contraseña." }).waitFor();

  await fillPasswords(page);
  await page.getByRole("button", { name: "Guardar nueva contraseña" }).click();
  await page.getByRole("alert").filter({ hasText: "venció" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Guardar nueva contraseña" }).isDisabled(), true);

  await page.getByRole("button", { name: "Volver a iniciar sesión" }).click();
  await page.getByLabel("Cédula, correo o usuario", { exact: true }).waitFor();
});
