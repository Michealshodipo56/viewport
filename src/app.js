import {presets,dimension,normalizeUrl,rotate,readSettings,saveSettings} from './model.js';
import {icon,installIcons} from './icons.js';
import {Preview} from './preview.js';
import {defaultCaptureEndpoint} from './config.js';
import {capture,validateEndpoint,download} from './capture.js';
const $=id=>document.getElementById(id);
let storage;try{storage=window.localStorage;}catch{storage=null;}
const state={width:1920,height:1080,preset:'desktop',url:'',mode:'live',settings:readSettings(storage,defaultCaptureEndpoint),controller:null,blob:null,objectUrl:null,request:0};
installIcons();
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
  if(state.mode==='capture'&&state.url) render();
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
function release(){if(state.objectUrl)URL.revokeObjectURL(state.objectUrl);state.objectUrl=null;state.blob=null;$('save').disabled=true;}
function cancel(){state.controller?.abort();state.controller=null;state.request++;}
function idle(){preview.clear();$('empty').hidden=false;}
function switchMode(mode){
  state.mode=mode;
  $('live-mode').setAttribute('aria-pressed',String(mode==='live'));
  $('capture-mode').setAttribute('aria-pressed',String(mode==='capture'));
  if(state.url)render();else status(mode==='capture'?'Capture uses an optional remote screenshot endpoint.':'Ready to preview.');
}
$('live-mode').addEventListener('click',()=>switchMode('live'));
$('capture-mode').addEventListener('click',()=>switchMode('capture'));
async function render(){
  cancel();release();
  if(!state.url){idle();return;}
  $('refresh').disabled=false;$('empty').hidden=true;
  if(state.mode==='live'){
    preview.live(state.url);
    status('Live preview requested. Blank screen? The website may block embedding; try Capture or Open original.');
    return;
  }
  preview.clear();
  if(!state.settings.endpoint){idle();status('Configure a trusted capture endpoint in Settings to use Capture.',true);return;}
  const current=state.request;
  state.controller=new AbortController();
  status('Capturing '+state.width+' × '+state.height+'…');
  const controller=state.controller;
  const timer=setTimeout(()=>controller.abort(),40000);
  try{
    const blob=await capture(state.settings.endpoint,{url:state.url,width:state.width,height:state.height,fullPage:false},controller.signal);
    if(current!==state.request)return;
    state.blob=blob;state.objectUrl=URL.createObjectURL(blob);
    preview.snapshot(state.objectUrl);$('save').disabled=false;
    status('Screenshot ready. This is a static capture, not an interactive page.');
  }catch(e){if(current!==state.request)return;idle();status(e.name==='AbortError'?'Capture timed out. Try again.':e.message,true);}
  finally{clearTimeout(timer);if(current===state.request)state.controller=null;}
}
$('url-form').addEventListener('submit',e=>{
  e.preventDefault();
  try{
    const url=normalizeUrl($('url').value);
    if(new URL(url).origin===location.origin)throw new Error('Choose a different website to preview.');
    state.url=url;$('url').value=url;$('open-site').href=url;$('open-site').hidden=false;render();
  }catch(e){status(e.message,true);}
});
$('refresh').addEventListener('click',render);
$('save').addEventListener('click',()=>{if(state.blob)download(state.blob,'viewport-'+state.width+'x'+state.height+'.png');});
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
  $('theme').value=state.settings.theme;$('endpoint').value=state.settings.endpoint;$('settings-error').textContent='';dialog.showModal();
});
$('close-settings').addEventListener('click',()=>dialog.close());
$('settings-form').addEventListener('submit',e=>{
  e.preventDefault();
  try{
    state.settings={theme:$('theme').value,endpoint:validateEndpoint($('endpoint').value)};
    saveSettings(storage,state.settings);setTheme(state.settings.theme);dialog.close();
    if(state.mode==='capture'&&state.url)render();
  }catch(error){$('settings-error').textContent=error.message;}
});
window.addEventListener('pagehide',()=>{cancel();release();});
setSize(state.width,state.height,state.preset);
