import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCapture} from '../lib/input.mjs';
const valid={url:'https://example.com',width:1920,height:1080,fullPage:false};
test('accept desktop screenshot',()=>assert.deepEqual(parseCapture(valid),{url:'https://example.com/',width:1920,height:1080,fullPage:false}));
for(const patch of [{width:239},{height:4097},{width:1.5},{width:4096,height:4096},{fullPage:'true'},{url:'http://127.0.0.1'}])test('reject '+JSON.stringify(patch),()=>assert.throws(()=>parseCapture({...valid,...patch})));

test('accepts UHD 4K',()=>assert.deepEqual(parseCapture({...valid,width:3840,height:2160,fullPage:false}),{url:'https://example.com/',width:3840,height:2160,fullPage:false}));

test('rejects missing, null and string dimensions',()=>{for(const v of [null,{}, {...valid,width:'1920'}, {...valid,height:null}])assert.throws(()=>parseCapture(v));});

test('rejects URL larger than input budget',()=>assert.throws(()=>parseCapture({...valid,url:'https://example.com/'+ 'x'.repeat(2048)})));

test('reads bounded JSON from chunks',async()=>{const {readJson}=await import('../lib/input.mjs');const {Readable}=await import('node:stream');assert.deepEqual(await readJson(Readable.from([Buffer.from('{"a":'),Buffer.from('1}')])),{a:1});await assert.rejects(readJson(Readable.from([Buffer.from('{')])));});

test('rejects request streams exceeding byte limit',async()=>{const {readJson}=await import('../lib/input.mjs');const {Readable}=await import('node:stream');await assert.rejects(readJson(Readable.from([Buffer.from('123'),Buffer.from('456')]),5),/too large/);});

test('accepts full-page mode',()=>assert.equal(parseCapture({...valid,fullPage:true}).fullPage,true));
