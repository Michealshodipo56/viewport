import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createSessions} from '../lib/sessions.mjs';
let browser,manager;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1363,height:936},deviceScaleFactor:1});
 let opens=0;
 manager=createSessions({open:async()=>{
  opens++;
  await page.setContent('<style>body{margin:0;height:3000px;background:#fff}input{position:fixed;top:40px;left:40px;width:500px;height:50px;font-size:24px}#marker{position:absolute;top:1200px;background:red;width:800px;height:400px}</style><input aria-label="fixture"><div id="marker">Scrolled content</div>');
  return {page,close:async()=>page.close()};
 }});
 const {id,token}=await manager.execute('open',{url:'https://example.com',width:1363,height:936});
 const execute=(action,input={})=>manager.execute(action,{id,...input},{access:'Bearer '+token});
 const initial=(await execute('capture',{fullPage:false})).image;
 await execute('input',{event:{type:'click',x:80,y:65}});
 await execute('input',{event:{type:'text',text:'Viewport current state'}});
 await execute('input',{event:{type:'scroll',x:700,y:600,dx:0,dy:1100}});
 await page.waitForFunction(()=>scrollY>900);
 const before=await page.evaluate(()=>({scroll:scrollY,value:document.querySelector('input').value}));
 assert.equal(before.value,'Viewport current state');
 const png=(await execute('capture',{fullPage:false})).image;
 assert.equal(png.readUInt32BE(16),1363);assert.equal(png.readUInt32BE(20),936);
 assert.notDeepEqual(png,initial);
 assert.deepEqual(await page.evaluate(()=>({scroll:scrollY,value:document.querySelector('input').value})),before);
 await execute('resize',{width:800,height:600});
 const resized=(await execute('capture',{fullPage:false})).image;
 assert.equal(resized.readUInt32BE(16),800);assert.equal(resized.readUInt32BE(20),600);
 assert.equal(await page.locator('input').inputValue(),'Viewport current state');
 assert.equal(opens,1);
 const full=(await execute('capture',{fullPage:true})).image;
 assert.equal(full.readUInt32BE(16),800);assert.equal(full.readUInt32BE(20),3000);
 assert.deepEqual(await page.evaluate(()=>({scroll:scrollY,value:document.querySelector('input').value})),before);
 console.log('Persistent browser screenshot passed.');
}finally{await manager?.shutdown();await browser?.close();}
