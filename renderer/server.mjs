import {createServer} from 'node:http';
import {makeProxy} from './lib/proxy.mjs';
import {parseCapture,readJson} from './lib/input.mjs';
import {createLimiter} from './lib/limiter.mjs';
import {createSessions,validAccess} from './lib/sessions.mjs';
import {captureInWorker} from './lib/worker.mjs';
const origin=process.env.VIEWPORT_ORIGIN;
if(!origin||!/^https:\/\/[^/]+$/.test(origin))throw new Error('Set VIEWPORT_ORIGIN to the exact HTTPS frontend origin.');
const proxy=makeProxy();
await new Promise(resolve=>proxy.server.listen(0,'127.0.0.1',resolve));
const proxyAddress='http://127.0.0.1:'+proxy.server.address().port;
const limiter=createLimiter();
const sessionKey=process.env.VIEWPORT_SESSION_KEY;
const sessions=createSessions({proxy:proxyAddress});
const server=createServer({requestTimeout:35000,headersTimeout:10000,maxHeaderSize:8192},async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.url==='/health'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'application/json'});res.end('{"ok":true}');return;}
 const action=/^\/session\/(open|frame|input|resize|capture|reload|close)$/.exec(req.url)?.[1];
 if((req.url!=='/capture'&&!action)||req.headers.origin!==origin){res.writeHead(403);res.end('Forbidden');return;}
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
 if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Max-Age':'600'});res.end();return;}
 if(req.method!=='POST'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){res.writeHead(405);res.end();return;}
 if(action){
  if(!validAccess(req.headers.authorization,sessionKey)){res.writeHead(401);res.end('Unauthorized.');return;}
  let input;try{input=await readJson(req,8192);}catch{res.writeHead(400);res.end('Invalid session request.');return;}
  try{
   const result=await sessions.execute(action,input);
   if(result.image){res.writeHead(200,{'Content-Type':result.type,'Content-Length':result.image.length});res.end(result.image);}
   else{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(result));}
  }catch(error){res.writeHead(error.status||502,{'Content-Type':'text/plain; charset=utf-8'});res.end(error.status?error.message:'Remote browser operation failed.');}
  return;
 }
 const release=limiter.acquire(req.socket.remoteAddress||'unknown');
 if(!release){res.writeHead(429,{'Retry-After':'15'});res.end('Renderer busy.');return;}
 try{
  let input;try{input=parseCapture(await readJson(req));}catch{res.writeHead(400);res.end('Invalid capture request.');return;}
  const png=await captureInWorker(input,proxyAddress);
  res.writeHead(200,{'Content-Type':'image/png','Content-Length':png.length});res.end(png);
 }catch{if(!res.headersSent)res.writeHead(502);res.end('Unable to capture website.');}
 finally{release();}
});
server.listen(Number(process.env.PORT)||4174,process.env.HOST||'127.0.0.1');
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{server.close();void sessions.shutdown().finally(()=>proxy.close());});
