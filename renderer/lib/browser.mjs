import {chromium} from 'playwright';
import {targetUrl} from './network.mjs';
import {fullPageClip} from './capture-size.mjs';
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
  if(!fullPage)return await page.screenshot({type:'png',fullPage:false,timeout:5000});
  // Trigger common lazy-loaded sections, without chasing infinite feeds.
  await page.evaluate(async()=>{
    const pause=()=>new Promise(resolve=>setTimeout(resolve,120));
    for(let i=1;i<=12;i++){
      const bottom=Math.max(document.documentElement.scrollHeight,document.body?.scrollHeight||0)-innerHeight;
      const next=Math.min(i*innerHeight,bottom,16000);
      if(next<=scrollY)break;
      window.scrollTo({top:next,behavior:'instant'});await pause();
    }
    window.scrollTo({top:0,behavior:'instant'});
  });
  const documentHeight=await page.evaluate(()=>Math.max(innerHeight,document.documentElement.scrollHeight,document.body?.scrollHeight||0));
  const clip=fullPageClip(width,height,documentHeight);
  const png=await page.screenshot({type:'png',fullPage:true,clip,timeout:5000});
  if(png.length>24*1024*1024)throw new Error('Screenshot exceeds the download limit.');
  return png;
 }finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});}
}
