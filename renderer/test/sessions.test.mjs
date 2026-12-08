import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessions,validAccess} from '../lib/sessions.mjs';
import {parseInteraction,viewportSize} from '../lib/session-input.mjs';
test('access key is required and compared exactly',()=>{
 const key='a'.repeat(32);
 assert.equal(validAccess('Bearer '+key,key),true);
 for(const value of [undefined,key,'Bearer '+'b'.repeat(32)])assert.equal(validAccess(value,key),false);
 assert.equal(validAccess('Bearer short','short'),false);
});
test('remote inputs and dimensions are bounded',()=>{
 assert.deepEqual(viewportSize({width:1363,height:936}),{width:1363,height:936});
 assert.throws(()=>viewportSize({width:4096,height:4096}));
 assert.throws(()=>parseInteraction({type:'click',x:-1,y:3},{width:1363,height:936}));
 assert.throws(()=>parseInteraction({type:'key',key:'Control+L'},{width:1363,height:936}));
});
test('capture uses same page, state and selected size without navigation',async()=>{
 let opened=0,closed=0,scroll=0,value='',time=10000;
 const page={mouse:{click:async()=>{},move:async()=>{},wheel:async(_,dy)=>{scroll+=dy;}},keyboard:{insertText:async(text)=>{value+=text;}},setViewportSize:async()=>{},screenshot:async()=>Buffer.from('frame')};
 const manager=createSessions({now:()=>time,idleMs:1000,open:async()=>{opened++;return {page,close:async()=>{closed++;}};},shot:async(p,size,full)=>{assert.equal(p,page);assert.deepEqual(size,{width:800,height:600});assert.equal(full,false);assert.equal(scroll,420);assert.equal(value,'retained');return Buffer.from('png');}});
 try{
  const session=await manager.execute('open',{url:'https://example.com',width:1363,height:936});
  const {id}=session;
  await assert.rejects(manager.execute('open',{url:'https://example.com',width:1363,height:936}),{status:429});
  await assert.rejects(manager.execute('frame',{id:'wrong'}),{status:404});
  await manager.execute('input',{id,event:{type:'scroll',x:100,y:100,dx:0,dy:420}});
  await manager.execute('input',{id,event:{type:'text',text:'retained'}});
  await manager.execute('resize',{id,width:800,height:600});
  assert.equal((await manager.execute('capture',{id,fullPage:false})).image.toString(),'png');
  assert.equal(opened,1);
  time+=1001;await assert.rejects(manager.execute('frame',{id}),{status:410});assert.equal(closed,1);
 }finally{await manager.shutdown();}
});
