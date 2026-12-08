import {randomBytes,timingSafeEqual} from 'node:crypto';
import {parseCapture} from './input.mjs';
import {viewportSize,parseInteraction} from './session-input.mjs';
import {openBrowser,screenshotSession} from './session-browser.mjs';
const fail=(status,message)=>Object.assign(new Error(message),{status});
export function validAccess(header,key){
 if(typeof key!=='string'||key.length<32||typeof header!=='string'||header.length>512)return false;
 const a=Buffer.from(header),b=Buffer.from('Bearer '+key);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export function createSessions({proxy,open=openBrowser,shot=screenshotSession,now=Date.now,idleMs=300000,lifeMs=1800000}={}){
 let active=null,opening=false,closing=false,stopped=false;
 async function close(record=active){
  if(!record||active!==record)return;
  active=null;closing=true;
  try{await record.browser.close();}finally{closing=false;}
 }
 const expired=r=>now()-r.touched>=idleMs||now()-r.created>=lifeMs;
 const timer=setInterval(()=>{if(active&&!active.busy&&expired(active))void close().catch(()=>{});},10000);timer.unref();
 async function execute(action,input){
  if(stopped)throw fail(503,'Sessions unavailable.');
  if(action==='open'){
   let request;try{request=parseCapture(input);}catch{throw fail(400,'Invalid website or viewport.');}
   if(active&&!active.busy&&expired(active))await close();
   if(active||opening||closing)throw fail(429,'Remote browser busy. Close the existing session or try again later.');
   opening=true;let browser;
   try{
    browser=await open(request,proxy);
    if(stopped){await browser.close();throw fail(503,'Sessions unavailable.');}
    const id=randomBytes(32).toString('hex'),time=now();
    active={id,browser,size:viewportSize(request),created:time,touched:time,busy:false,lastFrame:0};
    return {id,width:request.width,height:request.height};
   }finally{opening=false;}
  }
  const record=active;
  if(!record||typeof input?.id!=='string'||input.id!==record.id)throw fail(404,'Session unavailable. Open the website again.');
  if(record.busy)throw fail(409,'Remote browser is processing another action.');
  if(expired(record)){await close(record);throw fail(410,'Session expired. Open the website again.');}
  if(action==='close'){await close(record);return {closed:true};}
  record.busy=true;record.touched=now();
  const {page}=record.browser;
  try{
   if(action==='frame'){
    if(now()-record.lastFrame<250)throw fail(429,'Frame rate limited.');
    record.lastFrame=now();
    const image=await page.screenshot({type:'jpeg',quality:65,timeout:5000});
    if(image.length>8*1024*1024)throw fail(413,'Frame too large.');
    return {image,type:'image/jpeg'};
   }
   if(action==='capture'){
    if(typeof input.fullPage!=='boolean')throw fail(400,'Invalid capture scope.');
    return {image:await shot(page,record.size,input.fullPage),type:'image/png'};
   }
   if(action==='resize'){
    let size;try{size=viewportSize(input);}catch{throw fail(400,'Invalid viewport.');}
    await page.setViewportSize(size);record.size=size;return size;
   }
   if(action==='reload'){await page.reload({waitUntil:'domcontentloaded',timeout:15000});return {ok:true};}
   if(action==='input'){
    let event;try{event=parseInteraction(input.event,record.size);}catch{throw fail(400,'Invalid input.');}
    if(event.type==='click')await page.mouse.click(event.x,event.y);
    if(event.type==='scroll'){await page.mouse.move(event.x,event.y);await page.mouse.wheel(event.dx,event.dy);}
    if(event.type==='text')await page.keyboard.insertText(event.text);
    if(event.type==='key')await page.keyboard.press(event.key);
    return {ok:true};
   }
   throw fail(404,'Unknown session action.');
  }finally{record.busy=false;}
 }
 return {execute,async shutdown(){stopped=true;clearInterval(timer);await close();}};
}
