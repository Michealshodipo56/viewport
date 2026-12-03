import test from 'node:test';
import assert from 'node:assert/strict';
import {capture,validateEndpoint} from '../src/capture.js';
test('capture endpoint is optional',()=>assert.equal(validateEndpoint(' '),''));
test('accept HTTPS endpoint',()=>assert.equal(validateEndpoint('https://example.com/capture'),'https://example.com/capture'));
for(const value of ['http://example.com','javascript:alert(1)','https://user:pass@example.com','not a url'])test('reject endpoint '+value,()=>assert.throws(()=>validateEndpoint(value)));
test('missing endpoint rejects without request',async()=>assert.rejects(capture('',{},null),/Configure/));
test('capture sends JSON and returns PNG',async(t)=>{
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://example.com/capture');assert.equal(options.method,'POST');assert.equal(options.credentials,'omit');
    assert.deepEqual(JSON.parse(options.body),{url:'https://example.org',width:1920,height:1080,fullPage:false});
    return new Response(new Uint8Array([137,80,78,71]),{headers:{'Content-Type':'image/png'}});
  });
  const blob=await capture('https://example.com/capture',{url:'https://example.org',width:1920,height:1080,fullPage:false});assert.equal(blob.size,4);
});
test('non-PNG response rejects',async(t)=>{t.mock.method(globalThis,'fetch',async()=>new Response('no'));await assert.rejects(capture('https://example.com',{}),/PNG/);});
test('HTTP error is explicit',async(t)=>{t.mock.method(globalThis,'fetch',async()=>new Response('',{status:429}));await assert.rejects(capture('https://example.com',{}),/429/);});

test('empty PNG body rejects',async(t)=>{t.mock.method(globalThis,'fetch',async()=>new Response('',{headers:{'Content-Type':'image/png'}}));await assert.rejects(capture('https://example.com',{}),/empty image/);});

test('oversized image body rejects',async(t)=>{t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array(24*1024*1024+1),{headers:{'Content-Type':'image/png'}}));await assert.rejects(capture('https://example.com',{}),/too large/);});

test('forwards cancellation and disallows endpoint redirects',async(t)=>{const controller=new AbortController();t.mock.method(globalThis,'fetch',async(_url,options)=>{assert.equal(options.signal,controller.signal);assert.equal(options.redirect,'error');throw new DOMException('aborted','AbortError');});await assert.rejects(capture('https://example.com',{},controller.signal),{name:'AbortError'});});

test('accepts case-insensitive PNG content type',async(t)=>{t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array([1]),{headers:{'Content-Type':'IMAGE/PNG; charset=binary'}}));assert.equal((await capture('https://example.com',{})).size,1);});

test('reports service unavailable',async(t)=>{t.mock.method(globalThis,'fetch',async()=>new Response('',{status:502}));await assert.rejects(capture('https://example.com',{}),/502/);});

test('rejects declared oversized capture before buffering',async(t)=>{t.mock.method(globalThis,'fetch',async()=>new Response(new Uint8Array([1]),{headers:{'Content-Type':'image/png','Content-Length':String(24*1024*1024+1)}}));await assert.rejects(capture('https://example.com',{}),/too large/);});
