import {presets,DEFAULT_VIEWPORT,dimension,normalizeUrl,rotate,readSettings,saveSettings} from './model.js';
import {icon,installIcons} from './icons.js';
import {RemoteSession,pointAt} from './remote-session.js';
import {Preview} from './preview.js';
import {captureLive,supportsLiveCapture} from './live-capture.js';
import {installCropDialog} from './crop-dialog.js';
import {defaultCaptureEndpoint} from './config.js';
import {validateEndpoint,download} from './capture.js';
const $=id=>document.getElementById(id);
let storage;try{storage=window.localStorage;}catch{storage=null;}
const state={...DEFAULT_VIEWPORT,preset:'desktop',url:'',mode:'live',settings:readSettings(storage,defaultCaptureEndpoint),controller:null,blob:null,objectUrl:null,request:0,fullPage:false,imageSize:null};
let remote=null,remoteKey='',remoteClose=Promise.resolve(),remoteFrameUrl=null,remoteReady=false;
installIcons();
const cropDialog=installCropDialog();
const preview=new Preview($('stage'),$('surface'),$('frame'),$('snapshot'),(scale,fitted)=>{
  $('scale').textContent=Math.round(scale*100)+'%';
  $('fit').setAttribute('aria-pressed',String(fitted));
});
function status(message,error=false){$('status').textContent=message;$('status').classList.toggle('error',error);}
function setTheme(theme){document.documentElement.dataset.theme=theme;document.querySelector('meta[name=theme-color]').content=theme==='light'?'#f3f3ee':'#151719';}
setTheme(state.settings.theme);
for(const p of presets){
  const button=document.createElement('button');
  button.type='button';button.className='device';button.dataset.preset=p.id;
  button.innerHTML=icon(p.icon)+'<span>'+p.label+'</span>';
  button.title=p.width+' × '+p.height;
  button.addEventListener('click',()=>setSize(p.width,p.height,p.id));
  $('devices').append(button);
}
function setSize(width,height,id=null){
  state.width=width;state.height=height;
  state.preset=id??presets.find(p=>p.width===width&&p.height===height)?.id??null;
  $('width').value=width;$('height').value=height; $('width').removeAttribute('aria-invalid');$('height').removeAttribute('aria-invalid');$('resolution').textContent=width+' × '+height;
  for(const b of $('devices').children)b.setAttribute('aria-pressed',String(b.dataset.preset===state.preset));
  preview.size(width,height);preview.fit();
  if(remote&&state.mode==='live'){
    if(!remoteReady){status('Remote browser is busy. The selected size will be applied when it is ready.');return;}
    const session=remote;release();remoteReady=false;cameraState(true);
    (async()=>{await session.resize(width,height);while(remote===session&&(session.width!==state.width||session.height!==state.height))await session.resize(state.width,state.height);})().then(()=>{if(remote===session){remoteReady=true;cameraState();status('Remote viewport updated.');}}).catch(e=>{if(remote===session){status(e.message,true);cameraState();}});
  }else if(state.mode==='capture'&&state.url) render();
  else if(state.url)status('Viewport updated to '+width+' × '+height+'.')
}
function custom(){
  let invalid=false;
  for(const id of ['width','height']){try{dimension($(id).value);$(id).removeAttribute('aria-invalid');}catch{invalid=true;$(id).setAttribute('aria-invalid','true');}}
  if(invalid){status('Dimensions must be whole numbers from 240 to 4096.',true);return;}
  setSize(dimension($('width').value),dimension($('height').value));if(!state.url)status('Ready to preview.');
}
$('width').addEventListener('change',custom);$('height').addEventListener('change',custom);
for(const id of ['width','height'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur();}});
$('rotate').addEventListener('click',()=>{const d=rotate(state.width,state.height);setSize(d.width,d.height);});
$('zoom-in').addEventListener('click',()=>preview.adjust(1.25));
$('zoom-out').addEventListener('click',()=>preview.adjust(.8));
$('fit').addEventListener('click',()=>preview.fit());
function cameraState(busy=false){const label=state.mode==='capture'&&state.blob?'Download capture':'Take screenshot';$('save').disabled=busy||!state.url||Boolean(remote&&!remoteReady);$('save').title=label;$('save').setAttribute('aria-label',label);}
function rendererNotice(){ $('renderer-notice').hidden=state.mode!=='capture'||Boolean(state.settings.endpoint); }
function release(){cropDialog.close();state.imageSize=null;$('crop').disabled=true;if(state.objectUrl)URL.revokeObjectURL(state.objectUrl);state.objectUrl=null;state.blob=null;cameraState();}
function cancel(){state.controller?.abort();state.controller=null;state.request++;}
function stopRemote(){
 const previous=remote;remote=null;remoteReady=false;
 if(previous)remoteClose=remoteClose.then(()=>previous.stop());
 if(remoteFrameUrl)URL.revokeObjectURL(remoteFrameUrl);remoteFrameUrl=null;
 $('snapshot').classList.remove('remote-active');setKeyboard(false);$('remote-keyboard').hidden=true;
}
function idle(){preview.clear();$('empty').hidden=false;}
function switchMode(mode){
  state.mode=mode;
  $('live-capture-help').hidden=true;
  rendererNotice();
  $('capture-tools').hidden=mode!=='capture';
  $('live-mode').setAttribute('aria-pressed',String(mode==='live'));
  $('capture-mode').setAttribute('aria-pressed',String(mode==='capture'));
  if(state.url)render();else status(mode==='capture'?'Capture uses an optional remote screenshot endpoint.':'Ready to preview.');
}
$('live-mode').addEventListener('click',()=>switchMode('live'));
$('capture-mode').addEventListener('click',()=>switchMode('capture'));
$('capture-scope').addEventListener('change',()=>{state.fullPage=$('capture-scope').value==='full';if(state.url&&state.mode==='capture')render();});
$('crop').addEventListener('click',async()=>{try{if(state.objectUrl)await cropDialog.open(state.objectUrl,'viewport-'+state.width+'x'+state.height);}catch(e){status(e.message,true);}});
async function render(){
  cancel();stopRemote();release();rendererNotice();
  $('capture-tools').hidden=state.mode!=='capture';
  if(!state.url){idle();return;}
  $('refresh').disabled=false;$('empty').hidden=true;
  if(state.mode==='live'){
    if(state.settings.endpoint){
      const request=state.request;preview.clear();status('Connecting interactive desktop browser…');cameraState(true);
      try{
        await remoteClose;if(request!==state.request)return;
        let session;
        session=new RemoteSession(state.settings.endpoint,remoteKey,{
          frame:async(blob,width,height)=>{
            if(remote!==session||request!==state.request)return;
            const src=URL.createObjectURL(blob),img=new Image();img.src=src;
            try{await img.decode();if(img.naturalWidth!==width||img.naturalHeight!==height)throw new Error('Remote frame dimensions mismatch.');}
            catch(error){URL.revokeObjectURL(src);throw error;}
            if(remote!==session||request!==state.request){URL.revokeObjectURL(src);return;}
            const first=!remoteFrameUrl;
            if(remoteFrameUrl)URL.revokeObjectURL(remoteFrameUrl);remoteFrameUrl=src;
            if(first)preview.snapshot(src,width,height);else $('snapshot').src=src;
            $('snapshot').classList.add('remote-active');
          },
          error:error=>{if(remote===session){remoteReady=false;cameraState(true);status(error.message+' Refresh to reconnect.',true);}}
        });
        remote=session;await session.open(state.url,state.width,state.height);
        while(remote===session&&(session.width!==state.width||session.height!==state.height))await session.resize(state.width,state.height);
        if(remote!==session||request!==state.request)return;
        remoteReady=true;$('remote-keyboard').hidden=false;$('capture-tools').hidden=false;cameraState();status('Interactive desktop ready. Camera captures this same page.');
      }catch(error){if(request===state.request){stopRemote();idle();cameraState();status(error.message,true);}}
      return;
    }
    preview.live(state.url);
    status('Live preview requested. Blank screen? The website may block embedding; try Capture or Open original.');
    return;
  }
  preview.clear();
  if(!state.settings.endpoint){idle();status('Screenshot service is not connected.',true);return;}
  const current=state.request;
  cameraState(true);
  const fullPage=state.fullPage;
  status('Capturing '+(fullPage?'entire page at ':'visible screen at ')+state.width+' × '+state.height+'…');
  try{
    // Capture mode starts an explicitly fresh, short-lived browser session.
    const session=new RemoteSession(state.settings.endpoint,remoteKey,{frame:async()=>{},error:()=>{}});
    let blob;
    try{await remoteClose;if(current!==state.request)return;await session.open(state.url,state.width,state.height,{interactive:false});blob=await session.capture(fullPage);}finally{await session.stop();}
    if(current!==state.request)return;
    const src=URL.createObjectURL(blob);
    const image=new Image();image.src=src;
    try{await image.decode();}catch{URL.revokeObjectURL(src);throw new Error('Renderer returned an invalid image.');}
    if(current!==state.request){URL.revokeObjectURL(src);return;}
    if(image.naturalWidth!==state.width||image.naturalHeight<1||image.naturalHeight>16000||image.naturalWidth*image.naturalHeight>24_000_000||(!fullPage&&image.naturalHeight!==state.height)){URL.revokeObjectURL(src);throw new Error('Renderer returned unexpected screenshot dimensions.');}
    state.blob=blob;state.objectUrl=src;state.imageSize={width:image.naturalWidth,height:image.naturalHeight};
    preview.snapshot(src,image.naturalWidth,image.naturalHeight,fullPage);cameraState();$('crop').disabled=false;
    status((fullPage?'Entire page':'Visible screen')+' ready · '+image.naturalWidth+' × '+image.naturalHeight+' PNG. Download or select an area.');
  }catch(e){if(current!==state.request)return;idle();status(e.name==='AbortError'?'Capture timed out. Try again.':e.message,true);}
  finally{if(current===state.request)cameraState();}
}
$('url-form').addEventListener('submit',e=>{
  e.preventDefault();
  try{
    const url=normalizeUrl($('url').value);
    if(new URL(url).origin===location.origin)throw new Error('Choose a different website to preview.');
    $('live-capture-help').hidden=true;state.url=url;$('url').value=url;$('open-site').href=url;$('open-site').hidden=false;render();
  }catch(e){status(e.message,true);}
});
$('refresh').addEventListener('click',()=>{if(remote&&remoteReady)remote.reload().catch(e=>status(e.message,true));else render();});
function sendRemote(event){const session=remote;if(session&&remoteReady)session.input(event).catch(e=>{if(remote===session)status(e.message,true);});}
function setKeyboard(open){
 $('remote-controls').hidden=!open;
 $('remote-keyboard').setAttribute('aria-expanded',String(open));
 $('remote-keyboard').setAttribute('aria-label',open?'Hide keyboard':'Show keyboard');
 $('remote-keyboard').title=open?'Hide keyboard':'Show keyboard';
 if(!open)$('remote-text').value='';
}
$('remote-keyboard').addEventListener('click',()=>{
 if(!remoteReady)return;
 const open=$('remote-controls').hidden;setKeyboard(open);
 if(open)$('remote-text').focus();
});
const remoteImage=$('snapshot');let touchStart=null;
remoteImage.addEventListener('pointerdown',e=>{if(!remoteReady||!e.isPrimary)return;e.preventDefault();touchStart={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,dragging:false,pointer:e.pointerId,session:remote};remoteImage.setPointerCapture(e.pointerId);});
function scrollGesture(e){
 const start=touchStart;
 if(!remoteReady||!start||start.session!==remote||e.pointerId!==start.pointer)return;
 if(!start.dragging&&Math.hypot(start.x-e.clientX,start.y-e.clientY)<7)return;
 start.dragging=true;
 const rect=remoteImage.getBoundingClientRect();
 const p=pointAt(rect,start.lastX,start.lastY,state.width,state.height);
 const dx=(start.lastX-e.clientX)*state.width/rect.width,dy=(start.lastY-e.clientY)*state.height/rect.height;
 start.lastX=e.clientX;start.lastY=e.clientY;
 if(dx||dy)sendRemote({type:'scroll',...p,dx:Math.max(-4000,Math.min(4000,dx)),dy:Math.max(-4000,Math.min(4000,dy))});
}
remoteImage.addEventListener('pointermove',e=>{if(e.isPrimary)scrollGesture(e);});
remoteImage.addEventListener('pointerup',e=>{
 if(!e.isPrimary||!touchStart||e.pointerId!==touchStart.pointer)return;
 const start=touchStart;
 scrollGesture(e);touchStart=null;
 if(remoteReady&&start.session===remote&&!start.dragging)sendRemote({type:'click',...pointAt(remoteImage.getBoundingClientRect(),e.clientX,e.clientY,state.width,state.height)});
});
remoteImage.addEventListener('pointercancel',()=>{touchStart=null;});
remoteImage.addEventListener('wheel',e=>{if(!remoteReady)return;e.preventDefault();sendRemote({type:'scroll',...pointAt(remoteImage.getBoundingClientRect(),e.clientX,e.clientY,state.width,state.height),dx:Math.max(-4000,Math.min(4000,e.deltaX)),dy:Math.max(-4000,Math.min(4000,e.deltaY))});},{passive:false});
$('remote-text').addEventListener('change',e=>{const text=e.target.value;if(text){sendRemote({type:'text',text});e.target.value='';}});
$('remote-enter').addEventListener('click',()=>sendRemote({type:'key',key:'Enter'}));
$('remote-backspace').addEventListener('click',()=>sendRemote({type:'key',key:'Backspace'}));
$('save').addEventListener('click',async()=>{
 if(!state.url)return;
 if(remote){
  const session=remote,{width,height}=state,fullPage=state.fullPage;
  if(!remoteReady)return;cameraState(true);
  try{
    const blob=await session.capture(fullPage);
    if(remote!==session||width!==state.width||height!==state.height)return;
    const src=URL.createObjectURL(blob),img=new Image();img.src=src;
    try{await img.decode();if(img.naturalWidth!==width||(!fullPage&&img.naturalHeight!==height)||img.naturalHeight>16000||width*img.naturalHeight>24_000_000)throw new Error('Unexpected screenshot dimensions.');}
    catch(error){URL.revokeObjectURL(src);throw error;}
    if(remote!==session||width!==state.width||height!==state.height){URL.revokeObjectURL(src);return;}
    if(state.objectUrl)URL.revokeObjectURL(state.objectUrl);state.objectUrl=src;state.blob=blob;state.imageSize={width:img.naturalWidth,height:img.naturalHeight};$('crop').disabled=false;
    download(blob,'viewport-live-'+width+'x'+img.naturalHeight+(fullPage?'-full':'')+'.png');status('Current remote page captured · '+width+' × '+img.naturalHeight+' PNG.');
  }catch(error){if(remote===session)status(error.message,true);}
  finally{if(remote===session)cameraState();}
  return;
 }
 if(state.mode==='capture'){
  if(state.blob)download(state.blob,'viewport-'+state.imageSize.width+'x'+state.imageSize.height+(state.fullPage?'-full':'')+'.png');
  else render();
  return;
 }
 if(!supportsLiveCapture()){
  status('Live screenshot is unavailable in this browser. The current page is preserved. Capture mode makes a fresh remote screenshot; it cannot preserve your current page state.',true);
  $('live-capture-help').hidden=false;
  return;
 }
 const request=state.request,{width,height}=state;
 cameraState(true);$('live-capture-help').hidden=true;
 try{
  const {blob,sourceWidth,sourceHeight}=await captureLive($('surface'),$('stage'),width,height);
  if(request!==state.request||state.mode!=='live'||width!==state.width||height!==state.height){status('Preview changed during capture. Please try again.',true);return;}
  download(blob,'viewport-live-'+width+'x'+height+'.png');
  status('Current page captured · '+width+' × '+height+' PNG'+(sourceWidth<width||sourceHeight<height?' (scaled from visible screen pixels).':'.'));
 }catch(error){if(request===state.request)status(error.name==='NotAllowedError'?'Screen sharing was cancelled. Your live page is unchanged.':error.message,true);}
 finally{if(request===state.request)cameraState();}
});
const canvas=document.querySelector('.canvas');
$('fullscreen').addEventListener('click',async()=>{
  if(document.fullscreenElement){await document.exitFullscreen();return;}
  if(canvas.classList.contains('pseudo-fullscreen')){canvas.classList.remove('pseudo-fullscreen');return;}
  try{if(!canvas.requestFullscreen)throw new Error();await canvas.requestFullscreen();}
  catch{canvas.classList.add('pseudo-fullscreen');}
});
function fullscreenState(){const active=Boolean(document.fullscreenElement)||canvas.classList.contains('pseudo-fullscreen');$('fullscreen').setAttribute('aria-pressed',String(active));$('fullscreen').setAttribute('aria-label',active?'Exit fullscreen':'Fullscreen');$('fullscreen').title=active?'Exit fullscreen':'Fullscreen';}
document.addEventListener('fullscreenchange',fullscreenState);
new MutationObserver(fullscreenState).observe(canvas,{attributes:true,attributeFilter:['class']});
document.addEventListener('keydown',e=>{if(e.key==='Escape')canvas.classList.remove('pseudo-fullscreen');});fullscreenState();
const dialog=$('settings');
$('settings-button').addEventListener('click',()=>{
  $('remote-key').value=remoteKey;$('theme').value=state.settings.theme;$('endpoint').value=state.settings.endpoint;$('settings-error').textContent='';dialog.showModal();
});
$('fresh-capture').addEventListener('click',()=>switchMode('capture'));
$('configure-renderer').addEventListener('click',()=>{$('settings-button').click();$('endpoint').focus();});
$('close-settings').addEventListener('click',()=>dialog.close());
$('settings-form').addEventListener('submit',e=>{
  e.preventDefault();
  try{
    const key=$('remote-key').value.trim();if(key&&key.length<32)throw new Error('Remote access key must contain at least 32 characters.');
    const endpoint=validateEndpoint($('endpoint').value);if(key&&remoteKey===key&&endpoint!==state.settings.endpoint)throw new Error('Clear the previous access key before changing renderer endpoints.');
    const changed=key!==remoteKey||endpoint!==state.settings.endpoint;
    state.settings={theme:$('theme').value,endpoint};
    remoteKey=key;$('remote-key').value='';saveSettings(storage,state.settings);setTheme(state.settings.theme);dialog.close();rendererNotice();
    if(state.url&&(state.mode==='capture'||changed))render();
  }catch(error){$('settings-error').textContent=error.message;}
});
window.addEventListener('pagehide',()=>{cancel();stopRemote();release();});
setSize(state.width,state.height,state.preset);
