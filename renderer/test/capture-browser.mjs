import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {capturePage} from '../lib/page-capture.mjs';
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:800,height:600},deviceScaleFactor:1});
 await page.setContent('<style>body{margin:0}section{height:600px;background:#9ac}section+section{background:#c9a}</style><section>Hero</section><section>Footer</section>');
 const visible=await capturePage(page,{width:800,height:600});
 assert.equal(visible.readUInt32BE(16),800);assert.equal(visible.readUInt32BE(20),600);
 const full=await capturePage(page,{width:800,height:600,fullPage:true});
 assert.equal(full.readUInt32BE(16),800);assert.equal(full.readUInt32BE(20),1200);
 assert.equal(await page.evaluate(()=>scrollY),0);
 await page.setContent('<div style="height:17000px">Oversized page</div>');
 await assert.rejects(capturePage(page,{width:800,height:600,fullPage:true}),/capture limit/);
 console.log('Actual Chromium screenshot dimensions verified.');
}finally{await browser.close();}
