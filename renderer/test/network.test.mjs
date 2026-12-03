import test from 'node:test';
import assert from 'node:assert/strict';
import {publicIPv4,targetUrl,resolvePublic} from '../lib/network.mjs';
for(const ip of ['127.0.0.1','10.0.0.1','100.64.0.1','169.254.169.254','172.31.255.255','192.168.0.1','192.0.2.1','198.18.0.1','224.0.0.1','255.255.255.255','::1','::ffff:127.0.0.1'])test('blocks '+ip,()=>assert.equal(publicIPv4(ip),false));
test('allows public IPv4',()=>assert.equal(publicIPv4('8.8.8.8'),true));
test('rejects private and malformed URLs',()=>{for(const s of ['http://localhost','http://0x7f000001','http://169.254.169.254','https://foo.local','https://example.com:444','https://a:b@example.com','file:///etc/passwd'])assert.throws(()=>targetUrl(s));});
test('pins resolver result and rejects mixed answers',async()=>{assert.equal(await resolvePublic('example.com',async()=>[{address:'8.8.8.8'}]),'8.8.8.8');await assert.rejects(resolvePublic('example.com',async()=>[{address:'8.8.8.8'},{address:'127.0.0.1'}]));});

test('blocks documentation, benchmarking and reserved ranges',()=>{for(const ip of ['192.0.0.9','192.0.2.255','198.19.255.255','198.51.100.2','203.0.113.4','240.0.0.1'])assert.equal(publicIPv4(ip),false);});

test('rejects empty resolver results',async()=>assert.rejects(resolvePublic('example.com',async()=>[])));

test('rejects non-IPv4 resolver answers',async()=>assert.rejects(resolvePublic('example.com',async()=>[{address:'2001:4860:4860::8888'}])));

test('does not resolve a public IPv4 literal',async()=>assert.equal(await resolvePublic('8.8.8.8',async()=>{throw Error('unexpected DNS');}),'8.8.8.8'));

test('allows standard ports and rejects cross-protocol ports',()=>{assert.equal(targetUrl('https://example.com:443/a').href,'https://example.com/a');assert.equal(targetUrl('http://example.com:80').href,'http://example.com/');assert.throws(()=>targetUrl('https://example.com:80'));assert.throws(()=>targetUrl('http://example.com:443'));});

test('rejects internal hostname with trailing DNS root dot',()=>{for(const url of ['https://private.local.','https://host.internal.','https://foo.localhost.'])assert.throws(()=>targetUrl(url));});
