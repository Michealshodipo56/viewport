import test from 'node:test';
import assert from 'node:assert/strict';
import {pointAt} from '../src/remote-session.js';
test('touch coordinates map onto the selected desktop dimensions',()=>{
 const rect={left:10,top:20,width:340.75,height:234};
 assert.deepEqual(pointAt(rect,180.375,137,1363,936),{x:681.5,y:468});
 assert.deepEqual(pointAt(rect,500,400,1363,936),{x:1362,y:935});
});
