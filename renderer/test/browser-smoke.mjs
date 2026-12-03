import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const child=spawn(process.execPath,['tools/serve.mjs'],{cwd:new URL('../../',import.meta.url),stdio:'ignore'});
let browser;
try{
 for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:4173')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://example.com/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width"><h1>Preview fixture</h1>'}));
 await page.goto('http://127.0.0.1:4173');
 await page.getByRole('textbox',{name:'Website URL'}).fill('https://example.com');
 await page.getByRole('button',{name:'Preview',exact:true}).click();
 await page.frameLocator('#frame').getByText('Preview fixture').waitFor();
 assert.equal(await page.frameLocator('#frame').locator('body').evaluate(el=>el.ownerDocument.defaultView.innerWidth),1920);
 await page.getByRole('button',{name:'Phone',exact:true}).click();
 assert.equal(await page.locator('#frame').evaluate(el=>parseInt(el.style.width)),390);
 await page.getByRole('button',{name:'Rotate',exact:true}).click();
 assert.equal(await page.locator('#frame').evaluate(el=>parseInt(el.style.width)),844);
 await page.getByRole('button',{name:'Zoom in'}).click();
 await page.getByRole('button',{name:'Fit preview'}).click();
 assert.equal(await page.locator('body').evaluate(el=>el.scrollWidth<=window.innerWidth),true);
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.locator('#theme').selectOption('light');
 await page.getByRole('button',{name:'Save settings'}).click();
 assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 await page.getByRole('button',{name:'Capture',exact:true}).click();
 await page.getByRole('textbox',{name:'Website URL'}).fill('https://example.com');
 await page.getByRole('button',{name:'Preview',exact:true}).click();
 await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Configure a trusted capture endpoint'));
 assert.deepEqual(errors,[]);
 await page.screenshot({path:'viewport-mobile.png'});
 console.log('Mobile smoke test passed.');
}finally{await browser?.close();child.kill();}
