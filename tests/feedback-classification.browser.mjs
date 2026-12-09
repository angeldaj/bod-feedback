// Synthetic public form submissions; all feedback API requests intercepted.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const origin = 'http://localhost:4392';
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 950 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    const options = [
      { key: 'service_quality', label: 'Calidad de Servicio', categories: [{ key: 'long_wait', label: 'Espera excesiva', priority: 'medium', active: true }, { key: 'accident', label: 'Accidente o lesión', priority: 'urgent', active: false }] },
      { key: 'product_quality', label: 'Calidad de Producto', categories: [{ key: 'case_dynamic', label: 'Poco relleno', priority: 'medium', active: true }, { key: 'allergic_reaction', label: 'Reacción alérgica', priority: 'urgent', active: false }] },
    ];
    let submitted = null;
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      let body;
      if (path.endsWith('/feedback/catalog')) body = { groups: options };
      else if (path.endsWith('/feedback/branches')) body = [{ id: '11111111-1111-4111-8111-111111111111', name: 'Bodega de prueba' }];
      else if (path.endsWith('/feedback/incidents')) {
        submitted = route.request().postData();
        body = { id: 'test', caseNumber: 'Q-TEST', priority: 'medium' };
      } else if (path.includes('/api/') || (url.origin !== origin && !['image', 'font', 'stylesheet', 'script'].includes(route.request().resourceType()))) {
        return route.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
      } else return route.continue();
      return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(body) });
    });
    await page.goto(`${origin}/feedback?tab=urgente`);
    await page.getByRole('radio', { name: 'Bodega de prueba', exact: true }).click();
    await page.getByRole('radio', { name: 'Comí en el local', exact: true }).click();
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await page.getByRole('heading', { name: '¿Qué pasó?', exact: true }).waitFor();
    await page.getByRole('button', { name: 'Poco relleno', exact: true }).click();
    await page.getByRole('button', { name: 'Espera excesiva', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Reacción alérgica', exact: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Accidente o lesión', exact: true }).count(), 0);
    // A case disabled while filling the form stays removable, with other data intact.
    options[1].categories[0].active = false;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.getByRole('button', { name: 'Quitar opción', exact: true }).click();
    options[1].categories[0].active = true;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await page.getByRole('button', { name: 'Poco relleno', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Espera excesiva', exact: true }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await page.getByRole('textbox').first().fill('Detalle de la prueba.');
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await page.getByRole('button', { name: 'Enviar mi queja', exact: true }).click();
    await page.getByText('Q-TEST', { exact: true }).first().waitFor();
    assert(submitted.includes('case_dynamic') && submitted.includes('long_wait'));
    assert(submitted.includes('Detalle de la prueba.'));
    assert(!submitted.includes('allergic_reaction'));
    await context.close();
  }
  assert.deepEqual(errors, []);
  console.log('Landing: catálogo dinámico, opciones retiradas, selección múltiple, actualización y envío verificados en escritorio y teléfono.');
} finally { await browser.close(); }
