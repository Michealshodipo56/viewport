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
 await page.frameLocator('#frame').getByText('Preview fixture').waitFor();
 await page.evaluate(()=>Object.defineProperty(globalThis,'CropTarget',{configurable:true,value:undefined}));
 await page.frameLocator('#frame').locator('body').evaluate(el=>el.dataset.captureState='preserve');
 await page.getByRole('button',{name:'Take screenshot'}).click();
 assert.equal(await page.locator('#live-mode').getAttribute('aria-pressed'),'true');
 assert.equal(await page.frameLocator('#frame').locator('body').getAttribute('data-capture-state'),'preserve');
 assert.equal(await page.locator('#live-capture-help').isVisible(),true);
 await page.getByRole('button',{name:'Fresh screenshot',exact:true}).click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Screenshot service is not connected'));
 assert.equal(await page.locator('#renderer-notice').isVisible(),true);
 // Mock the remote protocol for mobile UI controls; real Chromium session behavior is checked separately.
 const png=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=1363;canvas.height=2400;const ctx=canvas.getContext('2d');ctx.fillStyle='#abc';ctx.fillRect(0,0,1363,2400);return canvas.toDataURL('image/png').split(',')[1];});
 const jpeg=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=1363;canvas.height=936;canvas.getContext('2d').fillRect(0,0,1363,936);return canvas.toDataURL('image/jpeg').split(',')[1];});
 let opens=0,scrolls=0,textInputs=0;
 await page.route('https://renderer.example.com/session/**',async route=>{
  const headers={'access-control-allow-origin':'http://127.0.0.1:4173','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'content-type, authorization'};
  if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers});return;}
  const action=new URL(route.request().url()).pathname.split('/').at(-1),data=route.request().postDataJSON();
  if(action==='open'){opens++;assert.equal(data.width,1363);await route.fulfill({headers,contentType:'application/json',body:JSON.stringify({id:'a'.repeat(64),token:'b'.repeat(64)})});return;}
  assert.equal(route.request().headers()['authorization'],'Bearer '+'b'.repeat(64));
  if(action==='input'&&data.event.type==='scroll')scrolls++;
  if(action==='input'&&data.event.type==='text')textInputs++;
  if(action==='capture'){assert.equal(data.fullPage,true);await route.fulfill({headers,contentType:'image/png',body:Buffer.from(png,'base64')});return;}
  if(action==='frame'){await route.fulfill({headers,contentType:'image/jpeg',body:Buffer.from(jpeg,'base64')});return;}
  await route.fulfill({headers,contentType:'application/json',body:'{"ok":true}'});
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
 await page.getByRole('button',{name:'Live',exact:true}).click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Interactive desktop ready'));
 assert.equal(await page.locator('#remote-controls').isVisible(),false);
 await page.getByRole('button',{name:'Show keyboard'}).click();
 assert.equal(await page.locator('#remote-controls').isVisible(),true);
 await page.locator('#remote-text').fill('hello');
 await page.getByRole('button',{name:'Hide keyboard'}).click();
 assert.equal(await page.locator('#remote-controls').isVisible(),false);
 // Use real touch dispatch so pointer capture and scrolling are exercised.
 const bounds=await page.locator('#snapshot').boundingBox();
 const cdp=await page.context().newCDPSession(page);
 const x=bounds.x+bounds.width*.5,y=bounds.y+bounds.height*.7;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-30}]});
 for(let i=0;i<30&&scrolls===0;i++)await new Promise(r=>setTimeout(r,100));
 assert.ok(scrolls>0,'Scroll must reach the renderer before finger release');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Interactive desktop ready'));
 await page.getByLabel('Capture area',{exact:true}).selectOption('full');
 const currentDownload=page.waitForEvent('download');
 await page.getByRole('button',{name:'Take screenshot'}).click();
 assert.match((await currentDownload).suggestedFilename(),/1363x2400-full\.png$/);
 assert.ok(scrolls>=1);
 assert.equal(textInputs,1);
 assert.equal(opens,2); // one fresh Capture and one persistent Live browser
 assert.deepEqual(errors,[]);
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.ok(await page.locator('#surface').evaluate(el=>parseFloat(getComputedStyle(el).transitionDuration)<.01));
 await page.screenshot({path:'viewport-mobile.png'});
 console.log('Mobile smoke test passed.');
}catch(error){if(page){await page.screenshot({path:'viewport-mobile.png'}).catch(()=>{});console.error(await page.evaluate(()=>({innerWidth,scrollWidth:document.documentElement.scrollWidth,visualViewport:visualViewport?.width,controls:[...document.querySelectorAll('.url-form,.address,.primary,.devices,.canvas')].map(el=>({class:el.className,x:el.getBoundingClientRect().x,width:el.getBoundingClientRect().width}))})).catch(()=>null));}throw error;}finally{await browser?.close();child.kill();}
