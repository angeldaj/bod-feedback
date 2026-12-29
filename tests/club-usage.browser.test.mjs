// Authenticated navigation in the real shell with synthetic HTTP fixtures only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
test('real Mi Club shell records initial open/view, navigation, reload and bounded retries', async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const events = []; const errors = [];
  let failUsage = false;
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('bodega-club-refresh-token', 'synthetic-refresh'));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url()), p = url.pathname;
    if (p.includes('/loyalty/')) {
      if (p.endsWith('/auth/refresh')) return route.fulfill({ json: { accessToken: 'synthetic-token', refreshToken: 'synthetic-refresh' } });
      if (p.endsWith('/me/usage')) {
        assert.equal(route.request().headers().authorization, 'Bearer synthetic-token');
        events.push(route.request().postDataJSON());
        return route.fulfill({ status: failUsage ? 503 : 204 });
      }
      if (p.endsWith('/loyalty/me')) return route.fulfill({ json: {
        id: 'qa-member', memberNo:'BC-QA', name:'Clienta de prueba', username:'clienta.prueba', nationality:'V', ci:12345678,
        whatsapp:'+584120000000', email:'',birthday:null,homeBranchId:null,preferences:[],acceptsMarketing:false,
        createdAt:'2026-12-01T12:00:00Z',state:{balance:0,lifetime:0,tierName:null},referralCode:'QA',profileCompletionPoints:0,
      } });
      if (p.endsWith('/me/card')) return route.fulfill({ json: {
        memberNo:'BC-QA',holderName:'Clienta de prueba',qrValue:'LBCLUB:BC-QA',balance:0,lifetime:0,visits:0,
        memberSince:'2026-12-01T12:00:00Z',tier:null,nextTier:null,designId:'classic',
      } });
      if (p.endsWith('/me/rewards')) return route.fulfill({ json: { available:0,rewards:[] } });
      if (p.endsWith('/me/timeline')) return route.fulfill({ json: { items:[],monthly:[] } });
      if (['/me/card-designs','/me/vouchers','/me/notifications','/me/social-campaigns'].some(s => p.endsWith(s))) return route.fulfill({json:[]});
      return route.fulfill({status:404,json:{message:'No disponible en fixture'}});
    }
    if(url.hostname !== '127.0.0.1') return route.abort();
    return route.continue();
  });
  const waitForCount = async n => { await page.waitForFunction(() => true); const until = Date.now()+12000; while(events.length<n && Date.now()<until) await new Promise(r=>setTimeout(r,50)); assert.equal(events.length,n); };
  try {
    await page.goto('http://127.0.0.1:3198/mi-club/perfil');
    await waitForCount(2);
    assert.deepEqual(events.map(e=>[e.kind,e.section]),[['open','profile'],['view','profile']]);
    await page.locator('a[href="/mi-club/wallet"]').first().click();
    await waitForCount(3);
    assert.equal(events[2].section,'wallet');
    await page.goBack(); await waitForCount(4);
    assert.equal(events[3].section,'profile');
    await page.evaluate(()=>history.pushState({},'',location.pathname+'?qa=1#same-route'));
    await page.waitForTimeout(200);
    assert.equal(events.length,4);
    await page.reload(); await waitForCount(6);
    assert.deepEqual(events.slice(4).map(e=>e.kind),['open','view']);
    assert.equal(new Set(events.map(e=>e.eventId)).size,6);
    failUsage = true;
    await page.locator('a[href="/mi-club/wallet"]').first().click();
    await waitForCount(8);
    assert.equal(events[6].eventId,events[7].eventId, 'retry must use same id');
    assert.ok(page.url().includes('/mi-club/wallet'));
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
});

