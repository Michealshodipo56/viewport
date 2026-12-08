import test from 'node:test';
import assert from 'node:assert/strict';
import {RemoteSession,pointAt} from '../src/remote-session.js';
test('touch coordinates map onto the selected desktop dimensions',()=>{
 const rect={left:10,top:20,width:340.75,height:234};
 assert.deepEqual(pointAt(rect,180.375,137,1363,936),{x:681.5,y:468});
 assert.deepEqual(pointAt(rect,500,400,1363,936),{x:1362,y:935});
});
test('anonymous remote session uses its issued credential and closes without a shared key',async()=>{
 const old=globalThis.fetch,calls=[],id='a'.repeat(64),token='b'.repeat(64);
 globalThis.fetch=async(url,options)=>{
  const action=new URL(url).pathname.split('/').at(-1);
  calls.push({action,authorization:options.headers.Authorization});
  if(action==='open')return new Response(JSON.stringify({id,token}),{headers:{'Content-Type':'application/json'}});
  return new Response(JSON.stringify({ok:true}),{headers:{'Content-Type':'application/json'}});
 };
 try{
  const session=new RemoteSession('https://renderer.example/capture','',{frame:()=>{},error:()=>{}});
  await session.open('https://example.com',1363,936,{interactive:false});
  await session.input({type:'key',key:'Enter'});
  await session.stop();
  assert.deepEqual(calls,[{action:'open',authorization:undefined},{action:'input',authorization:'Bearer '+token},{action:'close',authorization:'Bearer '+token}]);
 }finally{globalThis.fetch=old;}
});

test('queued scroll gestures merge while capture remains an ordering barrier',async()=>{
 const old=globalThis.fetch,calls=[],id='a'.repeat(64),token='b'.repeat(64);
 globalThis.fetch=async(url,options)=>{
  const action=new URL(url).pathname.split('/').at(-1),body=JSON.parse(options.body);
  calls.push({action,body});
  if(action==='open')return new Response(JSON.stringify({id,token}),{headers:{'Content-Type':'application/json'}});
  if(action==='capture')return new Response(new Uint8Array([1]),{headers:{'Content-Type':'image/png'}});
  return new Response('{"ok":true}',{headers:{'Content-Type':'application/json'}});
 };
 let session;
 try{
  session=new RemoteSession('https://renderer.example/capture','',{frame:()=>{},error:()=>{}});
  await session.open('https://example.com',1363,936,{interactive:false});
  const scroll=dy=>session.input({type:'scroll',x:100,y:100,dx:0,dy});
  const a=scroll(100),b=scroll(200),capture=session.capture(false),c=scroll(80);
  assert.equal(a,b);
  await Promise.all([a,b,capture,c]);
  assert.deepEqual(calls.slice(1).map(({action,body})=>[action,body.event?.dy]),[['input',300],['capture',undefined],['input',80]]);
 }finally{await session?.stop();globalThis.fetch=old;}
});
test('interactive input requests a fresh frame without waiting for idle polling',async()=>{
 const old=globalThis.fetch,calls=[],id='a'.repeat(64),token='b'.repeat(64);
 globalThis.fetch=async(url,options)=>{
  const action=new URL(url).pathname.split('/').at(-1);calls.push(action);
  if(action==='open')return new Response(JSON.stringify({id,token}),{headers:{'Content-Type':'application/json'}});
  if(action==='frame')return new Response(new Uint8Array([1]),{headers:{'Content-Type':'image/jpeg'}});
  return new Response('{"ok":true}',{headers:{'Content-Type':'application/json'}});
 };
 let session,frames=0;
 try{
  session=new RemoteSession('https://renderer.example/capture','',{frame:()=>{frames++;},error:()=>{}});
  await session.open('https://example.com',1363,936);
  clearTimeout(session.timer);session.lastFrameAt=Date.now()-301;
  await session.input({type:'click',x:100,y:100});
  assert.equal(frames,2);assert.deepEqual(calls,['open','frame','input','frame']);
 }finally{await session?.stop();globalThis.fetch=old;}
});
