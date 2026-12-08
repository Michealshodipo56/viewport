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
