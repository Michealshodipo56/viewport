import test from 'node:test';
import assert from 'node:assert/strict';
import {clampRegion,regionFromPoints} from '../src/crop.js';
test('preserves valid pixel region',()=>assert.deepEqual(clampRegion({x:100,y:200,width:800,height:600},1920,5000),{x:100,y:200,width:800,height:600}));
test('bounds selection at right and bottom edge',()=>assert.deepEqual(clampRegion({x:1800,y:4900,width:800,height:600},1920,5000),{x:1800,y:4900,width:120,height:100}));
test('supports dragging in reverse direction',()=>assert.deepEqual(regionFromPoints({x:900,y:700},{x:100,y:200},1920,1080),{x:100,y:200,width:800,height:500}));
test('rejects invalid crop coordinates',()=>assert.throws(()=>clampRegion({x:NaN,y:0,width:10,height:10},100,100)));
