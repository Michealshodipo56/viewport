import {chromium} from 'playwright';
import {targetUrl} from './network.mjs';
import {capturePage} from './page-capture.mjs';
export async function renderScreenshot({url,width,height,fullPage=false},proxy){
 let browser,context;
 try{
  browser=await chromium.launch({headless:true,chromiumSandbox:true,timeout:12000,proxy:{server:proxy,bypass:'<-loopback>'},args:['--disable-quic','--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--disable-background-networking','--disable-extensions']});
  context=await browser.newContext({viewport:{width,height},screen:{width,height},deviceScaleFactor:1,isMobile:false,hasTouch:false,acceptDownloads:false,serviceWorkers:'block',ignoreHTTPSErrors:false});
  await context.route('**/*',route=>{
   const request=route.request();
   if(!request.isNavigationRequest()&&/^(data|blob):/.test(request.url()))return route.continue();
   try{targetUrl(request.url());return route.continue();}catch{return route.abort();}
  });
  const page=await context.newPage();
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:15000});
  await page.waitForLoadState('load',{timeout:3000}).catch(()=>{});
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1200))])).catch(()=>{});
  return await capturePage(page,{width,height,fullPage});
 }finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});}
}
