import {createServer,request} from 'node:http';
import {connect} from 'node:net';
import {targetUrl,resolvePublic} from './network.mjs';
const forbidden=new Set(['proxy-authorization','proxy-connection','connection','upgrade','keep-alive','te','trailer','transfer-encoding']);
function clean(headers){const result={};for(const [name,value] of Object.entries(headers))if(!forbidden.has(name)&&value!==undefined)result[name]=value;return result;}
export function makeProxy(){
 const sockets=new Set();
 const server=createServer(async(req,res)=>{
  try{
   const url=targetUrl(req.url);
   if(url.protocol!=='http:')throw new Error('Invalid proxy request.');
   const address=await resolvePublic(url.hostname);
   const outgoing=request({hostname:address,port:80,path:url.pathname+url.search,method:req.method,headers:{...clean(req.headers),host:url.host},timeout:12000},upstream=>{
    res.writeHead(upstream.statusCode||502,clean(upstream.headers));upstream.pipe(res);
   });
   outgoing.on('timeout',()=>outgoing.destroy());outgoing.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});
   req.on('aborted',()=>outgoing.destroy());res.on('close',()=>outgoing.destroy());req.pipe(outgoing);
  }catch{res.writeHead(403);res.end('Blocked destination');}
 });
 server.on('connect',async(req,client,head)=>{
  try{
   const url=targetUrl('https://'+req.url);
   const address=await resolvePublic(url.hostname);
   if(client.destroyed)return;
   const upstream=connect({host:address,port:443});
   upstream.setTimeout(20000,()=>upstream.destroy());client.setTimeout(20000,()=>client.destroy());
   upstream.once('connect',()=>{client.write('HTTP/1.1 200 Connection Established\r\n\r\n');if(head.length)upstream.write(head);client.pipe(upstream);upstream.pipe(client);});
   upstream.on('error',()=>client.destroy());client.on('error',()=>upstream.destroy());
   client.on('close',()=>upstream.destroy());upstream.on('close',()=>client.destroy());
  }catch{client.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');}
 });
 server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
 server.on('upgrade',(_req,socket)=>socket.destroy());
 return {server,close(){for(const socket of sockets)socket.destroy();return new Promise(resolve=>server.close(resolve));}};
}
