export function viewportSize({width,height}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<240||height<240||width>4096||height>4096||width*height>9_000_000)throw new Error('Invalid viewport dimensions.');
 return {width,height};
}
const keys=new Set(['Enter','Tab','Escape','Backspace','Delete','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown','Space']);
export function parseInteraction(input,size){
 if(!input||typeof input!=='object')throw new Error('Invalid input.');
 if(input.type==='text'&&typeof input.text==='string'&&input.text.length<=1000&&input.text.length>0)return {type:'text',text:input.text};
 if(input.type==='key'&&keys.has(input.key))return {type:'key',key:input.key};
 const {x,y}=input;
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=size.width||y>=size.height)throw new Error('Invalid coordinates.');
 if(input.type==='click')return {type:'click',x,y};
 if(input.type==='scroll'&&Number.isFinite(input.dx)&&Number.isFinite(input.dy)&&Math.abs(input.dx)<=4000&&Math.abs(input.dy)<=4000)return {type:'scroll',x,y,dx:input.dx,dy:input.dy};
 throw new Error('Invalid interaction.');
}
