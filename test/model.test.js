import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeUrl,dimension,presets,fitScale,zoomScale,rotate,readSettings,saveSettings} from '../src/model.js';
test('normalizes a domain and preserves path and query',()=>assert.equal(normalizeUrl(' example.com/a?q=1 '),'https://example.com/a?q=1'));
test('supports explicit HTTPS and HTTP',()=>{assert.equal(normalizeUrl('http://example.com'),'http://example.com/');assert.equal(normalizeUrl('https://example.com'),'https://example.com/');});
for(const url of ['','javascript:alert(1)','file:///etc/passwd','https://user:pass@example.com','http://localhost','http://127.0.0.1','http://10.0.0.1','http://192.168.0.2','http://172.16.0.1','http://169.254.169.254']){
  test('rejects unsafe or invalid input '+url,()=>assert.throws(()=>normalizeUrl(url)));
}
test('preset IDs are unique and dimensions supported',()=>{assert.equal(new Set(presets.map(p=>p.id)).size,presets.length);for(const p of presets){assert.equal(dimension(p.width),p.width);assert.equal(dimension(p.height),p.height);}});
for(const n of ['',239,4097,1.5,'abc',Infinity])test('rejects invalid dimension '+n,()=>assert.throws(()=>dimension(n)));
test('accepts bounds',()=>{assert.equal(dimension('240'),240);assert.equal(dimension('4096'),4096);});
test('fit constrains both axes and never upscales',()=>{assert.equal(fitScale(960,540,1920,1080),.5);assert.equal(fitScale(500,100,100,200),.5);assert.equal(fitScale(1000,1000,500,500),1);});
test('zoom clamps and rotate swaps',()=>{assert.equal(zoomScale(3),2);assert.equal(zoomScale(0),.05);assert.deepEqual(rotate(1920,1080),{width:1080,height:1920});});
test('settings tolerate broken and blocked storage',()=>{assert.deepEqual(readSettings({getItem:()=>'{'}),{theme:'dark',endpoint:''});assert.doesNotThrow(()=>saveSettings({setItem(){throw Error();}},{}));});
test('settings roundtrip',()=>{let value;const storage={setItem(k,v){value=v;},getItem(){return value;}};saveSettings(storage,{theme:'light',endpoint:'https://example.com/capture'});assert.deepEqual(readSettings(storage),{theme:'light',endpoint:'https://example.com/capture'});});

test('normalizes a bare hostname with port',()=>assert.equal(normalizeUrl('example.com:443/a'),'https://example.com/a'));

test('rejects local DNS suffixes',()=>{for(const url of ['http://foo.local','http://foo.internal','http://foo.localhost','http://foo.local.'])assert.throws(()=>normalizeUrl(url));});

test('rejects numeric loopback representations',()=>{for(const url of ['http://2130706433','http://0x7f000001','http://127.1','http://[::1]'])assert.throws(()=>normalizeUrl(url));});

test('rejects CGNAT boundary addresses',()=>{for(const url of ['http://100.64.0.1','http://100.127.255.254'])assert.throws(()=>normalizeUrl(url));assert.equal(normalizeUrl('https://100.128.0.1'),'https://100.128.0.1/');});

test('preserves hash routing and encoded query',()=>assert.equal(normalizeUrl('https://example.com/?q=a%20b#section'),'https://example.com/?q=a%20b#section'));

test('null storage and malformed settings fall back safely',()=>{assert.deepEqual(readSettings(null),{theme:'dark',endpoint:''});assert.deepEqual(readSettings({getItem:()=>JSON.stringify({theme:'blue',endpoint:9})}),{theme:'dark',endpoint:''});});

test('fits desktop viewport on narrow screen',()=>assert.equal(fitScale(328,400,1920,1080),328/1920));

test('rotating twice restores custom dimensions',()=>{const d=rotate(800,600);assert.deepEqual(rotate(d.width,d.height),{width:800,height:600});});

test('fit remains finite for hidden or invalid stage dimensions',()=>{assert.equal(fitScale(0,0,1920,1080),.01);assert.equal(fitScale(NaN,300,1920,1080),.01);assert.equal(fitScale(300,300,0,1080),.01);});

test('uses configured default capture endpoint unless a local override exists',()=>{const endpoint='https://renderer.example.com/capture';assert.equal(readSettings(null,endpoint).endpoint,endpoint);assert.equal(readSettings({getItem:()=>'{"endpoint":""}'},endpoint).endpoint,endpoint);assert.equal(readSettings({getItem:()=>'{"endpoint":"https://other.example.com/capture"}'},endpoint).endpoint,'https://other.example.com/capture');});

test('desktop default is 1363 by 936 and Full HD remains selectable',async()=>{const {DEFAULT_VIEWPORT,presets}=await import('../src/model.js');assert.deepEqual(DEFAULT_VIEWPORT,{width:1363,height:936});assert.ok(presets.some(p=>p.width===1920&&p.height===1080));});
