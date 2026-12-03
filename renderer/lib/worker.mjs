import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const workerPath=fileURLToPath(new URL('./capture-worker.mjs',import.meta.url));
export function captureInWorker(input,proxy,timeout=35000){
 return new Promise((resolve,reject)=>{
  const detached=process.platform!=='win32';
  const child=fork(workerPath,[],{detached,stdio:['ignore','ignore','ignore','ipc'],serialization:'advanced'});
  let settled=false;
  const stop=()=>{if(child.pid){try{if(detached)process.kill(-child.pid,'SIGKILL');else child.kill('SIGKILL');}catch{child.kill();}}};
  const finish=(error,png)=>{if(settled)return;settled=true;clearTimeout(timer);stop();if(error)reject(error);else resolve(png);};
  const timer=setTimeout(()=>finish(new Error('Capture deadline exceeded.')),timeout);
  child.on('error',error=>finish(error));
  child.on('exit',()=>finish(new Error('Capture worker exited.')));
  child.on('message',message=>{if(message?.ok&&Buffer.isBuffer(message.png))finish(null,message.png);else finish(new Error('Capture failed.'));});
  child.send({input,proxy},error=>{if(error)finish(error);});
 });
}
