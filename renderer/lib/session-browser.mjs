import {targetUrl} from './network.mjs';
import {fullPageClip} from './capture-size.mjs';
export async function openBrowser({url,width,height},proxy){
 let browser,context;
 try{
  const {chromium}=await import('playwright');
  browser=await chromium.launch({headless:true,chromiumSandbox:true,timeout:12000,proxy:{server:proxy,bypass:'<-loopback>'},args:['--disable-quic','--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--disable-background-networking','--disable-extensions']});
  context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:false,hasTouch:false,acceptDownloads:false,serviceWorkers:'block',ignoreHTTPSErrors:false});
  let requests=0;
  await context.route('**/*',route=>{
   const request=route.request();
   if(!request.isNavigationRequest()&&/^(data|blob):/.test(request.url()))return route.continue();
   if(++requests>2000||request.url().length>2048)return route.abort();
   try{targetUrl(request.url());return route.continue();}catch{return route.abort();}
  });
  const page=await context.newPage();
  context.on('page',other=>{if(other!==page)other.close().catch(()=>{});});
  page.on('dialog',dialog=>dialog.dismiss().catch(()=>{}));
  page.setDefaultTimeout(5000);
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:15000});
  await page.waitForLoadState('load',{timeout:3000}).catch(()=>{});
  return {page,close:async()=>{await context.close().catch(()=>{});await browser.close().catch(()=>{});}};
 }catch(error){await context?.close().catch(()=>{});await browser?.close().catch(()=>{});throw error;}
}
export async function screenshotSession(page,size,fullPage=false){
 let options={type:'png',timeout:5000};
 if(fullPage){
  const height=await page.evaluate(()=>Math.max(innerHeight,document.documentElement.scrollHeight,document.body?.scrollHeight||0));
  options={...options,fullPage:true,clip:fullPageClip(size.width,size.height,height)};
 }
 const png=await page.screenshot(options);
 if(png.length>24*1024*1024)throw new Error('Image too large.');
 return png;
}
