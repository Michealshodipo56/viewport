export function supportsLiveCapture(){
 return typeof navigator.mediaDevices?.getDisplayMedia==='function'&&typeof globalThis.CropTarget?.fromElement==='function';
}
export function fullyVisible(element,stage){
 const r=element.getBoundingClientRect(),s=stage.getBoundingClientRect();
 return r.width>0&&r.height>0&&r.left>=Math.max(0,s.left)-1&&r.top>=Math.max(0,s.top)-1&&r.right<=Math.min(innerWidth,s.right)+1&&r.bottom<=Math.min(innerHeight,s.bottom)+1;
}
function deadline(promise,ms=5000){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Timed out waiting for the captured frame.')),ms);})]).finally(()=>clearTimeout(timer));
}
function nextFrame(video){
 return deadline(new Promise(resolve=>{
  if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(()=>resolve());
  else setTimeout(resolve,150);
 }));
}
export async function captureLive(element,stage,width,height){
 if(!supportsLiveCapture())throw new Error('This browser cannot capture a live website. Your page has not been reloaded. Mobile exact capture requires an interactive remote browser.');
 if(!fullyVisible(element,stage))throw new Error('Fit the entire preview inside the screen before capturing.');
 // Request permission synchronously from the camera click; never capture another tab.
 const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false,preferCurrentTab:true,selfBrowserSurface:'include',surfaceSwitching:'exclude',monitorTypeSurfaces:'exclude'});
 const video=document.createElement('video');
 try{
  const track=stream.getVideoTracks()[0];
  if(!track||track.getSettings().displaySurface!=='browser'||typeof track.cropTo!=='function')throw new Error('Choose the current Viewport browser tab.');
  const target=await CropTarget.fromElement(element);
  // A target created in this tab cannot crop a different tab.
  await deadline(track.cropTo(target));
  video.muted=true;video.playsInline=true;video.srcObject=stream;
  await deadline(video.play());await nextFrame(video);
  if(!fullyVisible(element,stage))throw new Error('Fit the entire preview inside the screen before capturing.');
  const sourceWidth=video.videoWidth,sourceHeight=video.videoHeight;
  if(!sourceWidth||!sourceHeight||Math.abs(sourceWidth/sourceHeight-width/height)/(width/height)>.035)throw new Error('The capture does not match the preview. Fit the preview and try again.');
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image export unavailable.');
  ctx.drawImage(video,0,0,width,height);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Image export failed.')),'image/png'));
  return {blob,sourceWidth,sourceHeight};
 }finally{stream.getTracks().forEach(track=>track.stop());video.srcObject=null;}
}
