import test from 'node:test';
import assert from 'node:assert/strict';
import {request} from 'node:http';
import {makeProxy} from '../lib/proxy.mjs';
test('proxy denies a metadata address for both HTTP and CONNECT',async()=>{
 const proxy=makeProxy();
 await new Promise(resolve=>proxy.server.listen(0,'127.0.0.1',resolve));
 const port=proxy.server.address().port;
 try{
  const result=await new Promise((resolve,reject)=>{const req=request({host:'127.0.0.1',port,path:'http://169.254.169.254/'},res=>{res.resume();resolve(res.statusCode);});req.on('error',reject);req.end();});
  assert.equal(result,403);
  const connect=await new Promise((resolve,reject)=>{const req=request({host:'127.0.0.1',port,method:'CONNECT',path:'127.0.0.1:443'});req.on('connect',(res,socket)=>{socket.destroy();resolve(res.statusCode);});req.on('error',reject);req.end();});
  assert.equal(connect,403);
 }finally{await proxy.close();}
});
