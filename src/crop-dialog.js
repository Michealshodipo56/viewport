import {clampRegion,regionFromPoints,cropImage} from './crop.js';
import {download} from './capture.js';
export function installCropDialog(){
 const $=id=>document.getElementById(id);
 const dialog=$('crop-dialog'),picture=$('crop-picture'),image=$('crop-image'),selection=$('crop-selection');
 const fields=['x','y','width','height'];let region,start=null,active=false,filename='viewport';
 const enableDraw=value=>{active=value;picture.classList.toggle('selecting',value);$('draw-crop').setAttribute('aria-pressed',String(value));$('draw-crop').textContent=value?'Cancel drawing':'Draw selection';};
 function paint(next){
  region=clampRegion(next,image.naturalWidth,image.naturalHeight);
  for(const key of fields)$('crop-'+key).value=region[key];
  Object.assign(selection.style,{left:region.x/image.naturalWidth*100+'%',top:region.y/image.naturalHeight*100+'%',width:region.width/image.naturalWidth*100+'%',height:region.height/image.naturalHeight*100+'%'});
 }
 function point(event){const rect=image.getBoundingClientRect();return {x:Math.max(0,Math.min(image.naturalWidth,(event.clientX-rect.left)/rect.width*image.naturalWidth)),y:Math.max(0,Math.min(image.naturalHeight,(event.clientY-rect.top)/rect.height*image.naturalHeight))};}
 function readFields(){const values=Object.fromEntries(fields.map(key=>[key,$('crop-'+key).valueAsNumber]));paint(values);}
 $('draw-crop').addEventListener('click',()=>enableDraw(!active));
 picture.addEventListener('pointerdown',e=>{if(!active||!e.isPrimary)return;e.preventDefault();start=point(e);picture.setPointerCapture(e.pointerId);paint(regionFromPoints(start,start,image.naturalWidth,image.naturalHeight));});
 picture.addEventListener('pointermove',e=>{if(start&&e.isPrimary)paint(regionFromPoints(start,point(e),image.naturalWidth,image.naturalHeight));});
 function end(e){if(!start||!e.isPrimary)return;start=null;enableDraw(false);}
 picture.addEventListener('pointerup',end);picture.addEventListener('pointercancel',end);
 for(const key of fields)$('crop-'+key).addEventListener('change',()=>{try{readFields();$('crop-error').textContent='';}catch(error){$('crop-error').textContent=error.message;}});
 $('close-crop').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{start=null;enableDraw(false);image.removeAttribute('src');});
 $('export-crop').addEventListener('click',async()=>{const button=$('export-crop');button.disabled=true;try{readFields();const blob=await cropImage(image,region);download(blob,filename+'-area-'+region.width+'x'+region.height+'.png');$('crop-error').textContent='';}catch(error){$('crop-error').textContent=error.message;}finally{button.disabled=false;}});
 return {
  async open(src,name){filename=name;image.src=src;await image.decode();if(!image.naturalWidth)throw new Error('Screenshot unavailable.');paint({x:0,y:0,width:image.naturalWidth,height:image.naturalHeight});enableDraw(false);$('crop-error').textContent='';dialog.showModal();},
  close(){if(dialog.open)dialog.close();}
 };
}
