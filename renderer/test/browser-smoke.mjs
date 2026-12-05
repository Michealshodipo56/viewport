import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const child=spawn(process.execPath,['tools/serve.mjs'],{cwd:new URL('../../',import.meta.url),stdio:'ignore'});
let browser,page;
try{
 for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:4173')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://example.com/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width"><h1>Preview fixture</h1>'}));
 await page.goto('http://127.0.0.1:4173');
 await page.waitForFunction(()=>document.querySelectorAll('.device').length===8);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=390),'Page must fit 390px viewport');
 assert.ok(await page.locator('.url-form').evaluate(el=>{const input=el.querySelector('.address').getBoundingClientRect(),button=el.querySelector('button').getBoundingClientRect();return input.right<=button.left&&button.right<=390;}),'URL controls must not overlap');
 await page.getByRole('textbox',{name:'Website URL'}).fill('https://example.com');
 await page.getByRole('button',{name:'Preview',exact:true}).click();
 await page.frameLocator('#frame').getByText('Preview fixture').waitFor();
 assert.equal(await page.frameLocator('#frame').locator('body').evaluate(el=>el.ownerDocument.defaultView.innerWidth),1363);
 assert.equal(await page.locator('#height').inputValue(),'936');
 await page.getByRole('button',{name:'Full HD',exact:true}).click();
 assert.equal(await page.locator('#frame').evaluate(el=>parseInt(el.style.width)),1920);
 await page.getByRole('button',{name:'Phone',exact:true}).click();
 assert.equal(await page.locator('#frame').evaluate(el=>parseInt(el.style.width)),390);
 await page.getByRole('button',{name:'Rotate',exact:true}).click();
 assert.equal(await page.locator('#frame').evaluate(el=>parseInt(el.style.width)),844);
 await page.locator('#width').fill('100');await page.locator('#width').blur();
 assert.equal(await page.locator('#width').getAttribute('aria-invalid'),'true');
 await page.getByRole('button',{name:'Desktop',exact:true}).click();
 assert.equal(await page.locator('#width').getAttribute('aria-invalid'),null);
 assert.equal(await page.locator('#frame').evaluate(el=>parseInt(el.style.width)),1363);
 await page.getByRole('button',{name:'Zoom in'}).click();
 await page.getByRole('button',{name:'Fit preview'}).click();
 assert.equal(await page.locator('body').evaluate(el=>el.scrollWidth<=window.innerWidth),true);
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.locator('#theme').selectOption('light');
 await page.getByRole('button',{name:'Save settings'}).click();
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.getByRole('textbox',{name:'Website URL'}).fill('https://example.com');
 await page.getByRole('button',{name:'Preview',exact:true}).click();
 await page.getByRole('button',{name:'Take screenshot'}).click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Configure a trusted capture endpoint'));
 assert.equal(await page.locator('#renderer-notice').isVisible(),true);
 // Mock only the remote API; exercise the real frontend capture and crop flow.
 const png=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=1363;canvas.height=2400;const ctx=canvas.getContext('2d');ctx.fillStyle='#abc';ctx.fillRect(0,0,1920,2400);return canvas.toDataURL('image/png').split(',')[1];});
 await page.route('https://renderer.example.com/capture',async route=>{
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type'};
  if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers});return;}
  const data=route.request().postDataJSON();assert.equal(data.fullPage,true);assert.equal(data.width,1363);
  await route.fulfill({status:200,headers,contentType:'image/png',body:Buffer.from(png,'base64')});
 });
 await page.getByLabel('Capture area',{exact:true}).selectOption('full');
 await page.getByRole('button',{name:'Configure renderer'}).click();
 await page.locator('#endpoint').fill('https://renderer.example.com/capture');
 await page.getByRole('button',{name:'Save settings'}).click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Entire page ready'));
 assert.equal(await page.locator('#snapshot').evaluate(el=>el.naturalHeight),2400);
 assert.equal(await page.locator('#renderer-notice').isVisible(),false);
 assert.equal(await page.getByRole('button',{name:'Download capture'}).isEnabled(),true);
 await page.getByRole('button',{name:'Select area',exact:true}).click();
 await page.locator('#crop-x').fill('100');await page.locator('#crop-y').fill('200');await page.locator('#crop-width').fill('800');await page.locator('#crop-height').fill('600');
 // Changes clamp against the original dimensions; explicitly set desired coordinates again.
 await page.locator('#crop-width').fill('800');await page.locator('#crop-height').fill('600');
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Download selected area'}).click();
 const exported=await downloadPromise;
 assert.match(exported.suggestedFilename(),/-area-800x600\.png$/);
 const stream=await exported.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const bytes=Buffer.concat(chunks);
 assert.equal(bytes.readUInt32BE(16),800);assert.equal(bytes.readUInt32BE(20),600);
 await page.getByRole('button',{name:'Close crop'}).click();
 assert.deepEqual(errors,[]);
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.ok(await page.locator('#surface').evaluate(el=>parseFloat(getComputedStyle(el).transitionDuration)<.01));
 await page.screenshot({path:'viewport-mobile.png'});
 console.log('Mobile smoke test passed.');
}catch(error){if(page){await page.screenshot({path:'viewport-mobile.png'}).catch(()=>{});console.error(await page.evaluate(()=>({innerWidth,scrollWidth:document.documentElement.scrollWidth,visualViewport:visualViewport?.width,controls:[...document.querySelectorAll('.url-form,.address,.primary,.devices,.canvas')].map(el=>({class:el.className,x:el.getBoundingClientRect().x,width:el.getBoundingClientRect().width}))})).catch(()=>null));}throw error;}finally{await browser?.close();child.kill();}
