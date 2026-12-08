import {validateEndpoint} from './capture.js';
export class RemoteSession{
 constructor(endpoint,key,{frame,error}){
  const base=new URL(validateEndpoint(endpoint));if(!base.pathname.endsWith('/capture')||base.search||base.hash)throw new Error('Use the renderer HTTPS /capture endpoint.');
  base.pathname=base.pathname.slice(0,-7)+'session/';
  Object.assign(this,{base,key,token:null,frame,error,id:null,stopped:false,tail:Promise.resolve(),pending:0,timer:null,interactive:false,lastFrameAt:0,activeUntil:0,scrollBatch:null});
 }
 async call(action,data={},kind='json'){
  const headers={'Content-Type':'application/json'};
  const credential=action==='open'?this.key:this.token;
  if(credential)headers.Authorization='Bearer '+credential;
  const response=await fetch(new URL(action,this.base),{method:'POST',headers,body:JSON.stringify({...data,id:this.id}),credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(40000),keepalive:action==='close'});
  if(!response.ok){const err=new Error((await response.text()).slice(0,180)||'Remote browser request failed.');err.status=response.status;throw err;}
  if(kind==='json')return response.json();
  if(!response.headers.get('Content-Type')?.startsWith(kind))throw new Error('Invalid remote image.');
  const blob=await response.blob();if(!blob.size||blob.size>24*1024*1024)throw new Error('Invalid image size.');return blob;
 }
 queue(fn){
  if(this.stopped)return Promise.reject(new Error('Session closed.'));
  if(this.pending>=8)return Promise.reject(new Error('Remote browser busy. Try again.'));
  this.pending++;
  const result=this.tail.then(()=>{if(this.stopped)throw new Error('Session closed.');return fn();});
  this.tail=result.catch(()=>{}).finally(()=>this.pending--);return result;
 }
 async open(url,width,height,{interactive=true}={}){
  this.opening=this.call('open',{url,width,height}).then(data=>{if(!/^[a-f0-9]{64}$/.test(data.id)||!/^[a-f0-9]{64}$/.test(data.token))throw new Error('Invalid remote session credentials.');this.id=data.id;this.token=data.token;});await this.opening;
  if(this.stopped)throw new Error('Session closed.');
  this.width=width;this.height=height;this.interactive=interactive;
  if(interactive){await this.queue(()=>this.refresh());this.poll();}
 }
 async refresh(){
  this.lastFrameAt=Date.now();
  const blob=await this.call('frame',{},'image/jpeg');
  if(!this.stopped)await this.frame(blob,this.width,this.height);
 }
 poll(){
  if(this.stopped)return;
  this.timer=setTimeout(async()=>{
   try{if(!this.pending)await this.queue(()=>this.refresh());}
   catch(err){if(!this.stopped&&err.status!==429){this.error(err);void this.stop();return;}}
   this.poll();
  },globalThis.document?.hidden?2500:Date.now()<this.activeUntil?300:800);
 }
 async applyInput(event){
  const result=await this.call('input',{event});
  this.activeUntil=Date.now()+1800;
  // The server limits frame starts to four per second. Never enqueue a
  // separate frame for every pointer event; reuse this serialized operation.
  if(this.interactive&&!this.stopped&&Date.now()-this.lastFrameAt>=300){
   try{await this.refresh();}catch(error){if(error.status!==429)throw error;}
  }
  return result;
 }
 input(event){
  if(event.type!=='scroll'){this.scrollBatch=null;return this.queue(()=>this.applyInput(event));}
  if(this.stopped)return Promise.reject(new Error('Session closed.'));
  this.activeUntil=Date.now()+1800;
  if(this.scrollBatch){
   const batch=this.scrollBatch;
   batch.event.dx=Math.max(-4000,Math.min(4000,batch.event.dx+event.dx));
   batch.event.dy=Math.max(-4000,Math.min(4000,batch.event.dy+event.dy));
   batch.event.x=event.x;batch.event.y=event.y;
   return batch.promise;
  }
  const batch={event:{...event},promise:null};
  this.scrollBatch=batch;
  batch.promise=this.queue(()=>{
   if(this.scrollBatch===batch)this.scrollBatch=null;
   return this.applyInput(batch.event);
  });
  batch.promise.catch(()=>{if(this.scrollBatch===batch)this.scrollBatch=null;});
  return batch.promise;
 }
 resize(width,height){this.scrollBatch=null;return this.queue(async()=>{await this.call('resize',{width,height});this.width=width;this.height=height;});}
 reload(){this.scrollBatch=null;return this.queue(()=>this.call('reload'));}
 capture(fullPage=false){this.scrollBatch=null;return this.queue(()=>this.call('capture',{fullPage},'image/png'));}
 async stop(){
  if(this.stopped)return;this.stopped=true;this.scrollBatch=null;clearTimeout(this.timer);
  await this.opening?.catch(()=>{});await this.tail;if(this.id)await this.call('close').catch(()=>{});
 }
}
export function pointAt(rect,clientX,clientY,width,height){
 return {x:Math.min(width-1,Math.max(0,(clientX-rect.left)*width/rect.width)),y:Math.min(height-1,Math.max(0,(clientY-rect.top)*height/rect.height))};
}
