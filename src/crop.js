export function clampRegion(region,width,height){
 const values=[region.x,region.y,region.width,region.height];
 if(!values.every(Number.isFinite)||width<1||height<1)throw new Error('Enter a valid crop area.');
 const x=Math.max(0,Math.min(width-1,Math.round(region.x)));
 const y=Math.max(0,Math.min(height-1,Math.round(region.y)));
 return {x,y,width:Math.max(1,Math.min(width-x,Math.round(region.width))),height:Math.max(1,Math.min(height-y,Math.round(region.height)))};
}
export function regionFromPoints(a,b,width,height){
 return clampRegion({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),width:Math.abs(a.x-b.x),height:Math.abs(a.y-b.y)},width,height);
}
export async function cropImage(image,region){
 const r=clampRegion(region,image.naturalWidth,image.naturalHeight);
 const canvas=document.createElement('canvas');canvas.width=r.width;canvas.height=r.height;
 const context=canvas.getContext('2d');if(!context)throw new Error('Image cropping is unavailable.');
 context.drawImage(image,r.x,r.y,r.width,r.height,0,0,r.width,r.height);
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not export crop.')),'image/png'));
}
