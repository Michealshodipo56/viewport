import test from 'node:test';
import assert from 'node:assert/strict';
import {fullPageClip} from '../lib/capture-size.mjs';
test('full-page clip extends below viewport without changing layout width',()=>assert.deepEqual(fullPageClip(1920,1080,5000),{x:0,y:0,width:1920,height:5000}));
test('short pages preserve viewport size',()=>assert.equal(fullPageClip(390,844,200).height,844));
test('fractional page height rounds up',()=>assert.equal(fullPageClip(390,844,901.1).height,902));
test('rejects giant pages and invalid measurements',()=>{for(const height of [16001,Infinity,NaN])assert.throws(()=>fullPageClip(390,844,height));assert.throws(()=>fullPageClip(3840,2160,10000));});
