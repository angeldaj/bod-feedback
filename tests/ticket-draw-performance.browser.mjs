import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=process.env.MI_CLUB_TEST_ORIGIN??'http://localhost:3200';
const browser=await chromium.launch();
try{
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const page=await mobile.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/club-mock');
 await page.locator('.ham-collection').waitFor();
 assert.match(await page.locator('.ham-collection').innerText(),/sorteo final de 5 increíbles premios/);
 await page.locator('.club-backdrop[data-paused="true"]').waitFor();
 assert.equal(await page.locator('.club-light').first().evaluate(el=>getComputedStyle(el).filter),'none');
 assert.equal(await page.locator('.ham-hero-image').evaluate(el=>el.style.transform),'');
 const before=await page.locator('.club-light').first().evaluate(el=>el.style.transform);
 await page.waitForTimeout(500);
 assert.equal(await page.locator('.club-light').first().evaluate(el=>el.style.transform),before);
 await page.goto(origin+'/club-mock/raspadito');
 for(const code of ['K4WZT','R3NVD']){
  await page.locator('#rasp-code').fill(code);
  await page.getByRole('button',{name:'Activar',exact:true}).click();
  await page.getByRole('button',{name:'Descubrir todo',exact:true}).click();
  await page.locator('.rasp-result').waitFor();
  if(code==='K4WZT')await page.getByRole('button',{name:'Otro ticket',exact:true}).click();
 }
 await page.getByText('Participación confirmada',{exact:true}).waitFor();
 assert.match(await page.locator('.rasp-complete').innerText(),/5 increíbles premios/);
 assert.doesNotMatch(await page.locator('.rasp-result').innerText(),/un pan de jamón de regalo|Regalo de colección/i);
 assert.match(await page.locator('.rasp-draw').innerText(),/Tienes 1 participación/);
 await page.goto(origin+'/bodega-club');
 assert.equal(await page.locator('.bc-scene-image').first().evaluate(el=>el.style.transform),'');
 await page.getByRole('button',{name:/Únete al club/}).first().click();
 await page.getByRole('dialog').waitFor();
 assert.deepEqual(errors,[]);
 await mobile.close();
 const desktop=await browser.newPage({viewport:{width:1440,height:1000}});
 await desktop.goto(origin+'/club-mock');
 await desktop.locator('.club-backdrop[data-paused="false"]').waitFor();
 const light=desktop.locator('.club-light').first();
 const a=await light.evaluate(el=>el.style.transform);await desktop.waitForTimeout(500);
 assert.notEqual(await light.evaluate(el=>el.style.transform),a);
 await desktop.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});
 await desktop.locator('.club-backdrop[data-paused="true"]').waitFor();
 await desktop.close();
 console.log('PASS: fifth activation enters draw without gift; mobile static backdrop/no blur/no parallax; hidden-tab pause; desktop motion and lazy signup work.');
}finally{await browser.close();}
